import Mime from "mime-types";
import { CreateAssetInput } from "@shared/API";
import { SvgProcess } from "@shape/uploaders/svgProcess";

export default class SvgUploader {
  private s3File: any;
  private srcKey: string;
  private srcBucket: string;

  constructor(
    s3File: any,
    srcKey: string,
    srcBucket: string,
  ) {
    this.s3File = s3File;
    this.srcKey = srcKey;
    this.srcBucket = srcBucket;
  }

  public async processUpload() {
    console.log("...processUpload");
    const mimeType = Mime.lookup(this.srcKey);
    if (!mimeType) {
      throw new Error("FileType not found.");
    }

    const destinationBucket = process.env.S3_USER_CONTENT_BUCKET;
    if (typeof destinationBucket !== 'string') {
      throw new Error('Bucket destination not provided')
    }
    let status: number | undefined;
    let processedAsset: CreateAssetInput | undefined;
    switch (mimeType) {
      case "application/xml":
      case "image/svg+xml": {
        console.log("SVG file uploaded");
        const result = await SvgProcess.processSvg(destinationBucket, this.srcKey, this.s3File, this.srcBucket);
        status = result.status;
        processedAsset = result.processedAsset;
        break;
      }
      default:
        console.error("Unhandled file mime type: ", JSON.stringify(this.s3File));
    }

    return {
      status,
      processedAsset,
    };
  }
}
