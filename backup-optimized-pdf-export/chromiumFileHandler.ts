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
  InputConvertSvgToPdfOptimized,
} from '@output/types';
import { optimizeSvgImages } from '@output/services/svgImageOptimizer';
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
import { delay, prepareWorkingDir } from '@shared/helpers/utility';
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
    //TODO eventually create a class (OutputPage?) that has each img type inherit and have its own Create()/Generate() method so we don't need this switch case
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

    const pathFileTest = `output/output.${input.pageFormat.toLowerCase()}`;
    fs.writeFileSync(pathFileTest, content as string);
    return pathFileTest;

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

  // private async getChunkedSVGContent(page: Page, options: ExportNewOptions) {
  //   const size = await page.evaluate((opt) => {
  //     return new Promise(resolve => {
  //       const CHUNK_SIZE = 1024 * 1024 * 10; // 10Mb
  //       (window as any).svgContent = [];
  //       const svgContent = (window as any).corjlFabricCanvas.exportNew('SVG', opt);
  //       const totalChunks = Math.ceil(svgContent.length / CHUNK_SIZE);
  //       let sendChunks = 0;
  //       function sendNextChunk() {
  //         if (sendChunks >= totalChunks) {
  //           resolve((window as any).svgContent?.length || 0)
  //           return;
  //         }
  //         const start = sendChunks * CHUNK_SIZE;
  //         const end = Math.min(start + CHUNK_SIZE, svgContent.length);
  //         const chunk = svgContent.substring(start, end);

  //         (window as any).svgContent.push(chunk);
  //         sendChunks++;
  //         setTimeout(sendNextChunk, 0)
  //       }
  //       sendNextChunk();
  //     })

  //   }, options) as number;
  //   const promises = [];
  //   for (let i = 0; i < size; i++) {
  //     promises.push(await page.evaluate((index: number) => (window as any).svgContent[index], i))
  //   }
  //   const final = await Promise.all(promises);
  //   return final.join('');
  // }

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
    await delay(2000);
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
  /**
   * Creates an SVG file of the page using Fabric
   * Adds trim marks if needed
   * @param page 
   * @param input 
   * @param options - object containing {exportWidth, exportHeight}, or undefined
   * @returns a string representing the final SVG content
   */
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
  
  private createTrimMarkLines(positions: TrimMarkPositions, newWidth: number, newHeight: number) {
    const { left, right, top, bottom } = positions;
    const trimMarkLines = [
      // Top left corner
      `line ${left},0 ${left},${top + (TRIM_MARKS_SIZE * 2)}`, // vertical line
      `line 0,${top} ${left + (TRIM_MARKS_SIZE * 2)},${top}`, // horizontal line
      
      // Top right corner
      `line ${right - 1},0 ${right - 1},${top + (TRIM_MARKS_SIZE * 2)}`, // vertical line
      `line ${right - (TRIM_MARKS_SIZE * 2)},${top} ${newWidth},${top}`, // horizontal line
      
      // Bottom left corner
      `line ${left},${bottom - (TRIM_MARKS_SIZE * 2)} ${left},${newHeight}`, // vertical line
      `line 0,${bottom - 1} ${left + (TRIM_MARKS_SIZE * 2)},${bottom - 1}`, // horizontal line
      
      // Bottom right corner
      `line ${right - 1},${bottom - (TRIM_MARKS_SIZE * 2)} ${right - 1},${newHeight}`, // vertical line
      `line ${right - (TRIM_MARKS_SIZE * 2)},${bottom - 1} ${newWidth},${bottom - 1}` // horizontal line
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
          const trimMarkLines = this.createTrimMarkLines(positions, newWidth, newHeight);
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

  async createPDFWithChromium(page: Page, input: FileGeneratorInput): Promise<Buffer> {
    if (input.editorType === EditorType.SVG) {
      await page.evaluate(ChromiumService.preprocessImagesInSvg());
    }
    const { outputWidth, outputHeight } = this.getOutputSize(input);
    const scalePdfByRatioPPI = getPdfZoomValue(input.pixelsPerInch);
    const scaledWidth = outputWidth * scalePdfByRatioPPI;
    const scaledHeight = outputHeight * scalePdfByRatioPPI;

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

  /**
   * Determines which type of PDF to generate and calls the corresponding helper method
   * 
   * PDF Generation Flow (in order of priority):
   * 1. Flattened PDF: When flatten=true, creates rasterized single-image PDF
   * 2. Optimized Unflatten PDF (DEFAULT): Image compression for smaller files
   * 3. Chromium PDF export: For SVG editor with specific conditions
   * 4. Standard Unflatten PDF: Legacy path when optimization is disabled
   * 
   * @param page 
   * @param input 
   * @returns a generated PDF in the form of a Buffer or Uint8Array
   */
  async createPDF(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    let result;
    
    // Check if we should use optimized PDF flow (default: true for unflatten PDFs)
    // Set useOptimizedPdf: false explicitly to disable optimization
    const shouldUseOptimizedPdf = input.useOptimizedPdf !== false;
    
    console.log(`createPDF(): flatten=${input.flatten}, useOptimizedPdf=${input.useOptimizedPdf}, shouldUseOptimizedPdf=${shouldUseOptimizedPdf}, editorType=${input.editorType}`);
    
    if (input.flatten) {
      // Flattened PDF - rasterize entire design to JPG then embed in PDF
      console.log('createPDF() => 1: Flattened PDF');
      result = await this.createdFlattenedPDF(page, input);
    } else if (shouldUseOptimizedPdf) {
      // OPTIMIZED UNFLATTEN PDF - DEFAULT for smaller file sizes
      // This applies JPEG compression to opaque images, reducing size by 60-80%
      console.log('createPDF() => 2: Optimized Unflatten PDF with image compression (DEFAULT)');
      result = await this.createUnFlattenedPDFWithSVGOptimized(page, input);
    } else if ((!input.canUseBetaVersion || input.isChromiumExportPdf) && input.editorType === EditorType.SVG) {
      // Chromium PDF export - used for SVG editor when optimization is disabled
      console.log('createPDF() => 3: Chromium PDF export (optimization disabled)');
      result = await this.createPDFWithChromium(page, input);
    } else {
      // Standard unflatten PDF - legacy path
      console.log('createPDF() => 4: Standard Unflatten PDF (optimization disabled)');
      result = await this.createUnFlattenedPDFWithSVG(page, input);
    }
    
    if (!input.printInColor) {
      return result;
    }
    return result;
    // const inputPdfFilePath = `public/output/${input.prefix}/${slug(input.title)}-${input.pageId}.pdf`;
    // await S3.uploadByContent(result, inputPdfFilePath, 'application/pdf');
    // const finalPDFilePath = await GeneratorServerService.convertPDFWithRGBColorsToCMYK({
    //   prefix: input.prefix,
    //   title: input.title,
    //   pageNumber: input.pageId,
    //   pdfFilePath: inputPdfFilePath,
    // }) as unknown as string;
    // S3.delete(inputPdfFilePath);
    // console.log(`createUnFlattenedPDFWithSVG(): done for pageId ${input.pageId}`);
    // return await S3.getBufferFile(finalPDFilePath) as Buffer;
  }

  /**
   * Creates a flattened PDF by generating a JPG, creating a PDF with the scaled JPG's size, then embedding the JPG on the PDF
   * @param page 
   * @param input 
   * @returns a Uint8Array containing the generated PDF bytes
   */
  private async createdFlattenedPDF(page: Page, input: FileGeneratorInput): Promise<Uint8Array> {
    console.log(`createdFlattenedPDF(): starting for pageId ${input.pageId}`);
    const pdfDoc = await PDFDocument.create();
    const bufferFile = await this.createJPG(page, input);
    const jpgImage: PDFImage = await pdfDoc.embedJpg(bufferFile);
    const scalePdfByRatioPPI = getPdfZoomValue(input.pixelsPerInch) * RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM;
    const { outputWidth, outputHeight } = this.getOutputSize(input);
    const scaledWidth = outputWidth * scalePdfByRatioPPI;
    const scaledHeight = outputHeight * scalePdfByRatioPPI;
    console.log(`createdFlattenedPDF(): scaling flattened JPG with value: ${scalePdfByRatioPPI}. Original dimensions: ${JSON.stringify(jpgImage.size())}`);
    const jpgScaledDimensions = jpgImage.scale(scalePdfByRatioPPI); // This will be a scale down most of the time
    console.log(`createdFlattenedPDF(): New dimensions for flattened JPG: ${JSON.stringify(jpgScaledDimensions)}`);

    // Add a page to the PDF that matches the scaled JPG's size
    console.log(`createdFlattenedPDF(): Adding new PDF page with width & height: ${scaledWidth}x${scaledHeight}`);
    const pagePdf = pdfDoc.addPage([ scaledWidth, scaledHeight ]);
    pagePdf.drawImage(jpgImage, {
      x: 0,
      y: 0,
      width: jpgScaledDimensions.width, //The JPG has already been scaled at this point, so this operation is not performing an additional scale
      height: jpgScaledDimensions.height,
    });
    const pdfBytes = await pdfDoc.save();
    console.log(`createdFlattenedPDF(): done for pageId ${input.pageId}`);
    return pdfBytes;
  }

  /**
   * Creates a PDF by first generating an SVG with the page content, then using Inkscape to create a PDF from the SVG
   * Currently only used on 2.0 designs
   * This does NOT flatten the PDF layers
   * Note: I don't think it's currently possible to get to this method in 2.0, due to the "Is Inkscape Required" check in the state machine,
   * which sends 2.0 PDF download requests to the EC2 server for processing
   * @param page 
   * @param input 
   * @returns a Buffer of the generated PDF bytes, or a Uint8Array of the PDF bytes if createFlattenedPDF() was required
   */
  private async createUnFlattenedPDFWithSVG(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    console.log(`createUnFlattenedPDFWithSVG(): starting for pageId ${input.pageId}`);
    const tmpSvgInputFile = `${workingDirTmp}/${randomString(false, 5)}.svg`;
    const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    const scale = getPdfZoomValue(input.pixelsPerInch);
    let svgContent = await this.createPDFWithSVG(page, input, {
      exportWidth: input.pageWidth,
      exportHeight: input.pageHeight,
      scale,
    } as SvgOptions);

    if (typeof svgContent === 'string') {
      const { outputWidth, outputHeight } = this.getOutputSize(input);
      const bgTransparent = `<rect style="fill: rgba(0,0,0,0)" x="0" y="0" width="${outputWidth}" height="${outputHeight}" >`;
      const bgWhiteDefaultPDF = `<rect style="fill: #fff" x="0" y="0" width="${outputWidth}" height="${outputHeight}">`;
      svgContent = svgContent.replace(bgTransparent, bgWhiteDefaultPDF);
    }
    try {
      const isSupportInkscape = process.env.SUPPORT_INKSCAPE ?? false;
      if (isSupportInkscape) {
        fs.writeFileSync(tmpSvgInputFile, svgContent);
        // Use Inkscape to convert the SVG to a PDF
        const inkscapeCmd = `inkscape ${tmpSvgInputFile} --export-type=pdf --export-dpi=${input.pixelsPerInch} -o ${tmpPdfOutputFile}`;
        await execShellCommand(inkscapeCmd);
        const pdfBuffer = fs.readFileSync(tmpPdfOutputFile);
        fs.unlinkSync(tmpSvgInputFile);
        fs.unlinkSync(tmpPdfOutputFile);
        console.log(`createUnFlattenedPDFWithSVG(): done for pageId ${input.pageId}`);
        return pdfBuffer;
      }
      else {
        const svgFilePath = `public/output/${input.prefix}/${slug(input.title)}-${input.pageId}.svg`;
        await S3.uploadByContent(svgContent, svgFilePath, 'image/svg+xml');
        console.log('svgFilePath', svgFilePath);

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

        console.log('pdfFilePath', pdfFilePath);
        S3.delete(svgFilePath);
        console.log(`createUnFlattenedPDFWithSVG(): done for pageId ${input.pageId}`);
        return await S3.getBufferFile(pdfFilePath) as Buffer;
      }
    } catch (error) {
      console.error(`Error occurred during createUnFlattenedPDFWithSVG() for pageId ${input.pageId}: ${JSON.stringify(error)}. Attempting to create flattened PDF instead.`);
      return this.createdFlattenedPDF(page, input);
    } finally {
      this.cleanup(workingDirTmp);
    }
  }

  /**
   * Creates an optimized unflattened PDF with image compression.
   * 
   * This method generates significantly smaller PDF files (typically 60-80% smaller)
   * by applying the following optimizations:
   * 1. Converts opaque PNG images embedded in SVG to JPEG format
   * 2. Applies lossy JPEG compression (default 85% quality)
   * 3. Downsamples images exceeding maximum resolution threshold
   * 4. Preserves PNG format for images with transparency
   * 
   * Supports both local (with Inkscape) and server-based processing.
   * 
   * @param page - Puppeteer page instance with rendered content
   * @param input - File generation input parameters including optimization options
   * @returns Buffer containing the optimized PDF bytes
   */
  private async createUnFlattenedPDFWithSVGOptimized(page: Page, input: FileGeneratorInput): Promise<Buffer | Uint8Array> {
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const tmpSvgInputFile = `${workingDirTmp}/${randomString(false, 5)}.svg`;
    const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    
    console.log(`createUnFlattenedPDFWithSVGOptimized(): starting for pageId ${input.pageId}`);
    console.log(`createUnFlattenedPDFWithSVGOptimized(): using optimized image compression`);
    
    const scale = getPdfZoomValue(input.pixelsPerInch);
    let svgContent = await this.createPDFWithSVG(page, input, {
      exportWidth: input.pageWidth,
      exportHeight: input.pageHeight,
      scale,
    } as SvgOptions);

    // Replace transparent background with white for PDF
    if (typeof svgContent === 'string') {
      const { outputWidth, outputHeight } = this.getOutputSize(input);
      const bgTransparent = `<rect style="fill: rgba(0,0,0,0)" x="0" y="0" width="${outputWidth}" height="${outputHeight}" >`;
      const bgWhiteDefaultPDF = `<rect style="fill: #fff" x="0" y="0" width="${outputWidth}" height="${outputHeight}">`;
      svgContent = svgContent.replace(bgTransparent, bgWhiteDefaultPDF);
    }

    try {
      // Check if we should use local Inkscape processing
      const isSupportInkscape = process.env.SUPPORT_INKSCAPE ?? false;
      
      if (isSupportInkscape) {
        // LOCAL PROCESSING: Apply image optimization directly, then use Inkscape
        console.log(`createUnFlattenedPDFWithSVGOptimized(): using LOCAL processing with Inkscape`);
        
        // Apply image optimization to SVG content
        const svgString = typeof svgContent === 'string' ? svgContent : svgContent.toString();
        const originalSize = Buffer.byteLength(svgString, 'utf8');
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Original SVG size: ${(originalSize / 1024 / 1024).toFixed(2)} MB`);
        
        const optimizationResult = await optimizeSvgImages(svgString, {
          enabled: true,
          jpegQuality: input.pdfOptimizationOptions?.jpegQuality ?? 85,
          maxResolution: input.pdfOptimizationOptions?.maxImageResolution ?? 4096,
          forcePng: input.pdfOptimizationOptions?.forcePng ?? false,
          targetDpi: input.pixelsPerInch,
        });
        
        const optimizedSvgContent = optimizationResult.optimizedSvg;
        const optimizedSize = Buffer.byteLength(optimizedSvgContent, 'utf8');
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Optimized SVG size: ${(optimizedSize / 1024 / 1024).toFixed(2)} MB`);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Size reduction: ${optimizationResult.savings}`);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Images: ${optimizationResult.details.jpegConversions} to JPEG, ${optimizationResult.details.preservedPng} kept PNG`);
        
        // Write optimized SVG to temp file
        fs.writeFileSync(tmpSvgInputFile, optimizedSvgContent);
        
        // Use Inkscape to convert the optimized SVG to PDF
        const inkscapeCmd = `inkscape ${tmpSvgInputFile} --export-type=pdf --export-dpi=${input.pixelsPerInch} -o ${tmpPdfOutputFile}`;
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Running Inkscape...`);
        await execShellCommand(inkscapeCmd);
        
        const pdfBuffer = fs.readFileSync(tmpPdfOutputFile);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Final PDF size: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)} MB`);
        
        fs.unlinkSync(tmpSvgInputFile);
        fs.unlinkSync(tmpPdfOutputFile);
        
        console.log(`createUnFlattenedPDFWithSVGOptimized(): done for pageId ${input.pageId}`);
        return pdfBuffer;
        
      } else {
        // SERVER PROCESSING: Upload to S3 and call optimization server
        console.log(`createUnFlattenedPDFWithSVGOptimized(): using SERVER processing`);
        
        const svgFilePath = `public/output/${input.prefix}/${slug(input.title)}-${input.pageId}.svg`;
        await S3.uploadByContent(svgContent, svgFilePath, 'image/svg+xml');
        console.log(`createUnFlattenedPDFWithSVGOptimized(): uploaded SVG to ${svgFilePath}`);

        // Build optimization input with user preferences or defaults
        const optimizationInput: InputConvertSvgToPdfOptimized = {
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
          optimizationOptions: {
            optimizeImages: true,
            jpegQuality: input.pdfOptimizationOptions?.jpegQuality ?? 85,
            maxImageResolution: input.pdfOptimizationOptions?.maxImageResolution ?? 4096,
            forcePng: input.pdfOptimizationOptions?.forcePng ?? false,
          },
        };

        // Call the optimized PDF conversion service
        const result = await GeneratorServerService.convertSvgToPdfOptimized(optimizationInput);

        console.log(`createUnFlattenedPDFWithSVGOptimized(): PDF created at ${result.pdfFilePath}`);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Original SVG: ${(result.originalSvgSize / 1024 / 1024).toFixed(2)} MB`);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Final PDF: ${(result.pdfFileSize / 1024 / 1024).toFixed(2)} MB`);
        console.log(`createUnFlattenedPDFWithSVGOptimized(): Size reduction: ${result.optimizationStats.savings}`);

        // Cleanup the intermediate SVG file
        S3.delete(svgFilePath);
        
        // Return the PDF buffer
        const pdfBuffer = await S3.getBufferFile(result.pdfFilePath) as Buffer;
        console.log(`createUnFlattenedPDFWithSVGOptimized(): done for pageId ${input.pageId}`);
        
        return pdfBuffer;
      }

    } catch (error) {
      console.error(`Error in createUnFlattenedPDFWithSVGOptimized() for pageId ${input.pageId}:`, error);
      console.log('Falling back to standard unflattened PDF...');
      
      // Fall back to standard method if optimization fails
      return this.createUnFlattenedPDFWithSVG(page, input);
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

  /**
   * Uploads a file to the 'testing' folder in the corjl-user-content bucket.
   * Intended to be used in checking the quality of intermediate files during the download process.
   * TODO clear out that directory and remove this method once testing is complete
   * @param filePath
   */
  private async uploadImageToTestingDir(imageContent: any, fileName: string, contentType: string) {
    const testingOutputDir = `testing/`;
    const filePath = testingOutputDir + fileName;

    console.log(`>>>ChromiumFileHandler: uploadImageToTestingDir(): uploading image to testing dir, fileName = ${fileName}`);
    await S3.uploadByContent(imageContent, filePath, contentType)
    .catch((error) => {
      console.error(`>>>ChromiumFileHandler: uploadImageToTestingDir(): failed to upload image, filePath = ${filePath}, error: `, error);
    });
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

