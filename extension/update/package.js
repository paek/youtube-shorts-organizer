// Downloads a release ZIP, checks it, and writes it over the extension folder.
(function () {
  const MAX_ZIP_BYTES = 20 * 1024 * 1024;
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const PROBE = "ytw-update-probe.txt";

  class UpdateError extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  }

  async function download(release) {
    if (!release.zipUrl || !release.sha256) throw new UpdateError("not_installable");
    const res = await fetch(release.zipUrl, { cache: "no-store", credentials: "omit" });
    if (!res.ok) throw new UpdateError("download_failed");
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > MAX_ZIP_BYTES) throw new UpdateError("bad_package");
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const hex = [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== release.sha256) throw new UpdateError("hash_mismatch");
    return bytes;
  }

  function safePath(raw) {
    const path = raw.replace(/\\/g, "/"); // Compress-Archive on Windows writes backslashes
    const parts = path.split("/");
    if (parts.some((p) => !p || p === "." || p === ".." || /[:*?"<>|\x00-\x1f]/.test(p))) {
      throw new UpdateError("bad_package");
    }
    return path;
  }

  async function inflate(data, expectedSize) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const reader = stream.getReader();
    const out = new Uint8Array(expectedSize);
    let offset = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > expectedSize) throw new UpdateError("bad_package");
      out.set(value, offset);
      offset += value.length;
    }
    if (offset !== expectedSize) throw new UpdateError("bad_package");
    return out;
  }

  async function unzip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = bytes.length - 22;
    while (eocd >= 0 && view.getUint32(eocd, true) !== 0x06054b50) eocd--;
    if (eocd < 0) throw new UpdateError("bad_package");

    const files = new Map();
    const count = view.getUint16(eocd + 10, true);
    let pos = view.getUint32(eocd + 16, true);
    for (let i = 0; i < count; i++) {
      if (view.getUint32(pos, true) !== 0x02014b50) throw new UpdateError("bad_package");
      const method = view.getUint16(pos + 10, true);
      const packedSize = view.getUint32(pos + 20, true);
      const size = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const tailLen = view.getUint16(pos + 30, true) + view.getUint16(pos + 32, true);
      const local = view.getUint32(pos + 42, true);
      const name = new TextDecoder().decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + tailLen;
      if (/[\\/]$/.test(name)) continue;

      if (size > MAX_FILE_BYTES || view.getUint32(local, true) !== 0x04034b50) {
        throw new UpdateError("bad_package");
      }
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.subarray(start, start + packedSize);
      if (method !== 0 && method !== 8) throw new UpdateError("bad_package");
      files.set(safePath(name), method === 0 ? data : await inflate(data, size));
    }
    return files;
  }

  function checkPackage(files, version) {
    const raw = files.get("manifest.json");
    if (!raw) throw new UpdateError("bad_package");
    const next = JSON.parse(new TextDecoder().decode(raw));
    if (next.name !== chrome.runtime.getManifest().name || next.version !== version) {
      throw new UpdateError("bad_package");
    }
  }

  async function readBytes(root, path) {
    try {
      const parts = path.split("/");
      let dir = root;
      for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
      const file = await (await dir.getFileHandle(parts[parts.length - 1])).getFile();
      return new Uint8Array(await file.arrayBuffer());
    } catch (err) {
      if (err && err.name === "NotFoundError") return null;
      throw err;
    }
  }

  async function writeBytes(root, path, bytes) {
    const parts = path.split("/");
    let dir = root;
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
    const handle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
    const writable = await handle.createWritable();
    await writable.write(bytes);
    await writable.close();
  }

  // Makes sure the chosen folder is the one this extension is running from.
  async function checkFolder(root) {
    const raw = await readBytes(root, "manifest.json");
    if (!raw) throw new UpdateError("wrong_folder");
    // Only in the git checkout, never in the release ZIP: don't overwrite source edits.
    if (await readBytes(root, "run-dev-chrome.bat")) throw new UpdateError("dev_folder");

    const token = crypto.randomUUID();
    try {
      await writeBytes(root, PROBE, new TextEncoder().encode(token));
      const seen = await fetch(chrome.runtime.getURL(PROBE), { cache: "no-store" })
        .then((res) => (res.ok ? res.text() : ""))
        .catch(() => "");
      if (seen !== token) throw new UpdateError("wrong_folder");
    } finally {
      await root.removeEntry(PROBE).catch(() => {});
    }
  }

  // manifest.json goes last, so the version only changes once everything else is in place.
  async function install(root, files) {
    const paths = [...files.keys()].filter((p) => p !== "manifest.json").concat("manifest.json");
    const backup = new Map();
    for (const path of paths) backup.set(path, await readBytes(root, path));

    const touched = [];
    try {
      for (const path of paths) {
        touched.push(path);
        await writeBytes(root, path, files.get(path));
      }
    } catch (err) {
      console.error("[YTW] update write failed:", err);
      let restored = true;
      for (const path of touched) {
        const old = backup.get(path);
        if (!old) continue; // a file the old version doesn't use
        await writeBytes(root, path, old).catch(() => {
          restored = false;
        });
      }
      throw new UpdateError(restored ? "write_failed" : "restore_failed");
    }
  }

  self.YTWPackage = { UpdateError, download, unzip, checkPackage, checkFolder, install };
})();
