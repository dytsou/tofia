/** Pure practice session state, shared by the extension and the userscript. */

import type { QuestionRecord } from "../history/records";
import { softDecrement, timerSecondsForType } from "../shared/timers";
import type { PersonId } from "../speaking/people";
import type { Phase, PracticeState, Recording, Result } from "./types";

export function initialState(): PracticeState {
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
const restingPhase = (state: PracticeState): Phase => (state.prompt ? "practicing" : "idle");

export const isBusy = (state: PracticeState) =>
  ["generating", "recording", "scoring"].includes(state.phase);

export const hasUngradedRecordings = (state: PracticeState) =>
  state.recordings.some((r) => !r.graded);

export const hasUnfinishedWork = (state: PracticeState) =>
  hasUngradedRecordings(state) ||
  (state.phase === "practicing" && state.essay.trim() !== "");

function restore(state: PracticeState, saved: Partial<PracticeState>): PracticeState {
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

function openQuestion(state: PracticeState, record: QuestionRecord): PracticeState {
  const { id, type, title, content, questions, doc, results, shared } = record;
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
    person: state.person,
    pending: state.pending,
    saveError: state.saveError,
  };
}

type Handler = (state: PracticeState, payload: any) => PracticeState;

const handlers = {
  RESTORE: restore,
  SET_ESSAY: (s, essay: string) => ({ ...s, essay }),
  /** Starts the clock, or continues it to revise a scored answer. */
  BEGIN: (s) => ({ ...s, phase: "practicing" }),
  LEAVE: (s) => ({
    ...initialState(),
    person: s.person,
    type: s.type,
    doc: s.doc,
    pending: s.pending,
    saveError: s.saveError,
  }),
  SET_STATUS: (s, status: string) => ({ ...s, status, error: "" }),
  GENERATE_START: (s) => ({
    ...s,
    phase: "generating",
    status: "Preparing your question…",
    error: "",
  }),
  OPEN_QUESTION: openQuestion,
  /** Shows the graded answers. Revising goes on from the last one. */
  OPEN_RECORDS: (s, record: QuestionRecord) => ({
    ...openQuestion(s, record),
    phase: "scored",
    results: record.results,
    essay: record.results.at(-1)?.essay ?? "",
  }),
  TICK: (s) =>
    s.phase === "practicing" && s.type !== "Speaking"
      ? { ...s, timerRemaining: softDecrement(s.timerRemaining) }
      : s,
  RECORD_START: (s, person: PersonId) => ({
    ...s,
    person,
    phase: "recording",
    status: "Starting…",
    error: "",
    interviewer: "idle",
    recordings: [],
    results: [],
  }),
  INTERVIEWER_SPEAKS: (s, status: string) => ({ ...s, status, interviewer: "talking" }),
  RECORD_TICK: (s, timerRemaining: number) => ({ ...s, timerRemaining, interviewer: "listening" }),
  RECORDED: (s, recording: Recording) => ({
    ...s,
    interviewer: "idle",
    recordings: [...s.recordings, recording],
  }),
  UPLOADED: (s, { number, driveUrl }: { number: number; driveUrl: string }) => ({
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
  GRADED: (s, { numbers, results }: { numbers: number[]; results: Result[] }) => ({
    ...s,
    recordings: s.recordings.map((r) =>
      numbers.includes(r.number) ? { ...r, graded: true } : r,
    ),
    results: [...s.results, ...results],
  }),
  SCORE_DONE: (s, results: Result[]) => ({ ...s, phase: "scored", status: "", results }),
  FAIL: (s, error: string) => ({ ...s, phase: restingPhase(s), status: "", error }),
  QUEUE_SAVE: (s, text: string) => ({
    ...s,
    // Text is queued only for an open question, which always has a Doc.
    pending: [...s.pending, { doc: s.doc!, text }],
  }),
  SAVED: (s) => ({ ...s, pending: s.pending.slice(1), saveError: "" }),
  SAVE_FAIL: (s, saveError: string) => ({ ...s, saveError }),
  CLEAR_PENDING: (s) => ({ ...s, pending: [], saveError: "" }),
} satisfies Record<string, Handler>;

type Handlers = typeof handlers;
export type ActionType = keyof Handlers;
/** What an action needs besides its type: one value or nothing. */
export type Payload<T extends ActionType> =
  Parameters<Handlers[T]> extends [PracticeState, infer P] ? [payload: P] : [];

export function reduce(state: PracticeState, action: { type: string; payload?: unknown }) {
  const handler = (handlers as Record<string, Handler | undefined>)[action.type];
  if (!handler) throw new Error(`Unknown action: ${action.type}`);
  return handler(state, action.payload);
}
