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
