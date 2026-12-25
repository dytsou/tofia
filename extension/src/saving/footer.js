import { h, setText } from "../shared/dom.js";

function saveState({ pending, saveError }) {
  if (saveError) return "Not saved yet";
  return pending.length ? "Saving…" : "";
}

/**
 * Below every screen: where results go, settings, and the way out.
 * @param {HTMLElement} docToggle
 * @param {{ onSettings: () => void, onClose?: () => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function footer(docToggle, { onSettings, onClose }) {
  const doc = h("a", { target: "_blank", rel: "noopener" });
  const saving = h("strong");
  const target = h("span", {}, "Saves to: ", doc, " ", saving);
  const element = h(
    "footer",
    {},
    target,
    h("small", {}, "Unofficial practice tool, not affiliated with ETS"),
    docToggle,
    h("button", { type: "button", onClick: onSettings }, "Settings"),
  );
  const close = h("button", { type: "button", onClick: onClose });
  if (onClose) element.append(close);
  return {
    element,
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
