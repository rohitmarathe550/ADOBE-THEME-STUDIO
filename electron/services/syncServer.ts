import http from 'node:http';
import type { AdobeAppId, ThemeDefinition } from '../../shared/types';
import type { AppStore } from './store';

export class ThemeSyncServer {
  private server: http.Server | null = null;
  private port = 47291;
  private recentClients = new Map<string, number>();

  constructor(private readonly store: AppStore) {}

  isRunning(): boolean {
    return this.server !== null;
  }

  getUrl(): string {
    return `http://127.0.0.1:${this.port}`;
  }

  getActiveClientCount(): number {
    const cutoff = Date.now() - 30_000;
    for (const [key, ts] of this.recentClients.entries()) {
      if (ts < cutoff) this.recentClients.delete(key);
    }
    return this.recentClients.size;
  }

  start(port: number): Promise<void> {
    this.port = port;
    if (this.server) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        const reqUrl = new URL(req.url || '/', this.getUrl());
        const clientTag = reqUrl.searchParams.get('client');
        if (clientTag) {
          this.recentClients.set(clientTag, Date.now());
        }

        if (reqUrl.pathname === '/health') {
          res.writeHead(200);
          res.end(
            JSON.stringify({
              ok: true,
              service: 'adobe-theme-studio-sync',
              version: '1.0.0',
              timestamp: new Date().toISOString()
            })
          );
          return;
        }

        if (reqUrl.pathname === '/themes') {
          const themes = this.store.getThemes();
          res.writeHead(200);
          res.end(JSON.stringify({ count: themes.length, themes }));
          return;
        }

        if (reqUrl.pathname === '/active-theme') {
          const appId = (reqUrl.searchParams.get('app') || 'photoshop') as AdobeAppId;
          const settings = this.store.getSettings();
          const themeId = settings.activeThemeIdByApp[appId] || settings.recentThemeIds[0];
          const theme: ThemeDefinition | undefined =
            this.store.getThemes().find((t) => t.id === themeId) || this.store.getThemes()[0];

          res.writeHead(200);
          res.end(
            JSON.stringify({
              appId,
              theme,
              syncedAt: new Date().toISOString()
            })
          );
          return;
        }

        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Not found' }));
      });

      srv.on('error', (err) => {
        this.store.addLog('error', 'sync', `Sync server failed on port ${port}`, err.message);
        reject(err);
      });

      srv.listen(port, '127.0.0.1', () => {
        this.server = srv;
        this.store.addLog('info', 'sync', `Local UXP sync server listening at ${this.getUrl()}`);
        resolve();
      });
    });
  }

  stop(): Promise<void> {
    if (!this.server) return Promise.resolve();
    return new Promise((resolve) => {
      this.server?.close(() => {
        this.server = null;
        this.recentClients.clear();
        this.store.addLog('info', 'sync', 'Local UXP sync server stopped.');
        resolve();
      });
    });
  }
}
