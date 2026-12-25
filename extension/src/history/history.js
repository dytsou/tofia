/**
 * Every question the user opened, with its graded answers, newest first.
 * shortcut: lives in this browser only (up to 10 MB in Chrome), move it to a file in Drive if people practice on several computers.
 * @typedef {{
 *   id: string,
 *   createdAt: string,
 *   type: import("../question/questionPrompts.js").QuestionType,
 *   title: string,
 *   content: string,
 *   questions: string[],
 *   doc: import("../app/store.js").DocTarget,
 *   results: import("../app/practiceState.js").Result[],
 * }} QuestionRecord
 */

import { localTime } from "../shared/timers.js";

const KEY = "history";

/**
 * @param {import("../app/store.js").Platform} platform
 * @returns {Promise<QuestionRecord[]>}
 */
export const readHistory = async (platform) => (await platform.getValue(KEY)) ?? [];

// Read again before every write: in the userscript each open Doc writes to the same list.
const update = async (platform, change) =>
  platform.setValue(KEY, change(await readHistory(platform)));

/** @returns {Promise<QuestionRecord>} */
export async function addQuestion(platform, question) {
  const record = { ...question, id: crypto.randomUUID(), createdAt: localTime(), results: [] };
  await update(platform, (records) => [record, ...records]);
  return record;
}

export const addResults = (platform, id, results) =>
  update(platform, (records) =>
    records.map((r) => (r.id === id ? { ...r, results: [...r.results, ...results] } : r)),
  );

export const removeQuestion = (platform, id) =>
  update(platform, (records) => records.filter((r) => r.id !== id));
