import type { AdobeAppId, CompatibilityStatus, DetectedApp, ThemeDefinition } from './types';

export function compareVersions(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .split(/[^0-9]+/)
      .filter(Boolean)
      .map((n) => parseInt(n, 10));
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export interface EvaluatedCompatibility {
  appId: AdobeAppId;
  status: CompatibilityStatus;
  reason: string;
  supportedFeatures: string[];
  unsupportedFeatures: string[];
}

export function evaluateThemeCompatibility(
  theme: ThemeDefinition,
  app: DetectedApp
): EvaluatedCompatibility {
  if (!app.installed || !app.version) {
    return {
      appId: app.id,
      status: 'unsupported',
      reason: `${app.name} is not installed on this machine.`,
      supportedFeatures: [],
      unsupportedFeatures: ['Application not detected']
    };
  }

  const rule = theme.compatibility.find((r) => r.appId === app.id);
  if (!rule || !theme.supportedApps.includes(app.id)) {
    return {
      appId: app.id,
      status: 'unsupported',
      reason: `${theme.name} does not declare support for ${app.name}.`,
      supportedFeatures: [],
      unsupportedFeatures: ['Theme does not target this application']
    };
  }

  if (compareVersions(app.version, rule.minVersion) < 0) {
    return {
      appId: app.id,
      status: 'unsupported',
      reason: `Installed version ${app.version} is below minimum required ${rule.minVersion}.`,
      supportedFeatures: [],
      unsupportedFeatures: [`Requires ${app.name} ${rule.minVersion} or newer`]
    };
  }

  // After Effects 26.0 specifically lacks GA third-party UXP support
  if (app.id === 'after-effects' && compareVersions(app.version, '27.1') < 0) {
    return {
      appId: app.id,
      status: 'not_tested',
      reason: `Installed AE ${app.version} does not have public beta UXP plugin support (requires AE Beta 27.1+). Theme editing, preview, and backup remain available.`,
      supportedFeatures: ['Theme Editor', 'JSON Export', 'Live Preview'],
      unsupportedFeatures: ['Third-party UXP Panel (requires AE Beta 27.1+)', 'Full Host UI Recoloring']
    };
  }

  if (rule.maxTestedVersion && compareVersions(app.version, rule.maxTestedVersion) > 0) {
    return {
      appId: app.id,
      status: 'not_tested',
      reason: `Installed version ${app.version} is newer than max tested version ${rule.maxTestedVersion}.`,
      supportedFeatures: rule.supportedFeatures,
      unsupportedFeatures: rule.unsupportedFeatures
    };
  }

  return {
    appId: app.id,
    status: rule.status,
    reason:
      rule.status === 'compatible'
        ? `Compatible with ${app.name} ${app.version}.`
        : `Partially compatible with ${app.name} ${app.version}. Some host UI properties are preview-only or experimental.`,
    supportedFeatures: rule.supportedFeatures,
    unsupportedFeatures: rule.unsupportedFeatures
  };
}
