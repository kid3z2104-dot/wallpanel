# Final Production verification

The complete native check runner passed all 31 build/Node/Python steps for this implementation. The tested Worker SHA256 is `7da3458e15f0bdb81397054cee7ecb0ab7aac72346b6341b537f3f527dda2a5d`.

## Evidence

- 36 two-dimensional grid configurations reconstruct exact known pixels; uncovered regions, alpha, insufficient scale, incorrect returned dimensions and memory overflow are rejected.
- Source/input/output SHA values and the grid-plan checksum bind batch work. Deterministic batch/tile request IDs are enforced by the backend. Mocked concurrent-tab submissions charge once per tile, unknown/missing records stop, stale source and modified recovery plans cannot be reused.
- Appearance approval is invalidated by crop/print changes. Native output fingerprints include source, geometry, crop, color mode, actual ICC digest and numbering. Modified jobs and ICC bytes are rejected.
- Browser canvas/encoder integration completes a mocked 4-job batch, resumes without additional paid submission, restores result files/state, imports actual PNG layers, merges, checks review gates and exports 4 TIFF files. An independent Pillow reader validates TIFF ICC, dimensions, hashes and exact reconstruction of the merged master from all four cores.
- Native tests decode PNG16 tiles, verify expected result hashes, preserve every 16-bit sample when no resampling is needed, verify global Lanczos3 sampling/antialiasing, create/read back TIFF16 with ICC and run finalization into four bleed/overlap panels. Same-size tampering, wrong dimensions, stale settings and changed ICC contents are rejected.
- Existing layouts, vertical-strip policy, materials, camera math, PSD layers/alpha, PDF page boxes and provider encryption/isolation/idempotency checks also pass.
- Static routes/dependencies, deterministic print-worker packaging and build checksums pass. git diff --check passes.

## Mechanical and visual review

The Impeccable detector ran once after the main UI extension. It returned 3 legacy warnings: two empty image elements are hidden AI comparison slots populated before display; a green dialog shadow declaration is overridden by the existing neutral Signature styles. They were inspected rather than replaced with artificial image placeholders. The detector was not rerun to manufacture a clean score.

No supported managed browser-control runtime was available. Native canvas/fake-DOM, Node Worker transport and Three.js scene graphs are the actual evidence. Browser rendering/layout/Worker transport, real pointer/touch/accessibility behavior and GPU image quality remain unverified. No live paid provider work or real-provider entitlement check was run. These tests do not certify artistic excellence, actual calibration, original high-bit-depth capture or a printer proof.

## Delivery scope

Raster Auto Layers uses an honest Magnific Designer handoff; there is no invented public REST decomposition endpoint. Parametric artwork has real source-derived layers, imported PNG layers retain actual pixels/alpha, and large TIFF16 output uses the native package. Downloading that package is not itself a completed commercial print export. See final-production.md for the executable workflow and limits.
