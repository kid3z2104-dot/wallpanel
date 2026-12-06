# Wallprint Studio

Work on the existing private Site; preserve `.openai/hosting.json` identity and access.

## Product invariants

- Print panels are full-height vertical strips only. Never introduce horizontal production cuts, even to satisfy a memory or length limit.
- Default wall height is 200 cm (2 m); retain explicitly loaded project dimensions.
- Keep the global integer raster and uniform physical pixel pitch, shared overlap coordinates, ICC metadata and separate bleed/margin/numbering band.
- 2D material previews are procedural. The optional GPU3D renderer uses procedural PBR maps; this does not certify scanned materials, calibrated optics or physical lighting. Decal is one flat wall without architectural parallax. Physical panel shadows stay out of production artwork.
- Preserve user-scoped encrypted provider keys and explicit consent for paid cloud work. No fake API successes.

## Project skills

Read `.agents/skills/impeccable/SKILL.md` for frontend refinement. This app is an **Operate** surface: use the user-approved Signature obsidian/graphite identity in DESIGN.md and prioritize task clarity, readable controls and keyboard access. Source context is in PRODUCT.md and DESIGN.md. Upstream provenance is in `.agents/skills/UPSTREAM.json`.

Read `.agents/skills/webapp-testing/SKILL.md` when browser verification is supported. Installed skill files do not provide a browser runtime. Managed Sites preview rules take precedence: without `cua_repl.js`, do not install a browser or improvise a replacement browser-control path. Report visual QA limits and use appropriate existing checks.

The manual skill installation does not register hooks or agents, change permissions, or add runtime dependencies to the hosted app. Do not activate live overlays, auto-apply helpers or global settings as a side effect of a frontend fix.

## Validation

Use focused tests for changes, and `node scripts/build.mjs` for the Worker artifact. Geometry, materials and output tests are under `tests/`; `verify.cjs` covers core geometry and binary packaging. Keep development skill files out of the deployed archive.

## Current wall-only policy
User override: default and maximum wall height is 200 cm (2 m), across all project modes. Remove floor/carpet from design and camera preview. Legacy projects taller than 2 m migrate to 2 m and lose stale production approvals. Physical file height may exceed 2 m only for bleed/margins/numbering, not the finished wall.
