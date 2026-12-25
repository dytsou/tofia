import { errorMessage, type Platform, type Store } from "../app/store";

/** Writes pending text in order, one writer at a time so nothing is appended twice. */
export function createSaver(store: Store, platform: Pick<Platform, "appendToDoc">) {
  async function flush() {
    while (store.state.pending.length) {
      const [{ doc, text }] = store.state.pending;
      try {
        await platform.appendToDoc(doc, text);
      } catch (e) {
        store.dispatch("SAVE_FAIL", errorMessage(e));
        return;
      }
      store.dispatch("SAVED");
    }
  }

  let queue = Promise.resolve();
  return () => {
    queue = queue.then(flush);
    return queue;
  };
}
