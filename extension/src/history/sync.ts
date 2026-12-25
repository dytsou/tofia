import type { AppContext, DocTarget } from "../app/store";
import { changeHistory, type QuestionRecord, readHistory } from "./records";
import { parseTab } from "./parse";

interface PracticeTab {
  doc: DocTarget;
  text: string;
}

const tabKey = ({ id, tabId }: DocTarget) => `${id}/${tabId}`;

function recordsOf({ doc, text }: PracticeTab): QuestionRecord[] {
  const records = parseTab(text);
  // Before every practice had its own tab, all of them went into one.
  const shared = records.length > 1;
  return records.map((record, i) => ({ ...record, id: `${tabKey(doc)}/${i}`, doc, shared }));
}

interface SyncState {
  /** The list when reading the Docs began. */
  before: QuestionRecord[];
  /** The list when reading the Docs ended. */
  now: QuestionRecord[];
  tabs: PracticeTab[];
  /** The tabs with text that is not in Google Docs yet. */
  unsaved: Set<string>;
}

/** The list as Google Docs has it, except where this browser knows better. */
export function mergeHistory({ before, now, tabs, unsaved }: SyncState) {
  const readDocs = new Set(tabs.map((tab) => tab.doc.id));
  const readTabs = new Set(tabs.map((tab) => tabKey(tab.doc)));
  const parsed = tabs.flatMap(recordsOf).reverse(); // newest first, also where the time is equal
  const parsedTabs = new Set(parsed.map((r) => tabKey(r.doc)));
  const resultsBefore = new Map(before.map((r) => [r.id, r.results.length]));

  const keepsLocal = (record: QuestionRecord) => {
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

export async function syncHistory({ platform, store }: AppContext) {
  if (!platform.readPracticeTabs) return;
  const unsavedTabs = () => store.state.pending.map(({ doc }) => tabKey(doc));
  const unsavedBefore = unsavedTabs();
  const before = await readHistory(platform);
  const tabs = await platform.readPracticeTabs();
  await changeHistory(platform, (now) =>
    mergeHistory({ before, now, tabs, unsaved: new Set([...unsavedBefore, ...unsavedTabs()]) }),
  );
}
