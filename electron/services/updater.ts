import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { compareVersions } from '../../shared/compatibility';

const GITHUB_REPO = 'rohitmarathe550/ADOBE-THEME-STUDIO';

export interface UpdateCheckResult {
  supported: boolean;
  currentVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  releaseUrl: string | null;
  downloadUrl: string | null;
  assetName: string | null;
  releaseNotes: string;
  error?: string;
}

function cleanVersion(tag: string): string {
  return tag.trim().replace(/^v/i, '');
}

export async function checkForAppUpdates(currentVersion: string): Promise<UpdateCheckResult> {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Adobe-Theme-Studio-Updater'
      },
      signal: AbortSignal.timeout(8000)
    });

    if (!res.ok) {
      return {
        supported: true,
        currentVersion,
        latestVersion: null,
        updateAvailable: false,
        releaseUrl: null,
        downloadUrl: null,
        assetName: null,
        releaseNotes: '',
        error: `GitHub API returned HTTP ${res.status}`
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      body?: string;
      assets?: Array<{ name: string; browser_download_url: string }>;
    };

    const latestRaw = data.tag_name || '';
    const latestVersion = cleanVersion(latestRaw);
    const updateAvailable = latestVersion
      ? compareVersions(latestVersion, cleanVersion(currentVersion)) > 0
      : false;

    const setupAsset = (data.assets || []).find(
      (a) => /Setup-.*\.exe$/i.test(a.name)
    );

    return {
      supported: true,
      currentVersion,
      latestVersion: latestVersion || null,
      updateAvailable,
      releaseUrl: data.html_url || null,
      downloadUrl: setupAsset?.browser_download_url || null,
      assetName: setupAsset?.name || null,
      releaseNotes: data.body || ''
    };
  } catch (err) {
    return {
      supported: true,
      currentVersion,
      latestVersion: null,
      updateAvailable: false,
      releaseUrl: null,
      downloadUrl: null,
      assetName: null,
      releaseNotes: '',
      error: err instanceof Error ? err.message : 'Offline or unable to reach GitHub.'
    };
  }
}

export async function downloadAndLaunchInstaller(params: {
  downloadUrl: string;
  assetName: string;
  onProgress?: (percent: number) => void;
}): Promise<{ success: boolean; filePath?: string; message: string }> {
  const safeName = params.assetName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const destPath = path.join(os.tmpdir(), safeName);

  try {
    const res = await fetch(params.downloadUrl, {
      headers: { 'User-Agent': 'Adobe-Theme-Studio-Updater' }
    });
    if (!res.ok || !res.body) {
      return { success: false, message: `Download failed (HTTP ${res.status}).` };
    }

    const total = Number(res.headers.get('content-length') || 0);
    const writer = fs.createWriteStream(destPath);
    const reader = res.body.getReader();
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        writer.write(Buffer.from(value));
        received += value.length;
        if (total > 0 && params.onProgress) {
          params.onProgress(Math.min(100, Math.round((received / total) * 100)));
        }
      }
    }

    await new Promise<void>((resolve, reject) => {
      writer.end(() => resolve());
      writer.on('error', reject);
    });

    // Launch NSIS installer with /S silent upgrade + relaunch automatically
    const child = spawn(destPath, ['/S'], {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();

    return {
      success: true,
      filePath: destPath,
      message: 'Update downloaded! Installing update and restarting...'
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to download update.'
    };
  }
}
