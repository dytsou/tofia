import { addTab } from "./docsApi.js";
import { googleRequest } from "./googleRequest.js";

/** @typedef {import("../src/app/store.js").DocTarget} DocTarget */

const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const DOC_TYPE = "application/vnd.google-apps.document";
const DOC_NAME = "Tofia Practice";
const MAX_TITLE_LENGTH = 50;

const callDrive = (params, body) =>
  googleRequest("Google Drive", `${FILES_URL}?${new URLSearchParams(params)}`, body);

const createDoc = () => callDrive({ fields: "id,name" }, { name: DOC_NAME, mimeType: DOC_TYPE });

/** Drive lists only files this extension created, so the newest Doc is the one in use. */
async function findDoc() {
  const { files } = await callDrive({
    q: `mimeType='${DOC_TYPE}' and trashed=false`,
    orderBy: "createdTime desc",
    pageSize: 1,
    fields: "files(id,name)",
  });
  return files[0];
}

/** @returns {Promise<DocTarget>} the user's practice Doc, created on the first call */
export async function getPracticeDoc() {
  const { id, name } = (await findDoc()) ?? (await createDoc());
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
    return open(await createDoc()); // the Doc has no room for more tabs
  }
}
