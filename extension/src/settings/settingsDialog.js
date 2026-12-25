import { checkGemini, DEFAULT_GEMINI_MODEL } from "../gemini/geminiClient.js";
import { errorMessage } from "../app/store.js";
import { h, onSubmit } from "../shared/dom.js";
import { readSettings, writeSettings } from "./settings.js";

const KEY_PAGE = "https://aistudio.google.com/apikey";

/** Enough to recognize the key: every key starts with the same few characters. */
const SHOWN_KEY_LENGTH = 8;

const textField = (id, props) => h("input", { id, autocomplete: "off", spellcheck: false, ...props });

function geminiFields() {
  const key = textField("key", { type: "password", autofocus: true, "aria-describedby": "key-help" });
  const model = textField("model", { placeholder: DEFAULT_GEMINI_MODEL });
  const saved = h("span");
  const link = h("a", { href: KEY_PAGE, target: "_blank", rel: "noopener" }, "Get a free key from Google AI Studio");
  const elements = [
    h("label", { htmlFor: "key" }, "Gemini API key"),
    key,
    h("small", { id: "key-help" }, saved, link, ". It is stored only in this browser."),
    h("label", { htmlFor: "model" }, "Gemini model (optional)"),
    model,
  ];
  return { key, model, saved, elements };
}

/** @param {import("../app/store.js").Platform} platform */
export function settingsDialog(platform) {
  const { key, model, saved, elements } = geminiFields();
  const error = h("p", { role: "alert" });
  const cancel = h("button", { type: "button", onClick: () => element.close() }, "Cancel");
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

  const buttons = h("div", { className: "row" }, cancel, save);
  const form = h("form", { className: "stack", onSubmit: onSubmit(submit) }, ...elements, error, buttons);
  const title = h("h1", { id: "settings-title" }, "Settings");
  const element = h("dialog", { "aria-labelledby": "settings-title" }, title, form);
  return {
    element,
    async open() {
      const current = await readSettings(platform);
      key.value = "";
      key.required = !current.key;
      saved.textContent = current.key
        ? `Saved key: ${current.key.slice(0, SHOWN_KEY_LENGTH)}… Leave this empty to keep it. `
        : "";
      model.value = current.model;
      error.textContent = "";
      element.showModal();
    },
  };
}
