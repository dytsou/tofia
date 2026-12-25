/**
 * Every question the user opened, with its graded answers, newest first.
 * The extension keeps it in step with the practice Docs (see syncHistory.js). For the userscript it is the only copy.
 * @typedef {{
 *   id: string,
 *   createdAt: string,
 *   type: import("../question/questionPrompts.js").QuestionType,
 *   title: string,
 *   content: string,
 *   questions: string[],
 *   doc: import("../app/store.js").DocTarget,
 *   shared?: boolean,
 *   results: import("../app/practiceState.js").Result[],
 * }} QuestionRecord
 * `shared` means that its Doc tab holds other questions too.
 */

import { localTime } from "../shared/timers.js";

const KEY = "history";

/**
 * @param {import("../app/store.js").Platform} platform
 * @returns {Promise<QuestionRecord[]>}
 */
export const readHistory = async (platform) => (await platform.getValue(KEY)) ?? [];

// Read again before every write: in the userscript each open Doc writes to the same list.
export const changeHistory = async (platform, change) =>
  platform.setValue(KEY, change(await readHistory(platform)));

/** @returns {Promise<QuestionRecord>} */
export async function addQuestion(platform, question) {
  const record = { ...question, id: crypto.randomUUID(), createdAt: localTime(), results: [] };
  await changeHistory(platform, (records) => [record, ...records]);
  return record;
}

export const addResults = (platform, id, results) =>
  changeHistory(platform, (records) =>
    records.map((r) => (r.id === id ? { ...r, results: [...r.results, ...results] } : r)),
  );

export const removeQuestion = (platform, id) =>
  changeHistory(platform, (records) => records.filter((r) => r.id !== id));
