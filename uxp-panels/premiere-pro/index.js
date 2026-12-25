(function () {
  const SYNC_BASE = 'http://127.0.0.1:47291';
  const appId = document.body.dataset.app || 'photoshop';

  const followHostEl = document.getElementById('followHost');
  const autoSyncEl = document.getElementById('autoSync');
  const activeThemeNameEl = document.getElementById('activeThemeName');
  const presetSelectEl = document.getElementById('presetSelect');
  const syncBtn = document.getElementById('syncBtn');
  const applyCustomBtn = document.getElementById('applyCustomBtn');
  const syncDot = document.getElementById('syncDot');
  const statusMsg = document.getElementById('statusMsg');

  const bgColorEl = document.getElementById('bgColor');
  const textColorEl = document.getElementById('textColor');
  const accentColorEl = document.getElementById('accentColor');
  const buttonColorEl = document.getElementById('buttonColor');

  let cachedThemes = [];
  let syncTimer = null;

  function setStatus(text, state) {
    statusMsg.textContent = text;
    if (state === 'online') {
      syncDot.className = 'dot online';
    } else if (state === 'offline') {
      syncDot.className = 'dot offline';
    }
  }

  function applyHostMode() {
    const root = document.documentElement.style;
    root.removeProperty('--ats-bg');
    root.removeProperty('--ats-surface');
    root.removeProperty('--ats-text');
    root.removeProperty('--ats-border');
    root.removeProperty('--ats-accent');
    root.removeProperty('--ats-btn-bg');
    root.removeProperty('--ats-btn-text');
    root.removeProperty('--ats-input-bg');
    activeThemeNameEl.textContent = 'Host Default';
  }

  function applyPalette(palette, label) {
    const root = document.documentElement.style;
    root.setProperty('--ats-bg', palette.mainBackground);
    root.setProperty('--ats-surface', palette.panelBackground);
    root.setProperty('--ats-text', palette.textColor);
    root.setProperty('--ats-muted', palette.secondaryTextColor || '#9ca3af');
    root.setProperty('--ats-border', palette.borderColor);
    root.setProperty('--ats-accent', palette.accentColor);
    root.setProperty('--ats-btn-bg', palette.buttonBackground);
    root.setProperty('--ats-btn-text', palette.buttonText || '#f8fafc');
    root.setProperty('--ats-input-bg', palette.inputBackground || palette.secondaryBackground);

    bgColorEl.value = palette.panelBackground;
    textColorEl.value = palette.textColor;
    accentColorEl.value = palette.accentColor;
    buttonColorEl.value = palette.buttonBackground;
    activeThemeNameEl.textContent = label || 'Custom';
  }

  async function loadPresets() {
    try {
      const res = await fetch(`${SYNC_BASE}/themes?client=uxp-${appId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      cachedThemes = data.themes || [];
      presetSelectEl.innerHTML = '';
      cachedThemes.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        presetSelectEl.appendChild(opt);
      });
    } catch {
      // Offline mode keeps existing UI intact
    }
  }

  async function syncActiveTheme() {
    if (followHostEl.checked) {
      applyHostMode();
      setStatus('Following native Adobe host theme.', 'online');
      return;
    }

    try {
      const res = await fetch(`${SYNC_BASE}/active-theme?app=${appId}&client=uxp-${appId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.theme && data.theme.palette) {
        applyPalette(data.theme.palette, data.theme.name);
        if (presetSelectEl.value !== data.theme.id) {
          presetSelectEl.value = data.theme.id;
        }
        setStatus(`Synced "${data.theme.name}" at ${new Date().toLocaleTimeString()}.`, 'online');
      }
    } catch {
      setStatus('Desktop app sync server unreachable (127.0.0.1:47291).', 'offline');
    }
  }

  function startAutoSync() {
    stopAutoSync();
    if (autoSyncEl.checked) {
      syncTimer = setInterval(syncActiveTheme, 5000);
    }
  }

  function stopAutoSync() {
    if (syncTimer) {
      clearInterval(syncTimer);
      syncTimer = null;
    }
  }

  followHostEl.addEventListener('change', () => {
    if (followHostEl.checked) {
      applyHostMode();
      setStatus('Switched to native host theme.', 'online');
    } else {
      syncActiveTheme();
    }
  });

  autoSyncEl.addEventListener('change', startAutoSync);
  syncBtn.addEventListener('click', async () => {
    await loadPresets();
    await syncActiveTheme();
  });

  presetSelectEl.addEventListener('change', () => {
    const picked = cachedThemes.find((t) => t.id === presetSelectEl.value);
    if (picked) {
      followHostEl.checked = false;
      applyPalette(picked.palette, picked.name);
      setStatus(`Applied local preset "${picked.name}".`);
    }
  });

  applyCustomBtn.addEventListener('click', () => {
    followHostEl.checked = false;
    autoSyncEl.checked = false;
    stopAutoSync();
    applyPalette(
      {
        mainBackground: bgColorEl.value,
        secondaryBackground: bgColorEl.value,
        panelBackground: bgColorEl.value,
        textColor: textColorEl.value,
        secondaryTextColor: '#9ca3af',
        borderColor: '#3f3f46',
        accentColor: accentColorEl.value,
        buttonBackground: buttonColorEl.value,
        buttonText: textColorEl.value,
        inputBackground: '#141418'
      },
      'Independent Custom'
    );
    setStatus('Applied independent panel overrides.');
  });

  loadPresets().then(syncActiveTheme);
  startAutoSync();
})();
