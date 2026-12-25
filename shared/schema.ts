import { isValidHex } from './colors';
import type { AdobeAppId, NativeThemeMode, ThemeDefinition, ThemePalette } from './types';

export const THEME_SCHEMA_VERSION = '1.0.0';

const REQUIRED_PALETTE_KEYS: Array<keyof ThemePalette> = [
  'mainBackground',
  'secondaryBackground',
  'panelBackground',
  'toolbarBackground',
  'sidebarBackground',
  'textColor',
  'secondaryTextColor',
  'accentColor',
  'selectionColor',
  'highlightColor',
  'borderColor',
  'buttonBackground',
  'buttonText',
  'hoverColor',
  'activeColor',
  'inputBackground',
  'scrollbarColor'
];

const VALID_APPS: AdobeAppId[] = ['photoshop', 'premiere', 'after-effects'];
const VALID_NATIVE_MODES: NativeThemeMode[] = ['darkest', 'dark', 'light', 'lightest'];

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateTheme(input: unknown): ValidationResult {
  const errors: string[] = [];

  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Theme must be a valid JSON object.'] };
  }

  const obj = input as Partial<ThemeDefinition>;

  if (!obj.id || typeof obj.id !== 'string' || !obj.id.trim()) {
    errors.push('Missing or invalid "id" string.');
  }
  if (!obj.name || typeof obj.name !== 'string' || !obj.name.trim()) {
    errors.push('Missing or invalid "name" string.');
  }
  if (!obj.version || typeof obj.version !== 'string') {
    errors.push('Missing or invalid "version" string.');
  }
  if (!obj.nativeBaseMode || !VALID_NATIVE_MODES.includes(obj.nativeBaseMode)) {
    errors.push(`"nativeBaseMode" must be one of: ${VALID_NATIVE_MODES.join(', ')}.`);
  }
  if (!Array.isArray(obj.supportedApps) || obj.supportedApps.length === 0) {
    errors.push('"supportedApps" must be a non-empty array.');
  } else {
    for (const app of obj.supportedApps) {
      if (!VALID_APPS.includes(app)) {
        errors.push(`Unsupported app identifier: "${String(app)}".`);
      }
    }
  }

  if (!obj.palette || typeof obj.palette !== 'object') {
    errors.push('Missing "palette" object.');
  } else {
    for (const key of REQUIRED_PALETTE_KEYS) {
      const val = (obj.palette as unknown as Record<string, unknown>)[key];
      if (typeof val !== 'string' || !isValidHex(val)) {
        errors.push(`Palette key "${key}" must be a valid HEX color (got "${String(val)}").`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
