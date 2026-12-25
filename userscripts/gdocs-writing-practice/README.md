# Tofia (userscript version)

Open a full-screen interface modeled on the TOEFL test on a Google Doc, practice Writing and Speaking, get grades from Gemini, and save the results straight into the Doc you have open.

If you want recordings saved to Google Drive, or more reliable saving, use the [Chrome extension](../../extension/README.md) instead. Use one or the other; settings and drafts are not shared.

This is an unofficial practice tool and is not affiliated with ETS. [Privacy policy](https://tofia.pages.dev/privacy), [Terms of service](https://tofia.pages.dev/terms).

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) or Violentmonkey.
2. Open [`toefl-writing-practice.user.js`](https://raw.githubusercontent.com/dytsou/tofia/main/userscripts/gdocs-writing-practice/toefl-writing-practice.user.js) and click install. Its name in the script manager is "TOEFL Writing Practice (Google Docs)".
3. Open a Google Doc, click **Tofia** at the top right to start the full-screen practice, and paste your [Gemini API key](https://aistudio.google.com/apikey) in **Settings** at the bottom right.

For how to use it, see the [extension guide](../../extension/README.md#usage). The button at the bottom right returns you to the Doc; the Writing timer pauses and resumes when you come back. During an interview, click **Stop interview** before you leave. Each Doc has its own practice progress. The question list (**Your questions**) is shared across all Docs and is stored in the script manager, not synced with the Doc contents. When you practice again, the results are saved into the Doc that is open. Deleting a question only removes it from the list; delete its text in the Doc yourself.

## Limits

- Speaking recordings are not saved. They disappear when you reload the page. The Doc keeps only the transcripts, scores and feedback.
- Saving depends on the Google Docs editor, so it may stop working briefly after a Google redesign.

## When saving fails

After pasting, the script reads the Doc back and confirms that the content is there before it counts the save as successful. If it shows "not saved yet", click **Back to Doc**, click once inside the Doc, then click **Try saving again**; or click **Copy the text and dismiss** and paste it yourself. If the Doc has downloading disabled, the script cannot read it back to confirm; use the extension instead.
