# Changelog

All notable changes to Adobe Theme Studio are documented in this file.

## [2.0.0] - 2026-12-25
### Added
- **Windows `.exe` Installer (NSIS)** — Full setup wizard with custom installation directory selection, Start Menu shortcut, and Desktop shortcut.
- **Portable `.exe` Build** — Zero-install single executable for direct local execution.
- **95-Key Photoshop 2026 `UIColors.txt` Engine** — Upgraded from 7 keys to 95 verified keys covering canvas, panels, tabs, white text, rulers, active icons, dividers, button/input strokes, selected layers, scrollbars, and focus rings.
- **Quick Background & UI Accent Swatches** — 1-click custom background colors (beyond default grey/black) and vivid UI accent color pickers inside Theme Studio.
- **18 App-Specific Built-In Presets** — Separate tabs in Theme Library for **Photoshop** (6), **Premiere Pro** (4), **After Effects** (4), and **Universal** (4).
- **Redesigned Black + Grey Gradient + Red UI & Custom SVG Logo**.
- **Pre-write permission check** before backup creation to avoid duplicate backups when not running as Administrator.
- **100% Local & Offline (24×7)** — Zero external network dependencies.

## [1.0.0] - 2026-12-25
### Added
- Initial Electron + React + TypeScript desktop app with 9 navigation sections.
- Real Windows Adobe detection, UXP companion panels, localhost sync server, backup & restore manager, compatibility engine, and unit test suite.
