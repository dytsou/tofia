const PAGE = "pages/practice.html";

/** One practice tab at a time: a second click returns to it, so a running test is not duplicated. */
chrome.action.onClicked.addListener(async () => {
  const [open] = await chrome.runtime.getContexts({
    contextTypes: ["TAB"],
    documentUrls: [chrome.runtime.getURL(PAGE)],
  });
  if (!open) {
    await chrome.tabs.create({ url: PAGE });
    return;
  }
  await chrome.tabs.update(open.tabId, { active: true });
  await chrome.windows.update(open.windowId, { focused: true });
});
