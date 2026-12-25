import type { driveOption } from "../drive/option";
import { TASKS } from "../question/tasks";
import { type Component, h } from "../shared/dom";
import type { QuestionType } from "../shared/timers";
import { topBar } from "./topBar";

interface Actions {
  onBegin: () => void;
  onLeave: () => void;
}

export function directionsScreen(drive: ReturnType<typeof driveOption>, { onBegin, onLeave }: Actions): Component {
  const bar = topBar(
    <button type="button" onClick={onLeave}>Exit</button>,
    <button type="button" className="primary" onClick={onBegin}>Begin</button>,
  );
  const directions = <div className="stack" />;
  let shown: QuestionType | undefined;
  return {
    element: (
      <div className="screen">
        {bar.element}
        <main className="page stack">
          <h2>Directions</h2>
          {directions}
          {drive.element}
        </main>
      </div>
    ),
    update(state) {
      bar.update(state);
      drive.update(state);
      if (state.type === shown) return;
      shown = state.type;
      directions.replaceChildren(...TASKS[shown].directions.map((text) => h("p", {}, text)));
      drive.element.hidden = !drive.available || shown !== "Speaking";
    },
  };
}
