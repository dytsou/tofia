/** @typedef {import("../app/store.js").AppContext} AppContext */
/** @typedef {import("./history.js").QuestionRecord} QuestionRecord */

/** The extension goes on in the question's own tab. The userscript can write only to the open Doc. */
const withDoc = async (platform, record) =>
  platform.openPracticeTab ? record : { ...record, doc: await platform.getDoc() };

/** @param {AppContext} ctx @param {QuestionRecord} record */
export const practiceAgain = async ({ platform, store }, record) =>
  store.dispatch("OPEN_QUESTION", await withDoc(platform, record));

/** @param {AppContext} ctx @param {QuestionRecord} record */
export const viewRecords = async ({ platform, store }, record) =>
  store.dispatch("OPEN_RECORDS", await withDoc(platform, record));
