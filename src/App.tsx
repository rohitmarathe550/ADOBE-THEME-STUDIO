import React, { useEffect, useMemo, useState } from 'react';
import {
  ArchiveRestore,
  Bell,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FolderOpen,
  Heart,
  Layers,
  LayoutDashboard,
  LockOpen,
  Minus,
  Palette,
  Plug,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Square,
  Star,
  Trash2,
  Undo2,
  Upload,
  X
} from 'lucide-react';
import {
  PALETTE_FIELDS,
  type AdobeAppId,
  type AppSettings,
  type AppStatePayload,
  type DetectedApp,
  type NativeThemeMode,
  type ThemeDefinition,
  type ThemePalette
} from '../shared/types';
import { ColorInput } from './components/ColorInput';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { LivePreview } from './components/LivePreview';
import { Logo } from './components/Logo';

type NavTab =
  | 'dashboard'
  | 'studio'
  | 'library'
  | 'applications'
  | 'panels'
  | 'backups'
  | 'settings';

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: NavTab; label: string; icon: React.ReactNode; shortcut: string }>;
}> = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} />, shortcut: 'Ctrl+1' },
      { id: 'studio', label: 'Theme Studio', icon: <Palette size={17} />, shortcut: 'Ctrl+2' },
      { id: 'library', label: 'Theme Library', icon: <Star size={17} />, shortcut: 'Ctrl+3' }
    ]
  },
  {
    label: 'Adobe Apps',
    items: [
      { id: 'applications', label: 'Applications', icon: <Layers size={17} />, shortcut: 'Ctrl+4' },
      { id: 'panels', label: 'Custom Panels', icon: <Plug size={17} />, shortcut: 'Ctrl+5' }
    ]
  },
  {
    label: 'System',
    items: [
      { id: 'backups', label: 'Backups', icon: <ArchiveRestore size={17} />, shortcut: 'Ctrl+6' },
      { id: 'settings', label: 'Settings', icon: <Settings size={17} />, shortcut: 'Ctrl+7' }
    ]
  }
];

const APP_ACCENT_SWATCHES = ['#ff2442', '#00e5d1', '#8b5cf6', '#f59e0b', '#10b981', '#3b82f6', '#ec4899'];

const QUICK_BG_SWATCHES = [
  { label: 'Pure Black', hex: '#000000' },
  { label: 'Obsidian', hex: '#070709' },
  { label: 'Charcoal', hex: '#121216' },
  { label: 'Slate Grey', hex: '#202228' },
  { label: 'Midnight Navy', hex: '#09111F' },
  { label: 'Crimson Night', hex: '#14080B' },
  { label: 'Forest Dark', hex: '#07120E' },
  { label: 'Royal Plum', hex: '#120A1E' },
  { label: 'Espresso', hex: '#140E0A' },
  { label: 'Steel Blue', hex: '#101B26' }
];

const QUICK_ACCENT_SWATCHES = [
  { label: 'Pure Red', hex: '#FF2442' },
  { label: 'Cyber Cyan', hex: '#00E5D1' },
  { label: 'Mint Pulse', hex: '#6EE787' },
  { label: 'Amber Gold', hex: '#FFB020' },
  { label: 'Electric Violet', hex: '#9D4EDD' },
  { label: 'Ocean Blue', hex: '#3B82F6' },
  { label: 'Hot Pink', hex: '#EC4899' },
  { label: 'Crisp White', hex: '#FFFFFF' }
];

function applyWorkspaceAppearance(settings: AppSettings): void {
  const root = document.documentElement;
  root.style.setProperty('--ats-accent', settings.appAccent || '#ff2442');
  root.style.setProperty('--ats-glow-intensity', String(settings.glowIntensity ?? 1));
  root.dataset.cardStyle = settings.cardStyle || 'glass';
  root.dataset.density = settings.density || 'comfortable';
  root.dataset.sidebarSide = settings.sidebarSide || 'left';
  root.dataset.reduceMotion = settings.reduceMotion ? '1' : '0';
}

export default function App() {
  const api = window.adobeThemeStudio;

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [apps, setApps] = useState<DetectedApp[]>([]);
  const [uxpPath, setUxpPath] = useState('');
  const [loadingApps, setLoadingApps] = useState(false);
  const [psWritable, setPsWritable] = useState<boolean | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Theme Studio editor state
  const [selectedAppId, setSelectedAppId] = useState<AdobeAppId>('photoshop');
  const [editorTheme, setEditorTheme] = useState<ThemeDefinition | null>(null);
  const [originalTheme, setOriginalTheme] = useState<ThemeDefinition | null>(null);
  const [undoStack, setUndoStack] = useState<ThemePalette[]>([]);
  const [redoStack, setRedoStack] = useState<ThemePalette[]>([]);
  const [compareBefore, setCompareBefore] = useState(false);
  const [editorGroup, setEditorGroup] = useState<'All' | 'Surfaces' | 'Typography' | 'Accents' | 'Controls'>('All');

  // Library filters
  const [searchQuery, setSearchQuery] = useState('');
  const [appFilter, setAppFilter] = useState<'all' | AdobeAppId>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'favorites' | 'dark' | 'light' | 'vibrant' | 'minimal' | 'custom'>('all');

  // Toast + Script modal
  const [toast, setToast] = useState<string | null>(null);
  const [nativeScriptModal, setNativeScriptModal] = useState<string | null>(null);

  // Auto-updater
  const [updateInfo, setUpdateInfo] = useState<{
    currentVersion: string;
    latestVersion: string | null;
    updateAvailable: boolean;
    downloadUrl: string | null;
    assetName: string | null;
    releaseNotes: string;
    error?: string;
  } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4500);
  };

  const refreshState = async () => {
    const next = await api.getState();
    setState(next);
    applyWorkspaceAppearance(next.settings);
    if (!editorTheme && next.themes.length > 0) {
      setEditorTheme(structuredClone(next.themes[0]));
      setOriginalTheme(structuredClone(next.themes[0]));
    }
  };

  const refreshPsAccess = async () => {
    const access = await api.checkPhotoshopWriteAccess();
    setPsWritable(access.writable);
  };

  const refreshDetection = async () => {
    setLoadingApps(true);
    try {
      const detected = await api.detectApps();
      setApps(detected);
      await refreshPsAccess();
      const next = await api.getState();
      setState(next);
      applyWorkspaceAppearance(next.settings);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    const offProgress = api.onUpdateProgress((pct) => setUpdateProgress(pct));
    (async () => {
      const [s, p] = await Promise.all([api.getState(), api.getUxpPanelsPath()]);
      setState(s);
      applyWorkspaceAppearance(s.settings);
      setUxpPath(p);
      if (s.themes.length > 0) {
        setEditorTheme(structuredClone(s.themes[0]));
        setOriginalTheme(structuredClone(s.themes[0]));
      }
      await refreshDetection();
      api.checkForUpdates().then((info) => {
        if (!info.error) setUpdateInfo(info);
      }).catch(() => undefined);
    })();
    return () => offProgress();
  }, []);

  const updateSetting = async (patch: Partial<AppSettings>) => {
    const updated = await api.updateSettings(patch);
    applyWorkspaceAppearance(updated);
    setState((prev) => (prev ? { ...prev, settings: updated } : prev));
  };

  const loadThemeIntoEditor = (theme: ThemeDefinition) => {
    setEditorTheme(structuredClone(theme));
    setOriginalTheme(structuredClone(theme));
    setUndoStack([]);
    setRedoStack([]);
    setCompareBefore(false);
    if (theme.supportedApps.length === 1) {
      setSelectedAppId(theme.supportedApps[0]);
    }
    setActiveTab('studio');
  };

  const updatePaletteToken = (key: keyof ThemePalette, hex: string) => {
    if (!editorTheme) return;
    setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
    setRedoStack([]);
    setEditorTheme({ ...editorTheme, palette: { ...editorTheme.palette, [key]: hex } });
  };

  const handleUndo = () => {
    if (!editorTheme || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { ...editorTheme.palette }]);
    setUndoStack((u) => u.slice(0, -1));
    setEditorTheme({ ...editorTheme, palette: prev });
  };

  const handleRedo = () => {
    if (!editorTheme || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { ...editorTheme.palette }]);
    setRedoStack((r) => r.slice(0, -1));
    setEditorTheme({ ...editorTheme, palette: next });
  };

  const handleSaveTheme = async () => {
    if (!editorTheme) return;
    const toSave: ThemeDefinition = editorTheme.isBuiltIn
      ? {
          ...editorTheme,
          id: `${editorTheme.id}-custom-${Date.now().toString(36)}`,
          name: `${editorTheme.name} (Custom)`,
          isBuiltIn: false,
          category: 'custom'
        }
      : editorTheme;
    const saved = await api.saveTheme(toSave);
    setEditorTheme(structuredClone(saved));
    setOriginalTheme(structuredClone(saved));
    setUndoStack([]);
    setRedoStack([]);
    await refreshState();
    showToast(`Saved "${saved.name}".`);
  };

  // Global keyboard shortcuts (Stream Studio v18 style!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'k') {
          e.preventDefault();
          setCmdOpen((v) => !v);
        } else if (k === 'b' && state) {
          e.preventDefault();
          updateSetting({ sidebarCollapsed: !state.settings.sidebarCollapsed });
        } else if (k === 'z' && activeTab === 'studio') {
          e.preventDefault();
          handleUndo();
        } else if (k === 'y' && activeTab === 'studio') {
          e.preventDefault();
          handleRedo();
        } else if (k === 's' && activeTab === 'studio') {
          e.preventDefault();
          handleSaveTheme();
        } else if (['1', '2', '3', '4', '5', '6', '7'].includes(k)) {
          e.preventDefault();
          const map: NavTab[] = ['dashboard', 'studio', 'library', 'applications', 'panels', 'backups', 'settings'];
          setActiveTab(map[Number(k) - 1]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleUnlockPhotoshop = async () => {
    const res = await api.unlockPhotoshopWriteAccess();
    await refreshPsAccess();
    showToast(res.message);
  };

  const handleOneClickApply = async (appId: AdobeAppId, theme: ThemeDefinition) => {
    // Save custom edits first if modified so apply uses exact theme
    let themeToApply = theme;
    if (!theme.isBuiltIn) {
      themeToApply = await api.saveTheme(theme);
    }

    if (appId === 'photoshop') {
      const access = await api.checkPhotoshopWriteAccess();
      if (!access.writable) {
        const unlock = await api.unlockPhotoshopWriteAccess();
        await refreshPsAccess();
        if (!unlock.success) {
          showToast(unlock.message);
          return;
        }
      }
      const res = await api.applyTheme({
        appId: 'photoshop',
        themeId: themeToApply.id,
        mode: 'photoshop-uicolors',
        confirmed: true
      });
      await refreshState();
      showToast(res.message);
      return;
    }

    const mode = appId === 'premiere' ? 'premiere-prefs' : 'after-effects-prefs';
    const res = await api.applyTheme({
      appId,
      themeId: themeToApply.id,
      mode,
      confirmed: true
    });
    await refreshState();
    showToast(res.message);
  };

  const filteredThemes = useMemo(() => {
    if (!state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.themes.filter((t) => {
      if (appFilter !== 'all' && !t.supportedApps.includes(appFilter)) return false;
      if (categoryFilter === 'favorites' && !state.settings.favoriteThemeIds.includes(t.id)) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'favorites' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    });
  }, [state, searchQuery, appFilter, categoryFilter]);

  const commands = useMemo<CommandItem[]>(() => [
    { id: 'go-dash', label: 'Go to Dashboard', group: 'Navigation', hint: 'Ctrl+1', onRun: () => setActiveTab('dashboard') },
    { id: 'go-studio', label: 'Open Theme Studio', group: 'Navigation', hint: 'Ctrl+2', onRun: () => setActiveTab('studio') },
    { id: 'go-lib', label: 'Open Theme Library', group: 'Navigation', hint: 'Ctrl+3', onRun: () => setActiveTab('library') },
    { id: 'go-apps', label: 'Manage Applications', group: 'Navigation', hint: 'Ctrl+4', onRun: () => setActiveTab('applications') },
    { id: 'go-backups', label: 'Original Backups & Revert', group: 'Navigation', hint: 'Ctrl+6', onRun: () => setActiveTab('backups') },
    { id: 'go-settings', label: 'Open Settings', group: 'Navigation', hint: 'Ctrl+7', onRun: () => setActiveTab('settings') },
    { id: 'act-unlock', label: 'Unlock Photoshop (No-Admin One-Time)', group: 'Actions', onRun: handleUnlockPhotoshop },
    { id: 'act-scan', label: 'Refresh Adobe Detection', group: 'Actions', onRun: refreshDetection },
    {
      id: 'act-sidebar',
      label: 'Toggle Sidebar (Short / Long)',
      group: 'Actions',
      hint: 'Ctrl+B',
      onRun: () => state && updateSetting({ sidebarCollapsed: !state.settings.sidebarCollapsed })
    }
  ], [state]);

  if (!state) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh', color: 'var(--ats-text-muted)' }}>
        Loading Adobe Theme Studio...
      </div>
    );
  }

  const collapsed = state.settings.sidebarCollapsed;
  const installedCount = apps.filter((a) => a.installed).length;

  return (
    <div className="app-shell">
      <div className="ambient-aurora" />

      {/* Custom Frameless Titlebar — Search & Notification Bell on Top-Right */}
      <header className="titlebar">
        <div className="titlebar-brand">
          <Logo size={24} />
          <strong>ADOBE THEME STUDIO</strong>
          <span className="version-chip">v4.0.0</span>
        </div>

        <div className="row" style={{ gap: 8, marginLeft: 'auto', WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <button className="titlebar-search" style={{ width: 240 }} onClick={() => setCmdOpen(true)}>
            <Search size={13} />
            <span>Search...</span>
            <span className="titlebar-kbd">Ctrl+K</span>
          </button>

          <button
            className="win-btn"
            style={{ position: 'relative', width: 32, height: 28 }}
            title="Notifications & Updates"
            onClick={() => setNotifOpen((v) => !v)}
          >
            <Bell size={15} color={updateInfo?.updateAvailable ? '#ff3b5c' : 'currentColor'} />
            {updateInfo?.updateAvailable && (
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 5,
                  width: 7,
                  height: 7,
                  borderRadius: 999,
                  background: '#ff2442',
                  boxShadow: '0 0 8px #ff2442'
                }}
              />
            )}
          </button>

          <div className="window-controls">
            <button className="win-btn" onClick={() => api.windowMinimize()} title="Minimize"><Minus size={14} /></button>
            <button className="win-btn" onClick={() => api.windowMaximizeToggle()} title="Maximize"><Square size={12} /></button>
            <button className="win-btn close" onClick={() => api.windowClose()} title="Close"><X size={15} /></button>
          </div>
        </div>
      </header>

      {notifOpen && (
        <div
          className="card stack"
          style={{
            position: 'fixed',
            top: 50,
            right: 16,
            width: 330,
            zIndex: 130,
            boxShadow: '0 20px 50px rgba(0,0,0,0.68)'
          }}
        >
          <div className="row between">
            <strong>Notifications</strong>
            <button className="win-btn" style={{ width: 24, height: 24 }} onClick={() => setNotifOpen(false)}>
              <X size={13} />
            </button>
          </div>
          {updateInfo?.updateAvailable ? (
            <div className="stack" style={{ gap: 8 }}>
              <div className="notice">
                New update <strong>v{updateInfo.latestVersion}</strong> is ready to install! (Current: v{updateInfo.currentVersion})
              </div>
              <button
                className="btn btn-primary btn-sm"
                disabled={updateProgress !== null || !updateInfo.downloadUrl}
                onClick={async () => {
                  if (!updateInfo.downloadUrl || !updateInfo.assetName) return;
                  setNotifOpen(false);
                  setUpdateProgress(0);
                  const res = await api.downloadAndInstallUpdate(updateInfo.downloadUrl, updateInfo.assetName);
                  showToast(res.message);
                  if (!res.success) setUpdateProgress(null);
                }}
              >
                <Download size={13} />
                {updateProgress !== null ? `Downloading ${updateProgress}%` : `Auto-Update to v${updateInfo.latestVersion}`}
              </button>
            </div>
          ) : (
            <p className="card-sub">No pending updates. You&apos;re running the latest version (v4.0.0).</p>
          )}
        </div>
      )}

      <div className={`workspace ${collapsed ? 'collapsed' : ''}`}>
        {/* Collapsible Category Sidebar — NO bottom status panel, NO About section */}
        <aside className="sidebar">
          <div className="sidebar-top-row">
            {!collapsed && <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ats-text-muted)' }}>Navigation</span>}
            <button
              className="sidebar-collapse-btn"
              title="Toggle Sidebar (Ctrl+B)"
              onClick={() => updateSetting({ sidebarCollapsed: !collapsed })}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          </div>

          {NAV_GROUPS.map((group) => (
            <React.Fragment key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  title={collapsed ? `${item.label} (${item.shortcut})` : item.shortcut}
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </React.Fragment>
          ))}
        </aside>

        {/* Main View Area */}
        <main className="main-area">
          <div className="content">
            {/* 1. DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="stack" style={{ gap: 16 }}>
                <div className="page-header">
                  <div>
                    <h2>Dashboard</h2>
                    <p>Customize Photoshop, Premiere Pro &amp; After Effects in one click</p>
                  </div>
                  <div className="row">
                    {psWritable === false && (
                      <button className="btn btn-sm" onClick={handleUnlockPhotoshop}>
                        <LockOpen size={13} /> Unlock No-Admin (One-Time)
                      </button>
                    )}
                    <button className="btn btn-sm" onClick={refreshDetection} disabled={loadingApps}>
                      <RefreshCw size={13} /> {loadingApps ? 'Scanning...' : 'Refresh'}
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('studio')}>
                      <Palette size={13} /> Open Theme Studio
                    </button>
                  </div>
                </div>

                {updateInfo?.updateAvailable && (
                  <div className="notice row between wrap">
                    <span>Update available: <strong>v{updateInfo.latestVersion}</strong> — click to download, auto-close &amp; upgrade seamlessly.</span>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={updateProgress !== null || !updateInfo.downloadUrl}
                      onClick={async () => {
                        if (!updateInfo.downloadUrl || !updateInfo.assetName) return;
                        setUpdateProgress(0);
                        const res = await api.downloadAndInstallUpdate(updateInfo.downloadUrl, updateInfo.assetName);
                        showToast(res.message);
                        if (!res.success) setUpdateProgress(null);
                      }}
                    >
                      <Download size={13} /> {updateProgress !== null ? `Downloading ${updateProgress}%` : 'Update Now'}
                    </button>
                  </div>
                )}

                <div className="grid grid-4">
                  <div className="card">
                    <div className="card-sub">Detected Apps</div>
                    <div className="kpi-value">{installedCount} / 3</div>
                  </div>
                  <div className="card">
                    <div className="card-sub">Built-in Themes</div>
                    <div className="kpi-value">{state.themes.length}</div>
                  </div>
                  <div className="card">
                    <div className="card-sub">Original Backups</div>
                    <div className="kpi-value">{state.backups.length} / 3</div>
                  </div>
                  <div className="card">
                    <div className="card-sub">Photoshop Write Mode</div>
                    <div className="kpi-value" style={{ fontSize: 18, marginTop: 11 }}>
                      {psWritable ? 'No-Admin Ready' : 'Needs Unlock'}
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="row between" style={{ marginBottom: 12 }}>
                    <div>
                      <h3 className="card-title">Installed Adobe Creative Cloud Apps</h3>
                      <p className="card-sub">Click any app to jump straight into its live theme editor</p>
                    </div>
                  </div>
                  <div className="grid grid-3">
                    {apps.map((app) => (
                      <button
                        key={app.id}
                        className="card"
                        style={{ textAlign: 'left', cursor: 'pointer', background: 'rgba(10,6,8,0.6)' }}
                        onClick={() => {
                          setSelectedAppId(app.id);
                          setActiveTab('studio');
                        }}
                      >
                        <div className="row between">
                          <strong>{app.name}</strong>
                          <span className={`status-pill ${app.installed ? 'ok' : 'err'}`} style={{ fontSize: 10 }}>
                            {app.installed ? 'Ready' : 'Missing'}
                          </span>
                        </div>
                        <div className="card-sub" style={{ marginTop: 6 }}>
                          {app.installed ? `Version ${app.productVersion || app.version}` : 'Not detected'}
                        </div>
                        <div className="card-sub" style={{ marginTop: 2 }}>
                          {app.id === 'photoshop'
                            ? '95-key full UI customization'
                            : app.id === 'premiere'
                            ? 'Brightness + 16 Timeline Label Colors'
                            : 'Brightness + Tab & 16 Label Colors'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <div className="row between" style={{ marginBottom: 12 }}>
                    <div>
                      <h3 className="card-title">Popular Theme Presets</h3>
                      <p className="card-sub">Click any preset to preview &amp; apply live</p>
                    </div>
                    <button className="btn btn-sm" onClick={() => setActiveTab('library')}>
                      Browse All {state.themes.length}
                    </button>
                  </div>
                  <div className="grid grid-3">
                    {state.themes.slice(0, 6).map((t) => (
                      <button
                        key={t.id}
                        className="card"
                        style={{ textAlign: 'left', cursor: 'pointer', background: 'rgba(10,6,8,0.58)' }}
                        onClick={() => loadThemeIntoEditor(t)}
                      >
                        <div className="swatch-row" style={{ marginBottom: 8 }}>
                          <div style={{ background: t.palette.mainBackground }} />
                          <div style={{ background: t.palette.panelBackground }} />
                          <div style={{ background: t.palette.accentColor }} />
                          <div style={{ background: t.palette.selectionColor }} />
                        </div>
                        <strong style={{ fontSize: 13 }}>{t.name}</strong>
                        <div className="card-sub" style={{ marginTop: 2 }}>{t.description}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. THEME STUDIO */}
            {activeTab === 'studio' && editorTheme && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Theme Studio</h2>
                    <p>Customize colors on the left — watch the live app preview update instantly</p>
                  </div>
                  <div className="row wrap">
                    <button className="btn btn-sm" onClick={handleUndo} disabled={undoStack.length === 0} title="Ctrl+Z">
                      <Undo2 size={13} /> Undo
                    </button>
                    <button className="btn btn-sm" onClick={handleRedo} disabled={redoStack.length === 0} title="Ctrl+Y">
                      <Redo2 size={13} /> Redo
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        if (originalTheme) {
                          setEditorTheme(structuredClone(originalTheme));
                          setUndoStack([]);
                          setRedoStack([]);
                          showToast('Reset to original theme.');
                        }
                      }}
                    >
                      <RotateCcw size={13} /> Reset
                    </button>
                    <button
                      className={`btn btn-sm ${compareBefore ? 'btn-primary' : ''}`}
                      onClick={() => setCompareBefore((v) => !v)}
                    >
                      {compareBefore ? 'Before' : 'Compare'}
                    </button>
                    <button className="btn btn-sm btn-primary" onClick={handleSaveTheme} title="Ctrl+S">
                      <Save size={13} /> Save Theme
                    </button>
                  </div>
                </div>

                {/* App + Name + Base Bar */}
                <div className="card row between wrap">
                  <div className="row wrap">
                    <input
                      className="input"
                      style={{ width: 210 }}
                      value={editorTheme.name}
                      onChange={(e) => setEditorTheme({ ...editorTheme, name: e.target.value })}
                    />
                    <div className="row" style={{ gap: 4 }}>
                      {([
                        { id: 'photoshop', label: 'Photoshop' },
                        { id: 'premiere', label: 'Premiere Pro' },
                        { id: 'after-effects', label: 'After Effects' }
                      ] as const).map((tab) => (
                        <button
                          key={tab.id}
                          className={`btn btn-sm ${selectedAppId === tab.id ? 'btn-primary' : ''}`}
                          onClick={() => setSelectedAppId(tab.id)}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <select
                      className="select"
                      style={{ width: 125 }}
                      value={editorTheme.nativeBaseMode}
                      onChange={(e) => setEditorTheme({ ...editorTheme, nativeBaseMode: e.target.value as NativeThemeMode })}
                    >
                      <option value="darkest">Darkest</option>
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                      <option value="lightest">Lightest</option>
                    </select>
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={() => handleOneClickApply(selectedAppId, editorTheme)}
                  >
                    <ShieldCheck size={14} />
                    One-Click Apply to {selectedAppId === 'photoshop' ? 'Photoshop' : selectedAppId === 'premiere' ? 'Premiere' : 'After Effects'}
                  </button>
                </div>

                {selectedAppId === 'photoshop' && psWritable === false && (
                  <div className="notice row between wrap">
                    <span>Click once to unlock Photoshop&apos;s <span className="mono">UIColors.txt</span> — after that, <strong>zero Admin prompts forever!</strong></span>
                    <button className="btn btn-sm btn-primary" onClick={handleUnlockPhotoshop}>
                      <LockOpen size={13} /> Unlock No-Admin
                    </button>
                  </div>
                )}

                <div className="studio-layout">
                  {/* Left: Color Tokens */}
                  <div className="card" style={{ maxHeight: 620, overflowY: 'auto' }}>
                    <div className="row wrap" style={{ marginBottom: 10 }}>
                      {(['All', 'Surfaces', 'Typography', 'Accents', 'Controls'] as const).map((g) => (
                        <button
                          key={g}
                          className={`btn btn-sm ${editorGroup === g ? 'btn-primary' : ''}`}
                          onClick={() => setEditorGroup(g)}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    <div className="stack">
                      {PALETTE_FIELDS.filter((f) => editorGroup === 'All' || f.group === editorGroup).map((field) => (
                        <ColorInput
                          key={field.key}
                          label={field.label}
                          description={field.description}
                          value={editorTheme.palette[field.key]}
                          scope={field.scopeByApp[selectedAppId]}
                          onChange={(hex) => updatePaletteToken(field.key, hex)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Right: Quick Swatches + Live Interactive Preview */}
                  <div className="stack" style={{ gap: 14 }}>
                    <div className="card stack" style={{ gap: 10 }}>
                      <div className="row between wrap">
                        <div>
                          <strong style={{ fontSize: 12.5 }}>Quick Background Color</strong>
                          <div className="card-sub">Set surround &amp; panel base beyond default grey/black</div>
                        </div>
                        <input
                          type="color"
                          value={editorTheme.palette.mainBackground}
                          onChange={(e) => {
                            const bg = e.target.value.toUpperCase();
                            setUndoStack((p) => [...p.slice(-29), { ...editorTheme.palette }]);
                            setEditorTheme({
                              ...editorTheme,
                              palette: {
                                ...editorTheme.palette,
                                mainBackground: bg,
                                sidebarBackground: bg,
                                inputBackground: bg,
                                panelBackground: bg,
                                secondaryBackground: bg,
                                toolbarBackground: bg
                              }
                            });
                          }}
                          style={{ width: 32, height: 26, border: '1px solid var(--ats-border-strong)', borderRadius: 6, background: 'transparent', cursor: 'pointer', padding: 0 }}
                        />
                      </div>
                      <div className="row wrap" style={{ gap: 6 }}>
                        {QUICK_BG_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            className="bg-swatch-btn"
                            title={`${sw.label} (${sw.hex})`}
                            style={{
                              background: sw.hex,
                              borderColor: editorTheme.palette.mainBackground.toUpperCase() === sw.hex ? 'var(--ats-accent)' : 'var(--ats-border-strong)'
                            }}
                            onClick={() => {
                              setUndoStack((p) => [...p.slice(-29), { ...editorTheme.palette }]);
                              setEditorTheme({
                                ...editorTheme,
                                palette: {
                                  ...editorTheme.palette,
                                  mainBackground: sw.hex,
                                  sidebarBackground: sw.hex,
                                  inputBackground: sw.hex,
                                  panelBackground: sw.hex,
                                  secondaryBackground: sw.hex,
                                  toolbarBackground: sw.hex
                                }
                              });
                            }}
                          />
                        ))}
                      </div>

                      <div className="divider" style={{ margin: '2px 0' }} />

                      <div className="row between wrap">
                        <div>
                          <strong style={{ fontSize: 12.5 }}>Quick UI Accent Color</strong>
                          <div className="card-sub">Keeps layer dividers neutral &amp; clean automatically</div>
                        </div>
                        <input
                          type="color"
                          value={editorTheme.palette.accentColor}
                          onChange={(e) => {
                            const ac = e.target.value.toUpperCase();
                            setUndoStack((p) => [...p.slice(-29), { ...editorTheme.palette }]);
                            setEditorTheme({
                              ...editorTheme,
                              palette: {
                                ...editorTheme.palette,
                                accentColor: ac,
                                highlightColor: ac,
                                scrollbarColor: ac
                              }
                            });
                          }}
                          style={{ width: 32, height: 26, border: '1px solid var(--ats-border-strong)', borderRadius: 6, background: 'transparent', cursor: 'pointer', padding: 0 }}
                        />
                      </div>
                      <div className="row wrap" style={{ gap: 6 }}>
                        {QUICK_ACCENT_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            className="bg-swatch-btn"
                            title={`${sw.label} (${sw.hex})`}
                            style={{
                              background: sw.hex,
                              borderColor: editorTheme.palette.accentColor.toUpperCase() === sw.hex ? '#fff' : 'var(--ats-border-strong)'
                            }}
                            onClick={() => {
                              setUndoStack((p) => [...p.slice(-29), { ...editorTheme.palette }]);
                              setEditorTheme({
                                ...editorTheme,
                                palette: {
                                  ...editorTheme.palette,
                                  accentColor: sw.hex,
                                  highlightColor: sw.hex,
                                  scrollbarColor: sw.hex
                                }
                              });
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <LivePreview
                      appId={selectedAppId}
                      palette={compareBefore && originalTheme ? originalTheme.palette : editorTheme.palette}
                      title={compareBefore ? `${editorTheme.name} (Before)` : editorTheme.name}
                      compareLabel={compareBefore ? 'BEFORE' : 'LIVE'}
                    />

                    <div className="row wrap">
                      <button
                        className="btn btn-sm"
                        onClick={() => {
                          updateSetting({ appAccent: editorTheme.palette.accentColor });
                          showToast(`Applied ${editorTheme.palette.accentColor} accent to Theme Studio UI!`);
                        }}
                      >
                        <Palette size={13} /> Apply to App UI
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={async () => {
                          const res = await api.exportTheme(editorTheme);
                          if (res.success) showToast(`Exported to ${res.filePath}`);
                        }}
                      >
                        <Download size={13} /> Export JSON
                      </button>
                      {selectedAppId === 'photoshop' && (
                        <button
                          className="btn btn-sm"
                          onClick={async () => setNativeScriptModal(await api.getNativeScript(editorTheme.nativeBaseMode))}
                        >
                          Native .jsx Script
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. THEME LIBRARY */}
            {activeTab === 'library' && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Theme Library</h2>
                    <p>{filteredThemes.length} curated themes • Double-click any card to edit</p>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={async () => {
                      const res = await api.importTheme();
                      if (res.success && res.theme) {
                        await refreshState();
                        showToast(`Imported "${res.theme.name}".`);
                      } else if (res.error) {
                        showToast(`Import failed: ${res.error}`);
                      }
                    }}
                  >
                    <Upload size={13} /> Import Theme JSON
                  </button>
                </div>

                <div className="card row between wrap">
                  <div className="row wrap">
                    {([
                      { id: 'all', label: 'All Apps' },
                      { id: 'photoshop', label: 'Photoshop' },
                      { id: 'premiere', label: 'Premiere Pro' },
                      { id: 'after-effects', label: 'After Effects' }
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        className={`btn btn-sm ${appFilter === tab.id ? 'btn-primary' : ''}`}
                        onClick={() => setAppFilter(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="row wrap">
                    <div style={{ position: 'relative', width: 220 }}>
                      <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--ats-text-dim)' }} />
                      <input
                        className="input"
                        style={{ paddingLeft: 30 }}
                        placeholder="Search themes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <select
                      className="select"
                      style={{ width: 135 }}
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                    >
                      <option value="all">All Styles</option>
                      <option value="favorites">Favorites</option>
                      <option value="vibrant">Vibrant</option>
                      <option value="dark">Dark</option>
                      <option value="minimal">Minimal</option>
                      <option value="light">Light</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-3">
                  {filteredThemes.map((theme) => {
                    const isFav = state.settings.favoriteThemeIds.includes(theme.id);
                    return (
                      <div
                        key={theme.id}
                        className="card stack"
                        style={{ cursor: 'pointer' }}
                        onDoubleClick={() => loadThemeIntoEditor(theme)}
                      >
                        <div className="swatch-row">
                          <div style={{ background: theme.palette.mainBackground }} />
                          <div style={{ background: theme.palette.panelBackground }} />
                          <div style={{ background: theme.palette.accentColor }} />
                          <div style={{ background: theme.palette.selectionColor }} />
                          <div style={{ background: theme.palette.highlightColor }} />
                        </div>
                        <div className="row between">
                          <strong>{theme.name}</strong>
                          <button
                            className="btn btn-sm"
                            style={{ padding: 4 }}
                            onClick={async (e) => {
                              e.stopPropagation();
                              const favs = state.settings.favoriteThemeIds;
                              const next = favs.includes(theme.id) ? favs.filter((id) => id !== theme.id) : [...favs, theme.id];
                              await updateSetting({ favoriteThemeIds: next });
                            }}
                          >
                            <Heart size={13} fill={isFav ? '#ff2442' : 'none'} color={isFav ? '#ff2442' : 'currentColor'} />
                          </button>
                        </div>
                        <p className="card-sub" style={{ minHeight: 34 }}>{theme.description}</p>
                        <div className="row wrap">
                          <button className="btn btn-sm btn-primary" onClick={() => loadThemeIntoEditor(theme)}>
                            Customize
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={async () => {
                              const dup: ThemeDefinition = {
                                ...structuredClone(theme),
                                id: `${theme.id}-copy-${Date.now().toString(36)}`,
                                name: `${theme.name} Copy`,
                                isBuiltIn: false,
                                category: 'custom'
                              };
                              await api.saveTheme(dup);
                              await refreshState();
                              showToast(`Duplicated "${theme.name}".`);
                            }}
                          >
                            <Copy size={12} /> Copy
                          </button>
                          {!theme.isBuiltIn && (
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={async () => {
                                await api.deleteTheme(theme.id);
                                await refreshState();
                                showToast(`Deleted "${theme.name}".`);
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. APPLICATIONS (Simplified & User-Friendly!) */}
            {activeTab === 'applications' && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Applications</h2>
                    <p>Simple overview of your installed Adobe apps and what can be customized</p>
                  </div>
                  <button className="btn btn-sm" onClick={refreshDetection} disabled={loadingApps}>
                    <RefreshCw size={13} /> Rescan Apps
                  </button>
                </div>

                <div className="grid grid-3">
                  {apps.map((app) => (
                    <div key={app.id} className="card stack">
                      <div className="row between">
                        <strong style={{ fontSize: 15 }}>{app.name}</strong>
                        <span className={`status-pill ${app.installed ? 'ok' : 'err'}`}>
                          <span className="dot" /> {app.installed ? (app.isRunning ? 'Open' : 'Installed') : 'Missing'}
                        </span>
                      </div>
                      <div className="card-sub">Version: <strong>{app.productVersion || app.version || '—'}</strong></div>
                      <div className="card-sub">
                        {app.id === 'photoshop'
                          ? 'Full 95-key UI theme colors, panels, buttons, inputs & scrollbars.'
                          : app.id === 'premiere'
                          ? 'UI brightness, contrast mode & 16 timeline clip label colors.'
                          : 'UI brightness, tab colorization & 16 label colors.'}
                      </div>
                      <div className="row wrap" style={{ marginTop: 4 }}>
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={!app.installed}
                          onClick={() => {
                            setSelectedAppId(app.id);
                            setActiveTab('studio');
                          }}
                        >
                          <Palette size={13} /> Customize Theme
                        </button>
                        {app.id === 'photoshop' && app.installed && !psWritable && (
                          <button className="btn btn-sm" onClick={handleUnlockPhotoshop}>
                            <LockOpen size={13} /> Unlock No-Admin
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. CUSTOM PANELS (Clean, NO bottom offline bar!) */}
            {activeTab === 'panels' && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Custom Panels</h2>
                    <p>Companion UXP panels you can load inside Adobe apps</p>
                  </div>
                </div>
                <div className="grid grid-3">
                  {[
                    { id: 'photoshop', name: 'Photoshop Panel', folder: 'photoshop', note: 'Load via Adobe UXP Developer Tool (Manifest v5).' },
                    { id: 'premiere', name: 'Premiere Pro Panel', folder: 'premiere-pro', note: 'Full colored companion panel inside Premiere Pro.' },
                    { id: 'after-effects', name: 'After Effects Panel', folder: 'after-effects', note: 'Ready for After Effects Beta 27.1+ (UXP 9.4).' }
                  ].map((panel) => {
                    const fullPath = uxpPath ? `${uxpPath}\\${panel.folder}` : `uxp-panels\\${panel.folder}`;
                    return (
                      <div key={panel.id} className="card stack">
                        <strong>{panel.name}</strong>
                        <p className="card-sub">{panel.note}</p>
                        <div className="code-block">{fullPath}</div>
                        <button className="btn btn-sm" onClick={() => api.openPath(fullPath)}>
                          <FolderOpen size={13} /> Open Folder
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. BACKUPS (EXACTLY ONE ORIGINAL BACKUP PER APP!) */}
            {activeTab === 'backups' && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Original Backups</h2>
                    <p>One clean untouched original backup per app — revert to Adobe defaults anytime</p>
                  </div>
                  <button
                    className="btn btn-sm"
                    disabled={state.backups.length === 0}
                    onClick={async () => {
                      const res = await api.restoreAllBackups();
                      await refreshState();
                      showToast(`Reverted ${res.restored} app(s) to original defaults.`);
                    }}
                  >
                    <ArchiveRestore size={13} /> Revert All to Default
                  </button>
                </div>

                <div className="grid grid-3">
                  {(['photoshop', 'premiere', 'after-effects'] as AdobeAppId[]).map((appId) => {
                    const backup = state.backups.find((b) => b.appId === appId);
                    const name =
                      appId === 'photoshop'
                        ? 'Adobe Photoshop'
                        : appId === 'premiere'
                        ? 'Adobe Premiere Pro'
                        : 'Adobe After Effects';
                    return (
                      <div key={appId} className="card stack">
                        <div className="row between">
                          <strong>{name}</strong>
                          <span className={`status-pill ${backup ? 'ok' : ''}`}>
                            {backup ? 'Original Saved' : 'Untouched'}
                          </span>
                        </div>
                        {backup ? (
                          <>
                            <div className="card-sub">
                              SHA-256: <span className="mono">{backup.originalChecksum.slice(0, 14)}…</span>
                            </div>
                            <div className="card-sub">
                              Status: <strong>{backup.status === 'restored' ? 'Reverted' : 'Ready to Revert'}</strong>
                            </div>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={async () => {
                                const res = await api.restoreBackup(backup.id);
                                await refreshState();
                                showToast(res.message);
                              }}
                            >
                              <RotateCcw size={13} /> Revert to Original Default
                            </button>
                          </>
                        ) : (
                          <p className="card-sub">
                            No changes applied yet. The original backup is saved automatically on your first theme apply.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. SETTINGS (Rich Stream-Studio-v18 Customization + Shortcuts + Updater!) */}
            {activeTab === 'settings' && (
              <div className="stack" style={{ gap: 14 }}>
                <div className="page-header" style={{ marginBottom: 4 }}>
                  <div>
                    <h2>Settings</h2>
                    <p>Customize the studio look, one-time permissions, shortcuts, and updates</p>
                  </div>
                </div>

                {/* App Look & Feel (Stream Studio v18 controls) */}
                <div className="card stack">
                  <h3 className="card-title">Studio Appearance</h3>
                  <div className="row between wrap">
                    <span>Accent Color</span>
                    <div className="row">
                      {APP_ACCENT_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          className={`accent-swatch-round ${state.settings.appAccent === hex ? 'active' : ''}`}
                          style={{ background: hex }}
                          onClick={() => updateSetting({ appAccent: hex })}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="row between wrap">
                    <span>Card Style</span>
                    <div className="row">
                      {(['glass', 'solid', 'outlined', 'elevated'] as const).map((cs) => (
                        <button
                          key={cs}
                          className={`btn btn-sm ${state.settings.cardStyle === cs ? 'btn-primary' : ''}`}
                          onClick={() => updateSetting({ cardStyle: cs })}
                        >
                          {cs}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="row between wrap">
                    <span>Density</span>
                    <div className="row">
                      {(['compact', 'comfortable', 'spacious'] as const).map((d) => (
                        <button
                          key={d}
                          className={`btn btn-sm ${state.settings.density === d ? 'btn-primary' : ''}`}
                          onClick={() => updateSetting({ density: d })}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="row between wrap">
                    <span>Sidebar Position</span>
                    <div className="row">
                      {(['left', 'right'] as const).map((side) => (
                        <button
                          key={side}
                          className={`btn btn-sm ${state.settings.sidebarSide === side ? 'btn-primary' : ''}`}
                          onClick={() => updateSetting({ sidebarSide: side })}
                        >
                          {side}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="row between wrap">
                    <span>Aurora Glow Intensity</span>
                    <input
                      type="range"
                      min={0}
                      max={2}
                      step={0.1}
                      value={state.settings.glowIntensity}
                      onChange={(e) => updateSetting({ glowIntensity: Number(e.target.value) })}
                      style={{ width: 180 }}
                    />
                  </div>
                  <label className="row between">
                    <span>Reduce Motion</span>
                    <input
                      type="checkbox"
                      checked={state.settings.reduceMotion}
                      onChange={(e) => updateSetting({ reduceMotion: e.target.checked })}
                    />
                  </label>
                </div>

                {/* No-Admin Unlock */}
                <div className="card row between wrap">
                  <div>
                    <h3 className="card-title">Photoshop One-Time Unlock (No Admin Needed)</h3>
                    <p className="card-sub">
                      {psWritable
                        ? 'Unlocked — every Photoshop theme applies instantly without UAC prompts.'
                        : 'Grant one-time write permission to Photoshop UIColors.txt so you never need Run as Admin again.'}
                    </p>
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={handleUnlockPhotoshop}>
                    <LockOpen size={13} /> {psWritable ? 'Already Unlocked' : 'Unlock Now'}
                  </button>
                </div>

                {/* Auto-Updater */}
                <div className="card stack">
                  <div className="row between wrap">
                    <div>
                      <h3 className="card-title">App Updates</h3>
                      <p className="card-sub">
                        Installed: <span className="mono">v{updateInfo?.currentVersion || '4.0.0'}</span>
                        {updateInfo?.latestVersion ? ` • Latest: v${updateInfo.latestVersion}` : ''}
                      </p>
                    </div>
                    <div className="row">
                      <button
                        className="btn btn-sm"
                        disabled={checkingUpdate || updateProgress !== null}
                        onClick={async () => {
                          setCheckingUpdate(true);
                          try {
                            const info = await api.checkForUpdates();
                            setUpdateInfo(info);
                            showToast(info.updateAvailable ? `New version v${info.latestVersion} available!` : `Up to date (v${info.currentVersion}).`);
                          } finally {
                            setCheckingUpdate(false);
                          }
                        }}
                      >
                        <RefreshCw size={13} /> {checkingUpdate ? 'Checking...' : 'Check for Updates'}
                      </button>
                      {updateInfo?.updateAvailable && updateInfo.downloadUrl && updateInfo.assetName && (
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={updateProgress !== null}
                          onClick={async () => {
                            setUpdateProgress(0);
                            const res = await api.downloadAndInstallUpdate(updateInfo.downloadUrl!, updateInfo.assetName!);
                            showToast(res.message);
                            if (!res.success) setUpdateProgress(null);
                          }}
                        >
                          <Download size={13} /> {updateProgress !== null ? `Downloading ${updateProgress}%` : `Install v${updateInfo.latestVersion}`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Keyboard & Mouse Shortcuts */}
                <div className="card stack">
                  <h3 className="card-title">Keyboard &amp; Mouse Shortcuts</h3>
                  <div className="grid grid-2" style={{ fontSize: 12 }}>
                    {[
                      ['Ctrl + K', 'Open Search / Command Palette'],
                      ['Ctrl + B', 'Collapse / Expand Sidebar'],
                      ['Ctrl + 1 .. 7', 'Switch Navigation Pages'],
                      ['Ctrl + Z / Y', 'Undo / Redo Color Changes'],
                      ['Ctrl + S', 'Save Active Theme'],
                      ['Double-Click Card', 'Open Theme in Live Studio']
                    ].map(([k, desc]) => (
                      <div key={k} className="row between" style={{ padding: '4px 0', borderBottom: '1px solid var(--ats-border)' }}>
                        <span style={{ color: 'var(--ats-text-muted)' }}>{desc}</span>
                        <span className="kbd-chip">{k}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Custom Adobe Install Paths */}
                <div className="card stack">
                  <h3 className="card-title">Custom Adobe Install Locations</h3>
                  {(['photoshop', 'premiere', 'after-effects'] as AdobeAppId[]).map((id) => (
                    <div key={id} className="row">
                      <span style={{ width: 120, textTransform: 'capitalize' }}>{id.replace('-', ' ')}</span>
                      <input
                        className="input mono"
                        value={state.settings.customInstallPaths[id] || ''}
                        placeholder="Auto-detected"
                        readOnly
                      />
                      <button
                        className="btn btn-sm"
                        onClick={async () => {
                          const folder = await api.selectFolder();
                          if (folder) {
                            await updateSetting({ customInstallPaths: { ...state.settings.customInstallPaths, [id]: folder } });
                            await refreshDetection();
                          }
                        }}
                      >
                        Browse
                      </button>
                    </div>
                  ))}
                </div>

                {/* Logs */}
                <div className="card stack">
                  <div className="row between">
                    <h3 className="card-title">Activity Logs</h3>
                    <button className="btn btn-sm" onClick={async () => { await api.clearLogs(); await refreshState(); }}>Clear</button>
                  </div>
                  <div className="code-block" style={{ maxHeight: 200, overflowY: 'auto' }}>
                    {state.logs.slice(0, 50).map((l) => `[${l.timestamp.slice(11, 19)}] [${l.level.toUpperCase()}] ${l.message}`).join('\n') || 'No logs yet.'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        themes={state.themes}
        commands={commands}
        onPickTheme={loadThemeIntoEditor}
      />

      {nativeScriptModal && (
        <div className="modal-backdrop">
          <div className="modal stack">
            <h3 style={{ margin: 0 }}>Official Photoshop Native Theme Script (.jsx)</h3>
            <pre className="code-block" style={{ maxHeight: 260, overflowY: 'auto' }}>{nativeScriptModal}</pre>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => { navigator.clipboard.writeText(nativeScriptModal); showToast('Copied script.'); }}>
                <Copy size={13} /> Copy
              </button>
              <button className="btn btn-primary" onClick={() => setNativeScriptModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
