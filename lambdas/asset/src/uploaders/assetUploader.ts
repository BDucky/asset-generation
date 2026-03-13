import Mime from "mime-types";
import sharp from 'sharp';
import { CreateAssetInput } from "@shared/API";
import { MetaDataUploadAsset } from "@shared/types";
import { ImageUploader } from "@asset/uploaders/imageUploader";
import { getInputForSharp } from "@asset/helpers/sharpInput";
import S3Service from "@shared/services/s3";

export default class UploadAssetHandler {
  private s3File: any;
  private srcKey: string;
  private srcBucket: string;

  constructor(
    s3File: any,
    srcBucket: string,
    srcKey: string,
  ) {
    this.s3File = s3File;
    this.srcBucket = srcBucket;
    this.srcKey = srcKey;
  }

  private async convertWebpToJpeg() {
    const isMigration: boolean = (this.s3File.Metadata as MetaDataUploadAsset).corjl_version === '1';
    if (!isMigration) {
      return;
    }

    try {
      const convertedFile = await sharp(getInputForSharp(this.s3File.Body) as string | Buffer)
        .toFormat('jpeg')
        .jpeg()
        .toBuffer();
      let fileKey = this.srcKey.replace(/\.(?:webp)$/i, '.jpeg');
      if (!fileKey.toLowerCase().endsWith('.jpeg')) {
        fileKey = fileKey + '.jpeg';
      }
      await S3Service.put({
        Bucket: this.srcBucket,
        Body: convertedFile,
        Key: fileKey,
        ContentType: 'image/jpeg',
        CacheControl: 'no-cache',
        Metadata: {
          ...this.s3File.Metadata,
        },
      });
    } catch (error) {
      throw new Error(`Error converting webp file:: ${JSON.stringify(error)}`);
    }
  }

  public async processUpload(checksum: string, s3eTag: string) {
    console.log("...processUpload");
    const mimeType = Mime.lookup(this.srcKey);
    if (!mimeType) {
      throw new Error("FileType not found.");
    }
    const destinationBucket = process.env.S3_USER_CONTENT_BUCKET;
    if (typeof destinationBucket !== 'string') {
      throw new Error('Bucket destination not provided')
    }
    let noAssetUpload = false;
    let processedAsset: CreateAssetInput | null = null;

    switch (mimeType) {
      case "image/gif":
      case "image/png":
      case "image/jpg":
      case "image/jpeg": {
        console.log("Image file uploaded");
        processedAsset = await ImageUploader.processImage(this.srcBucket, destinationBucket, this.srcKey, this.s3File);
        break;
      }
      case "image/heic":
      case "image/heif": {
        // Convert to Image then send to ImageUploader...
        let convertedFile;
        noAssetUpload = true;
        console.log("Converting heic into jpeg");
        try {
          if (this.s3File.Body === undefined) {
            throw new Error("The 'body' parameter is undefined.");
          }
          convertedFile = await sharp(getInputForSharp(this.s3File.Body) as string | Buffer, { failOnError: false }).toFormat("jpeg").jpeg().toBuffer();
          let fileKey = this.srcKey.replace(/\.(?:heic|heif)$/i, ".jpeg");
          if (!fileKey.toLowerCase().endsWith('.jpeg')) {
            fileKey = fileKey + '.jpeg';
          }

          await S3Service.put({
            Bucket: this.srcBucket,
            Body: convertedFile,
            Key: fileKey,
            ContentType: "image/jpeg",
            CacheControl: "no-cache",
            Metadata: {
              ...this.s3File.Metadata,
              original_file: JSON.stringify({ checksum, mimeType, key: this.srcKey, eTag: s3eTag }),
            },
          });
        } catch (error) {
          console.error("Error converting heic file: ", error);
        }
        break;
      }
      case 'image/webp':
        noAssetUpload = true;
        await this.convertWebpToJpeg();
        break;
      default:
        console.error("Unhandled file mime type: ", JSON.stringify(this.s3File));
    }

    return {
      noAssetUpload,
      processedAsset,
    };
  }
}
