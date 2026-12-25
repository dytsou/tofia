import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatClock, softDecrement, timerSecondsForType } from "./timers.js";

describe("timers", () => {
  it("uses Practice.tsx durations", () => {
    assert.equal(timerSecondsForType("Email"), 420);
    assert.equal(timerSecondsForType("Academic"), 600);
  });

  it("formats the clock", () => {
    assert.equal(formatClock(420), "07:00");
    assert.equal(formatClock(65), "01:05");
    assert.equal(formatClock(0), "00:00");
  });

  it("softDecrement stops at zero", () => {
    assert.equal(softDecrement(1), 0);
    assert.equal(softDecrement(0), 0);
    assert.equal(softDecrement(5), 4);
  });
});
