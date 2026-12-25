import { docFromTab } from "./docTarget.js";
import { pasteIntoDoc } from "./docsPaste.js";
import { gmFetch } from "./gmFetch.js";
import { readPeopleFile } from "./peopleFiles.js";

const currentDoc = () => docFromTab({ url: location.href, title: document.title });

/** @returns {import("../../extension/src/app/store").Platform} */
export const createUserscriptPlatform = () => ({
  // One session per Doc, because every open Doc has its own sidebar.
  stateKey: `practice:${currentDoc().id}`,
  getValue: async (key) => GM_getValue(key),
  setValue: (key, value) => GM_setValue(key, value),
  fetch: gmFetch,
  readPeopleFile,
  getDoc: async () => currentDoc(),
  appendToDoc: (doc, text) => pasteIntoDoc(gmFetch, doc, text),
});
