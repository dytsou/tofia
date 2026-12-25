import { addTab } from "./docsApi.js";
import { createFile, getFolderId, listFiles } from "./driveFiles.js";

/** @typedef {import("../src/app/store.js").DocTarget} DocTarget */

const DOC_TYPE = "application/vnd.google-apps.document";
const DOC_NAME = "Tofia Practice";
const MAX_TITLE_LENGTH = 50;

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
    return { id, name, tabId, url: `https://docs.google.com/document/d/${id}/edit?tab=${tabId}` };
  };
  try {
    return await open(doc);
  } catch (e) {
    if (e.status !== 400) throw e;
    return open(await createDoc(await getFolderId())); // the Doc has no room for more tabs
  }
}
