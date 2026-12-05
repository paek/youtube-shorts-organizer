// Watch-page Skip Ad button auto-clicker (non-intrusive).
//
// Why this does NOT block network requests or force-seek/fast-forward ads:
// Network-level ad blocking (declarativeNetRequest) and forced video seeking
// or 16x playback-rate manipulation trigger YouTube's ad-blocker warning screen.
// Instead, this script lets ads play normally and simply clicks YouTube's own
// official "Skip Ad" button 1.2–1.8 seconds after it becomes clickable,
// controlled by the "광고/스폰서 자동 넘김" checkbox.
(function () {
  const SETTINGS_KEY = "ytw_settings";
  let autoSkipEnabled = true;

  function loadSetting() {
    try {
      if (!chrome || !chrome.runtime || !chrome.runtime.id) return;
      chrome.storage.local.get([SETTINGS_KEY], (result) => {
        if (chrome.runtime.lastError) return;
        const stored = result && result[SETTINGS_KEY];
        if (stored && typeof stored.autoSkipSponsored === "boolean") {
          autoSkipEnabled = stored.autoSkipSponsored;
        } else {
          autoSkipEnabled = true;
        }
      });
    } catch (_err) {
      // ignore if extension context invalidated
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[SETTINGS_KEY]) return;
      const next = changes[SETTINGS_KEY].newValue;
      if (next && typeof next.autoSkipSponsored === "boolean") {
        autoSkipEnabled = next.autoSkipSponsored;
        if (!autoSkipEnabled) resetSkipState();
      }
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
      const btn = document.querySelector(selector);
      if (!btn) continue;
      if (btn.disabled || btn.getAttribute("aria-disabled") === "true") continue;
      const style = window.getComputedStyle(btn);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      const rect = btn.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return btn;
    }
    return null;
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
      return;
    }

    const skipBtn = findVisibleSkipButton();
    if (!skipBtn) {
      resetSkipState();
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
      if (!currentBtn) return;
      lastClickedAt = Date.now();
      console.log(`[YTW] clicking official Skip Ad button after ${delayMs}ms`);
      currentBtn.click();
    }, delayMs);
  }

  const pollId = setInterval(tick, 400);
})();
