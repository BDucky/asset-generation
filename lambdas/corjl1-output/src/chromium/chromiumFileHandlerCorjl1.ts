import * as fs from 'fs';
import * as gm from 'gm';
import path from 'path';
import { Page, ScreenshotOptions } from 'puppeteer-core';
import { PDFDocument, PDFImage } from 'pdf-lib';
import { PageFormat } from '@shared/API';
import { FileGeneratorInput } from '@corjl1-output/types';
import { getOutputPathGenerator } from '@corjl1-output/helpers/filename';
import { stripFirstDirectory, randomString } from '@shared/helpers/string';
import { prepareWorkingDir, getContentTypeFile } from '@shared/helpers/utility';
import SVGService from '@corjl1-output/services/svgService';
import S3 from '@shared/services/s3';
import ChromiumService from '@shared/services/chromium';

const SCREENSHOT_DEFAULT_PPI = 72;

interface ScreenshotClipInput {
  type: 'jpeg' | 'png';
  width: number;
  height: number;
  x?: number;
  y?: number;
  quality?: number;
  omitBackground?: boolean;
}

export class ChromiumCorjl1FileHandler {

  private async cleanup(workingDirTmp: string) {
    try {
      if (workingDirTmp && fs.existsSync(workingDirTmp)) {
        const files = fs.readdirSync(workingDirTmp);
        for (const file of files) {
          const filePath = path.join(workingDirTmp, file);
          fs.unlinkSync(filePath);
        }
        fs.rmdirSync(workingDirTmp);
        console.log(`Successfully cleaned up temporary directory: ${workingDirTmp}`);
      }
    } catch (error) {
      console.error(`Error cleaning up temporary directory ${workingDirTmp}:`, error);
    }
  }


  async generateFile(page: Page, input: FileGeneratorInput) {
    try {
      console.log(`ChromiumFileHandler >>> generateFile() START: Page = ${input.pageId} PageFormat = ${input.pageFormat}`);
      let content: Buffer | string | Uint8Array;
      switch (input.pageFormat) {
        case PageFormat.PDF:
          content = await this.createPDF(page, input);
          break;
        case PageFormat.JPG:
          content = await this.createJPG(page, input);
          break;
        case PageFormat.PNG:
          content = await this.createPNG(page, input);
          break;
        case PageFormat.SVG:
          content = await this.createSVG(page, input);
          break;
        default:
          throw new Error(`Unsupported pageFormat ${input.pageFormat} for pageId ${input.pageId}`);
      }
      const outputPath = await this.uploadFileToS3(input, content);
      console.log(`ChromiumFileHandler >>> generateFile() END: Page = ${input.pageId} OutputPath = ${outputPath}`);
      return outputPath;
    } catch (error: any) {
      console.log('ChromiumFileHandler >>> generateFile() ERROR:', error);
      throw new Error(`GenerateFile Error: ${JSON.stringify(error)}`);
    }
  }

  private async uploadFileToS3(input: FileGeneratorInput, content: Buffer | Uint8Array) {
    const outputDir = `output/${input.designId}/downloads`
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    const pathFileTest = `${outputDir}/${input.pageId}.${input.pageFormat.toLowerCase()}`
    fs.writeFileSync(pathFileTest, content);
    return pathFileTest;

    console.log(`ChromiumFileHandler >>> uploadFileToS3() START: Page = ${input.pageId} PageFormat = ${input.pageFormat}`);
    const outputPathGenerator = getOutputPathGenerator({ ...input });
    await S3.uploadByContent(content, outputPathGenerator, getContentTypeFile(input.pageFormat));
    const pathFile = stripFirstDirectory(outputPathGenerator);
    console.log(`ChromiumFileHandler >>> uploadFileToS3() END: Page = ${input.pageId} OutputPath = ${pathFile}`);
    return pathFile;
  }

  private setOutputImagePPI(imageBuffer: Buffer, input: FileGeneratorInput): Promise<Buffer> {
    console.log(`>ChromiumFileHandler.setOutputImagePPI(): starting for pageId ${input.pageId}, pixelsPerUnit: ${input.pixelsPerInch}`);
    const imageMagick = gm.subClass({ imageMagick: true });
    
    return new Promise((resolve, reject) => {
      imageMagick(imageBuffer)
        .units('PixelsPerInch')
        .density(input.pixelsPerInch, input.pixelsPerInch)
        .toBuffer((err: Error | null, buffer: Buffer) => {
          if (err) {
            reject(new Error(`Error occurred during ImageMagick processing: ${err.message}`));
          } else {
            resolve(buffer);
          }
        });
    });
  }

  private async screenshotByClip(page: Page, input: ScreenshotClipInput): Promise<Buffer> {
    console.log(`ChromiumFileHandler >>> screenshotByClip() START: Input = ${JSON.stringify(input)}`);
    const screenshotOptions: ScreenshotOptions = {
      type: input.type,
      clip: {
        x: input.x ?? 0,
        y: input.y ?? 0,
        width: input.width,
        height: input.height,
      },
      quality: input.quality,
    };
    if (input.omitBackground) {
      screenshotOptions.omitBackground = input.omitBackground;
    }
    const pngBuffer = await page.screenshot(screenshotOptions);
    console.log(`ChromiumFileHandler >>> screenshotByClip() END: ScreenshotOptions = ${JSON.stringify(screenshotOptions)}`);
    return pngBuffer as Buffer;
  }

  private async createPDF(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    if (input.flatten) {
      return await this.createdFlattenedPDF(page, input);
    }
    return await this.createPDFWithChromium(page, input);
  }

  private async createdFlattenedPDF(page: Page, input: FileGeneratorInput): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const bufferFile = await this.createJPG(page, input);
    const jpgImage: PDFImage = await pdfDoc.embedJpg(bufferFile);

    const ppiScale = SCREENSHOT_DEFAULT_PPI / input.pixelsPerInch;
    const scaledWidth = Math.round(input.pageWidth) * ppiScale;
    const scaledHeight = Math.round(input.pageHeight) * ppiScale;
    const jpgScaledDimensions = jpgImage.scale(ppiScale);

    const pagePdf = pdfDoc.addPage([scaledWidth, scaledHeight]);
    pagePdf.drawImage(jpgImage, {
      x: 0,
      y: 0,
      width: jpgScaledDimensions.width,
      height: jpgScaledDimensions.height,
    });
    const pdfBytes = await pdfDoc.save();
    return pdfBytes;
  }

  private async createPDFWithChromium(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    await page.evaluate(ChromiumService.preprocessImagesInSvg());

    const scale = 96 / input.pixelsPerInch;
    const scaledWidth = input.pageWidth * scale;
    const scaledHeight = input.pageHeight * scale;
    const content = await page.pdf({
      width: scaledWidth,
      height: scaledHeight,
      margin: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
      printBackground: true,
    });
    return content;
  }

  private async createJPG(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    const jpgBuffer = await this.screenshotByClip(page, {
      type: 'jpeg',
      width: input.pageWidth,
      height: input.pageHeight,
      quality: 100,
    });

    const jpgBufferPPI = await this.setOutputImagePPI(jpgBuffer, input);
    return jpgBufferPPI;
  }

  private async compressPngImage(buffer: Buffer): Promise<Buffer> {
    console.log('ChromiumFileHandler >>> CompressPngImage() START');
    try {
      const imagemin = require('imagemin');
      const imageminPngquant = require('imagemin-pngquant');
      const optimizedImage = await imagemin.buffer(buffer, {
        plugins: [imageminPngquant({ quality: [0.6, 0.8] })],
      });
      console.log('ChromiumFileHandler >>> CompressPngImage() END');
      return optimizedImage;
    } catch (error) {
      console.log('ChromiumFileHandler >>> CompressPngImage() ERROR:', error);
    }
    return buffer;
  }

  private async createPNG(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    const pngBuffer = await this.screenshotByClip(page, {
      type: 'png',
      width: input.pageWidth,
      height: input.pageHeight,
      omitBackground: true,
    });

    const pngBufferPPI = await this.setOutputImagePPI(pngBuffer, input);
    if (input.scaleToFit) {
      return await this.compressPngImage(pngBufferPPI);
    }
    return pngBufferPPI;
  }

  private async createSVG(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const tmpFile = `${workingDirTmp}/${randomString(false, 3)}.svg`;
    const svgService = new SVGService();
    const svgContents = await svgService.getContentSVG(page, input);
    fs.writeFileSync(tmpFile, svgContents);
    const buffer = fs.readFileSync(tmpFile);
    fs.unlinkSync(tmpFile);
    await Promise.all([
      svgService.cleanup(),
      this.cleanup(workingDirTmp),
    ]).catch((error) => {
      console.error('createSVG() ERROR:', error);
    });
    return buffer;
  }

  async createThumbnailImage(page: Page, prefix: string): Promise<string> {
    console.log(`>ChromiumFileHandler.createThumbnailImage(): starting`);

    const contentImage = await page.screenshot({
      type: 'jpeg',
      quality: 90,
      fullPage: true,
    }); //can we reduce the quality further without a noticeable difference? What is the max size a thumbnail is ever displayed in our UI?
    
    const directory = `public/output/${prefix}`;
    const filePath = `${directory}/${randomString(false, 8)}.jpeg`;
    await S3.uploadByContent(contentImage, filePath, 'image/jpg')
    .catch((error) => {
      throw new Error(`Failed to upload thumbnail file ${prefix} to S3: `, error);
    });

    return stripFirstDirectory(filePath);
  }
}
