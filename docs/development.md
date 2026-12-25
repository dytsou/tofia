# 開發說明

使用者說明請看 [README](../README.md)。

- [Tofia（extension 與 userscript）](#tofiaextension-與-userscript)
- [網頁版（frontend 與 backend）](#網頁版frontend-與-backend)

## Tofia（extension 與 userscript）

### Google Cloud 首次設定

`extension/platform/google/auth.ts` 已填好本專案的 client ID，使用者不必處理。只有自己 fork 或改用另一個 Google Cloud 專案時，才需要重做以下步驟。

1. 在 [Google Cloud Console](https://console.cloud.google.com/) 建立專案，啟用 [Google Docs API](https://console.cloud.google.com/apis/library/docs.googleapis.com) 與 [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com)。
2. 在 [Google Auth Platform](https://console.cloud.google.com/auth/overview) 完成基本資料，Audience 選 **External**。在 Data Access 加入 `https://www.googleapis.com/auth/drive.file`。
3. 在 [Clients](https://console.cloud.google.com/auth/clients) 建立 client，類型選 **Web application**，在 **Authorized redirect URIs** 加入：

   ```text
   https://fdhgdjfphjfcngpmdmemihngonjhkppk.chromiumapp.org/
   ```

4. 把取得的 client ID 填入 `extension/platform/google/auth.ts` 的 `CLIENT_ID`，然後 commit。client ID 不是機密；用不到 client secret，請不要 commit。
5. 自己測試時，把帳號加入 **Test users**。要公開給所有人用時，在 Audience 按 **Publish app**。

只使用 `drive.file` 這個非敏感權限，因此不需要敏感權限審核。加入其他權限前請先確認 Google 的審核規定。

`extension/manifest.json` 裡的 `key` 是公開金鑰，用來固定擴充功能 ID，也就是上面網址的開頭，請勿修改。上架 Chrome Web Store 時，商店會分配新的 ID，要把新 ID 的網址也加進 redirect URIs。

不使用「Chrome Extension」類型的 client 與 `chrome.identity.getAuthToken`：它只在已登入帳號的 Google Chrome 有效，在 Edge、Brave 等瀏覽器會出現 `400 invalid_request`。

首頁、隱私權政策與服務條款在 `site/`，改完後重新部署：`cd site && wrangler pages deploy --branch main`。資料的使用方式有變動時，要同步更新 `site/public/privacy.html`。

### 建置與載入

extension 以 TypeScript 與 TSX 撰寫，由 esbuild 打包到 `extension/dist`。TSX 不使用 React：`h`（`src/shared/dom.ts`）直接建立 DOM 元素。之後會變動的元素用 `h("button", …)` 建立，型別才完整；其餘用 TSX。

```bash
pnpm install --filter tofia-extension --filter gdocs-writing-practice
pnpm build:extension
```

在 `chrome://extensions` 按**載入未封裝項目**，選擇 `extension/dist`。擴充功能 ID 固定，先前若是載入 `extension/`，不必移除，直接載入 `extension/dist` 即可。移除會連同設定與題庫一起刪掉。

### 程式結構

依功能分資料夾，測試檔放在各功能旁邊。`src/` 由 extension 與 userscript 共用，平台差異只寫在各自的 platform 檔。

```text
extension/
  icons/       標誌：logo.svg 是原始檔，其餘 PNG 由它輸出（16px 省略鉛筆上的稜線）
  pages/       練習分頁
  people/      六位面試官的模型與貼圖、辦公室背景與光線
  platform/    Chrome 專用
    google/    授權、練習文件與分頁、Docs 與 Drive API
  src/
    app/       組裝與切換畫面、狀態、樣式、通知
    screens/   首頁、作答說明、寫作、面試、成績五個畫面
    question/  題型資料、出題、自訂題目
    writing/   編輯器與評分
    speaking/  面試流程、錄音與評分
      avatar/  three.js 面試官：場景、人物、動作
    scoring/   分數與錯誤分類、成績卡片
    history/   題庫與作答紀錄、從 Google 文件解析與同步
    saving/    文件內容格式、待存佇列、存檔狀態、嵌入的文件
    settings/  API key 與模型設定
    gemini/    Gemini API 呼叫
    drive/     錄音上傳與選項
    shared/    DOM helper、計時
userscripts/gdocs-writing-practice/   userscript 專用的轉接層與 build
```

面試官模型取自 Microsoft Rocketbox（MIT），背景取自 Poly Haven（CC0），來源與修改內容見 `extension/people/NOTICE.md`。面試開始時才執行 three.js，並且只讀取當次那一位的檔案（1 到 2 MB）。userscript 從 GitHub 上同版本的 tag 下載，所以 `people/` 的改動要發布後才會生效。

面試官的性別寫在 `extension/src/speaking/people.ts`，語音依名稱判斷性別，因為瀏覽器不提供這項資訊。要支援新的語音，把名稱加進同一個檔案。

改了 `src/` 之後，要重新 build userscript：`pnpm build:userscript`。腳本的 `@name` 與 `@namespace` 是更新時的識別依據，請勿修改。

### 測試

```bash
pnpm --filter tofia-extension typecheck
pnpm --filter tofia-extension --filter gdocs-writing-practice test
```

### 發布

extension 與 userscript 共用根目錄 `package.json` 的 `version`。在 `main` 上執行：

```bash
pnpm version minor --no-git-tag-version   # 或 patch、major
git commit -am "chore: release v<版本>"
git push
```

`version` script 會同步 `extension/manifest.json` 並重新 build userscript。推上 `main` 後，`.github/workflows/release.yml` 會執行測試；如果這個版本還沒發布過，就建立 GitHub Release，附上 `tofia-extension.zip` 與 `tofia.user.js`。

- 已安裝的 userscript 直接從 `main` 更新，版本號變大時就會收到新版，不會等 CI 完成。推送前請先在本機跑過測試。
- extension 需要使用者自行下載更新。上架 Chrome Web Store 後才能自動更新。

## 網頁版（frontend 與 backend）

較早的獨立版本，需要自行啟動前後端。Writing 與 Speaking 的題目、歷程與錯誤紀錄存在本機的 SQLite。

### 技術架構

#### Frontend
- **Framework**: React (TypeScript) + Vite
- **Routing**: React Router 7
- **Icons**: Lucide React
- **HTTP**: Axios (封裝帶有 Authorization 驗證與模型切換攔截器)
- **UI Components**: Vanilla CSS (現代化卡片式設計)

#### Backend
- **Runtime**: Node.js (Express)
- **Language**: TypeScript (tsx)
- **Database**: Prisma + SQLite
- **AI Engine**: Google Gemini API (`@google/generative-ai`)
- **Validation**: Zod (嚴格校驗 AI 回傳之 JSON 格式)

### 專案結構

```text
tofia/
  extension/                 # Chrome 擴充功能，以及與 userscript 共用的程式 (src/)
  userscripts/               # Userscript 轉接層與安裝檔
  backend/
    prisma/schema.prisma     # 資料庫模型 (Writing + Speaking)
    src/index.ts             # API 路由與驗證中介軟體
    src/services/gemini.ts   # Gemini AI 核心邏輯 (Zod, Timeout, Prompt)
    scripts/                 # API Key 產生工具
    uploads/speaking/        # 使用者口說錄音存檔 (.webm)
  frontend/
    src/api.ts               # API 請求封裝
    src/pages/               # 頁面組件 (包含 Speaking 系列)
    src/types.ts             # 統一型別定義
```

### 環境需求
- Node.js (建議 v20.19 以上)
- pnpm 11+
- Google Gemini API Key (可至 [Google AI Studio](https://aistudio.google.com/apikey) 申請)

### 快速開始

#### 1. 設定環境變數

後端設定 (`backend/.env`)：
```bash
cd backend
cp .env.example .env
```
使用工具產生 API 通行證：
```bash
pnpm generate-api-key -- --write
```
*這會自動在 `.env` 中填入 `API_KEY`。  
記得手動填入你的 `GEMINI_API_KEY`。*

`backend/.env` 範例：

```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="YOUR-GEMINI-API-KEY-HERE"
API_KEY="your-local-api-key"
ALLOWED_ORIGIN="http://localhost:5173"
BIND_ADDRESS="127.0.0.1"
PORT=3001
GEMINI_MODEL="gemini-flash-latest"
GEMINI_MODEL_OPTIONS="gemini-flash-latest,gemini-3.1-flash-lite"
```

前端設定 (`frontend/.env`)：
```bash
cd frontend
cp .env.example .env
```
```env
VITE_API_KEY="your-local-api-key"
```
*請確保 `VITE_API_KEY` 與後端的 `API_KEY` 完全一致。*

Frontend 預設會呼叫同 hostname 的 `3001` port：

```text
http://<frontend-host>:3001/api
```

若需要指定 API endpoint，可在 frontend 設定：

```env
VITE_API_URL="http://localhost:3001/api"
```

#### 2. 安裝與啟動

安裝依賴：
```bash
pnpm install
```

初始化資料庫：
```bash
pnpm prisma:generate
pnpm prisma:push
```

如果要載入 seed data：

```bash
pnpm seed
```

同時啟動 frontend 與 backend：

```bash
pnpm dev
```

預設 API server：

```text
http://localhost:3001
```

若只想單獨啟動其中一邊：

```bash
pnpm dev:backend
pnpm dev:frontend
```

Vite 會顯示可用的本機網址，通常是：

```text
http://localhost:5173
```

### 常用指令

Root workspace：

```bash
pnpm dev
pnpm test
pnpm build
pnpm lint
```

Backend：

```bash
pnpm dev:backend
pnpm prisma:generate
pnpm prisma:push
pnpm prisma:studio
```

- `pnpm generate-api-key`: 產生前後端通訊金鑰。
- `pnpm test`: 執行 Vitest 測試（後端含 Gemini 邏輯測試）。
- `pnpm prisma:studio`: 可視化管理資料庫內容。


### 評分標準與錯誤分類

#### Writing 錯誤分類
- `Grammar and Spelling`: 文法、拼字、時態、句構。
- `Elaboration`: 例子、細節、論點發展與說明完整度
- `Tone and Social Conventions`: 禮貌、語氣、email 格式、討論禮儀
- `Idiomatic Word Choice`: 用字自然度與慣用語。
- `Relevance to Discussion`: 是否回應教授與同學的討論脈絡
- `Adherence to Task`: 是否漏答題目要求、離題或沒有回應 prompt

#### Speaking 錯誤分類
- `Pronunciation and Intelligibility`: 發音清晰度。
- `Fluency and Pausing`: 流暢度與停頓。
- `Rhythm and Intonation`: 語調與節奏。
- `Grammar and Word Choice`: 口說文法與選字。
- `Elaboration`: 內容深度。

### API 安全性
所有 API 請求均受 `requireApiKey` 保護，必須在 Header 帶上：
`Authorization: Bearer <API_KEY>`

系統支援在前端切換 Gemini 模型（Flash/Pro），透過 `X-Gemini-Model` Header 傳遞給後端。

### HTTP API

所有 `/api/*` 路由都需要 header：

```http
Authorization: Bearer <API_KEY>
```

`API_KEY` 需與 frontend 的 `VITE_API_KEY` 相同。

#### `GET /api/questions`

列出所有題目（新到舊）。

**Response `200`:** `Question[]`

```json
{
  "id": 1,
  "type": "Email",
  "title": "...",
  "content": "...",
  "createdAt": "..."
}
```

#### `GET /api/questions/:id`

取得單一題目。

**Response `200`:** `Question`  
**Response `404`:** `{ "error": "Question not found" }`

#### `POST /api/questions`

建立題目；可手動輸入或由 Gemini 自動產生。

**Body:**

```json
{
  "type": "Email",
  "title": "Optional title",
  "content": "Optional prompt",
  "autoGenerate": false
}
```

- `type`: `"Email"` 或 `"Academic"`
- `autoGenerate: true` 時會忽略 `title` / `content`，改由 AI 填入

**Response `200`:** `Question`

#### `DELETE /api/questions/:id`

刪除題目及其 submission、revision、error log（transaction）。

**Response `200`:** `{ "success": true }`

#### `GET /api/questions/:id/latest-submission`

取得該題最新 submission（含 revisions 與 error logs）。

**Response `200`:** submission 物件（含 `revisions[]`，每個 revision 含 `errorLogs[]`）  
**Response `404`:** `{ "error": "No submission found" }`

#### `POST /api/submissions`

儲存並評分作文；每題僅一筆 submission（upsert）。

**Body:**

```json
{
  "questionId": 1,
  "text": "Essay body..."
}
```

- `text` 必填，最長 10000 字元

**Response `200`:**

```json
{
  "submission": {
    "id": 1,
    "questionId": 1,
    "currentText": "...",
    "revisions": []
  },
  "evaluation": { "score": 4, "feedback": "...", "errors": [] },
  "evaluationFailed": false
}
```

當 Gemini 評分失敗時，文章仍會儲存，且 `evaluationFailed` 為 `true`（`evaluation` 可能為 `null`）。

#### `GET /api/error-logs`

列出所有錯誤紀錄（含 revision → submission → question）。

**Response `200`:** error log 陣列；每筆含 `errorType`、`incorrect`、`suggestion`、`explanation`、`important`、`createdAt`。

#### `PATCH /api/error-logs/:id/important`

標記或取消「重要」星號。

**Body:** `{ "important": true }`  
**Response `200`:** 更新後的 error log

### 備註

- Gemini API key 只應放在 `backend/.env`，不要提交到版本控制。
- SQLite database 預設位於 backend Prisma 設定的 `dev.db`。
- 若 AI 產生或評分失敗，請先檢查 `GEMINI_API_KEY`、`GEMINI_MODEL` 與 backend console log。
