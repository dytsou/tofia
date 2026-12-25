import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pose } from "./pose";

const MOUTH = ["aa", "E", "I", "O", "U", "PP", "FF", "DD", "SS"];
const times = Array.from({ length: 600 }, (_, i) => i / 30);
const mouthAt = (time: number, action: Parameters<typeof pose>[1]) =>
  MOUTH.reduce((sum, shape) => sum + (pose(time, action).shapes[shape] ?? 0), 0);

describe("pose", () => {
  it("moves the mouth only while talking, with pauses", () => {
    const talking = times.map((t) => mouthAt(t, "talking"));
    assert.ok(Math.max(...talking) > 0.45);
    assert.ok(talking.some((open) => open === 0));
    for (const action of ["idle", "listening"] as const) {
      assert.ok(times.every((t) => mouthAt(t, action) === 0));
    }
  });

  it("blinks now and then and keeps every shape between 0 and 1", () => {
    const blinking = times.filter((t) => pose(t, "listening").shapes.blink > 0.5).length / times.length;
    assert.ok(blinking > 0.01 && blinking < 0.1, `${blinking}`);
    const all = times.flatMap((t) => Object.values(pose(t, "talking").shapes));
    assert.ok(all.every((value) => value >= 0 && value <= 1));
  });
});
