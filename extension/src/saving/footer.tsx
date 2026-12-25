import type { PracticeState } from "../app/types";
import { type Component, h, setText } from "../shared/dom";

function saveState({ pending, saveError }: PracticeState) {
  if (saveError) return "Not saved yet";
  return pending.length ? "Saving…" : "";
}

interface Actions {
  onSettings: () => void;
  onClose?: () => void;
}

/** Below every screen: where results go, settings, and the way out. */
export function footer(docToggle: HTMLElement, { onSettings, onClose }: Actions): Component {
  const doc = h("a", { target: "_blank", rel: "noopener" });
  const saving = <strong />;
  const target = (
    <span>
      {"Saves to: "}
      {doc} {saving}
    </span>
  );
  const close = h("button", { type: "button", onClick: onClose });
  return {
    element: (
      <footer>
        {target}
        <small>Unofficial practice tool, not affiliated with ETS</small>
        {docToggle}
        <button type="button" onClick={onSettings}>Settings</button>
        {onClose ? close : null}
      </footer>
    ),
    update(state) {
      target.hidden = !state.doc;
      setText(doc, state.doc?.name ?? "");
      // Without href it is plain text: the userscript's Doc is already open.
      if (state.doc?.url) doc.href = state.doc.url;
      setText(saving, saveState(state));
      const timed = state.phase === "practicing" && state.type !== "Speaking";
      setText(close, timed ? "Pause and go to Doc" : "Back to Doc");
      // An interview cannot wait: it would keep asking and recording out of sight.
      close.disabled = state.phase === "recording";
    },
  };
}
