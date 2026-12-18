# YouTube Shorts Organizer & Learning Player

[English](./README.md) | [한국어 (Korean)](./README.ko.md)

A local-first Chrome Extension (Manifest V3) & cross-browser Userscript that turns YouTube Shorts into a structured **learning player & organizer** — with N-times repeat, 2-second auto-advance, A-B loop, favorites-only playback, per-video memos, music/caption/lyrics translation, separately configurable auto-advance and ad-skip options, and a detachable pop-out window.

---

## Key Features

* **Shorts Repeat & 2s Auto-Advance**: Choose `1`, `3`, `5`, `10`, or `∞` repeats. After finishing the configured count, holds briefly for **2 seconds** and automatically advances to the next Short.
  * Auto-advance can be turned off to stop on the current Short instead.
* **Playback Speed & A-B Loop**: Persistent `0.5x` – `2.0x` playback speed and A-B section looping for language/music study.
* **Favorites & Favorites-Only Playback**: Independent local favorites list with **Favorites-Only continuous playback** (random shuffle or sequential).
* **Per-Video Memos**: Save personal notes per Short (`Ctrl+Enter` quick save).
* **Music, Captions & Lyrics Translation (`🎵 음악/자막` tab)**:
  * Auto-detects background music titles (DOM + YouTube `/watch` official music card), translates titles inline, and opens the official full song directly on **YouTube (`▶ YT`)** or **YouTube Music (`🎵 Music`)**.
  * Extracts YouTube English/auto-generated captions (`CC`), translates the full transcript, and optionally displays a live synced bilingual subtitle bar (**disabled by default** — toggle `실시간 자막 바 표시` when needed).
  * Searches lyrics via LRCLIB and translates full lyrics inline.
* **Three Separate Auto Options**: Independent checkboxes for Shorts auto-advance (`쇼츠 자동 다음 넘김`), sponsored Shorts skipping (`광고 쇼츠 자동 넘김`), and clicking "Skip Ad" on regular videos (`영상 광고 건너뛰기 자동 클릭`). The first two are ON by default; the Skip Ad click is OFF by default.
* **Draggable Panel & Detached Window (`↗`)**: Drag the Shadow-DOM overlay anywhere inside the browser (position saved; double-click header to reset), or pop it out into a **separate window** for multi-monitor / outside-browser control.
* **Safari (iOS / macOS) & Mobile Browser Support**: Supports `m.youtube.com` via Safari Web Extension or the standalone Userscript ([`userscript/youtube-shorts-organizer.user.js`](./userscript/youtube-shorts-organizer.user.js)).

---

## Installation

### 1. Desktop Chrome / Edge / Brave (Recommended)
1. Download the latest `youtube-shorts-organizer-v*.zip` from **[Releases](https://github.com/paek/youtube-shorts-organizer/releases)** and extract it (or `git clone` this repo and use the `extension/` folder).
2. Open `chrome://extensions` (or `edge://extensions`) and turn **ON** **Developer mode** (top-right).
3. Click **Load unpacked** (top-left) and select the extracted folder (the folder containing `manifest.json`).
4. *(Optional)* Click the puzzle icon (🧩) in the browser toolbar and pin **YouTube Shorts Organizer** so you can open the detached window in one click.

### 2. iOS / macOS Safari & Android Browsers
* **iOS / iPadOS Safari** (no Mac/Xcode required): Install the free **Userscripts** app from the App Store and load [`userscript/youtube-shorts-organizer.user.js`](./userscript/youtube-shorts-organizer.user.js), then open `https://m.youtube.com/shorts`.
* **macOS / iOS Native Safari Web Extension** & **Android (Firefox / Kiwi / Lemur)**: See the full step-by-step guide in **[SAFARI_IOS_SETUP.md](./SAFARI_IOS_SETUP.md)**.
* *(Note: Official iOS Chrome and official Android Chrome do not support extensions or userscripts due to browser platform restrictions.)*

### 3. Updating
When a newer version is released, the panel shows **새 버전 … 업데이트하기** (update to the new version). On desktop Chrome / Edge (0.5.0 or later):
1. Click the notice, then click **업데이트 설치** (install update) on the page that opens.
2. The first time, choose the folder the extension is installed in (the one containing `manifest.json`) and allow file changes. The folder is remembered, but the browser may ask for permission again.
3. When the extension has restarted, click **YouTube 탭 새로고침** (refresh YouTube tabs).

The extension asks GitHub for the latest version when the Shorts panel or detached window opens, at most once every 6 hours. You can turn this off on the update page.

**Updating manually** (from 0.4.1 or earlier, or if your browser can't install it, such as Brave with its default settings):
1. Download the new ZIP from **[Releases](https://github.com/paek/youtube-shorts-organizer/releases)** and extract it **over the existing extension folder**, replacing the old files (`git clone` users: run `git pull`).
2. Open `chrome://extensions` (or `edge://extensions`) and click the reload button (`↻`) on the **YouTube Shorts Organizer** card. Check that the new version number is shown.
3. Refresh any open YouTube tabs.

> **Keep using the same folder, and do not remove the extension.** Favorites, memos and settings are stored in the browser for that installation. Removing the extension deletes them, and loading it from a different folder starts with empty data.

For the Userscript, replace the installed script with the latest [`userscript/youtube-shorts-organizer.user.js`](./userscript/youtube-shorts-organizer.user.js).

---

## How to Use

Open any YouTube Shorts page (`https://www.youtube.com/shorts/...`). The **YT Organizer** panel appears in the top-right corner.

### Panel Header Controls
* **Drag header (`⠿ YT Organizer`)**: Move the panel anywhere inside the browser (position is automatically saved).
* **Double-click header**: Reset panel back to default top-right position.
* **`↗` button (or toolbar icon)**: Pop out YT Organizer into an independent window that can be dragged outside the browser or onto a second monitor.
* **`▾` / `▸` button**: Collapse or expand the panel.

### Tab 1 — `제어` (Player & Memo)
* **Repeat**: Select `1`, `3`, `5`, `10`, or `∞`. With finite counts, the Short plays N times, then advances to the next Short after 2 seconds if `쇼츠 자동 다음 넘김` is on, or stops there if it is off. `∞` keeps repeating the same Short.
* **Speed**: Select `0.5x` to `2x` (persisted across Shorts).
* **A-B Loop**: Click `Set A` at the start timestamp, `Set B` at the end timestamp to loop that section, and `Clear` to cancel.
* **Favorite (`☆` / `★`)**: Add or remove the current Short from your local favorites.
* **Memo**: Write notes for the current Short and click **메모 저장** (or press `Ctrl+Enter`).
* **쇼츠 자동 다음 넘김** (Shorts auto-advance, *default ON*): Uncheck to stop after the set repeat count instead of advancing to the next Short. Pressing play again starts a new round of repeats. Unchecking during the 2-second wait cancels the move.
* **광고 쇼츠 자동 넘김** (skip sponsored Shorts, *default ON*): Check to automatically skip sponsored/in-feed ad Shorts. Does not affect ads on regular videos.
* **영상 광고 건너뛰기 자동 클릭** (auto-click Skip Ad, *default OFF, desktop extension only*): Check to click YouTube's official "Skip Ad" button on regular videos 1.2–1.8 seconds after it appears. Ads are not blocked or fast-forwarded, so ads without a skip button play normally.
  * YouTube ignores script clicks, so the extension sends real mouse input through Chrome's `debugger` permission. It attaches only for the click, and Chrome briefly shows a debugging bar.
  * It clicks only while the tab is visible and the button is not covered. Automated clicks may conflict with YouTube's terms, so enable it at your own discretion.

### Tab 2 — `★ 즐겨찾기` (Favorites)
* **즐겨찾기만 연속재생**: Check to continuously play only your saved favorite Shorts (choose **랜덤** for shuffle or **순서** for sequential order). Requires `쇼츠 자동 다음 넘김` to be on.
* Click any item in the list to jump directly to that Short, or click `✕` to remove it.

### Tab 3 — `🎵 음악/자막` (Music, Captions & Lyrics)
* **곡 제목 / 사운드**: Automatically detects the Short's music title (click `↻` to re-fetch, or edit/type manually).
  * `제목 번역`: Translates the title inline.
  * `▶ YT`: Opens the official full song video on YouTube directly (or searches YouTube if no direct track ID is linked).
  * `🎵 Music`: Searches the song on YouTube Music.
  * `🔗 사운드`: Opens YouTube's Shorts sound collection page when available.
  * `📝`: Appends the detected song title (and translation) to the current Short's Memo.
* **자막 / 가사 & 번역**:
  * `CC 자막 추출`: Extracts YouTube captions (manual or auto-generated English/other) into the text box.
  * `가사 찾기`: Searches song lyrics via LRCLIB.
  * `전체 번역`: Translates the entire extracted caption/lyrics (or any text you paste).
  * `실시간 자막 바 표시` *(default OFF)*: Check to display a synced bilingual subtitle bar while the Short plays.

### Troubleshooting
* **New options are missing or not working after an update**: Reload the extension (↻) in `chrome://extensions`, then refresh any open YouTube tabs (`F5`).
* **Video ads are not skipped automatically**: Make sure `영상 광고 건너뛰기 자동 클릭` is on, then check the `F12` console for `[YTW] Skip Ad click failed` and its reason. This option can be changed from the panel on a Shorts page or from the detached window.

---

## Packaging a Release ZIP

Run `package-release.bat` (Windows) or `package-release.ps1` to generate `dist/youtube-shorts-organizer-v<version>.zip` ready for GitHub Releases.

## Versioning Policy

Follows **Semantic Versioning (`MAJOR.MINOR.PATCH`)**:
* `MAJOR`: Breaking changes to storage format or core UX
* `MINOR`: New user-facing features or significant enhancements (resets `PATCH` to `0`)
* `PATCH`: Bug fixes, stability/performance improvements, or small UI tweaks
* Docs/test-only changes do not bump the version. See [CHANGELOG.md](./CHANGELOG.md).

## Author & License

* **Creator**: Baek Hung-Ju (`contact@acegame.com`)
* **License**: **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](./LICENSE). Any modified distributions must also be shared openly under GPL-3.0.
