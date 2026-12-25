import { h, setText } from "../shared/dom.js";
import { hideable } from "../shared/hideable.js";
import { splitEmailPrompt } from "../question/emailPrompt.js";
import { countWords } from "./wordCount.js";

/**
 * Cut, Paste, Undo and Redo as in the test. The clipboard is the editor's own,
 * so it needs no permission and nothing can be pasted in from outside by accident.
 */
function editButtons(essay) {
  let clipboard = "";
  const edit = (command, text) =>
    // Deprecated, but nothing else keeps the browser's undo history.
    document.execCommand(command, false, text); // NOSONAR
  const actions = {
    Cut() {
      const selected = essay.value.slice(essay.selectionStart, essay.selectionEnd);
      if (!selected) return;
      clipboard = selected;
      edit("delete");
    },
    Paste: () => clipboard && edit("insertText", clipboard),
    Undo: () => edit("undo"),
    Redo: () => edit("redo"),
  };
  return Object.entries(actions).map(([name, action]) => {
    const onClick = () => {
      essay.focus();
      action();
    };
    return h("button", { type: "button", onClick }, name);
  });
}

/** To and Subject as in the test: given by the question, not editable. */
function emailHeader() {
  const to = h("dd");
  const subject = h("dd");
  const element = h("dl", { className: "email" }, h("dt", {}, "To:"), to, h("dt", {}, "Subject:"), subject);
  return {
    element,
    update({ type, prompt }) {
      const email = splitEmailPrompt(prompt);
      element.hidden = type !== "Email" || !email.to;
      setText(to, email.to);
      setText(subject, email.subject);
    },
  };
}

/**
 * @param {(text: string) => void} onEssay
 * @returns {import("../shared/dom.js").Component & { setDisabled: (disabled: boolean) => void }}
 */
export function editor(onEssay) {
  // Spellcheck is off because the real test has none.
  const essay = h("textarea", { id: "essay", spellcheck: false, required: true });
  essay.setAttribute("aria-label", "Your response");
  essay.addEventListener("input", () => onEssay(essay.value));
  const buttons = editButtons(essay);
  const words = h("span");
  const header = emailHeader();
  const wordCount = hideable("Word Count", words);
  const tools = h("div", { role: "group", ariaLabel: "Editing", className: "tools" }, ...buttons);
  return {
    element: h(
      "div",
      { className: "editor" },
      h("div", { className: "toolbar" }, tools, wordCount),
      h("div", { className: "sheet" }, header.element, essay),
    ),
    update(state) {
      header.update(state);
      if (essay.value !== state.essay) essay.value = state.essay;
      setText(words, `${countWords(state.essay)} words`);
    },
    setDisabled(disabled) {
      for (const control of [essay, ...buttons]) control.disabled = disabled;
    },
  };
}
