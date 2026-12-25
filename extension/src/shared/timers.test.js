import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatClock, localTime, softDecrement, timerSecondsForType } from "./timers.js";

describe("timers", () => {
  it("uses Practice.tsx durations", () => {
    assert.equal(timerSecondsForType("Email"), 420);
    assert.equal(timerSecondsForType("Academic"), 600);
  });

  it("writes the full local date and time", () => {
    assert.match(localTime(), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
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
