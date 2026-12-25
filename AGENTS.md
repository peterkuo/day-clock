# day-clock 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節，或備援的 [完整規則快照](docs/WEBAPP-RULES.md)。本專案具體例外優先。使用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、以及共用庫 `stability-lint.mjs` / `stability-smoke.mjs`，確認 `offline.html` 與來源一致且通過所有驗收。
- 收到明確「存檔並發布」或全權授權後，確認乾淨的 `main` 與遠端目的地，執行發布並同步公開目錄（或投遞箱）與 Local 測試清單。

## 本專案特有需求

- **定位**：把家中淘汰舊 iPad／Android 平板變成「無印良品實體桌邊日曆鐘」，讓長輩經過瞄一眼就知道現在幾點、白天還是晚上、今天星期幾與農曆，完全免操作。
- **零誤觸鐵律**：主畫面**完全沒有設定按鈕**，僅保留右上角極低調圓點，須「長按 2 秒」才解鎖進入家屬設定頁（桌機另支援 `?` 快捷鍵）。單擊僅在角落顯示短暫不遮擋的文字提醒並自動消失。
- **ES2018 相容性**：所有瀏覽器執行檔（`lunar.js`、`locales.js`、`home-names.js`、`app.js`、`site.js`、`download.js`、`versions.js`）嚴守 ES2018 語法，禁用 `?.`、`??`、`||=`、`replaceAll`、`Object.hasOwn`、`catch {}` 等新語法，且 `<dialog>` 須保留不依賴 `showModal()` 的降級機制以支援舊款 iPad／平板。
- **離線農曆查表**：使用內嵌 `lunar.js`（覆蓋 2024–2035 農曆與 24 節氣，標示初一／十五／節氣），不得於執行期依賴不穩定的 `Intl` 中文農曆。
- **發布目的地**：公開儲存庫 [peterkuo/day-clock](https://github.com/peterkuo/day-clock)，以 `main` 根目錄發布至 [https://peterkuo.github.io/day-clock/](https://peterkuo.github.io/day-clock/)。
