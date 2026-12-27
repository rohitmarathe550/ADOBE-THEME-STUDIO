import { contextBridge, ipcRenderer } from 'electron';
import type {
  AdobeAppId,
  AppSettings,
  AppStatePayload,
  ApplyResult,
  DetectedApp,
  ThemeDefinition
} from '../shared/types';

const api = {
  getState: (): Promise<AppStatePayload> => ipcRenderer.invoke('app:get-state'),
  detectApps: (): Promise<DetectedApp[]> => ipcRenderer.invoke('apps:detect'),
  saveTheme: (theme: ThemeDefinition): Promise<ThemeDefinition> =>
    ipcRenderer.invoke('theme:save', theme),
  deleteTheme: (id: string): Promise<boolean> => ipcRenderer.invoke('theme:delete', id),
  exportTheme: (theme: ThemeDefinition): Promise<{ success: boolean; filePath?: string; error?: string }> =>
    ipcRenderer.invoke('theme:export', theme),
  importTheme: (): Promise<{ success: boolean; theme?: ThemeDefinition; error?: string }> =>
    ipcRenderer.invoke('theme:import'),
  applyTheme: (params: {
    appId: AdobeAppId;
    themeId: string;
    mode: 'uxp-sync' | 'photoshop-uicolors' | 'premiere-prefs' | 'after-effects-prefs' | 'native-guide';
    confirmed: boolean;
  }): Promise<ApplyResult> => ipcRenderer.invoke('theme:apply', params),
  getNativeScript: (mode: ThemeDefinition['nativeBaseMode']): Promise<string> =>
    ipcRenderer.invoke('photoshop:native-script', mode),
  restoreBackup: (backupId: string): Promise<{ success: boolean; message: string; error?: string }> =>
    ipcRenderer.invoke('backup:restore', backupId),
  deleteBackup: (backupId: string): Promise<{ success: boolean; message: string }> =>
    ipcRenderer.invoke('backup:delete', backupId),
  restoreAllBackups: (): Promise<{ restored: number; failed: number; messages: string[] }> =>
    ipcRenderer.invoke('backup:restore-all'),
  updateSettings: (patch: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke('settings:update', patch),
  clearLogs: (): Promise<void> => ipcRenderer.invoke('logs:clear'),
  selectFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:select-folder'),
  openPath: (targetPath: string): Promise<string> => ipcRenderer.invoke('shell:open-path', targetPath),
  getUxpPanelsPath: (): Promise<string> => ipcRenderer.invoke('uxp:get-path'),
  toggleSyncServer: (enabled: boolean): Promise<{ running: boolean; url: string }> =>
    ipcRenderer.invoke('sync:toggle', enabled),
  unlockPhotoshopWriteAccess: (): Promise<{ success: boolean; message: string }> =>
    ipcRenderer.invoke('photoshop:unlock-access'),
  checkPhotoshopWriteAccess: (): Promise<{ writable: boolean; path: string | null }> =>
    ipcRenderer.invoke('photoshop:check-access'),
  windowMinimize: (): Promise<void> => ipcRenderer.invoke('win:minimize'),
  windowMaximizeToggle: (): Promise<void> => ipcRenderer.invoke('win:maximize-toggle'),
  windowClose: (): Promise<void> => ipcRenderer.invoke('win:close'),
  checkForUpdates: (): Promise<{
    supported: boolean;
    currentVersion: string;
    latestVersion: string | null;
    updateAvailable: boolean;
    releaseUrl: string | null;
    downloadUrl: string | null;
    assetName: string | null;
    releaseNotes: string;
    error?: string;
  }> => ipcRenderer.invoke('updater:check'),
  downloadAndInstallUpdate: (downloadUrl: string, assetName: string): Promise<{
    success: boolean;
    filePath?: string;
    message: string;
  }> => ipcRenderer.invoke('updater:install', downloadUrl, assetName),
  onUpdateProgress: (cb: (percent: number) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, percent: number) => cb(percent);
    ipcRenderer.on('updater:progress', handler);
    return () => ipcRenderer.removeListener('updater:progress', handler);
  }
};

contextBridge.exposeInMainWorld('adobeThemeStudio', api);

export type AdobeThemeStudioAPI = typeof api;
