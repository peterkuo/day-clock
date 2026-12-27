# day-clock 接手紀錄

## 目標與使用情境
- **專案定位**：`clock` 的高齡／舊平板專版（老人專用｜日夜清楚桌邊日曆鐘），將家中淘汰的舊 iPad／Android 平板變成無印良品風格的實體桌邊日曆鐘。
- **核心設計**：
  1. 超大等寬數字時間＋白話時段詞（清晨／上午／中午／下午／傍晚／晚上／深夜），預設 12 小時制。
  2. 超大國曆年月日與星期幾＋內嵌離線農曆與 24 節氣查表（`lunar.js`，覆蓋 2024–2035，標示初一、十五與節氣）。
  3. 底部「今日一句叮嚀」＋星期一～日固定循環事項（可由家屬預先設定）。
  4. 自動日夜模式（預設 06:00–18:59 柔白紙感高對比、19:00–05:59 低眩光暖琥珀炭黑）＋ Wake Lock 優雅降級。
  5. **零誤觸鐵律**：主畫面完全無設定按鈕，須長按右上角低調圓點 2 秒才解鎖進入家屬設定頁。

## 施工前查核與適用條件
- 查核日期：2026-12-25
- 依據 `webapp-kit/AGENTS.md`、`docs/TASTE.md`、`publishing.md` 與 `simple-stopwatch` 長輩零誤觸精神建立首版 `v001 · Beta`。
- 全裝置支援，優先針對舊平板橫直向自適應與手機畫面優化；瀏覽器腳本嚴守 ES2018 語法並提供 `<dialog>` 無 `showModal()` 降級。

## 預覽編號與檔案分工
- `version.js`：`const RELEASE = 'v001';`（頁首顯示 `v001 · Beta` 與純文字 `by TaiOne`）。
- 瀏覽器端檔案：`index.html`、`style.css`、`lunar.js`、`locales.js`、`home-names.js`、`app.js`、`site.js`、`download.js`、`versions.js`、`sw.js`、`offline.html`、`manifest*.webmanifest`、`icons/app-{180,192,512}.png`。
- 建置與驗收工具：`tools/icons.mjs`、`tools/home.mjs`、`tools/offline.mjs`、`tools/prepare-preview.mjs`、`tools/preview.mjs`、`tools/verify.mjs`、`tools/smoke.mjs`、`tools/publish.mjs`、`tools/history.mjs`。

## 正式站瀏覽統計與清單狀態
- GoatCounter 端點 `https://taione.goatcounter.com/count`，僅於正式站 `https://peterkuo.github.io/day-clock/` 線上頂層瀏覽時送出固定路徑 `/day-clock/` 與標題 `day-clock`。
- Local 測試清單已以 `catalog.mjs --add day-clock` 登記並刷新。
- GitHub 建倉受限於全域 `gh-throttle` 冷卻中（`createRepository` secondary rate limit cooldown 至 `2026-12-25T08:25:36.172Z` / 台灣時間 16:25:36）；本機 `main` 已乾淨提交，待冷卻結束後可接續建倉、推送、開啟 Pages、驗證正式站並投遞 `directory-queue`。

## 已測項目與結果、已知限制
- `node --test tools/verify.mjs`：23/23 全數通過（含 2024–2035 全 4,383 天農曆查表與 ICU 0 誤差對照、18 語系完整性、離線單檔驗證、ES2018 語法檢查、GoatCounter 隱私隔離、R034/R042/R053）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs day-clock`：PASS（0 error, 0 warn）。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs day-clock`：PASS（5/5 gates：clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）。
- 已知限制：舊款 iPadOS 瀏覽器不支援 Web Wake Lock API，已於家屬設定頁提供系統「自動鎖定：永不」搭配插電建議；離線農曆查表覆蓋 2024–2035，超出範圍時安全隱藏農曆列不崩潰。

## 下一步（冷卻解除後接續發布）
1. 冷卻期（`2026-12-25T08:25:36Z`）過後，在 `webapp-kit` 執行 `node tools/gh-throttle.mjs acquire --wait 600 --owner "conv-day-clock"`。
2. 建立公開儲存庫 `peterkuo/day-clock`、設定 About 與 Website `https://peterkuo.github.io/day-clock/`、推送 `main` 並開啟 GitHub Pages（`main` `/`）。
3. 驗證 `https://peterkuo.github.io/day-clock/` 回傳 200 且含 `v001`，再執行 `catalog.mjs --refresh` 與 `directory-queue.mjs enqueue day-clock --version v001 --sha <HEAD_SHA> --url https://peterkuo.github.io/day-clock/`，最後將 `session-status.mjs` 更新為 `done`。

## 補推與公開上架紀錄（2026-12-26）
- **GitHub 儲存庫**：[peterkuo/day-clock](https://github.com/peterkuo/day-clock)（public，`main`）
- **正式網址 / Pages**：[https://peterkuo.github.io/day-clock/](https://peterkuo.github.io/day-clock/)（`main` / `/` 已啟用）
- **交付版本**：`v001`（程式提交 `a46fcb4ad238b9ea30179bf35b70e1e8684fa17b`，純交接紀錄不升版）
- **公開目錄佇列**：已投遞進 `webapp-kit` `directory-queue`，待全批補推完成後合批同步至 `webApps`。

## v002 品質修繕（2026-12-26，依 `docs/REVIEW.md`）
- **版本號**：`v002`（已執行 `node tools/prepare-preview.mjs` 同步重建 `offline.html`）
- **修繕項目**：
  1. **長按防遮擋倒數回饋**：按住 `#settingsDot` 2 秒期間，同步於左側 `#holdHint` 強調膠囊顯示倒數秒數（`2 → 1`），單擊提示延長至 3 秒，徹底消除手指遮住 34px 進度圈盲區。
  2. **「今日叮嚀」跨日自動過期與誤覆寫 Undo**：新增 `dailyNoteDate` 與預設勾選的「僅限今日顯示（明天自動清空）」開關（`#todayOnlyToggle`），跨日自動隱藏並清除過期叮嚀；點選常用快捷叮嚀或清除覆寫現有文字時提供 5 秒「復原剛才內容」微按鈕（`#noteUndoBar` / `#undoNoteBtn`）。
  3. **設定窗 80/20 重排與視覺焦點歸位**：將 `#share`（降為次級線框鈕）、語言、安裝說明、離線下載、版本歷史與頁尾收折進單一 `<details id="moreInfoDetails">`；對話框底部新增唯一實心強調色黏滯主按鈕「完成，回到時鐘」（`#doneSettings`）。
  4. **舊平板與多語相容性補洞**：`dialog[open]` 補齊 `top/right/bottom/left: 0` 與無 `showModal()` 降級背景遮罩（`#dialogBackdrop`，點擊可關閉）；開啟秒數時自動微調 `.time-digits.has-seconds` 字體上限避免 320px 窄屏溢出；新增「顯示農曆與節氣」開關（`#showLunar`）；`URLSearchParams` 加上安全保護回退；全部 18 語系同步補齊 6 組新翻譯鍵。
- **驗收結果**：
  - `node --test tools/verify.mjs`：23/23 PASS
  - `stability-lint.mjs day-clock`：PASS（0 error, 0 warn）
  - `stability-smoke.mjs day-clock`：PASS（5/5 gates）

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
