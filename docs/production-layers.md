# Production with Adobe, Magnific and layers

The production workspace now offers a clear order: repair a raster region with Adobe Firefly, review/apply it, enhance the needed image/material with Magnific, review/apply it, then check print dimensions/PPI/profile and produce a 1:1 proof. Every paid submission still needs the visitor's connected API key and explicit cloud consent. There is no automatic paid chain. The existing encrypted credentials, job idempotency and source-hash checks are preserved.

Procedural artwork is different: its preview is not a print master. Print strips render from the artwork at the requested resolution. AI submission is blocked for this low-resolution preview; the user can export layers for Photoshop/material work instead. This protects the production source from being replaced by an upscale of a preview. The actual-size proof now samples the production raster blocks too, so procedural detail is not limited by the preview image.

## Editable source delivery

Each selected full-height vertical strip can be exported as a ZIP containing:

- PSD v1, RGB 8-bit, RLE compression, sRGB ICC and actual X/Y resolution. Named RGBA layers: material background, design forms with printable shadows, brand text and assembly numbering, when applicable. PSD text is rasterized; shapes/materials are grouped logical layers, not native Photoshop adjustment/effect objects.
- Source master SVG for procedural artwork, with named background/forms/brand groups and embedded textures. Its text remains separate; installed font and appearance must be checked in the editor.
- Layer manifest, exact print-panel coordinates, complete project snapshot and seam CSV.
- Editing/print handoff instructions.

A supplied flat image remains one image layer (with already applied AI edits merged) plus separate numbering. Original semantic layers cannot be recovered. Exporting PSD does not create extra image detail or convert 8-bit material into a real 16-bit capture.

Production strips are flattened from the same isolated logical groups, in the same order as PSD. A material/shadow layer is composited over the background once; no dependence on where a print strip is cut is introduced. The source and print strips share integer geometry, bleed and overlap. Changes made independently in Photoshop across a seam still need to be applied consistently to both overlapping files.

## Memory and print delivery

PSD source export is limited to 20 MP per strip and happens one strip at a time. The explicit “Chia dải vừa bộ nhớ PSD” action computes a narrower maximum width and validates it with the existing geometry planner. It preserves wall dimensions, PPI and full height, then updates the strip count. It never creates horizontal production cuts. No width change happens just by viewing or exporting.

PSD source remains RGB even if the print-output selector is CMYK. Final CMYK PDF/TIFF still needs a configured native print worker and the printer's own ICC. Neither PSD nor the current PDF export is PDF/X certified. No claim of a physical material/PBR match is made. Proof at actual size before production.

## Verification

Native-canvas integration checks cover complete ZIP generation, actual PSD source layers, matching seam pixels, reconstruction within 1 RGB quantization level (mean error below 0.25), vector master XML and the preview-AI regression. The pure width-fit check covers the default 4 m × 2.4 m/100 PPI scenario and preservation of its global pixel dimensions/full height. Pillow reads the merged PSD pixels and ICC; ImageMagick reads separate layers/alpha and resolution. RLE checks include repeated and literal rows crossing 128-byte boundaries.

Existing geometry, studio, PDF/TIFF read-back, material/design, build and API checks are also run. No paid Adobe/Magnific job was submitted. These checks do not establish successful live provider credentials or a native Photoshop/Illustrator round trip. Browser UI QA remains unavailable because the managed Sites browser-control helper is absent.
