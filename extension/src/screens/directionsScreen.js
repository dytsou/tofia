import { TASKS } from "../question/tasks.js";
import { h } from "../shared/dom.js";
import { topBar } from "./topBar.js";

/**
 * @param {ReturnType<typeof import("../drive/driveOption.js").driveOption>} driveOption
 * @param {{ onBegin: () => void, onLeave: () => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function directionsScreen(driveOption, { onBegin, onLeave }) {
  const leave = h("button", { type: "button", onClick: onLeave }, "Exit");
  const begin = h("button", { type: "button", className: "primary", onClick: onBegin }, "Begin");
  const bar = topBar(leave, begin);
  const directions = h("div", { className: "stack" });
  let shown;
  return {
    element: h(
      "div",
      { className: "screen" },
      bar.element,
      h("main", { className: "page stack" }, h("h2", {}, "Directions"), directions, driveOption.element),
    ),
    update(state) {
      bar.update(state);
      driveOption.update(state);
      if (state.type === shown) return;
      shown = state.type;
      directions.replaceChildren(...TASKS[shown].directions.map((text) => h("p", {}, text)));
      driveOption.element.hidden = !driveOption.available || shown !== "Speaking";
    },
  };
}
