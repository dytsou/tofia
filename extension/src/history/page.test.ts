import assert from "node:assert/strict";
import { it } from "node:test";
import { PAGE_SIZE, pageOf } from "./page";

it("cuts a list into pages and never leaves it", () => {
  const items = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => i);
  assert.deepEqual(pageOf(items, 0), { page: 0, pages: 2, items: items.slice(0, PAGE_SIZE) });
  assert.deepEqual(pageOf(items, 1), { page: 1, pages: 2, items: [PAGE_SIZE] });
  assert.deepEqual(pageOf(items.slice(1), 1), { page: 0, pages: 1, items: items.slice(1) });
  assert.deepEqual(pageOf([], 0), { page: 0, pages: 1, items: [] });
});
