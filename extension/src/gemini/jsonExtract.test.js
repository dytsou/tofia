import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractJsonObjectText, parseJsonObject } from "./jsonExtract.js";

describe("extractJsonObjectText", () => {
  it("strips fences", () => {
    assert.equal(
      extractJsonObjectText('```json\n{"a":1}\n```'),
      '{"a":1}',
    );
  });

  it("throws without object", () => {
    assert.throws(() => extractJsonObjectText("nope"), /Failed to parse/);
  });

  it("parseJsonObject returns object", () => {
    assert.deepEqual(parseJsonObject('{"title":"t","content":"c"}'), {
      title: "t",
      content: "c",
    });
  });
});
