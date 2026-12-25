# Adobe Theme Studio

**Adobe Theme Studio** is an independent, open-source Windows desktop application for managing Adobe Creative Cloud theme profiles, creating custom color palettes, syncing companion UXP panels, and performing safe, SHA-256 verified backups.

> **Disclaimer:** Adobe, Photoshop, Premiere Pro, After Effects, and Creative Cloud are trademarks of Adobe Inc. Adobe Theme Studio is an independent community project and is not affiliated with, endorsed by, or sponsored by Adobe.

---

## Features

- **Real Windows Application Detection** — Auto-detects installed versions, paths, running state, UXP support, preference paths, and custom installation directories for **Photoshop**, **Premiere Pro**, and **After Effects**.
- **Visual Theme Studio** — Edit 17 semantic color tokens with **HEX, RGB, and HSL** inputs, native color picker, **Undo/Redo**, **Reset**, **Before/After comparison**, and live WCAG contrast calculation.
- **Honest Scope Labels** — Every color token clearly distinguishes between:
  - `Native` (official Adobe theme setting)
  - `UXP Panel` (officially styled companion panel)
  - `Experimental` (opt-in Photoshop `UIColors.txt` adapter)
  - `Preview Only` (visual mockup only)
- **18 Original Built-In Themes (App-Specific)** — Dedicated preset tabs for **Photoshop** (6, incl. Cyber Cyan, Mint Pulse, Amber Gold, Electric Violet, Red & Obsidian, Midnight Navy + Red), **Premiere Pro** (4), **After Effects** (4), and **Universal** (4).
- **Companion UXP Panels** — Separate, host-specific UXP v5 panels for Photoshop, Premiere Pro, and After Effects (Beta 27.1+ only) with live sync over `127.0.0.1:47291` or independent custom colors.
- **Opt-In Experimental Photoshop Adapter** — Safely parses and patches **95 verified keys** in Photoshop 2026 `Required\UIColors.txt` (preserving unknown keys), validates structure before/after writing, requires explicit confirmation, and creates verified backups first.
- **Mandatory Backup & Restore Engine** — Timestamped SHA-256 verified backups, one-click restore, restore all original, delete with confirmation, and operation logs.
- **Compatibility Engine** — Evaluates every theme against real installed app versions (`Compatible`, `Partially Compatible`, `Not Tested`, `Unsupported`).
- **Offline First** — Works completely offline for editing, presets, backups, and local UXP sync.

---

## Supported Adobe Applications & Limitations

| Application | Tested Version | Native Modes | UXP Panel | Host UI Color Override |
| :--- | :--- | :--- | :--- | :--- |
| **Adobe Photoshop 2026** | `27.6` | Darkest / Dark / Light / Lightest (incl. `.jsx` script) | Supported | Opt-in experimental `UIColors.txt` (Admin + Backup + Restart) |
| **Adobe Premiere Pro 2026** | `26.2.2` | Darkest / Dark / Light (Preferences) | Supported | Unsupported (no public API/file) |
| **Adobe After Effects 2026** | `26.0` | Darkest / Dark (Brightness slider) | Requires AE Beta `27.1+` | Unsupported |

See [docs/FEASIBILITY_REPORT.md](docs/FEASIBILITY_REPORT.md) for the complete technical breakdown.

---

## Safety Guarantees

Adobe Theme Studio **never**:
- Patches Adobe executables (`.exe` / `.dll`)
- Injects code or DLLs into Adobe processes
- Modifies process memory
- Bypasses Adobe licensing or security
- Overwrites unknown configuration keys

---

## Download & Install (Windows `.exe`)

Download the latest release from the [GitHub Releases](https://github.com/rohitmarathe550/ADOBE-THEME-STUDIO/releases) page:

- **`AdobeThemeStudio-Setup-2.0.0-x64.exe`** — Full Windows Setup Wizard (choose any install folder, creates Desktop & Start Menu shortcuts).
- **`AdobeThemeStudio-Portable-2.0.0-x64.exe`** — Portable executable (run directly, no installation required).

> **Tip for Photoshop `UIColors.txt` overrides:** Right-click the installed **Adobe Theme Studio** shortcut and select **Run as administrator** so it can write to `Program Files\Adobe\...` after creating a verified backup.

---

## Development Setup

```bash
npm install
npm run typecheck
npm test
npm run build
npm start
```

### Build Windows Installer & Portable Executable

```bash
npm run dist:win
```

Output artifacts are generated inside `release/`.

---

## UXP Companion Panels

Load any panel folder inside `uxp-panels/` using the **Adobe UXP Developer Tool**:
- `uxp-panels/photoshop/`
- `uxp-panels/premiere-pro/`
- `uxp-panels/after-effects/` *(requires After Effects Beta 27.1+)*

Detailed setup: [docs/UXP_SETUP.md](docs/UXP_SETUP.md).

---

## Documentation

- [Technical Feasibility Report](docs/FEASIBILITY_REPORT.md)
- [Theme JSON Schema Guide](docs/THEME_SCHEMA.md)
- [UXP Companion Panel Setup](docs/UXP_SETUP.md)
- [Manual Testing Checklist](docs/MANUAL_TESTING.md)

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).  
Licensed under the **MIT License** — see [LICENSE](LICENSE).
