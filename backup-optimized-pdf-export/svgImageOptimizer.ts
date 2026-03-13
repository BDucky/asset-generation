/**
 * SVG Image Optimizer for PDF Export
 * 
 * This service optimizes images embedded in SVG files to reduce PDF file sizes
 * while maintaining acceptable visual quality.
 * 
 * Key optimizations:
 * 1. JPEG compression for opaque images (typically 60-80% smaller)
 * 2. Image downsampling for high-resolution images exceeding target DPI
 * 3. Transparency detection to preserve alpha channels when needed
 * 
 * @module svgImageOptimizer
 */

import sharp from 'sharp';

export interface ImageOptimizationOptions {
  /**
   * JPEG quality for opaque images (0-100, default: 85)
   */
  jpegQuality?: number;
  
  /**
   * Maximum resolution threshold in pixels for downsampling
   * Images larger than this will be downsampled
   */
  maxResolution?: number;
  
  /**
   * Target DPI for output (used to calculate max dimensions)
   */
  targetDpi?: number;
  
  /**
   * Whether to force PNG format for all images (disables JPEG conversion)
   */
  forcePng?: boolean;
  
  /**
   * Enable/disable image optimization (default: true)
   */
  enabled?: boolean;
}

export interface OptimizedImage {
  dataUrl: string;
  originalSize: number;
  optimizedSize: number;
  format: 'jpeg' | 'png';
  hasTransparency: boolean;
  width: number;
  height: number;
}

export interface SvgOptimizationResult {
  optimizedSvg: string;
  originalSize: number;
  optimizedSize: number;
  imagesOptimized: number;
  savings: string; // percentage savings
  details: {
    imageCount: number;
    jpegConversions: number;
    downsampled: number;
    preservedPng: number;
  };
}

const DEFAULT_OPTIONS: ImageOptimizationOptions = {
  jpegQuality: 85,
  maxResolution: 4096, // Max 4096px on longest side
  targetDpi: 300,
  forcePng: false,
  enabled: true,
};

/**
 * Extracts base64 image data from a data URL
 */
function extractBase64FromDataUrl(dataUrl: string): { format: string; data: string } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) return null;
  return {
    format: match[1].toLowerCase(),
    data: match[2],
  };
}

/**
 * Checks if an image has transparency by analyzing its alpha channel
 */
async function hasTransparency(buffer: Buffer): Promise<boolean> {
  try {
    const { data } = await sharp(buffer, { failOn: 'none' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    
    // Check if any pixel has alpha < 255
    // Every 4th byte is the alpha channel (RGBA)
    const pixelCount = Math.min(data.length / 4, 10000); // Sample up to 10000 pixels for performance
    const step = Math.max(1, Math.floor(data.length / 4 / pixelCount));
    
    for (let i = 3; i < data.length; i += step * 4) {
      if (data[i] < 250) { // Allow small tolerance for anti-aliasing
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.warn('Error checking transparency, assuming opaque:', error);
    return false;
  }
}

/**
 * Optimizes a single image from its base64 data URL
 */
async function optimizeImage(
  dataUrl: string,
  options: ImageOptimizationOptions = DEFAULT_OPTIONS
): Promise<OptimizedImage> {
  const extracted = extractBase64FromDataUrl(dataUrl);
  if (!extracted) {
    throw new Error('Invalid data URL format');
  }

  const inputBuffer = Buffer.from(extracted.data, 'base64');
  const originalSize = inputBuffer.length;

  // Get image metadata
  const metadata = await sharp(inputBuffer, { failOn: 'none' }).metadata();
  const { width = 0, height = 0 } = metadata;

  // Check for transparency
  const imageHasTransparency = await hasTransparency(inputBuffer);

  // Determine output format
  const useJpeg = !options.forcePng && !imageHasTransparency;
  const outputFormat = useJpeg ? 'jpeg' : 'png';

  // Calculate if downsampling is needed
  const maxDimension = Math.max(width, height);
  const maxResolution = options.maxResolution ?? DEFAULT_OPTIONS.maxResolution ?? 4096;
  const needsDownsampling = maxDimension > maxResolution;

  // Build sharp pipeline
  let pipeline = sharp(inputBuffer, { 
    failOn: 'none',
    limitInputPixels: false,
  });

  // Apply downsampling if needed
  if (needsDownsampling) {
    const scale = maxResolution / maxDimension;
    const newWidth = Math.round(width * scale);
    const newHeight = Math.round(height * scale);
    
    pipeline = pipeline.resize(newWidth, newHeight, {
      fit: 'inside',
      withoutEnlargement: true,
      kernel: 'lanczos3', // High-quality downsampling
    });
  }

  // Apply format-specific compression
  let outputBuffer: Buffer;
  if (useJpeg) {
    outputBuffer = await pipeline
      .jpeg({
        quality: options.jpegQuality ?? DEFAULT_OPTIONS.jpegQuality ?? 85,
        mozjpeg: true, // Better compression with mozjpeg
        chromaSubsampling: '4:2:0', // Standard subsampling for smaller files
      })
      .toBuffer();
  } else {
    outputBuffer = await pipeline
      .png({
        compressionLevel: 9, // Maximum compression
        palette: false, // Don't convert to palette for better quality
        effort: 10, // Maximum effort for smallest files
      })
      .toBuffer();
  }

  // Get final dimensions
  const finalMetadata = await sharp(outputBuffer, { failOn: 'none' }).metadata();

  // Create data URL
  const mimeType = useJpeg ? 'image/jpeg' : 'image/png';
  const optimizedDataUrl = `data:${mimeType};base64,${outputBuffer.toString('base64')}`;

  return {
    dataUrl: optimizedDataUrl,
    originalSize,
    optimizedSize: outputBuffer.length,
    format: outputFormat,
    hasTransparency: imageHasTransparency,
    width: finalMetadata.width || width,
    height: finalMetadata.height || height,
  };
}

/**
 * Finds all base64 image data URLs in SVG content
 */
function findImageDataUrls(svgContent: string): { match: string; index: number; url: string }[] {
  const results: { match: string; index: number; url: string }[] = [];
  
  // Pattern to match base64 image data URLs in xlink:href or href attributes
  const patterns = [
    /xlink:href="(data:image\/(?:png|jpeg|jpg|webp|gif);base64,[^"]+)"/gi,
    /href="(data:image\/(?:png|jpeg|jpg|webp|gif);base64,[^"]+)"/gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(svgContent)) !== null) {
      results.push({
        match: match[0],
        index: match.index,
        url: match[1],
      });
    }
  }

  return results;
}

/**
 * Main function to optimize all images in an SVG file
 * 
 * @param svgContent - The SVG content as a string
 * @param options - Optimization options
 * @returns Promise with optimized SVG and statistics
 */
export async function optimizeSvgImages(
  svgContent: string,
  options: ImageOptimizationOptions = {}
): Promise<SvgOptimizationResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  const originalSize = Buffer.byteLength(svgContent, 'utf8');
  
  // If optimization is disabled, return original
  if (!opts.enabled) {
    return {
      optimizedSvg: svgContent,
      originalSize,
      optimizedSize: originalSize,
      imagesOptimized: 0,
      savings: '0%',
      details: {
        imageCount: 0,
        jpegConversions: 0,
        downsampled: 0,
        preservedPng: 0,
      },
    };
  }

  console.log('[SVG Image Optimizer] Starting optimization...');
  console.log(`[SVG Image Optimizer] Options: jpegQuality=${opts.jpegQuality}, maxResolution=${opts.maxResolution}`);

  // Find all images in SVG
  const imageMatches = findImageDataUrls(svgContent);
  console.log(`[SVG Image Optimizer] Found ${imageMatches.length} embedded images`);

  if (imageMatches.length === 0) {
    return {
      optimizedSvg: svgContent,
      originalSize,
      optimizedSize: originalSize,
      imagesOptimized: 0,
      savings: '0%',
      details: {
        imageCount: 0,
        jpegConversions: 0,
        downsampled: 0,
        preservedPng: 0,
      },
    };
  }

  let optimizedSvg = svgContent;
  let jpegConversions = 0;
  let downsampled = 0;
  let preservedPng = 0;

  // Process each image - use a map to avoid processing duplicates
  const processedUrls = new Map<string, string>();
  const maxResolutionThreshold = opts.maxResolution ?? DEFAULT_OPTIONS.maxResolution ?? 4096;

  for (const imageMatch of imageMatches) {
    try {
      // Check if we've already processed this URL
      if (processedUrls.has(imageMatch.url)) {
        const cachedUrl = processedUrls.get(imageMatch.url) ?? '';
        const attributeType = imageMatch.match.startsWith('xlink:href') ? 'xlink:href' : 'href';
        const newMatch = `${attributeType}="${cachedUrl}"`;
        optimizedSvg = optimizedSvg.replace(imageMatch.match, newMatch);
        continue;
      }

      console.log(`[SVG Image Optimizer] Processing image ${imageMatches.indexOf(imageMatch) + 1}/${imageMatches.length}...`);
      
      const optimized = await optimizeImage(imageMatch.url, opts);

      // Track statistics
      if (optimized.format === 'jpeg') {
        jpegConversions += 1;
      } else {
        preservedPng += 1;
      }

      // Check if image was downsampled (significant size difference)
      const extracted = extractBase64FromDataUrl(imageMatch.url);
      if (extracted) {
        const originalMeta = await sharp(Buffer.from(extracted.data, 'base64'), { failOn: 'none' }).metadata();
        if (originalMeta.width && originalMeta.height) {
          const originalMax = Math.max(originalMeta.width, originalMeta.height);
          if (originalMax > maxResolutionThreshold && Math.max(optimized.width, optimized.height) <= maxResolutionThreshold) {
            downsampled += 1;
          }
        }
      }

      // Replace in SVG
      const attributeType = imageMatch.match.startsWith('xlink:href') ? 'xlink:href' : 'href';
      const newMatch = `${attributeType}="${optimized.dataUrl}"`;
      optimizedSvg = optimizedSvg.replace(imageMatch.match, newMatch);
      
      // Cache the processed URL
      processedUrls.set(imageMatch.url, optimized.dataUrl);

      const savings = ((1 - optimized.optimizedSize / optimized.originalSize) * 100).toFixed(1);
      console.log(`[SVG Image Optimizer] Image optimized: ${optimized.format}, ${savings}% savings, ${optimized.hasTransparency ? 'has transparency' : 'opaque'}`);
      
    } catch (error) {
      console.error(`[SVG Image Optimizer] Error processing image:`, error);
      // Keep original on error
    }
  }

  const optimizedSize = Buffer.byteLength(optimizedSvg, 'utf8');
  const savingsPercent = ((1 - optimizedSize / originalSize) * 100).toFixed(1);
  
  console.log(`[SVG Image Optimizer] Optimization complete!`);
  console.log(`[SVG Image Optimizer] Original SVG size: ${(originalSize / 1024 / 1024).toFixed(2)} MB`);
  console.log(`[SVG Image Optimizer] Optimized SVG size: ${(optimizedSize / 1024 / 1024).toFixed(2)} MB`);
  console.log(`[SVG Image Optimizer] Total savings: ${savingsPercent}%`);
  console.log(`[SVG Image Optimizer] Images: ${jpegConversions} converted to JPEG, ${preservedPng} kept as PNG, ${downsampled} downsampled`);

  return {
    optimizedSvg,
    originalSize,
    optimizedSize,
    imagesOptimized: imageMatches.length,
    savings: `${savingsPercent}%`,
    details: {
      imageCount: imageMatches.length,
      jpegConversions,
      downsampled,
      preservedPng,
    },
  };
}

/**
 * Optimize a single base64 data URL
 * Useful for testing or processing individual images
 */
export async function optimizeDataUrl(
  dataUrl: string,
  options: ImageOptimizationOptions = {}
): Promise<OptimizedImage> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  return optimizeImage(dataUrl, opts);
}

export default {
  optimizeSvgImages,
  optimizeDataUrl,
};

