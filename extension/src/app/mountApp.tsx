import { driveOption } from "../drive/option";
import { readHistory } from "../history/records";
import { deleteRecord, practiceAgain, viewRecords } from "../history/open";
import { type QuestionList, questionList } from "../history/list";
import { syncHistory } from "../history/sync";
import { startCustom, startGenerated } from "../question/start";
import { docPanel } from "../saving/docPanel";
import { footer } from "../saving/footer";
import { createSaver } from "../saving/saver";
import { directionsScreen } from "../screens/directions";
import { homeScreen } from "../screens/home";
import { interviewScreen } from "../screens/interview";
import { resultsScreen } from "../screens/results";
import { currentScreen } from "../screens/current";
import { writingScreen } from "../screens/writing";
import { readSettings } from "../settings/values";
import { settingsDialog } from "../settings/dialog";
import { confirmDialog } from "../shared/confirmDialog";
import { type Component, h } from "../shared/dom";
import { gradeRecordings, runInterview, stopInterview } from "../speaking/flow";
import { scoreEssay } from "../writing/score";
import { notices } from "./notices";
import { hasUnfinishedWork } from "./practiceState";
import type { PracticeState } from "./types";
import { type AppContext, createStore, errorMessage, type Platform, type Store } from "./store";
import { styles } from "./styles";

async function copyUnsaved(store: Store) {
  try {
    const text = store.state.pending.map((p) => p.text).join("\n");
    await navigator.clipboard.writeText(text);
    store.dispatch("CLEAR_PENDING");
  } catch (e) {
    store.dispatch("SAVE_FAIL", `Copy failed: ${errorMessage(e)}`);
  }
}

function createQuestionList(ctx: AppContext, confirmDelete: () => Promise<boolean>) {
  const { platform } = ctx;
  const source = {
    read: () => readHistory(platform),
    sync: platform.readPracticeTabs && (() => syncHistory(ctx)),
    canSync: platform.canReachGoogle,
  };
  return questionList(source, {
    onPractice: (record) => practiceAgain(ctx, record),
    onView: (record) => viewRecords(ctx, record),
    async onDelete(record) {
      if (await confirmDelete()) await deleteRecord(ctx, record);
    },
  });
}

type Screen = Component & { onShow?: () => Promise<void> };
type Screens = Record<ReturnType<typeof currentScreen>, Screen>;

function createScreens(ctx: AppContext, questions: QuestionList, openSettings: () => Promise<void>): Screens {
  const { store, platform, confirmDiscard } = ctx;
  const begin = () =>
    store.state.type === "Speaking" ? runInterview(ctx) : store.dispatch("BEGIN");
  const onLeave = async () => {
    if (!hasUnfinishedWork(store.state) || (await confirmDiscard())) store.dispatch("LEAVE");
  };
  return {
    home: homeScreen(store.state.type, questions, {
      async onGenerate(type) {
        if ((await readSettings(platform)).key) await startGenerated(ctx, type);
        else await openSettings();
      },
      onUseCustom: (type, text) => startCustom(ctx, type, text),
    }),
    directions: directionsScreen(driveOption(platform), { onBegin: begin, onLeave }),
    writing: writingScreen({
      onEssay: (text) => store.dispatch("SET_ESSAY", text),
      onScore: () => scoreEssay(ctx),
      onLeave,
    }),
    interview: interviewScreen(platform.readPeopleFile, { onStop: stopInterview }),
    results: resultsScreen({ onAgain: begin, onGrade: () => gradeRecordings(ctx), onLeave }),
  };
}

/** Shows one screen at a time and moves focus to a new one, as after a page change. */
function screenSwitcher(screens: Screens) {
  let shown = "";
  return (state: PracticeState) => {
    const next = currentScreen(state);
    screens[next].update(state);
    if (next === shown) return;
    for (const [name, { element }] of Object.entries(screens)) element.hidden = name !== next;
    if (shown) screens[next].element.querySelector<HTMLElement>("#essay, h1")?.focus();
    shown = next;
    void screens[next].onShow?.();
  };
}

function attachShadow(host: HTMLElement, ...children: HTMLElement[]) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  const root = host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = [sheet];
  root.append(...children);
}

/**
 * Mount the whole practice UI in a shadow root on `host`, which it fills.
 * `onClose` adds a way back to the page below.
 */
export async function mountApp(host: HTMLElement, platform: Platform, onClose?: () => void) {
  const store = await createStore(platform);
  const discard = confirmDialog({
    title: "Discard your current answer?",
    text: "It has not been scored or saved to Google Docs.",
    confirm: "Discard",
  });
  const remove = confirmDialog({
    title: "Delete this question and its records?",
    text: platform.deletePracticeTab
      ? "Its tab in Google Docs is deleted too, with everything in it. Recordings in Google Drive stay."
      : "They disappear from Tofia. What is already in Google Docs stays there.",
    confirm: "Delete",
  });
  const settings = settingsDialog(platform);
  const ctx: AppContext = { platform, store, save: createSaver(store, platform), confirmDiscard: discard.ask };
  const screens = createScreens(ctx, createQuestionList(ctx, remove.ask), settings.open);
  const messages = notices({ onRetrySave: ctx.save, onCopyUnsaved: () => copyUnsaved(store) });
  const doc = docPanel();
  const bottom = footer(doc.toggle, { onSettings: settings.open, onClose });

  const views = Object.values(screens).map((s) => s.element);
  const area = (
    <div className="screens">
      {views}
      {doc.element}
    </div>
  );
  const dialogs = [discard.element, remove.element, settings.element];
  attachShadow(host, area, messages.element, bottom.element, ...dialogs);
  store.subscribe(screenSwitcher(screens));
  store.subscribe(doc.update);
  store.subscribe(messages.update);
  store.subscribe(bottom.update);
  setInterval(() => {
    if (host.hidden) return; // back at the Doc: the clock waits
    const { phase, type } = store.state;
    if (phase === "practicing" && type !== "Speaking") store.dispatch("TICK");
  }, 1000);
}
