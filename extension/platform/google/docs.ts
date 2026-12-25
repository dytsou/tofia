/**
 * The practice Doc's content through the official Docs API.
 * A resolved promise means Google confirmed the write.
 */
import type { DocTarget } from "../../src/app/store";
import { findRecordingLinks } from "../../src/saving/recordingLink";
import { googleRequest, hasStatus } from "./request";

/** The parts of a Docs API tab that are asked for. */
interface Tab {
  tabProperties: { tabId: string };
  documentTab?: {
    body?: {
      content: { endIndex: number; paragraph?: { elements?: { textRun?: { content?: string } }[] } }[];
    };
  };
  childTabs?: Tab[];
}

const TAB_FIELDS = "tabProperties/tabId,documentTab/body/content/endIndex";
// The user can nest tabs, up to three levels deep.
const docFields = (tab: string) => `revisionId,tabs(${tab},childTabs(${tab},childTabs(${tab})))`;

const callDocs = (path: string, body?: object) =>
  googleRequest("Google Docs", `https://docs.googleapis.com/v1/documents/${path}`, body);

const flattenTabs = (tabs: Tab[] = []): Tab[] => tabs.flatMap((tab) => [tab, ...flattenTabs(tab.childTabs)]);

async function readTabs(docId: string, tabFields = TAB_FIELDS) {
  const query = new URLSearchParams({
    includeTabsContent: "true",
    fields: docFields(tabFields),
  });
  const { revisionId, tabs } = await callDocs(`${docId}?${query}`);
  return { revisionId, all: flattenTabs(tabs) };
}

const TEXT_FIELDS =
  "tabProperties/tabId,documentTab/body/content/paragraph/elements/textRun/content";

/** The plain text of every tab. */
export async function readTexts(docId: string) {
  const { all } = await readTabs(docId, TEXT_FIELDS);
  return all.map(({ tabProperties, documentTab }) => ({
    tabId: tabProperties.tabId,
    text: (documentTab?.body?.content ?? [])
      .flatMap((block) => block.paragraph?.elements ?? [])
      .map((element) => element.textRun?.content ?? "")
      .join(""),
  }));
}

/** Where the text of the tab ends right now, as links need exact positions. */
async function readEnd({ id, tabId }: DocTarget) {
  const { revisionId, all } = await readTabs(id);
  const tab = tabId ? all.find((t) => t.tabProperties.tabId === tabId) : all[0];
  if (!tab) throw new Error("The tab of this practice was deleted.");
  return { revisionId, index: tab.documentTab!.body!.content.at(-1)!.endIndex - 1 };
}

/** Text and links go in one batch, which Docs applies completely or not at all. */
async function linkedAppend(doc: DocTarget, tab: { tabId?: string }, rawText: string) {
  // Docs drops these characters on insert, which would shift the link positions.
  const text = rawText.replace(/[\u0000-\u0008\u000c-\u001f\ue000-\uf8ff]/g, "");
  const { revisionId, index } = await readEnd(doc);
  const offset = index + 1; // the text starts after an inserted newline
  const links = findRecordingLinks(text).map(({ url, start, end }) => ({
    updateTextStyle: {
      range: { ...tab, startIndex: offset + start, endIndex: offset + end },
      textStyle: { link: { url } },
      fields: "link",
    },
  }));
  return {
    requests: [{ insertText: { location: { ...tab, index }, text: `\n${text}` } }, ...links],
    // Google adjusts the positions if someone edits the Doc in between.
    writeControl: { targetRevisionId: revisionId },
  };
}

const plainAppend = (tab: { tabId?: string }, text: string) => ({
  requests: [{ insertText: { endOfSegmentLocation: tab, text: `\n${text}` } }],
});

export async function appendToDoc(doc: DocTarget, text: string) {
  const tab = doc.tabId ? { tabId: doc.tabId } : {}; // without an ID Docs uses the first tab
  try {
    const update = findRecordingLinks(text).length
      ? await linkedAppend(doc, tab, text)
      : plainAppend(tab, text);
    await callDocs(`${doc.id}:batchUpdate`, update);
  } catch (e) {
    if (!hasStatus(e, 404)) throw e;
    throw new Error(
      `${e.message}. The practice Doc was deleted or belongs to another Google account. Copy the text, then generate a question to get a new Doc.`,
    );
  }
}

/** @returns ID of the new tab */
export async function addTab(docId: string, title: string): Promise<string> {
  const { replies } = await callDocs(`${docId}:batchUpdate`, {
    requests: [{ addDocumentTab: { tabProperties: { title } } }],
  });
  return replies[0].addDocumentTab.tabProperties.tabId;
}

/** Delete the tab of a practice. A tab or Doc that is already gone counts as deleted. */
export async function deleteTab({ id, tabId }: DocTarget) {
  let tabs: Tab[];
  try {
    tabs = (await readTabs(id)).all;
  } catch (e) {
    if (hasStatus(e, 404)) return;
    throw e;
  }
  const tab = tabs.find((t) => t.tabProperties.tabId === tabId);
  if (!tab) return;
  if (tab.childTabs?.length) {
    // Google would delete them too.
    throw new Error("Its tab in Google Docs has other tabs inside. Move them out, then try again.");
  }
  await callDocs(`${id}:batchUpdate`, { requests: [{ deleteTab: { tabId } }] });
}
