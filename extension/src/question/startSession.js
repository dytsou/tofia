import { errorMessage } from "../app/store.js";
import { addQuestion } from "../history/history.js";
import { formatPromptBlock } from "../saving/sessionBlock.js";
import { geminiConfig } from "../settings/settings.js";
import { localTime } from "../shared/timers.js";
import { parseCustomQuestion } from "./customQuestion.js";
import { generateQuestion } from "./generateQuestion.js";

/** @typedef {import("../app/store.js").AppContext} AppContext */

/** Opens a new question for any task, Speaking included. */
async function startSession({ platform, store, save }, type, getQuestion) {
  store.dispatch("GENERATE_START");
  try {
    // Before the question, so a sign-in or setup problem shows up before the practice.
    let doc = await platform.getDoc();
    const question = await getQuestion();
    if (platform.openPracticeTab) {
      doc = await platform.openPracticeTab(doc, `${localTime()} ${type}: ${question.title}`);
    }
    // Kept from here on, even if it is never practiced.
    store.dispatch("OPEN_QUESTION", await addQuestion(platform, { ...question, type, doc }));
  } catch (e) {
    store.dispatch("FAIL", errorMessage(e));
    return;
  }
  const { title, prompt, questions } = store.state;
  const content = [prompt, ...questions].join("\n\n");
  store.dispatch("QUEUE_SAVE", formatPromptBlock({ type, title, content }));
  await save();
}

/** @param {AppContext} ctx */
export const startGenerated = (ctx, type) =>
  startSession(ctx, type, async () =>
    generateQuestion(await geminiConfig(ctx.platform), type),
  );

/** @param {AppContext} ctx */
export const startCustom = (ctx, type, text) =>
  startSession(ctx, type, async () => parseCustomQuestion(type, text));
