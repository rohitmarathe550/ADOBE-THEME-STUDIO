import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { compareVersions } from '../../shared/compatibility';
import type { AdobeAppId, DetectedApp } from '../../shared/types';

interface AppSpec {
  id: AdobeAppId;
  name: string;
  folderPattern: RegExp;
  exeRelativeCandidates: string[];
  processNames: string[];
  uxpSubdir: string;
  nativeThemeModes: DetectedApp['nativeThemeModes'];
}

const APP_SPECS: AppSpec[] = [
  {
    id: 'photoshop',
    name: 'Adobe Photoshop',
    folderPattern: /^Adobe Photoshop/i,
    exeRelativeCandidates: ['Photoshop.exe'],
    processNames: ['Photoshop'],
    uxpSubdir: path.join('Required', 'UXP'),
    nativeThemeModes: ['darkest', 'dark', 'light', 'lightest']
  },
  {
    id: 'premiere',
    name: 'Adobe Premiere Pro',
    folderPattern: /^Adobe Premiere Pro/i,
    exeRelativeCandidates: ['Adobe Premiere Pro.exe'],
    processNames: ['Adobe Premiere Pro'],
    uxpSubdir: path.join('UXP', 'plugins'),
    nativeThemeModes: ['darkest', 'dark', 'light']
  },
  {
    id: 'after-effects',
    name: 'Adobe After Effects',
    folderPattern: /^Adobe After Effects/i,
    exeRelativeCandidates: [path.join('Support Files', 'AfterFX.exe'), 'AfterFX.exe'],
    processNames: ['AfterFX'],
    uxpSubdir: path.join('Support Files', 'UXP', 'plugins'),
    nativeThemeModes: ['darkest', 'dark']
  }
];

function getRunningProcesses(): Set<string> {
  const running = new Set<string>();
  if (process.platform !== 'win32') return running;
  try {
    const out = execFileSync(
      'tasklist',
      ['/FO', 'CSV', '/NH'],
      { encoding: 'utf-8', timeout: 4000, windowsHide: true }
    );
    for (const line of out.split(/\r?\n/)) {
      const match = line.match(/^"([^"]+)"/);
      if (match) {
        running.add(match[1].replace(/\.exe$/i, '').toLowerCase());
      }
    }
  } catch {
    // Non-fatal
  }
  return running;
}

function getFileVersion(exePath: string): { fileVersion: string | null; productVersion: string | null } {
  if (process.platform !== 'win32' || !fs.existsSync(exePath)) {
    return { fileVersion: null, productVersion: null };
  }
  try {
    const escaped = exePath.replace(/'/g, "''");
    const out = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `$v=(Get-Item -LiteralPath '${escaped}').VersionInfo; "$($v.FileVersion)|$($v.ProductVersion)"`
      ],
      { encoding: 'utf-8', timeout: 5000, windowsHide: true }
    ).trim();
    const [fv, pv] = out.split('|');
    const clean = (s?: string) => (s && s.trim() ? s.trim().split(' ')[0] : null);
    return { fileVersion: clean(fv), productVersion: clean(pv) };
  } catch {
    return { fileVersion: null, productVersion: null };
  }
}

function findAdobeInstallDir(spec: AppSpec, customPath?: string): { installPath: string; exePath: string } | null {
  const searchDirs: string[] = [];
  if (customPath && fs.existsSync(customPath)) {
    for (const rel of spec.exeRelativeCandidates) {
      const candidate = path.join(customPath, rel);
      if (fs.existsSync(candidate)) {
        return { installPath: customPath, exePath: candidate };
      }
    }
    if (fs.statSync(customPath).isFile() && customPath.toLowerCase().endsWith('.exe')) {
      return { installPath: path.dirname(customPath), exePath: customPath };
    }
  }

  const roots = [
    process.env.ProgramFiles ? path.join(process.env.ProgramFiles, 'Adobe') : 'C:\\Program Files\\Adobe',
    process.env['ProgramFiles(x86)'] ? path.join(process.env['ProgramFiles(x86)'], 'Adobe') : ''
  ].filter(Boolean);

  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    try {
      const dirs = fs
        .readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isDirectory() && spec.folderPattern.test(d.name))
        .map((d) => path.join(root, d.name))
        .sort()
        .reverse(); // Prefer latest year version
      searchDirs.push(...dirs);
    } catch {
      continue;
    }
  }

  for (const dir of searchDirs) {
    for (const rel of spec.exeRelativeCandidates) {
      const exe = path.join(dir, rel);
      if (fs.existsSync(exe)) {
        return { installPath: dir, exePath: exe };
      }
    }
  }

  return null;
}

function findPrefsPath(id: AdobeAppId, version: string | null): { prefsPath: string | null; readable: boolean } {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const major = version ? version.split('.')[0] : null;

  if (id === 'photoshop') {
    const base = path.join(appData, 'Adobe');
    if (fs.existsSync(base)) {
      try {
        const dirs = fs
          .readdirSync(base, { withFileTypes: true })
          .filter((d) => d.isDirectory() && /^Adobe Photoshop/i.test(d.name))
          .map((d) => d.name)
          .sort()
          .reverse();
        for (const d of dirs) {
          const settingsDir = path.join(base, d, `${d} Settings`);
          const uiPrefs = path.join(settingsDir, 'UIPrefs.psp');
          if (fs.existsSync(uiPrefs)) {
            return { prefsPath: uiPrefs, readable: true };
          }
        }
      } catch {
        return { prefsPath: null, readable: false };
      }
    }
    return { prefsPath: null, readable: false };
  }

  if (id === 'after-effects') {
    const aeBase = path.join(appData, 'Adobe', 'After Effects');
    if (fs.existsSync(aeBase)) {
      try {
        const verDirs = fs
          .readdirSync(aeBase, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .sort()
          .reverse();
        const preferred = major ? verDirs.find((d) => d.startsWith(major)) ?? verDirs[0] : verDirs[0];
        if (preferred) {
          const verPath = path.join(aeBase, preferred);
          const files = fs.readdirSync(verPath).filter((f) => /Prefs.*\.txt$/i.test(f));
          if (files.length > 0) {
            return { prefsPath: path.join(verPath, files[0]), readable: true };
          }
        }
      } catch {
        return { prefsPath: null, readable: false };
      }
    }
    return { prefsPath: null, readable: false };
  }

  // Premiere Pro
  const docsAdobe = path.join(os.homedir(), 'Documents', 'Adobe', 'Premiere Pro');
  if (fs.existsSync(docsAdobe)) {
    try {
      const verDirs = fs
        .readdirSync(docsAdobe, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse();
      if (verDirs[0]) {
        const verPath = path.join(docsAdobe, verDirs[0]);
        return { prefsPath: verPath, readable: true };
      }
    } catch {
      return { prefsPath: null, readable: false };
    }
  }
  return { prefsPath: null, readable: false };
}

function readDetectedAppearance(id: AdobeAppId, prefsPath: string | null): string | null {
  if (!prefsPath || !fs.existsSync(prefsPath)) return null;
  try {
    if (id === 'after-effects' && prefsPath.endsWith('.txt')) {
      const text = fs.readFileSync(prefsPath, 'utf-8');
      const match = text.match(/"Theme - Color[^"]*"\s*=\s*"?([^"\r\n]+)"?/i);
      if (match) return `Detected Pref Key: ${match[1].trim()}`;
      const bright = text.match(/"User Interface Max Lightness Percent"\s*=\s*"?([^"\r\n]+)"?/i);
      if (bright) return `UI Lightness: ${bright[1].trim()}%`;
    }
    return null;
  } catch {
    return null;
  }
}

export function detectAdobeApplications(
  customInstallPaths: Partial<Record<AdobeAppId, string>> = {}
): DetectedApp[] {
  const running = getRunningProcesses();

  return APP_SPECS.map((spec): DetectedApp => {
    const found = findAdobeInstallDir(spec, customInstallPaths[spec.id]);
    if (!found) {
      return {
        id: spec.id,
        name: spec.name,
        installed: false,
        version: null,
        productVersion: null,
        installPath: null,
        executablePath: null,
        isRunning: false,
        uxpSupported: false,
        uxpStatus: 'Not installed',
        uxpPath: null,
        nativeThemeModes: spec.nativeThemeModes,
        detectedAppearance: null,
        prefsPath: null,
        prefsReadable: false,
        experimentalAdapterPath: null,
        experimentalAdapterAvailable: false,
        experimentalAdapterName: null,
        availableFeatures: [],
        unsupportedFeatures: ['Application not installed on this system'],
        compatibilityStatus: 'unsupported',
        notes: ['Specify a custom installation path in Settings if installed in a non-standard directory.']
      };
    }

    const { fileVersion, productVersion } = getFileVersion(found.exePath);
    const effectiveVersion = productVersion || fileVersion;
    const isRunning = spec.processNames.some((p) => running.has(p.toLowerCase()));
    const uxpPathCandidate = path.join(found.installPath, spec.uxpSubdir);
    const hasUxpDir = fs.existsSync(uxpPathCandidate);
    const { prefsPath, readable } = findPrefsPath(spec.id, effectiveVersion);
    const detectedAppearance = readDetectedAppearance(spec.id, prefsPath);

    let uxpSupported = false;
    let uxpStatus = 'Unavailable';
    let experimentalAdapterPath: string | null = null;
    let experimentalAdapterAvailable = false;
    let experimentalAdapterName: string | null = null;
    let compatibilityStatus: DetectedApp['compatibilityStatus'] = 'partially_compatible';
    const availableFeatures: string[] = ['Theme Profile Management', 'Live Preview'];
    const unsupportedFeatures: string[] = [];
    const notes: string[] = [];

    if (spec.id === 'photoshop') {
      uxpSupported = hasUxpDir;
      uxpStatus = hasUxpDir ? 'Officially Supported' : 'UXP folder missing';
      if (hasUxpDir) availableFeatures.push('UXP Companion Panel Sync');
      availableFeatures.push('Native Theme Guide (Darkest/Dark/Light/Lightest)');

      const uiColorsPath = path.join(found.installPath, 'Required', 'UIColors.txt');
      if (fs.existsSync(uiColorsPath)) {
        experimentalAdapterPath = uiColorsPath;
        experimentalAdapterAvailable = true;
        experimentalAdapterName = 'Photoshop UIColors.txt Override (Opt-In Experimental)';
        availableFeatures.push('Opt-In Experimental UIColors.txt Adapter');
        notes.push('UIColors.txt detected. Modifying it requires Administrator elevation, auto-backup, and Photoshop restart.');
      }
      unsupportedFeatures.push('Live host UI recoloring without restart');
      compatibilityStatus = 'compatible';
    } else if (spec.id === 'premiere') {
      uxpSupported = hasUxpDir;
      uxpStatus = hasUxpDir ? 'Officially Supported' : 'UXP folder missing';
      if (hasUxpDir) availableFeatures.push('UXP Companion Panel Sync');
      availableFeatures.push('Native Appearance Preferences Guide');
      unsupportedFeatures.push('Arbitrary native host UI recoloring');
      notes.push('Adobe Premiere Pro uses Spectrum themes (Darkest/Dark/Light). Host UI colors are not exposed via plain-text config.');
      compatibilityStatus = 'partially_compatible';
    } else if (spec.id === 'after-effects') {
      const hasBetaUxp = effectiveVersion ? compareVersions(effectiveVersion, '27.1') >= 0 : false;
      uxpSupported = hasBetaUxp;
      uxpStatus = hasBetaUxp
        ? 'Public Beta Supported (27.1+)'
        : `Requires AE Beta 27.1+ (detected ${effectiveVersion || 'unknown'})`;
      unsupportedFeatures.push('Full native host UI recoloring');
      if (!hasBetaUxp) {
        unsupportedFeatures.push('Third-party UXP Panel (not GA on AE 26.0)');
        notes.push('Installed After Effects ships internal Adobe UXP panels only. Third-party UXP entered Public Beta in AE 27.1.');
        compatibilityStatus = 'not_tested';
      } else {
        availableFeatures.push('UXP Companion Panel Sync');
        compatibilityStatus = 'partially_compatible';
      }
    }

    return {
      id: spec.id,
      name: spec.name,
      installed: true,
      version: fileVersion,
      productVersion,
      installPath: found.installPath,
      executablePath: found.exePath,
      isRunning,
      uxpSupported,
      uxpStatus,
      uxpPath: hasUxpDir ? uxpPathCandidate : null,
      nativeThemeModes: spec.nativeThemeModes,
      detectedAppearance,
      prefsPath,
      prefsReadable: readable,
      experimentalAdapterPath,
      experimentalAdapterAvailable,
      experimentalAdapterName,
      availableFeatures,
      unsupportedFeatures,
      compatibilityStatus,
      notes
    };
  });
}
