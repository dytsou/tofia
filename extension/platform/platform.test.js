import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { appendToDoc } from "./docsApi.js";
import { getPracticeDoc } from "./practiceDoc.js";

let tokens;
let opened;
beforeEach(() => {
  tokens = ["fresh"];
  opened = [];
  globalThis.chrome = {
    runtime: { getManifest: () => ({ oauth2: { client_id: "x" } }) },
    tabs: { create: async ({ url }) => opened.push(url) },
    identity: {
      getAuthToken: async () => ({ token: tokens[0] }),
      removeCachedAuthToken: async ({ token }) => {
        tokens = tokens.filter((t) => t !== token);
      },
    },
  };
});
afterEach(() => {
  mock.restoreAll();
  delete globalThis.chrome;
});

const mockFetch = (reply) => mock.method(globalThis, "fetch", async (url, init) => reply(url, init));
const sentBody = (fetchMock, call) => JSON.parse(fetchMock.mock.calls[call].arguments[1].body);

describe("getPracticeDoc", () => {
  it("reuses the existing Doc, even renamed", async () => {
    mockFetch(() => Response.json({ files: [{ id: "d1", name: "My log" }] }));
    assert.deepEqual(await getPracticeDoc(), {
      id: "d1",
      name: "My log",
      url: "https://docs.google.com/document/d/d1/edit",
    });
    assert.deepEqual(opened, []);
  });

  it("creates and opens a Doc when there is none", async () => {
    const fetchMock = mockFetch((_url, { method }) =>
      Response.json(method === "GET" ? { files: [] } : { id: "new", name: "Tofia Practice" }),
    );
    assert.equal((await getPracticeDoc()).id, "new");
    assert.equal(sentBody(fetchMock, 1).mimeType, "application/vnd.google-apps.document");
    assert.deepEqual(opened, ["https://docs.google.com/document/d/new/edit"]);
  });

  it("does not create a second Doc when the lookup fails", async () => {
    const fetchMock = mockFetch(() =>
      Response.json({ error: { message: "API disabled" } }, { status: 403 }),
    );
    await assert.rejects(getPracticeDoc(), /Drive HTTP 403: API disabled/);
    assert.equal(fetchMock.mock.callCount(), 1);
  });
});

describe("appendToDoc", () => {
  const doc = { id: "d1", name: "Log" };

  it("appends to the end, renewing a rejected token once", async () => {
    tokens = ["stale", "fresh"];
    const fetchMock = mockFetch(
      (_url, init) =>
        new Response("{}", { status: init.headers.Authorization === "Bearer fresh" ? 200 : 401 }),
    );
    await appendToDoc(doc, "hello");
    assert.equal(fetchMock.mock.callCount(), 2);
    assert.deepEqual(sentBody(fetchMock, 1), {
      requests: [{ insertText: { endOfSegmentLocation: {}, text: "\nhello" } }],
    });
  });

  it("links recordings at their exact position", async () => {
    const url = "https://drive.google.com/file/d/1/view";
    const fetchMock = mockFetch((_url, { method }) =>
      Response.json(
        method === "GET"
          ? { revisionId: "rev", body: { content: [{ endIndex: 1 }, { endIndex: 101 }] } }
          : {},
      ),
    );
    await appendToDoc(doc, `😀\u0007 hi\nRecording: ${url}\nend`);
    const { requests, writeControl } = sentBody(fetchMock, 1);
    const [{ insertText }, { updateTextStyle }] = requests;
    assert.deepEqual(insertText.location, { index: 100 });
    const { startIndex, endIndex } = updateTextStyle.range;
    assert.equal(insertText.text.slice(startIndex - 100, endIndex - 100), url);
    assert.equal(updateTextStyle.textStyle.link.url, url);
    assert.deepEqual(writeControl, { targetRevisionId: "rev" });
  });

  it("explains a deleted Doc", async () => {
    mockFetch(() => Response.json({ error: { message: "Not found" } }, { status: 404 }));
    await assert.rejects(appendToDoc(doc, "x"), /404: Not found\. The practice Doc was deleted/);
  });
});
