import type { InterviewerAction } from "../../app/types";

/** Strengths of the model's blend shapes, 0 to 1, and turns of the head in radians. */
export interface Pose {
  shapes: Record<string, number>;
  nod: number;
  turn: number;
  tilt: number;
  breath: number;
  lookX: number;
  lookY: number;
}

const MOUTH_SHAPES = ["aa", "E", "O", "DD", "I", "SS", "U", "PP", "aa", "FF", "E", "DD"];
const SYLLABLES_PER_SECOND = 7;
const BLINK_EVERY_S = 3.7;
const BLINK_S = 0.18;
const RELAXED_LIDS = 0.1; // fully open eyes look startled

/** Looks random, but is always the same for the same number. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Slow, irregular movement between -1 and 1. */
const drift = (time: number, seed: number) =>
  (Math.sin(time * 0.9 + seed) + Math.sin(time * 1.57 + seed * 2.3) + Math.sin(time * 0.41 + seed * 5)) / 3;

function blink(time: number) {
  const round = Math.floor(time / BLINK_EVERY_S);
  const start = (0.2 + 0.6 * noise(round)) * BLINK_EVERY_S;
  const progress = (time - round * BLINK_EVERY_S - start) / BLINK_S;
  return progress > 0 && progress < 1 ? Math.sin(progress * Math.PI) : 0;
}

/** Eyes never rest: they jump a tiny bit every second or so. */
function glance(time: number) {
  const moment = Math.floor(time * 0.8 + 0.3 * Math.sin(time * 0.7));
  return { lookX: 0.07 * (noise(moment + 0.3) - 0.5), lookY: 0.04 * (noise(moment + 0.7) - 0.5) };
}

/** One mouth shape melts into the next, with a short pause now and then, as between phrases. */
function speech(time: number): Record<string, number> {
  const position = time * SYLLABLES_PER_SECOND;
  const mouth: Record<string, number> = {};
  for (const syllable of [Math.floor(position), Math.floor(position) + 1]) {
    const pause = syllable % 17 > 14;
    const share = 1 - Math.abs(position - syllable);
    const shape = MOUTH_SHAPES[Math.floor(noise(syllable) * MOUTH_SHAPES.length)];
    if (!pause) mouth[shape] = (mouth[shape] ?? 0) + share * (0.32 + 0.33 * noise(syllable + 0.5));
  }
  return mouth;
}

/** How the interviewer looks at a moment. A pure function, so it needs no animation state. */
export function pose(time: number, action: InterviewerAction): Pose {
  const base = { blink: Math.max(RELAXED_LIDS, blink(time)), smile: 0.5, brows: 0.12 };
  const sway = { nod: 0.02 * drift(time, 1), turn: 0.04 * drift(time, 2), tilt: 0.02 * drift(time, 3) };
  const alive = { breath: 0.008 * Math.sin(time * 1.5), ...glance(time) };
  if (action === "talking") {
    const emphasis = Math.max(0, drift(time * 1.8, 4));
    return {
      ...alive,
      shapes: { ...base, ...speech(time), smile: 0.3, brows: 0.12 + 0.45 * emphasis },
      nod: 0.06 * drift(time * 2.2, 5) + 0.05 * emphasis,
      turn: 1.6 * sway.turn,
      tilt: 1.8 * sway.tilt,
    };
  }
  if (action === "listening") {
    const nodding = Math.max(0, Math.sin(time * 0.75)) ** 6; // a short nod every few seconds
    return {
      ...alive,
      shapes: { ...base, smile: 0.7 },
      nod: sway.nod + 0.07 * nodding * (1 - Math.cos(time * 7)),
      turn: sway.turn,
      tilt: sway.tilt + 0.045,
    };
  }
  return { ...alive, ...sway, shapes: base };
}
