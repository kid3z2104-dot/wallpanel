# Final Production

Final Production extends the existing Production workspace. Saved projects, the five Signature tabs, camera logic, provider credentials and full-height print-strip policy are retained.

## Workflow

1. Load an orthographic master, or prepare a 4K redesign prompt and review/apply the provider result. The prompt requests detail below 170 cm from the floor, a calm MC zone, authentic materials and a darkening upper wall. Carpet belongs to the camera scene and is excluded from wall artwork.
2. Use parametric source layers, or import ordered equal-frame PNG RGBA layers. Flat-image Auto Layers is a Magnific Designer handoff: no public own-key REST decomposition contract could be substantiated. Writing PSD does not recreate hidden original objects.
3. Set four physical print panels when media width, length and raster constraints permit. The helper preserves height/PPI and accounts for rounded pixel pitch. Insufficient media width is an error, never a reason for horizontal print cuts.
4. Plan the AI grid. Rows/columns and context are separate from print panels, bleed, overlap, machine margins and numbering. Automatic fitting targets <=2 MP input and <=48 MP output per tile as local transport/memory budgets, not provider guarantees. A source needing more than one 16x upscale is rejected; obtain a larger master.
5. Consent to the complete displayed grid. Each tile is a potentially paid API request; the app has no live REST price quote. It submits sequentially with Precision V2/sublime, caches completed results through the owner-scoped backend, validates exact dimensions and retains resumable state.
6. Recover progress without new paid submissions. Deterministic request IDs bind batch, plan, tile and source. The server enforces the derivation and input SHA, preventing duplicate charges from two tabs. Missing cloud records stop the batch; unknown outcomes are not retried silently. Downloaded pipeline state can be imported again, and its plan SHA is verified before recovery or merging.
7. Merge on one global raster. Browser work runs off-thread when Worker is available. Native merging uses disk-backed RGB16 arrays, output checksum verification, normalized overlap weights and one global antialiased Lanczos3 downsample. Individual tile outputs are never stretched to hide errors.
8. Inspect the master at 100%. Raw overlap differences are heuristic warnings, not proof of geometric alignment. Approval binds to the source, crop, geometry and output settings and is invalidated when those change.
9. Export lossless browser TIFF RGB8 when resolution/memory permit, or use native TIFF16 for large panels. Print regions come from the shared master; outer bleed extends global edges. Native output is decoded again and overlapping regions are compared.

## Layers

Signature artwork provides ordered logical material/geometry layers and upper-wall shading. Grouping preserves occlusion order. Production flattens those same groups for PSD/TIFF. Older vector projects without the new detail-height parameter retain their original geometry.

Imported PNG layers retain their actual pixels, alpha, filenames and order. Project backups include those sources and flag missing editable layers. Native source delivery includes SVG when applicable; rasterize it at the exact job dimensions before native export, rather than supplying its preview PNG.

PSD remains RGB8 with the existing 20 MP/strip limit. Do not change four agreed physical panels merely to satisfy that memory limit; retain SVG/layer sources or use an appropriate external editor.

## Native package

The package contains the geometry job, project, sRGB ICC, grid plan when needed, received tiles, a results checksum manifest, process_grid.py, export_native.py and requirements. It contains no API credentials and makes no AI calls.

Install Python 3.10+ and the provided requirements. For a completed result bundle:

    python process_grid.py finalize --plan grid-plan.json --tiles tiles --icc sRGB.icc --job job.json --out delivery-v1

This merges the master and runs the full-height TIFF16 exporter/read-back QC. For CMYK add --printer-icc printer.icc with the real printer profile. Use a new output directory for every revision.

For external result files, deliberately index the files first:

    python process_grid.py index --plan grid-plan.json --tiles tiles --out tiles/results-manifest.json

This marks provider origin unverified. Do not overwrite expected checksums to conceal changed files. App manifests bind output SHA256 values and filenames to the exact grid-plan file. Missing, incomplete, tampered or wrong-plan result sets are rejected.

To prepare inputs when needed:

    python process_grid.py prepare --plan grid-plan.json --source source-original.png --icc sRGB.icc --out inputs-v1

Use the source's real extension. Preparation checks source hash/dimensions, converts tagged colors to the RGB working profile and explicitly creates RGB8 API inputs, flattening alpha over white. Retain the original high-bit-depth source. Untagged CMYK is rejected.

If a master already has the exact final pixel dimensions, skip grid merging and run export_native.py directly. Exact-sized masters are not cropped again because of integer aspect-ratio rounding.

Import delivery-v1/print/qc-report.json into the same original project/source snapshot used to make the job. QC binds geometry, source, crop, color mode, actual ICC digest and numbering settings. Legacy reports remain saved but require a new native export to satisfy the updated final-QC gate.

## Verification limits

- Native merging needs scratch space for tile maps, the intermediate raster and output. The app estimates it and the CLI checks free disk space.
- TIFF16 does not restore tonal precision absent from an RGB8 provider result. Reports record original tile depth.
- No PDF/X, BigTIFF, authentic scanned-material, physical-relief-from-decal, independent calibration or printer-proof certification is claimed.
- Browser export checks shared source pixels and file hashes; native export decodes generated TIFFs. Neither replaces visual seam review or a 1:1 print proof.
- Provider contracts were tested with mocks; no live paid generation or entitlement check was performed.
- Supported browser/GPU tooling was unavailable. Native canvas, fake DOM, a Node Worker adapter and Three.js scene-graph tests are the evidence. Live browser layout/Worker transport, actual touch/accessibility behavior and GPU-rendered quality remain unverified.
