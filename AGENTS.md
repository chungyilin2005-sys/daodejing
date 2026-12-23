# AGENTS.md

給接手這個專案的 AI 代理的工作說明。功能細節以 `SPEC.md` 為準，資料來源與校勘以 `SOURCES.md` 為準。架構與規則沿用《心經》專案（chungyilin2005-sys/xinjing）。

## 專案概要

《道德經》讀誦與描寫網頁，附黃元吉《道德經注釋》。單一 HTML 檔，主要在 Android 手機的 Chrome 上使用，發布為 claude.ai Artifact 與 GitHub Pages。

## 檔案結構

```
daodejing/
├── README.md                       給使用者的簡介
├── CHANGELOG.md                    更新紀錄（使用者看得懂的話，新的在上）
├── TODO.md                         待辦與待使用者確認的事
├── index.html                      建置產物（勿手改）
├── src/daodejing.template.html     原始碼：HTML + CSS + JS
├── tools/fetch_notes.py            下載維基文庫原始碼（固定 oldid）→ 解析 → 簡轉繁 → data/
├── tools/textdata.py               讀 data/ 並套用 data/corrections.json（build 與 tts 共用）
├── tools/build.py                  子集化字體、內嵌資料／圖示／錄音 → index.html
├── tools/tts_edge.py               edge-tts 逐章逐句產生經文錄音（可接續的 MP3）→ audio/
├── tools/make_review.py            校勘等待確認事項的審閱頁 → review/（配 review.template.html）
├── tools/make_plain_review.py      白話逐句對照頁 → review/（配 plain_review.template.html，供使用者選讀、提意見）
├── tools/notes_plain.py            注釋白話起草輔助（dump／merge／check）
├── data/chapters.json              81 章：章序、章名、經文、經文附註位置（fetch 產生，勿手改）
├── data/notes/01.txt～81.txt       各章注釋（段落以空行分隔；fetch 產生，勿手改）
├── data/preface.txt                黃元吉自序（fetch 產生，勿手改）
├── data/convert_rules.json         簡轉繁一對多字的上下文規則
├── data/corrections.json           使用者確認過的錄入錯字修正（67 條，建置時套用）
├── data/corrections.proposed.json  校勘建議（未套用）
├── data/plain.json                 經文白話（Claude 依黃元吉注意譯；可手改，見下方規則）
├── data/plain_notes.json           注釋與自序白話（每段大意；可手改，見下方規則）
├── data/raw/source.json            來源網址、oldid、SHA-1、取得日期
├── data/raw/*.wiki                 下載的原始碼（含蕭天石例言，不進 git）
├── audio/                          錄音與 manifest.json（產生後才有）
├── fonts/                          霞鶩文楷 TC 完整字體、子集、授權說明
├── icons/icon-512.png              「道」字圖示（建置時產生）
└── samples/                        錄音格式試聽樣本（不進 git）
```

## 修改流程

1. 介面與功能只改 `src/daodejing.template.html`。
2. 文字只能經由以下途徑改變：
   - 轉換問題 → `data/convert_rules.json`，再執行 `python tools/fetch_notes.py --offline`。
   - 錄入錯字 → 使用者確認後加進 `data/corrections.json`。**不可直接改 `data/` 下 fetch 產生的檔案，也不可自行修字。**
   - 白話 → 改 `data/plain.json`；注釋白話 → 改 `data/plain_notes.json`（都是使用者提出意見時才改，不自行潤飾）。
3. 建置：
   ```bash
   pip install fonttools brotli pillow opencc
   python tools/build.py
   ```
4. 依 `SPEC.md` 第 7 節驗收；有功能變更時同步更新 `SPEC.md`。
5. 使用者看得到的變更，在 `CHANGELOG.md` 最上面加一條（用使用者聽得懂的話）；新出現的待確認事項寫進 `TODO.md`，完成的劃掉或移走。

## 必須遵守的規則

### 不可違反

- **注釋全文只來自維基文庫 oldid 2315999**，不可憑記憶生成、補寫或改寫。更換版本號須經使用者同意，並更新 `SOURCES.md`。
- **白話只來自 `data/plain.json`**，依黃元吉注意譯、只譯經文。2026-11-11 使用者表示無法逐句審閱，交由 Claude 起草並自行校對定稿（`ok: true` 表示 Claude 已校對；`ok: false` 的句子不進網頁）。頁面必須標示「白話：Claude 依黃元吉注意譯，未經專家審訂，僅供參考」，不可寫成使用者或專家審定。定稿後的句子只依使用者的意見修改，不自行潤飾。經文校勘改到某句時，`build.py` 會因 `jing` 不符而停止，須重譯該句並告知使用者。
- **注釋白話只來自 `data/plain_notes.json`**：2026-11-13 使用者決定注釋與自序也加白話，精簡成每段大意、不逐句照翻；Claude 起草並自行校對，頁面標示「注釋白話：Claude 依黃元吉注整理大意，未經專家審訂，僅供參考」。注釋白話不朗讀。注釋校勘改到某段時，`build.py` 會因 `sha` 不符而停止，須重寫該段並告知使用者。
- **不收錄蕭天石例言**；`data/raw/*.wiki` 不可提交到 git。
- **單一檔案、零外部資源**：不可引用 CDN、外部圖片、外部字體或任何網路請求。
- **不可修改顯示用的經文來修正讀音**，讀音問題只改 `SAY`（見 `SPEC.md` 3.3）。
- **儲存格式向後相容**：`dd.*` 鍵與筆畫格式裡有使用者的描寫紀錄。改經文（校勘）會使某章字序改變，已有紀錄時必須寫遷移程式。不可使用 `xj.*` 鍵。
- **夜間配色兩處同步**：`@media (prefers-color-scheme: dark)` 與 `:root[data-theme="dark"]`。
- 推上 GitHub 前先問使用者。

### 慣例

- 介面文字繁體中文、台灣用語，引號「」。
- JS 維持 ES5 風格（`var`、`function`），不引入框架。
- `localStorage`、`indexedDB`、`claude.use()` 都包 try/catch 或 `.catch()`。
- canvas 顏色用 `css("--變數")` 讀取（匯出圖片除外）；畫字前先 `document.fonts.load()`。
- 觸控區至少 44 × 44 px。
- **注意**：在某些代理工具中輸入 `\uXXXX` 會被直接轉成字元。範本裡的正規表示式範圍（如 `\u3400-\u9fff`）必須保持跳脫寫法，否則字體子集會混入不需要的字。

## 朗讀相關注意事項

同《心經》，不要回退：

- 手機語音：逐句送出（長文字約 15 秒會中斷）；暫停 = `cancel()` 後記住位置；用遞增的 `token` 讓舊回呼失效；監聽 `voiceschanged`。
- Claude 語音：整句一行送出，可用平台 `pause()`／`resume()`；`not_granted` 時不可自動改用手機語音。開了「朗讀注釋」或「朗讀白話」時，經文、白話、注釋要放在同一次 `speak()`（id 分別為 `j:起-迄`、`p:序`、`n:段:句`），避免沒有使用者手勢。
- 注釋與白話都沒有預錄；預錄引擎時改用 Claude 語音或手機語音。白話「逐句交錯」且引擎是預錄時：手機有中文語音就經文照用預錄、白話用手機語音穿插（`mixedRec()`）；沒有手機中文語音才改用 Claude 語音念經文。不要每句在預錄與 Claude 語音間切換，會一直卡在需要使用者手勢。白話不要做預錄，會超過 16 MB。
- 預錄：一章接成**一條音訊**播放，播放中不換 `audio.src`、不用 `setTimeout` 接下一句（Android Chrome 背景只讓網頁換一兩次音檔，關螢幕會停）。錄音必須是可接續格式 `cat-24k`／`cat-32k`（見 `SPEC.md` 3.3）。逐句交錯的白話是在句後停頓暫停錄音、念完再 `play()` 同一條。關螢幕時只念經文（使用者決定）。
- 預錄只錄經文。改了經文（含校勘）或 `SAY` 就要重新產生錄音再建置。edge-tts 是非公開介面，出現 403 先升級套件；不要用偽造標頭繞過。
- 錄音格式（`tts_edge.py --format`）會影響檔案大小，Artifact 上限 16 MB，見 `SPEC.md` 第 5 節。

## 測試

用 Playwright 在 360 × 740、`device_scale_factor=2`、`has_touch=True` 檢查。可用 `add_init_script` 換成假的 `speechSynthesis`（`speak()` 後立即呼叫 `onend`）來驗證經文→注釋的接續、暫停、停止與「從某段開始」。

Playwright 無法驗證實際聲音、Claude 語音、Android 檔案選擇器與 `downloads` 能力；回報時要明確列出哪些只在模擬環境測過。

## 發布

- Artifact 能力：`{"downloads": true, "tts": {}}`，圖示用「道」字對應的通用詞（如 `book`）。
- 主頁 Artifact 網址：https://claude.ai/artifact/MQV97YqSC9vSi4KjKyKqW5（2026-11-11 首次發布）。
- 更新既有頁面時帶原本的 Artifact 網址；描寫紀錄依網址存在瀏覽器，換網址等於紀錄消失。
- 小幅修改可直接改已發布頁面，但之後要套回範本。

## 授權

經文與黃元吉注釋為公有領域。霞鶩文楷 TC 採 SIL OFL 1.1，見 `fonts/FONT-LICENSE.md`。

## NoUploadWeb 共用頁尾（2026-12-20）

網站現在的網址是 https://nouploadweb.com/daodejing/（帳號主站掛了自訂網域，舊的 github.io 網址會自動轉過來）。設定面板（`#settings`）最後面，「清除所有描寫」按鈕下方，有 `#nuw-footer` 和 `<script src="/shared/nuw.js" defer>`，會從同網域讀 `/tools.json` 畫出「你可能也會用」。這兩個檔案在 `chungyilin2005-sys.github.io` repo，讀不到時只留一行回首頁連結，不影響本工具。`<head>` 裡另有搜尋與分享用的 description、canonical、og 標記。`src/daodejing.template.html` 和建置出來的 `index.html` 都已加上；重新建置時會從範本帶過去。不要刪掉這些。


## 使用說明與常見問題（2026-12-20）

頁面上的「怎麼用」和「常見問題」是寫死在 HTML 裡的文字（比照購物清單，Google 也讀得到）。改了按鈕名稱、功能或資料存放方式時，記得一起改這段說明，不然說明會和畫面對不上。

## 離線與安裝（PWA，2026-12-23）

- `manifest.webmanifest`、`sw.js` 在根目錄，手寫、不經 `build.py`。範本只在 https 且非 claude.ai 時才掛上它們，Artifact 版維持零網路請求。
- `sw.js` 存整個 `index.html`（含內嵌的錄音與字體）。有網路時一律先拿新版，只改 `index.html` 不必動 `VERSION`；改 manifest 或圖示才加一。
- 安裝按鈕（`#installBtn`）只放在設定面板最下方，不做彈出或頂端提示。
- `icons/icon-192.png` 和 `icon-512.png` 一樣由 `build.py` 產生。
