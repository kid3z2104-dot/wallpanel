# DEKA Visual Lab — Signature Edition

## Product truth

A Vietnamese tool for designing and preparing wall decals/panels for livestreams, MC appearances and studio backgrounds. Users work on a MacBook and occasionally use cloud AI. They need to see the camera composition, keep the host distinct from the wall, and export accurately aligned full-height vertical print strips.

## Primary jobs

1. Set actual wall/main/side dimensions, normally 2 m high.
2. Choose original artwork/materials or upload an image; inspect the host, logo and camera region.
3. Generate a master or run a provider-backed ROI edit/upscale, then review it before applying.
4. Check full-height strip geometry and review gates; export browser PDF/TIFF/PNG or a native TIFF16 bundle for larger panels.

## Constraints

Only vertical strips; no horizontal cuts. RGB export works locally. CMYK requires a separately configured native worker and printer ICC. PDF/X and BigTIFF are not certified/supported. The Signature camera uses a parameterized perspective model with pose and lens/HFOV controls; the legacy lab retains its front-on model. Neither is independently calibrated; warnings remain heuristic. Browser rendering limits must produce actionable errors or narrower vertical strips.

## Interaction priorities

Separate design work from production work, keep geometry visible, name actions by their outcome, and keep fields legible. Preserve material artwork and production behavior during frontend polish. Prefer native form controls, semantic tabs, local processing and reversible edits. No marketing or sales-performance claims.

This context is derived from the user's established instructions and implemented behavior, not a new user interview.

DEKA production details, review limits and live API contracts are recorded in [docs/deka-production.md](docs/deka-production.md). Decisions and versions are local, exportable records. Native export checks a real final master and its pixels; it never infers detail from DPI metadata.

Adobe Firefly supports asynchronous master generation, optional structure references, selected-area fill and an OAuth-only connection check. Setup and verification limits are in [docs/adobe-api.md](docs/adobe-api.md).

## Signature Edition

Five workspaces share one camera/lighting/foreground scene. Six distinct architectural families support three-concept sessions, local critique/refinement and heuristic evidence-aware review. Compare uses an actual Before/After wipe. Compose imports foreground/masks/props and retains source pixels; references and assets persist in IndexedDB and export with a projectZIP. Cross-device project import relinks source images by SHA256. New2D projective mockup and optional WebGL3D/PBR modes are explicitly separate; there is no independent calibration or scan certification. Optional own-key Gemini analysis produces six expert perspectives and three structurally distinct concepts. See docs/signature-edition.md.

## Final Production

Production implements separate AI grids, batch consent, deterministic request IDs, source/input/result checksums, recovery imports, canonical merge, source/imported layers and browser/native TIFF. Native QC binds complete output settings and profile digest. Raster Auto Layers uses a Designer handoff. See [Final Production](docs/final-production.md).

## Current focused demo experience
The primary routes `/` and `/xuong-in/` now serve a two-workspace wall demo: orthographic wall artwork and four-corner photographic camera mockup. No floor, AI/score/layer/grid tools on the primary screen. Max finished height remains 200 cm. `/production/` preserves previous engineering/print work and old projects; technical links are collapsed. See docs/wall-demo.md for pixel mapping, source handling and verification limits.
