import { type AppContext, errorMessage } from "../app/store";
import { addQuestion } from "../history/records";
import { formatPromptBlock } from "../saving/sessionBlock";
import { geminiConfig } from "../settings/values";
import { localTime, type QuestionType } from "../shared/timers";
import { parseCustomQuestion } from "./custom";
import { generateQuestion, type Question } from "./generate";

/** Opens a new question for any task, Speaking included. */
export async function startSession(
  { platform, store, save }: Omit<AppContext, "confirmDiscard">,
  type: QuestionType,
  getQuestion: () => Promise<Question>,
) {
  store.dispatch("GENERATE_START");
  try {
    // Before the question, so a sign-in or setup problem shows up before the practice.
    let doc = await platform.getDoc();
    const { title, content, questions } = await getQuestion();
    if (platform.openPracticeTab) {
      doc = await platform.openPracticeTab(doc, `${localTime()} ${type}: ${title}`);
    }
    // Kept from here on, even if it is never practiced.
    store.dispatch("OPEN_QUESTION", await addQuestion(platform, { type, title, content, questions, doc }));
  } catch (e) {
    store.dispatch("FAIL", errorMessage(e));
    return;
  }
  const { title, prompt, questions } = store.state;
  const text = [prompt, ...questions].join("\n\n");
  store.dispatch("QUEUE_SAVE", formatPromptBlock({ type, title, content: text }));
  await save();
}

export const startGenerated = (ctx: AppContext, type: QuestionType) =>
  startSession(ctx, type, async () =>
    generateQuestion(await geminiConfig(ctx.platform), type),
  );

export const startCustom = (ctx: AppContext, type: QuestionType, text: string) =>
  startSession(ctx, type, async () => parseCustomQuestion(type, text));
