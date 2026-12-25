import { type Component, h, setText } from "../shared/dom";
import { hideable } from "../shared/hideable";
import { splitEmailPrompt } from "../question/email";
import { countWords } from "./wordCount";

/**
 * Cut, Paste, Undo and Redo as in the test. The clipboard is the editor's own,
 * so it needs no permission and nothing can be pasted in from outside by accident.
 */
function editButtons(essay: HTMLTextAreaElement) {
  let clipboard = "";
  const edit = (command: string, text?: string) =>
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
function emailHeader(): Component {
  const to = <dd />;
  const subject = <dd />;
  const element = (
    <dl className="email">
      <dt>To:</dt>
      {to}
      <dt>Subject:</dt>
      {subject}
    </dl>
  );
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

type Editor = Component & { setDisabled: (disabled: boolean) => void };

export function editor(onEssay: (text: string) => void): Editor {
  // Spellcheck is off because the real test has none.
  const essay = h("textarea", { id: "essay", spellcheck: false, required: true });
  essay.setAttribute("aria-label", "Your response");
  essay.addEventListener("input", () => onEssay(essay.value));
  const buttons = editButtons(essay);
  const words = <span />;
  const header = emailHeader();
  return {
    element: (
      <div className="editor">
        <div className="toolbar">
          <div role="group" ariaLabel="Editing" className="tools">{buttons}</div>
          {hideable("Word Count", words)}
        </div>
        <div className="sheet">
          {header.element}
          {essay}
        </div>
      </div>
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
