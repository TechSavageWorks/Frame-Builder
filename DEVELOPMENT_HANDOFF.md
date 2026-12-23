# Frame Builder development handoff

## Current verified state: 3.53.0 frame joints, front cover, seams and easel (released 2026-12-23)

- Release https://github.com/TechSavageWorks/Frame-Builder/releases/tag/v3.53.0. Tag v3.53.0 points at 7845baa13245202455e8e219088345bd31117de6 (PR 25). It is stable and latest.
  - Release run 51251751729: started 04:58 UTC, published 05:13:30 and verified 05:18:48. About 12 minutes waited for exact-source CI 51251739192.
  - Signing, hosted installer and rollback, and the real 3.52.1-to-3.53.0 UI update passed. Digests and step results are in validation/RELEASE_VERIFICATION_3.53.0.json.

- Owner approved on 2026-12-22: fix the Lightweight and Top-loading joints, the Top-loading top rail, frame seams that sit on UV tile seams, and the broken Borderless easel; then update the app and exported files. The owner approved the release on 2026-12-23.
- Measured on the generated joints at 0.16 mm clearance. Pull-apart play: 0.16 mm (was 0.30). Fold before the joint resists: Lightweight 1.3 degrees (was 4.1), Top-loading 0.9 (was 2.7). Snap catch: 0.50 mm (was 0.29).
- Owner's first Lightweight print (2026-12-22): snap feel is right. The tongue half sat about 0.25 mm proud, the socket walls bulged beside the seam, and there was nothing to release the catch with. Changes: flat stops under the cheeks (the 45-degree ramps never touch), nearly square shoulders (45 degrees wedged the walls apart; likely cause, not yet confirmed by print), a 0.80 mm release tab behind deep rails, and no wall under 0.8 mm. frameLatchSlack (not in the interface) sets the room above the barb.
- Owner's second Lightweight print (2026-12-22): 0.12 and 0.32 mm of room both snap very well, and 0.32 sits more flush at the top and bottom. 0.32 is now the default for deep rails.
- Known: with a 180 mm bed at 16x20 in, a rigid stand passes just behind one release tab. It does not touch.
- Owner's Top-loading print (2026-12-22): the top rail pair was extremely loose and flimsy; the main joint went together fine but its tongue half stood a bit proud (face not stated).
- Top rail, first replacement: a separate snap-in key. Dropped after two prints (see below); the owner wants no separate lock, key or clip parts.
- Main joint: cause not proven. Its tongue is 7.7 mm (4.7 on Lightweight) over the same 0.4 mm ramp gap, so a rough underside may hold it up. The ramp is now 0.3 mm lower past the stops. frameStopEase lowers the stops (0 on Lightweight, 0.2 on Top-loading).
- Owner's third Top-loading print (2026-12-23): stops 0.2 mm lower sit more flush but the joint is a bit loose; the rail ends can shift against each other with the key.
- Owner's fourth Top-loading print (2026-12-23): of three main pairs only the tightest is usable (frameLatchSlack -0.08, stops 0.2 lower, 0.10 mm side clearance): snug and pretty flush. The owner likes pressing its tab in by hand until it clicks. It is now the default in frameJointFit (0.06 mm under the clearance setting); do not loosen it. The key was still unusable.
- Lightweight keeps its two-groove fit (owner, 2026-12-23) unless a later print shows a problem.
- Top rail, third design: two arms side by side through the full 4.6 mm. None of its three fits even started to connect (owner, 2026-12-23: too complicated, details too fine for a 0.4 mm nozzle). Likely cause: long matching outlines from the first layer up, 0.06 to 0.10 mm of room and none at the middle seam. In a section check, 0.1 mm of first-layer spread per side already blocks entry. Do not retry new shapes in a 4.6 mm rail.
- Top rail, fourth design: the Lightweight joint in a 9 mm rail. Never printed; the owner did not want a 14.4 mm deep frame.
- Top rail now (owner's idea, 2026-12-23): the Original snap joint in the 4.6 mm rail, with a printed cover that snaps on the front of the whole frame and hides it. The frame is 11 mm deep again, plus the 1.6 mm cover.
  - First print: 1.2 mm prongs were very loose, though the cover made them sturdier. Second print: 1.8 mm prongs drawn 0.40 mm spread fitted tightly (three grooves), but the cover's 1.8 mm center post spread them and the rail bulged about 0.2 to 0.3 mm past the cover (photo estimate).
  - Final: the post is 1.4 mm (about 0.1 mm of room per side), and the socket walls' outer faces are set back 0.20 mm at the seam, tapering to nothing over 12 mm (owner's idea, like the UV hook arms). The owner accepted this version **without printing it** ("I trust the next iteration will be fine"). check_frame_joints.cjs holds the exact volumes of those test pieces.
  - The top rail joint slides along the rail; the other Top-loading joints drop in from behind. One piece cannot do both, so chooseLayout needs two rows whenever the top rail is split. A 10 x 8 in landscape frame on a 256 mm bed therefore has four sections (was two).
- Cover snaps: a stiff 8 mm post pushes a 1.2 mm bar in the frame, held at both ends of a 22 mm slot, and a 0.5 mm lip catches behind it. The deep snap (2.4 mm bar) was printed and is used everywhere except in the Original's 2.4 mm top rail, which has a shorter one (1.2 mm bar).
- **Original snap with the cover has never been printed.** It is off by default and then the frame keeps its released geometry (compared part by part with main). With the cover on, its top rail uses the same new joint. A 0.6 mm lip was also drawn; 0.5 mm was kept because the longer lip would bend the bar about 20% more than the printed one. Checked in the model and in PrusaSlicer toolpaths (0.4 mm nozzle, 0.2 mm layers).
- The UV tile joint is settled (owner: "perfect", 2026-12-23) and merged from PR 24 at 8b06b7c.
- With a one-piece top rail the front depth is 4.6 mm (was 3.6); total depth is unchanged for 3 mm panels.
- Frame seams now sit at least 30 mm from a UV tile seam where the bed allows (18 mm for Borderless).
- borderlessEaselWeb inverted when the easel's reach was long for its fixed height. The pocket now stops early and the rest stays solid.
- check_centered_splits was out of date, not the geometry: short frames deliberately use a hanger inset of 14 to 22 mm.
- 3MF plates (owner, 2026-12-23: "when parts can fit on one plate, they should"): pack first keeps the saved brim's room, then tries again without the automatic brim and uses that only when it saves a plate, writing brim_type no_brim for each part. UV tiles share a plate with the frame only when everything fits on one, since they are often another color. Borderless 8 x 10 halves do not nest on a 256 mm bed. Not yet opened in Bambu Studio.
- Known and unchanged: Lightweight has two top clips at any size. Not physically tested.

## Previous release: 3.52.1 tile joint, loose corners and saved settings (released 2026-12-23)

- Release https://github.com/TechSavageWorks/Frame-Builder/releases/tag/v3.52.1. Tag v3.52.1 points at 70908f39a554a0d5676804ae33ca971d87c7f3d1 (PR 24).
  - Release run 51211987800: started 00:48 UTC, published 01:03:36 and verified 01:07:30. About 11 minutes waited for exact-source CI 51211964214.
  - Signing, hosted installer and rollback, and the real 3.52.0-to-3.52.1 UI update passed. Digests and step results are in validation/RELEASE_VERIFICATION_3.52.1.json.

- Scope approved by the owner on 2026-12-22: fix the loose corner on larger UV bases, keep model settings between launches, and add an automatic loose-piece check. The owner accepted the test prints and approved the release on 2026-12-23.
- Cause of the loose corner: at each inner corner two full-length edge posts crossed at right angles in the same space, and their sockets cut a 24 mm block out of the tile. Present since the first commit. Confirmed in 3.52.0 at 11 x 14, 12 x 16 and 16 x 20 in; the 11 x 14 in STEP set also failed to export.
- First fix (264f836) shortened the inner posts. The owner printed a corner test on 2026-12-22: the fit was a bit loose, one post lifted off the bed and warped, and the owner judged the joint not sturdy enough for larger panels.
- Current joint: wedge tabs 24 mm long and 26 mm wide at the root along every seam, 0.12 mm default clearance per side and 0.05 mm at the ends, with beveled sides captured above and below. The perimeter hooked arms are now 6 mm wide and 40 mm long by default (were 3.2 and 56). The captured center tongue is unchanged.
- Every split base changed, including 8 x 10 and 9 x 12 in. New tiles do not fit tiles from older versions.
- First wedge-tab print (0.05 mm clearance, square hooks): the owner's photo shows the tabs binding about 0.1 to 0.45 mm before the seams closed, so three of the four hooks sat on their shoulders, bent outward. The second version used 0.10 mm and a sloped shoulder that latches early and draws the seam shut.
- Second print: the owner found it fairly stiff and generally snug, but the hooks bowed outward (about 0.2 to 0.65 mm in the photo) and many seams showed gaps. A third version (56981b2: arms set back 0.35 mm, 0.12 mm tab clearance) was replaced before a print was reported.
- Current hooks, confirmed by the owner from a sketch: a true snap barb with 1.4 mm of catch, rounded 0.3 mm at the corners for a 0.4 mm nozzle (owner request), which leaves about 0.7 mm of flat face in contact. Its face leans 8 degrees past square, behind a matching step, so a pull draws it in. The arm swings out about 1.5 mm to pass (about 1% strain, calculated) and rests 0.35 mm inside the edge. The owner printed this on 2026-12-22: all four hooks latched and the seams closed to about 0.02 to 0.09 mm (photo estimate), but the fit was a bit loose and the tab ends showed gaps of about 0.25 to 0.4 mm.
- Fit after that print: tab clearance 0.12 mm (was 0.14), hook catch clearance 0.17 (was 0.25), tab end clearance 0.05 (was 0.20), arm tip clearance 0.12 (was 0.22). Tab ends now slope in thickness like the sides, so a remaining gap shows plastic instead of daylight. A hook only latches when its seam closes to within the 0.17 mm catch clearance. The owner printed it (snug test): the tabs and their seams fit much better, so keep the tab clearances. The hooks were still a bit loose, with a gap at the arm tip.
- The owner then tried three hook clearances on a small plate and picked the tightest: catch 0.05 mm, side 0.06 mm, vertical 0.02 mm and arm tip 0.04 mm. The arm tip slopes in thickness like the tab ends and leans back so the bent arm clears its channel.
- The owner also asked for hooks that reach further in. The barb now projects 2.05 mm (was 1.65) with a catch face about 10 degrees past square (was 8), which raises the flat face in contact from about 0.9 to 1.3 mm. The arm swings out about 2.0 mm to pass (about 1.4% strain, calculated), so the shortest arm is now 36 mm (was 28 in 3.52.0). On 2026-12-23 the owner printed this and a 2.45 mm barb and called the 2.05 mm one perfect, so **the tile joint is final** (geometry at 8b06b7c). Do not change its clearances or depth without a new owner print. Use small test pieces, not whole bases, for further fit tests (owner request).
- cad_source/check_loose_pieces.cjs passes on 55 models (304 parts) and fails on the 3.52.0 geometry, as it should.
- Settings are saved after each valid preview and restored at startup, with a fallback to the defaults. Settings > Model > Reset model clears them.
- The final hooks were printed only as a small sample; no complete large base has been printed with them. Known and unchanged: check_centered_splits.cjs fails (hanger inset 14, expects 22; cause not established), and CI does not run the other cad_source checks.
- release-validation.json previousVersion is 3.52.0, so the release's UI update test drives the 3.52 notice for the first time.

## Previous release: 3.52.0 modern UI and signed releases (released 2026-12-18)

- Release https://github.com/TechSavageWorks/Frame-Builder/releases/tag/v3.52.0. Tag v3.52.0 points at fe2f4a1bf36b2fe80cc9c91192933079c05bf1cd.
  - Release run 50391451099: dispatched on main at 21:24 UTC, published 21:32:51 and verified 21:37. About 4.7 minutes of the run waited for the exact-source CI re-run.
  - Exact-source CI: 50390259362, attempt 2.
- Signed Valid by CN=James Paull: app/update-install.ps1, the packaged Frame Builder.exe, resources/elevate.exe and Frame_Builder_3.52.0_Windows_x64.exe. The job refused nothing.
- Hosted checks all passed:
  - 13 installer, rollback and staging checks.
  - The real 3.51.19-to-3.52.0 UI update, which preserved settings, window size, custom filename and shortcut target.
  - Active-export restart refusal.
  - The visible-window smoke test.
- Asset digests and the full check lists are in validation/RELEASE_VERIFICATION_3.52.0.json.
- Follow-up docs PR: README for the new UI and signing; every README image recaptured, plus dark-theme, settings and help. scripts/capture-screenshots.cjs drives the segmented buttons.

- Owner request: rebuild in the same modern UI/UX as Cable Buddy Builder (and the Ruckus Mount Builder spec, which follows the same runbook design). Owner approved merge plus a signed release. Scope is recorded in issue #19.
- New screen-only sources: cad_source/ui_theme.css (Cable Buddy tokens and components, teal accent, light/dark/system) and cad_source/ui_shell.js (theme cycle, segmented choices over the hidden selects, parameter rows with slider/Reset/? tip, tooltips, themed dialog helper, F1 help, Settings). build_html.py inlines them as STYLE and UI_SHELL. interface.html now groups settings into cards; every control id, value, default, limit and option is unchanged (checked by parsing old and new markup).
- renderer.js takes its background and dark-theme part colours from the theme; viewer_workspace.js passes the theme to the detached window. Exports never use these colours.
- app/desktop-ui.js draws the runbook section 11 update design: bottom-right notice, Settings > App updates section and an in-app install review dialog. app/main.cjs no longer shows a native confirmation box, follows the theme for the window background and Windows title bar (ui-theme.json in the existing user-data folder), and keeps every busy/active-export guard.
- Signing: scripts/sign-windows.cjs (electron-builder sign hook, FB_SIGN=1), release.yml signing steps and docs/CODE_SIGNING.md, copied from Cable Buddy Builder's configuration. The release job needs the `release` environment with AZURE_CLIENT_ID, AZURE_TENANT_ID and AZURE_SUBSCRIPTION_ID. Without them it stops at Azure sign-in before anything is published.
- release-validation.json previousVersion is 3.51.19 (the release's actual UI test drives the 3.51 banner and its native prompt; hosted-update-integration.cjs also supports the 3.52 notice for later releases).
- Verified locally on Linux (Chromium, 1440 x 900): layout check, 32 source tests, negative control; STL bytes from the old and new pages are identical for all four frame styles and the embedded geometry source is byte-identical; update UI browser checks (notice without Settings, progress value and percentage, focus kept during progress, safe notes with an img onerror line, install review, inline error and retry) in light and dark; no page errors.
- Merged as f62fa15 (PR #20). Hosted Windows CI passed on the PR head (run 50379057061, including the native update-UI checks through real IPC) and on main (run 50381387158). The owner's desktop session created the `release` environment and its three AZURE_* secrets.
- First release attempt, run 50387629352 (workflow_dispatch on main at f62fa15), published nothing.
  - Azure sign-in passed, and app/update-install.ps1 was signed (Valid, the expected signer).
  - The EXE signature check then read an empty result. Windows PowerShell 5.1, started from the pwsh step, inherited PowerShell 7's PSModulePath and could not load Microsoft.PowerShell.Security.
  - Fix: PR #21 (merged as fe2f4a1). scripts/sign-windows.cjs resets the module path, and the unsigned CI build now runs the same reader. That run created no tag or asset.
- The first CI run on main at fe2f4a1 (50390259362, attempt 1) failed in the candidate installer step. Its GitHub API update request timed out after 15 s.
  - The identical tree had passed that step on the PR minutes earlier, and the change did not touch the updater.
  - The one allowed re-run (attempt 2) passed.
- Documentation followed the standing Windows-first rule: README and screenshots were refreshed in the docs PR after the signed release was verified.
- Settings has no automatic-check off switch: AGENTS.md rule 6 requires automatic checks.

## 3.51.19 organization-move bridge (released 2026-12-05)

- Tag v3.51.19 at 5cc72700a446929dd131b5e3937b309211877f58, exact-source CI 47545605935 and release run 47549335639 (push to release/3.51.19) passed; the release is stable. A workflow_dispatch attempt (47545614010) failed first; its cause is not recorded here. The repository then moved to TechSavageWorks/Frame-Builder.
- The updater accepts release, asset and release-notes URLs under TechSavage1989 or TechSavageWorks for Frame-Builder only and follows the API redirect. Feed and manifest URLs stay on TechSavage1989.

## Previous 3.51.18 verification (2026-11-07)

- Latest validated desktop release: 3.51.18, tag v3.51.18, immutable source e6c18fd566ef7c1b506e85c13070c9c1586d136b. The public stable feed points to this release.
- Owner reported an unwanted .frame-builder-update-<nonce> folder beside the Desktop executable during the 3.51.17 update.
- New jobs stage in existing per-user updates storage when it is on the same actual filesystem volume. Other-volume apps stage in a hidden nonce directory at that volume's root, never a Desktop sibling. Replacement and backup remain on the target volume.
- Filesystem device checks follow redirected folders. The native helper independently validates allowed paths and Windows volume identities. If it cannot prepare the selected location, the existing app stays open; it does not fall back to creating a Desktop folder.
- Housekeeping supports legacy sibling folders and both new staging locations. On failed replacement, the helper removes owned staging only after verifying restoration of the exact previous EXE. Pre-3.51.18 rollback clients retain per-user diagnostics; a successful retry of the known payload cleans them.
- Added local regression coverage for per-user/legacy cleanup and redirected-volume path selection. Hosted tests now exercise both real Desktop and C:/D: installation/rollback, assert no sibling folder while staging exists, and check hidden attributes and deferred diagnostic cleanup after a successful retry. Windows CI now runs these candidate EXE installation tests before publication, and the release workflow repeats them against the actual hosted bytes. Candidate CI 42351911598, exact-source CI 42352810662 and hosted release validation 42352811181 all passed.
- All 26 source checks and 16 native app/export/timer checks passed. Exact-source focus/background timings were 120718 and 300005 ms. Thirteen installer checks passed in candidate CI, exact-source CI and against the hosted release, including the real Desktop and separate C:/D: volumes.
- Actual 3.51.17-to-3.51.18 UI download, native confirmation, installation, visible relaunch, settings/window/shortcut preservation and cleanup passed. Its standard target was Frame Builder.exe. This transition uses the previous client's helper; the new helper was separately tested directly on the Desktop.
- Permanent evidence and hosted asset digests: validation/RELEASE_VERIFICATION_3.51.18.json. Release: https://github.com/TechSavage1989/Frame-Builder/releases/tag/v3.51.18.
- An earlier candidate run (42351722358) stopped at Windows identity/version verification. The cause was not established; the unchanged identity guard passed in the final candidate, exact-source CI and hosted release run. Do not describe that isolated result as a diagnosed user-PC issue.
- Current task remote branches fix/updater-staging-3.51.18, release/3.51.18 and docs/verify-3.51.18 cannot be deleted with the connected tools. Earlier cleanup limitations below remain. Local task branches are removed only after comparing their trees with merged main.
- An update initiated by 3.51.17 or earlier still uses its older helper. The first upgrade can therefore show its legacy folder until the new app cleans it. Manual replacement avoids that transition.

## Previous 3.51.17 verification (2026-11-07)

- Previous validated desktop release: 3.51.17, tag v3.51.17, immutable source 14be26a70a17fa57c55cb763981f21a4fbef5803. The stable feed pointed here before 3.51.18.
- Owner manually installed 3.51.16 and requested another small published update to test the updater. Version 3.51.17 changes only the viewer heading to "3D preview" and the displayed/package version. No updater runtime or geometry changes.
- Exact-source Windows CI passed: https://github.com/TechSavage1989/Frame-Builder/actions/runs/42349347109. All 16 native checks passed; focus/background timers ran at 120706 and 299997 ms.
- Hosted release verification passed: https://github.com/TechSavage1989/Frame-Builder/actions/runs/42349348335. Verified the actual hosted tag, assets, digests, ZIP contents, native file locking, target-volume staging, accented custom filename, visible restart and failed-launch rollback.
- Fresh actual 3.51.16-to-3.51.17 UI download and installation passed with the exact target "Frame Builder.exe". Settings, window size, shortcut target and cleanup were preserved. No previous installer run was reused.
- Immutable evidence and all asset digests are in validation/RELEASE_VERIFICATION_3.51.17.json. Current screenshots were recaptured from the generated app.
- The previous user-PC failure remains unconfirmed: the supplied install.log contains an older successful installation, not evidence of the reported failure. This is a test update, not an asserted fix for that unobserved failure.
- Remote branch cleanup is still unavailable through the connected GitHub tools. Current task branches are chore/updater-test-3.51.17, release/3.51.17 and docs/verify-3.51.17. Earlier feat/responsive-preview, release/3.51.16 and docs/verify-3.51.16 also remain. Local task branches are removed after matching the merged tree; do not repeat the timed-out browser fallback.

## Previous 3.51.16 verification (2026-11-07)

- Previous validated desktop release: 3.51.16, tag v3.51.16, immutable application source 1a4d688447408586a63f80a0c8fd70442f7d26f4. The public stable feed pointed to this release before 3.51.17.
- Exact-source Windows CI passed: https://github.com/TechSavage1989/Frame-Builder/actions/runs/42344553672. Hosted release and actual 3.51.15-to-3.51.16 UI update passed: https://github.com/TechSavage1989/Frame-Builder/actions/runs/42344566211.
- Native installation, file-lock wait, accented custom filename, cross-volume staging, failed-launch rollback, settings/window/shortcut continuity and cleanup passed. Evidence and asset digests are in validation/RELEASE_VERIFICATION_3.51.16.json. Production focus/background timers passed at 120705 and 299998 ms.
- Preview planning and meshing now run in an offline Blob worker. A revision guard and worker termination discard superseded requests; the fallback yields between parts when workers are unavailable. Exports stay disabled while pending or invalid, with the last valid preview retained.
- FrameV3.make performs derivation once. The main UI no longer repeats that planning on every keystroke. Rendering uses direct typed buffers and fewer temporary arrays; explode input is coalesced per animation frame.
- Shorter export labels, redundant viewer badges removed, and a wrapping narrow-window header. Current screenshots were recaptured from the real generated app.
- All four default styles plus an 18 x 24 in tiled model retain exactly matching STL bytes and triangle counts against the previous application. Local timing evidence is in validation/PREVIEW_RESPONSIVENESS_3.51.16.json. Measurements describe one local browser run, not a general build-speed guarantee.
- Existing 22 source checks pass. Added native integration coverage for responsive timers, cancellation, export gating, invalid-input recovery, slider coalescing and byte-identical worker fallback. These checks passed in exact-source Windows CI; hosted installation/rollback and the actual prior-app update also passed.
- Build the maintained browser source with python cad_source/build_html.py, then node scripts/sync-builder.cjs. The browser filename retains the accepted CAD baseline version. The CAD source STL header was aligned with the historical 3.51.0 header already shipped in the generated app so regeneration preserves export bytes.
- The expanded screenshot gallery is retained as a documented exception to the shared 2-4-image guideline because it was explicitly added for coverage of every main feature.

- Published 3.51.16 manifest summaries retain the earlier release's short wording; the linked full release notes are accurate. The generator now derives summaries from current release notes for future releases. Existing tags/assets were not replaced. This generator/documentation follow-up does not change the released application.
- Temporary remote branches could not be deleted because the GitHub connector has no branch-deletion operation and the browser fallback timed out. Cleanup remains for feat/responsive-preview, release/3.51.16 and the merged verification branch after this follow-up. The local feature branch was removed after checking its tree matched the merged source.

## Previous release verification (2026-10-25)

- Latest desktop release: Frame Builder 3.51.15, tag v3.51.15.
- Immutable application source: 1ff64849330e780c9e102b70af14975e3b67119e.
- Canonical public source/release repository: https://github.com/TechSavage1989/Frame-Builder.
- Source Windows CI for the exact release commit: https://github.com/TechSavage1989/Frame-Builder/actions/runs/40218549689.
- Completed hosted release verification: https://github.com/TechSavage1989/Frame-Builder/actions/runs/40218552668.
- Owner requested a small visible change and publication to test the updater. Version 3.51.15 adds an installed-version label beside the builder title, generated from package.json by scripts/sync-builder.cjs. The native window suite verifies its value.
- CAD/browser source, updater runtime, assets, dependencies and saved settings remain unchanged from 3.51.14. Generated desktop HTML changes only its title version and the header label.
- Main includes later documentation and evidence. Runtime and package/build identity match immutable v3.51.15; published tags and assets were not replaced.
- Windows portable ZIP contains "Frame Builder.exe" and "README.txt". The separately hosted versioned EXE is the updater payload.
- The stable feed points to v3.51.15. Fresh actual 3.51.14-to-3.51.15 download, digest verification, native confirmation, installation, visible relaunch, cleanup, settings, window size, custom filename and shortcut checks passed in the release run. Native file locking, accented filename, cross-volume staging and rollback also passed without reusing an earlier installer run.
- Prior 3.51.7 through 3.51.13 releases are development previews and are not stable feed entries. Previews through 3.51.12 require manual replacement. 3.51.13 was the independent-helper client used for the historical 3.51.13-to-3.51.14 test. Version 3.51.14 is the prior stable updater client.
- Original 3.51.6 had no updater, so its first installation requires the ZIP. Last user-accepted CAD/application geometry baseline remains Canvas Frame Builder 3.51.6.

## Preserved functional scope

- Original Snap, Top-Loading, Lightweight Adaptive Depth and Front Snap Borderless.
- Reinforced UV-printable panel joints, exact finished panel thickness and flat printing face.
- Optional Front Snap rear-perimeter frame springs, accepted reinforced breakaway easel, mounts and latch.
- Automatic/manual one-, two- and four-section planning, centered braces and hanger axes.
- Preview, detachable viewer, STL/STEP/3MF output and Bambu X1C exclusions.
- Browser source remains "browser/Canvas_Frame_v3_51_6_Builder_and_3D_Viewer.html". CAD source remains under "cad_source".
- Desktop title, installed-version label and package/update version are 3.51.18. Existing CAD/export version identifiers remain 3.51.6 where retained by the original source.
- Fusion Builder 1.4.2 is distinct. Rejected later Borderless fold-flat designs remain excluded.

## Source, build and testing

Use Node.js 22 on Windows:

~~~text
npm ci
npm run check
npm run build:windows
~~~

"Build_Windows.cmd" is the Windows shortcut. Output is under "dist".

- Legacy packaging helpers under cad_source are retained for baseline provenance. Desktop releases use the top-level npm/Electron build and release workflow; do not ship a legacy CAD ZIP as a desktop update.
- Runtime: "app/main.cjs", "app/preload.cjs", "app/desktop-ui.js", "app/update-*.cjs", "app/update-install.ps1".
- Screen design: "cad_source/ui_theme.css" and "cad_source/ui_shell.js" (inlined by build_html.py). Signing: "scripts/sign-windows.cjs" and docs/CODE_SIGNING.md.
- "scripts/sync-builder.cjs" generates desktop HTML from the preserved standalone model and updates only desktop-specific integration, title and installed-version label.
- 26 source checks pass, including staging location, redirected-volume selection, legacy cleanup, corrupted downloads, unsafe URLs/identity/version, retry/backoff, ETag persistence, cleanup ownership and real short-duration scheduler checks.
- Historical timeout and ETag-cache failures have negative controls. The Windows PowerShell missing-hash-command failure was reproduced in run 40178833753; corrected preflight passed in run 40178981099.
- Native frame/export suite covers all four styles, frame-spring toggle, active export guard, detached viewer, STL/STEP/3MF and isolated renderer.
- Full production native timing passed for the 3.51.16 release source in run 42344553672: first check 0 ms after schedule binding, native focus return at 120705 ms, and background check at 299998 ms.
- CI reruns frame/export checks. It may reuse full timer evidence only after checking a passed parent CI and unchanged relevant production sources; otherwise it runs the full wall-clock suite.
- Actual hosted installation/rollback passed in run 42344566211: held native file lock, accented custom filename, cross-volume staging, visible new window, forced-new-window failure, exact previous EXE restoration/restart and cleanup.
- Final 3.51.15-to-3.51.16 UI update and preference checks passed in run 42344566211. Its fixture removes the cached payload so the actual Download button must fetch and verify fresh bytes; cleanup asserts both helper logs and all transaction markers are gone. These use the previous portable EXE, real public feed, Download, busy guard, native confirmation, install/relaunch and saved preference/window/shortcut checks.
- Native integration scripts are for isolated test accounts/CI. Hosted updater integration explicitly requires a GitHub Windows runner.
- Prior-baseline local CAD regressions passed for all section choices, 13 spring/legacy cases and 15 reserved-bed safeguards. Those geometry sources are byte-identical in 3.51.15; the hosted native suite rechecked all four previews and exports. Commands: node cad_source/check_all_frame_sections.cjs; node cad_source/check_frame_springs.cjs; node cad_source/check_reserved_beds.cjs. Legacy reserved-bed scripts may write generated reports under Validation; keep those outputs out of releases.

## Identity, update feed, settings

- App ID: "com.techsavage3d.canvasframe".
- Feed: https://api.github.com/repos/TechSavage1989/Frame-Builder/releases/latest.
- Only stable releases with a valid matching manifest are offered. No separate binary repository or embedded credentials.
- Actual installed launcher path comes from "PORTABLE_EXECUTABLE_FILE", preserving custom filenames and shortcut targets.
- Per-user storage: Windows Roaming AppData "Canvas Frame Builder", normally "%APPDATA%\Canvas Frame Builder".
- Saved browser preferences remain in that existing profile. Window bounds are in "window-state.json".
- Updater files are under "updates": "check-cache.json", "install.log", transaction helper logs, downloaded hash-named EXEs, transaction/helper/health records, and one committed "rollback.exe".
- Same-volume transaction directories are transient and named ".frame-builder-update-<nonce>". From 3.51.18 they live in per-user updates storage or, for another-volume apps, at that volume's root with the Hidden attribute. Successful cleanup requires a healthy application and exited helper. Legacy sibling directories are accepted only for cleanup.
- Automatic checks occur at startup, every five minutes while online, and when the main window returns to focus after at least two minutes. They use single-flight requests, persistent validated cache/ETags, cooldowns and server backoff.
- Downloads and restart are user-controlled. Active model/export work prevents restart.
- Validation covers HTTPS repository/asset allowlists, size/SHA-256, PE format, exact product/version and release identity. Update ZIPs are not accepted.
- NSIS can use an x86 outer container for the x64 Electron application. Do not reject the correct portable wrapper solely because its outer PE machine is x86.
- Installer uses Windows PowerShell 5.1, explicit UTF-8 job reading, direct .NET SHA-256 and native module discovery. This avoids inherited PowerShell 7 module-path problems.
- Native negative controls: run 40184288439 shows detached PowerShell exits before preparation; actual UI run 40184559145 shows a directly attached helper dies when the GUI closes. Final independent-launcher lifecycle probe 40186547952 uses immutable 3.51.12, closes its actual GUI/portable parent, then verifies helper survival, replacement, a different visible healthy renderer and staging cleanup. This same-version diagnostic is not the genuine version migration. The historical 3.51.14 release gate separately verified 3.51.13 to 3.51.14; the current gate verifies 3.51.17 to 3.51.18.
- app/update-launch.cjs uses a short-lived Windows PowerShell bootstrap with Start-Process, native module precedence, a per-user working directory and redirected logs. It returns the actual independent helper PID. The GUI requires a matching live helper-ready record before exiting. Do not replace it with direct attached or detached Electron child-process launch.
- scripts/launch-matrix.cjs intentionally pins historical 3.51.10; scripts/launch-lifecycle.cjs intentionally pins historical 3.51.12. Both run only in isolated GitHub Windows CI and enable loopback debugging explicitly for the test. Production enables no debugger.

## Publication workflow

1. Start from latest maintained source. Increment package/package-lock versions for application changes. Never reuse a published version.
2. Update release notes, manifest notes and "release-validation.json". Set previousVersion to the appropriate prior updater-capable release; remove any old verifiedInstallerRun when application/version changes.
3. Sync authorized source to main and confirm hosted CI.
4. Create/update an unpublished matching "release/<version>" branch or run Windows Release from main.
5. The workflow builds a prerelease, checks its exact source/tag/assets/hashes and native behavior, then promotes only after installer verification. Failed final UI validation demotes it again. A deliberate bootstrap=true config keeps an initial update-capable preview prerelease and skips stable/UI promotion; the delivered 3.51.18 config has no bootstrap flag and sets previousVersion to 3.51.17.
6. Existing assets may be reverified after test/workflow repairs only if all production source/package/build identity matches the tag. Assets and tags remain immutable.
7. Recorded native installer tests can be reused only after validating the referenced job step succeeded, its production source matches, and its previous version matches. Final actual UI update still runs.
8. Allow the public stable feed to propagate after promotion. Verification uses normal backoff and logs unavailable feed responses rather than claiming current.
9. Update this handoff and AGENTS.md after completion. Preserve exact release source, CI evidence, hashes and limitations.

## Historical 3.51.15 asset digests

| Asset | Bytes | SHA-256 |
| --- | ---: | --- |
| Frame_Builder_3.51.15_Windows_x64.exe | 100234877 | 9e8fea13988fe0c825be30a374d470354a61f70caefe42e8bf860bf87a963052 |
| Frame_Builder_3.51.15_Windows_x64.zip | 100243998 | 40dcec6a4ebb42db140ca3aa95207f351622059b060f7e5d72c86ddc1fec6f7b |

The hosted manifest and checksum file, and the stable-named EXE inside the ZIP, match those assets. Permanent machine-readable evidence is in validation/RELEASE_VERIFICATION_3.51.15.json. Historical 3.51.14 evidence remains in validation/RELEASE_VERIFICATION_3.51.14.json. Exact-source CI and the complete release run both passed for 1ff64849330e780c9e102b70af14975e3b67119e on hosted Windows Server 2025 (windows-2025-vs2026 image 20261021.278.1).

## Remaining limitations

- Releases up to 3.51.19 are not code signed. From 3.52.0 the release workflow signs the EXE, the app inside it and the update helper, and refuses unsigned output. SHA-256 still verifies integrity against the trusted release manifest; the app does not check the publisher signature itself.
- Hosted Windows validation passed. The user's own Windows PC has not been tested by this session. Windows x64 portable is the supported target; macOS/Linux packaging was not performed.
- Offline/errors and Retry-After throttling are injected at the request layer and checked through native IPC/UI. No live shared-IP API limit or OS-wide network disconnect was forced.
- Mechanical geometry is unchanged; no new physical print/fit/load testing was performed.
- Hard power loss or forced termination of the installer helper was not tested; incomplete transactions are retained for recovery.
- Removable/exFAT and network-share installations were not tested. Cross-volume staging was validated between hosted Windows C: and D: drives.
- License remains unspecified; package declaration is UNLICENSED. Do not choose a license without authorization.
- Local Linux display/network restrictions are not target-platform validation. Use the hosted Windows workflow for portable verification.


## README showcase layout (2026-12-06)

Documentation-only: the README moved to the shared showcase layout (logo `docs/images/logo.png` copied from `assets/icon.png`, feature tiles, a 2x2 screenshot table with the rest of the full-feature gallery in a collapsible, a Download table of the real release assets, viewer shortcuts, a What | Where table) and `docs/REPOSITORY_STANDARDS.md` was replaced with the new shared copy. No version bump, tag or release.

## README refresh (2026-10-25)

Documentation-only update: reorganized the root README around the existing app icon, release downloads, numbered first-run steps, features, settings and update guidance. Claims were checked against current source, workflows and release metadata. Application source, versions, tags, release assets and repository access are unchanged. This documentation pass did not rerun physical printing or manual Windows PC tests; existing qualification limits above still apply.

## Repository layout (2026-10-26)

The root is reserved for README.md, AGENTS.md, DEVELOPMENT_HANDOFF.md, manifests, build entry points and the existing tool configuration. app/, browser/ and cad_source/ retain their existing source roles; assets/ holds branding; scripts/ holds build and test tooling; validation/ holds evidence. Supplementary guides belong in docs/. Current release notes are docs/releases/RELEASE_NOTES.md; before the next app release archive the previous notes as docs/releases/v<version>.md. Never add versioned notes or build outputs at the root. Keep published package filenames unchanged.

Run `node scripts/check-layout.cjs` before committing; CI rejects unexpected tracked or unignored root entries. Layout-only changes do not increment the app version, create tags/releases, or replace published assets. Do not use a release-trigger commit marker or a release branch for cleanup work.

## MakerWorld customizer files (2026-12-22)

`cad_source/makerworld/` compiles the app geometry into four OpenSCAD files for MakerWorld's Customize button. The app, its version and its exports are unchanged. Checked in a cloud container: random settings match the app's numbers in OpenSCAD 2021.01, and 20 rendered frames and fit tests match the app's meshes in volume and size with OpenSCAD's Manifold engine. Not checked: MakerWorld's own customizer, and no physical print. See `docs/MAKERWORLD.md`.
