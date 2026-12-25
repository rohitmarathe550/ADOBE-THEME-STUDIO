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
    ipcRenderer.invoke('sync:toggle', enabled)
};

contextBridge.exposeInMainWorld('adobeThemeStudio', api);

export type AdobeThemeStudioAPI = typeof api;
