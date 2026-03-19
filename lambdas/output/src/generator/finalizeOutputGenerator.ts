
import {
  MultiplePerPage,
  OutputFormat,
  OutputProcess,
  OutputStatus,
  PrintPageInfo,
} from '@shared/API';
import { FinalizeEvent } from "@output/types";
import { FileAssembler }  from '@output/generator/fileAssembler';
import { ImageFileAssembler } from '@output/generator/imageFileAssembler';

export class FinalizeOutputGenerator {
  public static async generator(event: FinalizeEvent): Promise<{resultFilePaths: string[], printPageMap: PrintPageInfo[]}> {
    console.log('Received event: ', JSON.stringify(event));
    // Verify input event structure - check ExecutionResults, and a few other important fields 
    if (!event.ExecutionResults || !Array.isArray(event.ExecutionResults)) {
      throw new Error('Invalid input received - ExecutionResults array was not found');
    }

    if (!event.outputFormat || !event.orgId || !event.outputId) {
      throw new Error('Invalid input received - missing critical field: outputFormat, orgId, or outputId');
    }

    const executionResults = event.ExecutionResults;
    // Use the previous lambda's ExecutionResults payloads to build the printPageMap required for FileAssembler (or for the Pusher data if FileAssembler is not needed)
    const printPageMap: PrintPageInfo[] = [];
    for (let i = 0; i < executionResults.length; i++) {
      const pageData = executionResults[i];
      const pageFilePath = pageData?.pageFilePath;
      if (!pageFilePath) {
        // If this occurs, the page-output-generator-step-function lambda may not have completed successfully 
        throw new Error(`Encountered missing pageFilePath for pageId ${pageData.pageId} in the page-output-generator-step-function execution results`)
      }
  
      printPageMap.push({
        pageStatus: OutputStatus.GENERATED,
        pageId: pageData.pageId,
        resultFilePath: pageFilePath
      } as PrintPageInfo);
    } 
    console.log('Using printPageMap for output: ', printPageMap);
    event.printPageMap = printPageMap;
    let resultFilePaths: string[] = [];
    // Todo: eventually create an outputHash (or use Output.checksum) so that we can dedupe requests if someone spams the Download button
    let assembledFilePath = event.printPageMap[0].resultFilePath ?? '';
    const isPDF = event.outputFormat === OutputFormat.PDF;
    const isImageFormat = event.outputFormat === OutputFormat.PNG || event.outputFormat === OutputFormat.JPG || event.outputFormat === OutputFormat.SVG;
    const needsTiling = event.multiplePerPage != null && event.multiplePerPage !== MultiplePerPage.FALSE;
    // If a notifyEmail was included, and the outputFormat would result in a list of multiple files rather than a single file (ZIP or PDF),
    //  force FileAssembler to run so that the email download link will include the entire design, and not just a single page of it.
    if (event.notifyEmail && !isPDF) {
      console.log(`Event contained notifyEmail, and outputFormat was ${event.outputFormat}. Changing outputFormat to ZIP, and calling FileAssembler to ensure download completeness in email link.`);
      event.outputFormat = OutputFormat.ZIP;
    }

    // When tiling is active for image formats (PNG/JPG/SVG), return individual tiled page paths
    // without zipping — matching the dev branch behavior for multi-page image downloads.
    if (needsTiling && isImageFormat && event.outputFormat !== OutputFormat.ZIP) {
      const tiledPageCount = await ImageFileAssembler.detectUpstreamTiledPageCount(event);
      if (tiledPageCount && tiledPageCount < printPageMap.length) {
        const tiledPages = printPageMap.slice(0, tiledPageCount);
        printPageMap.length = 0;
        printPageMap.push(...tiledPages);
        resultFilePaths = tiledPages.map((p) => p.resultFilePath ?? '');
        console.log(`Tiling: returning ${tiledPageCount} tiled pages individually (no zip)`);
      } else {
        // No upstream tiling detected — let FileAssembler handle tiling at finalize step
        const assembled = await FileAssembler.assembleOutputFile(event);
        if (assembled) {
          assembledFilePath = assembled;
          resultFilePaths = [assembledFilePath];
          printPageMap.length = 0;
          printPageMap.push({
            pageId: 0,
            resultFilePath: assembledFilePath,
            pageStatus: OutputStatus.GENERATED,
          } as PrintPageInfo);
        } else {
          resultFilePaths = printPageMap.map((pageItem) => pageItem.resultFilePath ?? '');
        }
      }
    } else {
      // Also assemble when paper size is specified for image formats (centering may be needed even without tiling)
      const hasPaperSize = Number(event.outputWidth) > 0 && Number(event.outputHeight) > 0;
      const needsPaperSizeAssembly = isImageFormat && !needsTiling && hasPaperSize;
      const shouldAssembleFile = event.outputFormat === OutputFormat.ZIP || (isPDF && event.process !== OutputProcess.FULFILLMENT) || needsPaperSizeAssembly;
      if (shouldAssembleFile) {
        const assembled = await FileAssembler.assembleOutputFile(event);
        if (assembled) {
          assembledFilePath = assembled;
          resultFilePaths = [assembledFilePath];

          // After assembly, printPageMap must reflect the actual output.
          printPageMap.length = 0;
          printPageMap.push({
            pageId: 0,
            resultFilePath: assembledFilePath,
            pageStatus: OutputStatus.GENERATED,
          } as PrintPageInfo);
        } else {
          resultFilePaths = printPageMap.map((pageItem) => pageItem.resultFilePath ?? '');
        }
      } else {
        // Pusher needs the entire printPageMap since the files were not assembled into one
        resultFilePaths = printPageMap.map((pageItem) => pageItem.resultFilePath ?? '');
      }
    }
  
    const result = {
      resultFilePaths,
      printPageMap
    }
      
    return result;
  }
}