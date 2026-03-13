# Backup: Optimized PDF Export Implementation

This folder contains backup copies of all files modified/created to implement the optimized unflattened PDF export feature (COR-4920).

## Files and Their Original Locations

| Backup File | Original Location |
|-------------|-------------------|
| `svgImageOptimizer.ts` | `asset-generation/lambdas/output/src/services/svgImageOptimizer.ts` |
| `types.ts` | `asset-generation/lambdas/output/src/types.ts` |
| `chromiumFileHandler.ts` | `asset-generation/lambdas/output/src/chromium/chromiumFileHandler.ts` |
| `generator-server.ts` | `asset-generation/lambdas/output/src/services/generator-server.ts` |
| `corjl2Router.ts` | `asset-generation/lambdas/image-generation-server/src/routes/corjl2Router.ts` |
| `authConfigs.ts` | `asset-generation/events/authConfigs.ts` |
| `OPTIMIZED_PDF_EXPORT.md` | `asset-generation/OPTIMIZED_PDF_EXPORT.md` |

## How to Restore

To restore these files to the asset-generation folder:

```bash
# Navigate to asset-generation folder
cd /Users/admin/Documents/work/asset-generation

# Restore each file
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/svgImageOptimizer.ts lambdas/output/src/services/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/types.ts lambdas/output/src/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/chromiumFileHandler.ts lambdas/output/src/chromium/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/generator-server.ts lambdas/output/src/services/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/corjl2Router.ts lambdas/image-generation-server/src/routes/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/authConfigs.ts events/
cp /Users/admin/Documents/work/corjl-webapp/backup-optimized-pdf-export/OPTIMIZED_PDF_EXPORT.md .
```

## Key Changes Summary

### 1. svgImageOptimizer.ts (NEW FILE)
Core image optimization logic:
- `hasTransparency()` - Detects alpha channel in images
- `optimizeImage()` - Converts opaque PNGs to JPEG, applies compression
- `optimizeSvgImages()` - Main function to optimize all images in SVG

### 2. types.ts
Added new types:
- `OptimizedPdfOptions` - Optimization configuration
- `InputConvertSvgToPdfOptimized` - API input type
- `PdfOptimizationResult` - API response type
- Updated `FileGeneratorInput` with `useOptimizedPdf` and `pdfOptimizationOptions`

### 3. chromiumFileHandler.ts
- Added `createUnFlattenedPDFWithSVGOptimized()` - New optimized PDF generation method
- Modified `createPDF()` - Changed flow to use optimized path by default

### 4. generator-server.ts
- Added `convertSvgToPdfOptimized()` - Client method to call new API endpoint

### 5. corjl2Router.ts
- Added `POST /api/convert-svg-to-pdf-optimized` - New optimization API endpoint

### 6. authConfigs.ts
- Added `process.env.SUPPORT_INKSCAPE = 'true'` for local testing

## Created: January 7, 2026

