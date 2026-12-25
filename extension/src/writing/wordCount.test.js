import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countWords } from "./wordCount.js";

describe("countWords", () => {
  it("matches trim + split", () => {
    assert.equal(countWords(""), 0);
    assert.equal(countWords("  "), 0);
    assert.equal(countWords("one two three"), 3);
    assert.equal(countWords("  hello   world  "), 2);
  });
});
