/**
 * Pure practice session state, shared by the extension and the userscript.
 * @typedef {"idle"|"generating"|"ready"|"practicing"|"recording"|"scoring"|"scored"} Phase
 * @typedef {import("./store.js").DocTarget} DocTarget
 * @typedef {{ number: number, question: string, blob: Blob, graded: boolean, driveUrl?: string }} Recording
 * @typedef {{ label: string, time: string, essay?: string, score: number, feedback: string, polished: string, errors: object[], transcript?: string }} Result
 * @typedef {{
 *   phase: Phase,
 *   recordId: string,
 *   canContinue: boolean,
 *   type: import("../question/questionPrompts.js").QuestionType,
 *   title: string,
 *   prompt: string,
 *   questions: string[],
 *   essay: string,
 *   attempt: number,
 *   timerRemaining: number,
 *   interviewer: "idle"|"talking"|"listening",
 *   status: string,
 *   error: string,
 *   doc: DocTarget | null,
 *   pending: { doc: DocTarget, text: string }[],
 *   saveError: string,
 *   recordings: Recording[],
 *   results: Result[],
 * }} PracticeState
 * `pending` holds text not confirmed in Google Docs yet, oldest first.
 */

import { softDecrement, timerSecondsForType } from "../shared/timers.js";

/** @returns {PracticeState} */
export function initialState() {
  return {
    phase: "idle",
    recordId: "",
    canContinue: true,
    type: "Email",
    title: "",
    prompt: "",
    questions: [],
    essay: "",
    attempt: 0,
    timerRemaining: timerSecondsForType("Email"),
    interviewer: "idle",
    status: "",
    error: "",
    doc: null,
    pending: [],
    saveError: "",
    recordings: [],
    results: [],
  };
}

/** Phase to fall back to when an operation is interrupted. */
const restingPhase = (state) => (state.prompt ? "practicing" : "idle");

/** @param {PracticeState} state */
export const isBusy = (state) =>
  ["generating", "recording", "scoring"].includes(state.phase);

/** @param {PracticeState} state */
export const hasUngradedRecordings = (state) =>
  state.recordings.some((r) => !r.graded);

/** @param {PracticeState} state */
export const hasUnfinishedWork = (state) =>
  hasUngradedRecordings(state) ||
  (state.phase === "practicing" && state.essay.trim() !== "");

function restore(state, saved) {
  const next = { ...state, ...saved };
  return {
    ...next,
    phase: isBusy(next) ? restingPhase(next) : next.phase,
    status: "",
    error: "",
    saveError: next.pending.length
      ? "Results from last time are not saved yet."
      : "",
  };
}

function openQuestion(state, { id, type, title, content, questions, doc, results, shared }) {
  return {
    ...initialState(),
    phase: "ready",
    recordId: id,
    attempt: results.length,
    canContinue: !shared,
    type,
    title,
    prompt: content,
    questions,
    doc,
    timerRemaining: timerSecondsForType(type),
    pending: state.pending,
    saveError: state.saveError,
  };
}

/** @type {Record<string, (state: PracticeState, payload: any) => PracticeState>} */
const handlers = {
  RESTORE: restore,
  SET_ESSAY: (s, essay) => ({ ...s, essay }),
  /** Starts the clock, or continues it to revise a scored answer. */
  BEGIN: (s) => ({ ...s, phase: "practicing" }),
  LEAVE: (s) => ({
    ...initialState(),
    type: s.type,
    doc: s.doc,
    pending: s.pending,
    saveError: s.saveError,
  }),
  SET_STATUS: (s, status) => ({ ...s, status, error: "" }),
  GENERATE_START: (s) => ({
    ...s,
    phase: "generating",
    status: "Preparing your question…",
    error: "",
  }),
  OPEN_QUESTION: openQuestion,
  /** Shows the graded answers. Revising goes on from the last one. */
  OPEN_RECORDS: (s, record) => ({
    ...openQuestion(s, record),
    phase: "scored",
    results: record.results,
    essay: record.results.at(-1).essay ?? "",
  }),
  TICK: (s) =>
    s.phase === "practicing" && s.type !== "Speaking"
      ? { ...s, timerRemaining: softDecrement(s.timerRemaining) }
      : s,
  RECORD_START: (s) => ({
    ...s,
    phase: "recording",
    status: "Starting…",
    error: "",
    interviewer: "idle",
    recordings: [],
    results: [],
  }),
  INTERVIEWER_SPEAKS: (s, status) => ({ ...s, status, interviewer: "talking" }),
  RECORD_TICK: (s, timerRemaining) => ({ ...s, timerRemaining, interviewer: "listening" }),
  RECORDED: (s, recording) => ({
    ...s,
    interviewer: "idle",
    recordings: [...s.recordings, recording],
  }),
  UPLOADED: (s, { number, driveUrl }) => ({
    ...s,
    recordings: s.recordings.map((r) => (r.number === number ? { ...r, driveUrl } : r)),
  }),
  SCORE_START: (s) => ({
    ...s,
    phase: "scoring",
    attempt: s.attempt + 1,
    status: "Scoring your answer…",
    error: "",
  }),
  GRADED: (s, { numbers, results }) => ({
    ...s,
    recordings: s.recordings.map((r) =>
      numbers.includes(r.number) ? { ...r, graded: true } : r,
    ),
    results: [...s.results, ...results],
  }),
  SCORE_DONE: (s, results) => ({ ...s, phase: "scored", status: "", results }),
  FAIL: (s, error) => ({ ...s, phase: restingPhase(s), status: "", error }),
  QUEUE_SAVE: (s, text) => ({
    ...s,
    pending: [...s.pending, { doc: s.doc, text }],
  }),
  SAVED: (s) => ({ ...s, pending: s.pending.slice(1), saveError: "" }),
  SAVE_FAIL: (s, saveError) => ({ ...s, saveError }),
  CLEAR_PENDING: (s) => ({ ...s, pending: [], saveError: "" }),
};

/**
 * @param {PracticeState} state
 * @param {{ type: string, payload?: any }} action
 * @returns {PracticeState}
 */
export function reduce(state, { type, payload }) {
  const handler = handlers[type];
  if (!handler) throw new Error(`Unknown action: ${type}`);
  return handler(state, payload);
}
