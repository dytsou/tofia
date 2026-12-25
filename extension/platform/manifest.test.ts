import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

it("has the version of the root package.json", () => {
  assert.equal(readJson("../manifest.json").version, readJson("../../package.json").version);
});
