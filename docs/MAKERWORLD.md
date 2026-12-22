# Frame Builder on MakerWorld

MakerWorld's **Customize** button (Parametric Model Maker) runs OpenSCAD files. The four files in `cad_source/makerworld/files/` make every Frame Builder frame there, one file for each frame style:

| File | Frame style |
| --- | --- |
| `01 - Lightweight frame.scad` | Lightweight |
| `02 - Front Snap Borderless frame.scad` | Front Snap Borderless |
| `03 - Original snap frame.scad` | Original snap |
| `04 - Top-loading frame.scad` | Top-loading |

Nothing in these files is drawn by hand. A small compiler translates the app's own `cad_source/frame_geometry.js`, and the ranges, defaults and choices come from `cad_source/interface.html`.

## Update after a geometry or control change

```sh
npm ci
node cad_source/makerworld/build.cjs
node cad_source/makerworld/check.cjs
```

Commit the new files with the change. CI fails when they are out of date. To compare the compiled files as well, install OpenSCAD and run:

```sh
node cad_source/makerworld/check.cjs --seconds 60 --openscad openscad
```

| Source | What it does |
| --- | --- |
| `js_to_scad.cjs` | Compiles the part of JavaScript that the geometry uses. It stops at the source line of anything it does not know. |
| `patches.cjs` | Search shortcuts, because OpenSCAD is slow. They must not change a result. The build stops when a patched line has changed in the app. |
| `customizer.js` | Print positions, print plates, the preview and messages. |
| `render.scad` | Draws the parts. |
| `build.cjs` | The controls, their notes and the files. |
| `check.cjs` | Compares random settings with the app. |

## What works

- All four styles, every preset size and custom sizes, the printed backing panel with its joints, stands, wall hangers, joint covers, frame springs, printer bed size and margins, section choices and every fit control.
- Small fit tests from the same settings.
- Print plates in the right orientation, with the frame, the backing panel and joint covers on separate plates.
- A choice that cannot be made shows the app's own message in the preview.

## What the app does and MakerWorld cannot

- STEP files. MakerWorld makes 3MF files; frames with several plates have no STL download.
- Reading a saved Bambu Studio project. The bed size and protected areas are chosen in the list instead.
- Separate margins for each bed edge and extra brim allowances. There is one margin for all edges.
- Checking parts against the protected bed areas after MakerWorld arranges the plates. Check the plates in Bambu Studio before printing.
- Frames that need more than 40 plates. The file asks for the frame and the backing panel one at a time.

## Before a listing

Test each file in Parametric Model Maker first. It runs its own OpenSCAD version and has a time limit that this repository cannot test. Publishing a listing needs the owner's approval.
