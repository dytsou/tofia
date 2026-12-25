import { docFromTab } from "./docTarget.js";
import { pasteIntoDoc } from "./docsPaste.js";
import { gmFetch } from "./gmFetch.js";

const currentDoc = () => docFromTab({ url: location.href, title: document.title });

/** @returns {import("../../extension/src/app/store.js").Platform} */
export const createUserscriptPlatform = () => ({
  // One session per Doc, because every open Doc has its own sidebar.
  stateKey: `practice:${currentDoc().id}`,
  getValue: async (key) => GM_getValue(key),
  setValue: (key, value) => GM_setValue(key, value),
  fetch: gmFetch,
  getDoc: async () => currentDoc(),
  appendToDoc: (doc, text) => pasteIntoDoc(gmFetch, doc, text),
});
