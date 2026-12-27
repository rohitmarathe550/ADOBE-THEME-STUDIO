import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BUILT_IN_THEMES } from '../../shared/themes';
import type {
  AppSettings,
  BackupEntry,
  OperationLog,
  ThemeDefinition
} from '../../shared/types';

export interface PersistedData {
  themes: ThemeDefinition[];
  settings: AppSettings;
  backups: BackupEntry[];
  logs: OperationLog[];
}

export const DEFAULT_SETTINGS: AppSettings = {
  firstLaunchCompleted: true,
  autoBackupBeforeApply: true,
  syncServerEnabled: false,
  syncServerPort: 47291,
  customInstallPaths: {},
  favoriteThemeIds: ['ps-neon-red', 'ps-cyber-cyan', 'pr-timeline-crimson', 'ae-motion-violet'],
  recentThemeIds: ['ps-neon-red'],
  activeThemeIdByApp: {},
  experimentalAdaptersEnabled: true,
  sidebarCollapsed: false,
  sidebarSide: 'left',
  cardStyle: 'glass',
  density: 'comfortable',
  glowIntensity: 1,
  reduceMotion: false,
  appAccent: '#ff2442'
};

export class AppStore {
  private readonly filePath: string;
  private readonly backupDir: string;
  private data: PersistedData;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, 'adobe-theme-studio-store.json');
    this.backupDir = path.join(dataDir, 'backups');
    fs.mkdirSync(this.backupDir, { recursive: true });
    this.data = this.load();
  }

  getBackupDir(): string {
    return this.backupDir;
  }

  private load(): PersistedData {
    if (!fs.existsSync(this.filePath)) {
      return {
        themes: [...BUILT_IN_THEMES],
        settings: { ...DEFAULT_SETTINGS },
        backups: [],
        logs: []
      };
    }

    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;

      const customThemes = (parsed.themes ?? []).filter((t) => !t.isBuiltIn);
      const mergedThemes = [...BUILT_IN_THEMES, ...customThemes];

      return {
        themes: mergedThemes,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        backups: Array.isArray(parsed.backups) ? parsed.backups : [],
        logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 500) : []
      };
    } catch {
      return {
        themes: [...BUILT_IN_THEMES],
        settings: { ...DEFAULT_SETTINGS },
        backups: [],
        logs: []
      };
    }
  }

  save(): void {
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf-8');
    fs.renameSync(tmp, this.filePath);
  }

  getData(): PersistedData {
    return this.data;
  }

  getThemes(): ThemeDefinition[] {
    return this.data.themes;
  }

  saveTheme(theme: ThemeDefinition): ThemeDefinition {
    const now = new Date().toISOString();
    const idx = this.data.themes.findIndex((t) => t.id === theme.id);
    const updated: ThemeDefinition = {
      ...theme,
      updatedAt: now,
      createdAt: theme.createdAt || now
    };
    if (idx >= 0) {
      this.data.themes[idx] = updated;
    } else {
      this.data.themes.push(updated);
    }
    this.save();
    return updated;
  }

  deleteTheme(id: string): boolean {
    const target = this.data.themes.find((t) => t.id === id);
    if (!target || target.isBuiltIn) return false;
    this.data.themes = this.data.themes.filter((t) => t.id !== id);
    this.data.settings.favoriteThemeIds = this.data.settings.favoriteThemeIds.filter((f) => f !== id);
    this.data.settings.recentThemeIds = this.data.settings.recentThemeIds.filter((r) => r !== id);
    this.save();
    return true;
  }

  getSettings(): AppSettings {
    return this.data.settings;
  }

  updateSettings(patch: Partial<AppSettings>): AppSettings {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.data.settings;
  }

  addRecentTheme(themeId: string): void {
    const rest = this.data.settings.recentThemeIds.filter((id) => id !== themeId);
    this.data.settings.recentThemeIds = [themeId, ...rest].slice(0, 10);
    this.save();
  }

  getBackups(): BackupEntry[] {
    return this.data.backups;
  }

  addBackup(entry: BackupEntry): BackupEntry {
    this.data.backups = [entry, ...this.data.backups];
    this.save();
    return entry;
  }

  updateBackup(id: string, patch: Partial<BackupEntry>): BackupEntry | null {
    const idx = this.data.backups.findIndex((b) => b.id === id);
    if (idx < 0) return null;
    this.data.backups[idx] = { ...this.data.backups[idx], ...patch };
    this.save();
    return this.data.backups[idx];
  }

  deleteBackupRecord(id: string): boolean {
    const prevLen = this.data.backups.length;
    this.data.backups = this.data.backups.filter((b) => b.id !== id);
    if (this.data.backups.length !== prevLen) {
      this.save();
      return true;
    }
    return false;
  }

  addLog(
    level: OperationLog['level'],
    category: OperationLog['category'],
    message: string,
    details?: string
  ): OperationLog {
    const entry: OperationLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      details
    };
    this.data.logs = [entry, ...this.data.logs].slice(0, 500);
    this.save();
    return entry;
  }

  clearLogs(): void {
    this.data.logs = [];
    this.save();
  }
}
