import type { Platform } from "../src/app/store";
import { appendToDoc, deleteTab } from "./google/docs";
import { getFolderId } from "./google/drive";
import { googleAuth } from "./google/auth";
import { getPracticeDoc, openPracticeTab, readPracticeTabs } from "./google/practiceDoc";

export const extensionPlatform: Platform = {
  stateKey: "practice",
  getValue: async (key) => (await chrome.storage.local.get(key))[key],
  setValue: (key, value) => chrome.storage.local.set({ [key]: value }),
  fetch: (...args) => fetch(...args),
  readPeopleFile: async (path) => (await fetch(chrome.runtime.getURL(`people/${path}`))).arrayBuffer(),
  getDoc: getPracticeDoc,
  openPracticeTab,
  readPracticeTabs,
  canReachGoogle: googleAuth.hasAccess,
  deletePracticeTab: deleteTab,
  appendToDoc,
  drive: { ...googleAuth, getFolderId },
};
