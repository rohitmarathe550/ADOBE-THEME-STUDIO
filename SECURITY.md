# Security Policy

## Reporting a Vulnerability
Please report security issues privately via GitHub Security Advisories or by contacting the maintainers directly before opening a public issue.

## Security Design Notes
- Electron renderer runs with `contextIsolation: true` and `nodeIntegration: false`.
- The optional UXP sync server binds strictly to `127.0.0.1` (loopback only).
- Backups are verified with SHA-256 checksums before restore.
- No telemetry, analytics, or external cloud calls are made.
