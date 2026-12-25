import { checkGemini, DEFAULT_GEMINI_MODEL } from "../gemini/client";
import { errorMessage, type Platform } from "../app/store";
import { h, onSubmit } from "../shared/dom";
import { readSettings, writeSettings } from "./values";

const KEY_PAGE = "https://aistudio.google.com/apikey";

/** Enough to recognize the key: every key starts with the same few characters. */
const SHOWN_KEY_LENGTH = 8;

const textField = (id: string, props: Parameters<typeof h<"input">>[1]) =>
  h("input", { id, autocomplete: "off", spellcheck: false, ...props });

function geminiFields() {
  const key = textField("key", { type: "password", autofocus: true, "aria-describedby": "key-help" });
  const model = textField("model", { placeholder: DEFAULT_GEMINI_MODEL });
  const saved = <span />;
  const element = (
    <div className="stack">
      <label htmlFor="key">Gemini API key</label>
      {key}
      <small id="key-help">
        {saved}
        <a href={KEY_PAGE} target="_blank" rel="noopener">Get a free key from Google AI Studio</a>
        . It is stored only in this browser.
      </small>
      <label htmlFor="model">Gemini model (optional)</label>
      {model}
    </div>
  );
  return { key, model, saved, element };
}

export function settingsDialog(platform: Platform) {
  const { key, model, saved, element: fields } = geminiFields();
  const error = <p role="alert" />;
  const save = h("button", { type: "submit", className: "primary" }, "Save settings");

  /** Saves only what Gemini accepts, so a bad key shows up here and not in the test. */
  async function submit() {
    const values = { key: key.value, model: model.value };
    save.disabled = true;
    error.textContent = "";
    try {
      const { key: savedKey } = await readSettings(platform);
      await checkGemini({
        key: values.key.trim() || savedKey,
        model: values.model.trim() || DEFAULT_GEMINI_MODEL,
        fetch: platform.fetch,
      });
      if (!element.open) return; // cancelled meanwhile
      await writeSettings(platform, values);
      element.close();
    } catch (e) {
      error.textContent = `Not saved. ${errorMessage(e)}`;
    } finally {
      save.disabled = false;
    }
  }

  const element = h(
    "dialog",
    { "aria-labelledby": "settings-title" },
    <h1 id="settings-title">Settings</h1>,
    <form className="stack" onSubmit={onSubmit(submit)}>
      {fields}
      {error}
      <div className="row">
        <button type="button" onClick={() => element.close()}>Cancel</button>
        {save}
      </div>
    </form>,
  );
  return {
    element,
    async open() {
      const current = await readSettings(platform);
      key.value = "";
      key.required = !current.key;
      key.placeholder = current.key ? `Saved key: ${current.key.slice(0, SHOWN_KEY_LENGTH)}…` : "";
      saved.textContent = current.key ? "Leave this empty to keep the saved key. " : "";
      model.value = current.model;
      error.textContent = "";
      element.showModal();
    },
  };
}
