import { h, setText } from "../shared/dom.js";
import { formatClock, TIMER_SECONDS } from "../shared/timers.js";
import { interviewer } from "../speaking/interviewer.js";
import { topBar } from "./topBar.js";

/**
 * @param {{ onStop: () => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function interviewScreen({ onStop }) {
  const bar = topBar(h("button", { type: "button", onClick: onStop }, "Stop interview"));
  const label = h("label", { htmlFor: "answer-time" });
  const time = h("progress", { id: "answer-time", max: TIMER_SECONDS.Speaking });
  const recording = h("div", { className: "recording" }, label, time);
  const picture = interviewer();
  return {
    element: h(
      "div",
      { className: "screen" },
      bar.element,
      h("main", { className: "page interview" }, picture.element, recording),
    ),
    update(state) {
      bar.update(state);
      picture.update(state);
      recording.classList.toggle("off", state.interviewer !== "listening");
      setText(label, `Response time ${formatClock(state.timerRemaining)}`);
      time.value = state.timerRemaining;
    },
  };
}
