# DEKA change validation

Covered by the focused production tests and existing regression suites:

- Geometry v5 cumulative boundaries, exact four native150PPI strips, legacyv4 edges, retained browser60MP cap and vertical-only constraints.
- Seven context tiles within100MP each; local review stages and stale/review-only QC rejection.
- Frontend module initialization with native-canvas DOM harness, new preset, decision log, nativeZIP download and generation without a source image.
- Actual nativeRGB16 TIFF pixel preservation, exact physical size and embedded ICC, exported shared-overlap equality, wrong-size production rejection and REVIEW_ONLY outputs.
- Magnific generation/PrecisionV2 REST request contracts, owner isolation, encrypted credentials, paid submission idempotency and immediate result caching with mocked vendors.
- Existing camera/material/rendering, ROI, PNG/PDF/TIFF and layeredPSD binary readback regressions.

Manual Impeccable detector ran once for this turn. Its dialog-shadow finding was changed to neutral black; empty-editor text gained an inset. The two comparison images deliberately lack a URL while their entire comparison container is hidden; real URLs are assigned before showing it. The editor canvas intentionally fills its container so selection coordinates match its rendered rectangle; padding that wrapper would change ROI mapping. Those findings were reviewed, not hidden by detector exceptions or a repeated scan.

No managed browser runtime (`cua_repl.js`) is available, so actual desktop/mobile layout, touch and accessibility conformance are not asserted. Native/PDF readback does not prove a printer-specific CMYK profile or physical1:1 appearance. Live REST jobs require the user's own connected provider key; no connector token was copied into the app.
