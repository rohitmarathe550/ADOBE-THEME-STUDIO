import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { validateTheme } from '../shared/schema';
import type { AdobeAppId, AppSettings, ApplyResult, ThemeDefinition } from '../shared/types';
import { AppStore } from './services/store';
import { BackupManager, sha256Text } from './services/backupManager';
import { detectAdobeApplications } from './services/detector';
import { ThemeSyncServer } from './services/syncServer';
import {
  getPhotoshopExtendScriptForNativeTheme,
  patchPhotoshopUIColors,
  validateUIColorsStructure,
  writeFileSafely
} from './services/adapters/photoshop';
import {
  findPremierePrefsFile,
  patchPremierePrefs,
  validatePremierePrefsStructure
} from './services/adapters/premiere';
import {
  findAfterEffectsGeneralPrefsFile,
  patchAfterEffectsPrefs,
  validateAfterEffectsPrefsStructure
} from './services/adapters/afterEffects';
import {
  findDebugDatabaseFile,
  patchDebugDatabaseThemeColorizing
} from './services/adapters/debugDatabase';
import {
  checkForAppUpdates,
  downloadAndLaunchInstaller
} from './services/updater';

let mainWindow: BrowserWindow | null = null;
let store: AppStore;
let backupManager: BackupManager;
let syncServer: ThemeSyncServer;

function getUxpPanelsDir(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app.asar', 'uxp-panels');
  }
  return path.join(app.getAppPath(), 'uxp-panels');
}

function getAppIconPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'assets', 'icons', 'app.ico');
  }
  return path.join(app.getAppPath(), 'assets', 'icons', 'app.ico');
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 880,
    minWidth: 1080,
    minHeight: 700,
    frame: false,
    backgroundColor: '#090608',
    title: 'Adobe Theme Studio',
    icon: fs.existsSync(getAppIconPath()) ? getAppIconPath() : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:get-state', () => {
    const data = store.getData();
    return {
      themes: data.themes,
      settings: data.settings,
      backups: data.backups,
      logs: data.logs,
      syncServerRunning: syncServer.isRunning(),
      syncServerUrl: syncServer.getUrl(),
      syncClientsCount: syncServer.getActiveClientCount()
    };
  });

  ipcMain.handle('apps:detect', () => {
    const apps = detectAdobeApplications(store.getSettings().customInstallPaths);
    const installedCount = apps.filter((a) => a.installed).length;
    store.addLog('info', 'detection', `Scanned Adobe apps: ${installedCount}/3 detected.`);
    return apps;
  });

  ipcMain.handle('theme:save', (_e, theme: ThemeDefinition) => {
    const validation = validateTheme(theme);
    if (!validation.valid) {
      throw new Error(`Invalid theme: ${validation.errors.join(' ')}`);
    }
    const saved = store.saveTheme(theme);
    store.addRecentTheme(saved.id);
    store.addLog('success', 'theme', `Saved theme "${saved.name}" (${saved.id})`);
    return saved;
  });

  ipcMain.handle('theme:delete', (_e, id: string) => {
    const ok = store.deleteTheme(id);
    if (ok) {
      store.addLog('info', 'theme', `Deleted custom theme "${id}"`);
    }
    return ok;
  });

  ipcMain.handle('theme:export', async (_e, theme: ThemeDefinition) => {
    const safeName = theme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const result = await dialog.showSaveDialog({
      title: 'Export Adobe Theme Studio JSON',
      defaultPath: `${safeName}.theme.json`,
      filters: [{ name: 'Theme JSON', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePath) {
      return { success: false };
    }
    try {
      fs.writeFileSync(result.filePath, JSON.stringify(theme, null, 2), 'utf-8');
      store.addLog('success', 'theme', `Exported theme "${theme.name}"`, result.filePath);
      return { success: true, filePath: result.filePath };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: msg };
    }
  });

  ipcMain.handle('theme:import', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Adobe Theme Studio JSON',
      properties: ['openFile'],
      filters: [{ name: 'Theme JSON', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePaths[0]) {
      return { success: false };
    }
    try {
      const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
      const parsed = JSON.parse(raw) as ThemeDefinition;
      const validation = validateTheme(parsed);
      if (!validation.valid) {
        return { success: false, error: validation.errors.join(' ') };
      }
      const imported: ThemeDefinition = {
        ...parsed,
        id: `${parsed.id}-imported-${Date.now().toString(36)}`,
        isBuiltIn: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const saved = store.saveTheme(imported);
      store.addLog('success', 'theme', `Imported theme "${saved.name}"`, result.filePaths[0]);
      return { success: true, theme: saved };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      store.addLog('error', 'theme', 'Failed to import theme JSON', msg);
      return { success: false, error: msg };
    }
  });

  ipcMain.handle(
    'theme:apply',
    (
      _e,
      params: {
        appId: AdobeAppId;
        themeId: string;
        mode: 'uxp-sync' | 'photoshop-uicolors' | 'premiere-prefs' | 'after-effects-prefs' | 'native-guide';
        confirmed: boolean;
      }
    ): ApplyResult => {
      const theme = store.getThemes().find((t) => t.id === params.themeId);
      if (!theme) {
        return {
          success: false,
          appId: params.appId,
          mode: params.mode,
          message: 'Selected theme was not found.'
        };
      }

      const settings = store.getSettings();
      const detectedApps = detectAdobeApplications(settings.customInstallPaths);
      const targetApp = detectedApps.find((a) => a.id === params.appId);

      if (params.mode === 'uxp-sync') {
        store.updateSettings({
          activeThemeIdByApp: {
            ...settings.activeThemeIdByApp,
            [params.appId]: theme.id
          }
        });
        store.addRecentTheme(theme.id);
        store.addLog('success', 'sync', `Set active UXP sync theme for ${params.appId}: "${theme.name}"`);
        return {
          success: true,
          appId: params.appId,
          mode: 'uxp-sync',
          verified: true,
          message: `"${theme.name}" is now active on the local UXP Sync Server (${syncServer.getUrl()}/active-theme?app=${params.appId}). Open the companion UXP panel to see it live.`
        };
      }

      if (params.mode === 'native-guide') {
        store.updateSettings({
          activeThemeIdByApp: {
            ...settings.activeThemeIdByApp,
            [params.appId]: theme.id
          }
        });
        store.addRecentTheme(theme.id);
        return {
          success: true,
          appId: params.appId,
          mode: 'native-guide',
          message: `Profile "${theme.name}" saved for ${params.appId}. Recommended native base mode: "${theme.nativeBaseMode}".`
        };
      }

      // Experimental Photoshop UIColors.txt adapter
      if (params.mode === 'photoshop-uicolors') {
        if (!params.confirmed) {
          return {
            success: false,
            appId: params.appId,
            mode: params.mode,
            message: 'Explicit user confirmation is required before modifying UIColors.txt.'
          };
        }

        if (!targetApp?.installed || !targetApp.experimentalAdapterPath) {
          return {
            success: false,
            appId: params.appId,
            mode: params.mode,
            message: 'Photoshop Required\\UIColors.txt was not found on this machine.'
          };
        }

        const uiColorsPath = targetApp.experimentalAdapterPath;
        let originalContent: string;
        try {
          originalContent = fs.readFileSync(uiColorsPath, 'utf-8');
        } catch (err) {
          return {
            success: false,
            appId: params.appId,
            mode: params.mode,
            message: 'Unable to read Photoshop UIColors.txt.',
            error: err instanceof Error ? err.message : String(err)
          };
        }

        const structCheck = validateUIColorsStructure(originalContent);
        if (!structCheck.valid) {
          return {
            success: false,
            appId: params.appId,
            mode: params.mode,
            message: 'Validation failed before writing UIColors.txt.',
            error: structCheck.reason
          };
        }

        // Check write permission before creating backup so failed attempts don't pile up duplicate backups
        try {
          fs.accessSync(uiColorsPath, fs.constants.W_OK);
        } catch (permErr) {
          const permMsg = permErr instanceof Error ? permErr.message : String(permErr);
          store.addLog('warn', 'adapter', 'Administrator permission required for Photoshop UIColors.txt', permMsg);
          return {
            success: false,
            appId: 'photoshop',
            mode: 'photoshop-uicolors',
            requiresAdmin: true,
            message: 'Permission denied writing inside Program Files. Close Photoshop and restart Adobe Theme Studio as Administrator to apply UIColors.txt changes.',
            error: permMsg
          };
        }

        let backupId: string | undefined;
        try {
          if (settings.autoBackupBeforeApply) {
            const backup = backupManager.createFileBackup({
              appId: 'photoshop',
              appName: targetApp.name,
              targetPath: uiColorsPath,
              adapterType: 'photoshop-uicolors',
              description: `Auto-backup before applying "${theme.name}" (${theme.nativeBaseMode})`,
              metadata: { themeId: theme.id, themeName: theme.name }
            });
            backupId = backup.id;
          }

          const patched = patchPhotoshopUIColors(originalContent, theme);
          const postCheck = validateUIColorsStructure(patched.patchedContent);
          if (!postCheck.valid) {
            throw new Error(`Post-patch validation failed: ${postCheck.reason}`);
          }

          writeFileSafely(uiColorsPath, patched.patchedContent);

          const verifyText = fs.readFileSync(uiColorsPath, 'utf-8');
          const appliedChecksum = sha256Text(verifyText);
          if (backupId) {
            store.updateBackup(backupId, { appliedChecksum });
          }

          store.updateSettings({
            activeThemeIdByApp: {
              ...settings.activeThemeIdByApp,
              photoshop: theme.id
            }
          });
          store.addRecentTheme(theme.id);
          store.addLog(
            'success',
            'adapter',
            `Applied "${theme.name}" to Photoshop UIColors.txt (${patched.modifiedKeys.length} keys updated).`
          );

          return {
            success: true,
            appId: 'photoshop',
            mode: 'photoshop-uicolors',
            backupId,
            verified: true,
            requiresRestart: true,
            message: `Updated ${patched.modifiedKeys.length} color keys in UIColors.txt (${patched.skippedKeys.length} optional keys skipped). Restart Photoshop to view changes.`
          };
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code;
          const msg = err instanceof Error ? err.message : String(err);
          const isPerm = code === 'EACCES' || code === 'EPERM';
          store.addLog('error', 'adapter', 'Failed to apply Photoshop UIColors.txt adapter', msg);
          return {
            success: false,
            appId: 'photoshop',
            mode: 'photoshop-uicolors',
            backupId,
            requiresAdmin: isPerm,
            message: isPerm
              ? 'Permission denied writing inside Program Files. Close Photoshop and run Adobe Theme Studio as Administrator to apply UIColors.txt changes.'
              : `Failed to apply UIColors.txt changes: ${msg}`,
            error: msg
          };
        }
      }

      // Premiere Pro real native appearance prefs adapter (Documents\Adobe\Premiere Pro)
      if (params.mode === 'premiere-prefs') {
        if (targetApp?.isRunning) {
          return {
            success: false,
            appId: 'premiere',
            mode: 'premiere-prefs',
            message: 'Premiere Pro is currently running! Close Premiere Pro first so it does not overwrite your theme preferences on exit.'
          };
        }
        const prefsFile = findPremierePrefsFile();
        if (!prefsFile) {
          return {
            success: false,
            appId: 'premiere',
            mode: 'premiere-prefs',
            message: 'Adobe Premiere Pro Prefs file not found. Launch Premiere Pro once to generate it.'
          };
        }
        try {
          const original = fs.readFileSync(prefsFile, 'utf-8');
          const check = validatePremierePrefsStructure(original);
          if (!check.valid) {
            return { success: false, appId: 'premiere', mode: 'premiere-prefs', message: check.reason || 'Invalid Premiere Prefs XML.' };
          }
          let backupId: string | undefined;
          if (settings.autoBackupBeforeApply) {
            const b = backupManager.createFileBackup({
              appId: 'premiere',
              appName: 'Adobe Premiere Pro',
              targetPath: prefsFile,
              adapterType: 'premiere-profile',
              description: `Auto-backup before applying "${theme.name}" brightness/contrast`,
              metadata: { themeId: theme.id, themeName: theme.name }
            });
            backupId = b.id;
          }
          const patched = patchPremierePrefs(original, theme);
          if (patched.modifiedKeys.length === 0) {
            return {
              success: false,
              appId: 'premiere',
              mode: 'premiere-prefs',
              backupId,
              message: 'Appearance brightness keys were not present in this Premiere Pro Prefs file.'
            };
          }
          fs.writeFileSync(prefsFile, patched.patchedContent, 'utf-8');

          // Also enable hidden Theme Colorizing flag in Premiere Pro Debug Database.txt
          let debugNote = '';
          const prDebugPath = findDebugDatabaseFile('Premiere Pro');
          if (prDebugPath) {
            try {
              const dbgOrig = fs.readFileSync(prDebugPath, 'utf-8');
              const dbgPatched = patchDebugDatabaseThemeColorizing(dbgOrig, true);
              if (dbgPatched.modifiedKeys.length > 0) {
                fs.writeFileSync(prDebugPath, dbgPatched.patchedContent, 'utf-8');
                debugNote = ' + unlocked Theme Colorizing in Debug Database.txt (check Edit → Preferences → Appearance).';
              }
            } catch {
              // Non-fatal
            }
          }

          store.updateSettings({ activeThemeIdByApp: { ...settings.activeThemeIdByApp, premiere: theme.id } });
          store.addLog('success', 'adapter', `Applied "${theme.name}" to Premiere Pro prefs (brightness=${patched.brightnessValue.toFixed(1)}, reducedContrast=${patched.reducedContrast})${debugNote}`);
          return {
            success: true,
            appId: 'premiere',
            mode: 'premiere-prefs',
            backupId,
            verified: true,
            requiresRestart: true,
            message: `Updated ${patched.modifiedKeys.length} keys in Premiere Pro Prefs${debugNote} Restart Premiere Pro!`
          };
        } catch (err) {
          return {
            success: false,
            appId: 'premiere',
            mode: 'premiere-prefs',
            message: `Failed to update Premiere Pro Prefs: ${err instanceof Error ? err.message : String(err)}`
          };
        }
      }

      // After Effects real native appearance prefs adapter (%APPDATA%\Adobe\After Effects)
      if (params.mode === 'after-effects-prefs') {
        if (targetApp?.isRunning) {
          return {
            success: false,
            appId: 'after-effects',
            mode: 'after-effects-prefs',
            message: 'After Effects is currently running! Close After Effects first so it does not overwrite your theme preferences on exit.'
          };
        }
        const prefsFile = findAfterEffectsGeneralPrefsFile();
        if (!prefsFile) {
          return {
            success: false,
            appId: 'after-effects',
            mode: 'after-effects-prefs',
            message: 'After Effects Prefs-indep-general.txt not found. Launch After Effects once to generate it.'
          };
        }
        try {
          const original = fs.readFileSync(prefsFile, 'utf-8');
          const check = validateAfterEffectsPrefsStructure(original);
          if (!check.valid) {
            return { success: false, appId: 'after-effects', mode: 'after-effects-prefs', message: check.reason || 'Invalid After Effects prefs file.' };
          }
          let backupId: string | undefined;
          if (settings.autoBackupBeforeApply) {
            const b = backupManager.createFileBackup({
              appId: 'after-effects',
              appName: 'Adobe After Effects',
              targetPath: prefsFile,
              adapterType: 'after-effects-prefs',
              description: `Auto-backup before applying "${theme.name}" UI brightness`,
              metadata: { themeId: theme.id, themeName: theme.name }
            });
            backupId = b.id;
          }
          const patched = patchAfterEffectsPrefs(original, theme);
          if (patched.modifiedKeys.length === 0) {
            return {
              success: false,
              appId: 'after-effects',
              mode: 'after-effects-prefs',
              backupId,
              message: 'User Interface Brightness key was not found in After Effects Prefs-indep-general.txt.'
            };
          }
          fs.writeFileSync(prefsFile, patched.patchedContent, 'utf-8');

          // Also enable hidden Enable_Theme_Colorizing flag in After Effects Debug Database.txt!
          let aeDebugNote = '';
          const aeDebugPath = findDebugDatabaseFile('After Effects');
          if (aeDebugPath) {
            try {
              const dbgOrig = fs.readFileSync(aeDebugPath, 'utf-8');
              const dbgPatched = patchDebugDatabaseThemeColorizing(dbgOrig, true);
              if (dbgPatched.modifiedKeys.length > 0) {
                fs.writeFileSync(aeDebugPath, dbgPatched.patchedContent, 'utf-8');
                aeDebugNote = ' + unlocked Theme Colorizing (open Edit → Preferences → Appearance → Change Color!).';
              }
            } catch {
              // Non-fatal
            }
          }

          store.updateSettings({ activeThemeIdByApp: { ...settings.activeThemeIdByApp, 'after-effects': theme.id } });
          store.addLog('success', 'adapter', `Applied "${theme.name}" UI brightness (${patched.brightnessFloat}) & 16 labels to After Effects${aeDebugNote}`);
          return {
            success: true,
            appId: 'after-effects',
            mode: 'after-effects-prefs',
            backupId,
            verified: true,
            requiresRestart: true,
            message: `Updated ${patched.modifiedKeys.length} keys in After Effects Prefs${aeDebugNote} Restart After Effects!`
          };
        } catch (err) {
          return {
            success: false,
            appId: 'after-effects',
            mode: 'after-effects-prefs',
            message: `Failed to update After Effects Prefs: ${err instanceof Error ? err.message : String(err)}`
          };
        }
      }

      return {
        success: false,
        appId: params.appId,
        mode: params.mode,
        message: 'Unsupported apply mode.'
      };
    }
  );

  ipcMain.handle('photoshop:native-script', (_e, mode: ThemeDefinition['nativeBaseMode']) =>
    getPhotoshopExtendScriptForNativeTheme(mode)
  );

  ipcMain.handle('backup:restore', (_e, backupId: string) => backupManager.restoreBackup(backupId));

  ipcMain.handle('backup:delete', (_e, backupId: string) => backupManager.deleteBackup(backupId));

  ipcMain.handle('backup:restore-all', () => {
    const active = store.getBackups().filter((b) => b.status === 'active');
    let restored = 0;
    let failed = 0;
    const messages: string[] = [];
    for (const entry of active) {
      const res = backupManager.restoreBackup(entry.id);
      if (res.success) restored++;
      else failed++;
      messages.push(res.message);
    }
    return { restored, failed, messages };
  });

  ipcMain.handle('settings:update', async (_e, patch: Partial<AppSettings>) => {
    const updated = store.updateSettings(patch);
    if (patch.syncServerEnabled !== undefined) {
      if (patch.syncServerEnabled && !syncServer.isRunning()) {
        await syncServer.start(updated.syncServerPort).catch(() => undefined);
      } else if (!patch.syncServerEnabled && syncServer.isRunning()) {
        await syncServer.stop();
      }
    }
    return updated;
  });

  ipcMain.handle('logs:clear', () => {
    store.clearLogs();
  });

  ipcMain.handle('dialog:select-folder', async () => {
    const res = await dialog.showOpenDialog({ properties: ['openDirectory'] });
    return res.canceled || !res.filePaths[0] ? null : res.filePaths[0];
  });

  ipcMain.handle('shell:open-path', (_e, targetPath: string) => shell.openPath(targetPath));

  ipcMain.handle('uxp:get-path', () => getUxpPanelsDir());

  ipcMain.handle('sync:toggle', async (_e, enabled: boolean) => {
    const settings = store.updateSettings({ syncServerEnabled: enabled });
    if (enabled && !syncServer.isRunning()) {
      await syncServer.start(settings.syncServerPort);
    } else if (!enabled && syncServer.isRunning()) {
      await syncServer.stop();
    }
    return { running: syncServer.isRunning(), url: syncServer.getUrl() };
  });

  ipcMain.handle('win:minimize', () => mainWindow?.minimize());
  ipcMain.handle('win:maximize-toggle', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.handle('win:close', () => mainWindow?.close());

  ipcMain.handle('photoshop:check-access', () => {
    const ps = detectAdobeApplications(store.getSettings().customInstallPaths).find((a) => a.id === 'photoshop');
    const target = ps?.experimentalAdapterPath || null;
    if (!target) return { writable: false, path: null };
    try {
      fs.accessSync(target, fs.constants.W_OK);
      return { writable: true, path: target };
    } catch {
      return { writable: false, path: target };
    }
  });

  ipcMain.handle('photoshop:unlock-access', () => {
    const ps = detectAdobeApplications(store.getSettings().customInstallPaths).find((a) => a.id === 'photoshop');
    const target = ps?.experimentalAdapterPath;
    if (!target) {
      return { success: false, message: 'Photoshop UIColors.txt not found on this PC.' };
    }
    try {
      fs.accessSync(target, fs.constants.W_OK);
      return { success: true, message: 'Photoshop UIColors.txt is already unlocked! No Admin prompt needed.' };
    } catch {
      // One-time UAC icacls grant so future theme applies NEVER ask for Admin again!
      try {
        const user = process.env.USERNAME || '';
        const escapedPath = target.replace(/'/g, "''");
        const cmd = `Start-Process -Verb RunAs -Wait -WindowStyle Hidden -FilePath icacls.exe -ArgumentList '"${escapedPath}" /grant "${user}:(M)"'`;
        execFileSync('powershell.exe', ['-NoProfile', '-Command', cmd], {
          windowsHide: true,
          timeout: 30000
        });
        fs.accessSync(target, fs.constants.W_OK);
        store.addLog('success', 'adapter', 'One-time write access unlocked for Photoshop UIColors.txt.');
        return {
          success: true,
          message: 'Unlocked! Now every Photoshop theme applies in 1 click forever — ZERO Admin prompts needed!'
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        store.addLog('warn', 'adapter', 'One-time unlock cancelled or failed.', msg);
        return {
          success: false,
          message: 'Unlock was cancelled or failed. Click "Unlock No-Admin" and approve the one-time Windows UAC prompt.'
        };
      }
    }
  });

  ipcMain.handle('updater:check', () => checkForAppUpdates(app.getVersion()));

  ipcMain.handle('updater:install', async (_e, downloadUrl: string, assetName: string) => {
    const res = await downloadAndLaunchInstaller({
      downloadUrl,
      assetName,
      onProgress: (percent) => {
        mainWindow?.webContents.send('updater:progress', percent);
      }
    });
    if (res.success) {
      store.addLog('success', 'system', `Launched silent auto-update installer: ${assetName}`);
      setTimeout(() => app.quit(), 800);
    } else {
      store.addLog('error', 'system', `Auto-update failed: ${res.message}`);
    }
    return res;
  });
}

app.whenReady().then(async () => {
  store = new AppStore(app.getPath('userData'));
  backupManager = new BackupManager(store);
  syncServer = new ThemeSyncServer(store);

  registerIpcHandlers();

  if (store.getSettings().syncServerEnabled) {
    await syncServer.start(store.getSettings().syncServerPort).catch(() => undefined);
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', async () => {
  if (syncServer) {
    await syncServer.stop();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
