import { type AppContext, errorMessage, type Platform } from "../app/store";
import { startSession } from "../question/start";
import { type QuestionRecord, removeQuestion } from "./records";

/** The extension goes on in the question's own tab. The userscript can write only to the open Doc. */
const withDoc = async (platform: Platform, record: QuestionRecord) =>
  platform.openPracticeTab ? record : { ...record, doc: await platform.getDoc() };

export async function practiceAgain(ctx: AppContext, record: QuestionRecord) {
  // A shared tab has no place for more answers to this question, so it gets a tab of its own.
  if (record.shared) await startSession(ctx, record.type, async () => record);
  else ctx.store.dispatch("OPEN_QUESTION", await withDoc(ctx.platform, record));
}

export const viewRecords = async ({ platform, store }: AppContext, record: QuestionRecord) =>
  store.dispatch("OPEN_RECORDS", await withDoc(platform, record));

/** Google Docs first: if that fails, the question stays in the list to try again. */
export async function deleteRecord(
  { platform, store }: AppContext,
  { id, title, doc, shared }: QuestionRecord,
) {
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
