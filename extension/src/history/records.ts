/**
 * Every question the user opened, with its graded answers, newest first.
 * The extension keeps it in step with the practice Docs (see sync.ts). For the userscript it is the only copy.
 */

import type { Result } from "../app/types";
import type { DocTarget, Platform } from "../app/store";
import type { Question } from "../question/generate";
import { localTime, type QuestionType } from "../shared/timers";

export interface QuestionRecord extends Question {
  id: string;
  createdAt: string;
  type: QuestionType;
  doc: DocTarget;
  /** Its Doc tab holds other questions too. */
  shared?: boolean;
  results: Result[];
}

const KEY = "history";

type Storage = Pick<Platform, "getValue" | "setValue">;

export const readHistory = async (platform: Storage): Promise<QuestionRecord[]> =>
  (await platform.getValue(KEY)) ?? [];

// Read again before every write: in the userscript each open Doc writes to the same list.
export const changeHistory = async (
  platform: Storage,
  change: (records: QuestionRecord[]) => QuestionRecord[],
) =>
  platform.setValue(KEY, change(await readHistory(platform)));

export async function addQuestion(
  platform: Storage,
  question: Omit<QuestionRecord, "id" | "createdAt" | "results">,
) {
  const record: QuestionRecord = { ...question, id: crypto.randomUUID(), createdAt: localTime(), results: [] };
  await changeHistory(platform, (records) => [record, ...records]);
  return record;
}

export const addResults = (platform: Storage, id: string, results: Result[]) =>
  changeHistory(platform, (records) =>
    records.map((r) => (r.id === id ? { ...r, results: [...r.results, ...results] } : r)),
  );

export const removeQuestion = (platform: Storage, id: string) =>
  changeHistory(platform, (records) => records.filter((r) => r.id !== id));
