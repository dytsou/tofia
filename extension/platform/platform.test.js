import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { appendToDoc } from "./docsApi.js";
import { getPracticeDoc, openPracticeTab } from "./practiceDoc.js";

let session;
beforeEach(() => {
  session = { googleToken: { token: "saved", expiresAt: Infinity } };
  globalThis.chrome = {
    storage: {
      session: {
        get: async (key) => ({ [key]: session[key] }),
        set: async (values) => Object.assign(session, values),
        remove: async (key) => delete session[key],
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
    assert.deepEqual(await getPracticeDoc(), { id: "d1", name: "My log" });
  });

  it("creates a Doc when there is none", async () => {
    const fetchMock = mockFetch((_url, { method }) =>
      Response.json(method === "GET" ? { files: [] } : { id: "new", name: "Tofia Practice" }),
    );
    assert.equal((await getPracticeDoc()).id, "new");
    assert.equal(sentBody(fetchMock, 1).mimeType, "application/vnd.google-apps.document");
  });

  it("does not create a second Doc when the lookup fails", async () => {
    const fetchMock = mockFetch(() =>
      Response.json({ error: { message: "API disabled" } }, { status: 403 }),
    );
    await assert.rejects(getPracticeDoc(), /Drive HTTP 403: API disabled/);
    assert.equal(fetchMock.mock.callCount(), 1);
  });
});

describe("openPracticeTab", () => {
  const added = { replies: [{ addDocumentTab: { tabProperties: { tabId: "t.new" } } }] };
  const doc = { id: "d1", name: "Log" };

  it("adds a named tab and points the practice at it", async () => {
    const fetchMock = mockFetch(() => Response.json(added));
    assert.deepEqual(await openPracticeTab(doc, "2026-12-25 13:05:42 Email: Library hours"), {
      id: "d1",
      name: "Log",
      tabId: "t.new",
      url: "https://docs.google.com/document/d/d1/edit?tab=t.new",
    });
    assert.deepEqual(sentBody(fetchMock, 0).requests, [
      { addDocumentTab: { tabProperties: { title: "2026-12-25 13:05:42 Email: Library hours" } } },
    ]);
  });

  it("continues in a new Doc when the current one takes no more tabs", async () => {
    mockFetch((url) => {
      if (url.includes("/d1:")) return Response.json({ error: { message: "full" } }, { status: 400 });
      return Response.json(url.includes("drive/v3") ? { id: "d2", name: "Tofia Practice" } : added);
    });
    assert.equal((await openPracticeTab(doc, "x")).id, "d2");
  });

  it("does not hide other errors behind a new Doc", async () => {
    const fetchMock = mockFetch(() => Response.json({ error: { message: "off" } }, { status: 403 }));
    await assert.rejects(openPracticeTab(doc, "x"), /Docs HTTP 403: off/);
    assert.equal(fetchMock.mock.callCount(), 1);
  });
});

describe("appendToDoc", () => {
  const doc = { id: "d1", name: "Log" };

  it("appends to the end", async () => {
    const fetchMock = mockFetch(() => new Response("{}"));
    await appendToDoc(doc, "hello");
    assert.equal(fetchMock.mock.calls[0].arguments[1].headers.Authorization, "Bearer saved");
    assert.deepEqual(sentBody(fetchMock, 0), {
      requests: [{ insertText: { endOfSegmentLocation: {}, text: "\nhello" } }],
    });
  });

  it("writes to the tab of the practice", async () => {
    const fetchMock = mockFetch(() => new Response("{}"));
    await appendToDoc({ ...doc, tabId: "t.1" }, "hello");
    const [{ insertText }] = sentBody(fetchMock, 0).requests;
    assert.deepEqual(insertText.endOfSegmentLocation, { tabId: "t.1" });
  });

  it("links recordings at their exact position, also in a tab the user nested", async () => {
    const url = "https://drive.google.com/file/d/1/view";
    const tab = (tabId, endIndex, childTabs) => ({
      tabProperties: { tabId },
      documentTab: { body: { content: [{ endIndex: 1 }, { endIndex }] } },
      childTabs,
    });
    const fetchMock = mockFetch((_url, { method }) =>
      Response.json(
        method === "GET" ? { revisionId: "rev", tabs: [tab("t.0", 5, [tab("t.1", 101)])] } : {},
      ),
    );
    await appendToDoc({ ...doc, tabId: "t.1" }, `😀\u0007 hi\nRecording: ${url}\nend`);
    const { requests, writeControl } = sentBody(fetchMock, 1);
    const [{ insertText }, { updateTextStyle }] = requests;
    assert.deepEqual(insertText.location, { tabId: "t.1", index: 100 });
    const { startIndex, endIndex, tabId } = updateTextStyle.range;
    assert.equal(insertText.text.slice(startIndex - 100, endIndex - 100), url);
    assert.equal(tabId, "t.1");
    assert.equal(updateTextStyle.textStyle.link.url, url);
    assert.deepEqual(writeControl, { targetRevisionId: "rev" });
  });

  it("explains a deleted Doc", async () => {
    mockFetch(() => Response.json({ error: { message: "Not found" } }, { status: 404 }));
    await assert.rejects(appendToDoc(doc, "x"), /404: Not found\. The practice Doc was deleted/);
  });
});
