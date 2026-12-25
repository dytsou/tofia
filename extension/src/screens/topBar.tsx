import { isBusy } from "../app/practiceState";
import { TASKS } from "../question/tasks";
import { type Component, h, setText } from "../shared/dom";

function homeIcon() {
  const [svg, path] = ["svg", "path"].map((tag) => document.createElementNS("http://www.w3.org/2000/svg", tag));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", "M3 11.5 12 4l9 7.5M5.5 9.5V20H10v-6h4v6h4.5V9.5");
  svg.append(path);
  return svg;
}

/**
 * Dark bar on top of every test screen: the way home and the task on the left, controls on the right.
 * Without `onHome` there is no way home, as during an interview.
 */
export function topBar(onHome: (() => void) | null, ...controls: HTMLElement[]): Component {
  const home = h(
    "button",
    { type: "button", className: "home", ariaLabel: "Home", title: "Home", onClick: onHome ?? undefined },
    homeIcon(),
  );
  const section = <span className="section" />;
  const name = h("h1", { tabIndex: -1 });
  return {
    element: (
      <header className="topbar">
        {onHome ? home : null}
        <div className="title">
          {section}
          {name}
        </div>
        {controls}
      </header>
    ),
    update(state) {
      home.disabled = isBusy(state);
      setText(section, TASKS[state.type].section);
      setText(name, TASKS[state.type].name);
    },
  };
}
