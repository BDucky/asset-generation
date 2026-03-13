import * as fs from 'fs';
import JSZip from 'jszip';
import { OutputFormat } from '@shared/API';
import { FileAssemblerInput } from '@corjl1-output/types';
import { getdOutputPathFinalize, getInputPathGenerator } from '@corjl1-output/helpers/filename';
import { prepareWorkingDir, getContentTypeFile } from '@shared/helpers/utility';
import { randomString, slug } from '@shared/helpers/string';
import { PdfFileAssemblerCorjl1 } from '@corjl1-output/generator/pdfFileAssemblerCorjl1';
import S3Service from '@shared/services/s3';

const WORKING_DIR = '/tmp/working';

/**
 * Assembles output pages into a PDF, ZIP, or list of individual files and returns their respective output paths.
 * TODO: see if we can use a single FileAssembler class for this entire repo rather than 1 for each lambda group
 */
export class FileAssemblerCorjl1 {
  public static async assembleOutputFile(output: FileAssemblerInput): Promise<string[]> {
    prepareWorkingDir(WORKING_DIR, true);
    try {
      console.log(`FileAssembler >>> assembleOutputFile() START: OutputFormat = ${output.outputFormat}`);
      let outputPaths: string[] = await this.checkOutputFileExists(output);
      if (outputPaths.length > 0) {
        console.log(`FileAssembler >>> assembleOutputFile() END: EXISTS FILES = ${JSON.stringify(outputPaths)}`);
        return outputPaths;
      }

      switch (output.outputFormat) {
        case OutputFormat.ZIP:
          outputPaths = await this.assembleZipFile(output);
          break;
        case OutputFormat.PDF:
          outputPaths = await this.assemblePDF(output);
          break;
        default:
          outputPaths = await this.assembleMultipleFile(output);
          break;
      }
      // await this.deleteS3DataWhenProcessed(output);
      console.log(`FileAssembler >>> assembleOutputFile() END: FILES = ${JSON.stringify(outputPaths)}`);
      return outputPaths;
    } catch (error: any) {
      console.log(`FileAssembler >>> assembleOutputFile() Error: ${JSON.stringify(error)}`);
      throw new Error(error);
    }
  }

  private static async checkOutputFileExists(output: FileAssemblerInput): Promise<string[]> {
    try {
      console.log(`FileAssembler >>> checkOutputFileExists() START: OutputFormat = ${output.outputFormat}`);
      const { outputFormat, executionResults } = output;
      const outputPaths = [];
      if (executionResults.length === 1 || outputFormat === OutputFormat.ZIP || outputFormat === OutputFormat.PDF) {
        outputPaths.push(getdOutputPathFinalize({ ...output }));
      } else {
        for (let pageId = 1; pageId <= executionResults.length; pageId++) {
          outputPaths.push(getdOutputPathFinalize({ ...output, pageId }));
        }
      }

      const promises = [];
      for (const outputPath of outputPaths) {
        promises.push(S3Service.exists(outputPath));
      }
      const isOutputExists = (await Promise.all(promises)).every((bol) => bol);
      const outputPathExists = isOutputExists ? outputPaths : [];
      console.log(`FileAssembler >>> checkOutputFileExists() END: isExists = ${isOutputExists}`);
      return outputPathExists;
    } catch (error) {
      console.log(`FileAssembler >>> checkOutputFileExists() ERROR: ${JSON.stringify(error)}`);
      return [];
    }
  }

  private static async assembleZipFile(output: FileAssemblerInput): Promise<string[]> {
    console.log(`FileAssembler >>> assembleZipFile() START: OutputFormat = ${output.outputFormat}`);
    const bufferFiles: Buffer[] = await this.getBufferFiles(output);

    const zip = new JSZip();
    await Promise.all(
      bufferFiles.map(async (bufferFile, index) => {
        const outputExtension = output.pageFormat.toLowerCase();
        const filePath = `${slug(output.designName)}_${index + 1}.${outputExtension}`;
        zip.file(filePath, <Buffer>bufferFile);
      })
    );

    const tmpFilename = randomString();
    const tmpFilePath = WORKING_DIR + '/' + tmpFilename + '.zip';
    await new Promise((resolve, reject) => {
      zip
        .generateNodeStream({ type: 'nodebuffer', streamFiles: true })
        .pipe(fs.createWriteStream(tmpFilePath))
        .on('finish', () => {
          resolve('done');
        })
        .on('error', (error: unknown) => {
          reject(error);
        });
    });

    const zipBuffer: Buffer = await new Promise((resolve, reject) => {
      fs.readFile(tmpFilePath, (err, data) => {
        if (err) return reject(err);
        resolve(data);
      });
    });

    const resultFilePaths = await this.uploadFileToS3([zipBuffer], output);
    fs.unlinkSync(tmpFilePath);
    console.log(`FileAssembler >>> assembleZipFile() END: FilePaths = ${JSON.stringify(resultFilePaths)}`);
    return resultFilePaths;
  }

  private static async assemblePDF(output: FileAssemblerInput): Promise<string[]> {
    console.log(`FileAssembler >>> assemblePDF() START: OutputFormat = ${output.outputFormat}`);
    const bufferFiles: Buffer[] = await this.getBufferFiles(output);
    let pdfBuffer = bufferFiles[0];
    if (bufferFiles.length > 1) {
      pdfBuffer = await PdfFileAssemblerCorjl1.generatePdf(output, bufferFiles);
    }
    const resultFilePaths = await this.uploadFileToS3([pdfBuffer], output);
    console.log(`FileAssembler >>> assemblePDF() END: FilePaths = ${JSON.stringify(resultFilePaths)}`);
    return resultFilePaths;
  }

  private static async assembleMultipleFile(output: FileAssemblerInput): Promise<string[]> {
    console.log(`FileAssembler >>> assembleMultipleFile() START: OutputFormat = ${output.outputFormat}`);
    const bufferFiles: Buffer[] = await this.getBufferFiles(output);
    const resultFilePaths = await this.uploadFileToS3(bufferFiles, output);
    console.log(`FileAssembler >>> assembleMultipleFile() END: FilePaths = ${JSON.stringify(resultFilePaths)}`);
    return resultFilePaths;
  }

  private static async getBufferFiles(output: FileAssemblerInput): Promise<Buffer[]> {
    try {
      const filePaths: string[] = output.executionResults.map((page) => page.pageFilePath);
      const bufferFiles: Buffer[] = await S3Service.getBufferFiles(filePaths);
      return bufferFiles;
    } catch (error) {
      throw new Error(`Error getBufferFiles(): ${JSON.stringify(error)}`);
    }
  }

  private static async uploadFileToS3(bufferFiles: Buffer[], output: FileAssemblerInput) {
    console.log(`FileAssembler >>> uploadFileToS3() START: OutputFormat = ${output.outputFormat}`);
    const outputPaths = [];
    const promises = [];
    for (const [index, bufferFile] of bufferFiles.entries()) {
      let outputPath = getdOutputPathFinalize({ ...output });
      if (bufferFiles.length > 1) {
        outputPath = getdOutputPathFinalize({ ...output, pageId: index + 1 });
      }
      promises.push(S3Service.uploadByContent(bufferFile, outputPath, getContentTypeFile(output.outputFormat)));
      outputPaths.push(outputPath);
    }

    await Promise.all(promises);
    console.log(`FileAssembler >>> uploadFileToS3() END: OutputPaths = ${JSON.stringify(outputPaths)}`);
    return outputPaths;
  }

  private static async deleteS3DataWhenProcessed(output: FileAssemblerInput) {
    console.log(`FileAssembler >>> deleteS3DataWhenProcessed() START: OutputFormat = ${output.outputFormat}`);
    const promises = [];
    for (const page of output.executionResults) {
      promises.push(S3Service.delete(`public/${page.pageFilePath}`));
    }
    promises.push(S3Service.delete(getInputPathGenerator({ ...output })));
    const result = await Promise.all(promises);
    console.log(`FileAssembler >>> deleteS3DataWhenProcessed() END: ${JSON.stringify(result)}`);
    return result;
  }
}
