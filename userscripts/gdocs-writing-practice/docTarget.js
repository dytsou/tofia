/**
 * @param {{ url?: string, title?: string } | undefined} tab
 * @returns {import("../../extension/src/app/store").DocTarget}
 */
export function docFromTab(tab) {
  const match = tab?.url?.match(
    /^https:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([\w-]{20,})/,
  );
  if (!match) {
    throw new Error("Open the Google Doc you want to save to, then try again.");
  }
  return {
    id: match[1],
    tabId: new URL(tab.url).searchParams.get("tab"),
    // The suffix is localized, for example "Google Docs" or "Google Dokumente".
    name: (tab.title ?? "").replace(/ - Google [^-]+$/, ""),
  };
}
