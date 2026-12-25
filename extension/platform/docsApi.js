/**
 * Append text to the practice Doc through the official Docs API.
 * A resolved promise means Google confirmed the write.
 */
import { findRecordingLinks } from "../src/saving/recordingLink.js";
import { describeFailure, withToken } from "../src/shared/authorized.js";
import { googleAuth } from "./googleAuth.js";

async function callDocs(path, body) {
  const res = await withToken(googleAuth, (token) =>
    fetch(`https://docs.googleapis.com/v1/documents/${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    }),
  );
  if (res.ok) return res.json();
  const hint =
    res.status === 404
      ? ". The practice Doc was deleted or belongs to another Google account. Copy the text, then generate a question to get a new Doc."
      : "";
  throw new Error((await describeFailure("Google Docs", res)) + hint);
}

const linkRequest = ({ url, start, end }, offset) => ({
  updateTextStyle: {
    range: { startIndex: offset + start, endIndex: offset + end },
    textStyle: { link: { url } },
    fields: "link",
  },
});

/** Text and links go in one batch, which Docs applies completely or not at all. */
async function linkedAppend(doc, rawText) {
  // Docs drops these characters on insert, which would shift the link positions.
  const text = rawText.replace(/[\u0000-\u0008\u000c-\u001f\ue000-\uf8ff]/g, "");
  const { revisionId, body } = await callDocs(`${doc.id}?fields=revisionId,body/content/endIndex`);
  const index = body.content.at(-1).endIndex - 1;
  const offset = index + 1; // the text starts after an inserted newline
  return {
    requests: [
      { insertText: { location: { index }, text: `\n${text}` } },
      ...findRecordingLinks(text).map((link) => linkRequest(link, offset)),
    ],
    // Google adjusts the positions if someone edits the Doc in between.
    writeControl: { targetRevisionId: revisionId },
  };
}

const plainAppend = (text) => ({
  requests: [{ insertText: { endOfSegmentLocation: {}, text: `\n${text}` } }],
});

/**
 * @param {import("../src/app/store.js").DocTarget} doc
 * @param {string} text
 */
export async function appendToDoc(doc, text) {
  const update = findRecordingLinks(text).length ? await linkedAppend(doc, text) : plainAppend(text);
  await callDocs(`${doc.id}:batchUpdate`, update);
}
