import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hexToHsl } from '../../../shared/colors';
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

export interface AfterEffectsPatchResult {
  patchedContent: string;
  modifiedKeys: string[];
  brightnessFloat: number;
}

/**
 * Pure, testable patcher for After Effects Prefs-indep-general.txt.
 * Updates only documented appearance keys while preserving all other lines intact.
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
