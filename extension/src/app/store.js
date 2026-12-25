import { initialState, reduce } from "./practiceState.js";

/**
 * Where results go. `tabId` is a tab inside the Doc, `url` is set when the Doc may not be open.
 * @typedef {{ id: string, name: string, tabId?: string | null, url?: string }} DocTarget
 */

/**
 * What the extension and the userscript each provide. Only the extension has the
 * optional members.
 * @typedef {{
 *   stateKey: string,
 *   getValue: (key: string) => Promise<any>,
 *   setValue: (key: string, value: any) => unknown,
 *   fetch: typeof fetch,
 *   getDoc: () => Promise<DocTarget>,
 *   openPracticeTab?: (doc: DocTarget, title: string) => Promise<DocTarget>,
 *   readPracticeTabs?: () => Promise<{ doc: DocTarget, text: string }[]>,
 *   canReachGoogle?: () => Promise<boolean>,
 *   deletePracticeTab?: (doc: DocTarget) => Promise<void>,
 *   appendToDoc: (doc: DocTarget, text: string) => Promise<void>,
 *   drive?: import("../shared/authorized.js").GoogleAuth & { getFolderId: () => Promise<string> },
 * }} Platform
 */

/**
 * @typedef {{
 *   platform: Platform,
 *   store: Awaited<ReturnType<typeof createStore>>,
 *   save: () => Promise<void>,
 *   confirmDiscard: () => Promise<boolean>,
 * }} AppContext
 */

/**
 * Holds the state, saves it on every change, and tells the UI.
 * @param {Platform} platform
 */
export async function createStore(platform) {
  let state = initialState();
  const listeners = new Set();

  const saved = await platform.getValue(platform.stateKey);
  if (saved) state = reduce(state, { type: "RESTORE", payload: saved });

  return {
    get state() {
      return state;
    },
    dispatch(type, payload) {
      state = reduce(state, { type, payload });
      // shortcut: recordings (Blobs) are not persisted, move them to IndexedDB if losing them on close hurts.
      platform.setValue(platform.stateKey, { ...state, recordings: [] });
      for (const listener of listeners) listener(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
    },
  };
}

/** @param {unknown} e */
export const errorMessage = (e) => (e instanceof Error ? e.message : String(e));
