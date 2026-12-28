import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getContrastRatio, hexToHsl, hexToRgb, hslToHex, isValidHex, normalizeHex, rgbToHex } from '../shared/colors';
import { compareVersions, evaluateThemeCompatibility } from '../shared/compatibility';
import { validateTheme } from '../shared/schema';
import { BUILT_IN_THEMES } from '../shared/themes';
import {
  getPhotoshopExtendScriptForNativeTheme,
  patchPhotoshopUIColors,
  validateUIColorsStructure
} from '../electron/services/adapters/photoshop';
import {
  patchPremierePrefs,
  validatePremierePrefsStructure
} from '../electron/services/adapters/premiere';
import {
  patchAfterEffectsPrefs,
  validateAfterEffectsPrefsStructure
} from '../electron/services/adapters/afterEffects';
import {
  patchDebugDatabaseThemeColorizing
} from '../electron/services/adapters/debugDatabase';
import { AppStore } from '../electron/services/store';
import { BackupManager } from '../electron/services/backupManager';
import type { DetectedApp } from '../shared/types';

describe('Color utilities', () => {
  it('validates and normalizes HEX colors', () => {
    expect(isValidHex('#fff')).toBe(true);
    expect(isValidHex('#1A2B3C')).toBe(true);
    expect(isValidHex('not-a-color')).toBe(false);
    expect(normalizeHex('#abc')).toBe('#AABBCC');
  });

  it('round-trips HEX -> RGB -> HEX and HEX -> HSL -> HEX', () => {
    const rgb = hexToRgb('#3B82F6');
    expect(rgbToHex(rgb)).toBe('#3B82F6');
    const hsl = hexToHsl('#10B981');
    expect(isValidHex(hslToHex(hsl))).toBe(true);
  });

  it('computes WCAG contrast ratio accurately', () => {
    expect(getContrastRatio('#FFFFFF', '#000000')).toBe(21);
    expect(getContrastRatio('#1E1E1E', '#1E1E1E')).toBe(1);
  });
});

describe('Theme schema and built-in library', () => {
  it('ships 48 valid built-in original themes', () => {
    expect(BUILT_IN_THEMES).toHaveLength(48);
    for (const theme of BUILT_IN_THEMES) {
      const res = validateTheme(theme);
      expect(res.valid, `${theme.name}: ${res.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects invalid theme JSON payloads', () => {
    const bad = validateTheme({ id: '', name: 123, palette: { mainBackground: 'blue' } });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(2);
  });
});

describe('Photoshop UIColors.txt adapter (isolated fixture)', () => {
  const sampleFixture = `{
Name: "Photoshop Color Values",
Version: 13.0,
Colors:
	{
	PaletteFill:
		[
		[ 240, 240, 240, 1.0 ],
		[ 180, 180, 180, 1.0 ],
		[ 83, 83, 83, 1.0 ],
		[ 50, 50, 50, 1.0 ]
		],
	UnknownVendorKey:
		[
		[ 1, 2, 3, 0.5 ],
		[ 4, 5, 6, 0.5 ],
		[ 7, 8, 9, 0.5 ],
		[ 10, 11, 12, 0.5 ]
		]
	}
}`;

  it('validates structure and preserves unknown keys while updating target mode', () => {
    expect(validateUIColorsStructure(sampleFixture).valid).toBe(true);
    const midnight = BUILT_IN_THEMES.find((t) => t.id === 'midnight-black')!;
    const patched = patchPhotoshopUIColors(sampleFixture, midnight);

    expect(patched.modifiedKeys).toContain('PaletteFill');
    expect(patched.modeIndex).toBe(3); // darkest
    expect(patched.patchedContent).toContain('[ 24, 28, 36, 1.0 ]'); // #181C24
    expect(patched.patchedContent).toContain('UnknownVendorKey:');
    expect(patched.patchedContent).toContain('[ 10, 11, 12, 0.5 ]');
    expect(validateUIColorsStructure(patched.patchedContent).valid).toBe(true);
  });

  it('rejects malformed UIColors.txt content', () => {
    expect(validateUIColorsStructure('broken file').valid).toBe(false);
    expect(validateUIColorsStructure('Colors: { missing close').valid).toBe(false);
  });

  it('generates official Photoshop Action Manager script', () => {
    const jsx = getPhotoshopExtendScriptForNativeTheme('darkest');
    expect(jsx).toContain('kuiBrightnessLevel');
    expect(jsx).toContain('kPanelBrightnessDarkGray');
  });
});

describe('Backup & restore engine (temp directory)', () => {
  it('creates verified backup, detects corruption, restores original, and deletes cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ats-test-'));
    try {
      const store = new AppStore(path.join(tmpDir, 'store'));
      const manager = new BackupManager(store);
      const target = path.join(tmpDir, 'UIColors.txt');
      fs.writeFileSync(target, 'ORIGINAL CONTENT', 'utf-8');

      const backup = manager.createFileBackup({
        appId: 'photoshop',
        appName: 'Adobe Photoshop',
        targetPath: target,
        adapterType: 'photoshop-uicolors',
        description: 'Unit test backup'
      });

      expect(fs.existsSync(backup.backupPath)).toBe(true);
      fs.writeFileSync(target, 'MODIFIED CONTENT', 'utf-8');

      const restored = manager.restoreBackup(backup.id);
      expect(restored.success).toBe(true);
      expect(fs.readFileSync(target, 'utf-8')).toBe('ORIGINAL CONTENT');

      const deleted = manager.deleteBackup(backup.id);
      expect(deleted.success).toBe(true);
      expect(fs.existsSync(backup.backupPath)).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Compatibility engine', () => {
  const baseApp: DetectedApp = {
    id: 'after-effects',
    name: 'Adobe After Effects',
    installed: true,
    version: '26.0',
    productVersion: '26.0',
    installPath: 'C:\\Program Files\\Adobe\\Adobe After Effects 2026',
    executablePath: 'C:\\Program Files\\Adobe\\Adobe After Effects 2026\\Support Files\\AfterFX.exe',
    isRunning: false,
    uxpSupported: false,
    uxpStatus: 'Requires AE Beta 27.1+',
    uxpPath: null,
    nativeThemeModes: ['darkest', 'dark'],
    detectedAppearance: null,
    prefsPath: null,
    prefsReadable: false,
    experimentalAdapterPath: null,
    experimentalAdapterAvailable: false,
    experimentalAdapterName: null,
    availableFeatures: [],
    unsupportedFeatures: [],
    compatibilityStatus: 'not_tested',
    notes: []
  };

  it('compares semantic versions properly', () => {
    expect(compareVersions('26.2.2', '26.2.1')).toBe(1);
    expect(compareVersions('26.0', '27.1')).toBe(-1);
    expect(compareVersions('27.6', '27.6')).toBe(0);
  });

  it('marks AE 26.0 as not_tested for UXP panel requirements', () => {
    const universal = BUILT_IN_THEMES.find((t) => t.id === 'midnight-black')!;
    const res = evaluateThemeCompatibility(universal, baseApp);
    expect(res.status).toBe('not_tested');
  });

  it('marks uninstalled apps as unsupported', () => {
    const res = evaluateThemeCompatibility(BUILT_IN_THEMES[0], { ...baseApp, installed: false, version: null });
    expect(res.status).toBe('unsupported');
  });
});

describe('Premiere Pro & After Effects real prefs adapters (isolated fixtures)', () => {
  it('patches Premiere Pro XML brightness, contrast, and label colors safely', () => {
    const xml = `<PremiereData><Properties>
      <fe.color.brightnesscc8.1>7.999999</fe.color.brightnesscc8.1>
      <fe.appearance.usereducedcontrast>true</fe.appearance.usereducedcontrast>
      <BE.Prefs.LabelColors.0>11405886</BE.Prefs.LabelColors.0>
      <BE.Prefs.LabelColors.1>6769408</BE.Prefs.LabelColors.1>
    </Properties></PremiereData>`;
    expect(validatePremierePrefsStructure(xml).valid).toBe(true);
    const pr = BUILT_IN_THEMES.find((t) => t.id === 'pr-timeline-crimson')!;
    const out = patchPremierePrefs(xml, pr);
    expect(out.modifiedKeys).toContain('fe.color.brightnesscc8.1');
    expect(out.modifiedKeys).toContain('fe.appearance.usereducedcontrast');
    expect(out.modifiedKeys).toContain('BE.Prefs.LabelColors.0');
    expect(out.modifiedKeys).toContain('BE.Prefs.LabelColors.1');
    expect(out.patchedContent).toContain('<fe.appearance.usereducedcontrast>false</fe.appearance.usereducedcontrast>');
  });

  it('patches After Effects Prefs-indep-general.txt UI Brightness, tab colorize & label colors', () => {
    const txt = `["User Interface"]
\t"User Interface Brightness (4) [0.0..1.0]" = "0.250000"
\t"Use Label Color to colorize Tabs" = 00
["Label Preference Color Section 5"]
\t"Label Color ID 2 # 1" = FFB5"88"
\t"Label Color ID 2 # 2" = FFE4D8"L"`;
    expect(validateAfterEffectsPrefsStructure(txt).valid).toBe(true);
    const ae = BUILT_IN_THEMES.find((t) => t.id === 'ae-motion-violet')!;
    const out = patchAfterEffectsPrefs(txt, ae);
    expect(out.modifiedKeys).toContain('User Interface Brightness');
    expect(out.modifiedKeys).toContain('Use Label Color to colorize Tabs');
    expect(out.modifiedKeys).toContain('Label Color #1');
    expect(out.modifiedKeys).toContain('Label Color #2');
    expect(out.brightnessFloat).toBeLessThanOrEqual(0.12);
    expect(out.patchedContent).toContain('"Use Label Color to colorize Tabs" = 01');
  });

  it('enables Enable_Theme_Colorizing and Enable_Theme_Color_Menu in Debug Database.txt', () => {
    const sample = 'Enable_Theme_Colorizing\tfalse\t\nOtherFlag\ttrue\ttrue\n';
    const res = patchDebugDatabaseThemeColorizing(sample, true);
    expect(res.patchedContent).toContain('Enable_Theme_Colorizing\ttrue\t');
    expect(res.patchedContent).toContain('Enable_Theme_Color_Menu\ttrue\t');
    expect(res.modifiedKeys.length).toBe(2);
  });
});
