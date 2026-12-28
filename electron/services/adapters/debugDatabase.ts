import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function findDebugDatabaseFile(appName: 'Premiere Pro' | 'After Effects'): string | null {
  const base = path.join(os.homedir(), 'AppData', 'Roaming', 'Adobe', appName);
  if (!fs.existsSync(base)) return null;
  try {
    const verDirs = fs
      .readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const ver of verDirs) {
      const candidate = path.join(base, ver, 'Debug Database.txt');
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Pure, testable patcher for Adobe Debug Database.txt.
 * Enables Enable_Theme_Colorizing & Enable_Theme_Color_Menu so Adobe unlocks
 * the hidden Appearance -> Change Color accent picker (replacing default blue UI).
 */
export function patchDebugDatabaseThemeColorizing(
  originalContent: string,
  enable = true
): { patchedContent: string; modifiedKeys: string[] } {
  const val = enable ? 'true' : 'false';
  const eol = originalContent.includes('\r\n') ? '\r\n' : '\n';
  let content = originalContent;
  const modifiedKeys: string[] = [];

  for (const key of ['Enable_Theme_Colorizing', 'Enable_Theme_Color_Menu']) {
    const regex = new RegExp(`^(${key}\\t)(true|false)(\\t.*)?$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `$1${val}$3`);
      modifiedKeys.push(key);
    } else if (enable) {
      const suffix = content.endsWith('\n') ? '' : eol;
      content = `${content}${suffix}${key}\t${val}\t${eol}`;
      modifiedKeys.push(`${key} (added)`);
    }
  }

  return { patchedContent: content, modifiedKeys };
}
