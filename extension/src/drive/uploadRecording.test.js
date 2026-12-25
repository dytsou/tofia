import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { uploadRecording } from "./uploadRecording.js";

const audio = { mimeType: "audio/webm", data: "QUJD" };
const drive = { getToken: async () => "t", dropToken() {}, getFolderId: async () => "folder" };

describe("uploadRecording", () => {
  it("sends the name and audio, and returns the file link", async () => {
    let sent;
    const fetch = async (_url, init) => {
      sent = init;
      return Response.json({ webViewLink: "https://drive.google.com/file/d/1/view" });
    };
    const url = await uploadRecording({ fetch, drive }, 'Q "1"', audio);
    assert.equal(url, "https://drive.google.com/file/d/1/view");
    assert.equal(sent.headers.Authorization, "Bearer t");
    const [, metadata, media] = sent.body.split("--toefl-recording-boundary");
    assert.deepEqual(JSON.parse(metadata.split("\r\n\r\n")[1]), {
      name: 'Q "1".webm',
      parents: ["folder"],
      mimeType: "audio/webm",
    });
    assert.match(media, /Content-Transfer-Encoding: base64\r\n\r\nQUJD\r\n$/);
  });

  it("rejects with Google's reason", async () => {
    const fetch = async () =>
      Response.json({ error: { message: "storage full" } }, { status: 403 });
    await assert.rejects(uploadRecording({ fetch, drive }, "Q1", audio), /Drive HTTP 403: storage full/);
  });
});
