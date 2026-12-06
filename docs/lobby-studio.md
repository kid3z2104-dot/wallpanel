# DEKA Lobby Studio

The existing Site retains its root wall tool, `/camera/` and `/frame/`. Open `/xuong-in/` for the enhanced Signature workspace. Existing projects, the default 200 cm wall, provider credentials and vertical production planner are retained.

## Operator workflow

1. In Design, enable **Sảnh dài** or apply the explicit 1680.2 × 200 cm / four-station preset. Dimensions in this panel are always centimetres; existing Production display units remain intact. The preset sets native output and 100 PPI for planning, not a printer certification.
2. Generate three structurally different layouts: Sculpted Horizon, Offset Monolith and Timber Gallery. Each preserves broad quiet regions with different low stone/timber transitions. Detail height defaults to 170 cm; existing projects retain their explicit value. The upper wall darkens, without any floor in the preview.
3. Choose each MC station, adjust its wall axis, unlock Camera when necessary and save that station's camera. All concepts use the same selected station, exposure and foreground. Camera values remain operator assumptions until measured and checked at the set.
4. Edit source layers with translation, positive scale, material, visibility, lock and occlusion order. Curvature controls the parametric lobby transitions. Hidden layers stay selectable. Unlocking a layer is a separate apply step. Undo/redo retains ten parameter snapshots in the current session; project backups preserve the current design, not session undo history.
5. Import textures and declare coverage in centimetres, grain rotation, source and rights. Images are embedded as PNG, capped at 1024 px on the longest side and 2.4 MB combined encoded texture payload. The original source SHA is metadata, not the checksum of the resampled image. Keep full-resolution originals outside the app for external rendering. Texture PPI uses the embedded dimensions and declared coverage; it is independent from sharp vector geometry. The app warns about insufficient PPI and repeating texture; it does not certify scanned PBR materials.
6. In Compose, inspect four labelled wardrobe illustrations against the active 2D camera. They are silhouettes, not edits of the user's host. The reported contrast samples the background at two shoulder-side locations. It is a heuristic, not WCAG suitability, calibrated exposure or an objective design score. Review head lines, glass reflections, green spill and the real MC photo separately. Run again and enter a note before recording an exception/review.
7. Transfer the orthographic artwork to Production. A material/design change revokes relevant production decisions and native QC; re-transfer the updated source before approving the next master. Inspect final detail at 100%, native decoded overlaps and a 1:1 print proof.

## Source and output

`params.lobby` is additive project data: design style, stations with camera overrides, stable-ID layer edits/order and material payload/metadata. Legacy Signature state stays version 1. `lobbyReview` stores an operator note, client time and the reviewed scene fingerprint. Project ZIP/JSON and `signaturePrintModel` retain source geometry and embedded textures. No new cloud endpoints or stored credentials are introduced. AI scene metadata omits texture pixel payloads.

**Tải nguồn SVG / layer / handoff** exports the actual orthographic SVG, ordered scene JSON, layer manifest, project and 1600 px transparent review layers. It contains no MC, floor or table. This is an external Blender/Adobe handoff, not a ready-made Blender scene or a final high-resolution raster. SVG dimensions are centimetres; in Blender convert 1 cm to 0.01 m, check imported curves, attach original material maps and create an orthographic render camera.

TIFF export reuses the existing canonical global raster and native workflow. Print panels are full-height vertical strips determined by media width; MC stations do not determine print count. AI grids may have processing rows. Bleed, overlap, ICC conversion and trim-off numbering remain separate. Flat print relief/highlight is artwork, not real depth, LED emission or parallax. TIFF16 does not restore precision absent from source material. PDF/X and BigTIFF are not claimed.

## Verification and deployment

The added suites cover long-wall geometry, distinct layouts, four camera axes, hidden/locked/reordered layers, undo/redo, texture scale/rotation and persistence, SVG source, wardrobe review invalidation, source ZIP and production handoff. Production tests compare actual shared seam pixels from canonical raster blocks. Existing Node/Python TIFF decoding and API mock suites remain applicable.

Native canvas renders of the three layouts were inspected; this is not browser/GPU visual QA. No supported `cua_repl.js` browser runtime was available. Live browser layout, pointer/touch, GPU rendering, paid Adobe/Magnific jobs, a full 16.802 m physical print and a Blender round trip remain unverified. Native API tests use mocks, not live provider calls.

The existing Site's identity, audience and routes are preserved. The public GitHub source mirror is exported with `node scripts/export-public-source.mjs --out /workspace/output/<new-name>`. It omits built artifacts and private source history and replaces personal/reference bitmap media with labelled omission cards. Runtime secrets and user project data are excluded.

## Wall-only update
The current user policy limits finished wall height to 200 cm. All presets default to 200 cm; imported older projects are migrated to this height and their stale workflow/pipeline approvals are discarded. Native TIFF validation also rejects finished walls over 200 cm. Bleed/margins/trim-off bands may extend file height beyond the finished wall. Floor/carpet meshes and drawn ground surfaces are removed from wall and camera previews; uploaded/reference photographs retain their original pixels. Root defaults to wall view at 2:1.
