import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hexToHsl, hslToRgb } from '../../../shared/colors';
import type { ThemeDefinition } from '../../../shared/types';

export function findAfterEffectsGeneralPrefsFile(): string | null {
  const base = path.join(os.homedir(), 'AppData', 'Roaming', 'Adobe', 'After Effects');
  if (!fs.existsSync(base)) return null;
  try {
    const verDirs = fs
      .readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const ver of verDirs) {
      const verPath = path.join(base, ver);
      const files = fs.readdirSync(verPath).filter((f) => /Prefs-indep-general\.txt$/i.test(f));
      if (files.length > 0) return path.join(verPath, files[0]);
    }
  } catch {
    return null;
  }
  return null;
}

export function findAfterEffectsMainPrefsFile(): string | null {
  const base = path.join(os.homedir(), 'AppData', 'Roaming', 'Adobe', 'After Effects');
  if (!fs.existsSync(base)) return null;
  try {
    const verDirs = fs
      .readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const ver of verDirs) {
      const verPath = path.join(base, ver);
      const files = fs.readdirSync(verPath).filter((f) => /^Adobe After Effects .* Prefs\.txt$/i.test(f));
      if (files.length > 0) return path.join(verPath, files[0]);
    }
  } catch {
    return null;
  }
  return null;
}

export interface AfterEffectsPatchResult {
  patchedContent: string;
  modifiedKeys: string[];
  brightnessFloat: number;
}

function rgbToHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase().padStart(2, '0');
}

/**
 * Pure, testable patcher for After Effects Prefs-indep-general.txt.
 * Updates UI Brightness, enables Label Color Tab Colorization, AND tints
 * all 16 Label Color IDs harmoniously around the chosen theme accent!
 */
export function patchAfterEffectsPrefs(
  originalContent: string,
  theme: ThemeDefinition
): AfterEffectsPatchResult {
  const lum = hexToHsl(theme.palette.mainBackground).l; // 0..100
  const raw =
    theme.nativeBaseMode === 'darkest'
      ? Math.min(0.12, Math.max(0.0, lum / 100))
      : theme.nativeBaseMode === 'dark'
      ? Math.min(0.35, Math.max(0.12, lum / 100))
      : Math.min(0.7, Math.max(0.35, lum / 100));
  const brightnessFloat = Number(raw.toFixed(6));

  let content = originalContent;
  const modifiedKeys: string[] = [];

  const brightRegex = /("User Interface Brightness \([^)]+\) \[0\.0\.\.1\.0\]"\s*=\s*")([^"]+)(")/i;
  if (brightRegex.test(content)) {
    content = content.replace(brightRegex, `$1${brightnessFloat.toFixed(6)}$3`);
    modifiedKeys.push('User Interface Brightness');
  }

  // Enable tab colorization by label color so theme accents are visibly reflected across AE tabs
  const tabRegex = /("Use Label Color to colorize Tabs"\s*=\s*)(00|01)/i;
  if (tabRegex.test(content)) {
    content = content.replace(tabRegex, `$101`);
    modifiedKeys.push('Use Label Color to colorize Tabs');
  }

  // Tint Label Color IDs 2 # 1..16 around the theme's accent hue
  const accentHsl = hexToHsl(theme.palette.accentColor);
  for (let i = 1; i <= 16; i++) {
    const labelRegex = new RegExp(`("Label Color ID 2 # ${i}"\\s*=\\s*)([^\\r\\n]+)`, 'i');
    if (!labelRegex.test(content)) continue;
    const hue = (accentHsl.h + (i - 8) * 14 + 360) % 360;
    const sat = Math.max(28, Math.min(92, accentHsl.s - (i % 3) * 10));
    const lit = Math.max(26, Math.min(68, 34 + (i % 4) * 9));
    const rgb = hslToRgb({ h: hue, s: sat, l: lit });
    const hexVal = `FF${rgbToHexByte(rgb.r)}${rgbToHexByte(rgb.g)}${rgbToHexByte(rgb.b)}`;
    content = content.replace(labelRegex, `$1${hexVal}`);
    modifiedKeys.push(`Label Color #${i}`);
  }

  return {
    patchedContent: content,
    modifiedKeys,
    brightnessFloat
  };
}

export function validateAfterEffectsPrefsStructure(content: string): { valid: boolean; reason?: string } {
  if (!content.includes('[') || !content.includes('=')) {
    return { valid: false, reason: 'File does not look like a valid After Effects preferences text file.' };
  }
  return { valid: true };
}
