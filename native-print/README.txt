DEKA WALL STUDIO — native RGB16 / CMYK16 TIFF

This bundle contains a geometry snapshot, its fingerprint, source-preview hash,
decision/version log, a Python exporter and sRGB ICC. It makes no AI requests.
It never resizes a production master or creates horizontal production cuts.

Install Python 3.10 or later. In this folder:
  python3 -m venv .venv
  .venv/bin/python -m pip install -r requirements.txt

For the production master, at the EXACT pixel dimensions listed in job.json:
  .venv/bin/python export_native.py --job job.json --master /path/to/MASTER.tif --out output-v1

For CMYK, choose CMYK in the app before downloading this bundle, then supply
the printer's real ICC profile:
  .venv/bin/python export_native.py --job job.json --master /path/to/MASTER.tif --out output-cmyk-v1 --icc /path/to/printer.icc
LittleCMS2 is required for color conversion (macOS: brew install little-cms2).
The exporter performs an RGB16-to-CMYK16 transform; embedding an ICC alone is
not a color conversion. Untagged RGB input is explicitly assumed sRGB and
recorded in the report. A 16-bit container cannot recover absent source tones.

For a low-resolution layout review, retaining the native source pixels:
  .venv/bin/python export_native.py --job job.json --master /path/to/master-preview.png --out review-v1 --review
Review output has REVIEW_ONLY filenames and a review_only report. It does not
unlock final enhancement/seam/print approval in the app.

Use a NEW output folder for every revision. Export can require several GiB of
scratch space. The image data are disk-mapped; the geometry and overlapping
pixels are shared, and outer bleed is extended from the master edge.

Import output-v1/qc-report.json into the same project version in the app.
The exporter reads back all 16-bit TIFF pixels, validates dimensions and ICC,
and compares the actual overlap pixels of adjacent strips. A report is a local
operator result, not a cryptographically signed third-party certificate.
Inspect materials and camera framing, then print a 1:1 proof before approval.

Full-height strips only. Numbering is in a separate trim-off band by default.
Do not resize or auto-align individual final files. If you edit across a seam,
update the canonical master and re-export every affected print strip.
