(() => {
  'use strict';

  // Default settings
  const DEFAULTS = {
    enabled: true,
    redirectShorts: true,
    hideShortsShelf: true,
    hideSidebarLink: true,
    hideShortsInFeed: true,
  };

  let settings = { ...DEFAULTS };

  // Load settings then start
  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = stored;
    if (settings.enabled) {
      init();
    }
  });

  // Listen for settings changes from popup
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      settings[key] = newValue;
    }
    if (settings.enabled) {
      applyAll();
    } else {
      removeInjectedStyles();
    }
  });

  // ── Redirect shorts URLs ──────────────────────────────────────────────────

  function maybeRedirect() {
    if (!settings.redirectShorts) return;
    const match = location.pathname.match(/^\/shorts\/([^/?#]+)/);
    if (match) {
      const videoId = match[1];
      const params = location.search ? location.search : '';
      location.replace(`https://www.youtube.com/watch?v=${videoId}${params ? '&' + params.slice(1) : ''}`);
    }
  }

  // ── DOM cleaning ──────────────────────────────────────────────────────────

  // Selectors that map to each feature flag
  const SELECTORS = {
    hideShortsShelf: [
      'ytd-reel-shelf-renderer',
      'ytd-rich-shelf-renderer[is-shorts]',
    ],
    hideSidebarLink: [
      'ytd-guide-entry-renderer:has(a[title="Shorts"])',
      'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
      'ytd-pivot-bar-item-renderer:has([tab-identifier="FEshorts"])',
    ],
    hideShortsInFeed: [
      'ytd-video-renderer:has(a[href*="/shorts/"])',
      'ytd-grid-video-renderer:has(a[href*="/shorts/"])',
      'ytd-rich-item-renderer:has(a[href*="/shorts/"])',
      'ytd-compact-video-renderer:has(a[href*="/shorts/"])',
    ],
  };

  function hideElements() {
    for (const [flag, selectors] of Object.entries(SELECTORS)) {
      if (!settings[flag]) continue;
      for (const sel of selectors) {
        try {
          document.querySelectorAll(sel).forEach((el) => {
            if (el.style.display !== 'none') el.style.setProperty('display', 'none', 'important');
          });
        } catch (_) {
          // :has() not supported — CSS fallback already covers it
        }
      }
    }
  }

  // ── Channel page Shorts tab ───────────────────────────────────────────────

  function hideShortsChannelTab() {
    document.querySelectorAll('yt-tab-shape, tp-yt-paper-tab').forEach((tab) => {
      if (tab.textContent.trim() === 'Shorts') {
        tab.style.setProperty('display', 'none', 'important');
      }
    });
  }

  // ── Style injection ───────────────────────────────────────────────────────

  const STYLE_ID = 'ytsb-dynamic-styles';

  function buildStylesheet() {
    const rules = [];

    if (settings.hideShortsShelf) {
      rules.push(
        'ytd-reel-shelf-renderer { display: none !important; }',
        'ytd-rich-shelf-renderer[is-shorts] { display: none !important; }',
      );
    }
    if (settings.hideSidebarLink) {
      rules.push(
        'ytd-guide-entry-renderer a[title="Shorts"] { display: none !important; }',
        'ytd-mini-guide-entry-renderer a[title="Shorts"] { display: none !important; }',
      );
    }
    if (settings.hideShortsInFeed) {
      rules.push(
        'ytd-video-renderer:has(a[href*="/shorts/"]) { display: none !important; }',
        'ytd-grid-video-renderer:has(a[href*="/shorts/"]) { display: none !important; }',
        'ytd-rich-item-renderer:has(a[href*="/shorts/"]) { display: none !important; }',
        'ytd-compact-video-renderer:has(a[href*="/shorts/"]) { display: none !important; }',
      );
    }

    return rules.join('\n');
  }

  function injectStyles() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }
    el.textContent = buildStylesheet();
  }

  function removeInjectedStyles() {
    const el = document.getElementById(STYLE_ID);
    if (el) el.remove();
  }

  // ── MutationObserver for SPA navigation ──────────────────────────────────

  let observer = null;

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(() => {
      hideElements();
      hideShortsChannelTab();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  // ── Navigation change detection (YouTube is a SPA) ───────────────────────

  let lastPath = location.pathname;

  function onNavigate() {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      maybeRedirect();
      hideElements();
      hideShortsChannelTab();
    }
  }

  // YouTube fires yt-navigate-finish for client-side navigation
  window.addEventListener('yt-navigate-finish', onNavigate);

  // ── Init ──────────────────────────────────────────────────────────────────

  function applyAll() {
    maybeRedirect();
    injectStyles();
    hideElements();
    hideShortsChannelTab();
    startObserver();
  }

  function init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyAll);
    } else {
      applyAll();
    }
  }
})();
