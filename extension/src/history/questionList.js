import { isBusy } from "../app/practiceState.js";
import { TASKS } from "../question/tasks.js";
import { h } from "../shared/dom.js";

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
 * @param {() => Promise<import("./history.js").QuestionRecord[]>} read
 * @param {Record<"onPractice" | "onView" | "onDelete", (record: import("./history.js").QuestionRecord) => void>} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function questionList(read, actions) {
  const list = h("ul", { className: "plain stack" });
  const empty = h(
    "p",
    { className: "muted", hidden: true },
    "Questions you generate or paste appear here, so you can practice them again and review your records.",
  );
  const element = h("fieldset", {}, h("legend", {}, "Your questions"), empty, list);
  async function load() {
    const records = await read();
    empty.hidden = records.length > 0;
    list.replaceChildren(...records.map((record) => questionItem(record, actions)));
  }
  return {
    element,
    update(state) {
      element.disabled = isBusy(state);
      if (!element.disabled) void load();
    },
  };
}
