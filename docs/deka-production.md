# DEKA production workflow

The DEKA preset uses 480 × 240 cm, side/core/side 120/240/120 cm, native TIFF16, nominal 150 PPI. Bleed 20 mm per edge, right overlap 10 mm, 30 mm numbers in a separate 40 mm trim band, and a 1251 mm printable roll are assumptions for printer confirmation. Camera preview assumptions are 4 m, horizontal FOV45°, camera height145 cm and MC standoff70 cm; replace these with measured values.

Geometry v5 uses cumulative physical boundaries on one integer raster: 28346 × 14173 pixels, cores7087/7086/7087/7086. Exact embedded density is149.997583 PPI for480×240cm. Older projects retain geometry v4 when imported, so existing strip edges do not move. Only full-height vertical production strips are permitted.

The browser retains its60 MP/file raster guard. Native mode downloads a job/script bundle; it does not pretend that downloading a bundle already produced TIFFs. Run the Python exporter on the Mac or a sufficiently provisioned machine with the exact final master. It never enlarges a final master. `--review` keeps native source pixels and marks outputs REVIEW_ONLY; those reports cannot approve final production.

Native export preserves uint16 source samples, adds edge-extended bleed and one-sided shared overlap, embeds exact rational density and an ICC profile, rereads every TIFF sample and compares all exported overlap pixels. RGB8 promoted toRGB16 gains container precision, not missing source tones. A real optional LittleCMS2 RGB16-to-CMYK16 conversion requires the printer's ICC. The current integration fixture verifies RGB16; a printer-specific CMYK proof still needs that actual profile.

Six explicit review stages and version snapshots are stored locally and exported in project JSON. Decisions carry the operator name and client clock, not a server-authenticated signature. A changed project signature invalidates the displayed approvals. Native QC must match the geometry fingerprint and preview-source hash and contain decoded file hashes and passing shared seams. Visual material inspection, camera review and a physical1:1 proof remain separate operator decisions.

AI processing tiles are separate from print strips. The helper computes the fewest full-height working tiles under its default100 MP output budget with8cm context and one supported scale. For4000×2000 to28346×14173 this is seven8× tiles, at most90.368 MP each. Blend normalized overlaps into one32000×16000 intermediate, resize the master once, then cut all print strips. The downloaded plan does not submit a paid batch or implement that stitch.

## Connected providers

The owner's own key stays AES-GCM encrypted server-side. Magnific MCP credentials are never copied into the Site. Adobe now supports asynchronous generation and ROI fill, optional structure reference and an OAuth-only connection check; see [adobe-api.md](adobe-api.md). Source-layer PSD delivery remains available. Raster masters do not automatically become genuine material/lighting layers.

Magnific REST routes use `https://api.magnific.com`, `x-magnific-api-key`, and idempotent local job IDs:

- Generation: `/v1/ai/text-to-image/nano-banana-2-1`; prompt, uppercase1K/2K/4K, supported aspect enum, optional `reference_images`. The API does not accept2:1 or arbitrary width/height. Crop to the wall aspect after review.
- Enhancement: `/v1/ai/image-upscaler-precision-v2`; `scale_factor`2–16 and `flavor` sublime/photo/photo_denoiser. Legacy precision jobs retain their original route.

Completed images are cached as soon as a submit/poll observes completion. Keep the app open until it confirms caching; there is no public webhook on this owner-private Site. Closing the app does not cancel provider billing. Uncached vendor URLs can expire. API contract tests use mocked vendor responses; live account acceptance, credits and actual photo quality need the user's configured key and a real job.

Official references checked for this change:

- https://docs.magnific.com/api-reference/text-to-image/nano-banana-2-1/generate
- https://docs.magnific.com/api-reference/image-upscaler-precision-v2/post-image-upscaler-precision-v2
- https://docs.magnific.com/quickstart

The included Espresso preview is an actual generated review image, not an approved print master. Its apparent material boundaries have not been certified to the architectural120/240/120cm allocation. Managed browser visual QA is unavailable without `cua_repl.js`; native canvas, Node and independent TIFF/PDF/PSD readback checks cover behavior and binary outputs, not browser layout or physical print quality.
