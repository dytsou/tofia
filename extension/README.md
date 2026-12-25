# Tofia（Chrome 擴充功能）

在仿照 TOEFL 考試的介面練習 Writing（Email、Academic Discussion）與 Speaking（Interview），由 Gemini 出題和評分，結果自動存進你的 Google Doc。

這是非官方練習工具，與 ETS 無關。[隱私權政策](https://tofia.pages.dev/privacy)、[服務條款](https://tofia.pages.dev/terms)。

想存進自己原有的文件，可改用 [userscript 版](../userscripts/gdocs-writing-practice/README.md)，但它不支援把錄音存到 Google Drive。

## 安裝

需要 Google Chrome，或 Edge、Brave 等以 Chromium 為基礎的瀏覽器，以及一個 Google 帳號。

1. 下載 [tofia-extension.zip](https://github.com/dytsou/tofia/releases/latest/download/tofia-extension.zip) 並解壓縮。
2. 在 Chrome 網址列輸入 `chrome://extensions`，打開右上角的**開發人員模式**。
3. 按**載入未封裝項目**，選擇解壓縮後的 `tofia-extension` 資料夾。請不要移動或刪除這個資料夾，否則擴充功能會失效。
4. 點 Tofia 圖示，按右下角的 **Settings**，貼上 [Gemini API key](https://aistudio.google.com/apikey) 後按 **Save settings**。存檔前會先確認 key 可用。

擴充功能不會自動更新。要更新時，下載新的 zip，用裡面的檔案取代原本的資料夾，再到 `chrome://extensions` 按 Tofia 的重新整理圖示。設定和草稿會保留。

## 使用方式

1. 點擴充功能圖示，選題型後按 **Generate question**；或展開 **Use my own question** 用自己的題目：裡面已填好該題型的範例，照格式替換成你的題目即可。第一次會跳出 Google 授權，按允許即可。
2. 看完作答說明後按 **Begin**，這時才會顯示題目並開始計時。
3. **Writing**：左邊是題目，右邊作答，Email 題會顯示收件人與主旨，不用自己寫。可用 Cut、Paste、Undo、Redo，也可隱藏時間與字數。寫完按 **Submit** 評分並存檔。與正式考試不同，倒數歸零後仍可繼續寫，評分後也可按 **Revise my answer** 修改再評。
4. **Speaking**：立體的面試官會唸出題目，不顯示文字。面試官共有六位，每次換一位，聲音會配合性別；電腦只有女聲或男聲時，就只出現那個性別的面試官。每題錄音 45 秒，四題結束後自動評分並存檔。第一次請允許麥克風。

成績頁除了分數、回饋和修改建議，還有 **Polished version**：保留你的想法，改寫成高分水準的完整文章或口說稿，也會一起存進文件。

### 題庫與紀錄

題目一產生就會保存，沒練也會留著。首頁的 **Your questions** 列出所有練習過的題目：

- **Practice again**：重新練習同一題，結果存進同一個文件分頁。
- **View records**：看每次的作答、分數、回饋與潤飾版，也可以接著上次的作答修改。
- **Delete**：刪除題目與紀錄，**連同它在 Google 文件裡的整個分頁**。雲端硬碟裡的錄音不會刪除。誤刪時，可以從 Google 文件的「檔案 → 版本記錄」找回分頁內容。

清單以 Google 文件為準：打開首頁時會自動同步，也可以按 **Sync with Google Docs** 立即更新。

- 只要「Tofia Practice」裡有、而且格式讀得懂的練習，都會出現在清單，換電腦或重新安裝也一樣。
- 在文件裡修改題目、作答或分數，清單會跟著變；刪除分頁，題目也會從清單消失。
- 請保留 `=== TOEFL Practice ===`、`## Score` 這類標題行，Tofia 靠它們辨識內容。自己寫的筆記不影響，會直接略過。
- 1.3.0 以前的練習都在同一個分頁，現在會拆成一題一題。這些題目重練時會開新的分頁；要刪除的話，請直接在文件裡刪除文字。

### 練習文件

第一次出題時會在你的雲端硬碟建立 **Tofia** 資料夾，裡面有一份 **Tofia Practice** 文件；口說錄音也放在這個資料夾。之前散落在外的 Tofia 檔案會一起移進來，連結不變。每次練習都有自己的分頁，以日期、時間和題目命名，例如「2026-12-25 13:05:42 Email: Library hours」。

首頁和成績頁的右側會直接顯示這份文件，並打開目前練習的分頁，可以在裡面閱讀和編輯。作答和面試時不會顯示。按 **Hide Doc** 可以隱藏；點畫面下方的 **Saves to** 會在新的瀏覽器分頁開啟。

- 如果右側要求登入或看不到文件，表示瀏覽器封鎖了第三方 Cookie，或目前登入的是另一個 Google 帳號，請改用 **Saves to** 開啟。
- 分頁數量達到 Google 的上限時，會自動建立新的一份文件繼續存。
- 資料夾和文件都可以改名或移動，移走的檔案不會再被搬回來。換一台電腦、登入同一個帳號時，會繼續使用同一份。
- 刪除後，下次出題會建立新的一份。
- 擴充功能只能存取自己建立的檔案，看不到你雲端硬碟的其他內容，所以無法存進原有的文件。

### 把錄音存到 Google Drive（選用）

在 Speaking 的作答說明頁勾選 **Save recordings to my Google Drive**。之後評分時會先上傳錄音，文件中每題會附上錄音的超連結。

- 預設關閉，可隨時勾選或取消。只影響之後評分的錄音。
- 錄音放在 **Tofia** 資料夾，只有你能開啟。分享 Google Doc 時，錄音要另外分享。
- 上傳失敗時錄音會留在成績頁，可再按一次評分；取消勾選則可直接評分，不上傳。

## 存檔失敗時

- 只有在 Google 確認寫入後才算存檔成功。失敗時內容會保留，關掉重開也還在，可按 **Try saving again** 重試。
- Writing 評分失敗時，作文仍會存入文件，並標記 `GRADING FAILED`。
- Speaking 評分失敗時，錄音留在成績頁，可再按一次評分。

## 限制

- 沒有開啟 Google Drive 選項時，Speaking 錄音在關閉或重新整理練習分頁後就會消失，文件只保存逐字稿、分數與回饋。
- 題目、作答與錄音會傳送給 Google Gemini。API key 只存在這個 Chrome 設定檔裡。
