# Frame Builder - read first

## Standing release rules

Follow the [shared release standard](https://github.com/TechSavageWorks/.github/blob/main/docs/CROSS_AGENT_HANDOFF.md#standing-release-rules) for every release. Where this app ships on Windows, build, validate, sign as required, publish, and verify its Windows release before starting the related README, tour, screenshots, or demo. Required release metadata stays in the release path. For apps without a Windows deliverable, ship the primary deliverable first.

Reduce runner wait, reuse only matching verified results, cache pinned dependencies and compiler outputs where safe, and run independent work in parallel. Aim for 5–8 minutes from release start to verified publication where feasible, without skipping required tests, signing, or platform checks.

1. Read DEVELOPMENT_HANDOFF.md before changing source, distribution, build scripts, or releases.
2. Canonical repository is https://github.com/TechSavage1989/Frame-Builder. It is public. Public source and compiled releases are owner-approved. Do not change visibility or choose a license without a separate request.
3. Latest validated desktop release is Frame Builder 3.53.0, tag v3.53.0, application source 7845baa13245202455e8e219088345bd31117de6 (release run 51251751729, signed). Last accepted CAD baseline is Canvas Frame Builder 3.51.6. Start from maintained source and read the handoff, not an older ZIP.
4. Preserve all four frame styles, reinforced UV-panel joints, optional Front Snap frame springs, centered braces and mounts, accepted stand designs, bed exclusions, preview, saved preferences, and STL/STEP/3MF exports.
5. Stable installed name is Frame Builder.exe; retain the actual existing filename when customized. Keep settings, logs, cache, downloads, staging records and one rollback backup in the legacy per-user Canvas Frame Builder storage. Target-volume staging is transient.
6. Check automatically but never download, install or restart without user action. Guard active operations. Offline and failed checks must remain unknown, never up to date.
7. Never overwrite published tags or assets. Application changes require a version increment. Existing releases may be reverified only when production source and package/build identity match their immutable tag; verification does not rebuild or replace assets.
8. Require source checks, hosted Windows launch, actual timers, hosted download/digest checks, native installation/rollback, settings and shortcut continuity before calling a release ready. Reuse passed tests only with recorded evidence and unchanged relevant source.
9. Rejected Borderless fold-flat prototypes remain excluded. Fusion Builder 1.4.2 is a separate tool. Do not reintroduce the rejected stand or expand Fusion scope without an explicit request.
10. No server setup, Codex CLI automation, unattended workers, credentials, payment systems or API-account setup.

## Repository layout (2026-10-26)

The root is reserved for README.md, AGENTS.md, DEVELOPMENT_HANDOFF.md, manifests, build entry points and the existing tool configuration. app/, browser/ and cad_source/ retain their existing source roles; assets/ holds branding; scripts/ holds build and test tooling; validation/ holds evidence. Supplementary guides belong in docs/. Current release notes are docs/releases/RELEASE_NOTES.md; before the next app release archive the previous notes as docs/releases/v<version>.md. Never add versioned notes or build outputs at the root. Keep published package filenames unchanged.

Windows CI and release jobs run on GitHub-hosted `windows-latest`, not the shared self-hosted runner picker. They launch Electron or the packaged app and check for a visible window (needs an interactive desktop), and Electron's zip extractor `@electron-internal/extract-zip` is a native module that needs VCRUNTIME140.dll. The self-hosted SERVER2025/BUILDVM01 runners are desktop-less services, and BUILDVM01 has no Visual C++ runtime ("Cannot find native binding" during the Electron download).

Run `node scripts/check-layout.cjs` before committing; CI rejects unexpected tracked or unignored root entries. Layout-only changes do not increment the app version, create tags/releases, or replace published assets. Do not use a release-trigger commit marker or a release branch for cleanup work.

## Repository standards (all contributors and AI tools)

This repository follows the shared TechSavage1989 standard in [`docs/REPOSITORY_STANDARDS.md`](docs/REPOSITORY_STANDARDS.md), the same file in every app repository. Read it before changing anything. In short:

- **README:** centered header (real icon, one `<h1>`, tagline, quick links Download · Get started · Features · Screenshots · Updates · Development, hero image), then the standard section order. Update it in the same pull request as any user-visible change.
- **Screenshots:** real captures with fictional data in `docs/images/` (`hero.png` + kebab-case names). Recapture any screenshot a UI change makes stale, in the same pull request.
- **Layout:** compact root; respect the root allowlist and checks above. Never commit build output, binaries, archives, logs, caches or secrets.
- **Branches:** short-lived `feat/` `fix/` `docs/` `chore/` `release/` branches, one focused change per pull request, merge only on green checks, delete the branch after merging.
- **Instructions:** this file is the single source of project rules for every tool; `CLAUDE.md` imports it. Add new rules and gotchas here.

Where this file's project-specific rules differ from the shared standard, this file wins; an enforced check script wins over both.

## Preview generation and source synchronization (3.51.16)

- Edit cad_source (including ui_theme.css and ui_shell.js), regenerate browser HTML with python cad_source/build_html.py, then run node scripts/sync-builder.cjs. Commit both generated HTML files. The generator writes only into browser/, not the repository root. sync-builder fails if a desktop replacement target is missing.
- Preview workers reuse the embedded geometry source and shared preview_build.js; do not create a second copy of geometry logic. Keep worker-src blob: in the desktop CSP while network connections remain blocked.
- Preserve the historical STL header already present in released generated HTML when regenerating source; changing that label changes every export digest even when geometry is identical.
- scripts/preview-integration.cjs runs through the native Windows suite and checks real worker cancellation, fallback, export gating and slider coalescing.
- The README gallery intentionally covers every main feature, a documented exception to the shared 2-4-image guideline. Recapture affected images when the UI changes.

- Release manifest summaries are derived from docs/releases/RELEASE_NOTES.md. Keep those notes current in the release PR. Never edit already-published assets to correct summary wording.

## Validated updater test release (3.51.17)

- Owner requested a small visible test update after manually installing 3.51.16. The viewer heading now reads "3D preview"; runtime/geometry behavior is unchanged.
- Actual hosted update UI tests use the exact standard filename "Frame Builder.exe". Direct native tests retain accented custom-name coverage.
- Exact-source Windows CI 42349347109 and fresh 3.51.16-to-3.51.17 release verification 42349348335 passed. See validation/RELEASE_VERIFICATION_3.51.17.json and the handoff for immutable source, hashes and limitations.
- The user-PC failure has not been reproduced. This release enables another test; do not describe its label/version change as an updater runtime fix.

## Validated staging-location fix (3.51.18)

- Do not create new updater staging folders on the Desktop beside the EXE. Prefer existing per-user updates storage on the same actual volume; otherwise use a hidden transient directory at the target volume root. Preserve same-volume replacement and backup.
- Retain cleanup compatibility with older sibling-folder jobs. Never remove active or unverified recovery data. A restored old client may retain private diagnostics until the next successful new-app launch; staging itself must be removed after verified restoration.
- New staging behavior applies only after 3.51.18 is installed. Do not promise that an update initiated by an older version will use the new helper.
- Candidate CI 42351911598, exact-source CI 42352810662 and release verification 42352811181 passed. Preserve the real Desktop and separate-volume install/rollback gates, plus the actual previous-to-new UI update. Evidence is in validation/RELEASE_VERIFICATION_3.51.18.json.

## Organization move (3.51.19, released 2026-12-05)

- The repository now lives at TechSavageWorks/Frame-Builder. The updater accepts release links under exactly TechSavage1989 or TechSavageWorks for Frame-Builder (app/update-core.cjs OWNERS/REPOS) and follows GitHub's redirects. Any other owner is rejected.
- Feed (API) and manifest URLs stay on TechSavage1989 until a separate change; GitHub redirects them. Do not change APP_ID or other identity strings.
- release-validation.json previousVersion must be 3.51.19 or later: 3.51.18 and earlier reject new-owner URLs.

## Modern UI and signed releases (3.52.0, released 2026-12-18)

- The look matches Cable Buddy Builder with Frame Builder's teal accent. cad_source/ui_theme.css (tokens, cards, dialogs, update design) and cad_source/ui_shell.js (theme, segmented choices, parameter rows, tips, help, Settings) are inlined by build_html.py as STYLE and UI_SHELL. Screen-only: never touch geometry or export bytes.
- Every original control keeps its id, value, default, limits and events. Segmented groups drive hidden selects through per-element value setters; keep the selects, since app logic and tests use them. Theme is stored as frame-builder.theme (system, light or dark); the viewer reads --view.
- One window look: themed in-app dialogs only, no system message boxes. installUpdate no longer shows a native box; the in-app review dialog confirms. Update drawing functions in app/desktop-ui.js: updateView, drawUpdateCard, drawWhatsNew, renderNotice, renderUpdateSettings, openInstallDialog. scripts/hosted-update-integration.cjs drives both the 3.51 banner and the 3.52 notice.
- Releases are signed with Azure Artifact Signing (docs/CODE_SIGNING.md). The release job uses the `release` environment (AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID) and refuses unsigned or wrongly signed executables.
- Never sign again what is already signed (owner, 2026-12-30): unchanged files keep the signature from the latest release, and a release stops before signing when that fails (`scripts/reuse-signed.cjs`, docs/CODE_SIGNING.md).
- Windows PowerShell 5.1 started from a pwsh step inherits PowerShell 7's PSModulePath and cannot load Microsoft.PowerShell.Security (Get-AuthenticodeSignature returns nothing). Reset the module path first, as scripts/sign-windows.cjs and app/update-install.ps1 do. CI builds run the same signature reader on unsigned files.
- README images come from scripts/capture-screenshots.cjs (light set plus dark-theme, settings and help). It clicks the segmented buttons, not the hidden selects, and captures with animations disabled. Evidence: validation/RELEASE_VERIFICATION_3.52.0.json.
- Mark user-facing status with **⚠️ ACTION NEEDED:** (input only the owner can give) and **🚀 PUBLISHED:** (a verified release) only.

## MakerWorld files

- `cad_source/makerworld/files/*.scad` are generated from `frame_geometry.js` and `interface.html`. Never edit them. After a geometry or control change run `node cad_source/makerworld/build.cjs` and `node cad_source/makerworld/check.cjs` and commit the result; CI rejects stale files. See `docs/MAKERWORLD.md`.
- Publishing or changing a MakerWorld listing needs the owner's approval.

## Loose pieces and saved settings (3.52.1, released 2026-12-23)

- After any geometry change run `node cad_source/check_loose_pieces.cjs` (about 3 minutes; CI job printable-parts). Every part must be one closed solid and joined UV tiles must not overlap, at every preset size.
- UV tiles join with wedge tabs (PANEL_TAB, panelTabCenters and panelTab in frame_geometry.js) plus hooked arms on the outside perimeter only. Where tiles meet at an inner corner, slots from crossing seams must stay clear of each other. Do not restore the narrow inner posts: the owner's test print found them loose and one lifted off the bed. The tab and hook sizes are final from the owner's prints (2026-12-23); do not change them without a new print.
- Model settings are stored as frame-builder.model-settings.v1, only after a valid preview. Unusable saved settings must fall back to the defaults: the updater's health check needs a ready preview, so a bad value would roll back an update. scripts/settings-integration.cjs covers this.

## Frame joints and seams (3.53.0, released 2026-12-23)

- After changing a frame joint, seam or easel also run `node cad_source/check_frame_joints.cjs` (about 2 minutes) and `node cad_source/check_centered_splits.cjs` (about 4 minutes); both run in CI job frame-geometry.
- A split Top-loading top rail (4.6 mm) uses TOP_JOINT: the Original snap joint shape with thicker, spread prongs. Its fit, the slim cover post and the 0.2 mm set-back of the outer walls are the owner's choice. Nothing may stand behind that rail: the picture slides past it. This joint slides along the rail while the others drop in, so such a frame always has at least two rows. The owner wants no separate lock, key or clip parts and no small, intricate features. Compare sliced toolpaths before a test print.
- The front cover (COVER, coverLayout, part type `cover`) hides the joints and backs the top rail joint. frontCover: auto (only for a split Top-loading top rail), on, off. Its seams and snap pockets stay clear of joints, hangers and stand sockets (coverBlocked); add any new rear cut there. An Original frame without the cover must keep its released geometry.
- Lightweight and Top-loading share blindFrameJoint. Their fits in frameJointFit are final from the owner's prints. One outline makes both halves, so the shoulders always match. Keep them nearly square: at 45 degrees they spread the socket walls. Flat stops, not the ramps, set the depth. Design for a 0.4 mm nozzle: walls at least 0.8 mm, slots at least 0.3 mm. The tongue must rise at 45 degrees from the rail (no supports) and never show on the front face.
- Arranged 3MF files use as few plates as the parts allow (owner rule, 2026-12-23). Never drop a brim the user chose, only an automatic one, and only when that saves a plate.
- chooseLayout moves frame seams off UV tile seams without changing the section count. derive retries without a move that blocks a mount. UV tiles always stay equal.

## Cloud agent handoffs

For Claude Code and Codex Cloud, follow the [shared handoff standard](https://github.com/TechSavageWorks/.github/blob/main/docs/CROSS_AGENT_HANDOFF.md). Record approved project scope in the issue or draft PR before editing. Push small, reviewed checkpoints during the work and before long builds; include actual test results, blockers, and the next step. Have one writer per task branch, and preserve this repository’s existing release rules. The GitHub checkpoint captures pushed work only.
