<p align="center">
  <img src="docs/images/logo.png" width="112" alt="Frame Builder icon">
</p>

<h1 align="center">Frame Builder</h1>

<p align="center"><b>Design, preview and export 3D-printable frames and UV-printable backing panels.</b></p>

<p align="center">
  <a href="https://github.com/TechSavageWorks/Frame-Builder/releases/latest"><img src="https://img.shields.io/github/v/release/TechSavageWorks/Frame-Builder?label=latest&color=1765c5" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Windows-x64%20portable-0b1f43" alt="Windows x64 portable">
  <img src="https://img.shields.io/badge/exports-STL%20%7C%20STEP%20%7C%203MF-ff8b17" alt="Exports STL, STEP and 3MF">
  <img src="https://img.shields.io/badge/code--signed-Azure%20Artifact%20Signing-126d78" alt="Code-signed with Azure Artifact Signing">
</p>

<p align="center">
  <a href="#download">Download</a> · <a href="#getting-started">Get started</a> · <a href="#features">Features</a> · <a href="#screenshots">Screenshots</a> · <a href="#updates-and-settings">Updates</a> · <a href="#development">Development</a>
</p>

<p align="center">
  <img src="docs/images/hero.png" width="900" alt="Frame Builder main window in the light theme, with a Lightweight frame in the 3D preview">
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
    <td valign="top"><h3>🔄 Signed, safe updates</h3>Code-signed releases. It checks for new versions, but downloads and restarts only when you say so.</td>
  </tr>
</table>

### Design

- **Four frame styles:** Original Snap, Top-Loading, Lightweight Adaptive Depth and Front Snap Borderless.
- **Build to fit:** reinforced UV-panel joints, snap-locked frame joints, frame seams that avoid the UV base seams, optional Front Snap frame springs, one-/two-/four-section planning, centered braces, mounts and stands.
- **Front cover:** a thin printed ring that snaps on the front of a split Top-loading or Original Snap frame and hides the joints.
- **Panels:** standard or custom panel sizes and finished thickness, using an existing panel or a generated printable UV base.

### Inspect

- **Responsive editing:** background preview generation cancels superseded builds while you keep adjusting settings. The last valid preview stays visible, and exports become available when the current model is ready.
- **Live 3D preview:** rotate, pan, zoom, inspect an individual part, show an exploded assembly with the parts list, or **Detach** the viewer into a second window.

### Look and feel

- **Light, dark or system theme:** use the sun/moon button in the top bar or **Settings > Appearance**. The 3D viewer, the detached viewer and the drawings follow it.
- **Grouped settings:** cards with one-click choices. Number settings show their default and range, with a slider where it helps, a **Reset** button and a **?** tip where there is more to explain.
- **Help and Settings in the top bar:** **?** (or F1) shows the steps and 3D shortcuts; the gear holds the theme, app updates and layout reset.

### Print and export

- **Plan the print:** fit-test parts, arranged plates and Bambu X1C bed exclusions.
- **Export:** STL for print geometry, STEP for CAD solids, or 3MF for arranged plates. Exports do not contain G-code.

## Screenshots

<details>
<summary>Dark theme, with a Front Snap Borderless frame</summary>

<img src="docs/images/dark-theme.png" alt="Frame Builder in the dark theme with a Front Snap Borderless frame in the 3D preview">

</details>

<details>
<summary>Settings: theme, app updates and layout</summary>

<img src="docs/images/settings.png" alt="Settings dialog with the theme choice, the App updates section showing Frame Builder is up to date, and Reset layout">

</details>

<details>
<summary>Help: steps and 3D view shortcuts</summary>

<img src="docs/images/help.png" alt="Help dialog with the five steps to a printable frame and the 3D view shortcuts">

</details>

<details>
<summary>Front Snap Borderless frame with its assembly guidance</summary>

<img src="docs/images/front-snap-borderless.png" alt="Front Snap Borderless frame with its assembly guidance">

</details>

<details>
<summary>An 18 x 24 in panel planned into frame sections and UV base tiles</summary>

<img src="docs/images/large-panel-sections.png" alt="An 18 x 24 in panel planned into frame sections and UV base tiles, exploded">

</details>

<details>
<summary>Print plate preview, arranged for the printer bed</summary>

<img src="docs/images/print-plates.png" alt="Print plate preview, arranged for the printer bed">

</details>

<details>
<summary>Export options: 3MF plates, STEP CAD, fit tests and STL sets</summary>

<img src="docs/images/export-options.png" alt="Export options: 3MF plates, STEP CAD assemblies, fit tests and STL sets">

</details>

<details>
<summary><b>More screenshots: every frame style and main feature</b></summary>

The gallery covers each main feature; the Lightweight style appears in the hero image.

<details>
<summary>Original snap frame, with the panel loading through the top opening</summary>

<img src="docs/images/style-original-snap.png" alt="Original snap frame, with the panel loading through the top opening">

</details>

<details>
<summary>Top-loading frame, with its panel loading view</summary>

<img src="docs/images/style-top-loading.png" alt="Top-loading frame, with its panel loading view">

</details>

<details>
<summary>Front cover, exploded in front of a Top-loading frame</summary>

<img src="docs/images/front-cover.png" alt="Exploded Top-loading frame with its front cover pieces in front of the frame sections">

</details>

<details>
<summary>Frame settings: bezel, artwork overlap, joint faceplates and orientation</summary>

<img src="docs/images/frame-settings.png" alt="Frame settings: bezel, artwork overlap, joint faceplates and orientation">

</details>

<details>
<summary>Exploded assembly with the parts list</summary>

<img src="docs/images/exploded-assembly.png" alt="Exploded assembly with the parts list">

</details>

<details>
<summary>Inspect a single part, with its print size</summary>

<img src="docs/images/inspect-part.png" alt="Inspect a single part, with its print size">

</details>

<details>
<summary>The live 3D viewer detached into its own window</summary>

<img src="docs/images/detached-viewer.png" alt="The live 3D viewer detached into its own window">

</details>

<details>
<summary>Printer settings: frame sections, bed size and margins</summary>

<img src="docs/images/printer-settings.png" alt="Printer settings: frame sections, bed size and margins">

</details>
</details>

## Download

<p>
  <a href="https://github.com/TechSavageWorks/Frame-Builder/releases/latest"><b>⬇️ Get the latest release</b></a> · <a href="https://github.com/TechSavageWorks/Frame-Builder/releases">All releases</a>
</p>

| File | What it is |
| --- | --- |
| `Frame_Builder_<version>_Windows_x64.zip` | The portable app (for example `Frame_Builder_3.53.0_Windows_x64.zip`). Extract it and run `Frame Builder.exe`. **Start here.** |
| `Frame_Builder_<version>_Windows_x64.exe` | The app on its own, the file the in-app updater downloads. The versioned name is only the download name. |
| `SHA256SUMS.txt` | SHA-256 hashes of the release files. |
| `update-manifest.json` | The update manifest the app reads. |

GitHub's **Source code** archives are for development. Release notes are on the same page.

## Requirements

- **Windows x64** for the portable desktop application.
- A writable local folder for the app and a slicer to prepare exported models.
- Internet access for downloading the app and checking for updates.

From 3.52.0, `Frame Builder.exe`, the portable download and the bundled update script are **code-signed** with Azure Artifact Signing (publisher: James Paull); see [code signing](docs/CODE_SIGNING.md). Earlier releases are unsigned. The updater also checks every download against the release's SHA-256 digest. macOS/Linux desktop packaging is not provided.

## Getting started

1. **Extract the ZIP** and run `Frame Builder.exe`. Keep this folder if you create a shortcut.
2. **Choose a frame style** at the top of the settings. In **Panel**, set the size and finished thickness, then choose **Existing panel** or **Printed UV base**.
3. **Review Frame and Printer settings**, including section planning and your printer's bed limits.
4. **Inspect the preview** and choose **Print plates** to check the layout.
5. **Print a fit test first:** choose **STEP**, **STL** or **3MF** under **File format** and use **Fit test files**. Once the fit is right, choose the main export button (for example **Export STEP set**) for the complete model.

> Check alignment, retention and release before printing a full model. Read the **Assembly** tab under the viewer, use 100% scale and the supplied orientations, and verify printer/filament profiles in your slicer. Exports do not contain G-code.

## How to use

- **Explore the 3D preview:** rotate, pan, zoom or inspect an individual part. Camera, visibility and exploded views do not change exported geometry.
- **Use a second window:** choose **Detach** for the live viewer. Keep the builder open; closing the detached window returns the viewer.
- **Choose an output:** STL for print geometry, STEP for CAD solids, or 3MF for arranged plates. Review the selected 3MF packaging before slicing.
- **Find assembly guidance:** open the **Assembly** tab under the viewer. **?** (or F1) shows the steps and shortcuts.
- **Change the look:** the sun/moon button cycles **System**, **Light** and **Dark**; **Settings > Appearance** sets it directly. The theme never changes exported files.
- **Hide the frame joints:** under **Frame > Front cover**, **Auto** adds a cover when a Top-loading top rail is split, **Add** also covers a split Original Snap frame, and **None** leaves it out. Join the frame, turn it face-up and press the cover on until it clicks.
- **Tune a value:** most numbers show their default and range, a slider where it helps, and **Reset** to go back to the default. Hover or focus **?** for an explanation.

- **Pick up where you left off:** panel, frame and printer settings are saved automatically once the preview is valid. **Settings > Model > Reset model** returns them to the defaults.

With the 3D preview focused:

| Keys | What they do |
| --- | --- |
| Arrow keys | Pan the view |
| + / - | Zoom in / out |
| F or 0 | Fit the model to the view |
| R / P | Rotate mode / pan mode |
| O | Switch between orthographic and perspective |
| Esc | Stop the current drag, leave the expanded viewer, or close a dialog |
| F1 | Open Help |

## Updates and settings

When a newer stable release is available, a notice appears at the bottom right. Choose **Download update**; once it is downloaded and verified, choose **Review and restart**, read what's new, save your work and choose **Install and restart**. **Later** hides the notice for that version. To check now, open **Settings** (the gear) **> App updates > Check for updates**. The installed version appears beside the builder title.

Checks run at startup, every five minutes while online, and on a focus return after at least two minutes since the last check. **Downloads and restarts require your action.** Active model/export work blocks restart; failed/offline checks leave online status unknown.

| What | Where |
| --- | --- |
| Model and printer settings, preferences, theme and window bounds | `%APPDATA%\Canvas Frame Builder` |
| Update downloads and one rollback backup | Per-user update storage under `%APPDATA%\Canvas Frame Builder` |
| The app | `Frame Builder.exe` in the folder you extracted it to (a custom filename is kept) |

<details>
<summary><b>Update details by version</b></summary>

- Coming from **3.51.6 or a preview through 3.51.12**? Install the portable ZIP manually first.
- From 3.51.18, temporary installation files stay in per-user update storage on the same volume. Apps on another volume use a hidden temporary directory at that volume's root. Updating from an older version may still briefly create its old staging folder beside the EXE.
- From 3.51.19, updates keep working after this repository's move to the TechSavageWorks organization. Versions 3.51.18 and earlier need a manual ZIP replacement after the move.
- From 3.52.0, releases are code-signed and the app confirms an install in its own review dialog. Updating from 3.51.19 still uses that version's banner and Windows prompt.
- The updater replaces "Frame Builder.exe" in its existing folder. It also preserves custom filenames and shortcut targets, and keeps one rollback backup in per-user storage. If a new version fails to open properly, the updater restores and restarts the previous executable.
</details>

## Troubleshooting

- **Export or restart unavailable:** wait for the model/export operation to finish and check any visible validation message.
- **Update check failed:** check connectivity and retry when the app's cooldown permits. A failed check does not mean you are current.
- **The update notice went away:** **Later** hides it for that version. Open **Settings > App updates** to download it.
- **Frame sections from two versions don't fit:** 3.53.0 has a new joint on Lightweight and Top-loading frames, and moves frame seams away from the UV base seams. Print every section of a frame from the same version.
- **A UV base corner came off as a loose piece, or tiles from two versions don't fit:** 3.52.1 has a new, sturdier joint on every base that prints in more than one tile. Earlier versions also cut a corner loose on bases split in both directions, such as 11 x 14 in. Print the whole base again from 3.52.1 or later; do not mix old and new tiles.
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

`Build_Windows.cmd` is the Windows shortcut; output goes to `dist`. After editing `cad_source/`, regenerate the pages, and after a visible change, recapture the README images (needs Playwright):

```sh
python cad_source/build_html.py
node scripts/sync-builder.cjs
node scripts/capture-screenshots.cjs
```

Releases are signed in the release workflow; see [code signing](docs/CODE_SIGNING.md).

<details>
<summary><b>Source layout and validation</b></summary>

- `app/`: desktop shell, updater and generated desktop HTML.
- `cad_source/`: CAD/model source and regression checks.
- `browser/Canvas_Frame_v3_51_6_Builder_and_3D_Viewer.html`: standalone browser baseline, not the current desktop updater.
- `assets/` holds branding; `scripts/` holds build and test tooling; `validation/` holds evidence. See the [release notes](docs/releases/RELEASE_NOTES.md).

[Release 3.53.0 verification](https://github.com/TechSavageWorks/Frame-Builder/actions/runs/51251751729) covers the signed build, the actual 3.52.1 to 3.53.0 update, Windows installation/rollback, saved preferences and shortcut continuity. Exact source, hashes and remaining limits are in [validation/RELEASE_VERIFICATION_3.53.0.json](validation/RELEASE_VERIFICATION_3.53.0.json) and the handoff. The UV tile joint and frame joints were fitted through small test prints. The final top rail trim and the front cover on Original snap frames have not been printed; no load testing is claimed.

The desktop preserves the accepted Canvas Frame Builder 3.51.6 geometry. Fusion Builder is separate; rejected later Borderless fold-flat prototypes are excluded.
</details>

Source and releases are public; **no reuse license has been selected**, so there is no License section yet.
