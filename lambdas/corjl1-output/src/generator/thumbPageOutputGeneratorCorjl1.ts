import { GenerateThumbDesignPageInput } from '@corjl1-output/types';
import { ChromiumHandlerCorjl1 } from '@corjl1-output/chromium/chromiumHandlerCorjl1';
import { ChromiumCorjl1FileHandler } from '@corjl1-output/chromium/chromiumFileHandlerCorjl1';

export class ThumbPageOutputGeneratorCorjl1 {
  private chromiumHandlerCorjl1: ChromiumHandlerCorjl1;
  private chromiumCorjl1FileHandler: ChromiumCorjl1FileHandler;

  constructor() {
    this.chromiumHandlerCorjl1 = new ChromiumHandlerCorjl1();
    this.chromiumCorjl1FileHandler = new ChromiumCorjl1FileHandler();
  }

  public async createCorjl1DesignPageThumbnail(input: GenerateThumbDesignPageInput) {
    const viewport = { width: input.widthThumb, height: input.heightThumb, deviceScaleFactor: 1 };
    const page = await this.chromiumHandlerCorjl1.createPageThumbForImageContent(input, viewport);
    const designId = input.corjl2DesignId ?? input.corjl1DesignId;
    const prefix = `org/${input.corjl2OrgId}/thumb/${designId}/${input.pageId}`;
    const filePath = await this.chromiumCorjl1FileHandler.createThumbnailImage(page, prefix);
    console.log(`ThumbPageOutputGeneratorCorjl1 filePath ${input.corjl1DesignId} ${input.pageId}: ${filePath}`);
    return filePath;
  }

  public async cleanup() {
    await this.chromiumHandlerCorjl1.cleanup();
  }
}
