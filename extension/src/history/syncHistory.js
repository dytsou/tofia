import { parseTab } from "./parseTab.js";
import { changeHistory, readHistory } from "./history.js";

/** @typedef {import("./history.js").QuestionRecord} QuestionRecord */
/** @typedef {{ doc: import("../app/store.js").DocTarget, text: string }} PracticeTab */

const tabKey = ({ id, tabId }) => `${id}/${tabId}`;

/** @param {PracticeTab} tab @returns {QuestionRecord[]} */
function recordsOf({ doc, text }) {
  const records = parseTab(text);
  // Before every practice had its own tab, all of them went into one.
  const shared = records.length > 1;
  return records.map((record, i) => ({ ...record, id: `${tabKey(doc)}/${i}`, doc, shared }));
}

/**
 * The list as Google Docs has it, except where this browser knows better.
 * @param {{
 *   before: QuestionRecord[], now: QuestionRecord[], tabs: PracticeTab[], unsaved: Set<string>,
 * }} state `before` and `now` are the list when reading the Docs began and ended,
 *   `unsaved` the tabs with text that is not in Google Docs yet
 */
export function mergeHistory({ before, now, tabs, unsaved }) {
  const readDocs = new Set(tabs.map((tab) => tab.doc.id));
  const readTabs = new Set(tabs.map((tab) => tabKey(tab.doc)));
  const parsed = tabs.flatMap(recordsOf).reverse(); // newest first, also where the time is equal
  const parsedTabs = new Set(parsed.map((r) => tabKey(r.doc)));
  const resultsBefore = new Map(before.map((r) => [r.id, r.results.length]));

  const keepsLocal = (record) => {
    const key = tabKey(record.doc);
    const changedMeanwhile = resultsBefore.get(record.id) !== record.results.length;
    if (!readDocs.has(record.doc.id) || changedMeanwhile || unsaved.has(key)) return true;
    return readTabs.has(key) && !parsedTabs.has(key); // the tab is there, but no longer readable
  };
  const local = now.filter(keepsLocal);
  const localTabs = new Set(local.map((r) => tabKey(r.doc)));
  const nowIds = new Set(now.map((r) => r.id));
  const deletedTabs = new Set(
    before.filter((r) => !nowIds.has(r.id)).map((r) => tabKey(r.doc)),
  );
  const idOfTab = new Map(now.filter((r) => !r.shared).map((r) => [tabKey(r.doc), r.id]));
  const fromDocs = parsed
    .filter((r) => !localTabs.has(tabKey(r.doc)) && !deletedTabs.has(tabKey(r.doc)))
    .map((r) => (r.shared ? r : { ...r, id: idOfTab.get(tabKey(r.doc)) ?? r.id }));
  return [...local, ...fromDocs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** @param {import("../app/store.js").AppContext} ctx */
export async function syncHistory({ platform, store }) {
  const unsavedTabs = () => store.state.pending.map(({ doc }) => tabKey(doc));
  const unsavedBefore = unsavedTabs();
  const before = await readHistory(platform);
  const tabs = await platform.readPracticeTabs();
  await changeHistory(platform, (now) =>
    mergeHistory({ before, now, tabs, unsaved: new Set([...unsavedBefore, ...unsavedTabs()]) }),
  );
}
