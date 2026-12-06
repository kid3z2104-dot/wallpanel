# Rebuild and source cleanup review

This rebuild updates the existing DEKA Visual Lab Site. The Windows folder supplied in chat was not mounted in the Linux workspace and no ZIP of that folder was provided. No files in that Windows folder were inspected, changed or deleted.

## Correctness changes

- Project ZIPs now include the active Production source, actual SHA256, source-path manifest and referenced images. Identical bytes are included once. Missing or mismatched sources produce an explicitly incomplete backup. Opening a project and backing it up before reloading its source preserves the expected source/model and missing-file status.
- IndexedDB/localStorage failure no longer becomes a misleading successful-save message. In-memory files remain available to export. Transaction aborts reject instead of leaving the operation pending.
- Asset restoration hashes the actual cached/database bytes before accepting a project link. Invalid/mismatched SHA values remove stale pixels and request relinking.
- Raster blocks invalidate when a vector model is attached to an existing Image. Source-hash restoration refreshes the production preflight.
- A 0% Before/After setting, workspace, working-selection camera and bounded review report survive restoration.

## Reproducible build and cleanup

The Worker build uses Node24 without Python. Its print-worker ZIP takes only Dockerfile, README.md, requirements.txt and server.py; deterministic headers, CRC and path checks are covered by independent read-back. Build checksums are written to dist/build-manifest.json.

Root package/lockfile pin the native-canvas test dependency. npm scripts provide build, check, native read-back and conservative cleanup. Test fixtures use the operating system temporary directory, including shared Node/Python fixtures. The README documents Windows PowerShell and macOS/Linux setup.

Cleanup removed generated print-worker/tests Python bytecode caches and one unused projection helper. All runtime modules, material assets, native exporters, vendor licenses, installed skill provenance and user outputs were retained. Dependencies and development caches stay outside the deployed artifact.

## Validation

npm ci completed from the committed lockfile. DEKA_PYTHON was set to the available test virtualenv, then npm run check:native completed all 25 build/Node/native steps successfully. The suite covers global geometry, full-height vertical strips, exact overlap pixels, source backup/incomplete/quota/SHA cases, cache invalidation, state restoration, PDF/TIFF ICC and dimensions, native RGB16 read-back, PSD merged/layer/alpha read-back and mocked provider/encryption/isolation/idempotency contracts.

The Impeccable detector was run once on the changed files; it returned no findings. git diff --check passed. Static dependency/route and independent ZIP checksum/read-back checks passed. The tested Worker SHA256 is `87f96ffa80525b1b01c3f64dc12d7370e4e20349060c95049e7b56614b548a3d`.

## Remaining verification limits

No supported browser-control runtime was available, so responsive browser layout, real pointer/touch/assistive-technology behavior and WebGL rendered image quality were not visually verified. Native canvas, a fake DOM and a Three.js scene graph are the actual test evidence. Node emits an informational module-type autodetection warning for the mixed CommonJS/ESM source tree; the checks succeed.

No paid AI call or real-provider entitlement/credential check was made. These tests do not certify real camera calibration, material authenticity, a full-resolution commercial print master, PDF/X or a printer proof. Source backup restoration still requires extracting the ZIP and relinking its files; it is not a one-click ZIP importer.
