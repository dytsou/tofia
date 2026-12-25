import { hasUngradedRecordings, isBusy } from "../app/practiceState";
import { resultCards } from "../scoring/results";
import { type Component, h, setText } from "../shared/dom";
import { recordingList } from "../speaking/recordings";
import { topBar } from "./topBar";

interface Actions {
  onAgain: () => void;
  onGrade: () => void;
  onLeave: () => void;
}

export function resultsScreen({ onAgain, onGrade, onLeave }: Actions): Component {
  const again = h("button", { type: "button", onClick: onAgain });
  const leave = h("button", { type: "button", className: "primary", onClick: onLeave }, "New question");
  const grade = h("button", { type: "button", onClick: onGrade }, "Grade recordings and save to Doc");
  const bar = topBar(again, leave);
  const parts = [recordingList(), resultCards()];
  const title = h("h2");
  return {
    element: (
      <div className="screen">
        {bar.element}
        <main className="page stack">
          {title}
          {grade}
          {parts.map((part) => part.element)}
        </main>
      </div>
    ),
    update(state) {
      bar.update(state);
      setText(title, `Results: ${state.title}`);
      setText(again, state.type === "Speaking" ? "Start the interview again" : "Revise my answer");
      again.hidden = !state.canContinue;
      again.disabled = leave.disabled = grade.disabled = isBusy(state);
      grade.hidden = !hasUngradedRecordings(state);
      for (const part of parts) part.update(state);
    },
  };
}
