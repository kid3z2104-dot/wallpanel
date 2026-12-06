# Signature Edition implementation and evidence

The update extends the existing private Site. It preserves the App/version2 JSON marker, geometryVersions4/5, explicit loaded wall dimensions, default2.4m height, vertical-only print strips, global integer raster, shared overlaps, ICC/nativeTIFF16 and source-layerPSD workflows, and the authenticated Adobe/Magnific job integration.

## Main workflow

1. Design: load a background or generate three distinct parametric architectural families. Curvature, edge proportion, rhythm, depth, shadow gap, density, symmetry, hero width, negative space and materials are editable. Some controls apply specifically to their family's geometry.
2. Camera: locked by default. Switch between active horizontal FOV and sensor-width×active-crop/focal-length calculation. Position, yaw, pitch and roll project the same scene. Plan, side and wall views share those inputs. Operator measurement claims carry notes; no checkbox creates independent calibration.
3. Compose: load the original MC/table group, an optional white-preserve/black-remove mask, propsPNG and Before image. Original alpha or a provided mask is preferred. Color key is an explicitly selected approximation; hair, translucent glass and reflections require review. SourceRGB is retained, aspect-preserving fit prevents stretching, and mismatched mask aspect is rejected. Photos are2D layers; moving the virtual camera does not reconstruct their depth/parallax.
4. Compare: three concepts use the same camera, lighting and foreground. Use native range input or pointer drag to wipe Before/After. Original uploaded Before imagery may have different camera/light conditions; the app says so. Frozen concept parameters are re-rendered in the current shared scene, rather than comparing differently lit screenshots.
5. Production: hand off orthographic source only. Camera perspective, host, table, floor and physical cast shadows are excluded. Parametric sources render directly into the existing canonical block grid for browser exports; native packages include editable groupedSVG to rasterize at the exact final master dimensions. Image masters retain their real source resolution. Large native production still requires the real final master and nativeQC.

The prior design workspace remains available under advanced Production tools. An existing stored legacy camera is migrated before first Signature use; old project imports migrate explicitly. Signature fields are additive and its print-source model is rebuilt from validated parameters after the matching source SHA256 is reloaded.

## Rendering truth

2D uses an exact affine path for a level/front-on wall and a bounded triangular approximation for projective poses. True3D uses Three.js0.187.0, a perspective camera, actual primitive/extruded geometry, procedural color/bump/roughness maps, metalness/bronze anisotropy, an environment generated with RoomEnvironment, shadows, optionalSSAO, transmission/IOR for a proposed glass table and sRGB/ACES output. These are rendering techniques, not proof of measured material BRDF, photometric lighting, lens distortion, depth of field or a calibrated real studio. The GPU path is lazy and falls back with an explicit message when unavailable. Flat decal/image artwork is mapped onto ONE flat wall, not separate protruding decorative geometry.

A foreground photo may already contain a glass table/reflection; the proposed3D table is off by default to avoid adding a second table. Changing the virtual background cannot physically recompute reflections already baked into aJPEG. A supplied alpha/matte and separate passes remain necessary for that task.

The default preview reuses the existing generated Espresso review image with its prior provenance; it is not newly user-approved. The new chat's MC/table/reference image binaries were not present in the local attachment directory. The app therefore provides explicit uploads and does not claim those specific images have been incorporated or segmented.

## Critic and AI

Weights: host25, architectural creativity20, material20, camera15, refinement10, production10. Missing host/matte or material evidence stays unknown; the interface shows a subtotal and covered weight. Geometric checks catch bright shape segments near the assumed head box and invalid camera placement. The head box itself uses entered dimensions, not automatic face analysis. Three weaknesses stay visible. Each new parametric or AI-proposed concept runs a bounded local critique/refinement pass, recording before/after parameters and unresolved evidence. Manual refinement remains available; it does not synthesize missing real-world measurements. Working selection is not final print approval.

Optional Gemini uses an encrypted per-owner key, explicit image/brief consent, at most12 preview images, a fixed stable `gemini-3.8-flash` endpoint and a single structured-JSON request. Six role perspectives must be unique and three concept families must differ. Model output is locally validated and cannot execute code or rewrite camera/lighting. Incomplete, blocked or malformed output is not substituted with a fake successful report. Local request IDs prevent repeat billing, pending context prevents applying an old response to a changed scene, and cloud data deletion includes analysis records. No real Gemini/Adobe/Magnific paid job was run for this release.

Official Gemini contracts used:

- https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
- https://ai.google.dev/gemini-api/docs/generate-content/structured-output
- https://ai.google.dev/gemini-api/docs/generate-content/image-understanding
- https://ai.google.dev/api/generate-content

## Asset persistence

Images remain local until a permitted cloud operation. IndexedDB stores immutable source blobs; projectJSON carries bounded metadata andSHA256. ProjectZIP includes those source assets; relinking the same bytes restores identities. Missing local blobs stay visibly missing, not replaced by synthetic stand-ins. Removing an asset from the current composition does not erase blobs used by older local project versions; browser storage can be cleared by the operator.

## Verification and remaining limits

Focused tests cover162 camera poses against Three.js projection, inverse rays, six different topologies, three unique session concepts, bounded state restoration, actual matteRGB retention, mask aspect rejection, six2D material previews/SVG dimensions, five-workspace initialization, camera locks, Before/After pixel differences, presentation, projectZIP/SVG, legacy migration, canonical print overlaps and the mocked Gemini REST/vision contract and isolation/idempotency/error paths.

An observed native-canvas memory failure in the first projective mockup was fixed with a single affine draw where exact and cropped, bounded mesh patches otherwise. The corrected render tests are rerun as part of validation.

Managed browser QA is unavailable without `cua_repl.js`. These tests do not establish final desktop/mobile visual layout, touch behavior, GPU/PBR frame quality, physical camera calibration, printer color matching, the new chat's real host/matte quality or live Gemini account acceptance. Test the real set and print1:1 before final approval.

Rebuild vendor dependency reproducibly with `npm ci --prefix scripts/renderer-build` then `npm run build --prefix scripts/renderer-build`. Three.jsMIT license is bundled in client/vendor/THREE-LICENSE.txt. This adds one renderer dependency and a build-only bundler, no frontend framework or automatic hooks.

The one-pass mechanical UI review found inherited low-contrast placeholders and a legacy production guide without an inset; Signature overrides now provide readable placeholders and20px guide padding. Hidden comparison-image placeholders and a legacy green shadow declaration overridden by neutral Signature styling were reviewed as context-dependent findings. No detector exceptions, hooks or repeated score scans were enabled.
