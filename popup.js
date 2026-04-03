const KEYS = ['enabled', 'redirectShorts', 'hideShortsShelf', 'hideSidebarLink', 'hideShortsInFeed'];

const DEFAULTS = {
  enabled: true,
  redirectShorts: true,
  hideShortsShelf: true,
  hideSidebarLink: true,
  hideShortsInFeed: true,
};

function setOptionsDisabled(disabled) {
  document.getElementById('options').querySelectorAll('.toggle').forEach((t) => {
    if (disabled) t.classList.add('disabled');
    else t.classList.remove('disabled');
  });
}

chrome.storage.sync.get(DEFAULTS, (settings) => {
  for (const key of KEYS) {
    const el = document.getElementById(key);
    if (el) el.checked = settings[key];
  }
  setOptionsDisabled(!settings.enabled);
});

for (const key of KEYS) {
  const el = document.getElementById(key);
  if (!el) continue;

  el.addEventListener('change', () => {
    const value = el.checked;
    chrome.storage.sync.set({ [key]: value });

    if (key === 'enabled') {
      setOptionsDisabled(!value);
    }
  });
}
