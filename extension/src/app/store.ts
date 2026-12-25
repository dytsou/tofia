import type { GoogleAuth } from "../shared/authorized";
import { type ActionType, initialState, type Payload, reduce } from "./practiceState";
import type { PracticeState } from "./types";

/** Where results go. */
export interface DocTarget {
  id: string;
  name: string;
  /** A tab inside the Doc. */
  tabId?: string | null;
  /** Set when the Doc may not be open. */
  url?: string;
}

/** What the extension and the userscript each provide. Only the extension has the optional members. */
export interface Platform {
  stateKey: string;
  getValue: (key: string) => Promise<any>;
  setValue: (key: string, value: unknown) => unknown;
  fetch: typeof fetch;
  /** Reads a file of extension/people. */
  readPeopleFile: (path: string) => Promise<ArrayBuffer>;
  getDoc: () => Promise<DocTarget>;
  openPracticeTab?: (doc: DocTarget, title: string) => Promise<DocTarget>;
  readPracticeTabs?: () => Promise<{ doc: DocTarget; text: string }[]>;
  canReachGoogle?: () => Promise<boolean>;
  deletePracticeTab?: (doc: DocTarget) => Promise<void>;
  appendToDoc: (doc: DocTarget, text: string) => Promise<void>;
  drive?: GoogleAuth & { getFolderId: () => Promise<string> };
}

export type Store = Awaited<ReturnType<typeof createStore>>;

export interface AppContext {
  platform: Platform;
  store: Store;
  save: () => Promise<void>;
  confirmDiscard: () => Promise<boolean>;
}

/** Holds the state, saves it on every change, and tells the UI. */
export async function createStore(platform: Pick<Platform, "stateKey" | "getValue" | "setValue">) {
  let state = initialState();
  const listeners = new Set<(state: PracticeState) => void>();

  const saved = await platform.getValue(platform.stateKey);
  if (saved) state = reduce(state, { type: "RESTORE", payload: saved });

  return {
    get state() {
      return state;
    },
    dispatch<T extends ActionType>(type: T, ...[payload]: Payload<T>) {
      state = reduce(state, { type, payload });
      // shortcut: recordings (Blobs) are not persisted, move them to IndexedDB if losing them on close hurts.
      platform.setValue(platform.stateKey, { ...state, recordings: [] });
      for (const listener of listeners) listener(state);
    },
    subscribe(listener: (state: PracticeState) => void) {
      listeners.add(listener);
      listener(state);
    },
  };
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
