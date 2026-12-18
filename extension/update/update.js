// Update page: shows the latest release and installs it into the extension folder.
(function () {
  const $ = (id) => document.getElementById(id);
  const canWriteFolder = typeof window.showDirectoryPicker === "function";
  const MESSAGES = {
    not_installable: "이 Release에는 자동 설치할 수 있는 파일이 없습니다. 직접 업데이트해 주세요.",
    download_failed: "다운로드하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.",
    hash_mismatch: "받은 파일이 GitHub에 등록된 파일과 달라 설치하지 않았습니다. 다시 시도해 주세요.",
    bad_package: "업데이트 파일이 올바르지 않아 설치하지 않았습니다.",
    wrong_folder: "지금 실행 중인 확장의 폴더가 아닙니다. 설치된 폴더를 다시 선택해 주세요.",
    dev_folder: "개발용(git) 폴더라서 덮어쓰지 않았습니다. git pull을 실행한 뒤 확장을 새로고침해 주세요.",
    no_permission: "폴더 수정이 허용되지 않아 설치하지 않았습니다.",
    write_failed: "파일을 쓰지 못해 이전 버전으로 되돌렸습니다. 다시 시도하거나 직접 업데이트해 주세요.",
    restore_failed: "파일을 쓰다가 실패했고 일부를 되돌리지 못했습니다. ZIP을 받아 폴더에 직접 덮어써 주세요.",
  };

  let release = null;
  let savedFolder = null;

  function setStatus(text, isError = false) {
    $("status").textContent = text;
    $("status").classList.toggle("error", isError);
  }

  // Directory handles can only be kept in IndexedDB, not chrome.storage.
  function folderStore(mode, run) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("ytw-update", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("kv");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction("kv", mode);
          const req = run(tx.objectStore("kv"));
          tx.oncomplete = () => resolve(req.result);
          tx.onabort = () => reject(tx.error);
        } catch (err) {
          reject(err);
        } finally {
          db.close();
        }
      };
    });
  }
  const loadFolder = () => folderStore("readonly", (s) => s.get("folder")).catch(() => null);
  const saveFolder = (h) => folderStore("readwrite", (s) => s.put(h, "folder")).catch(() => {});
  const forgetFolder = () => folderStore("readwrite", (s) => s.delete("folder")).catch(() => {});

  function render(state) {
    release = YTWRelease.pendingUpdate(state);
    $("auto-check").checked = state.autoCheck;
    $("latest-wrap").hidden = !release;
    $("notes").hidden = !release;
    const installable = Boolean(release && release.zipUrl && canWriteFolder);
    $("install").hidden = !installable;
    $("folder-help").hidden = !installable || Boolean(savedFolder);
    $("manual-help").hidden = !release || installable;
    if (release) {
      $("latest").textContent = release.version;
      $("notes").href = release.pageUrl;
    }
  }

  async function check() {
    $("check").disabled = true;
    setStatus("새 버전을 확인하는 중...");
    try {
      render(await YTWRelease.checkNow());
      setStatus(release ? "새 버전이 있습니다." : "최신 버전을 사용 중입니다.");
    } catch (err) {
      console.warn("[YTW] update check failed:", err);
      setStatus("GitHub에서 버전을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.", true);
    } finally {
      $("check").disabled = false;
    }
  }

  // Must run first in the click handler: both prompts need the user's click.
  async function getFolder() {
    const folder = savedFolder || (await window.showDirectoryPicker({ id: "ytw-extension", mode: "readwrite" }));
    if ((await folder.requestPermission({ mode: "readwrite" })) !== "granted") {
      throw new YTWPackage.UpdateError("no_permission");
    }
    return folder;
  }

  async function install() {
    const target = release;
    $("install").disabled = true;
    $("check").disabled = true;
    try {
      const folder = await getFolder();
      setStatus("폴더를 확인하는 중...");
      await YTWPackage.checkFolder(folder);
      savedFolder = folder;
      await saveFolder(folder);

      setStatus("다운로드하고 검사하는 중...");
      const files = await YTWPackage.unzip(await YTWPackage.download(target));
      YTWPackage.checkPackage(files, target.version);

      setStatus("설치하는 중... 이 탭을 닫지 마세요.");
      await YTWPackage.install(folder, files);

      setStatus("설치했습니다. 확장을 다시 시작합니다.");
      await YTWRelease.patchState({ installing: target.version });
      chrome.runtime.reload();
    } catch (err) {
      if (err && err.name === "AbortError") {
        setStatus("폴더를 선택하지 않아 설치하지 않았습니다.");
      } else {
        console.warn("[YTW] update failed:", err);
        // The remembered folder may have been moved or deleted: ask again next time.
        if (err && (err.code === "wrong_folder" || err.name === "NotFoundError")) {
          savedFolder = null;
          await forgetFolder();
          $("folder-help").hidden = false;
        }
        const code = err && err.name === "NotFoundError" ? "wrong_folder" : err && err.code;
        setStatus(MESSAGES[code] || "업데이트하지 못했습니다. 다시 시도하거나 직접 업데이트해 주세요.", true);
        $("manual-help").hidden = code === "wrong_folder" || code === "dev_folder";
      }
      $("install").disabled = false;
      $("check").disabled = false;
    }
  }

  async function reloadYouTubeTabs() {
    const tabs = await chrome.tabs.query({ url: ["https://www.youtube.com/*", "https://m.youtube.com/*"] });
    await Promise.all(tabs.map((tab) => chrome.tabs.reload(tab.id).catch(() => {})));
    $("reload-tabs").hidden = true;
    setStatus("새 버전을 바로 사용할 수 있습니다. 이 탭은 닫아도 됩니다.");
  }

  $("install").addEventListener("click", install);
  $("check").addEventListener("click", check);
  $("reload-tabs").addEventListener("click", reloadYouTubeTabs);
  $("auto-check").addEventListener("change", (e) => YTWRelease.patchState({ autoCheck: e.target.checked }));

  (async () => {
    const version = chrome.runtime.getManifest().version;
    $("current").textContent = version;
    savedFolder = await loadFolder();
    render(await YTWRelease.getState());
    if (new URLSearchParams(location.search).has("done")) {
      setStatus(`${version} 버전으로 업데이트했습니다. 열려 있는 YouTube 탭을 새로고침하면 적용됩니다.`);
      $("reload-tabs").hidden = false;
    } else {
      await check();
    }
  })();
})();
