import { TASKS } from "../question/tasks.js";
import { h, setText } from "../shared/dom.js";

/**
 * Dark bar on top of every test screen: section and task on the left, controls on the right.
 * @param {...HTMLElement} controls
 * @returns {import("../shared/dom.js").Component}
 */
export function topBar(...controls) {
  const section = h("span", { className: "section" });
  const name = h("h1", { tabIndex: -1 });
  return {
    element: h("header", { className: "topbar" }, h("div", {}, section, name), ...controls),
    update({ type }) {
      setText(section, TASKS[type].section);
      setText(name, TASKS[type].name);
    },
  };
}
