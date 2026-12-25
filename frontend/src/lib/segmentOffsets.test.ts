import { expect, it } from "vitest";
import { withOffsets } from "./segmentOffsets";

it("gives repeated text different offsets", () => {
  const segments = [{ text: "ab" }, { text: "c" }, { text: "ab" }];
  expect(withOffsets(segments).map((item) => item.offset)).toEqual([0, 2, 3]);
});
