import { isBusy } from "../app/practiceState";
import { splitEmailPrompt } from "../question/email";
import { type Component, h, onSubmit, setText } from "../shared/dom";
import { hideable } from "../shared/hideable";
import { formatClock } from "../shared/timers";
import { editor } from "../writing/editor";
import { topBar } from "./topBar";

interface Actions {
  onEssay: (text: string) => void;
  onScore: () => void;
  onLeave: () => void;
}

/** Question on the left, response on the right. */
export function writingScreen({ onEssay, onScore, onLeave }: Actions): Component {
  const clock = <span className="clock" />;
  const leave = h("button", { type: "button", onClick: onLeave }, "Exit");
  const submit = h("button", { type: "submit", className: "primary" }, "Submit");
  const bar = topBar(hideable("Time", clock), leave, submit);
  const prompt = h("section", { className: "prompt", tabIndex: 0, ariaLabel: "Question" }); // focusable, to scroll with the keyboard
  const response = editor(onEssay);
  return {
    element: (
      <form className="screen" onSubmit={onSubmit(onScore)}>
        {bar.element}
        <main className="split">
          {prompt}
          {response.element}
        </main>
      </form>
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
