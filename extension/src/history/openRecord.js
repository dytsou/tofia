import { errorMessage } from "../app/store.js";
import { startSession } from "../question/startSession.js";
import { removeQuestion } from "./history.js";

/** @typedef {import("../app/store.js").AppContext} AppContext */
/** @typedef {import("./history.js").QuestionRecord} QuestionRecord */

/** The extension goes on in the question's own tab. The userscript can write only to the open Doc. */
const withDoc = async (platform, record) =>
  platform.openPracticeTab ? record : { ...record, doc: await platform.getDoc() };

/** @param {AppContext} ctx @param {QuestionRecord} record */
export async function practiceAgain(ctx, record) {
  // A shared tab has no place for more answers to this question, so it gets a tab of its own.
  if (record.shared) await startSession(ctx, record.type, async () => record);
  else ctx.store.dispatch("OPEN_QUESTION", await withDoc(ctx.platform, record));
}

/** @param {AppContext} ctx @param {QuestionRecord} record */
export const viewRecords = async ({ platform, store }, record) =>
  store.dispatch("OPEN_RECORDS", await withDoc(platform, record));

/**
 * Google Docs first: if that fails, the question stays in the list to try again.
 * @param {AppContext} ctx
 * @param {QuestionRecord} record
 */
export async function deleteRecord({ platform, store }, { id, title, doc, shared }) {
  store.dispatch("SET_STATUS", `Deleting “${title}”…`);
  try {
    if (shared) {
      throw new Error("It shares a tab with other questions. Delete its text in Google Docs, then sync.");
    }
    await platform.deletePracticeTab?.(doc);
    await removeQuestion(platform, id);
    store.dispatch("SET_STATUS", `Deleted “${title}”.`);
  } catch (e) {
    store.dispatch("FAIL", `“${title}” was not deleted. ${errorMessage(e)}`);
  }
}
