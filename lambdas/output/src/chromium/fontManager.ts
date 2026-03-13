import * as fs from 'fs';
import * as path from 'path';

/**
 * Font Manager that serves bundled fonts from the assets directory
 * Fonts are included directly in the Lambda deployment package
 */
export class FontManager {
  // Bundled fonts in the Lambda deployment package
  private readonly BUNDLED_FONTS = [
    { name: 'Arial', file: 'Arial.woff', format: 'woff' },
    { name: 'Noto Emoji', file: 'NotoEmoji-Regular.ttf', format: 'truetype' },
    { name: 'Times', file: 'TimesNewRoman.woff', format: 'woff' },
  ];

  /**
   * Get the absolute path to bundled fonts
   */
  private getBundledFontPath(fontFile: string): string {
    // Primary path for EC2 (deployed location)
    const ec2Path = path.join('/var/local/service-asset-generation/lambdas/output/assets/fonts', fontFile);

    // Check EC2 path first (most common in production)
    if (fs.existsSync(ec2Path)) {
      return ec2Path;
    }

    // Fallback paths for different environments
    const possiblePaths = [
      // EC2 path (already checked above)
      ec2Path,

      // Development path (local) - from chromium directory
      path.join(__dirname, '..', '..', 'assets', 'fonts', fontFile),

      // Lambda paths (after webpack bundling)
      path.join('/var/task', 'fonts', fontFile),  // Direct from ZIP
      path.join('/var/task', 'dist', 'assets', 'fonts', fontFile),
      path.join('/var/task', 'assets', 'fonts', fontFile),
    ];

    // Find the first existing path
    for (const fontPath of possiblePaths) {
      if (fs.existsSync(fontPath)) {
        console.log(`Font found: ${fontFile} at ${fontPath}`);
        return fontPath;
      }
    }

    // Fallback with detailed logging
    console.warn(`Font file not found: ${fontFile}`);
    console.warn(`Checked paths: ${possiblePaths.join('\n  ')}`);
    return possiblePaths[0];
  }

  /**
   * Initialize fonts - validates that bundled fonts exist
   */
  public async initializeFonts(): Promise<void> {
    const isLambda = !!process.env.AWS_LAMBDA_FUNCTION_NAME;
    const isEC2 = !isLambda && fs.existsSync('/var/local/service-asset-generation');
    let foundCount = 0;

    console.log(`Initializing fonts - Environment: ${isLambda ? 'Lambda' : isEC2 ? 'EC2' : 'Development'}`);

    // Validate that bundled fonts exist
    for (const font of this.BUNDLED_FONTS) {
      const fontPath = this.getBundledFontPath(font.file);
      if (fs.existsSync(fontPath)) {
        const stats = await fs.promises.stat(fontPath);
        console.log(`✓ Font ready: ${font.name} (${stats.size} bytes) at ${fontPath}`);
        foundCount++;
      } else {
        console.error(`✗ Font missing: ${font.name} - expected at ${fontPath}`);
      }
    }

    if (foundCount === 0) {
      console.error('WARNING: No fonts found! Font loading will fail.');
      console.error('For EC2: Ensure fonts are copied during deployment to /var/local/service-asset-generation/lambdas/output/assets/fonts/');
      console.error('For Lambda: Ensure fonts are included in deployment package at /var/task/assets/fonts/');
    } else {
      console.log(`Font initialization complete - ${foundCount}/${this.BUNDLED_FONTS.length} fonts available`);
    }
  }

  /**
   * Set up Express routes to serve font files at /cdn/fonts/default/ path
   * This matches the paths used in the CSS files
   */
  public setupFontRoutes(app: any): void {
    for (const font of this.BUNDLED_FONTS) {
      const route = `/cdn/fonts/default/${font.file}`;
      app.get(route, (_req: any, res: any) => {
        const fontPath = this.getBundledFontPath(font.file);
        if (fs.existsSync(fontPath)) {
          const mimeType = font.format === 'woff' ? 'font/woff' :
                          font.format === 'woff2' ? 'font/woff2' :
                          font.format === 'truetype' ? 'font/ttf' : 'font/opentype';
          res.type(mimeType);
          res.sendFile(fontPath);
        } else {
          res.status(404).send('Font not found');
        }
      });
      console.log(`Font route registered: ${route}`);
    }
  }

}