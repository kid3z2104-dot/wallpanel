# Focused Wall Demo

The primary app at `/` and `/xuong-in/` now loads only demo HTML/CSS and two small JavaScript files. Its two workspaces are **Mặt tường** and **Mockup camera**. AI providers, scores, layer editing, render engines, wardrobe panels and print-grid controls are removed from the primary screen. Existing production code and saved project stores remain available at `/production/`; the technical links are collapsed. Existing camera/frame URLs remain valid.

## Demo workflow

1. Select a built-in 4 × 2 m vector concept or upload PNG/JPEG/WebP artwork. Enter physical width/height in centimetres, with a maximum finished height of 200 cm. The image keeps its original aspect; choose full-image fitting with margins or explicit cropping to fill the wall. The UI states when ratios differ.
2. In Mockup, upload a photograph from the actual camera. Position four corners of the intended wall plane in clockwise order from top left. Drag handles, use arrow keys (one preview pixel; Shift for ten), or enter normalized coordinates in the collapsed precision section. Off-frame corners are allowed within -200% to 300%.
3. The renderer computes a true planar homography and inverse-maps each destination pixel with bilinear source sampling. It rejects crossed, reversed, degenerate and invalid corner configurations. No camera pose or physical measurements are inferred from the image. A four-corner match is not independent calibration or reconstruction of 3D relief.
4. If a host, table or other foreground obscures the wall, import a same-aspect PNG mask: white preserves the original photograph, black applies artwork. Without a mask the app explicitly says that artwork may cover foreground. Masks do not recover new glass reflections, hair mattes or relighting.
5. Use Before/After, presentation mode or download the visible demo PNG. The wall preview is at most 1600 px wide; camera previews fit within 1200 × 1200 px. Demo PNGs are named `DEKA_DEMO_…`, not print masters. Uploaded photos retain their original content, including any photographed floor; the app adds no floor, stage or architecture.

## Data and compatibility

The additive `deka-wall-demo-v1` schema stores centimetre dimensions, explicit fit/crop mode, normalized four-corner coordinates, comparison position and an operator-declared verification checkbox. The checkbox is cleared when artwork, wall dimensions, fitting, photograph, mask or corner coordinates change. The declaration is labelled as operator evidence, not a certificate.

Original artwork/photo/mask blobs and the draft are kept in a separate local IndexedDB store. Quota/storage failures are reported and the user can export a JSON project containing source images. No image uploads, API calls or paid operations are made. User files are limited to 25 MB and 24 MP per image. Imports are validated before replacing the active project; failed imports retain the current draft. Existing `Wallprint Studio` projects are recognized and directed to `/production/`, without clearing any previous saved data.

## Verification

Core tests cover 120 projective transforms and inverses, all four corner matches, exact identity pixels, protected foreground RGBA, unchanged pixels outside the wall, explicit crop/fit and the 2 m gate. The native-canvas UI harness checks startup, uploads, mouse/keyboard corner edits, mask mismatch rejection, comparison, presentation, PNG download, source-image JSON round trip and legacy-project handoff. It does not establish browser layout/touch accessibility or photographic calibration. No supported managed browser-control runtime was available for live browser QA.
