/**
 * Save to the open Doc without OAuth: paste into the editor, then read the Doc
 * back through its text export, because the page never reports whether a paste worked.
 */
import { docFromTab } from "./docTarget.js";

const CHECKS = 8;
const CHECK_INTERVAL_MS = 1500;
const FIRST_TAB = "t.0";

function focusedElement() {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

function pressEndOfDocument(target) {
  const mac = navigator.platform.startsWith("Mac");
  const key = mac
    ? { key: "ArrowDown", keyCode: 40, metaKey: true }
    : { key: "End", keyCode: 35, ctrlKey: true };
  target.dispatchEvent(new KeyboardEvent("keydown", { ...key, bubbles: true, cancelable: true }));
}

/** Synchronous, and gives focus back, so the user's typing never lands in the Doc. */
export function pasteAtEnd(text) {
  const editor = document
    .querySelector("iframe.docs-texteventtarget-iframe")
    ?.contentDocument?.querySelector('[contenteditable="true"]');
  if (!editor) throw new Error("The Google Docs editor is not ready, or this Doc is view-only.");
  const previous = focusedElement();
  editor.focus();
  pressEndOfDocument(editor);
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", `\n${text}`);
  editor.dispatchEvent(
    new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
  );
  previous?.focus();
}

async function docContains(fetch, doc, marker) {
  const tab = doc.tabId ? `&tab=${encodeURIComponent(doc.tabId)}` : "";
  const res = await fetch(
    `https://docs.google.com/document/d/${doc.id}/export?format=txt${tab}`,
    { signal: AbortSignal.timeout(30_000) },
  );
  if (!res.ok) throw new Error(`Could not read the Doc to check the save (HTTP ${res.status}).`);
  return (await res.text()).includes(marker);
}

function assertDocIsOpen(doc) {
  const open = docFromTab({ url: location.href });
  if (open.id !== doc.id || (open.tabId ?? FIRST_TAB) !== (doc.tabId ?? FIRST_TAB)) {
    throw new Error(`Go back to the document tab you started in (${doc.name}).`);
  }
}

/**
 * Resolves only once the text is confirmed in the Doc.
 * @param {typeof fetch} fetch
 * @param {import("../../extension/src/app/store.js").DocTarget} doc
 * @param {string} text a session block, which always has a unique Time line
 */
export async function pasteIntoDoc(fetch, doc, text, interval = CHECK_INTERVAL_MS) {
  const [marker] = text.match(/^Time: .+$/m);
  // On a retry the earlier paste may have landed after all.
  if (await docContains(fetch, doc, marker)) return;
  assertDocIsOpen(doc);
  pasteAtEnd(text);
  for (let i = 0; i < CHECKS; i++) {
    await new Promise((resolve) => setTimeout(resolve, interval));
    if (await docContains(fetch, doc, marker)) return;
  }
  throw new Error("The text did not show up in the Doc. Click inside the Doc, then try again.");
}
