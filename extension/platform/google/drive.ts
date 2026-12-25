/** The extension's files in the user's Drive. Drive lists only files the extension created. */
import { googleRequest } from "./request";

const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const FOLDER_TYPE = "application/vnd.google-apps.folder";
const FOLDER_NAME = "Tofia";

interface DriveFile {
  id: string;
  name: string;
  parents?: string[];
}

const callDrive = (path: string, params: Record<string, string>, body?: object, method?: string) =>
  googleRequest("Google Drive", `${FILES_URL}${path}?${new URLSearchParams(params)}`, body, method);

/** Newest first. */
export async function listFiles(query: string, pageSize: number): Promise<DriveFile[]> {
  const { files } = await callDrive("", {
    q: `${query} and trashed=false`,
    orderBy: "createdTime desc",
    pageSize: String(pageSize),
    fields: "files(id,name,parents)",
  });
  return files;
}

export const createFile = (metadata: object): Promise<DriveFile> => callDrive("", { fields: "id,name" }, metadata);

const moveTo = (folderId: string, { id, parents = [] }: DriveFile) =>
  callDrive(`/${id}`, { addParents: folderId, removeParents: parents.join(",") }, {}, "PATCH");

/**
 * The folder for everything Tofia saves. Creating it also collects the files from before there
 * was a folder. That happens only once, so files the user moves elsewhere later stay there.
 * @returns folder ID
 */
export async function getFolderId() {
  const [existing] = await listFiles(`mimeType='${FOLDER_TYPE}'`, 1);
  if (existing) return existing.id;
  const looseFiles = await listFiles(`mimeType!='${FOLDER_TYPE}'`, 1000);
  const { id } = await createFile({ name: FOLDER_NAME, mimeType: FOLDER_TYPE });
  await Promise.all(looseFiles.map((file) => moveTo(id, file)));
  return id;
}
