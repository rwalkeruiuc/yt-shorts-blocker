chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({
    enabled: true,
    redirectShorts: true,
    hideShortsShelf: true,
    hideSidebarLink: true,
    hideShortsInFeed: true,
  });
});
