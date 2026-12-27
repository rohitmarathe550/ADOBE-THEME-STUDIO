export type AdobeAppId = 'photoshop' | 'premiere' | 'after-effects';

export type NativeThemeMode = 'darkest' | 'dark' | 'light' | 'lightest';

export type PropertyScope = 'native' | 'uxp' | 'experimental' | 'preview';

export type CompatibilityStatus =
  | 'compatible'
  | 'partially_compatible'
  | 'unsupported'
  | 'not_tested';

export interface ThemePalette {
  mainBackground: string;
  secondaryBackground: string;
  panelBackground: string;
  toolbarBackground: string;
  sidebarBackground: string;
  textColor: string;
  secondaryTextColor: string;
  accentColor: string;
  selectionColor: string;
  highlightColor: string;
  borderColor: string;
  buttonBackground: string;
  buttonText: string;
  hoverColor: string;
  activeColor: string;
  inputBackground: string;
  scrollbarColor: string;
}

export interface ThemeCompatibilityRule {
  appId: AdobeAppId;
  minVersion: string;
  maxTestedVersion?: string;
  requiredUxpVersion?: string;
  status: CompatibilityStatus;
  supportedFeatures: string[];
  unsupportedFeatures: string[];
}

export interface ThemeDefinition {
  id: string;
  schemaVersion: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: 'dark' | 'light' | 'vibrant' | 'minimal' | 'custom';
  isBuiltIn: boolean;
  nativeBaseMode: NativeThemeMode;
  supportedApps: AdobeAppId[];
  palette: ThemePalette;
  compatibility: ThemeCompatibilityRule[];
  createdAt: string;
  updatedAt: string;
}

export interface DetectedApp {
  id: AdobeAppId;
  name: string;
  installed: boolean;
  version: string | null;
  productVersion: string | null;
  installPath: string | null;
  executablePath: string | null;
  isRunning: boolean;
  uxpSupported: boolean;
  uxpStatus: string;
  uxpPath: string | null;
  nativeThemeModes: NativeThemeMode[];
  detectedAppearance: string | null;
  prefsPath: string | null;
  prefsReadable: boolean;
  experimentalAdapterPath: string | null;
  experimentalAdapterAvailable: boolean;
  experimentalAdapterName: string | null;
  availableFeatures: string[];
  unsupportedFeatures: string[];
  compatibilityStatus: CompatibilityStatus;
  notes: string[];
}

export interface BackupEntry {
  id: string;
  appId: AdobeAppId;
  appName: string;
  targetPath: string;
  backupPath: string;
  adapterType: 'photoshop-uicolors' | 'after-effects-prefs' | 'premiere-profile' | 'uxp-sync';
  description: string;
  originalChecksum: string;
  appliedChecksum?: string;
  createdAt: string;
  restoredAt?: string;
  status: 'active' | 'restored' | 'failed';
  metadata?: Record<string, string>;
}

export interface OperationLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  category: 'detection' | 'theme' | 'adapter' | 'backup' | 'sync' | 'system';
  message: string;
  details?: string;
}

export interface AppSettings {
  firstLaunchCompleted: boolean;
  autoBackupBeforeApply: boolean;
  syncServerEnabled: boolean;
  syncServerPort: number;
  customInstallPaths: Partial<Record<AdobeAppId, string>>;
  favoriteThemeIds: string[];
  recentThemeIds: string[];
  activeThemeIdByApp: Partial<Record<AdobeAppId, string>>;
  experimentalAdaptersEnabled: boolean;
  // Stream Studio v18-style workspace customization
  sidebarCollapsed: boolean;
  sidebarSide: 'left' | 'right';
  cardStyle: 'glass' | 'solid' | 'outlined' | 'elevated';
  density: 'compact' | 'comfortable' | 'spacious';
  glowIntensity: number;
  reduceMotion: boolean;
  appAccent: string;
}

export interface AppStatePayload {
  themes: ThemeDefinition[];
  settings: AppSettings;
  backups: BackupEntry[];
  logs: OperationLog[];
  syncServerRunning: boolean;
  syncServerUrl: string;
  syncClientsCount: number;
}

export interface ApplyResult {
  success: boolean;
  appId: AdobeAppId;
  mode: 'uxp-sync' | 'photoshop-uicolors' | 'premiere-prefs' | 'after-effects-prefs' | 'native-guide';
  message: string;
  requiresRestart?: boolean;
  requiresAdmin?: boolean;
  backupId?: string;
  verified?: boolean;
  error?: string;
}

export const PALETTE_FIELDS: Array<{
  key: keyof ThemePalette;
  label: string;
  group: 'Surfaces' | 'Typography' | 'Accents' | 'Controls';
  scopeByApp: Record<AdobeAppId, PropertyScope>;
  description: string;
}> = [
  {
    key: 'mainBackground',
    label: 'Main Background',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Primary canvas/workspace surround background.'
  },
  {
    key: 'secondaryBackground',
    label: 'Secondary Background',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Secondary container and recessed surface tone.'
  },
  {
    key: 'panelBackground',
    label: 'Panel Background',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Background for dockable panels and dialogs.'
  },
  {
    key: 'toolbarBackground',
    label: 'Toolbar Background',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'preview', 'after-effects': 'preview' },
    description: 'Top option bar / toolbar chrome color.'
  },
  {
    key: 'sidebarBackground',
    label: 'Sidebar Background',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Left/right tool rail or companion panel sidebar.'
  },
  {
    key: 'textColor',
    label: 'Primary Text',
    group: 'Typography',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Main label and readable UI copy color.'
  },
  {
    key: 'secondaryTextColor',
    label: 'Secondary Text',
    group: 'Typography',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Muted hints, metadata, and inactive labels.'
  },
  {
    key: 'accentColor',
    label: 'Accent Color',
    group: 'Accents',
    scopeByApp: { photoshop: 'uxp', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Primary interactive brand/focus color.'
  },
  {
    key: 'selectionColor',
    label: 'Selection Color',
    group: 'Accents',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Selected list rows, clips, or layers in panels.'
  },
  {
    key: 'highlightColor',
    label: 'Highlight Color',
    group: 'Accents',
    scopeByApp: { photoshop: 'experimental', premiere: 'preview', 'after-effects': 'preview' },
    description: 'Subtle keyline highlights and badges.'
  },
  {
    key: 'borderColor',
    label: 'Border Color',
    group: 'Surfaces',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Dividers, panel outlines, and input borders.'
  },
  {
    key: 'buttonBackground',
    label: 'Button Background',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Default button fill color inside panels.'
  },
  {
    key: 'buttonText',
    label: 'Button Text',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Text label color on buttons.'
  },
  {
    key: 'hoverColor',
    label: 'Hover Color',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Surface tint when hovering interactive controls.'
  },
  {
    key: 'activeColor',
    label: 'Active / Pressed',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Active tab or pressed control surface.'
  },
  {
    key: 'inputBackground',
    label: 'Input Background',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Text fields, dropdowns, and search boxes.'
  },
  {
    key: 'scrollbarColor',
    label: 'Scrollbar Thumb',
    group: 'Controls',
    scopeByApp: { photoshop: 'experimental', premiere: 'uxp', 'after-effects': 'uxp' },
    description: 'Scrollbar thumb appearance where supported.'
  }
];
