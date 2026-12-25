import { TASKS } from "../question/tasks";
import { type Component, h, setText } from "../shared/dom";

/** Dark bar on top of every test screen: section and task on the left, controls on the right. */
export function topBar(...controls: HTMLElement[]): Component {
  const section = <span className="section" />;
  const name = h("h1", { tabIndex: -1 });
  return {
    element: (
      <header className="topbar">
        <div>
          {section}
          {name}
        </div>
        {controls}
      </header>
    ),
    update({ type }) {
      setText(section, TASKS[type].section);
      setText(name, TASKS[type].name);
    },
  };
}
