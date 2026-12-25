import { addTab, readTexts } from "./docsApi.js";
import { createFile, getFolderId, listFiles } from "./driveFiles.js";

/** @typedef {import("../src/app/store.js").DocTarget} DocTarget */

const DOC_TYPE = "application/vnd.google-apps.document";
const DOC_NAME = "Tofia Practice";
const MAX_TITLE_LENGTH = 50;

const tabUrl = (id, tabId) => `https://docs.google.com/document/d/${id}/edit?tab=${tabId}`;

const createDoc = (folderId) =>
  createFile({ name: DOC_NAME, mimeType: DOC_TYPE, parents: [folderId] });

/** @returns {Promise<DocTarget>} the newest practice Doc, created on the first call */
export async function getPracticeDoc() {
  const folderId = await getFolderId();
  const [existing] = await listFiles(`mimeType='${DOC_TYPE}'`, 1);
  const { id, name } = existing ?? (await createDoc(folderId));
  return { id, name };
}

/**
 * Give a practice its own tab in the Doc.
 * @param {DocTarget} doc
 * @param {string} title
 * @returns {Promise<DocTarget>}
 */
export async function openPracticeTab(doc, title) {
  const open = async ({ id, name }) => {
    const tabId = await addTab(id, title.slice(0, MAX_TITLE_LENGTH));
    return { id, name, tabId, url: tabUrl(id, tabId) };
  };
  try {
    return await open(doc);
  } catch (e) {
    if (e.status !== 400) throw e;
    return open(await createDoc(await getFolderId())); // the Doc has no room for more tabs
  }
}

/** @returns {Promise<{ doc: DocTarget, text: string }[]>} every tab of every practice Doc */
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
