# Materials, tools and QA

## Pick the right tool

- [Google Flow image creation](https://support.google.com/flow/answer/16729550?hl=en) or [Magnific Image Generator](https://www.magnific.com/ai/docs/your-first-ai-image): make concept options from role-labeled references. Not for dimensional approval.
- [Chaos Veras](https://www.chaos.com/veras): try finish/architecture variations from SketchUp. Keep geometry-change control low where available; compare the result back to the modeled openings, panel lines and camera.
- [V-Ray for SketchUp](https://www.chaos.com/vray/sketchup) or [Blender camera manual](https://docs.blender.org/manual/en/latest/render/cameras.html): reconstruct geometry at measured dimensions and retain separate orthographic and live views. Keep depth, camera and finished material states under version control.

## Asset shortlist

| Source | Start with | Use |
| --- | --- | --- |
| [ambientCG](https://ambientcg.com/) | Search plain dark stone, warm brushed metal, fine black fabric | CC0 PBR material maps; use fabric only in camera previews, never in a wall-only export. |
| [Poly Haven stone](https://polyhaven.com/textures/stone) | Select one low-contrast stone without inset tiles or grout | CC0 stone texture; protect the head zone from distinct veins. |
| [Poly Haven Dark Wood](https://polyhaven.com/a/dark_wood) | Fine warm wood; alternative is a scanned walnut | This stock material is dark cherry/mahogany, not walnut. Use as proxy only; don't re-label it as a verified species. [License](https://polyhaven.com/license). |
| [ArchDaily: Interior Design](https://www.archdaily.com/search/projects/categories/interior-design) | Search charcoal stone walnut lobby, recessed bronze reveal, low relief feature wall | Lookbook only. Publication images are not assumed cleared for inclusion in the final artwork. |

For each chosen material, log asset name, exact URL, license, map sizes, intended physical coverage (mm), grain direction and which final layers use it. Use base color, roughness and normal/height where useful. Assess wood/stone repetition at full scale, not zoomed out. Prefer the shortest viable library: one charcoal stone, one dark wood, optional bronze, one preview-only floor material.

## Approval checklist

1. Load one reference for composition, one for materials or relief, and the actual camera plate separately. Reuse the same frame and lighting for A/B. Check white, cream, black and navy wardrobe in the crop; use flagged swatches if no presenter plate is approved.
2. Confirm the whole head sweep remains clear of accents; inspect fine grain and any slat moiré on actual video. Preserve see-through glass and look at reflections when the host moves.
3. Verify orthographic edge-to-edge geometry, dimension revision and total effective PPI: min(pixel_width / (width_mm / 25.4), pixel_height / (height_mm / 25.4)). A full 20.000 × 2.500 mm master at 100 PPI plans for approximately 78.740 × 9.843 px, not a single 4K AI render. Upsampling alone does not add source detail. Let the printer approve actual requirements.
4. Generate production strips from one approved global raster. Keep strip count separate from number of presenters; confirm full-height strip widths, bleed, overlap, ICC, join locations, and reading order with the printer. Check source-to-export dimensions, then open the TIFF and inspect strip overlaps and a physical 1:1 proof. Changes to master dimensions, crop, materials, or output settings invalidate related approvals.

## Fast checks for a consuming agent

- Three changed materials, one anchor: the face, crop and desk must not move.
- Wall 20 m with 2.500 mm provisional height: mark the preview 8:1, preserve the preset as distinct, and do not call the preview press-ready.
- Four fixed hosts: use four protected camera zones, not a repeated bright centerpiece or four print strips.
- Glass on an unmeasured cyclorama: keep it a mockup; list missing control points and verify foreground separately.

