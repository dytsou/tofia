import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { docFromTab } from "./docTarget.js";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz_-012345";

describe("docFromTab", () => {
  it("reads the Doc and its tab from the URL", () => {
    assert.deepEqual(
      docFromTab({
        url: `https://docs.google.com/document/u/1/d/${ID}/edit?tab=t.abc#heading=h.1`,
        title: "My - Log - Google Dokumente",
      }),
      { id: ID, tabId: "t.abc", name: "My - Log" },
    );
    assert.equal(
      docFromTab({ url: `https://docs.google.com/document/d/${ID}/edit` }).tabId,
      null,
    );
  });

  it("rejects pages that are not an editable Doc", () => {
    for (const url of [
      undefined,
      "https://example.com/",
      "https://docs.google.com/document/u/0/",
      "https://docs.google.com/document/d/e/2PACX-abcdefghijklmnopqrstuvwxyz/pub",
      `https://docs.google.com/spreadsheets/d/${ID}/edit`,
    ]) {
      assert.throws(() => docFromTab({ url }), /Open the Google Doc/);
    }
  });
});
