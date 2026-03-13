# Optimized Unflatten PDF Export

## Overview

This document describes the new optimized PDF export flow that significantly reduces PDF file sizes while maintaining acceptable visual quality. This is a direct solution for the issue described in COR-4920.

## Problem

The existing unflatten PDF export produces excessively large files because:
1. Images embedded in SVG use PNG format with base64 encoding (33% overhead)
2. No compression is applied to opaque images
3. High-resolution images are not downsampled
4. Example: A design with 4.6MB of images was producing a 56MB PDF

## Solution

The new optimized flow applies several optimizations:

1. **JPEG Compression for Opaque Images**: Opaque PNG images are converted to JPEG format with 85% quality, typically reducing size by 60-80%
2. **Transparency Detection**: Images with transparency are preserved as PNG to maintain alpha channels
3. **Image Downsampling**: Images exceeding a resolution threshold (default 4096px) are downsampled
4. **Efficient Encoding**: Uses mozjpeg encoder for better compression

## Files Changed

### New Files
- `lambdas/output/src/services/svgImageOptimizer.ts` - Image optimization utilities

### Modified Files
- `lambdas/output/src/types.ts` - Added optimization types
- `lambdas/output/src/chromium/chromiumFileHandler.ts` - Added optimized PDF method
- `lambdas/output/src/services/generator-server.ts` - Added optimization service call
- `lambdas/image-generation-server/src/routes/corjl2Router.ts` - Added new endpoint
- `events/authConfigs.ts` - Added SUPPORT_INKSCAPE env variable

## Testing

### Local Testing

The optimized PDF flow works locally when `SUPPORT_INKSCAPE=true` is set in the environment.

**Requirements:**
- Inkscape must be installed and available in PATH
- `events/authConfigs.ts` has `SUPPORT_INKSCAPE=true` (already configured)

**Run the test:**
```bash
cd /Users/admin/Documents/work/asset-generation
npx ts-node events/testCorjl2Download.ts
```

The output PDF will be saved to `output/output.pdf`.

