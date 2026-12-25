import { type Component, h, setText } from "../shared/dom";
import { formatClock, TIMER_SECONDS } from "../shared/timers";
import type { ReadFile } from "../speaking/avatar/person";
import { interviewer } from "../speaking/interviewer";
import { topBar } from "./topBar";

export function interviewScreen(readPeopleFile: ReadFile, { onStop }: { onStop: () => void }): Component {
  const bar = topBar(null, <button type="button" onClick={onStop}>Stop interview</button>);
  const label = h("label", { htmlFor: "answer-time" });
  const time = h("progress", { id: "answer-time", max: TIMER_SECONDS.Speaking });
  const recording = (
    <div className="recording">
      {label}
      {time}
    </div>
  );
  const picture = interviewer(readPeopleFile);
  return {
    element: (
      <div className="screen">
        {bar.element}
        <main className="page interview">
          {picture.element}
          {recording}
        </main>
      </div>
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
