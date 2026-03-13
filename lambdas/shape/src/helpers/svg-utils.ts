import sharp, { Sharp } from 'sharp';
import { SvgMetadata } from '@shape/types';
import { getViewBoxSvg, getWidthHeightSvgContent } from '@shared/helpers/svg';

export const getSvgSharpInstance = async (contentSvg: string) => {
  const sharpOptions: sharp.SharpOptions = { unlimited: true, limitInputPixels: false } as any;
  let originalSvg: Sharp = sharp(Buffer.from(contentSvg), sharpOptions);
  const origMetadata = (await originalSvg.metadata()) as SvgMetadata;
  const isExceed32767Pixel: boolean = origMetadata.width > 32767 || origMetadata.height > 32767;
  if (isExceed32767Pixel) {
    console.log('Exceed 32767x32767 pixel, set density to 1');
    // temp fix, need rebuild sharp layer
    // https://github.com/libvips/libvips/pull/3827
    originalSvg = sharp(Buffer.from(contentSvg), { ...sharpOptions, density: 1 });
  }
  return { origMetadata, originalSvg };
};

export const parseSvgDimensions = (content: string) => {
  const { width: originalWidth, height: originalHeight } = getWidthHeightSvgContent(content);
  const { widthViewBox, heightViewBox } = getViewBoxSvg(content);

  const hasExplicitDimensions = originalWidth && originalHeight;

  let width: number | null = null;
  let height: number | null = null;
  let aspectRatio = 1;

  if (originalWidth) {
    width = originalWidth;
  }

  if (originalHeight) {
    height = originalHeight;
  }

  const hasViewBox = widthViewBox && heightViewBox;

  if (hasViewBox) {
    if (!width || !height) {
      width = widthViewBox;
      height = heightViewBox;
    }
    aspectRatio = widthViewBox / heightViewBox;
  }

  if (width && height && !hasViewBox) {
    aspectRatio = width / height;
  }

  if (!width) {
    width = 800;
  }
  if (!height) {
    height = 800;
  }

  return {
    originalWidth: width,
    originalHeight: height,
    aspectRatio,
    hasViewBox,
    hasExplicitDimensions,
  };
};

export const calculateOutputDimensions = (
  svgDimensions: ReturnType<typeof parseSvgDimensions>,
  targetSize: { maxWidth?: number; maxHeight?: number; exactWidth?: number; exactHeight?: number }
) => {
  const { aspectRatio } = svgDimensions;
  const { maxWidth, maxHeight, exactWidth, exactHeight } = targetSize;

  let outputWidth: number;
  let outputHeight: number;

  if (exactWidth && exactHeight) {
    // Use exact dimensions (may distort aspect ratio)
    outputWidth = exactWidth;
    outputHeight = exactHeight;
  } else if (exactWidth) {
    // Calculate height based on width and aspect ratio
    outputWidth = exactWidth;
    outputHeight = Math.round(exactWidth / aspectRatio);
  } else if (exactHeight) {
    // Calculate width based on height and aspect ratio
    outputHeight = exactHeight;
    outputWidth = Math.round(exactHeight * aspectRatio);
  } else {
    // Fit within max dimensions while preserving aspect ratio
    const maxW = maxWidth || 1200;
    const maxH = maxHeight || 1200;

    if (aspectRatio > maxW / maxH) {
      // SVG is wider relative to max dimensions
      outputWidth = maxW;
      outputHeight = Math.round(maxW / aspectRatio);
    } else {
      // SVG is taller relative to max dimensions
      outputHeight = maxH;
      outputWidth = Math.round(maxH * aspectRatio);
    }
  }

  return { width: outputWidth, height: outputHeight };
};

export const svgHasImageWithHrefInvalid = (svgContent: string) => {
  const imageWithHrefMatch = svgContent.match(
    /<image[^>]*xlink:href\s*=\s*["']([^"']*)["'][^>]*>/i
  );
  const hasImageWithHrefInvalid =
    imageWithHrefMatch &&
    !svgContent.match(/<image[^>]*xlink:href\s*=\s*["']https?:\/\//i) &&
    !svgContent.match(/<image[^>]*xlink:href\s*=\s*["'][^"']*\.[a-z]{2,}(\/|$)/i) &&
    !svgContent.match(/<image[^>]*xlink:href\s*=\s*["']data:/i);

  if (hasImageWithHrefInvalid) {
    //   For your example:
    //   - <image xlink:href="63346E63.jpg"> ❌ Invalid
    //   - <image xlink:href="https://example.com/image.jpg"> ✅ Valid
    //   - <image xlink:href="data:image/png;base64,..."> ✅ Valid
    //   - <use xlink:href="#someId"> ✅ Valid
    return { status: true, xlinkHref: imageWithHrefMatch?.[1] };
  }
  return { status: false, xlinkHref: null };
};

export const getSvgHtmlForPuppeteerScreenshot = (
  svgContent: string,
  svgDimensions: ReturnType<typeof parseSvgDimensions>,
  targetSize: {
    maxWidth?: number;
    maxHeight?: number;
    exactWidth?: number;
    exactHeight?: number;
    maintainAspectRatio?: boolean;
  },
  outputDimensions: { width: number; height: number }
) => {
  // Prepare SVG content - ensure it fills the container properly
  let processedSvgContent = svgContent;

  // Remove existing width/height attributes from the root SVG element only to let CSS control sizing
  processedSvgContent = processedSvgContent.replace(
    /(<svg[^>]*)\s+width\s*=\s*["'][^"']*["']/gi,
    '$1'
  );
  processedSvgContent = processedSvgContent.replace(
    /(<svg[^>]*)\s+height\s*=\s*["'][^"']*["']/gi,
    '$1'
  );

  // Ensure viewBox is present for proper scaling
  if (!svgDimensions.hasViewBox && svgDimensions.hasExplicitDimensions) {
    processedSvgContent = processedSvgContent.replace(
      '<svg',
      `<svg viewBox="0 0 ${svgDimensions.originalWidth} ${svgDimensions.originalHeight}"`
    );
  }

  // Create HTML with transparent background
  const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          html, body {
            width: ${outputDimensions.width}px;
            height: ${outputDimensions.height}px;
            background: transparent !important;
            overflow: hidden;
          }
          
          .svg-container {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          
          svg {
            width: 100%;
            height: 100%;
            display: block;
            background: transparent;
            object-fit: ${targetSize.maintainAspectRatio !== false ? 'contain' : 'fill'};
          }
        </style>
      </head>
      <body>
        <div class="svg-container">
          ${processedSvgContent}
        </div>
      </body>
      </html>
    `;
  return html;
};

export const convertSvgToPngByPuppeteer = async (
  outputDimensions: {
    width: number;
    height: number;
  },
  html: string
) => {
  const puppeteer = require('puppeteer-core');
  const chromium = require('@sparticuz/chromium');
  const executablePath = await chromium.executablePath();

  let browser;
  try {
    const args: string[] = [
      '-webkit-print-color-adjust',
      '--font-render-hinting=none',
      '--allow-pre-commit-input',
      '--disable-background-networking',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-breakpad',
      '--disable-client-side-phishing-detection',
      '--disable-component-extensions-with-background-pages',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-hang-monitor',
      '--disable-ipc-flooding-protection',
      '--disable-popup-blocking',
      '--disable-prompt-on-repost',
      '--disable-renderer-backgrounding',
      '--disable-sync',
      '--enable-automation',
      '--enable-blink-features=IdleDetection',
      '--export-tagged-pdf',
      '--force-color-profile=srgb',
      '--metrics-recording-only',
      '--no-first-run',
      '--password-store=basic',
      '--use-mock-keychain',
      '--disable-domain-reliability',
      '--disable-print-preview',
      '--disable-speech-api',
      //'--disk-cache-size=33554432',
      '--mute-audio',
      '--no-default-browser-check',
      '--no-pings',
      '--single-process',
      '--disable-features=Translate,BackForwardCache,AcceptCHFrame,MediaRouter,OptimizationHints,AudioServiceOutOfProcess,IsolateOrigins,site-per-process',
      '--enable-features=NetworkServiceInProcess2,SharedArrayBuffer',
      '--hide-scrollbars',
      '--ignore-gpu-blocklist',
      '--in-process-gpu',
      '--use-gl=angle',
      '--allow-running-insecure-content',
      '--disable-setuid-sandbox',
      '--disable-site-isolation-trials',
      '--disable-web-security',
      '--no-sandbox',
      '--no-zygote',
      '--disable-gpu',
    ];
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args,
      protocolTimeout: 5 * 60 * 1000, // 5 minutes
    });

    const page = await browser.newPage();

    // Set viewport to output dimensions
    await page.setViewport({
      width: outputDimensions.width,
      height: outputDimensions.height,
      deviceScaleFactor: 1,
    });

    await page.setContent(html, { waitUntil: 'networkidle0' });

    await page
      .waitForFunction(() => document.fonts.ready.then(() => true), { timeout: 5000 })
      .catch(() => {
        console.warn('Font loading timeout, proceeding anyway');
      });

    // Additional render wait
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 1 * 1000)));

    // Take screenshot with transparent background
    const screenshot = await page.screenshot({
      type: 'png',
      omitBackground: true,
      fullPage: false,
      clip: {
        x: 0,
        y: 0,
        width: outputDimensions.width,
        height: outputDimensions.height,
      },
    });

    return {
      data: screenshot,
      metadata: {
        size: screenshot.length,
        width: outputDimensions.width,
        height: outputDimensions.height,
      },
    };
  } catch (error) {
    console.error('Error during SVG to PNG conversion with puppeteer', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

export const countSvgElements = (svgString: string): number => {
  // Remove comments and CDATA sections first
  const cleanSvg = svgString
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  
  // Match all opening tags (including self-closing)
  const tagPattern = /<[a-zA-Z][^>]*>/g;
  const matches = cleanSvg.match(tagPattern);
  
  return matches ? matches.length : 0;
};

export const pngIsFullTransparent = async (pngBuffer: Buffer): Promise<boolean> => {
  try {
    const image = sharp(pngBuffer);
    const metadata = await image.metadata();

    if (!metadata.hasAlpha) {
      return false;
    }

    const { data } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    // Early exit: check every 16th pixel first for quick rejection
    const channels = metadata.channels || 4;
    const alphaOffset = channels - 1;
    const stride = 16 * channels;

    for (let i = alphaOffset; i < data.length; i += stride) {
      if (data[i] !== 0) {
        return false;
      }
    }

    // If sparse check passed, verify all remaining pixels
    for (let i = alphaOffset; i < data.length; i += channels) {
      if (data[i] !== 0) {
        return false;
      }
    }

    return true;
  } catch (err) {
    console.error('Error checking PNG transparency:', err);
    return false;
  }
};
