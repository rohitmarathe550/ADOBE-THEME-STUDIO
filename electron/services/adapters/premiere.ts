import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hexToHsl, hexToRgb, hslToRgb } from '../../../shared/colors';
import type { ThemeDefinition } from '../../../shared/types';

export function findPremierePrefsFile(): string | null {
  const docs = path.join(os.homedir(), 'Documents', 'Adobe', 'Premiere Pro');
  if (!fs.existsSync(docs)) return null;
  try {
    const verDirs = fs
      .readdirSync(docs, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const ver of verDirs) {
      const verPath = path.join(docs, ver);
      const profiles = fs
        .readdirSync(verPath, { withFileTypes: true })
        .filter((d) => d.isDirectory() && /^Profile-/i.test(d.name))
        .map((d) => d.name);
      for (const prof of profiles) {
        const candidate = path.join(verPath, prof, 'Adobe Premiere Pro Prefs');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface PremierePatchResult {
  patchedContent: string;
  modifiedKeys: string[];
  brightnessValue: number;
  reducedContrast: boolean;
}

/**
 * Pure, testable patcher for Premiere Pro's XML preferences file.
 * Modifies only known appearance keys; preserves everything else byte-for-byte.
 */
export function patchPremierePrefs(
  originalContent: string,
  theme: ThemeDefinition
): PremierePatchResult {
  const lum = hexToHsl(theme.palette.mainBackground).l; // 0..100
  // Premiere brightnesscc8.1 ranges from ~0 (darkest) to ~100 (brightest)
  const brightnessValue =
    theme.nativeBaseMode === 'darkest'
      ? Math.max(0, Math.min(20, lum))
      : theme.nativeBaseMode === 'dark'
      ? Math.max(15, Math.min(45, lum + 10))
      : theme.nativeBaseMode === 'light'
      ? Math.max(60, Math.min(85, lum))
      : Math.max(85, Math.min(100, lum));

  const reducedContrast = theme.category === 'minimal';
  const modifiedKeys: string[] = [];
  let content = originalContent;

  const brightRegex = /(<fe\.color\.brightnesscc8\.1>)([^<]+)(<\/fe\.color\.brightnesscc8\.1>)/i;
  if (brightRegex.test(content)) {
    content = content.replace(brightRegex, `$1${brightnessValue.toFixed(6)}$3`);
    modifiedKeys.push('fe.color.brightnesscc8.1');
  }

  const contrastRegex = /(<fe\.appearance\.usereducedcontrast>)(true|false)(<\/fe\.appearance\.usereducedcontrast>)/i;
  if (contrastRegex.test(content)) {
    content = content.replace(contrastRegex, `$1${reducedContrast ? 'true' : 'false'}$3`);
    modifiedKeys.push('fe.appearance.usereducedcontrast');
  }

  // Generate 16 harmonious timeline clip label colors tinted around theme accent (Windows BGR COLORREF int)
  const accentHsl = hexToHsl(theme.palette.accentColor);
  for (let i = 0; i < 16; i++) {
    const labelRegex = new RegExp(`(<BE\\.Prefs\\.LabelColors\\.${i}>)(\\d+)(<\\/BE\\.Prefs\\.LabelColors\\.${i}>)`);
    if (!labelRegex.test(content)) continue;
    const hueOffset = (i - 8) * 14;
    const sat = Math.max(25, Math.min(92, accentHsl.s - (i % 3) * 12));
    const lit = Math.max(24, Math.min(68, 34 + (i % 4) * 10));
    const rgb = hslToRgb({ h: (accentHsl.h + hueOffset + 360) % 360, s: sat, l: lit });
    const bgrInt = (rgb.b << 16) | (rgb.g << 8) | rgb.r;
    content = content.replace(labelRegex, `$1${bgrInt}$3`);
    modifiedKeys.push(`BE.Prefs.LabelColors.${i}`);
  }

  return {
    patchedContent: content,
    modifiedKeys,
    brightnessValue,
    reducedContrast
  };
}

export function validatePremierePrefsStructure(content: string): { valid: boolean; reason?: string } {
  if (!content.includes('<PremiereData') && !content.includes('<Properties')) {
    return { valid: false, reason: 'File does not look like a valid Adobe Premiere Pro Prefs XML.' };
  }
  return { valid: true };
}
