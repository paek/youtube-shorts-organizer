# Changelog

All notable changes to **YouTube Shorts Organizer & Learning Player** are documented in this file.
Versioning follows Semantic Versioning (`MAJOR.MINOR.PATCH`).

## [Unreleased]

## [0.5.0] - 2026-12-18

### Added
- Update notice in the panel and detached window when a newer GitHub Release exists. Checked when the Shorts panel or detached window opens, at most once every 6 hours; can be turned off on the update page.
- Update page that installs the new version into the extension folder: it verifies the ZIP against GitHub's SHA-256, restores the old files if writing fails, then restarts the extension. Favorites, memos and settings are kept.

### Changed
- Added access to `api.github.com`, `github.com` and `release-assets.githubusercontent.com` to check for and download updates.

## [0.4.1] - 2026-12-18

### Fixed
- Skip Ad auto-click on regular videos: YouTube ignores `element.click()`, so the click is now sent as real mouse input through `chrome.debugger`. It attaches only for the click and presses only after confirming the pointer is on the button.

### Changed
- Added the `debugger` permission. Chrome briefly shows a debugging bar when an ad is skipped.
- `영상 광고 건너뛰기 자동 클릭` is now OFF by default in the extension; an already saved choice is kept.

## [0.4.0] - 2026-12-18

### Added
- `쇼츠 자동 다음 넘김` option (default ON). When off, a Short stops after its repeat count instead of advancing; pressing play starts a new round of repeats.
- `영상 광고 건너뛰기 자동 클릭` option (default ON) for the "Skip Ad" button on regular videos.

### Changed
- Split the single `광고/스폰서 자동 넘김` checkbox: it is now `광고 쇼츠 자동 넘김` and affects sponsored Shorts only. Turning it off no longer disables the Skip Ad auto-click on regular videos.
- Applied all three options to the in-page panel, detached window, and Userscript.

## [0.3.2] - 2026-12-06

### Fixed
- Removed network-level `declarativeNetRequest` ad blocking and forced ad fast-forward/seeking (`16x` / `currentTime = duration`) that triggered YouTube's ad-blocker warning screen.
- Updated `ad-skip.js` and the mobile Userscript to let ads play normally and automatically click YouTube's official "Skip Ad" button 1.2–1.8 seconds after it becomes clickable.

## [0.3.1] - 2026-11-23

### Changed
- Disabled the live synced caption/translation bar by default; added an explicit `실시간 자막 바 표시` toggle checkbox (default OFF) in both the in-page panel and detached window.

## [0.3.0] - 2026-11-23

### Added
- Mobile YouTube (`https://m.youtube.com/*`) support across `manifest.json`, `youtube-adapter.js`, `service-worker.js`, and responsive `floating-panel.js` (ready for macOS/iOS Safari Web Extension conversion and Android Kiwi/Lemur browsers).
- Standalone cross-browser Userscript (`userscript/youtube-shorts-organizer.user.js`) for iOS/iPadOS Safari (Userscripts app), macOS Safari, and Android Firefox/Kiwi without requiring Xcode.
- Platform setup guide (`SAFARI_IOS_SETUP.md`).

## [0.2.0] - 2026-11-23

### Added
- Shadow DOM isolated floating panel with drag-to-move, viewport clamping, and persisted position.
- 3-tab organizer menu (`제어` / `★ 즐겨찾기` / `🎵 음악/자막`).
- Favorites list viewer, item jump/delete, and Favorites-Only continuous playback (random shuffle or sequential).
- Detached pop-out window (`↗`) and Chrome toolbar action icon for multi-monitor / outside-browser control.
- Music title auto-detection (DOM + YouTube `/watch` official music card), inline title translation, direct YouTube full-song playback, and YouTube Music search.
- YouTube caption (`CC`) extraction, full transcript translation, live synced bilingual subtitle bar, and LRCLIB lyrics search & translation.
- Release ZIP packaging script (`package-release.ps1` / `package-release.bat`) and bilingual README (`README.md` / `README.ko.md`).

### Changed
- Added a 2-second grace delay after a Short finishes playing before advancing to the next Short, and hardened end-of-video detection against reused `<video>` elements.
- Unified Shorts sponsored/in-feed ad auto-skip and regular YouTube watch-page ad skip under the single `광고/스폰서 자동 넘김` checkbox.
- Scoped Shorts ad/sponsor detection strictly to the active Short with a 1.4s post-skip transition cooldown to prevent skipping the following normal Short.

### Fixed
- Fixed duplicate unstyled panels stacking on the left side under YouTube's navigation drawer (`document.body.contains` vs `document.documentElement.appendChild`).
- Fixed `Extension context invalidated` unhandled promise rejection in `storage.js` and orphaned `onNavigate` polling after extension reload.
- Blocked keyboard/wheel event leakage from memo/lyrics inputs to YouTube Shorts shortcuts.

## [0.1.0] - 2026-09-01

### Added
- Initial Phase 1 MVP: Shorts N-times repeat, playback speed, A-B loop, favorite toggle, per-video memo, basic sponsored-skip, and declarativeNetRequest ad-blocking rules.
