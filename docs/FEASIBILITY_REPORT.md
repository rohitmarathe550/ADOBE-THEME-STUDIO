# Adobe Theme Studio — Technical Feasibility Report

**Date:** 2026-12-25  
**Environment:** Windows (inspected locally)  
**Status:** Phase 1 Complete — Awaiting Architecture & Scope Confirmation

---

## 1. Detected System & Developer Environment

| Component | Status | Details |
| :--- | :--- | :--- |
| Node.js | Installed | `v26.15.1` (`E:\EditingTools\nodejs\node.exe`) |
| npm | Installed | `11.21.3` (`E:\EditingTools\nodejs\npm.ps1`) |
| Git | Installed | `2.56.1.windows.2` (`E:\EditingTools\git\cmd\git.exe`) |
| Microsoft Edge WebView2 | Installed | `159.0.4402.78` |
| .NET | Installed | `C:\Program Files\dotnet\dotnet.exe` |
| winget | Installed | Available |
| Rust (`rustc` / `cargo`) | **Not Installed** | Required if choosing Tauri 2 |
| MSVC C++ Build Tools (`cl.exe`) | **Not Installed** | Required if choosing Tauri 2 |
| `pnpm` | Not Installed | `npm` is available |
| GitHub CLI (`gh`) | Not Installed | Standard `git` push or `gh` install possible later |

---

## 2. Detected Adobe Creative Cloud Applications

All three target applications were detected under `C:\Program Files\Adobe\`:

| Application | Installed Version | Install Path | Internal UXP Directory |
| :--- | :--- | :--- | :--- |
| **Adobe Premiere Pro 2026** | `26.2.2` (`26.2.2.3`) | `C:\Program Files\Adobe\Adobe Premiere Pro 2026\Adobe Premiere Pro.exe` | `UXP\plugins` (`dvauxphost.dll`, `dvauxpui.dll`) |
| **Adobe After Effects 2026** | `26.0` | `C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\AfterFX.exe` | `Support Files\UXP\plugins` (`dvauxphost.dll`, `dvauxpui.dll`) |
| **Adobe Photoshop 2026** | `27.6` (`20260422.r.11`) | `C:\Program Files\Adobe\Adobe Photoshop 2026\Photoshop.exe` | `Required\UXP` (`dvauxphost.dll`, `dvauxpui.dll`) |

> **Sandbox note:** During automated inspection, read access to `%APPDATA%\Adobe` and `%USERPROFILE%\Documents\Adobe` was restricted by the tool sandbox. When Adobe Theme Studio runs as a normal Windows desktop app, it has standard user access to read/backup/write preference files.

---

## 3. Official vs. Experimental vs. Unsupported Capabilities

Adobe does **not** provide an official API to arbitrarily recolor the entire native host interface (toolbars, timelines, menus, panels) across all three apps. Each app has a different architecture:

### A. Adobe Photoshop 2026 (`27.6`)

| Capability | Classification | Notes |
| :--- | :--- | :--- |
| Switch native theme (`Darkest`, `Dark`, `Light`, `Lightest`) | **Officially Supported** | via Photoshop Preferences & Action Manager (`kuiBrightnessLevel`: `kPanelBrightnessDarkGray`, `kPanelBrightnessMediumGray`, `kPanelBrightnessLightGray`, `kPanelBrightnessOriginal`) |
| Custom UXP Companion Panel theming | **Officially Supported** | Full UXP support; CSS host vars (`--uxp-host-background-color`, `--uxp-host-text-color`, etc.), `prefers-color-scheme`, and Spectrum UI |
| `Required\UIColors.txt` custom RGBA UI overrides | **Experimental / Advanced** | **Verified present** at `C:\Program Files\Adobe\Adobe Photoshop 2026\Required\UIColors.txt` (`38,673 bytes`, schema `Version: 13.0`). Stores RGBA values for all 4 theme modes. Editing requires **Administrator elevation** (since it lives inside `Program Files`), automatic backup, restart, and may be overwritten by Adobe updates. |

### B. Adobe Premiere Pro 2026 (`26.2.2`)

| Capability | Classification | Notes |
| :--- | :--- | :--- |
| Native Theme modes (`Darkest`, `Dark`, `Light`, High Contrast) + Brightness slider | **Officially Supported** | Managed in `Edit > Preferences > Appearance` (Spectrum UI) |
| Custom UXP Companion Panel theming | **Officially Supported** | UXP supported in Premiere Pro; `prefers-color-scheme`, `host` module, Spectrum UXP/SWC |
| Full arbitrary host UI recoloring | **Unsupported** | No documented API or plain-text `UIColors.txt` found in the install directory |
| Internal Debug Database / Console flags | **Experimental (Manual)** | Accessible via `Ctrl+F12` Debug Database View inside Premiere; not officially supported for external modification |

### C. Adobe After Effects 2026 (`26.0`)

| Capability | Classification | Notes |
| :--- | :--- | :--- |
| Native UI Brightness slider | **Officially Supported** | Managed in `Edit > Preferences > Appearance` (locked to dark/gray themes; no light theme) |
| Reading/modifying `Prefs.txt` brightness keys | **Advanced / Fragile** | Located in `%APPDATA%\Adobe\After Effects\<ver>\Adobe After Effects <ver> Prefs.txt`. Adobe advises against manual edits because unexpected values cause startup errors. Requires strict validation, timestamped backup, and AE closed before writing. |
| Third-party UXP Companion Panel | **Not GA on AE 26.0** | Third-party UXP plugin support entered **Public Beta in After Effects (Beta) 27.1** (Nov 2026, UXP v9.4), with GA slated for **Q2 2027**. AE 26.0 only ships internal Adobe UXP panels. We will still build a properly structured AE UXP panel package flagged as **Requires AE Beta 27.1+ (Not Tested on 26.0)**. |
| Full arbitrary host UI recoloring | **Unsupported** | No documented API or `UIColors.txt` equivalent found |

---

## 4. Strict Safety Guardrails (Enforced by Design)

Adobe Theme Studio will **never**:
- Patch Adobe executables (`.exe` / `.dll`)
- Inject code or DLLs into Adobe processes
- Modify Adobe application memory
- Bypass Adobe licensing or security
- Overwrite unknown preference keys
- Present experimental or preview-only colors as official native Adobe features

Every real modification will:
1. Validate target file format before writing
2. Create a timestamped backup with original values
3. Require explicit user confirmation (and warn if the app needs to be closed/restarted)
4. Verify the written result and log the operation

---

## 5. Desktop Framework Decision

| Option | Pros | Requirements / Trade-offs |
| :--- | :--- | :--- |
| **Option A: Electron + React + TypeScript + Vite** | Ready **immediately** with installed Node `v26.15.1` & npm `11.21.3`. Zero extra compiler installs. Produces real Windows `.exe` installer + portable build. Clean local Node IPC/WebSocket bridge for UXP panels. | Larger bundle size (~100–150 MB) and slightly higher idle RAM than Tauri. |
| **Option B: Tauri 2 + Rust + React + TypeScript** | Lightweight binary (~10–20 MB), lower RAM, matches prompt preference. WebView2 `159` is already installed. | Requires installing **Rust (`rustup` + `cargo`)** and **Visual Studio C++ Build Tools** (~4–6 GB download, admin rights, 5–10 min setup) before building. |

---

## 6. Proposed Compatibility Matrix

| Theme Feature | Photoshop 27.6 | Premiere Pro 26.2.2 | After Effects 26.0 |
| :--- | :---: | :---: | :---: |
| Auto App & Version Detection | Compatible | Compatible | Compatible |
| Native Theme Mode Info & Selection | Compatible | Partially Compatible (read/guide + pref inspect) | Partially Compatible (pref inspect/brightness) |
| Experimental Host Color File Adapter | `UIColors.txt` (Admin + Backup) | Unsupported | Unsupported |
| Custom UXP Companion Panel | Compatible | Compatible | Beta Only (`27.1+`, Not Tested on `26.0`) |
| Theme Editor, Presets, Library & JSON Schema | Compatible | Compatible | Compatible |
| Live Preview (clearly labeled Native / UXP / Experimental / Preview-Only) | Compatible | Compatible | Compatible |
| Backup & Restore Engine | Compatible | Compatible | Compatible |
