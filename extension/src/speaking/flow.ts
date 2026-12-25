import { savesToDrive } from "../drive/option";
import { type InlineAudio, uploadRecording } from "../drive/upload";
import { evaluateSpeaking } from "./evaluate";
import { hasUngradedRecordings } from "../app/practiceState";
import type { Recording } from "../app/types";
import { addResults } from "../history/records";
import { formatSpeakingBlock, type SpokenAnswer } from "../saving/sessionBlock";
import { localTime, TIMER_SECONDS } from "../shared/timers";
import { blobToInlineData, loadVoices, recordAnswer, speak } from "./audio";
import { choosePerson } from "./people";
import { geminiConfig } from "../settings/values";
import type { GeminiConfig } from "../gemini/client";
import { type AppContext, errorMessage, type Platform, type Store } from "../app/store";

const PAUSE_AFTER_ANSWER_MS = 1000;

let running: AbortController | null = null;

export const stopInterview = () => running?.abort();

async function askQuestion(
  store: Store,
  stream: MediaStream,
  question: string,
  number: number,
  voice: SpeechSynthesisVoice | undefined,
  signal: AbortSignal,
) {
  store.dispatch("INTERVIEWER_SPEAKS", `Question ${number} of 4: listen`);
  await speak(question, voice, signal);
  store.dispatch("SET_STATUS", `Question ${number} of 4: answer now`);
  const blob = await recordAnswer(stream, TIMER_SECONDS.Speaking, signal, (left) =>
    store.dispatch("RECORD_TICK", left),
  );
  store.dispatch("RECORDED", { number, question, blob, graded: false });
  await new Promise((resolve) => setTimeout(resolve, PAUSE_AFTER_ANSWER_MS));
  signal.throwIfAborted();
}

async function interview(store: Store, voice: SpeechSynthesisVoice | undefined, signal: AbortSignal) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const { prompt, questions } = store.state;
    store.dispatch("INTERVIEWER_SPEAKS", "Introduction: listen");
    await speak(prompt, voice, signal);
    for (const [i, question] of questions.entries()) {
      await askQuestion(store, stream, question, i + 1, voice, signal);
    }
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export async function runInterview(ctx: AppContext) {
  const { store, confirmDiscard } = ctx;
  if (hasUngradedRecordings(store.state) && !(await confirmDiscard())) return;
  running = new AbortController();
  const { signal } = running;
  const { person, voice } = choosePerson(await loadVoices(), store.state.person);
  store.dispatch("RECORD_START", person);
  try {
    await interview(store, voice, signal);
  } catch (e) {
    const denied = e instanceof DOMException && e.name === "NotAllowedError";
    const reason = denied
      ? "Allow the microphone in the site settings next to the address bar, then start again."
      : errorMessage(e);
    store.dispatch("FAIL", signal.aborted ? "Interview stopped." : reason);
    return;
  }
  await gradeRecordings(ctx);
}

/** Uploads once per recording: a later grading retry reuses the link. */
async function driveLink(
  { platform, store }: AppContext,
  { number, driveUrl }: Recording,
  audio: InlineAudio,
) {
  const { drive, fetch } = platform;
  if (driveUrl || !drive || !(await savesToDrive(platform))) return driveUrl;
  const name = `TOEFL Speaking ${localTime()} - ${store.state.title} - Question ${number}`;
  const uploaded = await uploadRecording({ drive, fetch }, name, audio);
  store.dispatch("UPLOADED", { number, driveUrl: uploaded });
  return uploaded;
}

async function gradeOne(ctx: AppContext, config: GeminiConfig, recording: Recording) {
  const audio = await blobToInlineData(recording.blob);
  const driveUrl = await driveLink(ctx, recording, audio);
  const evaluation = await evaluateSpeaking(config, recording.question, audio);
  return { number: recording.number, question: recording.question, driveUrl, ...evaluation };
}

async function keepGraded(platform: Platform, { dispatch, state }: Store, answers: SpokenAnswer[]) {
  dispatch(
    "QUEUE_SAVE",
    formatSpeakingBlock({ title: state.title, introduction: state.prompt, answers }),
  );
  const time = localTime();
  const results = answers.map((a) => ({ label: `Question ${a.number}`, time, polished: "", ...a }));
  dispatch("GRADED", { numbers: answers.map((a) => a.number), results });
  await addResults(platform, state.recordId, results);
}

/** Grades what is not graded yet. Failed answers keep their recording for a retry. */
export async function gradeRecordings(ctx: AppContext) {
  const { platform, store, save } = ctx;
  store.dispatch("SCORE_START");
  const todo = store.state.recordings.filter((r) => !r.graded);
  let config: GeminiConfig;
  try {
    config = await geminiConfig(platform);
  } catch (e) {
    store.dispatch("FAIL", errorMessage(e));
    return;
  }
  const settled = await Promise.allSettled(todo.map((r) => gradeOne(ctx, config, r)));
  const answers = settled.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const failed = settled.filter((r) => r.status === "rejected");

  if (answers.length) await keepGraded(platform, store, answers);
  if (failed.length) {
    store.dispatch(
      "FAIL",
      `${failed.length} answer(s) not graded. The recordings are kept, so you can try again. ${errorMessage(failed[0].reason)}`,
    );
  } else {
    store.dispatch("SCORE_DONE", store.state.results);
  }
  await save();
}
