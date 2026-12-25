import { isBusy } from "../app/practiceState.js";
import { errorMessage } from "../app/store.js";
import { TASKS } from "../question/tasks.js";
import { h } from "../shared/dom.js";

/** @typedef {import("./history.js").QuestionRecord} QuestionRecord */

function progress({ results }) {
  if (!results.length) return "Not practiced yet";
  return `Latest score ${results.at(-1).score} / 5 (${results.at(-1).label})`;
}

function questionItem(record, { onPractice, onView, onDelete }) {
  const { type, title, createdAt, results } = record;
  const action = (name, onClick) =>
    h("button", { type: "button", onClick, ariaLabel: `${name}: ${title}` }, name);
  const buttons = [action("Practice again", () => onPractice(record))];
  if (results.length) buttons.push(action("View records", () => onView(record)));
  buttons.push(action("Delete", () => onDelete(record)));
  return h(
    "li",
    { className: "card stack" },
    h(
      "div",
      {},
      h("small", {}, `${TASKS[type].name} · ${createdAt}`),
      h("h3", {}, title),
      h("small", {}, progress(record)),
    ),
    h("div", { className: "tools" }, ...buttons),
  );
}

/**
 * @param {{
 *   read: () => Promise<QuestionRecord[]>,
 *   sync?: () => Promise<void>,
 *   canSync?: () => Promise<boolean>,
 * }} source `sync` updates the list from Google Docs, `canSync` tells if that needs no sign-in window
 * @param {Record<"onPractice" | "onView" | "onDelete", (record: QuestionRecord) => void>} actions
 * @returns {import("../shared/dom.js").Component & { onShow: () => void }}
 */
export function questionList({ read, sync, canSync }, actions) {
  const list = h("ul", { className: "plain stack" });
  const empty = h(
    "p",
    { className: "muted", hidden: true },
    "Questions you generate or paste appear here, so you can practice them again and review your records.",
  );
  const syncStatus = h("p", { role: "status", className: "muted" });
  const syncButton = h("button", { type: "button", hidden: !sync }, "Sync with Google Docs");
  const element = h(
    "fieldset",
    { className: "stack" },
    h("legend", {}, "Your questions"),
    h("div", { className: "row" }, syncButton, syncStatus),
    empty,
    list,
  );

  async function load() {
    const records = await read();
    empty.hidden = records.length > 0;
    list.replaceChildren(...records.map((record) => questionItem(record, actions)));
  }

  async function runSync() {
    syncButton.disabled = true;
    syncStatus.textContent = "Syncing…";
    try {
      await sync();
      syncStatus.textContent = "Up to date with Google Docs.";
    } catch (e) {
      syncStatus.textContent = `Not synced. ${errorMessage(e)}`;
    }
    syncButton.disabled = false;
    await load();
  }
  syncButton.addEventListener("click", runSync);

  return {
    element,
    update(state) {
      element.disabled = isBusy(state);
      if (!element.disabled) void load();
    },
    /** On its own only where no sign-in window would pop up. */
    async onShow() {
      if (sync && !syncButton.disabled && (await canSync())) await runSync();
    },
  };
}
