---
name: deka-architecture-wall
description: Creates and reviews quiet-luxury architectural wall decal concepts for livestream studios, with a protected presenter zone, camera-matched mockup and a separate print master.
---

# DEKA Architecture Wall

Use this skill for wall-only concept images, livestream background mockups or a prepress review. A design request does not by itself authorize publishing, sending private images to outside services, ordering a proof or changing an existing Site.

## Route by outcome

- **Concept:** Read [the master image prompt](references/master-prompt.txt). Ask the generator for one architectural gesture per revision. As appropriate, prepare up to three genuinely different structural directions: Sculpted Horizon, Offset Monolith, Timber Gallery. Keep the same camera and material palette in A/B comparisons.
- **Camera mockup:** Use the actual locked frame, existing foreground and measured targets if available. Use computational compositing or the same rendered camera for quantitative checks; use AI-generated perspective only as an aesthetic preview.
- **Prepress:** Use a separately constructed orthographic wall master, never the camera composite or a stretched AI proof. Follow [materials and QA](references/materials-and-qa.md).

## Read the brief before creating artwork

In wallpanel, follow the project's AGENTS.md: finished wall height defaults to and is capped at 200 cm across app modes, and app previews omit floors and carpets. The 2,500 mm examples below are external design briefs, not values to import into this app. Do not change the app's cap or preview rules to fit an example.

Capture wall ID, revision, finished width/height, preset, physical openings, picture mode, camera crop, presenter axes, head/shoulder movement, height limit measured from the finished floor and reference roles. Separate measured dimensions from estimates. If no measurements are available, proceed with a labeled concept and identify which measurements unlock verification.

Do not silently combine the 4.000 × 2.500 mm legacy brief, 20.000 × 2.500 mm concept, or 16.802 × 2.500 mm four-position lobby preset. Use the active brief even when another default exists. Keep the 20 m concept threshold at 1,60 m; a different preset may carry a distinct approved limit. Never center the design on the room automatically when the host is off-axis.

## Camera-first composition

Protect head and shoulders for every active camera and normal presenter movement. Use matte dark-gray material with readable texture, not featureless black. Avoid bright lines, converging diagonals or seams crossing faces. Keep strong shapes below the configured elevation. For dark clothing, check edge visibility by lighting or a gentle lift in the backdrop, not by adding a bright halo.

Lock camera pose, lens/crop, lighting, presenter and glass desk when comparing. Preserve original opaque foreground; treat glass, edge reflections and spill separately. For a flat wall, use four measured corresponding points for alignment and a fifth independent check, not the curved edge of a cyclorama. Without measured points, mark the result as estimated. Do not use one unmeasured image to claim the source CAD was recovered.

## Deliver

Deliver only the requested artifacts. Distinguish `WALL_MASTER` (wall only, exact dimensions), `CAMERA_PREVIEW` (unchanged foreground and crop), and any separate real-build visualization. Include source/licensing notes, approval status and any blockers to printing. Keep private reference photos out of public repos or examples. See the checks in [materials and QA](references/materials-and-qa.md).

## DEKA Wall Design production standard (v2, 2026-12-09)

Activate for Vietnamese or English requests about wall design, wall decal, background, master PSD, auto layer, texture rebuild, architectural render, camera check or large-format wall print. Default 4,000 × 2,000 mm (2:1); explicit project dimensions override the design default, not application constraints. Prioritize presenter visibility, realistic architecture and editable production over decorative excess.

### 1. Creative direction
Quiet luxury / architectural minimalism, elegant, dark, tactile, premium. Explore structurally distinct concepts rather than recoloring one image: sculpted horizon, offset monolith, curved wings, folded relief, asymmetric timber gallery. Use references selectively for geometry, material and lighting; do not collage or copy. Keep a calm matte charcoal center behind MC; fine realistic stone pores, espresso walnut grain, restrained satin bronze and warm side grazing light. Put signature motifs below 1,600 mm by default, measured from finished floor; above this continue base material quietly. No bright V, halo, logo, text, excessive pattern, floor, ceiling, furniture or people in wall master. Render depth with bevels, relief, occlusion and realistic contacts, not flat vector styling. Use vector paths for geometry, not as a substitute for real material texture.

### 2. Rebuild from reference
Lock perimeter, composition, panel boundaries, proportions and camera alignment when preservation is requested. Analyze separate geometry, material, shadow and lighting. Auto layer is a starting segmentation, not recovered CAD or guaranteed editable vector. Rebuild curves and panel silhouettes as vector paths/masks; use 3D relief if required. Maintain independent editable masks, replaceable Smart Objects or equivalent material sources, and separate bevel, contact shadow, accent lighting and color adjustments. Name/group layers: locked reference (hidden), base, center stone, left/right stone relief, left/right walnut, bronze, shadow gaps, bevel/contact shadows, ambient, warm accent lights, grade, hidden guides. Preserve true-scale nonrepeating real/PBR material maps and document sources/rights. Use Photoshop/Illustrator for 2D editing, Blender/Cycles for orthographic 3D, Adobe Firefly/Magnific for bounded concept or texture tasks where available. Never claim a tool integration, native PSD feature or render was tested unless verified.

### 3. Camera validation
Use actual Cam A frame when available, unchanged MC, glass table, camera pose/crop and lighting. Check white, cream, black and navy clothing contrast, head/shoulder clearance, edge highlights, reflections, moire and realistic proportions. Keep print artwork separate from camera mockup and physical-build visualization. Label estimates and keep approvals versioned.

### 4. Detail and print pipeline
Reference → structural concepts → approve geometry → separate masks/layers → rebuild material detail → render/recompose → check 1:1 crop → enhance only if needed → upscale → merge → QC → master/export. Do not upscale deficient source first or claim interpolated pixels are native detail. Review 4000 × 2000 px is 25.4 PPI at 4 × 2 m; final 150 PPI is approximately 23622 × 11811 px, or 24000 × 12000 px at 152.4 PPI. Keep one global master; use 16-bit RGB where supported; preserve embedded ICC and confirm printer profile before conversion. PSD for review/editing, PSB or linked assets if PSD limits are exceeded; TIFF/PDF for production after validation. Keep scalable paths with raster material assets. Distinguish four physical vertical print strips from AI compute tiles: size compute regions including overlaps to verified tool pixel/output limits; never assume four AI jobs fit. Reuse native exporter; calculate strip widths, bleed and overlap from printer requirements, not number of MC positions. Check global seams, color and texture continuity, exact pixel dimensions, effective PPI, 100% crops, printer proof at 1:1, and reopen exported files. Mark review artwork NOT FOR PRINT until approval and print specs are verified.

### 5. Execution and acceptance
Prefer existing wallpanel repo and existing tools; avoid creating duplicate apps. Start with an editable review proof demonstrating independent geometry, real replaceable stone and accent light. Before paid enhancement, inspect source crops and obtain necessary authorization. Keep original and approved master locked; never overwrite blindly. Deliver editable source, preview, material provenance, revision manifest and QA results appropriate to requested scope. Do not publish private assets, secrets or company references. Report actual execution versus planned or untested steps.

### Regression cases
- User requests a new wall concept: 2:1 wall-only, calm MC zone, at least two distinct structural ideas when alternatives requested.
- User requests exact reference rebuild: preserve layout; material and light independently editable; no invented geometry changes.
- User requests 4 × 2 m print at 150 PPI: verify pixel dimensions, distinguish review from production, and respect compute limits.
- User requests mockup: preserve foreground/camera, do not bake MC into master.
- User requests unrelated portrait or investment advice: do not activate.
