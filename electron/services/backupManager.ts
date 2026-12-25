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

    const id = crypto.randomUUID();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeName = path.basename(params.targetPath).replace(/[^a-zA-Z0-9._-]/g, '_');
    const backupFileName = `${params.appId}_${stamp}_${safeName}.bak`;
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
      description: params.description,
      originalChecksum,
      createdAt: new Date().toISOString(),
      status: 'active',
      metadata: params.metadata
    };

    this.store.addBackup(entry);
    this.store.addLog('success', 'backup', `Created verified backup for ${params.appName}`, backupPath);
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
        message: 'Backup file is missing on disk.',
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
      this.store.addLog('success', 'backup', `Restored backup for ${entry.appName}`, entry.targetPath);
      return { success: true, message: `Successfully restored ${path.basename(entry.targetPath)} for ${entry.appName}.` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.store.addLog('error', 'backup', `Failed to restore backup for ${entry.appName}`, msg);
      return {
        success: false,
        message: 'Restore failed. If the file is inside Program Files, try running Adobe Theme Studio as Administrator.',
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
