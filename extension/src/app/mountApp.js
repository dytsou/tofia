import { driveOption } from "../drive/driveOption.js";
import { readHistory } from "../history/history.js";
import { deleteRecord, practiceAgain, viewRecords } from "../history/openRecord.js";
import { questionList } from "../history/questionList.js";
import { syncHistory } from "../history/syncHistory.js";
import { startCustom, startGenerated } from "../question/startSession.js";
import { docPanel } from "../saving/docPanel.js";
import { footer } from "../saving/footer.js";
import { createSaver } from "../saving/saver.js";
import { directionsScreen } from "../screens/directionsScreen.js";
import { homeScreen } from "../screens/homeScreen.js";
import { interviewScreen } from "../screens/interviewScreen.js";
import { resultsScreen } from "../screens/resultsScreen.js";
import { currentScreen } from "../screens/screen.js";
import { writingScreen } from "../screens/writingScreen.js";
import { readSettings } from "../settings/settings.js";
import { settingsDialog } from "../settings/settingsDialog.js";
import { confirmDialog } from "../shared/confirmDialog.js";
import { h } from "../shared/dom.js";
import { gradeRecordings, runInterview, stopInterview } from "../speaking/speakingFlow.js";
import { scoreEssay } from "../writing/scoreEssay.js";
import { notices } from "./notices.js";
import { hasUnfinishedWork } from "./practiceState.js";
import { createStore, errorMessage } from "./store.js";
import { styles } from "./styles.js";

async function copyUnsaved(store) {
  try {
    const text = store.state.pending.map((p) => p.text).join("\n");
    await navigator.clipboard.writeText(text);
    store.dispatch("CLEAR_PENDING");
  } catch (e) {
    store.dispatch("SAVE_FAIL", `Copy failed: ${errorMessage(e)}`);
  }
}

/** @param {import("./store.js").AppContext} ctx */
function createQuestionList(ctx, confirmDelete) {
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

/** @param {import("./store.js").AppContext} ctx */
function createScreens(ctx, questions, openSettings) {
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
    interview: interviewScreen({ onStop: stopInterview }),
    results: resultsScreen({ onAgain: begin, onGrade: () => gradeRecordings(ctx), onLeave }),
  };
}

/** Shows one screen at a time and moves focus to a new one, as after a page change. */
function screenSwitcher(screens) {
  let shown = "";
  return (state) => {
    const next = currentScreen(state);
    screens[next].update(state);
    if (next === shown) return;
    for (const [name, { element }] of Object.entries(screens)) element.hidden = name !== next;
    if (shown) screens[next].element.querySelector("#essay, h1").focus();
    shown = next;
    void screens[next].onShow?.();
  };
}

function attachShadow(host, ...children) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  const root = host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = [sheet];
  root.append(...children);
}

/**
 * Mount the whole practice UI in a shadow root on `host`, which it fills.
 * @param {HTMLElement} host
 * @param {import("./store.js").Platform} platform
 * @param {() => void} [onClose] adds a way back to the page below
 */
export async function mountApp(host, platform, onClose) {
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
  const ctx = { platform, store, save: createSaver(store, platform), confirmDiscard: discard.ask };
  const screens = createScreens(ctx, createQuestionList(ctx, remove.ask), settings.open);
  const messages = notices({ onRetrySave: ctx.save, onCopyUnsaved: () => copyUnsaved(store) });
  const doc = docPanel();
  const bottom = footer(doc.toggle, { onSettings: settings.open, onClose });

  const views = Object.values(screens).map((s) => s.element);
  const area = h("div", { className: "screens" }, ...views, doc.element);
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
