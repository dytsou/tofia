# Tofia (Chrome extension)

Practice TOEFL Writing (Email, Academic Discussion) and Speaking (Interview) in an interface modeled on the test. Gemini writes the questions and grades the answers, and the results are saved to your own Google Doc.

This is an unofficial practice tool and is not affiliated with ETS. [Privacy policy](https://tofia.pages.dev/privacy), [Terms of service](https://tofia.pages.dev/terms).

To save into a Google Doc you already have, use the [userscript version](../userscripts/gdocs-writing-practice/README.md) instead. It cannot save recordings to Google Drive.

## Installation

You need Google Chrome, or a Chromium-based browser such as Edge or Brave, and a Google account.

1. Download [tofia-extension.zip](https://github.com/dytsou/tofia/releases/latest/download/tofia-extension.zip) and unzip it.
2. Enter `chrome://extensions` in the address bar and turn on **Developer mode** in the top right.
3. Click **Load unpacked** and choose the unzipped `tofia-extension` folder. Do not move or delete this folder, or the extension will stop working.
4. Click the Tofia icon, click **Settings** in the bottom right, paste your [Gemini API key](https://aistudio.google.com/apikey), and click **Save settings**. The key is checked before it is saved.

The extension does not update itself. To update, download the new zip, replace the old folder with its contents, and click Tofia's reload icon on `chrome://extensions`. Your settings and drafts are kept.

## Usage

1. Click the extension icon, choose a task and click **Generate question**. Or expand **Use my own question** and use your own: an example for the task is already filled in, so replace it while keeping the format. The first time, a Google sign-in window opens; click Allow.
2. Read the directions and click **Begin**. The question appears and the timer starts only then.
3. **Writing**: the question is on the left and you write on the right. Email questions show the recipient and subject, so you do not write them yourself. You can use Cut, Paste, Undo and Redo, and hide the clock and word count. Click **Submit** to grade and save. Unlike the real test, you can keep writing after the timer runs out, and after grading you can click **Revise my answer** to edit and grade again.
4. **Speaking**: a 3D interviewer reads the question aloud; no text is shown. There are six interviewers, and one is chosen each time. The voice matches the interviewer's gender. If the computer has only a female or only a male English voice, only interviewers of that gender appear. Each answer is recorded for 45 seconds. After the four questions, the answers are graded and saved automatically. Allow the microphone the first time.

The results page shows the score, feedback and suggested edits, and also a **Polished version**: your ideas, rewritten as a complete essay or spoken script at top-score level. It is saved to the Doc too.

### Your questions and records

A question is saved as soon as it is generated, even if you never practice it. The **Your questions** list on the home screen shows every question you have practiced, five per page:

- **Practice again**: practice the same question again. The result goes into the same Doc tab.
- **View records**: see each attempt, its score, feedback and polished version. You can also continue revising the last answer.
- **Delete**: deletes the question and its records, **together with its whole tab in the Google Doc**. Recordings in Google Drive are not deleted. If you deleted something by mistake, you can recover the tab's content from the Google Doc under File → Version history.

The list follows the Google Doc: it syncs when you open the home screen, and you can click **Sync with Google Docs** to update it right away.

- Every practice in "Tofia Practice" that has a readable format appears in the list, including after you change computers or reinstall.
- If you edit a question, an answer or a score in the Doc, the list follows. If you delete a tab, its question disappears from the list.
- Keep heading lines such as `=== TOEFL Practice ===` and `## Score`; Tofia uses them to recognize content. Your own notes do not affect it and are skipped.
- Practices from before version 1.3.0 were all in one tab; they are now split one question per tab. When you practice such a question again, it opens a new tab. To delete one, remove its text in the Doc.

### Practice Doc

The first time you generate a question, Tofia creates a **Tofia** folder in your Google Drive, with a **Tofia Practice** document inside; spoken recordings are kept in this folder too. Tofia files you had scattered elsewhere are moved into it, and their links still work. Each practice has its own tab, named after the date, time and question, for example "2026-12-25 13:05:42 Email: Library hours".

On the home and results screens, the right side shows this document, opened to the current practice's tab, so you can read and edit it there. It is hidden during writing and interviews. Press **Hide Doc** to hide it; clicking **Saves to** at the bottom opens it in a new browser tab.

- If the right side asks you to sign in or shows nothing, your browser is blocking third-party cookies, or you are signed in to another Google account. Use **Saves to** instead.
- When the document reaches Google's limit on tabs, Tofia creates a new document and keeps saving there.
- You can rename or move the folder and the document. Files you move away are not moved back. On another computer, signed in to the same account, Tofia keeps using the same document.
- After you delete the document, the next generated question creates a new one.
- The extension can only access files it created. It cannot see the rest of your Drive, so it cannot save into a Doc you already have.

### Save recordings to Google Drive (optional)

On the directions page for Speaking, tick **Save recordings to my Google Drive**. When grading, the recordings are uploaded first, and each graded question in the Doc links to its recording.

- It is off by default and you can change it any time. It only affects recordings graded afterwards.
- Recordings are stored in the **Tofia** folder, visible only to you. If you share the Google Doc, share the recordings separately.
- If an upload fails, the recordings stay on the results page and you can click grade again. If you untick the option, you can grade without uploading.

## When saving fails

- A save counts as successful only after Google confirms the write. If it fails, the content is kept, even after you close and reopen the page, and you can click **Try saving again**.
- If Writing grading fails, the essay is still saved to the Doc, marked `GRADING FAILED`.
- If Speaking grading fails, the recordings stay on the results page and you can click grade again.

## Limits

- If the Google Drive option is off, Speaking recordings disappear when you close or reload the practice tab. The Doc keeps only the transcripts, scores and feedback.
- Questions, answers and recordings are sent to Google Gemini. The API key is stored only in this Chrome profile.
