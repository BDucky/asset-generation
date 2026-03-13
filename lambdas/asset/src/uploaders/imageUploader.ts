import axios from 'axios';
import icc from 'icc';
import exifReader from 'exif-reader';
import { S3 } from "aws-sdk";
import sharp, { Metadata, Sharp, FormatEnum } from "sharp";
import { createCipheriv, randomBytes, scryptSync } from 'crypto';
import { 
  AssetSubType,
  AssetType,
  AssetVariation,
  CreateAssetInput,
  OrgType,
} from "@shared/API";
import {
  ParamsUploadAsset,
  ResultUploadAsset,
  ImageAttributes,
} from "@asset/types";
import { caculatorSizeThumb, getOrgType } from "@shared/helpers/utility";
import { fileNameFromS3Key, isGifFile } from "@shared/helpers/filename";
import { stripFirstDirectory, randomString, getNameFromFile } from "@shared/helpers/string";
import S3Service from '@shared/services/s3';
import WatermarkService from '@shared/services/assets/watermark';

interface ImageMetadata extends Metadata {
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  delay?: number[];
  frames?: number;
  format: keyof FormatEnum | undefined; // Adjusted to match the type from sharp
  size: number;
  pageHeight: number;
  thumbHeight: number;
}

export class ImageUploader {
  private static getHeightImage = (metadata: Record<string, any> = {}, isGif = false, pagesGif: number): number => {
    const { height, pageHeight } = metadata;
    if (isGif) {
      return pageHeight || (height / pagesGif);
    }
    return height;
  }

  private static async uploadThumbImage(params: ParamsUploadAsset, originalImage: Sharp, pagesGif: number): Promise<ResultUploadAsset> {
    const metadataImg = await originalImage.metadata();
    const heightCorrect = this.getHeightImage(metadataImg, params.ContentType === 'image/gif', pagesGif);
    const { widthThumb, heightThumb } = caculatorSizeThumb(metadataImg.width, heightCorrect);
    let cloneImage = originalImage.clone().resize(widthThumb, heightThumb);
    if (params.ContentType === 'image/gif') {
      cloneImage = cloneImage.webp();
    }
    const { data, info:metadata } = await cloneImage.toBuffer({resolveWithObject: true})
    const result = await S3Service.put({
      Bucket: params.Bucket,
      Body: data,
      Key: params.Key,
      ContentType: params.ContentType,
    });
    if (params.ContentType === 'image/gif') {
      Object.assign(metadata, {
        format: 'gif',
        delay: metadataImg.delay,
        frames: metadataImg.pages,
        origWidth: metadataImg.width,
        origHeight: heightCorrect,
        thumbHeight: heightThumb,
      })
    }
    return {
      result,
      metadata,
    };
  }

  private static async uploadOptimizedImage(params: ParamsUploadAsset, originalImage: Sharp): Promise<ResultUploadAsset> {
    const size = 2000;
    const sharpOptions = { fit: sharp.fit.outside,  withoutEnlargement: true};
    const cloneImage = originalImage.clone();

    const { data, info: metadata } = await cloneImage.resize(size, size, sharpOptions).toBuffer({resolveWithObject: true});

    const result = await S3Service.put({
      Bucket: params.Bucket,
      Body: data,
      Key: params.Key,
      ContentType: params.ContentType,
      CacheControl: "no-cache",
    });

    return {
      result,
      data,
      metadata,
    };
  }

  private static async uploadOptimizedImageGif(params: ParamsUploadAsset, body: Buffer): Promise<any> {
    if(params.ContentType !== 'image/gif'){
      return;
    }

    const result = await S3Service.put({
      Bucket: params.Bucket,
      Body: body,
      Key: params.Key,
      ContentType: params.ContentType,
      CacheControl: "no-cache",
    });

    return {
      result,
      data: body,
    };
  }

  private static encryptImage(dataBuffer: Buffer): Buffer {
    const secretKey = 'corjl_secret_encrypt'
    const key = scryptSync(secretKey, 'corjl', 16);
    // key = <Buffer 00 28 6a 5b 7f 5f 1b d5 0f 47 f3 41 45 0b 38 b4>
    const iv = randomBytes(12);
    // Create the cipher object using the secret key and IV
    const cipher = createCipheriv('aes-128-gcm', key, iv);

    // Encrypt the font data
    const ciphertext = Buffer.concat([iv, cipher.update(dataBuffer), cipher.final(), cipher.getAuthTag()]);

    // Return the encrypted font file, tag, and secret key
    return ciphertext;
  }

  private static async uploadEncryptedOptimizedImage(params: ParamsUploadAsset, originalImage: Sharp): Promise<ResultUploadAsset> {
    const isGif: boolean = params.ContentType === 'image/gif';
    const size = 2000;
    const sharpOptions = { fit: sharp.fit.outside,  withoutEnlargement: true};
    let cloneImage = originalImage.clone();
    if(isGif){
      cloneImage = cloneImage.png();
    }
    const { data, info:metadata } = await cloneImage.resize(size, size, sharpOptions).toBuffer({resolveWithObject: true});

    const result = await S3Service.put({
      Bucket: params.Bucket,
      Body: ImageUploader.encryptImage(data),
      Key: params.Key,
      ContentType: params.ContentType,
      CacheControl: "no-cache",
      // ACL: "public-read",
    });

    return {
      result,
      metadata,
    };
  }

  private static async uploadOriginalImage(params: ParamsUploadAsset, image: any) {
    if (params.CopySource) {
      await S3Service.copy({
        Bucket: params.Bucket,
        CopySource: params.CopySource,
        Key: params.Key,
        ContentType: params.ContentType,
        // REPLACE directive ensures ContentType is applied (otherwise S3 copies source metadata)
        // if doesn't set, S3 will copy the metadata from the source object
        // and this file will have Content-Type 'text/plain' (which can happen if the file was uploaded without proper Content-Type headers),
        MetadataDirective: 'REPLACE',
      });
    } else {
      const Body = params.ContentType === 'image/gif' ? await image.webp().toBuffer(): await image.toBuffer();
      await S3Service.put({
        Bucket: params.Bucket,
        Body: Body,
        Key: params.Key,
        ContentType: params.ContentType,
        CacheControl: "no-cache",
        // ACL: "public-read",
      });
    }
  }

  public static async checkAndFixImageMetadata(originalImage: Sharp) {
    try {
      const image = originalImage.clone();
      const metadata = await image.metadata();

      const checkAndFixPNGImage = async () => {
        if (metadata.hasAlpha || !metadata.icc) {
          return;
        }

        try {
          const iccProfile = icc.parse(metadata.icc);
          const description = (iccProfile.description ?? '').toLowerCase();
          const isHDRImage = /(hdr|gain\s*map|pq|st\s*2084)/i.test(description);

          if (isHDRImage) {
            console.log('checkAndFixPNGImage >>>', iccProfile);
            return image;
          }
        } catch (error) {
          console.error('Error parsing ICC profile:', error);
        }
      };

      const checkAndFixJPEGImage = async () => {
        if (!metadata.exif) {
          return;
        }

        const exifData = exifReader(metadata.exif);
        const orientation = exifData?.Image?.Orientation ?? 1;
        const exifWidth = exifData?.Photo?.PixelXDimension ?? metadata.width;
        const exifHeight = exifData?.Photo?.PixelYDimension ?? metadata.height;

        const shouldSwap = orientation >= 5 && orientation <= 8;
        if (!shouldSwap && exifWidth === metadata.width && exifHeight === metadata.height) {
          return;
        }

        if (shouldSwap) {
          const rotateAngle = orientation === 5 || orientation === 6 ? 90 : -90;
          image.rotate(rotateAngle);

          if (orientation === 5 || orientation === 7) {
            image.flip();
          }
        }

        const buffer = await image.toBuffer();

        console.log('checkAndFixJPEGImage >>>', exifData);
        return sharp(buffer, {
          limitInputPixels: false,
          failOn: 'none',
          failOnError: false,
        } as sharp.SharpOptions);
      };

      if (metadata.format === 'png') {
        return await checkAndFixPNGImage();
      }

      if (metadata.format === 'jpg' || metadata.format === 'jpeg') {
        return await checkAndFixJPEGImage();
      }
    } catch (error) {
      console.error('Error FixImageMetadata >>>', error);
    }
  }

  public static async processImage(
    bucket: string,
    destinationBucket: string,
    key: string,
    s3File: S3.GetObjectOutput,
  ): Promise<CreateAssetInput> {
    const isMigration: boolean = s3File.Metadata?.corjl_version === '1';
    const isGif: boolean = isGifFile(key);

    let pagesGif = 0;
    if (isGif) {
      const metadataGif = await sharp(<Buffer>s3File.Body, { limitInputPixels: false }).metadata();
      pagesGif = metadataGif.pages || 1;
    }

    const gifOptions = { animated: true, limitInputPixels: false, pages: pagesGif > 50 ? 50 : pagesGif };
    const sharpParams: Record<string, any> = isGif ? gifOptions : { limitInputPixels: false, failOn: 'none', failOnError: false };
    let originalImage = sharp(<Buffer>s3File.Body, sharpParams);
    originalImage.withMetadata();

    let origMetadata = await originalImage.metadata() as ImageMetadata | any;
    const format = origMetadata.format;

    const filename = fileNameFromS3Key(key);

    const orgId = s3File.Metadata?.org_id || '0';
    const ignoreTrim = s3File.Metadata?.is_import ?? false;
    const subType = s3File.Metadata?.asset_sub_type as AssetSubType;

    const publicPath = `public/assets/org/${orgId}/image/`;
    const restrictedPath = `restricted/assets/org/${orgId}/image/`;
    const thumbKey = publicPath.concat("thumb/", randomString(true));
    const optimizedKey = publicPath.concat("optimized/", randomString(true));
    const optimizedEncryptedKey = publicPath.concat("encrypted/", randomString(true));
    const originalToKey = restrictedPath.concat("original/", randomString(true));

    let copySource: string | undefined = `/${bucket}/${key}`;

    if (format === 'png' && !ignoreTrim) {
      try {
        if (origMetadata.hasAlpha) {
          const domainServer = `${process.env.DOMAIN_ASSET_GENERATION_SERVER}/asset-generation/corjl2`;
          const axiosUrl = `${domainServer}/api/get-trim-png`;
          const { data } = (await axios.post(
            axiosUrl,
            { bucket, key },
            { headers: { 'Content-Type': 'application/json' } }
          )) as { data: { key: string; bucket: string, metadata: Pick<sharp.OutputInfo, 'width' | 'height' | 'size'> } };

          console.log('response trimmed png API', JSON.stringify(data));

          const result = await S3Service.get(data.key, data.bucket);
          if (result) {
            originalImage = sharp(<Buffer>result.Body, sharpParams);
            copySource = undefined;
            origMetadata = await originalImage.metadata() as ImageMetadata;
            await S3Service.delete(data.key, data.bucket);
          }
        }
      } catch (error) {
        console.log(error, 'trim image error');
      }
    }

    if (copySource) {
      const imageMetadata = await this.checkAndFixImageMetadata(originalImage);

      if (imageMetadata) {
        console.log('FixImageMetadata >>> OLD METADATA:', { ...origMetadata });
        copySource = undefined;
        originalImage = imageMetadata;
        origMetadata = await imageMetadata.metadata() as ImageMetadata;
        console.log('FixImageMetadata >>> NEW METADATA:', { ...origMetadata });
      }
    }

    const uploadParams = { Bucket: destinationBucket, ContentType: `image/${format}` };

    let promises = [];
    if (isGif) {
      promises = [this.uploadOptimizedImageGif({ ...uploadParams, Key: optimizedKey }, <Buffer>s3File.Body)];
    } else {
      promises = [this.uploadOptimizedImage({ ...uploadParams, Key: optimizedKey }, originalImage)];
    }

    promises = promises.concat([
      this.uploadThumbImage({ ...uploadParams, Key: thumbKey }, originalImage, pagesGif),
      this.uploadOriginalImage({ ...uploadParams, Key: originalToKey, CopySource: copySource }, originalImage),
    ]);

    const uploadValues = await Promise.all(promises);
    const optimizedDataBuffer = uploadValues[0]?.data as Buffer;
    const optimizedImage = sharp(optimizedDataBuffer, sharpParams);

    let encryptedMetadata: ImageMetadata | undefined = undefined;
    if (getOrgType(orgId) !== 'ANONYMOUS') {
      const encryptedResult = await this.uploadEncryptedOptimizedImage({ ...uploadParams, Key: optimizedEncryptedKey }, optimizedImage);
      encryptedMetadata = encryptedResult?.metadata as ImageMetadata;
    }

    const optimizedMetadata = (uploadValues[0]?.metadata ?? origMetadata) as ImageMetadata;
    const thumbnailMetadata = uploadValues[1]?.metadata as ImageMetadata;

    const attributes: ImageAttributes = {
      format: origMetadata.format as string,
      origWidth: origMetadata.width ?? 0,
      origHeight: origMetadata.height ?? 0,
      optimizeWidth: optimizedMetadata?.width ?? 0,
      optimizeHeight: optimizedMetadata?.height ?? 0,
      thumbWidth: thumbnailMetadata?.width ?? 0,
      thumbHeight: thumbnailMetadata?.height ?? 0,
      fileSize: origMetadata.size ?? Buffer.byteLength(<Buffer>s3File.Body),
      scaleX: origMetadata.width / optimizedMetadata.width,
      scaleY: origMetadata.height / optimizedMetadata.height,
    };

    if (isMigration) {
      attributes.isMigration = true;
    }

    if (isGif && thumbnailMetadata) {
      attributes.origWidth = thumbnailMetadata.origWidth;
      attributes.origHeight = thumbnailMetadata.origHeight;
      attributes.thumbHeight = thumbnailMetadata.thumbHeight;
      attributes.optimizeHeight = thumbnailMetadata.origHeight;
    }

    let assetVariations = [];

    assetVariations = [
      {
        assetVariation: AssetVariation.ORIGINAL,
        filePath: stripFirstDirectory(originalToKey),
        fileSize: attributes.fileSize,
      },
      {
        assetVariation: AssetVariation.THUMBNAIL,
        filePath: stripFirstDirectory(thumbKey),
        fileSize: thumbnailMetadata.size
      },
      {
        assetVariation: AssetVariation.OPTIMIZED,
        filePath: stripFirstDirectory(optimizedKey),
        fileSize: optimizedMetadata.size,
      },
    ];

    if (getOrgType(orgId) !== 'ANONYMOUS' && encryptedMetadata) {
      // not create encrypted image for DEMO annonymous
      assetVariations.push({
        assetVariation: AssetVariation.ENCRYPT,
        filePath: stripFirstDirectory(optimizedEncryptedKey),
        fileSize: encryptedMetadata.size 
      });
    }

    const isUploadWatermark = !isMigration || s3File.Metadata && s3File.Metadata.watermark_type;
    if (getOrgType(orgId) === OrgType.DESIGN && isUploadWatermark) {
      // only create watermark for designer orgId
      try {
        const watermarkInput = {
          orgId,
          optimizedKey,
          origWidth: attributes.origWidth,
          origHeight: attributes.origHeight,
        };
        const assetVariationWatermark = await WatermarkService.getAssetVariationWatermark(watermarkInput);
        if (assetVariationWatermark) {
          assetVariations.push(assetVariationWatermark);
        }
      } catch (error) {
        console.log('Handler UploadWatermarkAsset >>> Error getAssetVariationWatermark:', JSON.stringify(error));
      }
    }

    const assetSubType = subType && Object.values(AssetSubType)?.includes(subType) ? subType : AssetSubType.IMAGE;

    return {
      filename,
      assetType: AssetType.GRAPHIC,
      assetSubType,
      assetVariations,
      checksum: '',
      attributes: JSON.stringify(attributes),
      name: getNameFromFile(filename),
      orgId,
    };
  }
}
