// Watch-page Skip Ad button auto-clicker (non-intrusive).
//
// Why this does NOT block network requests or force-seek/fast-forward ads:
// Network-level ad blocking (declarativeNetRequest) and forced video seeking
// or 16x playback-rate manipulation trigger YouTube's ad-blocker warning screen.
// Instead, this script lets ads play normally and has YouTube's own official
// "Skip Ad" button clicked 1.2–1.8 seconds after it becomes clickable. YouTube
// ignores element.click() here, so background/trusted-click.js sends the click,
// controlled by the "영상 광고 건너뛰기 자동 클릭" checkbox (autoClickSkipAd).
// Sponsored Shorts are a separate setting (autoSkipSponsored, content-script.js).
(function () {
  const SETTINGS_KEY = "ytw_settings";
  let autoSkipEnabled = false;

  function loadSetting() {
    try {
      if (!chrome || !chrome.runtime || !chrome.runtime.id) return;
      chrome.storage.local.get([SETTINGS_KEY], (result) => {
        if (chrome.runtime.lastError) return;
        const stored = result && result[SETTINGS_KEY];
        autoSkipEnabled = Boolean(stored && stored.autoClickSkipAd === true);
      });
    } catch (_err) {
      // ignore if extension context invalidated
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[SETTINGS_KEY]) return;
      const next = changes[SETTINGS_KEY].newValue;
      autoSkipEnabled = Boolean(next && next.autoClickSkipAd === true);
      if (!autoSkipEnabled) resetSkipState();
    });
  } catch (_err) {
    // ignore
  }

  loadSetting();

  const SKIP_BUTTON_SELECTORS = [
    "button.ytp-skip-ad-button",
    ".ytp-skip-ad-button",
    "button.ytp-ad-skip-button-modern",
    ".ytp-ad-skip-button-modern",
    "button.ytp-ad-skip-button",
    ".ytp-ad-skip-button",
    "button[class*='skip-ad-button']",
  ];

  const AD_SHOWING_SELECTORS = [
    ".html5-video-player.ad-showing",
    ".html5-video-player.ad-interrupting",
    "#movie_player.ad-showing",
    "#movie_player.ad-interrupting",
  ];

  let pendingSkipTimer = null;
  let lastClickedAt = 0;
  let attempts = 0; // clicks tried while the current Skip button stays visible
  const MAX_ATTEMPTS = 3;

  function resetSkipState() {
    if (pendingSkipTimer !== null) {
      clearTimeout(pendingSkipTimer);
      pendingSkipTimer = null;
    }
  }

  function isAdShowing() {
    return AD_SHOWING_SELECTORS.some((selector) => document.querySelector(selector));
  }

  function findVisibleSkipButton() {
    for (const selector of SKIP_BUTTON_SELECTORS) {
      for (const btn of document.querySelectorAll(selector)) {
        if (isClickable(btn)) return btn;
      }
    }
    // Class names change; fall back to the button's own label inside the ad player.
    for (const playerSelector of AD_SHOWING_SELECTORS) {
      for (const btn of document.querySelectorAll(`${playerSelector} button`)) {
        if (SKIP_LABEL.test(btn.textContent.trim()) && isClickable(btn)) return btn;
      }
    }
    return null;
  }

  const SKIP_LABEL = /^(광고 )?건너뛰기$|^skip( ads?)?$/i;

  function isClickable(btn) {
    if (btn.disabled || btn.getAttribute("aria-disabled") === "true") return false;
    const style = window.getComputedStyle(btn);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = btn.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isReachable(btn) {
    const rect = btn.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return Boolean(hit && btn.contains(hit));
  }

  // Last pointer position the page saw. Comparing it with the button's center
  // proves our own move landed there, not that the user's mouse happens to hover.
  let lastMove = null;
  window.addEventListener(
    "mousemove",
    (e) => {
      if (e.isTrusted) lastMove = { x: e.clientX, y: e.clientY, target: e.target };
    },
    true
  );

  // trusted-click.js asks where the button is, and whether the pointer is on it.
  try {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || message.type !== "YTW_SKIP_BUTTON_STATE") return false;
      const btn = autoSkipEnabled && isAdShowing() ? findVisibleSkipButton() : null;
      if (!btn) {
        sendResponse({ found: false });
        return false;
      }
      const rect = btn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      sendResponse({
        found: true,
        x,
        y,
        pointerOnButton: Boolean(
          lastMove &&
            btn.contains(lastMove.target) &&
            Math.abs(lastMove.x - x) < 4 &&
            Math.abs(lastMove.y - y) < 4
        ),
      });
      return false;
    });
  } catch (_err) {
    // ignore
  }

  function requestTrustedClick() {
    attempts += 1;
    console.log(`[YTW] clicking official Skip Ad button (attempt ${attempts}/${MAX_ATTEMPTS})`);
    try {
      chrome.runtime.sendMessage({ type: "YTW_CLICK_SKIP_AD" }, (res) => {
        const err = chrome.runtime.lastError;
        if (err || !res || !res.ok) {
          console.warn("[YTW] Skip Ad click failed:", err ? err.message : res && res.error);
        }
      });
    } catch (_err) {
      // extension was reloaded; tick() stops the polling
    }
  }

  function tick() {
    try {
      if (!chrome || !chrome.runtime || !chrome.runtime.id) {
        resetSkipState();
        clearInterval(pollId);
        return;
      }
    } catch (_err) {
      resetSkipState();
      clearInterval(pollId);
      return;
    }

    if (!autoSkipEnabled || !isAdShowing()) {
      resetSkipState();
      attempts = 0;
      return;
    }

    const skipBtn = findVisibleSkipButton();
    if (!skipBtn) {
      resetSkipState();
      attempts = 0;
      return;
    }

    // Mouse input needs a visible tab and a button that is on screen and not
    // covered. Wait until then instead of using up attempts.
    if (
      document.visibilityState !== "visible" ||
      attempts >= MAX_ATTEMPTS ||
      !isReachable(skipBtn)
    ) {
      return;
    }

    // Already scheduled or clicked very recently — wait for it to finish.
    if (pendingSkipTimer !== null || Date.now() - lastClickedAt < 2500) {
      return;
    }

    // Wait a natural 1.2–1.8 seconds after the official Skip button becomes
    // visible before clicking it.
    const delayMs = 1200 + Math.floor(Math.random() * 600);
    pendingSkipTimer = setTimeout(() => {
      pendingSkipTimer = null;
      if (!autoSkipEnabled || !isAdShowing()) return;
      const currentBtn = findVisibleSkipButton();
      if (!currentBtn || !isReachable(currentBtn)) return;
      lastClickedAt = Date.now();
      requestTrustedClick();
    }, delayMs);
  }

  const pollId = setInterval(tick, 400);
})();
