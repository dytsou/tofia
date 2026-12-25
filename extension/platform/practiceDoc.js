import { describeFailure, withToken } from "../src/shared/authorized.js";
import { googleAuth } from "./googleAuth.js";

const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const DOC_TYPE = "application/vnd.google-apps.document";
const DOC_NAME = "Tofia Practice";

async function callDrive(params, body) {
  const res = await withToken(googleAuth, (token) =>
    fetch(`${FILES_URL}?${new URLSearchParams(params)}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    }),
  );
  if (!res.ok) throw new Error(await describeFailure("Google Drive", res));
  return res.json();
}

/** Drive lists only files this extension created, so the oldest Doc is the practice Doc. */
async function findDoc() {
  const { files } = await callDrive({
    q: `mimeType='${DOC_TYPE}' and trashed=false`,
    orderBy: "createdTime",
    pageSize: 1,
    fields: "files(id,name)",
  });
  return files[0];
}

/**
 * The user's practice Doc. The first call creates it and opens it in a background tab.
 * @returns {Promise<import("../src/app/store.js").DocTarget>}
 */
export async function getPracticeDoc() {
  const existing = await findDoc();
  const { id, name } =
    existing ?? (await callDrive({ fields: "id,name" }, { name: DOC_NAME, mimeType: DOC_TYPE }));
  const url = `https://docs.google.com/document/d/${id}/edit`;
  if (!existing) await chrome.tabs.create({ url, active: false });
  return { id, name, url };
}
