import { h, setText } from "../shared/dom.js";

/** Status, errors, and text that is not in the Doc yet.
 * @param {{ onRetrySave: () => void, onCopyUnsaved: () => void }} actions
 * @returns {import("../shared/dom.js").Component}
 */
export function notices({ onRetrySave, onCopyUnsaved }) {
  const status = h("p", { role: "status" });
  const busy = h("progress", { ariaLabel: "Working" });
  const error = h("p", { role: "alert", className: "alert" });
  const saveError = h("p", { role: "alert" });
  const unsaved = h(
    "div",
    { className: "alert stack" },
    saveError,
    h("button", { type: "button", onClick: onRetrySave }, "Try saving again"),
    h("button", { type: "button", onClick: onCopyUnsaved }, "Copy the text and dismiss"),
  );
  return {
    element: h("div", { className: "stack notices" }, status, busy, error, unsaved),
    update(state) {
      setText(status, state.status);
      busy.hidden = !["generating", "scoring"].includes(state.phase);
      setText(error, state.error);
      error.hidden = !state.error;
      setText(saveError, state.saveError && `Not saved to Google Docs yet. ${state.saveError}`);
      unsaved.hidden = !state.saveError;
    },
  };
}
