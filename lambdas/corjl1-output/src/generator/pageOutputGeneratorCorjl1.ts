import { Page } from 'puppeteer-core';
import { GeneratePageBody, FileGeneratorInput } from '@corjl1-output/types';
import { ChromiumHandlerCorjl1, ChromiumCorjl1FileHandler } from '@corjl1-output/chromium';
import { getOutputPathGenerator, getInputPathGenerator, getDataByTitle } from '@corjl1-output/helpers/filename';
import { stripFirstDirectory } from '@shared/helpers/string';
import S3Service from '@shared/services/s3';

export class PageOutputGeneratorCorjl1 {
  private chromiumHandlerCorjl1: ChromiumHandlerCorjl1;
  private chromiumCorjl1FileHandler: ChromiumCorjl1FileHandler;

  constructor() {
    this.chromiumHandlerCorjl1 = new ChromiumHandlerCorjl1();
    this.chromiumCorjl1FileHandler = new ChromiumCorjl1FileHandler();
  }

  public async generateFileForPage(pageBody: GeneratePageBody): Promise<string> {
    console.log(`PageOutputGenerator >>> generateFileForPage(): START: for Page ${pageBody.CurrentPage.pageId}`);
    try {
      const { OutputMeta: outputMeta, CurrentPage: currentPage } = pageBody;
      const { designId, pageFormat } = outputMeta;
      const { pageId } = currentPage;
      const { keyCache, designName } = getDataByTitle(outputMeta.title);
      const pathGeneratorInput = {
        pageFormat,
        designId,
        keyCache,
        designName,
      };

      const outputPathGenerator = getOutputPathGenerator({ ...pathGeneratorInput, pageId });
      const isOutputPathGeneratorExists = await S3Service.exists(outputPathGenerator);
      if (isOutputPathGeneratorExists) {
        console.log(`PageOutputGenerator >>> generateFileForPage() END: EXISTS File = ${outputPathGenerator}`);
        return stripFirstDirectory(outputPathGenerator);
      }

      const inputPathHTMLAllPage = getInputPathGenerator({ ...pathGeneratorInput });
      const isFileHtmlExists = await S3Service.exists(inputPathHTMLAllPage);
      if (!isFileHtmlExists) {
        throw new Error('Html file does not exist.');
      }

      const page: Page = await this.chromiumHandlerCorjl1.createPageForImageContent({
        pageId,
        designId,
        keyCache,
        filePath: inputPathHTMLAllPage,
        printPageMap: outputMeta.printPageMap,
      });

      const generatorInput: FileGeneratorInput = {
        pageId,
        designId,
        designName,
        keyCache,
        pageFormat,
        pageWidth: Number(outputMeta.outputWidth),
        pageHeight: Number(outputMeta.outputHeight),
        pixelsPerInch: outputMeta.outputPixelsPerUnit ?? 300,
        flatten: outputMeta.flatten,
        scaleToFit: outputMeta.scaleToFit,
      };
      const outputFilePath: string = await this.chromiumCorjl1FileHandler.generateFile(page, generatorInput);
      console.log(`PageOutputGenerator >>> generateFileForPage() END: File = ${outputFilePath}`);

      await page.close();
      return outputFilePath;
    } catch (error: any) {
      const errorMessage = error.message ?? JSON.stringify(error);
      console.log(`PageOutputGenerator >>> generateFileForPage() ERROR: ${errorMessage}`);
      throw new Error(errorMessage);
    }
  }

  public async cleanup() {
    await this.chromiumHandlerCorjl1.cleanup();
  }
}
