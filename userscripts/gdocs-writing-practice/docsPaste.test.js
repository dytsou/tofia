import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { pasteIntoDoc } from "./docsPaste.js";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz_-012345";
const doc = { id: ID, tabId: null, name: "Log" };
const TEXT = "## Essay\nTime: 2026-01-01T00:00:00.000Z\n\nHello";

/** Minimal stand-in for the Docs page: `accepts` decides whether a paste lands. */
let page;
const exportDoc = async () => new Response(page.content);

beforeEach(() => {
  page = { content: "", pastes: 0, accepts: true };
  const editor = new EventTarget();
  editor.focus = () => {};
  editor.addEventListener("paste", (e) => {
    page.pastes += 1;
    if (page.accepts) page.content += e.clipboardData.getData();
  });
  globalThis.KeyboardEvent = Event;
  globalThis.ClipboardEvent = class extends Event {
    constructor(type, { clipboardData }) {
      super(type);
      this.clipboardData = clipboardData;
    }
  };
  globalThis.DataTransfer = class {
    setData(_type, text) {
      this.getData = () => text;
    }
  };
  globalThis.document = {
    activeElement: null,
    querySelector: () => ({ contentDocument: { querySelector: () => editor } }),
  };
  globalThis.location = { href: `https://docs.google.com/document/d/${ID}/edit?tab=t.0` };
});
afterEach(() => {
  for (const name of ["KeyboardEvent", "ClipboardEvent", "DataTransfer", "document", "location"]) {
    delete globalThis[name];
  }
});

describe("pasteIntoDoc", () => {
  it("resolves once the text is in the Doc", async () => {
    await pasteIntoDoc(exportDoc, doc, TEXT, 0);
    assert.match(page.content, /Hello/);
    assert.equal(page.pastes, 1);
  });

  it("rejects when Docs ignored the paste", async () => {
    page.accepts = false;
    await assert.rejects(pasteIntoDoc(exportDoc, doc, TEXT, 0), /did not show up/);
  });

  it("does not paste twice when an earlier attempt landed late", async () => {
    page.content = TEXT;
    await pasteIntoDoc(exportDoc, doc, TEXT, 0);
    assert.equal(page.pastes, 0);
  });

  it("refuses to write into a different document tab", async () => {
    location.href = `https://docs.google.com/document/d/${ID}/edit?tab=t.other`;
    await assert.rejects(pasteIntoDoc(exportDoc, doc, TEXT, 0), /document tab you started in/);
    assert.equal(page.pastes, 0);
  });
});
