import { isBusy } from "../app/practiceState.js";
import { splitEmailPrompt } from "../question/emailPrompt.js";
import { h, onSubmit, setText } from "../shared/dom.js";
import { hideable } from "../shared/hideable.js";
import { formatClock } from "../shared/timers.js";
import { editor } from "../writing/editor.js";
import { topBar } from "./topBar.js";

/**
 * Question on the left, response on the right.
 * @param {{ onEssay: (text: string) => void, onScore: () => void, onLeave: () => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function writingScreen({ onEssay, onScore, onLeave }) {
  const clock = h("span", { className: "clock" });
  const leave = h("button", { type: "button", onClick: onLeave }, "Exit");
  const submit = h("button", { type: "submit", className: "primary" }, "Submit");
  const bar = topBar(hideable("Time", clock), leave, submit);
  const prompt = h("section", { className: "prompt", tabIndex: 0, ariaLabel: "Question" });
  const response = editor(onEssay);
  return {
    element: h(
      "form",
      { className: "screen", onSubmit: onSubmit(onScore) },
      bar.element,
      h("main", { className: "split" }, prompt, response.element),
    ),
    update(state) {
      const busy = isBusy(state);
      bar.update(state);
      setText(clock, formatClock(state.timerRemaining));
      setText(prompt, state.type === "Email" ? splitEmailPrompt(state.prompt).body : state.prompt);
      response.update(state);
      response.setDisabled(busy);
      submit.disabled = leave.disabled = busy;
    },
  };
}
