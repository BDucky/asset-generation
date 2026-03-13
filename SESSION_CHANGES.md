# Change Tracker

> This project has **no git tracking**. This file serves as the change log and revert system.

## How to Use

- Each **Snapshot** is a numbered checkpoint representing the codebase state after a set of changes.
- **Current State** indicates which snapshot the codebase is at right now.
- To **revert to a previous snapshot**, follow the Revert Instructions for all later snapshots **in reverse order** (newest first).
- Snapshots are listed **newest-first** for easy scanning.

---

## Current State: Snapshot #4

---

## Snapshot #4 — 2026-02-27 — Add SVG Tiling Support (Fit Multiples Per Page)

Synced SVG format support for the "Fit Multiples Per Page" feature from `service-asset-generation`. Updated with compositing fixes after initial sync.

### Changes

| File | Change Type | What Changed |
|------|-------------|--------------|
| `lambdas/output/src/generator/svgFileAssembler.ts` | **Added** | New file. SVG tiling assembler. Uses `TilingGridCalculator` for grid layout, composes nested `<svg>` elements onto a paper-sized SVG canvas. Key details: preserves original `viewBox` on nested SVGs for correct scaling, uses `rotate(-90)` (CCW, matching ImageMagick) for rotated tiles, positions with `designWidth`/`designHeight` directly instead of calculated tile dimensions. |
| `lambdas/output/src/generator/fileAssembler.ts` | **Modified** | Added `import { SvgFileAssembler }`. Added `isSvgFormat` detection and routing to new `assembleSvgFile()` method. Added `assembleSvgFile()` private static method (with LOCAL TEST filesystem write). |
| `lambdas/output/src/generator/finalizeOutputGenerator.ts` | **Modified** | Added `OutputFormat.SVG` to the `isImageFormat` condition so SVG triggers the tiling path. |

### Revert Instructions

To revert Snapshot #4 back to Snapshot #3:

1. **`svgFileAssembler.ts`** — Delete the file:
   ```bash
   rm lambdas/output/src/generator/svgFileAssembler.ts
   ```

2. **`fileAssembler.ts`** — Remove SVG tiling additions:
   - Remove the `import { SvgFileAssembler }` line
   - Remove `const isSvgFormat = pageExtension === 'svg';`
   - Remove the `if (needsTiling && isSvgFormat)` block (3 lines)
   - Remove the entire `assembleSvgFile()` method

3. **`finalizeOutputGenerator.ts`** — Remove SVG from the condition:
   ```
   Change:  || event.outputFormat === OutputFormat.SVG
   Back to: (remove this part from the isImageFormat line)
   ```

---

## Snapshot #3 — 2026-02-27 — Sync Improvements from service-asset-generation

Synced updates and improvements made locally on `service-asset-generation` back to this mock codebase.

### Changes

| File | Change Type | What Changed |
|------|-------------|--------------|
| `lambdas/output/src/generator/imageFileAssembler.ts` | **Overwritten** | Major refactor: extracted grid calculation logic (~170 lines) into `TilingGridCalculator`. Added `buildTilePositions()` helper. Parallelized S3 downloads with `Promise.all`. Removed local `Size` type (now imported from calculator). |
| `lambdas/output/src/generator/tilingGridCalculator.ts` | **Added** | New file (7,351 bytes). Extracted grid calculation class containing: `isDefaultSize()`, `getPrintMarginPaper()`, `getSpaceBetweenDesigns()`, `getBestFitRotation()`, `calculatePaperLayout()`, and related methods. |
| `lambdas/output/src/generator/fileAssembler.ts` | **Minor fix** | Fixed content-type typo: `image/jpg` → `image/jpeg` (correct MIME type). |
| `lambdas/output/src/generator/finalizeOutputGenerator.ts` | **Minor edit** | Removed 2 explanatory comments above `shouldAssembleFile`. |

### Revert Instructions

To revert Snapshot #3 back to Snapshot #2:

1. **`imageFileAssembler.ts`** — Restore the previous version (Snapshot #2 version with inline grid logic). The old file had ~390 lines with all grid calculation methods inline. Since the old content is not backed up, you would need to reconstruct it from the `service-asset-generation` git history (pre-refactor state) or use the Snapshot #2 description above.

2. **`tilingGridCalculator.ts`** — Delete the file:
   ```bash
   rm lambdas/output/src/generator/tilingGridCalculator.ts
   ```

3. **`fileAssembler.ts`** — Change content-type back:
   ```
   image/jpeg  →  image/jpg
   ```

4. **`finalizeOutputGenerator.ts`** — Re-add the 2 comments above `shouldAssembleFile`:
   ```typescript
   // Determine if call to FileAssembler is necessary, or if we can leave the output as an array of pages
   // For PDF outputs, we DON'T want to assemble the pages into a single file if this is for Fulfillment.
   const shouldAssembleFile = ...
   ```

---

## Snapshot #2 — 2026-02-25 — Fit Multiples Per Page (Image Formats)

Synced the "Fit Multiples Per Page" feature for image formats (PNG/JPG) from `service-asset-generation` PR #64.

### Changes

| File | Change Type | What Changed |
|------|-------------|--------------|
| `lambdas/output/src/generator/fileAssembler.ts` | **Modified** | Added `import { ImageFileAssembler }` (line 9). Added image tiling routing logic after PDF branch: `needsTiling` + `isImageFormat` check routes to `assembleImageFile()` (lines 54-60). Added `assembleImageFile()` private static method (lines 124-175) that uses `ImageFileAssembler` to tile images, with LOCAL TEST filesystem writes. |
| `lambdas/output/src/generator/finalizeOutputGenerator.ts` | **Modified** | Added `MultiplePerPage` to imports (line 3). Added `isImageFormat` detection for PNG/JPG (line 47). Added `needsTiling` condition check (line 48). Updated `shouldAssembleFile` condition to include `(isImageFormat && needsTiling)` (line 58). |
| `lambdas/output/src/generator/imageFileAssembler.ts` | **Added** | New file (17,431 bytes). Image tiling assembler using ImageMagick — identical to `service-asset-generation` PR #64. |

### Revert Instructions

To revert Snapshot #2 back to Snapshot #1:

1. **`fileAssembler.ts`** — Remove the image tiling additions:
   - Remove the `import { ImageFileAssembler }` line (line 9)
   - Remove the tiling routing block (lines 54-60: `const needsTiling...` through `return await this.assembleImageFile(...)`)
   - Remove the entire `assembleImageFile()` method (lines 124-175)
   - The file should only have PDF and ZIP assembly logic, with the `assembleOutputFile()` method going directly from the PDF `if` block to `return await this.assembleZipFile(...)` (currently line 62)

2. **`finalizeOutputGenerator.ts`** — Remove the image format detection:
   - Remove `MultiplePerPage` from the imports on line 3
   - Remove `const isImageFormat = ...` (line 47)
   - Remove `const needsTiling = ...` (line 48)
   - Change `shouldAssembleFile` condition (line 58) back to:
     ```ts
     const shouldAssembleFile = event.outputFormat === OutputFormat.ZIP || (isPDF && event.process !== OutputProcess.FULFILLMENT);
     ```

3. **`imageFileAssembler.ts`** — Delete the file:
   ```bash
   rm lambdas/output/src/generator/imageFileAssembler.ts
   ```

---

## Snapshot #1 — 2026-02-25 — Session Setup & S3/DesignService Fixes

Initial session where files were copied from `service-asset-generation` to this mock codebase. Some files were overwritten and manually restored; two files (`s3.ts`, `designService.ts`) could not be fully restored and were rewritten to work with this project's dependencies.

### Changes

| File | Change Type | What Changed |
|------|-------------|--------------|
| `lambdas/shared/services/s3.ts` | **Rewritten** | Converted from AWS SDK v3 (`@aws-sdk/client-s3`) to v2 (`aws-sdk`) to match project dependencies. Added `bodyToBuffer` and `bodyToString` helpers. Original was overwritten by `cp` from real repo and could not be fully restored. |
| `lambdas/output/src/services/designService.ts` | **Minor fix** | Changed `AssetApi.getFullFilePathFromAssetsForGifV2(...)` to `AssetApi.getFullFilePathFromAssets(...)` on line 82 because the method doesn't exist in this test project's `assetApi.ts`. Original was overwritten by `cp` and could not be fully restored. |
| `events/testCorjl2Download.ts` | **Restored** | Was modified then restored to original state. No net change. |
| `events/testCorjl2FinalDownload.ts` | **Restored** | Was modified then restored to original state. No net change. |

### Files Overwritten Then Manually Restored (no net change)

These files were overwritten during the session by `cp` from `service-asset-generation`, then the user pasted the old code back. They are at their original state:

- `lambdas/output/src/handlers/page-output-generator-step-function.ts`
- `lambdas/output/src/handlers/finalize-output.ts`
- `lambdas/output/src/generator/pageOutputGenerator.ts`
- `lambdas/output/src/generator/fileAssembler.ts` *(before Snapshot #2 changes)*
- `lambdas/output/src/generator/finalizeOutputGenerator.ts` *(before Snapshot #2 changes)*
- `lambdas/output/src/chromium/chromiumFileHandler.ts`
- `lambdas/output/src/chromium/chromiumHandler.ts`
- `lambdas/output/src/types.ts`

### Revert Instructions

To revert Snapshot #1 back to Snapshot #0 (original baseline):

1. **`s3.ts`** — Would need the original AWS SDK v3 version. **Not recoverable** from this codebase alone — the original was overwritten and not backed up. You would need to retrieve it from the production `service-asset-generation` repo's `dev` branch and adapt it, or use the pre-session backup if one exists.

2. **`designService.ts`** — Change line 82 back from `AssetApi.getFullFilePathFromAssets(...)` to `AssetApi.getFullFilePathFromAssetsForGifV2(...)`. **Note:** this would break the mock codebase since that method doesn't exist here.

3. **`events/testCorjl2Download.ts`** and **`events/testCorjl2FinalDownload.ts`** — Already restored. No action needed.

---

## Snapshot #0 — Baseline — Original Mock Codebase

The original state of the `asset-generation` mock codebase before any feature syncing sessions.

### Key characteristics
- AWS SDK v2 (`aws-sdk`) throughout
- No image tiling / "Fit Multiples Per Page" feature for image formats
- `fileAssembler.ts` only handled PDF and ZIP assembly
- `finalizeOutputGenerator.ts` had no image format detection logic
- `imageFileAssembler.ts` did not exist
- `s3.ts` was the original mock/test version (now lost — current version is the rewritten v2-compatible replacement)
- `designService.ts` used `getFullFilePathFromAssetsForGifV2` (original method name, incompatible with this project)

### Files at baseline (no changes needed)
All files not mentioned in Snapshots #1 or #2 are unchanged from baseline.
