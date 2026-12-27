import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AdobeAppId, BackupEntry } from '../../shared/types';
import type { AppStore } from './store';

export function sha256File(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function sha256Text(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf-8').digest('hex');
}

export class BackupManager {
  constructor(private readonly store: AppStore) {}

  /**
   * Ensures EXACTLY ONE untouched original backup is kept per Adobe app
   * (1 Photoshop, 1 Premiere Pro, 1 After Effects — never duplicates).
   */
  createFileBackup(params: {
    appId: AdobeAppId;
    appName: string;
    targetPath: string;
    adapterType: BackupEntry['adapterType'];
    description: string;
    metadata?: Record<string, string>;
  }): BackupEntry {
    if (!fs.existsSync(params.targetPath)) {
      throw new Error(`Target file not found for backup: ${params.targetPath}`);
    }

    // Check if an original backup already exists for this exact app + target path
    const existing = this.store
      .getBackups()
      .find(
        (b) =>
          b.appId === params.appId &&
          b.adapterType === params.adapterType &&
          fs.existsSync(b.backupPath)
      );

    if (existing) {
      this.store.addLog(
        'info',
        'backup',
        `Keeping existing single original backup for ${params.appName} (no duplicate created).`,
        existing.backupPath
      );
      return existing;
    }

    const id = crypto.randomUUID();
    const safeName = path.basename(params.targetPath).replace(/[^a-zA-Z0-9._-]/g, '_');
    const backupFileName = `${params.appId}_ORIGINAL_${safeName}.bak`;
    const backupPath = path.join(this.store.getBackupDir(), backupFileName);

    fs.copyFileSync(params.targetPath, backupPath);
    const originalChecksum = sha256File(params.targetPath);
    const backupChecksum = sha256File(backupPath);

    if (originalChecksum !== backupChecksum) {
      fs.unlinkSync(backupPath);
      throw new Error('Backup integrity check failed (SHA-256 mismatch). Aborting modification.');
    }

    const entry: BackupEntry = {
      id,
      appId: params.appId,
      appName: params.appName,
      targetPath: params.targetPath,
      backupPath,
      adapterType: params.adapterType,
      description: `Original Default Backup — ${params.appName}`,
      originalChecksum,
      createdAt: new Date().toISOString(),
      status: 'active',
      metadata: params.metadata
    };

    // Prune any legacy duplicate records for the same app/adapter
    const duplicates = this.store
      .getBackups()
      .filter((b) => b.appId === params.appId && b.adapterType === params.adapterType);
    for (const dup of duplicates) {
      try {
        if (fs.existsSync(dup.backupPath)) fs.unlinkSync(dup.backupPath);
      } catch {
        // non-fatal
      }
      this.store.deleteBackupRecord(dup.id);
    }

    this.store.addBackup(entry);
    this.store.addLog('success', 'backup', `Saved single original backup for ${params.appName}`, backupPath);
    return entry;
  }

  restoreBackup(backupId: string): { success: boolean; message: string; error?: string } {
    const entry = this.store.getBackups().find((b) => b.id === backupId);
    if (!entry) {
      return { success: false, message: 'Backup not found.', error: 'Invalid backup ID.' };
    }

    if (!fs.existsSync(entry.backupPath)) {
      this.store.updateBackup(backupId, { status: 'failed' });
      return {
        success: false,
        message: 'Original backup file is missing on disk.',
        error: `Missing file: ${entry.backupPath}`
      };
    }

    try {
      const backupChecksum = sha256File(entry.backupPath);
      if (backupChecksum !== entry.originalChecksum) {
        return {
          success: false,
          message: 'Backup integrity verification failed.',
          error: 'SHA-256 checksum does not match original backup record.'
        };
      }

      fs.copyFileSync(entry.backupPath, entry.targetPath);
      const restoredChecksum = sha256File(entry.targetPath);

      if (restoredChecksum !== entry.originalChecksum) {
        throw new Error('Restored file checksum mismatch.');
      }

      this.store.updateBackup(backupId, {
        status: 'restored',
        restoredAt: new Date().toISOString()
      });
      this.store.addLog('success', 'backup', `Reverted ${entry.appName} to original default theme`, entry.targetPath);
      return {
        success: true,
        message: `Reverted ${entry.appName} to original default (${path.basename(entry.targetPath)}). Restart ${entry.appName} to see it!`
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.store.addLog('error', 'backup', `Failed to restore backup for ${entry.appName}`, msg);
      return {
        success: false,
        message: 'Restore failed. Unlock Photoshop write access in Settings/Theme Studio first if permission is denied.',
        error: msg
      };
    }
  }

  deleteBackup(backupId: string): { success: boolean; message: string } {
    const entry = this.store.getBackups().find((b) => b.id === backupId);
    if (!entry) return { success: false, message: 'Backup record not found.' };

    try {
      if (fs.existsSync(entry.backupPath)) {
        fs.unlinkSync(entry.backupPath);
      }
      this.store.deleteBackupRecord(backupId);
      this.store.addLog('info', 'backup', `Deleted backup record for ${entry.appName}`, entry.backupPath);
      return { success: true, message: 'Backup deleted.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, message: `Failed to delete backup: ${msg}` };
    }
  }
}
