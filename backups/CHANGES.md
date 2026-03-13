# Change Tracking - Paper Size Fix for Non-PDF Formats

## State 0 (Initial) - Current dev working state
- Files: `imageFileAssembler.ts.bak`, `svgFileAssembler.ts.bak`
- Design tiles at 300 DPI (1500x2100 for 5x7" design)
- Paper at 300 DPI (2550x3300 for Letter)
- Both in same unit system → grid calc correct, tiling correct
- Output: 2550x3300 pixels BUT DPI metadata = 72 (default)
- Physical size when viewed: 35.4x45.8" (WRONG, should be 8.5x11")

## State 1 - scaleByRatio + DPI metadata (FAILED)
- Files: `imageFileAssembler.ts.state1`, `svgFileAssembler.ts.state1`
- Changed spacing scaling AND DPI → introduced proportion differences

## State 2 - CSS pixel scaling + upscale canvas (FAILED)
- Files: `imageFileAssembler.ts.state2`, `svgFileAssembler.ts.state2`
- Scaled paper to CSS pixels → design bigger than paper → ZIP output

## State 3 - DPI metadata ONLY (CURRENT ✓)
- Files: `imageFileAssembler.ts.state3` (svgFileAssembler unchanged)
- Changes to imageFileAssembler.ts ONLY:
  1. Import `convertPixelPerInch` from units helper
  2. Add `setImageDPI()` method (same as chromiumFileHandler.setOutputImagePPI)
  3. After compositing, tag output buffers with correct DPI (e.g. 300)
- Grid calc: UNCHANGED
- Pixel dimensions: UNCHANGED (2550x3300)
- DPI metadata: 300 → physical size = 8.5x11" ✓
- Verified: matches PDF (612x792 pts = 8.5x11")

## Revert Commands
```bash
# Revert to State 0 (initial):
cp backups/imageFileAssembler.ts.bak lambdas/output/src/generator/imageFileAssembler.ts
cp backups/svgFileAssembler.ts.bak lambdas/output/src/generator/svgFileAssembler.ts

# Revert to State 3 (current):
cp backups/imageFileAssembler.ts.state3 lambdas/output/src/generator/imageFileAssembler.ts
cp backups/svgFileAssembler.ts.bak lambdas/output/src/generator/svgFileAssembler.ts
```
