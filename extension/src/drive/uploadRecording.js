import { describeFailure, withToken } from "../shared/authorized.js";

const UPLOAD_URL =
  "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=webViewLink";
const BOUNDARY = "toefl-recording-boundary";

/** @param {{ mimeType: string, data: string }} audio base64 audio */
function multipartBody(name, { mimeType, data }) {
  return [
    `--${BOUNDARY}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify({ name, mimeType }),
    `--${BOUNDARY}`,
    `Content-Type: ${mimeType}`,
    "Content-Transfer-Encoding: base64",
    "",
    data,
    `--${BOUNDARY}--`,
  ].join("\r\n");
}

/**
 * Upload to the user's own Drive. The file stays private to them.
 * @param {import("../app/store.js").Platform} platform
 * @param {string} name file name without extension
 * @param {{ mimeType: string, data: string }} audio
 * @returns {Promise<string>} link to the file
 */
export async function uploadRecording({ fetch, drive }, name, audio) {
  const body = multipartBody(`${name}.${audio.mimeType.split("/")[1]}`, audio);
  const res = await withToken(drive, (token) =>
    fetch(UPLOAD_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${BOUNDARY}`,
      },
      body,
      signal: AbortSignal.timeout(60_000),
    }),
  );
  if (!res.ok) throw new Error(await describeFailure("Google Drive", res));
  const { webViewLink } = await res.json();
  if (!webViewLink) throw new Error("Google Drive did not return a link.");
  return webViewLink;
}
