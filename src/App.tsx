import React, { useEffect, useMemo, useState } from 'react';
import {
  ArchiveRestore,
  CheckCircle2,
  Copy,
  Download,
  FolderOpen,
  Heart,
  Info,
  Layers,
  LayoutDashboard,
  Palette,
  Plug,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Undo2,
  Upload,
  AlertTriangle
} from 'lucide-react';
import { evaluateThemeCompatibility } from '../shared/compatibility';
import {
  PALETTE_FIELDS,
  type AdobeAppId,
  type AppStatePayload,
  type CompatibilityStatus,
  type DetectedApp,
  type NativeThemeMode,
  type ThemeDefinition,
  type ThemePalette
} from '../shared/types';
import { ColorInput } from './components/ColorInput';
import { LivePreview } from './components/LivePreview';
import { Logo } from './components/Logo';

type NavTab =
  | 'dashboard'
  | 'applications'
  | 'studio'
  | 'library'
  | 'panels'
  | 'compatibility'
  | 'backups'
  | 'settings'
  | 'about';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
  { id: 'applications', label: 'Applications', icon: <Layers size={16} /> },
  { id: 'studio', label: 'Theme Studio', icon: <Palette size={16} /> },
  { id: 'library', label: 'Theme Library', icon: <Star size={16} /> },
  { id: 'panels', label: 'Custom Panels', icon: <Plug size={16} /> },
  { id: 'compatibility', label: 'Compatibility', icon: <ShieldCheck size={16} /> },
  { id: 'backups', label: 'Backups', icon: <ArchiveRestore size={16} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  { id: 'about', label: 'About', icon: <Info size={16} /> }
];

function compatBadge(status: CompatibilityStatus): { label: string; cls: string } {
  switch (status) {
    case 'compatible':
      return { label: 'Compatible', cls: 'status-pill ok' };
    case 'partially_compatible':
      return { label: 'Partially Compatible', cls: 'status-pill warn' };
    case 'not_tested':
      return { label: 'Not Tested', cls: 'status-pill purple' };
    default:
      return { label: 'Unsupported', cls: 'status-pill err' };
  }
}

export default function App() {
  const api = window.adobeThemeStudio;

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [apps, setApps] = useState<DetectedApp[]>([]);
  const [uxpPath, setUxpPath] = useState<string>('');
  const [loadingApps, setLoadingApps] = useState(false);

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

  // Modals / Toast
  const [toast, setToast] = useState<string | null>(null);
  const [confirmExperimental, setConfirmExperimental] = useState(false);
  const [nativeScriptModal, setNativeScriptModal] = useState<string | null>(null);

  // Auto-updater state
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
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const refreshState = async () => {
    const next = await api.getState();
    setState(next);
    if (!editorTheme && next.themes.length > 0) {
      const initial = next.themes[0];
      setEditorTheme(structuredClone(initial));
      setOriginalTheme(structuredClone(initial));
    }
  };

  const refreshDetection = async () => {
    setLoadingApps(true);
    try {
      const detected = await api.detectApps();
      setApps(detected);
      const next = await api.getState();
      setState(next);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    const offProgress = api.onUpdateProgress((pct) => setUpdateProgress(pct));
    (async () => {
      const [s, p] = await Promise.all([api.getState(), api.getUxpPanelsPath()]);
      setState(s);
      setUxpPath(p);
      if (s.themes.length > 0) {
        setEditorTheme(structuredClone(s.themes[0]));
        setOriginalTheme(structuredClone(s.themes[0]));
      }
      await refreshDetection();
      // Silent background update check (never shows error if offline)
      api.checkForUpdates().then((info) => {
        if (!info.error) setUpdateInfo(info);
      }).catch(() => undefined);
    })();
    return () => offProgress();
  }, []);

  const loadThemeIntoEditor = (theme: ThemeDefinition) => {
    setEditorTheme(structuredClone(theme));
    setOriginalTheme(structuredClone(theme));
    setUndoStack([]);
    setRedoStack([]);
    setCompareBefore(false);
    setActiveTab('studio');
  };

  const updatePaletteToken = (key: keyof ThemePalette, hex: string) => {
    if (!editorTheme) return;
    setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
    setRedoStack([]);
    setEditorTheme({
      ...editorTheme,
      palette: {
        ...editorTheme.palette,
        [key]: hex
      }
    });
  };

  const handleUndo = () => {
    if (!editorTheme || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { ...editorTheme.palette }]);
    setUndoStack((u) => u.slice(0, -1));
    setEditorTheme({ ...editorTheme, palette: previous });
  };

  const handleRedo = () => {
    if (!editorTheme || redoStack.length === 0) return;
    const nextPalette = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { ...editorTheme.palette }]);
    setRedoStack((r) => r.slice(0, -1));
    setEditorTheme({ ...editorTheme, palette: nextPalette });
  };

  const handleResetEditor = () => {
    if (!editorTheme || !originalTheme) return;
    setUndoStack((u) => [...u, { ...editorTheme.palette }]);
    setRedoStack([]);
    setEditorTheme(structuredClone(originalTheme));
    showToast('Reset editor changes to original theme values.');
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

    try {
      const saved = await api.saveTheme(toSave);
      setEditorTheme(structuredClone(saved));
      setOriginalTheme(structuredClone(saved));
      setUndoStack([]);
      setRedoStack([]);
      await refreshState();
      showToast(`Saved theme "${saved.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save theme.');
    }
  };

  const handleDuplicateTheme = async (theme: ThemeDefinition) => {
    const dup: ThemeDefinition = {
      ...structuredClone(theme),
      id: `${theme.id}-copy-${Date.now().toString(36)}`,
      name: `${theme.name} Copy`,
      isBuiltIn: false,
      category: 'custom',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const saved = await api.saveTheme(dup);
    await refreshState();
    showToast(`Duplicated "${theme.name}".`);
    loadThemeIntoEditor(saved);
  };

  const handleDeleteTheme = async (theme: ThemeDefinition) => {
    if (theme.isBuiltIn) return;
    const ok = await api.deleteTheme(theme.id);
    if (ok) {
      await refreshState();
      showToast(`Deleted custom theme "${theme.name}".`);
    }
  };

  const handleToggleFavorite = async (themeId: string) => {
    if (!state) return;
    const favs = state.settings.favoriteThemeIds;
    const next = favs.includes(themeId) ? favs.filter((id) => id !== themeId) : [...favs, themeId];
    await api.updateSettings({ favoriteThemeIds: next });
    await refreshState();
  };

  const handleApplyUxpSync = async () => {
    if (!editorTheme) return;
    const res = await api.applyTheme({
      appId: selectedAppId,
      themeId: editorTheme.id,
      mode: 'uxp-sync',
      confirmed: true
    });
    await refreshState();
    showToast(res.message);
  };

  const handleApplyExperimentalPhotoshop = async () => {
    if (!editorTheme) return;
    setConfirmExperimental(false);
    const res = await api.applyTheme({
      appId: 'photoshop',
      themeId: editorTheme.id,
      mode: 'photoshop-uicolors',
      confirmed: true
    });
    await refreshState();
    showToast(res.message);
  };

  const filteredThemes = useMemo(() => {
    if (!state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.themes.filter((t) => {
      if (appFilter !== 'all' && !t.supportedApps.includes(appFilter)) {
        return false;
      }
      if (categoryFilter === 'favorites' && !state.settings.favoriteThemeIds.includes(t.id)) {
        return false;
      }
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'favorites' &&
        t.category !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [state, searchQuery, appFilter, categoryFilter]);

  const installedAppsCount = apps.filter((a) => a.installed).length;
  const activeBackupsCount = state?.backups.filter((b) => b.status === 'active').length ?? 0;

  if (!state) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh', color: 'var(--text-muted)' }}>
        Loading Adobe Theme Studio...
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <Logo size={34} />
          <div className="brand-text">
            <h1>Adobe Theme Studio</h1>
            <span>v2.4.0 • Local Offline</span>
          </div>
        </div>

        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}

        <div className="sidebar-footer">
          <div className="row between">
            <span>Local Mode</span>
            <span className="status-pill ok" style={{ padding: '1px 6px', fontSize: 10 }}>
              <span className="dot" />
              24×7 Offline
            </span>
          </div>
          <div className="row between" style={{ marginTop: 2 }}>
            <span>UXP Sync</span>
            <span className={`status-pill ${state.syncServerRunning ? 'ok' : 'err'}`} style={{ padding: '1px 6px', fontSize: 10 }}>
              <span className="dot" />
              {state.syncServerRunning ? 'Online' : 'Off'}
            </span>
          </div>
          <div className="mono" style={{ color: 'var(--text-dim)', fontSize: 10 }}>
            {state.syncServerUrl}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div>
            <h2>{NAV_ITEMS.find((n) => n.id === activeTab)?.label}</h2>
            <p className="topbar-sub">
              Community theme manager & UXP companion toolkit for Creative Cloud
            </p>
          </div>
          <div className="topbar-actions">
            {updateInfo?.updateAvailable && (
              <button
                className="btn btn-sm btn-primary"
                onClick={() => setActiveTab('settings')}
              >
                <Download size={13} />
                Update v{updateInfo.latestVersion}
              </button>
            )}
            <button className="btn btn-sm" onClick={refreshDetection} disabled={loadingApps}>
              <RefreshCw size={13} />
              {loadingApps ? 'Scanning...' : 'Refresh Detection'}
            </button>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                if (editorTheme) setActiveTab('studio');
              }}
            >
              <Palette size={13} />
              Open Studio
            </button>
          </div>
        </header>

        <main className="content">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="stack" style={{ gap: 16 }}>
              <div className="grid grid-4">
                <div className="card">
                  <div className="card-sub">Detected Adobe Apps</div>
                  <div className="kpi-value">{installedAppsCount} / 3</div>
                </div>
                <div className="card">
                  <div className="card-sub">Available Themes</div>
                  <div className="kpi-value">{state.themes.length}</div>
                </div>
                <div className="card">
                  <div className="card-sub">Active Backups</div>
                  <div className="kpi-value">{activeBackupsCount}</div>
                </div>
                <div className="card">
                  <div className="card-sub">Connected UXP Panels</div>
                  <div className="kpi-value">{state.syncClientsCount}</div>
                </div>
              </div>

              <div className="card">
                <div className="row between" style={{ marginBottom: 12 }}>
                  <div>
                    <h3 className="card-title">Installed Creative Cloud Applications</h3>
                    <p className="card-sub">Real local detection with exact capability classification</p>
                  </div>
                  <button className="btn btn-sm" onClick={() => setActiveTab('applications')}>
                    View Details
                  </button>
                </div>
                <div className="grid grid-3">
                  {apps.map((app) => {
                    const b = compatBadge(app.compatibilityStatus);
                    return (
                      <div key={app.id} className="card" style={{ background: 'var(--bg-input)' }}>
                        <div className="row between">
                          <strong>{app.name}</strong>
                          <span className={b.cls} style={{ fontSize: 10 }}>{b.label}</span>
                        </div>
                        <div className="card-sub" style={{ marginTop: 6 }}>
                          {app.installed ? `Version ${app.productVersion || app.version}` : 'Not installed'}
                        </div>
                        <div className="card-sub" style={{ marginTop: 2 }}>
                          UXP: {app.uxpStatus}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card">
                <h3 className="card-title">Recent Themes</h3>
                <p className="card-sub" style={{ marginBottom: 12 }}>Click any theme to open it in Theme Studio</p>
                <div className="grid grid-3">
                  {state.themes.slice(0, 6).map((theme) => (
                    <button
                      key={theme.id}
                      className="card"
                      style={{ textAlign: 'left', cursor: 'pointer', background: 'var(--bg-input)' }}
                      onClick={() => loadThemeIntoEditor(theme)}
                    >
                      <div className="swatch-row" style={{ marginBottom: 8 }}>
                        <div style={{ background: theme.palette.mainBackground }} />
                        <div style={{ background: theme.palette.panelBackground }} />
                        <div style={{ background: theme.palette.accentColor }} />
                        <div style={{ background: theme.palette.selectionColor }} />
                        <div style={{ background: theme.palette.textColor }} />
                      </div>
                      <strong style={{ fontSize: 12.5 }}>{theme.name}</strong>
                      <div className="card-sub" style={{ marginTop: 2 }}>{theme.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. APPLICATIONS */}
          {activeTab === 'applications' && (
            <div className="stack" style={{ gap: 14 }}>
              {apps.map((app) => {
                const badge = compatBadge(app.compatibilityStatus);
                return (
                  <div key={app.id} className="card">
                    <div className="row between" style={{ marginBottom: 10 }}>
                      <div>
                        <h3 className="card-title" style={{ fontSize: 15 }}>{app.name}</h3>
                        <p className="card-sub">
                          {app.installed
                            ? `Version ${app.productVersion || app.version} • ${app.isRunning ? 'Currently Running' : 'Not Running'}`
                            : 'Not detected on this machine'}
                        </p>
                      </div>
                      <span className={badge.cls}>
                        <span className="dot" />
                        {badge.label}
                      </span>
                    </div>

                    {app.installed ? (
                      <>
                        <div className="grid grid-2" style={{ fontSize: 11.5, marginBottom: 12 }}>
                          <div>
                            <div className="card-sub">Install Path</div>
                            <div className="mono">{app.installPath}</div>
                          </div>
                          <div>
                            <div className="card-sub">UXP Availability</div>
                            <div>{app.uxpStatus}</div>
                          </div>
                          <div>
                            <div className="card-sub">Supported Native Theme Modes</div>
                            <div>{app.nativeThemeModes.join(', ')}</div>
                          </div>
                          <div>
                            <div className="card-sub">Detected Appearance</div>
                            <div>{app.detectedAppearance || 'Not readable directly from preferences'}</div>
                          </div>
                        </div>

                        {app.experimentalAdapterAvailable && (
                          <div className="notice" style={{ marginBottom: 10 }}>
                            <strong>{app.experimentalAdapterName}</strong> detected at{' '}
                            <span className="mono">{app.experimentalAdapterPath}</span>
                          </div>
                        )}

                        <div className="grid grid-2" style={{ fontSize: 11.5 }}>
                          <div>
                            <strong style={{ color: '#34d399' }}>Available Features</strong>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, color: 'var(--text-muted)' }}>
                              {app.availableFeatures.map((f) => <li key={f}>{f}</li>)}
                            </ul>
                          </div>
                          <div>
                            <strong style={{ color: '#f87171' }}>Unsupported / Limited</strong>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, color: 'var(--text-muted)' }}>
                              {app.unsupportedFeatures.map((f) => <li key={f}>{f}</li>)}
                            </ul>
                          </div>
                        </div>

                        {app.id === 'photoshop' && (
                          <div className="row" style={{ marginTop: 12 }}>
                            <button
                              className="btn btn-sm"
                              onClick={async () => {
                                const mode: NativeThemeMode = editorTheme?.nativeBaseMode || 'darkest';
                                const script = await api.getNativeScript(mode);
                                setNativeScriptModal(script);
                              }}
                            >
                              View Official Native Theme Script (.jsx)
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="card-sub">
                        Configure a custom install location in Settings if this app is installed on another drive.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. THEME STUDIO */}
          {activeTab === 'studio' && editorTheme && (
            <div className="stack" style={{ gap: 14 }}>
              <div className="card">
                <div className="row between wrap">
                  <div className="row wrap">
                    <input
                      className="input"
                      style={{ width: 220 }}
                      value={editorTheme.name}
                      onChange={(e) => setEditorTheme({ ...editorTheme, name: e.target.value })}
                      aria-label="Theme Name"
                    />
                    <select
                      className="select"
                      style={{ width: 170 }}
                      value={selectedAppId}
                      onChange={(e) => setSelectedAppId(e.target.value as AdobeAppId)}
                    >
                      <option value="photoshop">Photoshop</option>
                      <option value="premiere">Premiere Pro</option>
                      <option value="after-effects">After Effects</option>
                    </select>
                    <select
                      className="select"
                      style={{ width: 130 }}
                      value={editorTheme.nativeBaseMode}
                      onChange={(e) =>
                        setEditorTheme({
                          ...editorTheme,
                          nativeBaseMode: e.target.value as NativeThemeMode
                        })
                      }
                    >
                      <option value="darkest">Base: Darkest</option>
                      <option value="dark">Base: Dark</option>
                      <option value="light">Base: Light</option>
                      <option value="lightest">Base: Lightest</option>
                    </select>
                  </div>

                  <div className="row wrap">
                    <button className="btn btn-sm" onClick={handleUndo} disabled={undoStack.length === 0}>
                      <Undo2 size={13} /> Undo
                    </button>
                    <button className="btn btn-sm" onClick={handleRedo} disabled={redoStack.length === 0}>
                      <Redo2 size={13} /> Redo
                    </button>
                    <button className="btn btn-sm" onClick={handleResetEditor}>
                      <RotateCcw size={13} /> Reset
                    </button>
                    <button
                      className={`btn btn-sm ${compareBefore ? 'btn-primary' : ''}`}
                      onClick={() => setCompareBefore((v) => !v)}
                    >
                      {compareBefore ? 'Showing: Before' : 'Compare Before/After'}
                    </button>
                    <button className="btn btn-sm btn-primary" onClick={handleSaveTheme}>
                      <Save size={13} /> Save Theme
                    </button>
                  </div>
                </div>
              </div>

              <div className="studio-layout">
                {/* Color Controls */}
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

                {/* Live Preview & Apply Actions */}
                <div className="stack" style={{ gap: 14 }}>
                  {/* Quick Background & UI Accent Swatches */}
                  <div className="card stack" style={{ gap: 10 }}>
                    <div className="row between wrap">
                      <div>
                        <strong style={{ fontSize: 12.5 }}>Quick Background Color</strong>
                        <div className="card-sub">Customize software surround & panel base beyond default grey/black</div>
                      </div>
                      <input
                        type="color"
                        value={editorTheme.palette.mainBackground}
                        title="Custom Background Color"
                        onChange={(e) => {
                          const bg = e.target.value.toUpperCase();
                          setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
                          setRedoStack([]);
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
                        style={{ width: 34, height: 28, border: '1px solid var(--border-strong)', borderRadius: 6, background: 'transparent', cursor: 'pointer', padding: 0 }}
                      />
                    </div>
                    <div className="row wrap" style={{ gap: 7 }}>
                      {[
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
                      ].map((sw) => (
                        <button
                          key={sw.hex}
                          className="bg-swatch-btn"
                          title={`${sw.label} (${sw.hex})`}
                          style={{
                            background: sw.hex,
                            borderColor: editorTheme.palette.mainBackground.toUpperCase() === sw.hex ? '#FF3B5C' : 'var(--border-strong)'
                          }}
                          onClick={() => {
                            setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
                            setRedoStack([]);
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

                    <div className="divider" style={{ margin: '4px 0' }} />

                    <div className="row between wrap">
                      <div>
                        <strong style={{ fontSize: 12.5 }}>Quick UI Accent Color</strong>
                        <div className="card-sub">Tints strokes, buttons, tabs, active icons, dividers & scrollbars</div>
                      </div>
                      <input
                        type="color"
                        value={editorTheme.palette.accentColor}
                        title="Custom UI Accent Color"
                        onChange={(e) => {
                          const ac = e.target.value.toUpperCase();
                          setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
                          setRedoStack([]);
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
                        style={{ width: 34, height: 28, border: '1px solid var(--border-strong)', borderRadius: 6, background: 'transparent', cursor: 'pointer', padding: 0 }}
                      />
                    </div>
                    <div className="row wrap" style={{ gap: 7 }}>
                      {[
                        { label: 'Neon Red', hex: '#FF2442' },
                        { label: 'Cyber Cyan', hex: '#00E5D1' },
                        { label: 'Mint Pulse', hex: '#6EE787' },
                        { label: 'Amber Gold', hex: '#FFB020' },
                        { label: 'Electric Violet', hex: '#9D4EDD' },
                        { label: 'Ocean Blue', hex: '#3B82F6' },
                        { label: 'Hot Pink', hex: '#FF2E88' },
                        { label: 'Crisp White', hex: '#FFFFFF' }
                      ].map((sw) => (
                        <button
                          key={sw.hex}
                          className="bg-swatch-btn"
                          title={`${sw.label} (${sw.hex})`}
                          style={{
                            background: sw.hex,
                            borderColor: editorTheme.palette.accentColor.toUpperCase() === sw.hex ? '#FFFFFF' : 'var(--border-strong)'
                          }}
                          onClick={() => {
                            setUndoStack((prev) => [...prev.slice(-29), { ...editorTheme.palette }]);
                            setRedoStack([]);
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
                    compareLabel={compareBefore ? 'BEFORE' : 'LIVE AFTER'}
                  />

                  <div className="card">
                    <h3 className="card-title">Apply Theme</h3>
                    <p className="card-sub" style={{ marginBottom: 12 }}>
                      Official UXP Sync updates companion panels immediately. Experimental host file writes are opt-in and backed up first.
                    </p>
                    <div className="row wrap">
                      <button className="btn btn-primary" onClick={handleApplyUxpSync}>
                        <Plug size={14} />
                        Apply to {selectedAppId} UXP Sync
                      </button>

                      {selectedAppId === 'photoshop' && (
                        <button
                          className="btn"
                          onClick={() => {
                            if (!state.settings.experimentalAdaptersEnabled) {
                              showToast('Enable "Experimental Adapters" in Settings first to unlock UIColors.txt writing.');
                              return;
                            }
                            setConfirmExperimental(true);
                          }}
                        >
                          <AlertTriangle size={14} />
                          Apply Experimental UIColors.txt
                        </button>
                      )}

                      {selectedAppId === 'premiere' && (
                        <button
                          className="btn"
                          onClick={async () => {
                            if (!editorTheme) return;
                            const res = await api.applyTheme({
                              appId: 'premiere',
                              themeId: editorTheme.id,
                              mode: 'premiere-prefs',
                              confirmed: true
                            });
                            await refreshState();
                            showToast(res.message);
                          }}
                        >
                          <Save size={14} />
                          Apply Premiere Native Prefs
                        </button>
                      )}

                      {selectedAppId === 'after-effects' && (
                        <button
                          className="btn"
                          onClick={async () => {
                            if (!editorTheme) return;
                            const res = await api.applyTheme({
                              appId: 'after-effects',
                              themeId: editorTheme.id,
                              mode: 'after-effects-prefs',
                              confirmed: true
                            });
                            await refreshState();
                            showToast(res.message);
                          }}
                        >
                          <Save size={14} />
                          Apply After Effects Native Prefs
                        </button>
                      )}

                      <button
                        className="btn"
                        onClick={async () => {
                          const res = await api.exportTheme(editorTheme);
                          if (res.success) showToast(`Exported to ${res.filePath}`);
                        }}
                      >
                        <Download size={14} />
                        Export JSON
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. THEME LIBRARY */}
          {activeTab === 'library' && (
            <div className="stack" style={{ gap: 14 }}>
              <div className="card stack" style={{ gap: 10 }}>
                <div className="row between wrap">
                  <div className="row wrap">
                    {([
                      { id: 'all', label: 'All Presets' },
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
                    <Upload size={13} />
                    Import Theme JSON
                  </button>
                </div>

                <div className="row wrap">
                  <div style={{ position: 'relative', width: 260 }}>
                    <Search size={14} style={{ position: 'absolute', left: 9, top: 8, color: 'var(--text-dim)' }} />
                    <input
                      className="input"
                      style={{ paddingLeft: 30 }}
                      placeholder="Search presets..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <select
                    className="select"
                    style={{ width: 150 }}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                  >
                    <option value="all">All Categories</option>
                    <option value="favorites">Favorites</option>
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="vibrant">Vibrant</option>
                    <option value="minimal">Minimal</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-3">
                {filteredThemes.map((theme) => {
                  const isFav = state.settings.favoriteThemeIds.includes(theme.id);
                  return (
                    <div key={theme.id} className="card stack">
                      <div className="swatch-row">
                        <div style={{ background: theme.palette.mainBackground }} />
                        <div style={{ background: theme.palette.secondaryBackground }} />
                        <div style={{ background: theme.palette.panelBackground }} />
                        <div style={{ background: theme.palette.accentColor }} />
                        <div style={{ background: theme.palette.highlightColor }} />
                      </div>
                      <div className="row between">
                        <strong>{theme.name}</strong>
                        <button
                          className="btn btn-sm"
                          style={{ padding: 4 }}
                          title="Favorite"
                          onClick={() => handleToggleFavorite(theme.id)}
                        >
                          <Heart
                            size={13}
                            fill={isFav ? '#ef4444' : 'none'}
                            color={isFav ? '#ef4444' : 'currentColor'}
                          />
                        </button>
                      </div>
                      <p className="card-sub" style={{ minHeight: 34 }}>{theme.description}</p>
                      <div className="row wrap">
                        <button className="btn btn-sm btn-primary" onClick={() => loadThemeIntoEditor(theme)}>
                          Edit
                        </button>
                        <button className="btn btn-sm" onClick={() => handleDuplicateTheme(theme)}>
                          <Copy size={12} /> Duplicate
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={async () => {
                            const res = await api.exportTheme(theme);
                            if (res.success) showToast(`Exported "${theme.name}".`);
                          }}
                        >
                          <Download size={12} />
                        </button>
                        {!theme.isBuiltIn && (
                          <button className="btn btn-sm btn-danger" onClick={() => handleDeleteTheme(theme)}>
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

          {/* 5. CUSTOM PANELS */}
          {activeTab === 'panels' && (
            <div className="stack" style={{ gap: 14 }}>
              <div className="card">
                <div className="row between wrap">
                  <div>
                    <h3 className="card-title">Local UXP Sync Server</h3>
                    <p className="card-sub">
                      Serves active theme presets to Adobe UXP companion panels strictly over <span className="mono">127.0.0.1</span>
                    </p>
                  </div>
                  <div className="row">
                    <span className={`status-pill ${state.syncServerRunning ? 'ok' : 'err'}`}>
                      <span className="dot" />
                      {state.syncServerRunning ? `Running (${state.syncServerUrl})` : 'Stopped'}
                    </span>
                    <button
                      className="btn btn-sm"
                      onClick={async () => {
                        await api.toggleSyncServer(!state.syncServerRunning);
                        await refreshState();
                      }}
                    >
                      {state.syncServerRunning ? 'Stop Server' : 'Start Server'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-3">
                {[
                  { id: 'photoshop', name: 'Photoshop UXP Panel', folder: 'photoshop', status: 'compatible', note: 'Load via Adobe UXP Developer Tool (Manifest v5).' },
                  { id: 'premiere', name: 'Premiere Pro UXP Panel', folder: 'premiere-pro', status: 'compatible', note: 'Supports Premiere Pro 25.0+ with UXP Developer Tool.' },
                  { id: 'after-effects', name: 'After Effects UXP Panel', folder: 'after-effects', status: 'not_tested', note: 'Requires After Effects (Beta) 27.1+ (UXP v9.4).' }
                ].map((panel) => {
                  const badge = compatBadge(panel.status as CompatibilityStatus);
                  const fullPath = uxpPath ? `${uxpPath}\\${panel.folder}` : `uxp-panels\\${panel.folder}`;
                  return (
                    <div key={panel.id} className="card stack">
                      <div className="row between">
                        <strong>{panel.name}</strong>
                        <span className={badge.cls} style={{ fontSize: 10 }}>{badge.label}</span>
                      </div>
                      <p className="card-sub">{panel.note}</p>
                      <div className="code-block">{fullPath}</div>
                      <button className="btn btn-sm" onClick={() => api.openPath(fullPath)}>
                        <FolderOpen size={13} /> Open Panel Folder
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. COMPATIBILITY */}
          {activeTab === 'compatibility' && editorTheme && (
            <div className="card">
              <div className="row between" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Compatibility Matrix — {editorTheme.name}</h3>
                  <p className="card-sub">Evaluated strictly against detected local versions</p>
                </div>
                <select
                  className="select"
                  style={{ width: 220 }}
                  value={editorTheme.id}
                  onChange={(e) => {
                    const found = state.themes.find((t) => t.id === e.target.value);
                    if (found) setEditorTheme(structuredClone(found));
                  }}
                >
                  {state.themes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Installed Version</th>
                    <th>Status</th>
                    <th>Evaluation</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((app) => {
                    const ev = evaluateThemeCompatibility(editorTheme, app);
                    const b = compatBadge(ev.status);
                    return (
                      <tr key={app.id}>
                        <td><strong>{app.name}</strong></td>
                        <td className="mono">{app.productVersion || app.version || '—'}</td>
                        <td><span className={b.cls}>{b.label}</span></td>
                        <td style={{ color: 'var(--text-muted)' }}>{ev.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 7. BACKUPS */}
          {activeTab === 'backups' && (
            <div className="card">
              <div className="row between" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Backup & Restore Manager</h3>
                  <p className="card-sub">SHA-256 verified backups created automatically before host file changes</p>
                </div>
                <button
                  className="btn btn-sm"
                  disabled={activeBackupsCount === 0}
                  onClick={async () => {
                    const res = await api.restoreAllBackups();
                    await refreshState();
                    showToast(`Restored ${res.restored}, failed ${res.failed}.`);
                  }}
                >
                  <ArchiveRestore size={13} /> Restore All Original
                </button>
              </div>
              {state.backups.length === 0 ? (
                <p className="card-sub">No backups created yet. Backups appear automatically before modifying Adobe config files.</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>App</th>
                      <th>Description</th>
                      <th>Checksum</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.backups.map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.appName}</strong></td>
                        <td>
                          <div>{b.description}</div>
                          <div className="mono" style={{ color: 'var(--text-dim)', fontSize: 10 }}>{b.targetPath}</div>
                        </td>
                        <td className="mono">{b.originalChecksum.slice(0, 12)}…</td>
                        <td>
                          <span className={`status-pill ${b.status === 'active' ? 'info' : b.status === 'restored' ? 'ok' : 'err'}`}>
                            {b.status}
                          </span>
                        </td>
                        <td>
                          <div className="row">
                            <button
                              className="btn btn-sm"
                              onClick={async () => {
                                const res = await api.restoreBackup(b.id);
                                await refreshState();
                                showToast(res.message);
                              }}
                            >
                              Restore
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={async () => {
                                const res = await api.deleteBackup(b.id);
                                await refreshState();
                                showToast(res.message);
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* 8. SETTINGS */}
          {activeTab === 'settings' && (
            <div className="stack" style={{ gap: 14 }}>
              <div className="card stack">
                <div className="row between wrap">
                  <div>
                    <h3 className="card-title">App Updates (GitHub Auto-Updater)</h3>
                    <p className="card-sub">
                      Current version: <span className="mono">v{updateInfo?.currentVersion || '2.4.0'}</span>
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
                          if (info.error) {
                            showToast(`Update check unavailable (offline?): ${info.error}`);
                          } else if (info.updateAvailable) {
                            showToast(`New version v${info.latestVersion} available!`);
                          } else {
                            showToast(`You're on the latest version (v${info.currentVersion}).`);
                          }
                        } finally {
                          setCheckingUpdate(false);
                        }
                      }}
                    >
                      <RefreshCw size={13} />
                      {checkingUpdate ? 'Checking...' : 'Check for Updates'}
                    </button>
                    {updateInfo?.updateAvailable && updateInfo.downloadUrl && updateInfo.assetName && (
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={updateProgress !== null}
                        onClick={async () => {
                          setUpdateProgress(0);
                          const res = await api.downloadAndInstallUpdate(
                            updateInfo.downloadUrl!,
                            updateInfo.assetName!
                          );
                          showToast(res.message);
                          if (!res.success) setUpdateProgress(null);
                        }}
                      >
                        <Download size={13} />
                        {updateProgress !== null ? `Downloading ${updateProgress}%` : `Install v${updateInfo.latestVersion}`}
                      </button>
                    )}
                  </div>
                </div>
                {updateInfo?.updateAvailable && updateInfo.releaseNotes && (
                  <pre className="code-block" style={{ maxHeight: 150, overflowY: 'auto' }}>{updateInfo.releaseNotes}</pre>
                )}
              </div>

              <div className="card stack">
                <h3 className="card-title">Safety & Adapter Settings</h3>
                <label className="row between">
                  <span>Auto-backup before modifying Adobe files</span>
                  <input
                    type="checkbox"
                    checked={state.settings.autoBackupBeforeApply}
                    onChange={async (e) => {
                      await api.updateSettings({ autoBackupBeforeApply: e.target.checked });
                      await refreshState();
                    }}
                  />
                </label>
                <label className="row between">
                  <span>Enable opt-in experimental adapters (Photoshop UIColors.txt)</span>
                  <input
                    type="checkbox"
                    checked={state.settings.experimentalAdaptersEnabled}
                    onChange={async (e) => {
                      await api.updateSettings({ experimentalAdaptersEnabled: e.target.checked });
                      await refreshState();
                    }}
                  />
                </label>
              </div>

              <div className="card stack">
                <h3 className="card-title">Custom Adobe Install Paths</h3>
                {(['photoshop', 'premiere', 'after-effects'] as AdobeAppId[]).map((id) => (
                  <div key={id} className="row">
                    <span style={{ width: 120, textTransform: 'capitalize' }}>{id.replace('-', ' ')}</span>
                    <input
                      className="input mono"
                      value={state.settings.customInstallPaths[id] || ''}
                      placeholder="Auto-detected from Program Files"
                      readOnly
                    />
                    <button
                      className="btn btn-sm"
                      onClick={async () => {
                        const folder = await api.selectFolder();
                        if (folder) {
                          await api.updateSettings({
                            customInstallPaths: { ...state.settings.customInstallPaths, [id]: folder }
                          });
                          await refreshDetection();
                        }
                      }}
                    >
                      Browse
                    </button>
                  </div>
                ))}
              </div>

              <div className="card">
                <div className="row between" style={{ marginBottom: 10 }}>
                  <h3 className="card-title">Diagnostics & Operation Logs</h3>
                  <button
                    className="btn btn-sm"
                    onClick={async () => {
                      await api.clearLogs();
                      await refreshState();
                    }}
                  >
                    Clear Logs
                  </button>
                </div>
                <div style={{ maxHeight: 240, overflowY: 'auto' }} className="code-block">
                  {state.logs.length === 0
                    ? 'No logs yet.'
                    : state.logs
                        .slice(0, 60)
                        .map((l) => `[${l.timestamp.slice(11, 19)}] [${l.level.toUpperCase()}] [${l.category}] ${l.message}`)
                        .join('\n')}
                </div>
              </div>
            </div>
          )}

          {/* 9. ABOUT */}
          {activeTab === 'about' && (
            <div className="card stack" style={{ maxWidth: 760 }}>
              <div className="row" style={{ gap: 12 }}>
                <Logo size={42} />
                <div>
                  <h3 className="card-title" style={{ fontSize: 17, margin: 0 }}>Adobe Theme Studio v2.0</h3>
                  <p className="card-sub">100% Local • Offline 24×7 • Open Source (MIT)</p>
                </div>
              </div>
              <p className="card-sub">
                An independent, open-source Windows desktop utility for managing Adobe Creative Cloud theme profiles, UXP companion panels, and safe verified backups.
              </p>
              <div className="divider" />
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                <p><strong>Trademark Notice:</strong> Adobe, Photoshop, Premiere Pro, After Effects, and Creative Cloud are trademarks of Adobe Inc. Adobe Theme Studio is an independent community project and is not affiliated with or endorsed by Adobe.</p>
                <p><strong>Safety Commitment:</strong> Never patches executables, never injects DLLs, never modifies process memory, and never bypasses Adobe licensing or security.</p>
                <p><strong>License:</strong> MIT License (see repository LICENSE file).</p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* First Launch Setup Wizard */}
      {!state.settings.firstLaunchCompleted && (
        <div className="modal-backdrop">
          <div className="modal stack">
            <h2 style={{ margin: 0, fontSize: 18 }}>Welcome to Adobe Theme Studio</h2>
            <p className="card-sub">
              We scanned your system and found <strong>{installedAppsCount} of 3</strong> supported Adobe Creative Cloud apps.
            </p>
            <div className="notice">
              Host UI recoloring is not officially exposed across all Adobe apps. This tool clearly separates <strong>Native</strong>, <strong>UXP Panel</strong>, <strong>Experimental</strong>, and <strong>Preview-Only</strong> properties.
            </div>
            <div className="row between" style={{ marginTop: 8 }}>
              <span className="status-pill ok">
                <CheckCircle2 size={12} /> Auto-Backup Enabled
              </span>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  await api.updateSettings({ firstLaunchCompleted: true });
                  await refreshState();
                }}
              >
                Start Using Theme Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Experimental Photoshop UIColors.txt */}
      {confirmExperimental && editorTheme && (
        <div className="modal-backdrop">
          <div className="modal stack">
            <h3 style={{ margin: 0 }}>Confirm Experimental UIColors.txt Update</h3>
            <div className="notice">
              This will modify Photoshop&apos;s <span className="mono">Required\UIColors.txt</span> for base mode <strong>{editorTheme.nativeBaseMode}</strong>. A SHA-256 verified backup will be created first. Close Photoshop before applying and run as Administrator if permission is denied.
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setConfirmExperimental(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleApplyExperimentalPhotoshop}>
                Backup & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photoshop Native ExtendScript Modal */}
      {nativeScriptModal && (
        <div className="modal-backdrop">
          <div className="modal stack">
            <h3 style={{ margin: 0 }}>Official Photoshop Native Theme Script (.jsx)</h3>
            <p className="card-sub">Run via File → Scripts → Browse inside Photoshop to switch native theme brightness cleanly.</p>
            <pre className="code-block" style={{ maxHeight: 280, overflowY: 'auto' }}>{nativeScriptModal}</pre>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                className="btn"
                onClick={() => {
                  navigator.clipboard.writeText(nativeScriptModal);
                  showToast('Copied ExtendScript to clipboard.');
                }}
              >
                <Copy size={13} /> Copy Script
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
