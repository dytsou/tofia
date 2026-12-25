# Tofia（userscript 版）

在 Google 文件上開啟仿照 TOEFL 考試的全螢幕介面，練習 Writing 與 Speaking，由 Gemini 評分，結果直接存進你開啟的那份文件。

想把錄音存到 Google Drive，或希望存檔更穩定，請改用 [Chrome 擴充功能](../../extension/README.md)。兩者擇一使用即可，設定與草稿不共用。

這是非官方練習工具，與 ETS 無關。[隱私權政策](https://tofia.pages.dev/privacy)、[服務條款](https://tofia.pages.dev/terms)。

## 安裝

1. 安裝 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 開啟 [`toefl-writing-practice.user.js`](https://raw.githubusercontent.com/dytsou/tofia/main/userscripts/gdocs-writing-practice/toefl-writing-practice.user.js) 並按安裝。它在管理器中的名稱是「TOEFL Writing Practice (Google Docs)」。
3. 開啟 Google Doc，按右上角的 **Tofia** 開啟全螢幕練習，在右下角的 **Settings** 貼上 [Gemini API key](https://aistudio.google.com/apikey)。

操作方式見[擴充功能的說明](../../extension/README.md#使用方式)。按右下角的按鈕可回到文件，Writing 的計時會暫停，回來後繼續；面試進行中要先按 **Stop interview** 才能離開。每份文件各有自己的練習進度，題庫（**Your questions**）則是所有文件共用，存在腳本管理器裡，不會和文件內容同步；重新練習時，結果會存進目前開啟的文件。刪除題目只會從題庫移除，文件裡的內容要自己刪。

## 限制

- Speaking 錄音不會存檔，重新整理頁面後就會消失。文件只保存逐字稿、分數與回饋。
- 存檔依賴 Google 文件的編輯器，Google 改版時可能暫時失效。

## 存檔失敗時

腳本貼上後會讀回文件，確認內容存在才算成功。如果顯示尚未存檔，先按 **Back to Doc** 在文件內點一下，再按 **Try saving again**；或按 **Copy the text and dismiss** 自行貼上。文件若停用下載，腳本無法讀回確認，請改用擴充功能。
