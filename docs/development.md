# Development notes

For user documentation, see the [README](../README.md).

- [Tofia (extension and userscript)](#tofia-extension-and-userscript)
- [Web version (frontend and backend)](#web-version-frontend-and-backend)

## Tofia (extension and userscript)

### One-time Google Cloud setup

`extension/platform/google/auth.ts` already contains this project's client ID, so users do not need to do anything. Repeat these steps only if you fork the project or switch to another Google Cloud project.

1. Create a project in the [Google Cloud Console](https://console.cloud.google.com/), and enable the [Google Docs API](https://console.cloud.google.com/apis/library/docs.googleapis.com) and the [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
2. Complete the basic information in [Google Auth Platform](https://console.cloud.google.com/auth/overview), and choose **External** as the audience. Under Data Access, add `https://www.googleapis.com/auth/drive.file`.
3. In [Clients](https://console.cloud.google.com/auth/clients), create a client of the type **Web application**, and add this to **Authorized redirect URIs**:

   ```text
   https://fdhgdjfphjfcngpmdmemihngonjhkppk.chromiumapp.org/
   ```

4. Put the client ID you get into `CLIENT_ID` in `extension/platform/google/auth.ts`, then commit. The client ID is not a secret. You do not need the client secret, so do not commit it.
5. To test yourself, add your account under **Test users**. To open the app to everyone, press **Publish app** in the audience settings.

Only the non-sensitive `drive.file` scope is used, so no sensitive-scope review is needed. Check Google's review rules before you add any other scope.

The `key` in `extension/manifest.json` is a public key that fixes the extension ID, which is the prefix of the URL above. Do not change it. When you publish to the Chrome Web Store, the store assigns a new ID, and the URL with the new ID must be added to the redirect URIs.

Do not use the "Chrome Extension" client type or `chrome.identity.getAuthToken`: it works only in Google Chrome with a signed-in profile, and in browsers such as Edge and Brave it fails with `400 invalid_request`.

The home page, privacy policy and terms of service live in `site/`. After changing them, redeploy with `cd site && wrangler pages deploy --branch main`. If the way data is used changes, update `site/public/privacy.html` as well.

### Build and load

The extension is written in TypeScript and TSX and bundled by esbuild into `extension/dist`. TSX does not use React: the `h` helper (`src/shared/dom.ts`) creates DOM elements directly. Elements that change later are created with `h("button", …)` so their types are complete; the rest use TSX.

```bash
pnpm install --filter tofia-extension --filter gdocs-writing-practice
pnpm build:extension
```

On `chrome://extensions`, click **Load unpacked** and choose `extension/dist`. The extension ID is fixed. If you previously loaded `extension/`, you do not need to remove it; just load `extension/dist`. Removing the extension deletes its settings and question list.

### Project structure

Code is grouped into folders by feature. Tests sit next to the code they test. `src/` is shared by the extension and the userscript; platform differences live only in each version's platform files.

```text
extension/
  icons/       Logo: logo.svg is the source, the other PNGs are exported from it (16px omits the pencil's edge line)
  pages/       The practice tab
  people/      Six interviewers: models and textures, the office background and its light
  platform/    Chrome-specific code
    google/    Authorization, practice Doc and tabs, Docs and Drive APIs
    extension.ts
  src/
    app/       Assembly and screen switching, state, styles, notices
    screens/   Home, directions, writing, interview and results screens
    question/  Task data, question generation, custom questions
    writing/   Editor and grading
    speaking/  Interview flow, recording and grading
      avatar/  three.js interviewer: scene, poses, loading
    scoring/   Scores, error categories, result cards
    history/   Question list and records, reading and syncing from Google Docs
    saving/    Document text format, pending-save queue, save status, embedded Doc
    settings/  API key and model settings
    gemini/    Gemini API calls
    drive/     Recording upload and option
    shared/    DOM helper, timers
userscripts/gdocs-writing-practice/   Adapter layer and build for the userscript
```

The interviewers' models come from Microsoft Rocketbox (MIT), and the background from Poly Haven (CC0). Sources and changes are listed in `extension/people/NOTICE.md`. three.js starts only when an interview starts, and it reads only the files of the one interviewer shown (1 to 2 MB). The userscript downloads them from the same version tag on GitHub, so changes under `people/` take effect only after a release.

The interviewers' genders are defined in `extension/src/speaking/people.ts`. Browsers do not report a voice's gender, so voices are matched by name. To support a new voice, add its name to the same file.

After changing `src/`, rebuild the userscript with `pnpm build:userscript`. The `@name` and `@namespace` of the script identify it on update, so do not change them.

### Tests

```bash
pnpm --filter tofia-extension typecheck   # does not include test files
pnpm --filter tofia-extension --filter gdocs-writing-practice test
```

### Release

The extension and the userscript share the `version` in the root `package.json`. On `main`, run:

```bash
pnpm version minor --no-git-tag-version   # or patch, major
git commit -am "chore: release v<version>"
git push
```

The `version` script updates `extension/manifest.json` and rebuilds the userscript. After a push to `main`, `.github/workflows/release.yml` runs the tests, and if this version has not been released yet, it creates a GitHub Release with `tofia-extension.zip` and `tofia.user.js` attached.

- An installed userscript updates directly from `main` when the version number goes up, without waiting for CI. Run the tests locally before you push.
- Users must download extension updates themselves. After the Chrome Web Store listing, updates will be automatic.

## Web version (frontend and backend)

An older standalone version that needs the frontend and backend started by hand. Questions, records and error logs for Writing and Speaking are stored in a local SQLite database.

### Tech stack

#### Frontend
- **Framework**: React (TypeScript) + Vite
- **Routing**: React Router 7
- **Icons**: Lucide React
- **HTTP**: Axios (wrapped with an interceptor for the Authorization header and model switching)
- **UI components**: Vanilla CSS (modern card design)

#### Backend
- **Runtime**: Node.js (Express)
- **Language**: TypeScript (tsx)
- **Database**: Prisma + SQLite
- **AI engine**: Google Gemini API (`@google/generative-ai`)
- **Validation**: Zod (strictly validates the JSON returned by the AI)

### Project structure

```text
tofia/
  extension/                 # Chrome extension, and the code shared with the userscript (src/)
  userscripts/               # Userscript adapter layer and install file
  backend/
    prisma/schema.prisma     # Database models (Writing + Speaking)
    src/index.ts             # API routes and validation middleware
    src/services/gemini.ts   # Gemini AI core logic (Zod, timeout, prompts)
    scripts/                 # API key generator
    uploads/speaking/        # Stored user speaking recordings (.webm)
  frontend/
    src/api.ts               # API request wrapper
    src/pages/               # Page components (including the Speaking pages)
    src/types.ts             # Shared type definitions
```

### Requirements
- Node.js (v20.19 or newer recommended)
- pnpm 11+
- A Google Gemini API key (get one at [Google AI Studio](https://aistudio.google.com/apikey))

### Quick start

#### 1. Set environment variables

Backend settings (`backend/.env`):
```bash
cd backend
cp .env.example .env
```
Generate the API passcode with the tool:
```bash
pnpm generate-api-key -- --write
```
*This fills `API_KEY` into `.env` automatically.
Remember to fill in your `GEMINI_API_KEY` by hand.*

Example `backend/.env`:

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

Frontend settings (`frontend/.env`):
```bash
cd frontend
cp .env.example .env
```
```env
VITE_API_KEY="your-local-api-key"
```
*`VITE_API_KEY` must match the backend's `API_KEY` exactly.*

The frontend calls port `3001` on the same hostname by default:

```text
http://<frontend-host>:3001/api
```

To set the API endpoint explicitly, configure the frontend with:

```env
VITE_API_URL="http://localhost:3001/api"
```

#### 2. Install and start

Install dependencies:
```bash
pnpm install
```

Initialize the database:
```bash
pnpm prisma:generate
pnpm prisma:push
```

To load seed data:

```bash
pnpm seed
```

Start the frontend and backend together:

```bash
pnpm dev
```

The default API server:

```text
http://localhost:3001
```

To start only one side:

```bash
pnpm dev:backend
pnpm dev:frontend
```

Vite shows the local URLs it uses, usually:

```text
http://localhost:5173
```

### Common commands

Root workspace:

```bash
pnpm dev
pnpm test
pnpm build
pnpm lint
```

Backend:

```bash
pnpm dev:backend
pnpm prisma:generate
pnpm prisma:push
pnpm prisma:studio
```

- `pnpm generate-api-key`: generates the key for frontend-backend communication.
- `pnpm test`: runs the Vitest tests (the backend includes tests of the Gemini logic).
- `pnpm prisma:studio`: browse the database visually.

### Scoring criteria and error categories

#### Writing error categories
- `Grammar and Spelling`: grammar, spelling, tense, sentence structure.
- `Elaboration`: examples, details, development and completeness of points.
- `Tone and Social Conventions`: politeness, tone, email format, discussion etiquette.
- `Idiomatic Word Choice`: natural word choice and idioms.
- `Relevance to Discussion`: whether the response engages with the professor's and classmates' discussion.
- `Adherence to Task`: whether required points are missing, the response goes off topic, or it does not answer the prompt.

#### Speaking error categories
- `Pronunciation and Intelligibility`: clarity of pronunciation.
- `Fluency and Pausing`: fluency and pauses.
- `Rhythm and Intonation`: intonation and rhythm.
- `Grammar and Word Choice`: spoken grammar and word choice.
- `Elaboration`: depth of content.

### API security
Every API request is protected by `requireApiKey` and must send this header:
`Authorization: Bearer <API_KEY>`

The frontend lets you switch the Gemini model (Flash/Pro); the choice is sent to the backend in the `X-Gemini-Model` header.

### HTTP API

Every `/api/*` route requires this header:

```http
Authorization: Bearer <API_KEY>
```

`API_KEY` must be the same as the frontend's `VITE_API_KEY`.

#### `GET /api/questions`

Lists all questions, newest first.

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

Gets one question.

**Response `200`:** `Question`
**Response `404`:** `{ "error": "Question not found" }`

#### `POST /api/questions`

Creates a question, either typed in by hand or generated by Gemini.

**Body:**

```json
{
  "type": "Email",
  "title": "Optional title",
  "content": "Optional prompt",
  "autoGenerate": false
}
```

- `type`: `"Email"` or `"Academic"`
- With `autoGenerate: true`, `title` and `content` are ignored and the AI fills them in.

**Response `200`:** `Question`

#### `DELETE /api/questions/:id`

Deletes a question with its submissions, revisions and error logs (in one transaction).

**Response `200`:** `{ "success": true }`

#### `GET /api/questions/:id/latest-submission`

Gets the latest submission for the question (with `revisions` and error logs).

**Response `200`:** the submission object (with `revisions[]`; each revision has `errorLogs[]`)
**Response `404`:** `{ "error": "No submission found" }`

#### `POST /api/submissions`

Saves and grades an essay. Each question has one submission (upsert).

**Body:**

```json
{
  "questionId": 1,
  "text": "Essay body..."
}
```

- `text` is required, up to 10000 characters.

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

If Gemini grading fails, the essay is still saved and `evaluationFailed` is `true` (`evaluation` may be `null`).

#### `GET /api/error-logs`

Lists all error logs (with revision → submission → question).

**Response `200`:** an array of error logs; each has `errorType`, `incorrect`, `suggestion`, `explanation`, `important` and `createdAt`.

#### `PATCH /api/error-logs/:id/important`

Marks or unmarks the "important" star.

**Body:** `{ "important": true }`
**Response `200`:** the updated error log

### Notes

- The Gemini API key belongs only in `backend/.env`. Do not commit it to version control.
- The SQLite database is at `dev.db` by default, as set in the backend's Prisma configuration.
- If AI generation or grading fails, first check `GEMINI_API_KEY`, `GEMINI_MODEL` and the backend console log.
