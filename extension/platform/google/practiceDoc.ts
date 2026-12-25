import type { DocTarget } from "../../src/app/store";
import { addTab, readTexts } from "./docs";
import { createFile, getFolderId, listFiles } from "./drive";
import { hasStatus } from "./request";

const DOC_TYPE = "application/vnd.google-apps.document";
const DOC_NAME = "Tofia Practice";
const MAX_TITLE_LENGTH = 50;

const tabUrl = (id: string, tabId: string) => `https://docs.google.com/document/d/${id}/edit?tab=${tabId}`;

const createDoc = (folderId: string) =>
  createFile({ name: DOC_NAME, mimeType: DOC_TYPE, parents: [folderId] });

/** The newest practice Doc, created on the first call. */
export async function getPracticeDoc(): Promise<DocTarget> {
  const folderId = await getFolderId();
  const [existing] = await listFiles(`mimeType='${DOC_TYPE}'`, 1);
  const { id, name } = existing ?? (await createDoc(folderId));
  return { id, name };
}

/** Give a practice its own tab in the Doc. */
export async function openPracticeTab(doc: DocTarget, title: string) {
  const open = async ({ id, name }: DocTarget) => {
    const tabId = await addTab(id, title.slice(0, MAX_TITLE_LENGTH));
    return { id, name, tabId, url: tabUrl(id, tabId) };
  };
  try {
    return await open(doc);
  } catch (e) {
    if (!hasStatus(e, 400)) throw e;
    return open(await createDoc(await getFolderId())); // the Doc has no room for more tabs
  }
}

/** Every tab of every practice Doc. */
export async function readPracticeTabs() {
  const docs = await listFiles(`mimeType='${DOC_TYPE}'`, 100);
  const tabs = await Promise.all(
    docs.map(async ({ id, name }) =>
      (await readTexts(id)).map(({ tabId, text }) => ({
        doc: { id, name, tabId, url: tabUrl(id, tabId) },
        text,
      })),
    ),
  );
  return tabs.flat();
}
