# Imports Module

The imports module handles converting external file formats (PDF, AI, PSD) into editable Corjl designs. This module is a critical component of the asset generation service, enabling users to import existing designs and make them editable in the Corjl platform.

## Overview

This module processes imported files through a multi-stage pipeline:
1. **File parsing** - Extract elements from source formats
2. **Fabric.js conversion** - Transform to canvas-ready objects
3. **Asset optimization** - Upload and optimize images/fonts
4. **Master element creation** - Convert to Corjl's internal format
5. **Design storage** - Save to database for editing

## Architecture

```
imports/
├── src/
│   ├── handlers/          # Lambda entry points
│   │   ├── importPdfEvent.ts    # PDF import handler
│   │   ├── importAiEvent.ts     # AI import (placeholder)
│   │   └── importPsdEvent.ts    # PSD import (placeholder)
│   ├── services/          # Core business logic
│   │   ├── converter/     # Format conversion services
│   │   │   ├── PdfConverter.ts          # PDF to Fabric.js
│   │   │   └── masterElementConverter.ts # Fabric to MasterElement
│   │   ├── importDesignService.ts       # Design import orchestration
│   │   ├── importAssetService.ts        # Asset upload/optimization
│   │   └── shapesService.ts             # Shape detection/analysis
│   ├── api/              # External API integrations
│   │   ├── assetApi.ts   # Asset management
│   │   └── designApi.ts  # Design operations
│   ├── lib/              # Third-party libraries
│   │   ├── FromPDF.js    # PDF parsing
│   │   ├── UDOC.js       # Document utilities
│   │   ├── UPNG.js       # PNG processing
│   │   └── images/       # Image processing utilities
│   ├── types/            # TypeScript definitions
│   └── utils/            # Helper utilities
├── events/               # Test event payloads
└── dist/                # Compiled output
```

## Lambda Functions

### importPdfEvent
- **Purpose**: Converts PDF files to editable Corjl designs
- **Trigger**: S3 upload event
- **Configuration**:
  - Memory: 4096 MB
  - Timeout: 300 seconds (5 minutes)
  - Architecture: ARM64
- **Process**:
  1. Receives S3 event with PDF file location
  2. Downloads and parses PDF using FromPDF.js
  3. Converts each page to Fabric.js objects
  4. Uploads assets and creates design in database

### importAiEvent (Placeholder)
- **Purpose**: Future support for Adobe Illustrator files
- **Status**: Not yet implemented

### importPsdEvent (Placeholder)
- **Purpose**: Future support for Photoshop files
- **Status**: Not yet implemented

## Core Services

### PdfConverter

Converts PDF elements to Fabric.js objects with advanced features:

**Key Methods:**
- `StartPage()` - Initialize page dimensions and scaling
- `Fill()` - Convert filled paths to Fabric paths
- `PutText()` - Convert text with font/style preservation
- `PutImage()` - Process images with cropping support
- `Stroke()` - Handle stroked paths and outlines
- `processImageClipping()` - Intelligent clipping detection

**Features:**
- **Smart Cropping**: Detects rectangular clips and converts to crop properties
- **Text Grouping**: Groups text by style for better flow
- **Shape Detection**: Identifies basic shapes vs complex paths
- **Performance Optimization**: Direct canvas manipulation avoiding slow methods
- **Gradient Support**: Preserves linear and radial gradients
- **Image Trimming**: Removes transparent pixels to reduce size

### masterElementConverter

Transforms Fabric.js objects to Corjl's MasterElement format:

**Conversion Types:**
- `Text` → `MasterTextboxElement` (with font linking)
- `Image` → `MasterImageElement` (with asset optimization)
- `Path` → `MasterSvgElement` or `MasterShapeElement`
- `Shape` → `MasterShapeElement` (with rotation correction)
- `ClipPath` → `MasterClippingMaskElement`

**Key Features:**
- Asset dimension management with scaling
- Crop property handling for images
- Visual property preservation (shadows, strokes, opacity)
- Clipping mask creation for complex shapes
- Blend mode support

### importDesignService

Orchestrates the complete import process:

1. Converts Fabric objects to MasterElements
2. Handles background elements
3. Manages asset uploads
4. Creates design structure
5. Saves to database via GraphQL

### importAssetService

Manages asset upload and optimization:

- Uploads images to S3 with metadata
- Generates checksums for deduplication
- Handles different formats (PNG, JPG, SVG)
- Creates asset records in database
- Returns optimized asset references

**Font Matching System:**

The service includes intelligent font matching with fallback logic:

1. **Font Discovery**: Extracts all unique fonts from text objects
2. **Search Strategy**:
   - Searches for fonts by name in organization's library
   - Falls back to "Times" font if no match found
3. **Priority Selection** (`getPriorityFontMetas`):
   - **1st Priority**: Exact name match + owned by user's org
   - **2nd Priority**: Any font owned by user's org
   - **3rd Priority**: Fonts from shared organizations
   - **4th Priority**: First available font
4. **Features**:
   - Case-insensitive font name matching
   - Preserves original font family for tracking
   - Always returns a font (graceful degradation)
   - Supports organization-specific font libraries

### shapesService

Analyzes SVG paths to detect basic shapes:

- Identifies circles, rectangles, triangles, etc.
- Returns confidence scores for shape detection
- Calculates rotation angles
- Optimizes storage by using shape primitives

## Data Flow

```
PDF File → S3 Upload → Lambda Trigger
    ↓
PDF Parsing (FromPDF.js)
    ↓
Fabric.js Conversion (PdfConverter)
    ↓
Asset Upload (importAssetService)
    ↓
Master Element Creation (masterElementConverter)
    ↓
Design Storage (importDesignService)
    ↓
GraphQL API → Database
```

## Image Cropping System

The module implements intelligent image cropping:

1. **Detection**: Identifies rectangular clipping masks
2. **Conversion**: Transforms clips to crop properties
3. **Properties**:
   - `cropX/cropY` - Pixels to skip from origin
   - `cropWidth/cropHeight` - Visible area dimensions
4. **Optimization**: Avoids complex clip paths for rectangles

## Performance Considerations

### Bottlenecks
- **Canvas rendering**: Software-based on ARM64 (no GPU)
- **Image processing**: Large images slow to convert
- **Memory usage**: PDFs with many images consume significant RAM

### Optimizations
- Direct canvas manipulation instead of async methods
- Image trimming to remove transparent areas
- Batch processing for multiple pages
- Checksum-based deduplication

### Known Issues
- `fabric.Image.fromURL()` - Takes 2-3 minutes per image
- `fabric.Image.setSrc()` - Takes ~1.5 minutes
- Canvas to data URL conversion - 1-3 seconds per image

### Solution Pattern
```typescript
// Optimized image creation
const img = new fabric.Image(tempCanvas);
img.set({ /* properties */ });
(img as any)._element = tempCanvas;
(img as any).src = tempCanvas.toDataURL('image/png');
```

## Testing

### Local Testing with SAM
```bash
# Build the function
npm run build --prefix lambdas

# Test with sample event
sam local invoke "aws_lambda_function.functions[\"import-pdf-event\"]" \
  -e lambdas/imports/events/pdf.json \
  --env-vars locals.json \
  --beta-features
```

### Test Event Structure
```json
{
  "Records": [{
    "s3": {
      "bucket": { "name": "bucket-name" },
      "object": {
        "key": "path/to/file.pdf",
        "eTag": "abc123"
      }
    }
  }]
}
```

## Environment Variables

Required environment variables:

- `CORJL_ENV_DOMAIN` - Base domain for asset URLs
- `S3_USER_UPLOAD_BUCKET_ID` - S3 bucket for uploads
- `APPSYNC_API_ENDPOINT` - GraphQL endpoint
- `APPSYNC_API_KEY` - GraphQL authentication
- `PUSHER_*` - Real-time update configuration
- `SENTRY_*` - Error tracking configuration

## Dependencies

### NPM Packages
- `fabric` - Canvas manipulation library
- `pdf-lib` - PDF document processing
- `node-fetch` - HTTP requests
- `canvas` - Server-side canvas rendering
- `axios` - HTTP client for font downloads

### Lambda Layers
- `fabricjs` - Fabric.js library
- `canvas-lib64-layer` - Canvas Cairo libraries
- `canvas-node-layer` - Node canvas bindings

### Custom Libraries (lib/)
- `FromPDF.js` - PDF element extraction
- `UDOC.js` - Document utilities
- `UPNG.js/UTIF.js` - Image format handlers
- `UZIP.js/LZMA.js` - Compression utilities
- `ImageProcess.js` - Image manipulation

## Error Handling

All errors are captured and reported via Sentry:
- Lambda context included in reports
- User organization tracked
- Input data sanitized before logging
- Transaction timing for performance monitoring

## Future Enhancements

- [ ] Adobe Illustrator (.ai) import support
- [ ] Photoshop (.psd) import support
- [ ] Improved text flow detection
- [ ] GPU acceleration for image processing
- [ ] WebAssembly optimization for heavy operations
- [ ] Progressive loading for large files
- [ ] Better font matching algorithms

## Debugging Tips

1. **Check CloudWatch logs**: All console.log statements appear here
2. **Monitor memory usage**: Large PDFs may exceed Lambda limits
3. **Verify S3 permissions**: Lambda needs read access to source bucket
4. **Test locally first**: Use SAM for faster iteration
5. **Check asset uploads**: Verify images appear in S3 bucket
6. **Validate GraphQL**: Ensure API calls succeed

## Common Issues

### Out of Memory
- **Cause**: Large PDFs with many images
- **Solution**: Increase Lambda memory or optimize image processing

### Slow Processing
- **Cause**: Canvas software rendering on ARM64
- **Solution**: Consider x86_64 architecture or optimize image operations

### Missing Fonts
- **Cause**: PDF uses fonts not available in system
- **Solution**: Falls back to Times New Roman, consider adding fonts

### Failed Asset Uploads
- **Cause**: S3 permissions or network issues
- **Solution**: Verify IAM roles and retry logic

## Contributing

When modifying this module:

1. Test with various PDF formats
2. Verify asset uploads complete
3. Check design renders correctly
4. Monitor performance metrics
5. Update this README with changes