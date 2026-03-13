
import {
  OutputStatus,
  MultiplePerPage,
  DesignType,
  AssetVariation,
  PageFormat,
} from "@shared/API";
import { GeneratePageBody } from "@output/types";
import {
  convertPixelPerInch,
  getPdfZoomValue,
} from "@shared/helpers/units";
import OutputApi from "@output/api/outputApi";
import DesignService from "@output/services/designService";
import { FileGeneratorInput, InputViewDesignPageChromium } from "@output/types";
import { ChromiumHandler } from "@output/chromium/chromiumHandler";
import { ChromiumFileHandler } from "@output/chromium/chromiumFileHandler";

export class PageOutputGenerator {
  private chromiumHandler: ChromiumHandler;

  private chromiumFileHandler: ChromiumFileHandler;

  constructor() {
    this.chromiumHandler = new ChromiumHandler();
    this.chromiumFileHandler = new ChromiumFileHandler();
  }

  // private getChunkSize(input: GeneratePageBody) {
  //   const MAX_SIZE = 3000;
  //   const { flatten } = input.OutputMeta;
  //   const isPDF = input.OutputMeta.pageFormat === PageFormat.PDF;
  //   const isSvg = input.OutputMeta.pageFormat === PageFormat.SVG;
  //   if ((isPDF && !flatten) || isSvg) {
  //     return undefined;
  //   }

  //   const pageWidth = Math.ceil(Number(input.DesignPage.pageWidth));
  //   const pageHeight = Math.ceil(Number(input.DesignPage.pageHeight));
  //   return     {
  //     width: MAX_SIZE > pageWidth ? pageWidth : (pageWidth / 2),
  //     height: MAX_SIZE > pageHeight ? pageHeight : (pageHeight / 2),
  //   };
  // }

  public async generateFileForPage(input: GeneratePageBody) {
    console.log('PageOutputGenerator.generateFileForPage() starting for outputId ', input.OutputMeta.outputId);
    const { pageSections, orgId } = input.DesignPage;
    const {
      flatten,
      pageFormat,
      outputPixelsPerUnit,
      outputUnit,
      designId,
      outputId,
      outputPixelDensityUnit,
      showBleed,
    } = input.OutputMeta;
    const prefix = `org/${orgId}/downloads/${designId}/${outputId}`;
    const pixelsPerInch = convertPixelPerInch(outputPixelsPerUnit, outputPixelDensityUnit);
    console.log(`PageOutputGenerator.generateFileForPage(): original outputPxPerUnit=${outputPixelsPerUnit} & outputUnit=${outputUnit}. Calculated pixelsPerInch:${pixelsPerInch}`);
    const pageBleed = Number(input.DesignPage.pageBleed);
    const pageWidth = Number(input.DesignPage.pageWidth);
    const pageHeight = Number(input.DesignPage.pageHeight);
    const isPDF = input.OutputMeta.pageFormat === PageFormat.PDF;

    // Make sure to always create the html file once to avoid creating it multiple times to increase file creation speed
    const assets = await DesignService.getAssetsForPageSections(pageSections, orgId, AssetVariation.ORIGINAL, input.DesignPage.editorType);
    const { pageSections: recalculatedPageSections, isChromiumExportPdf } = DesignService.convertElementsInPayloadPageSections({
      designPage: input.DesignPage,
      assets,
      imageVariation: AssetVariation.ORIGINAL,
    });
    input.DesignPage.pageSections = recalculatedPageSections;

    const elementsBySection = await DesignService.getListMasterElementsFromPageSections(input.DesignPage.pageSections, orgId);

    const displayPageBleed = await DesignService.getDefaultDisplayPageBleed(input.DesignPage, showBleed);
    console.log('getDefaultDisplayPageBleed >>> displayPageBleed', displayPageBleed);

    // From Than: Legacy designs exporting to PDF need the scale value because they use puppeteer's page.pdf() to create the output file. 2.0 designs use SVG -> PDF, so scale value is not needed.
    // The browser resolution (chromiumDefaultPPI) is used to calculate the zoom ratio of the PDF. No other output formats use this value.
    // Note that the logic below is the same as what's in the "Is Inkscape Needed" check in the generate_output state machine

    const isUnflattenedPDF = isPDF && !input.OutputMeta.flatten;
    const isSvgEditor = input.DesignPage.editorType === 'SVG';
    let scalePdf = isSvgEditor && isUnflattenedPDF ? getPdfZoomValue(pixelsPerInch) : 1;
    // const scalePdf = isSvgEditor && isUnflattenedPDF ? getPdfZoomValue(pixelsPerInch) : 1;
    console.log(`PageOutputGenerator.generateFileForPage() using output pageFormat ${pageFormat}, calculated scale value=${scalePdf}`);
    // const chunkSize = this.getChunkSize(input);
    const canUseBetaVersion = false;
    // const canUseBetaVersion = input.OutputMeta?.processorVersion === 'beta';
    if (!isSvgEditor) {
      console.log('Reduce size render to chromium with CANVAS Editor');
      scalePdf = 0.1;
    }
    const inputPage: InputViewDesignPageChromium = {
      assets,
      designPage: input.DesignPage,
      showBleed,
      showTrimMarks: false,
      scale: scalePdf,
      multiplePerPage: input.OutputMeta.multiplePerPage !== MultiplePerPage.FALSE,
      isPhysical: input.DesignPage.designType === DesignType.PRODUCT,
      displayItemImageInDownload: true,
      isPrintableAreaFullSize: true,
      prefix,
      printableAreaInfo: {
        width: pageWidth,
        height: pageHeight,
        left: 0,
        top: 0,
        angle: 0,
      },
      // chunkSize,
      canUseBetaVersion,
      displayPageBleed,
    };

    const page = await this.chromiumHandler.createPageForImageContent(inputPage);
    const showTrimMarks = isPDF ? false : (input.OutputMeta.showTrimMarks ?? false);
    console.log(`generateFileForPage(): canUseBetaVersion=${canUseBetaVersion}, showTrimMarks=${showTrimMarks}`);
    const inputFile: FileGeneratorInput = {
      pageId: input.DesignPage.pageId,
      pageWidth,
      pageHeight,
      sectionWidth: (pageWidth / (input.DesignPage.pageColumns || 1)),
      sectionHeight: (pageHeight / (input.DesignPage.pageRows || 1)),
      pageBleed,
      pixelsPerInch,
      pageFormat,
      flatten,
      scaleToFit: input.OutputMeta.scaleToFit,
      prefix,
      title: input.OutputMeta.title,
      showBleed,
      showTrimMarks,
      editorType: input.DesignPage.editorType,
      isChromiumExportPdf,
      canUseBetaVersion,
      elementsBySection,
      printInColor: input.OutputMeta.printInColor,
    }

    try {
      const resultPageFilePath = await this.chromiumFileHandler.generateFile(page, inputFile);
      console.log('PageOutputGenerator.generateFileForPage(): completed, returning resultPageFilePath: ', resultPageFilePath);
      await OutputApi.updateOutput({
        outputId: input.OutputMeta.outputId,
        pageId: input.DesignPage.pageId,
        resultFilePath: resultPageFilePath,
        pageStatus: OutputStatus.GENERATED
      });
      return resultPageFilePath;
    } catch (error) {
      console.error(`generateFileForPage(): error for pageId ${input.DesignPage.pageId}: `, error);
      throw error;
    }
  }

  public async cleanup() {
    await this.chromiumHandler.cleanup();
  }
}
