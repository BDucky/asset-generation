import { AssetVariation, DesignType } from "@shared/API";
import { GenerateDesignPage } from "@output/types";
import { calculateThumbnailSize } from '@shared/helpers/utility';
import DesignService from "@output/services/designService";
import {
  InputViewDesignPageChromium,
} from "@output/types";
import { ChromiumHandler } from "@output/chromium/chromiumHandler";
import { ChromiumFileHandler } from "@output/chromium/chromiumFileHandler";

export class ThumbPageOutputGenerator {
  private chromiumHandler: ChromiumHandler;
  private chromiumFileHandler: ChromiumFileHandler;

  constructor() {
    this.chromiumHandler = new ChromiumHandler();
    this.chromiumFileHandler = new ChromiumFileHandler();
  }

  public async createPageThumbnail(designPage: GenerateDesignPage) {
    const { pageSections, orgId } = designPage;
    const assets = await DesignService.getAssetsForPageSections(pageSections, orgId, AssetVariation.THUMBNAIL);
    const { pageSections: recalculatedPageSections } = DesignService.convertElementsInPayloadPageSections({
      designPage,
      assets,
      imageVariation: AssetVariation.THUMBNAIL,
    });
    designPage.pageSections = recalculatedPageSections;

    const pageWidth = Math.ceil(Number(designPage.pageWidth));
    const pageHeight = Math.ceil(Number(designPage.pageHeight));
    const { scale, widthThumb, heightThumb } = calculateThumbnailSize(pageWidth, pageHeight);
    const prefix = `org/${orgId}/thumb/${designPage.designId}/${designPage.pageId}`;
    const input: InputViewDesignPageChromium = {
      assets,
      designPage,
      prefix,
      scale,
      isPhysical: designPage.designType === DesignType.PRODUCT,
      displayItemImageInDownload: true,
      isPrintableAreaFullSize: true,
      printableAreaInfo: {
        width: pageWidth,
        height: pageHeight,
        left: 0,
        top: 0,
        angle: 0,
      },
      isGenerateThumb: true,
    };
    const viewport = { width: widthThumb, height: heightThumb, deviceScaleFactor: 1 };
    const page = await this.chromiumHandler.createPageForImageContent(input, viewport);
    const filePath = await this.chromiumFileHandler.createThumbnailImage(page, prefix);
    console.log(`Thumbnail page output generator filePath ${designPage.designId} ${designPage.pageId}: ${filePath}`);
    return filePath;
  }

  public async cleanup() {
    await this.chromiumHandler.cleanup();
  }
}
