import type { Platform } from "../app/store";
import { describeFailure, withToken } from "../shared/authorized";

const UPLOAD_URL =
  "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=webViewLink";
const BOUNDARY = "toefl-recording-boundary";

/** Base64 audio. */
export interface InlineAudio {
  mimeType: string;
  data: string;
}

function multipartBody(metadata: object, { mimeType, data }: InlineAudio) {
  return [
    `--${BOUNDARY}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify({ ...metadata, mimeType }),
    `--${BOUNDARY}`,
    `Content-Type: ${mimeType}`,
    "Content-Transfer-Encoding: base64",
    "",
    data,
    `--${BOUNDARY}--`,
  ].join("\r\n");
}

/**
 * Upload to the Tofia folder in the user's own Drive. The file stays private to them.
 * @param name file name without extension
 * @returns link to the file
 */
export async function uploadRecording(
  { fetch, drive }: { fetch: Platform["fetch"]; drive: NonNullable<Platform["drive"]> },
  name: string,
  audio: InlineAudio,
): Promise<string> {
  const extension = audio.mimeType.split("/")[1];
  const parents = [await drive.getFolderId()];
  const body = multipartBody({ name: `${name}.${extension}`, parents }, audio);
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
