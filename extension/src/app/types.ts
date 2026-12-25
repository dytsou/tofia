/** The shape of the practice session state. */

import type { Evaluation } from "../scoring/score";
import type { QuestionType } from "../shared/timers";
import type { PersonId } from "../speaking/people";
import type { DocTarget } from "./store";

export type Phase =
  | "idle"
  | "generating"
  | "ready"
  | "practicing"
  | "recording"
  | "scoring"
  | "scored";

export type InterviewerAction = "idle" | "talking" | "listening";

export interface Recording {
  number: number;
  question: string;
  blob: Blob;
  graded: boolean;
  driveUrl?: string;
}

/** One graded answer. Writing has an essay, Speaking a question and a transcript. */
export interface Result extends Evaluation {
  label: string;
  time: string;
  essay?: string;
  question?: string;
  transcript?: string;
}

export interface PracticeState {
  phase: Phase;
  recordId: string;
  canContinue: boolean;
  type: QuestionType;
  title: string;
  prompt: string;
  questions: string[];
  essay: string;
  attempt: number;
  timerRemaining: number;
  /** What the interviewer does. */
  interviewer: InterviewerAction;
  /** Who it is, or who it was last time. */
  person?: PersonId;
  status: string;
  error: string;
  doc: DocTarget | null;
  /** Text not confirmed in Google Docs yet, oldest first. */
  pending: { doc: DocTarget; text: string }[];
  saveError: string;
  recordings: Recording[];
  results: Result[];
}
