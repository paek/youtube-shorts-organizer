// Checks GitHub Releases for a newer version while the panel is in use and
// answers the panel / detached window. Installing happens in update/update.html,
// because writing to the extension folder needs the user's permission there.
importScripts("/update/release.js");

(function () {
  const PAGE = "update/update.html";
  let inFlight = null;

  async function getNotice() {
    let state = await YTWRelease.getState();
    if (!state.autoCheck) return null;
    if (Date.now() >= state.nextCheckAt) {
      if (!inFlight) {
        inFlight = YTWRelease.checkNow().finally(() => {
          inFlight = null;
        });
      }
      try {
        state = await inFlight;
      } catch (err) {
        console.warn("[YTW] update check failed:", err);
      }
    }
    const update = YTWRelease.pendingUpdate(state);
    return update && update.version !== state.dismissed ? { version: update.version } : null;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message) return false;
    const reply = (promise) => {
      promise.then(
        (update) => sendResponse({ ok: true, update }),
        (err) => sendResponse({ ok: false, error: String((err && err.message) || err) })
      );
      return true;
    };
    if (message.type === "YTW_GET_UPDATE") return reply(getNotice());
    if (message.type === "YTW_OPEN_UPDATE") {
      return reply(chrome.tabs.create({ url: chrome.runtime.getURL(PAGE) }).then(() => null));
    }
    if (message.type === "YTW_DISMISS_UPDATE") {
      return reply(YTWRelease.patchState({ dismissed: String(message.version || "") }).then(() => null));
    }
    return false;
  });

  // The update page closes when it reloads the extension, so report the result in a new one.
  chrome.runtime.onInstalled.addListener(async () => {
    const { installing } = await YTWRelease.getState();
    if (!installing) return;
    await YTWRelease.patchState({ installing: null });
    if (installing === chrome.runtime.getManifest().version) {
      await chrome.tabs.create({ url: chrome.runtime.getURL(`${PAGE}?done=1`) });
    }
  });
})();
