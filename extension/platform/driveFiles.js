/** The extension's files in the user's Drive. Drive lists only files the extension created. */
import { googleRequest } from "./googleRequest.js";

const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const FOLDER_TYPE = "application/vnd.google-apps.folder";
const FOLDER_NAME = "Tofia";

const callDrive = (path, params, body, method) =>
  googleRequest("Google Drive", `${FILES_URL}${path}?${new URLSearchParams(params)}`, body, method);

/** @returns {Promise<{ id: string, name: string, parents?: string[] }[]>} newest first */
export async function listFiles(query, pageSize) {
  const { files } = await callDrive("", {
    q: `${query} and trashed=false`,
    orderBy: "createdTime desc",
    pageSize,
    fields: "files(id,name,parents)",
  });
  return files;
}

/** @returns {Promise<{ id: string, name: string }>} */
export const createFile = (metadata) => callDrive("", { fields: "id,name" }, metadata);

const moveTo = (folderId, { id, parents = [] }) =>
  callDrive(`/${id}`, { addParents: folderId, removeParents: parents.join(",") }, {}, "PATCH");

/**
 * The folder for everything Tofia saves. Creating it also collects the files from before there
 * was a folder. That happens only once, so files the user moves elsewhere later stay there.
 * @returns {Promise<string>} folder ID
 */
export async function getFolderId() {
  const [existing] = await listFiles(`mimeType='${FOLDER_TYPE}'`, 1);
  if (existing) return existing.id;
  const looseFiles = await listFiles(`mimeType!='${FOLDER_TYPE}'`, 1000);
  const { id } = await createFile({ name: FOLDER_NAME, mimeType: FOLDER_TYPE });
  await Promise.all(looseFiles.map((file) => moveTo(id, file)));
  return id;
}
