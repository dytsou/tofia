import { isBusy } from "../app/practiceState.js";
import { TASKS } from "../question/tasks.js";
import { h, onSubmit } from "../shared/dom.js";

function taskOption([value, { section, name, detail }], selected) {
  const input = h("input", { type: "radio", name: "task", value, checked: value === selected });
  const text = [h("small", {}, section), h("span", {}, name), h("small", {}, detail)];
  return h("label", { className: "task" }, input, ...text);
}

function customQuestion(onUse) {
  const text = h("textarea", { id: "custom", required: true, "aria-describedby": "custom-help" });
  const button = h("button", { type: "submit" }, "Use this question");
  const help =
    "For an email, you can start with a To: line and a Subject: line. For the interview, paste the introduction and 4 questions, separated by blank lines.";
  const form = h(
    "form",
    { className: "stack", onSubmit: onSubmit(() => onUse(text.value)) },
    h("label", { htmlFor: "custom" }, "Your question"),
    text,
    h("small", { id: "custom-help" }, help),
    button,
  );
  return { element: h("details", {}, h("summary", {}, "Use my own question"), form), button };
}

/**
 * @param {string} selected
 * @param {import("../shared/dom.js").Component} questions
 * @param {{ onGenerate: (type: string) => void, onUseCustom: (type: string, text: string) => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function homeScreen(selected, questions, { onGenerate, onUseCustom }) {
  const options = Object.entries(TASKS).map((task) => taskOption(task, selected));
  const legend = h("legend", {}, "Choose a task");
  const tasks = h("fieldset", {}, legend, h("div", { className: "tasks" }, ...options));
  const selectedTask = () => tasks.querySelector("input:checked").value;
  const generate = h("button", { type: "submit", className: "primary" }, "Generate question");
  const custom = customQuestion((text) => onUseCustom(selectedTask(), text));
  const form = h(
    "form",
    { className: "stack", onSubmit: onSubmit(() => onGenerate(selectedTask())) },
    tasks,
    generate,
  );
  return {
    element: h(
      "div",
      { className: "screen" },
      h("header", { className: "topbar" }, h("h1", { tabIndex: -1 }, "Tofia")),
      h("main", { className: "page stack" }, form, custom.element, questions.element),
    ),
    update(state) {
      for (const control of [tasks, generate, custom.button]) control.disabled = isBusy(state);
      questions.update(state);
    },
  };
}
