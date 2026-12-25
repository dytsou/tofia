import { errorMessage } from "../app/store.js";
import { formatPromptBlock } from "../saving/sessionBlock.js";
import { geminiConfig } from "../settings/settings.js";
import { parseCustomQuestion } from "./customQuestion.js";
import { generateQuestion } from "./generateQuestion.js";

/** @typedef {import("../app/store.js").AppContext} AppContext */

/** Opens a new question for any task, Speaking included. */
async function startSession({ platform, store, save }, type, getQuestion) {
  store.dispatch("GENERATE_START");
  try {
    // Before the question, so a sign-in or setup problem shows up before the practice.
    const doc = await platform.getDoc();
    store.dispatch("GENERATE_OK", { ...(await getQuestion()), type, doc });
  } catch (e) {
    store.dispatch("FAIL", errorMessage(e));
    return;
  }
  // Speaking questions are saved with the answers: the Doc is visible during the interview.
  if (type === "Speaking") return;
  store.dispatch("QUEUE_SAVE", formatPromptBlock({ ...store.state, content: store.state.prompt }));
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
