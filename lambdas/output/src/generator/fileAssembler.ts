import * as fs from 'fs';
import * as path from 'path';
import JSZip from 'jszip';
import { Output, OutputFormat, MultiplePerPage, PrintPageInfo, OutputStatus } from '@shared/API';
import { prepareWorkingDir } from '@shared/helpers/utility';
import { stripFirstDirectory, randomString, slug } from '@shared/helpers/string';
import S3 from '@shared/services/s3';
import * as gm from 'gm';
import { TRIM_MARKS_SIZE } from '@shared/helpers/units';
import { PdfFileAssembler } from '@output/generator/pdfFileAssembler';
import { ImageFileAssembler } from '@output/generator/imageFileAssembler';
import { SvgFileAssembler } from '@output/generator/svgFileAssembler';
import { getSvgDimensions } from '@output/helpers/utils-svg';

const WORKING_DIR =  '/tmp/working';

/**
 * Assembles output pages into either a PDF or ZIP archive, and returns a single output path.
 * TODO: The fact that we have a separate PdfFileAssembler class and not a ZipFileAssembler class is confusing.
 * Ideally we could set up an output Interface class, implemented by PDF and ZIP output types, where we could call output.assemble() it would handle its own special assembly steps.
 */
export class FileAssembler {

  /**
   * Combines output pages into either a PDF or a ZIP, depending on the OutputFormat specified
   * @param output the outputMeta data provided to the finalize-output lambda
   * @returns the file path of the assembled output file
   */
  public static async assembleOutputFile(output: Output): Promise<string | null> {
    console.log(`>FileAssembler.assembleOutputPages(): starting for designId ${output.designId}`);
    prepareWorkingDir(WORKING_DIR, true);

    // Use one of the resultFilePaths from printPageMap to get the dirname for use in the final path of the assembled file.
    // It shouldn't matter which printPageMap item we use for this, but some downloads will only have a single page.
    const dirName = path.dirname(`${output.printPageMap[0].resultFilePath}`);
    if (output.outputFormat === OutputFormat.PDF) {
      console.log(`>>FileAssembler.assemblePDF(): starting for designId ${output.designId}`);
      const pdfFileAssembler = new PdfFileAssembler(output);
      const pdfBytes = await pdfFileAssembler.generatePdf();
      const outputPdfPath = `public/${dirName}/${slug(output.title)}.pdf`;
      console.log(`>>FileAssembler.assemblePDF(): uploading pdfBuffer to S3 path: ${outputPdfPath}`);
      await S3.uploadByContent(pdfBytes, outputPdfPath, 'application/pdf');
      const resultFilePath = stripFirstDirectory(outputPdfPath);
      console.log(`>>FileAssembler.assemblePDF(): done for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
      return resultFilePath;
    }

    const needsTiling = output.multiplePerPage != null && output.multiplePerPage !== MultiplePerPage.FALSE;
    const pageExtension = output.printPageMap[0]?.resultFilePath?.split('.').pop()?.toLowerCase() ?? '';
    const isSvgFormat = pageExtension === 'svg';
    const isImageFormat = ['png', 'jpeg', 'jpg'].includes(pageExtension);

    if (needsTiling && isSvgFormat) {
      return await this.assembleSvgFile(output, dirName);
    }

    if (needsTiling && isImageFormat) {
      return await this.assembleImageFile(output, dirName);
    }
    if (isImageFormat || isSvgFormat) {
      const paperWidth = Number(output.outputWidth);
      const paperHeight = Number(output.outputHeight);

      if (paperWidth > 0 && paperHeight > 0) {
        const designPageOutputPaths = this.getPageFilePaths(output.printPageMap);
        const firstPageBuffer = await S3.getBufferFile(designPageOutputPaths[0]);
        let renderedWidth: number, renderedHeight: number;

        if (isSvgFormat) {
          const svgString = (firstPageBuffer as Buffer).toString('utf-8');
          const dims = getSvgDimensions(svgString);
          renderedWidth = dims.width;
          renderedHeight = dims.height;
        } else {
          const dims = await this.getImageDimensions(firstPageBuffer);
          renderedWidth = dims.width;
          renderedHeight = dims.height;
        }

        const bleedPadding = Number(output.outputPageBleed ?? 0) * 2;
        const bleedTolerance = bleedPadding + TRIM_MARKS_SIZE;
        const renderedMatchesPaper =
          Math.abs(renderedWidth - paperWidth) <= bleedTolerance &&
          Math.abs(renderedHeight - paperHeight) <= bleedTolerance;

        if (renderedMatchesPaper) {
          if (output.outputFormat === OutputFormat.ZIP) {
            return await this.assembleZipFile(output, dirName);
          }
          console.log(`>>FileAssembler: rendered (${renderedWidth}x${renderedHeight}) matches paper (${paperWidth}x${paperHeight}), skipping assembly`);
          return null;
        }
        
        // Target canvas = paper size + trim marks + bleed (matching what the renderer adds to the design)
        let targetWidth = paperWidth;
        let targetHeight = paperHeight;
        if (output.showTrimMarks) {
          targetWidth += TRIM_MARKS_SIZE;
          targetHeight += TRIM_MARKS_SIZE;
        }
        if (output.showBleed) {
          targetWidth += bleedPadding;
          targetHeight += bleedPadding;
        }
        console.log(`>>FileAssembler: design (${renderedWidth}x${renderedHeight}) differs from paper, centering on ${targetWidth}x${targetHeight}`);
        if (isImageFormat) {
          return await this.assembleScaledImageZip(output, dirName, targetWidth, targetHeight);
        } else {
          return await this.assembleScaledSvgZip(output, dirName, targetWidth, targetHeight);
        }
      }
    }

    return await this.assembleZipFile(output, dirName);
  }

  /**
   * Creates a ZIP file and adds each output page to it
   * @param output - the outputMeta data provided to the finalize-output lambda
   * @param dirName - name of the directory where the final ZIP should be placed
   * @returns the file path of the final ZIP
   */
  private static async assembleZipFile(output: Output, dirName: string): Promise<string> {
    console.log(`>>FileAssembler.assembleZipFile(): starting for designId ${output.designId}`);

    const designPageOutputPaths = this.getPageFilePaths(output.printPageMap);
    const outputZipPath = `public/${dirName}/${slug(output.title)}-final.zip`;
    const designName = output.title;
    
    const zip = new JSZip();
    // Add files to the ZIP in order so they will unarchive in order (note: this can depend on the user's operating system, and which tool they use to unarchive the ZIP)
    for (let index = 0; index < designPageOutputPaths.length; index++) {
        //designPageOutputPaths.map(async (pageFilePath, index) => {
        const pageFilePath = designPageOutputPaths[index];
        const fileExtension = pageFilePath.split('.').pop();
        
        // Ensure the output for the current page exists in S3
        const key = `public/${pageFilePath}`;
        const pageOutputFile = await S3.get(key);
        if (pageOutputFile.Body) {
          // Name each item in the zip file after the original design
          const indexedPageFilePath = `${designName}-${(index + 1)}.${fileExtension}`;
          // Add page file to the zip archive
          const pageBuffer = await S3.bodyToBuffer(pageOutputFile.Body);
          zip.file(indexedPageFilePath, pageBuffer);
          // Note that the files in this ZIP are not necessarily guaranteed to unarchive to the same order in which they were added. It depends on the user's OS and which unarchiving tool they use.
        } else {
          throw new Error('FileAssembler.assembleZipFile(): Failed to assemble ZIP of output: valid pageOutputFile not found in S3: ' + key);
        }
      }
    
    // Use a temp directory/filename to stream the design page outputs to the ZIP file
    const tmpFilename = randomString();
    const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
    await new Promise((resolve, reject) => {
      zip.generateNodeStream({ type: 'nodebuffer', streamFiles: true })
        .pipe(fs.createWriteStream(tmpFilePath))
        .on('finish', () => {
          resolve('done');
        })
        .on('error', (error: unknown) => {
          console.error(`FileAssembler.assembleZipFile(): Failed to create final zip archive for design ${designName}. Error: `, error);
          reject(error)
        });
    });
  
    // Upload the complete ZIP with the final filename
    await S3.uploadByFile(tmpFilePath, outputZipPath, 'application/zip')
    const resultFilePath = stripFirstDirectory(outputZipPath);
    fs.unlinkSync(tmpFilePath);

    console.log(`>>FileAssembler.assembleZipFile(): done for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
    return resultFilePath;
  }

  private static async assembleImageFile(output: Output, dirName: string): Promise<string | null> {
    console.log(`>>FileAssembler.assembleImageFile(): starting for designId ${output.designId}`);
    prepareWorkingDir(WORKING_DIR, true);

    const imageFileAssembler = new ImageFileAssembler(output);
    const { buffers, format } = await imageFileAssembler.generateImages();
    const extension = format === 'jpeg' ? 'jpeg' : 'png';
    const contentType = format === 'jpeg' ? 'image/jpeg' : 'image/png';

    if (buffers.length === 1) {
      const outputPath = `public/${dirName}/${slug(output.title)}.${extension}`;
      await S3.uploadByContent(buffers[0], outputPath, contentType);
      const resultFilePath = stripFirstDirectory(outputPath);
      console.log(`>>FileAssembler.assembleImageFile(): done (single image) for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
      return resultFilePath;
    }

    const designName = output.title;

    // When the caller explicitly requested ZIP, produce a ZIP of the tiled pages.
    if (output.outputFormat === OutputFormat.ZIP) {
      const zip = new JSZip();
      for (let i = 0; i < buffers.length; i++) {
        zip.file(`${designName}-${i + 1}.${extension}`, buffers[i]);
      }

      const tmpFilename = randomString();
      const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
      await new Promise((resolve, reject) => {
        zip.generateNodeStream({ type: 'nodebuffer', streamFiles: true })
          .pipe(fs.createWriteStream(tmpFilePath))
          .on('finish', () => resolve('done'))
          .on('error', (error: unknown) => {
            console.error(`FileAssembler.assembleImageFile(): Failed to create zip for design ${designName}. Error: `, error);
            reject(error);
          });
      });

      const outputZipPath = `public/${dirName}/${slug(designName)}-tiled.zip`;
      await S3.uploadByFile(tmpFilePath, outputZipPath, 'application/zip');
      const resultFilePath = stripFirstDirectory(outputZipPath);
      fs.unlinkSync(tmpFilePath);

      console.log(`>>FileAssembler.assembleImageFile(): done (zip of ${buffers.length} images) for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
      return resultFilePath;
    }

    // Non-ZIP: upload tiled pages individually and update printPageMap
    // so the caller returns them as individual pages (matching upstream tiling behavior).
    output.printPageMap.length = 0;
    for (let i = 0; i < buffers.length; i++) {
      const outputPath = `public/${dirName}/${slug(designName)}-${i + 1}.${extension}`;
      await S3.uploadByContent(buffers[i], outputPath, contentType);
      const resultFilePath = stripFirstDirectory(outputPath);
      output.printPageMap.push({
        pageId: i,
        resultFilePath,
        pageStatus: OutputStatus.GENERATED,
      } as PrintPageInfo);
    }
    console.log(`>>FileAssembler.assembleImageFile(): uploaded ${buffers.length} tiled images individually for designId ${output.designId}`);
    return null;
  }

  private static async assembleSvgFile(output: Output, dirName: string): Promise<string> {
    console.log(`>>FileAssembler.assembleSvgFile(): starting for designId ${output.designId}`);

    const svgFileAssembler = new SvgFileAssembler(output);
    const { buffers } = await svgFileAssembler.generateSvgs();

    if (buffers.length === 1) {
      const outputPath = `public/${dirName}/${slug(output.title)}.svg`;
      await S3.uploadByContent(buffers[0], outputPath, 'image/svg+xml');
      const resultFilePath = stripFirstDirectory(outputPath);
      console.log(`>>FileAssembler.assembleSvgFile(): done (single SVG) for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
      return resultFilePath;
    }

    const zip = new JSZip();
    const designName = output.title;
    for (let i = 0; i < buffers.length; i++) {
      zip.file(`${designName}-${i + 1}.svg`, buffers[i]);
    }

    const tmpFilename = randomString();
    const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
    await new Promise((resolve, reject) => {
      zip.generateNodeStream({ type: 'nodebuffer', streamFiles: true })
        .pipe(fs.createWriteStream(tmpFilePath))
        .on('finish', () => resolve('done'))
        .on('error', (error: unknown) => {
          console.error(`FileAssembler.assembleSvgFile(): Failed to create zip for design ${designName}. Error: `, error);
          reject(error);
        });
    });

    const outputZipPath = `public/${dirName}/${slug(designName)}-tiled.zip`;
    await S3.uploadByFile(tmpFilePath, outputZipPath, 'application/zip');
    const resultFilePath = stripFirstDirectory(outputZipPath);
    fs.unlinkSync(tmpFilePath);

    console.log(`>>FileAssembler.assembleSvgFile(): done (zip of ${buffers.length} SVGs) for designId ${output.designId}, resultFilePath = ${resultFilePath}`);
    return resultFilePath;
  }

  private static async getImageDimensions(buffer: Buffer): Promise<{ width: number; height: number }> {
    const imageMagick = gm.subClass({ imageMagick: true });
    return new Promise((resolve, reject) => {
      imageMagick(buffer).size((err, size) => {
        if (err) reject(new Error(`Failed to get image dimensions: ${err.message}`));
        else resolve({ width: size.width, height: size.height });
      });
    });
  }

  /**
   * Places the design image centered on a white canvas of the target (paper) size,
   * without stretching or scaling the design.
   */
  private static async placeImageOnPaperSize(buffer: Buffer, paperWidth: number, paperHeight: number): Promise<Buffer> {
    const imageMagick = gm.subClass({ imageMagick: true });
    return new Promise((resolve, reject) => {
      imageMagick(buffer)
        .background('#FFFFFF')
        .gravity('Center')
        .extent(paperWidth, paperHeight)
        .toBuffer((err, resultBuffer) => {
          if (err) reject(new Error(`Failed to place image on paper: ${err.message}`));
          else resolve(resultBuffer);
        });
    });
  }

  private static async assembleScaledImageZip(output: Output, dirName: string, paperWidth: number, paperHeight: number): Promise<string> {
    console.log(`>>FileAssembler.assembleScaledImageZip(): scaling to ${paperWidth}x${paperHeight} for designId ${output.designId}`);

    const designPageOutputPaths = this.getPageFilePaths(output.printPageMap);
    const pageExtension = designPageOutputPaths[0]?.split('.').pop()?.toLowerCase() ?? 'png';
    const extension = pageExtension === 'jpeg' ? 'jpeg' : 'png';
    const contentType = pageExtension === 'jpeg' ? 'image/jpeg' : 'image/png';
    const targetWidth = Math.round(paperWidth);
    const targetHeight = Math.round(paperHeight);

    const scaledBuffers: Buffer[] = [];
    for (const pagePath of designPageOutputPaths) {
      const pageBuffer = await S3.getBufferFile(pagePath);
      const scaled = await this.placeImageOnPaperSize(pageBuffer, targetWidth, targetHeight);
      scaledBuffers.push(scaled);
    }

    if (scaledBuffers.length === 1) {
      const outputPath = `public/${dirName}/${slug(output.title)}.${extension}`;
      await S3.uploadByContent(scaledBuffers[0], outputPath, contentType);
      const resultFilePath = stripFirstDirectory(outputPath);
      console.log(`>>FileAssembler.assembleScaledImageZip(): done (single image) for designId ${output.designId}`);
      return resultFilePath;
    }

    const zip = new JSZip();
    const designName = output.title;
    for (let i = 0; i < scaledBuffers.length; i++) {
      zip.file(`${designName}-${i + 1}.${extension}`, scaledBuffers[i]);
    }

    const tmpFilename = randomString();
    const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
    await new Promise((resolve, reject) => {
      zip.generateNodeStream({ type: 'nodebuffer', streamFiles: true })
        .pipe(fs.createWriteStream(tmpFilePath))
        .on('finish', () => resolve('done'))
        .on('error', (error: unknown) => {
          console.error(`FileAssembler.assembleScaledImageZip(): Failed to create zip. Error: `, error);
          reject(error);
        });
    });

    const outputZipPath = `public/${dirName}/${slug(designName)}-final.zip`;
    await S3.uploadByFile(tmpFilePath, outputZipPath, 'application/zip');
    const resultFilePath = stripFirstDirectory(outputZipPath);
    fs.unlinkSync(tmpFilePath);

    console.log(`>>FileAssembler.assembleScaledImageZip(): done (zip of ${scaledBuffers.length} images) for designId ${output.designId}`);
    return resultFilePath;
  }

  private static async assembleScaledSvgZip(output: Output, dirName: string, paperWidth: number, paperHeight: number): Promise<string> {
    console.log(`>>FileAssembler.assembleScaledSvgZip(): scaling to ${paperWidth}x${paperHeight} for designId ${output.designId}`);

    const designPageOutputPaths = this.getPageFilePaths(output.printPageMap);
    const targetWidth = Math.round(paperWidth);
    const targetHeight = Math.round(paperHeight);

    const scaledBuffers: Buffer[] = [];
    for (const pagePath of designPageOutputPaths) {
      const pageBuffer = await S3.getBufferFile(pagePath);
      const svgString = (pageBuffer as Buffer).toString('utf-8');
      const scaledSvg = this.placeSvgOnPaperSize(svgString, targetWidth, targetHeight);
      scaledBuffers.push(Buffer.from(scaledSvg, 'utf-8'));
    }

    if (scaledBuffers.length === 1) {
      const outputPath = `public/${dirName}/${slug(output.title)}.svg`;
      await S3.uploadByContent(scaledBuffers[0], outputPath, 'image/svg+xml');
      const resultFilePath = stripFirstDirectory(outputPath);
      console.log(`>>FileAssembler.assembleScaledSvgZip(): done (single SVG) for designId ${output.designId}`);
      return resultFilePath;
    }

    const zip = new JSZip();
    const designName = output.title;
    for (let i = 0; i < scaledBuffers.length; i++) {
      zip.file(`${designName}-${i + 1}.svg`, scaledBuffers[i]);
    }

    const tmpFilename = randomString();
    const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
    await new Promise((resolve, reject) => {
      zip.generateNodeStream({ type: 'nodebuffer', streamFiles: true })
        .pipe(fs.createWriteStream(tmpFilePath))
        .on('finish', () => resolve('done'))
        .on('error', (error: unknown) => {
          console.error(`FileAssembler.assembleScaledSvgZip(): Failed to create zip. Error: `, error);
          reject(error);
        });
    });

    const outputZipPath = `public/${dirName}/${slug(designName)}-final.zip`;
    await S3.uploadByFile(tmpFilePath, outputZipPath, 'application/zip');
    const resultFilePath = stripFirstDirectory(outputZipPath);
    fs.unlinkSync(tmpFilePath);

    console.log(`>>FileAssembler.assembleScaledSvgZip(): done (zip of ${scaledBuffers.length} SVGs) for designId ${output.designId}`);
    return resultFilePath;
  }

  /**
   * Places the original SVG design centered on a larger paper-sized SVG canvas,
   * without stretching or scaling the design content.
   */
  private static placeSvgOnPaperSize(svgString: string, targetWidth: number, targetHeight: number): string {
    const dims = getSvgDimensions(svgString);
    const designWidth = dims.width;
    const designHeight = dims.height;

    // Calculate offset to center the design on the paper
    const offsetX = (targetWidth - designWidth) / 2;
    const offsetY = (targetHeight - designHeight) / 2;

    // Wrap the original SVG inside a new SVG at the paper size, positioned at center
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}">
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <g transform="translate(${offsetX}, ${offsetY})">
    ${svgString}
  </g>
</svg>`;
  }

  /**
  * @param printPageMap list of PrintPageInfo objects
  * @returns an array of strings containing the resultFilePath from each PrintPageInfo
  */
  private static getPageFilePaths(printPageMap: PrintPageInfo[]): string[] {
    const files: string[] = printPageMap.map((pageInfoItem: PrintPageInfo) => pageInfoItem.resultFilePath ?? '');
    return files;
  }

}
