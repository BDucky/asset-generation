# Change Tracking

## State 0: Initial State (before any changes)
Baseline state of the codebase as of 2026-03-11.

## State 1: Scale design to paper size for non-tiled output (2026-03-11)

### Problem
When downloading a design without tiling (multiplePerPage=FALSE), the output file kept the design's default size instead of matching the selected paper size. E.g., a 5x7in design downloaded at letter size (8.5x11in) would still be 5x7in.

### Changes

**File: `lambdas/output/src/generator/fileAssembler.ts`**

1. **Added imports** (lines 8, 12):
   - `import * as gm from 'gm';` — for ImageMagick image resizing
   - `import { getSvgDimensions } from '@output/helpers/utils-svg';` — for reading SVG dimensions

2. **Modified `assembleOutputFile()` method** (after line 68):
   - Added paper-size-differs-from-design-size detection for non-tiled image/SVG output
   - When paper size differs by >1px, routes to new scaling methods instead of `assembleZipFile()`

3. **Added new private methods**:
   - `getImageDimensions(buffer)` — reads image dimensions via ImageMagick
   - `resizeImageBuffer(buffer, width, height)` — resizes an image buffer to exact dimensions using `!` flag (ignore aspect ratio)
   - `assembleScaledImageZip(output, dirName, paperWidth, paperHeight)` — scales all image pages to paper size, outputs single file or zip
   - `assembleScaledSvgZip(output, dirName, paperWidth, paperHeight)` — scales all SVG pages to paper size, outputs single file or zip
   - `scaleSvgToPaperSize(svgString, targetWidth, targetHeight)` — modifies SVG root element's width/height to paper size and preserves viewBox for proper content scaling

**File: `lambdas/output/src/generator/finalizeOutputGenerator.ts`**

4. **Modified `generator()` method** (line 58):
   - **Original**: `const shouldAssembleFile = event.outputFormat === OutputFormat.ZIP || (isPDF && event.process !== OutputProcess.FULFILLMENT) || (isImageFormat && needsTiling);`
   - **New**: Added `needsScaling` condition — when image format has a paper size specified (`outputWidth`/`outputHeight` > 0) and no tiling, still routes through `FileAssembler.assembleOutputFile()` so the scaling logic in `fileAssembler.ts` can resize to paper size.

### How to revert to State 0
1. Restore `lambdas/output/src/generator/fileAssembler.ts`:
   - Remove `import * as gm from 'gm';` (line 8)
   - Remove `import { getSvgDimensions } from '@output/helpers/utils-svg';` (line 12)
   - Remove the paper-size scaling block before `return await this.assembleZipFile(output, dirName);`
   - Remove all new methods: `getImageDimensions`, `resizeImageBuffer`, `assembleScaledImageZip`, `assembleScaledSvgZip`, `scaleSvgToPaperSize`
2. Restore `lambdas/output/src/generator/finalizeOutputGenerator.ts`:
   - Remove the `hasPaperSize` and `needsScaling` variables
   - Remove `|| needsScaling` from the `shouldAssembleFile` condition
