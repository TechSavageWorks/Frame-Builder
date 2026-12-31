# Frame Builder on MakerWorld

MakerWorld's **Customize** button (Parametric Model Maker) runs OpenSCAD files. The four files in `cad_source/makerworld/files/` make every Frame Builder frame there, one file for each frame style:

| File | Frame style |
| --- | --- |
| `Lightweight frame.scad` | Lightweight |
| `Front Snap Borderless frame.scad` | Front Snap Borderless |
| `Original Snap frame.scad` | Original Snap |
| `Top-loading frame.scad` | Top-loading |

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

- All four styles, every preset size and custom sizes, the printed backing panel with its joints, stands, wall hangers, the front cover, joint covers, frame springs, printer bed size and margins, section choices and every fit control.
- Small fit tests from the same settings.
- Print plates in the right orientation, on as few plates as the parts fit. Frame sections nest around each other, with the stands inside them. The frame, the backing panel and the covers stay on separate plates, because they are often different colors.
- Plate 1 is always a frame plate, followed by the backing panel and then the other plates. MakerWorld's icon for each file in the Customize list matches the file's first plate, seen on the published listing on 2026-12-31, when all four files began with the same backing panel tile. MakerWorld makes the icon when the file is uploaded.
- A choice that cannot be made shows the app's own message in the preview. Backing panel plates can still be listed; do not print them for a frame that cannot be made.
- The preview is drawn smaller than real size, because MakerWorld cannot zoom out to a whole frame. Print plates keep their real size.

## What the app does and MakerWorld cannot

- STEP files. MakerWorld makes 3MF files; frames with several plates have no STL download.
- Reading a saved Bambu Studio project. The bed size and protected areas are chosen in the list instead.
- Separate margins for each bed edge and extra brim allowances. There is one margin for all edges.
- Checking parts against the protected bed areas after MakerWorld arranges the plates. Check the plates in Bambu Studio before printing.
- Frames that need more than 24 plates. The file asks for the frame and the backing panel one at a time.

## Before a listing

Test each file in Parametric Model Maker first: open <https://makerworld.com/en/makerlab/parametricModelMaker?pageType=generator>, paste the file into **Code** and select **Generate**. That does not create a listing.

MakerWorld stops after about 20 seconds and runs the whole file once for every `mw_plate_N` module, including empty ones, and once for the preview. So nothing is worked out at the top level of the file, each plate builds only its own parts, and the number of plate modules is kept low (`PLATES` in `build.cjs`). Measured on 2026-12-23 with frame plates that skip the backing panel: 18 x 24 in took 15 to 17 s in Top-loading with its front cover (three runs), 17 s in Original Snap with the cover, 16 s in Lightweight and 19 s in Borderless. 16 x 20 in took 16 to 17 s in the first, second and last of these. The time varies by a few seconds between runs.

MakerWorld wants a cover that matches the real print and at least three photos of the print from different angles ([rule of 2026-11-19](https://forum.bambulab.com/t/new-rule-cover-real-photo-no-misleading-cover-30-days-to-comply/263032)). Rendered pictures can only support them.

The listing sells the frames, not the app (owner, 2026-12-23): keep "Frame Builder" and style numbers such as 01 to 04 out of the title, pictures, print profiles and file names.

Publishing a listing needs the owner's approval.
