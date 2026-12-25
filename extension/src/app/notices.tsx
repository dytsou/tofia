import { type Component, h, setText } from "../shared/dom";

interface Actions {
  onRetrySave: () => void;
  onCopyUnsaved: () => void;
}

/** Status, errors, and text that is not in the Doc yet. */
export function notices({ onRetrySave, onCopyUnsaved }: Actions): Component {
  const status = <p role="status" />;
  const busy = <progress ariaLabel="Working" />;
  const error = <p role="alert" className="alert" />;
  const saveError = <p role="alert" />;
  const unsaved = (
    <div className="alert stack">
      {saveError}
      <button type="button" onClick={onRetrySave}>Try saving again</button>
      <button type="button" onClick={onCopyUnsaved}>Copy the text and dismiss</button>
    </div>
  );
  return {
    element: (
      <div className="stack notices">
        {status}
        {busy}
        {error}
        {unsaved}
      </div>
    ),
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
