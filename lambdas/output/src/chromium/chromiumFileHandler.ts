import * as fs from 'fs';
import { Page } from 'puppeteer-core';
import * as gm from 'gm'; //GraphicsMagick
import { PDFDocument, PDFImage } from 'pdf-lib';
import { PageFormat, EditorType } from '@shared/API';
import {
  ExportNewOptions,
  FileGeneratorInput,
  SvgOptions,
  SVGPositionSections,
  TrimMarkPositions,
} from '@output/types';
import {
  TRIM_MARKS_SIZE,
  LINE_THICKNESS,
  RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM,
  getPdfZoomValue,
} from '@shared/helpers/units';
import {
  getContentByTag,
  getRowColumnIndex,
  removeTransform,
  removeViewBox,
  removeXMLContent,
  updateXYPosition,
} from '@output/helpers/utils-svg';
import { prepareWorkingDir } from '@shared/helpers/utility';
import { execShellCommand } from '@shared/helpers/execute';
import { slug, randomString, stripFirstDirectory } from "@shared/helpers/string";
import S3 from '@shared/services/s3';
import ChromiumService from '@shared/services/chromium';
import GeneratorServerService from '@output/services/generator-server';
import { ExportSvgService } from '@output/services/exportSvgService';
import path from 'path';
import { TrimMarksOptions, useOutputTrimMarksHandler } from '@output/services/trimmarkService';

const CONTENT_TYPE_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  jpeg: 'image/jpg',
  png: 'image/png',
  svg: 'image/svg+xml',
}

const svgXmlns = 'http://www.w3.org/2000/svg';

/**
 * Handles file generation for all output types. Uses a pre-existing puppeteer Page instance created in ChromiumHandler.
 */
export class ChromiumFileHandler {
  private async cleanup(workingDirTmp: string) {
    try {
      if (workingDirTmp && fs.existsSync(workingDirTmp)) {
        const files = fs.readdirSync(workingDirTmp);
        for (const file of files) {
          const filePath = path.join(workingDirTmp, file);
          fs.unlinkSync(filePath);
        }
        fs.rmdirSync(workingDirTmp);
      }
    } catch (error) {
      console.error(`Error cleaning up temporary directory ${workingDirTmp}:`, error);
    }
  }

  /**
   * Calls different file creation methods depending on the input file type. Uploads the generated file content to S3.
   * @param page - the Puppeteer page data - used to manipulate the HTML that Chromium will screenshot
   * @param input - the specs for the output image
   * @returns a path to the generated file that can eventually be used by Pusher on the frontend client
   */
  async generateFile(page: Page, input: FileGeneratorInput) {
    console.log(`>generateFile(): starting for pageId ${input.pageId}, pageFormat=${input.pageFormat}`);

    let content: Buffer | string | Uint8Array;
    switch (input.pageFormat) {
      case PageFormat.PDF:
        content = await this.createPDF(page, input);
        break;
      case PageFormat.SVG:
        content = await this.createSVG(page, input);
        break;
      case PageFormat.JPG:
        content = await this.createJPG(page, input);
        break;
      case PageFormat.PNG:
        content = await this.createPNG(page, input);
        break;
      default:
         // This error will be caught by the top-level lambda so Sentry can track it
        throw new Error(`Unsupported pageFormat ${input.pageFormat} for pageId ${input.pageId}`);
    }

    const outputDir = `public/output/${input.prefix}`;
    const fileExtension = input.pageFormat === PageFormat.JPG ? 'jpeg' : input.pageFormat.toString().toLowerCase();
    const filePath = `${outputDir}/${slug(input.title)}-${input.pageId}.${fileExtension}`;

    // LOCAL TEST: Write output to local filesystem instead of S3
    const pathFileTest = `output/output.${input.pageFormat.toLowerCase()}`;
    fs.writeFileSync(pathFileTest, content as string);
    console.log(`generateFile(): LOCAL TEST - wrote output to ${pathFileTest}`);

    await S3.uploadByContent(content, filePath, CONTENT_TYPE_MAP[fileExtension])
      .catch((error: any) => {
        throw new Error(`Failed to upload output file for pageId ${input.pageId} to S3: `, error);
      });
    console.log(`generateFile(): done for pageId ${input.pageId}`);
    return stripFirstDirectory(filePath);
  }

  /**
   * Sets the PPI (pixel density) attribute on the output image from the ImageMagick/Chromium default of 72 to match what was set on the original design settings (Corjl defaults to 300).
   * A higher PPI value doesn't affect the file size - it's just a metadata setting for printers rather than additional pixel data.
   * This method does not affect the image quality, dimensions, or output file size!
   * 
   * Currently only being used on JPG (which includes flattened PDF) and PNG outputs.
   * @param filePath the path to the file to modify
   * @param input 
   * @returns true if the imageMagick operation ran successfully, undefined if no ImageMagick operation was needed
   */
  private setOutputImagePPI(imageBuffer: Buffer, input: FileGeneratorInput): Promise<Buffer> {
    console.log(`setOutputImagePPI(): starting for pageId ${input.pageId}, pixelsPerUnit: ${input.pixelsPerInch}`);
    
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

  private calculateSVGExportScale(input: FileGeneratorInput, options?: SvgOptions) {
    const { scale = 1 } = options || {};
    const { outputWidth, outputHeight } = this.getOutputSize(input);
    const viewBox = `viewBox="0 0 ${outputWidth} ${outputHeight}" `;
    const matrix = `matrix(${scale} 0 0 ${scale} 0 0)`;
    const scaleWidth = outputWidth * scale;
    const scaleHeight = outputHeight * scale;

    return {
      viewBox,
      matrix,
      scaleWidth,
      scaleHeight,
    };
  }

  private getSizeAndTransformBleed(input: FileGeneratorInput) {
    const bleedSize = input.showBleed ? (input.pageBleed || 0) : 0;
    const newWidth = input.pageWidth + 2 * bleedSize;
    const newHeight = input.pageHeight + 2 * bleedSize;
    return {
      width: newWidth,
      height: newHeight,
      transform: `transform="matrix(1 0 0 1 ${bleedSize} ${bleedSize})"`,
      viewBox: `viewBox="${-bleedSize} ${-bleedSize} ${newWidth} ${newHeight}"`,
    }
  }

  private updateWidthHeight(content: string, width: number, height: number) {
    content = content.replace(/width="[^"]*"/, `width="${width}"`);
    content = content.replace(/height="[^"]*"/, `height="${height}"`);
    return content;
  }

  private updatedWidthHeightBySectionIndex(content: string, index: number, input: FileGeneratorInput) {
    const { pageColumns = 1, pageRows = 1 } = input;
    const { row, col } = getRowColumnIndex(pageColumns, pageRows, index);
    const bleedSize = input.showBleed ? (input.pageBleed || 0) : 0;
    let newWidth = input.sectionWidth;
    let newHeight = input.sectionHeight;
    if (col === 1) {
      newWidth += bleedSize;
    }
    if (col === pageColumns) {
      newWidth += bleedSize;
    }
    if (row === 1) {
      newHeight += bleedSize;
    }
    if (row === pageRows) {
      newHeight += bleedSize;
    }
    content = this.updateWidthHeight(content, newWidth, newHeight);
    return content;
  }

  private async createSVGForSVGEditor(pageChromium: Page, input: FileGeneratorInput) {
    console.log(`createSVGForSVGEditor(): starting for pageId ${input.pageId}`);
    const content: string = await pageChromium.content();
    await pageChromium.close().catch(console.error);
    const getPositionBySections = (): { sectionData: SVGPositionSections[], pageColumns: number, pageRows: number} => {      
      const pageColumns = Math.floor(input.pageWidth / input.sectionWidth);
      const pageRows = Math.floor(input.pageHeight / input.sectionHeight);
      console.log('createSVGForSVGEditor(): pageColumns=', pageColumns, 'pageRows=', pageRows);
      
      const sections = pageColumns * pageRows;
      const sectionData = [];

      let top = 0;
      let left = 0;
      for (let sectionIndex = 1; sectionIndex <= sections; sectionIndex++) {
        sectionData.push({ top, left, sectionIndex });
        left += input.sectionWidth;
        if (left >= input.pageWidth) {
          top += input.sectionHeight;
          left = 0;
        }
      }
      return {
        sectionData,
        pageColumns,
        pageRows,
      };
    };

    const { sectionData: positionBySections, pageColumns, pageRows } = getPositionBySections();
    const totalSections = positionBySections.length;
    const headTag = getContentByTag(content, 'head', 0) as string;
    const styles = getContentByTag(headTag, 'style') as string[];

    const svgContents = await Promise.all(
      Array.from({ length: totalSections }, async (_, index) => {
        const svgContent = getContentByTag(content, 'svg', index) as string;
        const exportSvgService = new ExportSvgService({
          ...input,
          sectionIndex: index + 1,
          pageColumns,
          pageRows,
          elements: input.elementsBySection?.[index],
        }, svgContent, styles);
        console.log('exportSvgService.export...');
        const contentSVG = await exportSvgService.export();
        console.log('exportSvgService.export() done...');
        await exportSvgService.cleanup().catch((error) => {
          console.error(`Error cleaning up ExportSvgService:`, error);
        });
        return contentSVG;
      })
    );

    if (svgContents.length === 1) {
      let svgContent = svgContents.join('');
      svgContent = removeXMLContent(svgContent);
      const { width, height } = this.getSizeAndTransformBleed(input);
      svgContent = this.updateWidthHeight(svgContent, width, height);
      svgContent = removeViewBox(svgContent);
      svgContent = removeTransform(svgContent);
      return svgContent;
    }

    for (let section = 0; section < svgContents.length; section++) {
      const sectionPosition = positionBySections[section];
      const bleedSize = input.showBleed ? (input.pageBleed || 0) : 0;
      let newLeft = sectionPosition.left;
      let newTop = sectionPosition.top;
      const { row, col } = getRowColumnIndex(pageColumns, pageRows, sectionPosition?.sectionIndex || 1);
      if (row !== 1) {
        newTop += bleedSize;
      }
      if (col !== 1) {
        newLeft += bleedSize;
      }
      svgContents[section] = svgContents[section].replace('<svg', `<svg x="${newLeft}" y="${newTop}" `);
      svgContents[section] = this.updatedWidthHeightBySectionIndex(svgContents[section], sectionPosition?.sectionIndex || 1, {
        ...input,
        sectionIndex: sectionPosition?.sectionIndex || 1,
        pageColumns,
        pageRows,
      });
      svgContents[section] = removeTransform(svgContents[section]);
      svgContents[section] = removeViewBox(svgContents[section]);
    }
    let svgContent = svgContents.join('');
    svgContent = removeXMLContent(svgContent);
    const { width, height } = this.getSizeAndTransformBleed(input);

    return `<svg
      xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink"
      xmlns:svgjs="http://svgjs.com/svgjs"
      width="${width}"
      height="${height}"
    >
      ${svgContent}
    </svg>`;
  }

  async getEntireSVGContentForSVGEditor(page: Page, input: FileGeneratorInput, options?: SvgOptions) {
    let opts: SvgOptions | undefined = options;
    if (input.showTrimMarks && opts) {
      opts = { ...opts, scale: 1 }
    }
    let svgContent = await this.createSVGForSVGEditor(page, input);
    const { scaleWidth, scaleHeight, matrix, viewBox } = this.calculateSVGExportScale(input, opts);
    const doctype = '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">';
    let svgContainer = `
     ${doctype}
      <svg
        width="${scaleWidth}"
        height="${scaleHeight}"
        xmlns="${svgXmlns}"
        xmlns:xlink="http://www.w3.org/1999/xlink"
        version="1.1"
        xml:space="preserve"
        transform="${matrix}"
        ${viewBox}
      >
        ##svgContent##
      </svg>
    `;
    svgContent = svgContent.replace(doctype, '');
    svgContainer = svgContainer.replace('##svgContent##', svgContent);
    return svgContainer;
  }

  async getEntireSVGContentForFabricEditor(page: Page, input: FileGeneratorInput, options?: SvgOptions): Promise<Buffer> {
    const { outputWidth, outputHeight } = this.getOutputSize(input);
    const newOptions: ExportNewOptions = {
      ...options,
      exportWidth: outputWidth,
      exportHeight: outputHeight,
      scale: options?.scale || 1,
      bleedSize: input.showBleed ? input.pageBleed : 0,
      flatten: input.flatten,
    }
    return await this.handleLargeSVGContentString(page, newOptions);
  }

  private async createPDFWithSVG(page: Page, input: FileGeneratorInput, options: SvgOptions): Promise<string | Buffer> {
    const opts: SvgOptions | undefined = options;
    if (input.editorType === EditorType.SVG) {
      return this.getEntireSVGContentForSVGEditor(page, input, opts);
    }
    return await this.getEntireSVGContentForFabricEditor(page, input, opts);
  }

  private getTrimMarksData(input: FileGeneratorInput) {
    const STROKE_WIDTH_LINE = 4;
    const { outputWidth, outputHeight } = this.getOutputSize({ ...input, showTrimMarks: false });
    const options: TrimMarksOptions = {
      scale: 1,
      pageBleed: input?.showBleed ? Number(input.pageBleed) : 0,
      pageColumns: Math.floor(outputWidth / input.sectionWidth),
      pageRows: Math.floor(outputHeight / input.sectionHeight),
      pageWidth: outputWidth,
      pageHeight: outputHeight,
    }

    let trimmarkLines = [];
    const {
      margin,
      widthTrimMarks,
      heightTrimMarks,
      TRIM_MARKS_SIZE,

      get4CornersPaperTrimMarkLines,
      getPageColumnsTrimMarks,
      getPageRowsTrimMarks,
    } = useOutputTrimMarksHandler(options);
    trimmarkLines = [...get4CornersPaperTrimMarkLines()];

    if (options.pageColumns > 1) {
      trimmarkLines = trimmarkLines.concat([...getPageColumnsTrimMarks()]);
    }
    if (options.pageRows > 1) {
      trimmarkLines = trimmarkLines.concat([...getPageRowsTrimMarks()]);
    }
    const trimMarksContent: string[] = [];
    trimMarksContent.push(
      `<svg
        width="${widthTrimMarks}"
        height="${heightTrimMarks}"
        style="top: -${margin}px, left: -${margin}px"
      >`
    );

    for (let i = 0; i < trimmarkLines.length; i++) {
      const trimmarkLine = trimmarkLines[i];
      trimMarksContent.push(
        `<line key="${i}"
          x1="${trimmarkLine.x1}"
          x2="${trimmarkLine.x2}"
          y1="${trimmarkLine.y1}"
          y2="${trimmarkLine.y2}"
          stroke="#777"
          stroke-width="${STROKE_WIDTH_LINE}"
        />`
      )
    }
    trimMarksContent.push('</svg>');
    return {
      margin,
      content: trimMarksContent.join(''),
      trimMarkSize: TRIM_MARKS_SIZE,
    }
  }

  private async createSVGWithTrimMarksWithWSVGEditorCase(svgContent: string, input: FileGeneratorInput): Promise<string> {
    if (input.showTrimMarks) {
      const { outputWidth, outputHeight } = this.getOutputSize(input);
      const trimMarksData = this.getTrimMarksData(input);
      console.log('getTrimMarksData() 999...');
      const doctype = '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">';
      let svgContainer = `
        ${doctype}
        <svg
          width="${outputWidth}"
          height="${outputHeight}"
          xmlns="${svgXmlns}"
          xmlns:xlink="http://www.w3.org/1999/xlink"
          xml:space="preserve"
          version="1.1"
        >
          ##svgContent##
          ##trimMarks##
        </svg>
      `;
      svgContent = svgContent.replace(doctype, '');
      svgContent = updateXYPosition(svgContent, 'svg', trimMarksData.margin, trimMarksData.margin);
      svgContainer = svgContainer.replace('##svgContent##', svgContent).replace('##trimMarks##', trimMarksData.content);
      return svgContainer;
    }
    return svgContent;
  }

  private async writeArrayToFileStream(data: string[], tmpFile: string) {
    return new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(tmpFile, {
        flags: 'w',
        encoding: 'utf8'
      });

      writeStream.on('error', (error) => {
        reject(error);
      });

      writeStream.on('finish', () => {
        resolve(true);
      });

      for (let i = 0; i < data.length; i++) {
        if (!data) {
          continue;
        }
        writeStream.write(data[i]);
      }
      writeStream.end();
    });
  }

  private async handleLargeSVGContentString(page: Page, options: any): Promise<Buffer> {
    console.log('handleLargeSVGContentString()...');
    const result: string[] = [];
    await page.exposeFunction('saveToArray', (data: string) => {
      result.push(data);
    });
    await page.evaluate(opt => {
      const contentArray = (window as any).corjlFabricCanvas.exportNew('SVG', opt);
      for (let i = 0; i < contentArray.length; i++) {
        (window as any).saveToArray(contentArray[i]);
      }
    }, options);
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const fileTmp = `${workingDirTmp}/${randomString(false, 5)}.svg`;
    await this.writeArrayToFileStream(result, fileTmp);
    const bufferLargeSVG = fs.readFileSync(fileTmp);
    fs.unlinkSync(fileTmp);
    return bufferLargeSVG;
  }

  private async createSVG(page: Page, input: FileGeneratorInput, options?: SvgOptions): Promise<string | Buffer> {
    let opts: SvgOptions | undefined = options;
    if (input.showTrimMarks && opts) {
      opts = { ...opts, scale: 1 }
    }
    if (input.editorType === EditorType.SVG) {
      let svgContent = '';
      svgContent = await this.createSVGForSVGEditor(page, input);
      svgContent = removeXMLContent(svgContent);
      svgContent = await this.createSVGWithTrimMarksWithWSVGEditorCase(svgContent, input);
      return svgContent;
    }
    const { outputWidth, outputHeight } = this.getOutputSize({
      ...input,
      showTrimMarks: false,
    });
    const inputExport: ExportNewOptions = {
      exportWidth: outputWidth,
      exportHeight: outputHeight,
      scale: 1,
      bleedSize: input.showBleed ? input.pageBleed : 0,
      showTrimMarks: input.showTrimMarks,
    }
    const svgContent = await this.handleLargeSVGContentString(page, inputExport);
    const svgFilePath = `public/output/${input.prefix}/${slug(input.title)}-trimmarks-${input.pageId}.svg`;
    await S3.uploadByContent(svgContent, svgFilePath, 'image/svg+xml');
    return svgContent;
  }

  private async screenshotWithChromium(page: Page, input: FileGeneratorInput, type: 'png' | 'jpeg'): Promise<Buffer> {
    const { outputWidth, outputHeight } = this.getOutputSize({
      ...input,
      showTrimMarks: false,
    });
    const imageBuffer = await page.screenshot({
      type,
      clip: {
        x: 0,
        y: 0,
        width: outputWidth,
        height: outputHeight,
      },
      quality: type === 'jpeg' ? 100 : undefined,
      omitBackground: type == 'png' ? true : undefined,
    });
    return imageBuffer;
  }

  private calculateTrimMarkPositions(size: { width: number, height: number }, bleedSize: number) {
    const halfTrimMarkSize = TRIM_MARKS_SIZE / 2;
    return {
      left: halfTrimMarkSize - LINE_THICKNESS + bleedSize,
      right: size.width + halfTrimMarkSize + LINE_THICKNESS - bleedSize,
      top: halfTrimMarkSize - LINE_THICKNESS + bleedSize,
      bottom: size.height + halfTrimMarkSize + LINE_THICKNESS - bleedSize
    };
  }
  
  private createTrimMarkLines(positions: TrimMarkPositions, newWidth: number, newHeight: number, bleedSize: number) {
    const { left, right, top, bottom } = positions;
    // Match trimmarkService: shorter lines when bleed is present
    const lineLength = bleedSize > 0 ? (TRIM_MARKS_SIZE / 2) : (TRIM_MARKS_SIZE * 2);
    const trimMarkLines = [
      // Top left corner
      `line ${left},0 ${left},${top + lineLength}`, // vertical line
      `line 0,${top} ${left + lineLength},${top}`, // horizontal line

      // Top right corner
      `line ${right - 1},0 ${right - 1},${top + lineLength}`, // vertical line
      `line ${right - lineLength},${top} ${newWidth},${top}`, // horizontal line

      // Bottom left corner
      `line ${left},${bottom - lineLength} ${left},${newHeight}`, // vertical line
      `line 0,${bottom - 1} ${left + lineLength},${bottom - 1}`, // horizontal line

      // Bottom right corner
      `line ${right - 1},${bottom - lineLength} ${right - 1},${newHeight}`, // vertical line
      `line ${right - lineLength},${bottom - 1} ${newWidth},${bottom - 1}` // horizontal line
    ];
    return trimMarkLines.join(' ');
  }

  private async drawTrimMarks(imageBuffer: Buffer, bleedSize: number, type: 'png' | 'jpeg'): Promise<Buffer> {
    console.log('drawTrimMarks(): starting');
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
   
    const imageMagick = gm.subClass({ imageMagick: true });
    return new Promise((resolve, reject) => {
      imageMagick(imageBuffer)
        .size((err, size) => {
          if (err) {
            reject(new Error(`Error getting image size: ${err.message}`));
            return;
          }
          
          console.log('Image size: ', size, bleedSize);
          const halfTrimMarkSize = TRIM_MARKS_SIZE / 2;
          const newWidth = size.width + TRIM_MARKS_SIZE;
          const newHeight = size.height + TRIM_MARKS_SIZE;
          const positions = this.calculateTrimMarkPositions(size, bleedSize);
          const trimMarkLines = this.createTrimMarkLines(positions, newWidth, newHeight, bleedSize);
          const tempImageFileTrimMarks = `${workingDirTmp}/${randomString(false, 5)}-trimmarks.${type}`;
          
          const bgColor = type === 'png' ? 'none' : '#ffffff';
          const bgCommand = imageMagick(newWidth, newHeight, bgColor);
          bgCommand
            .colorspace('sRGB')
            .stroke('rgb(120, 120, 120)', LINE_THICKNESS)
            .draw(trimMarkLines)
            .write(tempImageFileTrimMarks, (err) => {
              if (err) {
                reject(new Error(`Error creating trim marks: ${err.message}`));
                return;
              }
              
             
              const tempImageFile = `${workingDirTmp}/${randomString(false, 5)}.${type}`;
              fs.writeFileSync(tempImageFile, imageBuffer);
              imageMagick(tempImageFileTrimMarks)
                .composite(tempImageFile)
                .colorspace('sRGB') 
                .geometry(`+${halfTrimMarkSize}+${halfTrimMarkSize}`)
                .toBuffer((err, buffer) => {
                  fs.unlinkSync(tempImageFileTrimMarks);
                  fs.unlinkSync(tempImageFile);
                  
                  if (err) {
                    reject(new Error(`Error compositing image: ${err.message}`));
                  } else {
                    console.log('drawTrimMarks(): done');
                    resolve(buffer);
                  }
                });
            });
        });
    });
  }

  private async base64ToBuffer(url: string) {
    const base64Data = url.split(',')[1];
    return Buffer.from(base64Data, 'base64');
  }

  private async createJPG(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    const { outputWidth, outputHeight } = this.getOutputSize({
      ...input,
      showTrimMarks: false,
    });

    let jpgBuffer: Buffer;
    if (input.editorType === EditorType.SVG) {
      console.log(`createJPG() screenshotWithChromium: starting for pageId ${input.pageId}`);
      jpgBuffer = await this.screenshotWithChromium(page, input, 'jpeg');
      console.log(`createJPG() screenshotWithChromium: done for pageId ${input.pageId}`);
    } else {
      const inputExport: ExportNewOptions = {
        exportWidth: outputWidth,
        exportHeight: outputHeight,
        scale: 1,
        bleedSize: input.showBleed ? input.pageBleed : 0,
      }
      console.log(inputExport, 'createJPG() NEW EXPORT');
      const jpgBase64 = await page.evaluate((opts: any) => (window as any).corjlFabricCanvas.exportNew('JPG', opts), inputExport);
      jpgBuffer = await this.base64ToBuffer(jpgBase64);
      console.log('Paste JPG CASE');
    }

    if (input.showTrimMarks) {
      const bleedSize = input.showBleed ? input.pageBleed : 0;
      jpgBuffer = await this.drawTrimMarks(jpgBuffer, bleedSize, 'jpeg');
    }

    jpgBuffer = await this.setOutputImagePPI(jpgBuffer, input);
    return jpgBuffer;
  }

  private async createPNG(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    const { outputWidth, outputHeight } = this.getOutputSize({
      ...input,
      showTrimMarks: false,
    });

    let pngBuffer: Buffer;
    if (input.editorType === EditorType.SVG) {
      console.log(`createPNG() screenshotWithChromium: starting for pageId ${input.pageId}`);
      pngBuffer = await this.screenshotWithChromium(page, input, 'png');
      console.log(`createPNG() screenshotWithChromium: done for pageId ${input.pageId}`);
    } else {
      const inputExport: ExportNewOptions = {
        exportWidth: outputWidth,
        exportHeight: outputHeight,
        scale: 1,
        bleedSize: input.showBleed ? input.pageBleed : 0,
      }
      console.log('CreatePNG ==> NEW EXPORT');
      const pngBase64 = await page.evaluate((opts: any) => (window as any).corjlFabricCanvas.exportNew('PNG', opts), inputExport);
      pngBuffer = await this.base64ToBuffer(pngBase64);
      console.log('Paste PNG Case')
    }

    if (input.showTrimMarks) {
      const bleedSize = input.showBleed ? input.pageBleed : 0;
      pngBuffer = await this.drawTrimMarks(pngBuffer, bleedSize, 'png');
    }

    pngBuffer = await this.setOutputImagePPI(pngBuffer, input);
    return pngBuffer;
  }

  async createPDF(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    // const useChromium = input.editorType === EditorType.SVG && (!input.canUseBetaVersion || input.isChromiumExportPdf);
    const useChromium = input.editorType === EditorType.SVG;
    if (useChromium) {
      console.log('createPDF() => createPDFWithChromium');
      return await this.createPDFWithChromium(page, input);
    }

    console.log('createPDF() => createPDFWithCanvasEditor');
    return await this.createPDFWithCanvasEditor(page, input);
  }

  private async createPDFWithChromium(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    console.log(`createPDFWithChromium(): starting for pageId ${input.pageId} | flatten: ${input.flatten}`);
    const { outputWidth, outputHeight } = this.getOutputSize(input);

    let scalePdfByRatioPPI = getPdfZoomValue(input.pixelsPerInch);
    if (input.flatten) {
      scalePdfByRatioPPI *= RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM;
    }
    const scaledWidth = outputWidth * scalePdfByRatioPPI;
    const scaledHeight = outputHeight * scalePdfByRatioPPI;
    console.log(`createPDFWithChromium(): Adding new PDF page with width & height: ${scaledWidth}x${scaledHeight}`);

    if (input.flatten) {
      const pdfDoc = await PDFDocument.create();
      const bufferFile = await this.createJPG(page, input);
      const jpgImage: PDFImage = await pdfDoc.embedJpg(bufferFile);
      console.log(`createPDFWithChromium(): scaling flattened JPG with value: ${scalePdfByRatioPPI}. Original dimensions: ${JSON.stringify(jpgImage.size())}`);
      const jpgScaledDimensions = jpgImage.scale(scalePdfByRatioPPI);
      console.log(`createPDFWithChromium(): New dimensions for flattened JPG: ${JSON.stringify(jpgScaledDimensions)}`);
      const pagePdf = pdfDoc.addPage([scaledWidth, scaledHeight]);
      pagePdf.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: jpgScaledDimensions.width,
        height: jpgScaledDimensions.height,
      });
      return await pdfDoc.save();
    }

    if (input.editorType === EditorType.SVG) {
      await page.evaluate(ChromiumService.preprocessImagesInSvg());
    }

    return await page.pdf({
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
  }

  private async createPDFWithCanvasEditor(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    console.log(`createPDFWithCanvasEditor(): starting for pageId ${input.pageId} | flatten: ${input.flatten}`);
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    try {
      let svgContent = await this.createPDFWithSVG(page, input, {
        exportWidth: input.pageWidth,
        exportHeight: input.pageHeight,
        scale: getPdfZoomValue(input.pixelsPerInch),
      } as SvgOptions);

      if (typeof svgContent === 'string') {
        const { outputWidth, outputHeight } = this.getOutputSize(input);
        const bgTransparent = `<rect style="fill: rgba(0,0,0,0)" x="0" y="0" width="${outputWidth}" height="${outputHeight}" >`;
        const bgWhiteDefaultPDF = `<rect style="fill: #fff" x="0" y="0" width="${outputWidth}" height="${outputHeight}">`;
        svgContent = svgContent.replace(bgTransparent, bgWhiteDefaultPDF);
      }

      const isSupportInkscape = process.env.SUPPORT_INKSCAPE ?? false;
      if (isSupportInkscape) {
        prepareWorkingDir(workingDirTmp);
        const tmpSvgInputFile = `${workingDirTmp}/${randomString(false, 5)}.svg`;
        const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;

        fs.writeFileSync(tmpSvgInputFile, svgContent as string);
        const inkscapeCmd = `inkscape ${tmpSvgInputFile} --export-type=pdf --export-dpi=${input.pixelsPerInch} -o ${tmpPdfOutputFile}`;
        await execShellCommand(inkscapeCmd);
        const pdfBuffer = fs.readFileSync(tmpPdfOutputFile);
        fs.unlinkSync(tmpSvgInputFile);
        fs.unlinkSync(tmpPdfOutputFile);
        console.log(`createPDFWithCanvasEditor(): done for pageId ${input.pageId}`);
        return pdfBuffer;
      }

      const svgFilePath = `public/output/${input.prefix}/${slug(input.title)}-${input.pageId}.svg`;
      await S3.uploadByContent(svgContent, svgFilePath, 'image/svg+xml');
      console.log('createPDFWithCanvasEditor(): svgFilePath', svgFilePath);

      const pdfFilePath = await GeneratorServerService.convertSvgToPdf({
        svgFilePath,
        prefix: input.prefix,
        title: input.title,
        pageNumber: input.pageId,
        dpi: input.pixelsPerInch,
        pageWidth: input.pageWidth,
        pageHeight: input.pageHeight,
        sectionWidth: input.sectionWidth,
        sectionHeight: input.sectionHeight,
        pageBleed: input.pageBleed,
        pixelsPerInch: input.pixelsPerInch,
        flatten: input.flatten,
        editorType: input.editorType,
      });

      console.log('createPDFWithCanvasEditor(): pdfFilePath', pdfFilePath);
      S3.delete(svgFilePath);
      console.log(`createPDFWithCanvasEditor(): done for pageId ${input.pageId}`);
      return await S3.getBufferFile(pdfFilePath) as Buffer;
    } catch (error) {
      console.error(error);
      return await this.createPDFWithChromium(page, input);
    } finally {
      this.cleanup(workingDirTmp);
    }
  }

  /**
   * Creates a lower-quality thumbnail image from the given page, using a Puppeteer screenshot.
   * @param page 
   * @param prefix a file path to the image, which includes the orgId
   * @returns the file path to the generated thumbnail image
   */
  async createThumbnailImage(page: Page, prefix: string): Promise<string> {
    console.log(`createThumbnailImage(): starting`);

    const contentImage = await page.screenshot({
      type: 'jpeg',
      quality: 100,
      fullPage: true,
    }); //can we reduce the quality further without a noticeable difference? What is the max size a thumbnail is ever displayed in our UI?
    
    const directory = `public/output/${prefix}`;
    const filePath = `${directory}/${randomString(false, 5)}.jpeg`;

    await S3.uploadByContent(contentImage, filePath, 'image/jpg')
    .catch((error) => {
      throw new Error(`Failed to upload thumbnail file ${prefix} to S3: `, error);
    });

    return stripFirstDirectory(filePath);
  }

  private getOutputSize(input: FileGeneratorInput) {
    let outputWidth = input.pageWidth;
    let outputHeight = input.pageHeight;
    if (input.showBleed) {
      outputWidth += (input.pageBleed * 2);
      outputHeight += (input.pageBleed * 2);
      console.log('calculateActualSizeOutput showBleed: ', outputWidth, outputHeight);
    }
    
    if (input.showTrimMarks) {
      outputWidth += TRIM_MARKS_SIZE;
      outputHeight += TRIM_MARKS_SIZE;
      console.log('calculateActualSizeOutput showTrimMarks: ', outputWidth, outputHeight);
    }
  
    const size = {
      outputWidth,
      outputHeight,
    }
  
    return size;
  }
}
