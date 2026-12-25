import { appendToDoc, deleteTab } from "./docsApi.js";
import { getFolderId } from "./driveFiles.js";
import { googleAuth } from "./googleAuth.js";
import { getPracticeDoc, openPracticeTab, readPracticeTabs } from "./practiceDoc.js";

/** @type {import("../src/app/store.js").Platform} */
export const extensionPlatform = {
  stateKey: "practice",
  getValue: async (key) => (await chrome.storage.local.get(key))[key],
  setValue: (key, value) => chrome.storage.local.set({ [key]: value }),
  fetch: (...args) => fetch(...args),
  getDoc: getPracticeDoc,
  openPracticeTab,
  readPracticeTabs,
  canReachGoogle: googleAuth.hasAccess,
  deletePracticeTab: deleteTab,
  appendToDoc,
  drive: { ...googleAuth, getFolderId },
};
