<div align="center">
  <a href="https://github.com/dytsou/tofia" target="_blank" rel="noopener noreferrer">
    <img
      src="site/public/social-preview.svg"
    />
  </a>
</div>

![Language: Swift](https://img.shields.io/badge/Language-Swift-F05138?logo=swift&logoColor=white)
![macOS 13+](https://img.shields.io/badge/macOS-13%2B-000000?logo=apple&logoColor=white)
[![Build & Release](https://github.com/dytsou/ProxiMeeting/actions/workflows/build.yml/badge.svg)](https://github.com/dytsou/ProxiMeeting/actions/workflows/build.yml)
[![Latest Release](https://img.shields.io/github/v/release/dytsou/ProxiMeeting?display_name=tag&sort=semver)](https://github.com/dytsou/ProxiMeeting/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)


語言：**繁體中文** ・ [English](README.md)

在仿照 TOEFL 考試的介面練習口說和寫作，由 AI 評分，結果自動存進你的 Google Docs。免費使用，不用架設任何東西。

[**官方網站**](https://tofia.pages.dev) ・ [隱私權政策](https://tofia.pages.dev/privacy) ・ [服務條款](https://tofia.pages.dev/terms)

## 可以練什麼


| 題型                               | 時間          | 練習方式             |
| -------------------------------- | ----------- | ---------------- |
| Write an Email                   | 7 分鐘        | 依情境寫一封信          |
| Write for an Academic Discussion | 10 分鐘       | 回應教授的問題與同學的看法    |
| Take an Interview                | 4 題，每題 45 秒 | 聽立體的面試官提問，直接開口回答 |


題目可以由 AI 產生，也可以貼上自己的。每一題都會保存，之後可以重練或查看過去的紀錄。每次作答都會得到：

- 0 到 5 分的預估分數
- 整體回饋
- AI 潤飾版：保留你的想法，改寫成高分水準的完整文章
- 逐項的錯誤與修改建議

## 選擇版本


|                    | Chrome 擴充功能                       | Userscript                                                        | 網頁版（本地執行）                                  |
| ------------------ | --------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| 適合                 | 大多數人                              | 想把結果存進自己原有的文件                                                     | 所有東西都在自己的電腦上執行                                  |
| 結果存到               | 自動建立的練習文件，每次練習一個分頁                | 目前開啟的 Google 文件                                                   | 電腦上的本地資料庫                                        |
| 在練習畫面裡看文件          | 可以                                | 不需要，本來就在文件上                                                       | 不適用，不使用 Google 文件                                |
| 把錄音存到 Google Drive | 可以                                | 不支援                                                               | 不支援，錄音只存在自己的電腦上                                 |
| 需要                 | Chrome、Edge 或 Brave，以及 Google 帳號  | Tampermonkey 或 Violentmonkey                                      | Node.js 與 pnpm                                  |
| 安裝說明               | [**安裝擴充功能**](extension/README.md) | [**安裝 userscript**](userscripts/gdocs-writing-practice/README.md) | [**在本地執行**](docs/development.md#web-version-frontend-and-backend) |


所有版本都需要一組自己的 [Gemini API key](https://aistudio.google.com/apikey)，可以免費申請。擴充功能與 userscript 貼上一次就好；網頁版則是寫在後端的設定檔裡。

## 常見問題

**分數準確嗎？**
分數是 AI 的預估，只供練習參考，不是官方成績。

**我的作答會傳到哪裡？**
題目、作答和錄音會傳給 Google Gemini 評分，結果存在你自己的 Google Docs。開發者收不到任何內容。使用免費的 API key 時，Google 可能會用這些內容改善產品，所以請不要寫入個人或敏感資訊。

**要付費嗎？**
Tofia 免費。Gemini 有免費額度，超過後可以等額度恢復，或改用付費的 key。

**有年齡限制嗎？**
依 Gemini API 的條款，使用者必須年滿 18 歲。

## 問題回報

請到 [GitHub Issues](https://github.com/dytsou/tofia/issues) 告訴我們。內容是公開的，請不要貼上 API key 或個人資料。