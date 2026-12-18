// Shared by the service worker (importScripts) and the update page (<script>):
// reads the latest GitHub Release and decides whether it is newer.
(function () {
  const REPO = "paek/youtube-shorts-organizer";
  const DOWNLOAD_PREFIX = `https://github.com/${REPO}/releases/download/`;
  const STATE_KEY = "ytw_update";
  const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const RETRY_INTERVAL_MS = 60 * 60 * 1000;

  // { autoCheck, nextCheckAt, latest: {version, pageUrl, zipUrl, sha256} | null, dismissed, installing }
  async function getState() {
    const stored = (await chrome.storage.local.get(STATE_KEY))[STATE_KEY] || {};
    return { autoCheck: true, nextCheckAt: 0, latest: null, dismissed: "", installing: null, ...stored };
  }

  async function patchState(patch) {
    const next = { ...(await getState()), ...patch };
    await chrome.storage.local.set({ [STATE_KEY]: next });
    return next;
  }

  function isNewer(a, b) {
    const pa = String(a).split(".").map(Number);
    const pb = String(b).split(".").map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff > 0;
    }
    return false;
  }

  function parseRelease(data) {
    const match = /^v(\d+\.\d+\.\d+)$/.exec((data && data.tag_name) || "");
    if (!match) throw new Error("release_tag_invalid");
    const version = match[1];
    const name = `youtube-shorts-organizer-v${version}.zip`;
    const asset = (data.assets || []).find((a) => a && a.name === name);
    const digest = /^sha256:([0-9a-f]{64})$/i.exec((asset && asset.digest) || "");
    const installable = Boolean(digest && asset.browser_download_url === `${DOWNLOAD_PREFIX}v${version}/${name}`);
    return {
      version,
      pageUrl: `https://github.com/${REPO}/releases/tag/v${version}`,
      zipUrl: installable ? asset.browser_download_url : null,
      sha256: installable ? digest[1].toLowerCase() : null,
    };
  }

  async function checkNow() {
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
        credentials: "omit",
      });
      if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
      const latest = parseRelease(await res.json());
      return await patchState({ latest, nextCheckAt: Date.now() + CHECK_INTERVAL_MS });
    } catch (err) {
      await patchState({ nextCheckAt: Date.now() + RETRY_INTERVAL_MS });
      throw err;
    }
  }

  function pendingUpdate(state) {
    const current = chrome.runtime.getManifest().version;
    return state.latest && isNewer(state.latest.version, current) ? state.latest : null;
  }

  self.YTWRelease = { getState, patchState, isNewer, parseRelease, checkNow, pendingUpdate };
})();
