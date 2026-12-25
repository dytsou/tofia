import { currentScreen } from "../screens/current";
import { type Component, h } from "../shared/dom";

const SCREENS_WITH_DOC = new Set(["home", "results"]);

/**
 * The practice Doc itself, next to the home and results screens. It stays out of the test screens.
 * Google's page runs in its own frame: Tofia cannot read it.
 */
export function docPanel(): Component & { toggle: HTMLButtonElement } {
  const frame = h("iframe", { title: "Practice Doc" });
  const element = (
    <aside className="doc" hidden>
      {frame}
    </aside>
  );
  let wanted = true;
  let available = false;

  const toggle = h("button", { type: "button" });
  const refresh = () => {
    toggle.hidden = !available;
    toggle.textContent = wanted ? "Hide Doc" : "Show Doc";
    element.hidden = !available || !wanted;
  };
  toggle.addEventListener("click", () => {
    wanted = !wanted;
    refresh();
  });

  return {
    element,
    toggle,
    update(state) {
      // Only the extension's Doc has a URL: the userscript already runs on top of its Doc.
      const url = state.doc?.url;
      available = Boolean(url) && SCREENS_WITH_DOC.has(currentScreen(state));
      if (available && url && frame.dataset.url !== url) {
        frame.dataset.url = url;
        frame.src = url;
      }
      refresh();
    },
  };
}
