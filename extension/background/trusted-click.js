// Clicks YouTube's official "Skip Ad" button with real (trusted) mouse input.
//
// YouTube ignores element.click() on this button, so the click goes through
// chrome.debugger. The debugger is attached only for the moment of the click and
// is always detached afterwards. The press is sent only once the page confirms
// that the pointer is over the button, so a wrong coordinate can never click the
// ad itself.
(function () {
  const PROTOCOL_VERSION = "1.3";
  const COMMAND_TIMEOUT_MS = 2000;
  // Attaching shows Chrome's "debugging" bar, which pushes the page down.
  const LAYOUT_SETTLE_MS = 350;
  const HOVER_SETTLE_MS = 80;

  const busyTabs = new Set();

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function withTimeout(promise, label) {
    let timer = null;
    const timeout = new Promise((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error(`${label}_timeout`)), COMMAND_TIMEOUT_MS);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  async function clickSkipButton(tabId) {
    if (busyTabs.has(tabId)) return { ok: false, error: "busy" };
    busyTabs.add(tabId);
    const target = { tabId };
    let attached = false;

    const ask = () =>
      withTimeout(chrome.tabs.sendMessage(tabId, { type: "YTW_SKIP_BUTTON_STATE" }, { frameId: 0 }), "page");
    const mouse = (type, x, y, extra) =>
      withTimeout(
        chrome.debugger.sendCommand(
          target,
          "Input.dispatchMouseEvent",
          Object.assign({ type, x, y }, extra)
        ),
        type
      );

    try {
      await chrome.debugger.attach(target, PROTOCOL_VERSION);
      attached = true;
      await sleep(LAYOUT_SETTLE_MS);

      // Page zoom can change how CSS pixels map to input coordinates.
      const zoom = await chrome.tabs.getZoom(tabId);
      const scales = zoom === 1 ? [1] : [1, zoom];

      for (const scale of scales) {
        const state = await ask();
        if (!state || !state.found) return { ok: false, error: "button_gone" };
        const x = state.x * scale;
        const y = state.y * scale;

        await mouse("mouseMoved", x, y);
        await sleep(HOVER_SETTLE_MS);
        const check = await ask();
        if (!check || !check.pointerOnButton) continue;

        const press = { button: "left", clickCount: 1 };
        await mouse("mousePressed", x, y, Object.assign({ buttons: 1 }, press));
        await mouse("mouseReleased", x, y, Object.assign({ buttons: 0 }, press));
        return { ok: true };
      }
      return { ok: false, error: "button_not_under_pointer" };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : "click_failed" };
    } finally {
      if (attached) {
        try {
          await chrome.debugger.detach(target);
        } catch (_err) {
          // already detached (tab closed or the user cancelled)
        }
      }
      busyTabs.delete(tabId);
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "YTW_CLICK_SKIP_AD") return false;
    if (!sender.tab || sender.frameId !== 0) {
      sendResponse({ ok: false, error: "invalid_sender" });
      return false;
    }
    clickSkipButton(sender.tab.id).then(sendResponse);
    return true;
  });
})();
