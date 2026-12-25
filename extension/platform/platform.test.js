import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { appendToDoc, deleteTab } from "./docsApi.js";
import { getPracticeDoc, openPracticeTab, readPracticeTabs } from "./practiceDoc.js";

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

/** A small Drive: `files` holds what the extension created, oldest first. */
function mockDrive(files) {
  const reply = (url, { method, body }) => {
    const { pathname, searchParams } = new URL(url);
    if (method === "PATCH") {
      const file = files.find((f) => pathname.endsWith(`/${f.id}`));
      file.parents = [searchParams.get("addParents")];
      return file;
    }
    if (method === "POST") {
      const file = { id: `new${files.length}`, ...JSON.parse(body) };
      files.push(file);
      return file;
    }
    const [, not, type] = searchParams.get("q").match(/^mimeType(!?)='([^']+)'/);
    return { files: files.filter((f) => (f.mimeType === type) !== Boolean(not)).reverse() };
  };
  mockFetch((url, init) => Response.json(reply(url, init)));
}
const FOLDER = "application/vnd.google-apps.folder";
const DOC = "application/vnd.google-apps.document";

describe("getPracticeDoc", () => {
  it("creates the folder and a Doc inside it on the first call only", async () => {
    const files = [];
    mockDrive(files);
    const doc = await getPracticeDoc();
    assert.deepEqual(await getPracticeDoc(), doc);
    assert.deepEqual(
      files.map(({ name, mimeType, parents }) => ({ name, mimeType, parents })),
      [
        { name: "Tofia", mimeType: FOLDER, parents: undefined },
        { name: "Tofia Practice", mimeType: DOC, parents: ["new0"] },
      ],
    );
  });

  it("collects the files from before there was a folder", async () => {
    const files = [
      { id: "doc", name: "Renamed", mimeType: DOC, parents: ["root"] },
      { id: "audio", name: "Q1.webm", mimeType: "audio/webm", parents: ["root"] },
    ];
    mockDrive(files);
    assert.deepEqual(await getPracticeDoc(), { id: "doc", name: "Renamed" });
    assert.deepEqual([files[0].parents, files[1].parents], [["new2"], ["new2"]]);
  });

  it("leaves a Doc the user moved out of the folder where it is", async () => {
    const files = [
      { id: "folder", name: "Tofia", mimeType: FOLDER },
      { id: "doc", name: "Log", mimeType: DOC, parents: ["elsewhere"] },
    ];
    mockDrive(files);
    assert.equal((await getPracticeDoc()).id, "doc");
    assert.deepEqual(files[1].parents, ["elsewhere"]);
  });

  it("creates nothing when the lookup fails", async () => {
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
      if (!url.includes("drive/v3")) return Response.json(added);
      return Response.json({ id: "d2", name: "Tofia Practice", files: [{ id: "folder" }] });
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

describe("deleteTab", () => {
  const doc = { id: "d1", name: "Log", tabId: "t.1" };
  const tab = (tabId, childTabs) => ({ tabProperties: { tabId }, childTabs });
  const mockTabs = (tabs) =>
    mockFetch((_url, { method }) => Response.json(method === "GET" ? { tabs } : {}));

  it("deletes only the tab of the practice, also when nested", async () => {
    const fetchMock = mockTabs([tab("t.0", [tab("t.1")])]);
    await deleteTab(doc);
    assert.deepEqual(sentBody(fetchMock, 1), { requests: [{ deleteTab: { tabId: "t.1" } }] });
  });

  it("refuses when other tabs are inside, as Google would delete them too", async () => {
    const fetchMock = mockTabs([tab("t.1", [tab("t.2")])]);
    await assert.rejects(deleteTab(doc), /other tabs inside/);
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it("accepts a tab or a Doc that is already gone, but no other failure", async () => {
    const gone = mockTabs([tab("t.0")]);
    await deleteTab(doc);
    assert.equal(gone.mock.callCount(), 1);
    const fail = (status) => {
      mock.restoreAll();
      mockFetch(() => Response.json({ error: { message: "no" } }, { status }));
    };
    fail(404);
    await deleteTab(doc);
    fail(403);
    await assert.rejects(deleteTab(doc), /403/);
  });
});

describe("readPracticeTabs", () => {
  it("returns the text of every tab, nested ones too", async () => {
    const tab = (tabId, text, childTabs) => ({
      tabProperties: { tabId },
      documentTab: { body: { content: [{}, { paragraph: { elements: [{ textRun: { content: text } }, {}] } }] } },
      childTabs,
    });
    mockFetch((url) =>
      Response.json(
        url.includes("drive/v3")
          ? { files: [{ id: "d1", name: "Log" }] }
          : { tabs: [tab("t.0", "a\n", [tab("t.1", "b\n")])] },
      ),
    );
    const tabs = await readPracticeTabs();
    assert.deepEqual(tabs.map(({ doc, text }) => [doc.tabId, text]), [["t.0", "a\n"], ["t.1", "b\n"]]);
    assert.equal(tabs[1].doc.url, "https://docs.google.com/document/d/d1/edit?tab=t.1");
  });
});
