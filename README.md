<p align="center">
  <img src="docs/images/logo.png" width="112" alt="Frame Builder icon">
</p>

<h1 align="center">Frame Builder</h1>

<p align="center"><b>Design, preview and export 3D-printable frames and UV-printable backing panels.</b></p>

<p align="center">
  <a href="https://github.com/TechSavageWorks/Frame-Builder/releases/latest"><img src="https://img.shields.io/github/v/release/TechSavageWorks/Frame-Builder?label=latest&color=1765c5" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Windows-x64%20portable-0b1f43" alt="Windows x64 portable">
  <img src="https://img.shields.io/badge/exports-STL%20%7C%20STEP%20%7C%203MF-ff8b17" alt="Exports STL, STEP and 3MF">
</p>

<p align="center">
  <a href="#download">Download</a> · <a href="#getting-started">Get started</a> · <a href="#features">Features</a> · <a href="#screenshots">Screenshots</a> · <a href="#updates-and-settings">Updates</a> · <a href="#development">Development</a>
</p>

<p align="center">
  <img src="docs/images/hero.png" width="900" alt="Frame Builder main window with a Lightweight frame in the 3D preview">
</p>

## Features

For makers who 3D print frames for UV-printed panels and want parts that fit their printer bed, ready for the slicer.

<table>
  <tr>
    <td width="33%" valign="top"><h3>🖼️ Four frame styles</h3>Original Snap, Top-Loading, Lightweight Adaptive Depth and Front Snap Borderless.</td>
    <td width="33%" valign="top"><h3>📐 Build to fit</h3>Standard or custom panel sizes, printable UV bases, and one-, two- or four-section planning.</td>
    <td width="33%" valign="top"><h3>🧊 Live 3D preview</h3>Rotate, inspect single parts, explode the assembly, or detach the viewer into its own window.</td>
  </tr>
  <tr>
    <td valign="top"><h3>🖨️ Plan the print</h3>Fit-test parts, plates arranged for your bed, and Bambu X1C bed exclusions.</td>
    <td valign="top"><h3>📦 Export</h3>STL print files, STEP CAD solids and bed-arranged 3MF plates.</td>
    <td valign="top"><h3>🔄 Safe updates</h3>Checks for new versions, but downloads and restarts only when you say so.</td>
  </tr>
</table>

### Design

- **Four frame styles:** Original Snap, Top-Loading, Lightweight Adaptive Depth and Front Snap Borderless.
- **Build to fit:** reinforced UV-panel joints, optional Front Snap frame springs, one-/two-/four-section planning, centered braces, mounts and stands.
- **Panels:** standard or custom panel sizes and finished thickness, using an existing panel or a generated printable UV base.

### Inspect

- **Responsive editing:** background preview generation cancels superseded builds while you keep adjusting settings. The last valid preview stays visible, and exports become available when the current model is ready.
- **Live 3D preview:** rotate, pan, zoom, inspect an individual part, show an exploded assembly with the parts list, or **Detach** the viewer into a second window.

### Print and export

- **Plan the print:** fit-test parts, arranged plates and Bambu X1C bed exclusions.
- **Export:** STL for print geometry, STEP for CAD solids, or 3MF for arranged plates. Exports do not contain G-code.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center"><b>Front Snap Borderless frame with its assembly guidance</b><br><img src="docs/images/front-snap-borderless.png" alt="Front Snap Borderless frame with its assembly guidance"></td>
    <td width="50%" align="center"><b>An 18 x 24 in panel planned into frame sections and UV base tiles</b><br><img src="docs/images/large-panel-sections.png" alt="An 18 x 24 in panel planned into frame sections and UV base tiles, exploded"></td>
  </tr>
  <tr>
    <td align="center"><b>Print plate preview, arranged for the printer bed</b><br><img src="docs/images/print-plates.png" alt="Print plate preview, arranged for the printer bed"></td>
    <td align="center"><b>Export options: 3MF plates, STEP CAD, fit tests and STL sets</b><br><img src="docs/images/export-options.png" alt="Export options: 3MF plates, STEP CAD assemblies, fit tests and STL sets"></td>
  </tr>
</table>

<details>
<summary><b>More screenshots: every frame style and main feature</b></summary>

The gallery covers each main feature; the Lightweight style appears in the hero image.

<table>
  <tr>
    <td width="50%" align="center"><b>Original snap frame, with the panel loading through the top opening</b><br><img src="docs/images/style-original-snap.png" alt="Original snap frame, with the panel loading through the top opening"></td>
    <td width="50%" align="center"><b>Top-loading frame, with its panel loading view</b><br><img src="docs/images/style-top-loading.png" alt="Top-loading frame, with its panel loading view"></td>
  </tr>
  <tr>
    <td align="center"><b>Frame settings: bezel, artwork overlap, joint faceplates and orientation</b><br><img src="docs/images/frame-settings.png" alt="Frame settings: bezel, artwork overlap, joint faceplates and orientation"></td>
    <td align="center"><b>Exploded assembly with the parts list</b><br><img src="docs/images/exploded-assembly.png" alt="Exploded assembly with the parts list"></td>
  </tr>
  <tr>
    <td align="center"><b>Inspect a single part, with its print size</b><br><img src="docs/images/inspect-part.png" alt="Inspect a single part, with its print size"></td>
    <td align="center"><b>The live 3D viewer detached into its own window</b><br><img src="docs/images/detached-viewer.png" alt="The live 3D viewer detached into its own window"></td>
  </tr>
  <tr>
    <td align="center"><b>Printer settings: frame sections, bed size and margins</b><br><img src="docs/images/printer-settings.png" alt="Printer settings: frame sections, bed size and margins"></td>
    <td></td>
  </tr>
</table>
</details>

## Download

<p>
  <a href="https://github.com/TechSavageWorks/Frame-Builder/releases/latest"><b>⬇️ Get the latest release</b></a> · <a href="https://github.com/TechSavageWorks/Frame-Builder/releases">All releases</a>
</p>

| File | What it is |
| --- | --- |
| `Frame_Builder_<version>_Windows_x64.zip` | The portable app (for example `Frame_Builder_3.51.19_Windows_x64.zip`). Extract it and run `Frame Builder.exe`. **Start here.** |
| `Frame_Builder_<version>_Windows_x64.exe` | The app on its own, the file the in-app updater downloads. The versioned name is only the download name. |
| `SHA256SUMS.txt` | SHA-256 hashes of the release files. |
| `update-manifest.json` | The update manifest the app reads. |

GitHub's **Source code** archives are for development. Release notes are on the same page.

## Requirements

- **Windows x64** for the portable desktop application.
- A writable local folder for the app and a slicer to prepare exported models.
- Internet access for downloading the app and checking for updates.

The application is **not code signed**. Release checksums verify integrity against the trusted repository, not publisher identity. macOS/Linux desktop packaging is not provided.

## Getting started

1. **Extract the ZIP** and run `Frame Builder.exe`. Keep this folder if you create a shortcut.
2. **Choose a frame style.** In **Panel**, set the size and finished thickness, then choose an existing panel or generate a printable UV base.
3. **Review Frame and Printer settings**, including section planning and your printer's bed limits.
4. **Inspect the preview** and choose **Print plates** to check the layout.
5. **Print a fit test first:** select a file format and use **Fit test files**. Once the fit is right, choose the main **Export** button for the complete model.

> Check alignment, retention and release before printing a full model. Review **Assembly & help**, use 100% scale and the supplied orientations, and verify printer/filament profiles in your slicer. Exports do not contain G-code.

## How to use

- **Explore the 3D preview:** rotate, pan, zoom or inspect an individual part. Camera, visibility and exploded views do not change exported geometry.
- **Use a second window:** choose **Detach** for the live viewer. Keep the builder open; closing the detached window returns the viewer.
- **Choose an output:** STL for print geometry, STEP for CAD solids, or 3MF for arranged plates. Review the selected 3MF packaging before slicing.
- **Find assembly guidance:** use **Assembly & help** and the model's **Assembly** details.

With the 3D preview focused:

| Keys | What they do |
| --- | --- |
| Arrow keys | Pan the view |
| + / - | Zoom in / out |
| F or 0 | Fit the model to the view |
| R / P | Rotate mode / pan mode |
| O | Switch between orthographic and perspective |
| Esc | Stop the current drag, or leave the expanded viewer |

## Updates and settings

Open **Help > Check for updates**. If a newer stable release is available, choose **Download**, save your work, then **Install and restart** and confirm the restart prompt. The installed version appears beside the builder title.

Checks run at startup, every five minutes while online, and on a focus return after at least two minutes since the last check. **Downloads and restarts require your action.** Active model/export work blocks restart; failed/offline checks leave online status unknown.

| What | Where |
| --- | --- |
| Preferences and window bounds | `%APPDATA%\Canvas Frame Builder` |
| Update downloads and one rollback backup | Per-user update storage under `%APPDATA%\Canvas Frame Builder` |
| The app | `Frame Builder.exe` in the folder you extracted it to (a custom filename is kept) |

<details>
<summary><b>Update details by version</b></summary>

- Coming from **3.51.6 or a preview through 3.51.12**? Install the portable ZIP manually first.
- From 3.51.18, temporary installation files stay in per-user update storage on the same volume. Apps on another volume use a hidden temporary directory at that volume's root. Updating from an older version may still briefly create its old staging folder beside the EXE.
- From 3.51.19, updates keep working after this repository's move to the TechSavageWorks organization. Versions 3.51.18 and earlier need a manual ZIP replacement after the move.
- The updater replaces "Frame Builder.exe" in its existing folder. It also preserves custom filenames and shortcut targets, and keeps one rollback backup in per-user storage. If a new version fails to open properly, the updater restores and restarts the previous executable.
</details>

## Troubleshooting

- **Export or restart unavailable:** wait for the model/export operation to finish and check any visible validation message.
- **Update check failed:** check connectivity and retry when the app's cooldown permits. A failed check does not mean you are current.
- **Installation failed:** the updater checks the new window's health and attempts to restore the previous EXE. See the [handoff](DEVELOPMENT_HANDOFF.md) for logs and recovery storage.

Hosted Windows tests do not replace checking the app on your PC or physically testing printed parts.

## Development

Read [AGENTS.md](AGENTS.md) and [DEVELOPMENT_HANDOFF.md](DEVELOPMENT_HANDOFF.md) before making changes or publishing.

Use **Node.js 22 on Windows**:

```sh
npm ci
npm run check
npm run build:windows
```

`Build_Windows.cmd` is the Windows shortcut; output goes to `dist`.

<details>
<summary><b>Source layout and validation</b></summary>

- `app/`: desktop shell, updater and generated desktop HTML.
- `cad_source/`: CAD/model source and regression checks.
- `browser/Canvas_Frame_v3_51_6_Builder_and_3D_Viewer.html`: standalone browser baseline, not the current desktop updater.
- `assets/` holds branding; `scripts/` holds build and test tooling; `validation/` holds evidence. See the [release notes](docs/releases/RELEASE_NOTES.md).

[Release 3.51.16 verification](https://github.com/TechSavageWorks/Frame-Builder/actions/runs/42344566211) covers the actual 3.51.15 to 3.51.16 update, Windows installation/rollback, saved preferences and shortcut continuity. Exact source, hashes and remaining limits are recorded in the handoff. No new physical print/fit/load testing is claimed.

The desktop preserves the accepted Canvas Frame Builder 3.51.6 geometry. Fusion Builder is separate; rejected later Borderless fold-flat prototypes are excluded.
</details>

Source and releases are public; **no reuse license has been selected**, so there is no License section yet.
