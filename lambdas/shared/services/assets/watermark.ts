import fetch from 'node-fetch';
import sharp, { Sharp } from 'sharp';
import { S3 } from 'aws-sdk';
import { ParamsUploadAsset, WatermarkConfig } from '@asset/types';
import { SettingEntityType, SettingCategory, AssetVariation } from '@shared/API';
import { getPublicKey } from '@shared/helpers/filename';
import { replaceNthRegex, getBytesSizeOfBuffer, getBytesSizeOfString, randomString } from '@shared/helpers/string';
import { getWidthHeightSvgContent, getViewBoxSvg } from '@shared/helpers/svg';
import S3Service from '@shared/services/s3';
import SettingApi from '@shared/api/settingApi';

type WatermarkInput = {
  orgId: string,
  optimizedKey: string,
};

type AssetWatermarkInput = WatermarkInput & {
  origWidth: number,
  origHeight: number,
};

type SvgWatermarkInput = WatermarkInput;

export default class WatermarkService {
  private static OPTIMIZED_SIZE = 2000;

  /**
   * @deprecated Svg migrate now create new watermark, not using png watermark from 1.0
   */
  public static async getSvgMigrationWatermark(params: ParamsUploadAsset, watermarkUrl: string | undefined) {
    console.log('getSvgMigrationWatermark', JSON.stringify({ params, watermarkUrl }));
    try {
      if (!watermarkUrl) {
        return;
      }
      const data = await fetch(watermarkUrl);
      const contentLength = data.headers.get('content-length');
      const result = await S3Service.put({
        Bucket: params.Bucket,
        Body: data.body as S3.Body,
        Key: params.Key,
        ContentType: 'image/jpeg',
        ContentLength: Number(contentLength),
        CacheControl: 'no-cache',
      });
      console.log('watermark migrate put', result);
      return {
        fileSize: Number(contentLength),
      };
    } catch (error) {
      console.error('getSvgMigrationWatermark error', error);
    }
  }

  public static async getSvg2PngWatermark(params: ParamsUploadAsset, originalImage: Sharp, config: WatermarkConfig) {
    try {
      console.log('getSvg2PngWatermark', JSON.stringify({ params, config }));
      if (config?.watermarkType === 'IMAGE') {
        let imageComposite: sharp.Sharp;
        let metadataImage: any;
        let resizeOverlay: sharp.Sharp;
        let metadataOverlay: any;
        const watermarkBuffer: Buffer = await this.getImageWatermarkBuffer(config.orgId);

        const { width: originalWidth = 1, height: originalHeight = 1 } = await originalImage.metadata();
        const resizeOriginalToOptimized: boolean = originalWidth > this.OPTIMIZED_SIZE || originalHeight > this.OPTIMIZED_SIZE;
        console.log('resizeOriginalToOptimized', resizeOriginalToOptimized);
        if (resizeOriginalToOptimized) {
          imageComposite = originalImage.clone().resize(this.OPTIMIZED_SIZE, this.OPTIMIZED_SIZE, {
            fit: sharp.fit.outside,
            withoutEnlargement: true,
          });

          const originalOverlay = sharp(watermarkBuffer);
          const { width: overlayWidth = 1, height: overlayHeight = 1 } = await originalOverlay.metadata();

          const ratio = Math.min(originalWidth, originalHeight) / this.OPTIMIZED_SIZE;
          const resizeWidthWatermark = Math.floor(overlayWidth / ratio);
          const resizeHeightWatermark = Math.floor(overlayHeight / ratio);

          console.log('resize watermark', JSON.stringify({ overlayWidth, overlayHeight, resizeWidthWatermark, resizeHeightWatermark }));

          resizeOverlay = sharp(watermarkBuffer)
            .clone()
            .resize(resizeWidthWatermark, resizeHeightWatermark, {
              fit: sharp.fit.outside,
              withoutEnlargement: true,
            });

          metadataImage = await sharp(await imageComposite.toBuffer()).metadata();
          metadataOverlay = await sharp(await resizeOverlay.toBuffer()).metadata();
        } else {
          imageComposite = originalImage.clone();
          resizeOverlay = sharp(watermarkBuffer);

          metadataImage = await originalImage.metadata();
          metadataOverlay = await resizeOverlay.metadata();
        }

        const resizeWatermarkIfNeeded = async () => {
          const sizeLimit = {
            width: 160,
            height: 160,
          };
          const { width: widthWatermark = 1, height: heightWatermark = 1 } = metadataOverlay;
          const { width: widthImage = 1, height: heightImage = 1 } = metadataImage;
          console.log('watermark size', JSON.stringify({ widthWatermark, heightWatermark, widthImage, heightImage }));

          if (widthWatermark < sizeLimit.width || heightWatermark < sizeLimit.height) {
            return resizeOverlay.resize(sizeLimit.width, sizeLimit.height).toBuffer();
          }
          const isWatermarkSmaller = widthImage >= widthWatermark && heightImage >= heightWatermark;
          console.log('isWatermarkSmaller', isWatermarkSmaller);
          if (!isWatermarkSmaller) {
            return resizeOverlay
              .extract({
                width: Math.min(widthImage, widthWatermark),
                height: Math.min(heightImage, heightWatermark),
                left: 0,
                top: 0,
              })
              .toBuffer();
          }
          if (resizeOriginalToOptimized) {
            return resizeOverlay.toBuffer();
          }
          return watermarkBuffer;
        };

        const watermarkInput = await resizeWatermarkIfNeeded();
        const bodyWatermark = imageComposite.composite([{ input: watermarkInput as Buffer, gravity: 'northwest', tile: true }])
        bodyWatermark.png({ quality: 100 });
        const bodyWatermarkBuffer = await bodyWatermark.toBuffer();

        await S3Service.put({
          Bucket: params.Bucket,
          Body: bodyWatermarkBuffer,
          Key: params.Key,
          ContentType: params.ContentType,
          CacheControl: 'no-cache',
          // ACL: "public-read",
        });
        return {
          fileSize: getBytesSizeOfBuffer(bodyWatermarkBuffer),
        };
      }
    } catch (error) {
      console.log('error', error);
    }
  }

  private static async getSvgVariationWatermark(watermarkInput: SvgWatermarkInput, watermarkBuffer: Buffer, svgOptimizedS3: AWS.S3.GetObjectOutput) {
    console.log('getSvgVariationWatermark', JSON.stringify(watermarkInput));
    try {
      const contentType = svgOptimizedS3.ContentType;
      const svgContent = svgOptimizedS3.Body?.toString('utf-8');
      if (!svgContent) {
        return;
      }
      const watermarkBase64: string = watermarkBuffer?.toString('base64');
      const { widthViewBox = 1, heightViewBox = 1 } = getViewBoxSvg(svgContent);
      const { width, height, widthUnit, heightUnit } = getWidthHeightSvgContent(svgContent);

      const getSvgDimsWithPercentUnit = () => {
        if (width && height) {
          const isPercentUnit: boolean = widthUnit === '%' && heightUnit === '%';
          if (isPercentUnit && width === 100 && height === 100) {
            return {
              width: widthViewBox,
              height: heightViewBox,
            };
          }
          return {
            width,
            height,
          };
        }
        return {
          width: widthViewBox,
          height: heightViewBox,
        };
      };

      const getPatternWatermark = async (): Promise<{
        widthPattern: number;
        heightPattern: number;
      }> => {
        let widthPattern = 0;
        let heightPattern = 0;

        const { width: widthSvg, height: heightSvg } = getSvgDimsWithPercentUnit();
        const { width: widthWatermark = 1, height: heightWatermark = 1 } = await sharp(
          watermarkBuffer,
          <any>{ unlimited: true, limitInputPixels: false }
        ).metadata();

        const isWatermarkSmaller = widthSvg >= widthWatermark && heightSvg >= heightWatermark;
        if (isWatermarkSmaller) {
          const ratio = widthSvg / widthWatermark > 4 ? 4 : widthSvg / widthWatermark;
          widthPattern = Math.ceil((widthViewBox || width) / ratio);
          heightPattern = Math.ceil((heightWatermark * widthPattern) / widthWatermark);
        } else {
          widthPattern = Math.ceil(widthSvg);
          heightPattern = Math.ceil((heightWatermark * widthPattern) / widthWatermark);
        }
        console.log('isWatermarkSmaller', JSON.stringify({ isWatermarkSmaller, widthPattern, heightPattern }));
        return { widthPattern, heightPattern };
      };

      const { widthPattern, heightPattern } = await getPatternWatermark();
      const watermark = {
        defs: `<defs id="corjl">
              <pattern
                id="stripes"
                width="${widthPattern}"
                height="${heightPattern}"
                patternUnits="userSpaceOnUse"
              >
                <image
                  width="${widthPattern}"
                  height="${heightPattern}"
                  href="data:image/png;base64,${watermarkBase64}"
              />
              </pattern>
            </defs>`,
        rect: `<rect id="corjl" width="100%" height="100%" fill="url(#stripes)" />`,
      };
      const svgTagMatch = svgContent.match(/<svg[^>]*>/);
      const svgEndTag = svgContent.match(/<\/svg[\n|\s]*>/g);
      if (!svgTagMatch || !svgEndTag?.length) {
        return;
      }
      const svgDefs = svgContent.replace(svgTagMatch[0], `${svgTagMatch[0]}${watermark.defs}`);
      const svgReplacedContent = replaceNthRegex(
        svgDefs,
        /<\/svg[\n|\s]*>/g,
        (count: number) => count === svgEndTag.length,
        (str: string) => `${watermark.rect} ${str}`
      );
      const filePath = `public/assets/org/${watermarkInput.orgId}/image/watermarked/${randomString(true)}`;
      await S3Service.put({
        Bucket: `${process.env.S3_USER_CONTENT_BUCKET}`,
        Body: svgReplacedContent,
        Key: filePath,
        ContentType: contentType,
        CacheControl: 'no-cache',
      });

      const assetVariation = {
        assetVariation: AssetVariation.DEMO_WATERMARK,
        filePath: getPublicKey(filePath),
        fileSize: getBytesSizeOfString(svgReplacedContent),
      };
      return assetVariation;
    } catch (error) {
      console.log('getSvgVariationWatermark error:', error);
      throw error;
    }
  }

  public static async getAssetVariationWatermark(watermarkInput: AssetWatermarkInput | SvgWatermarkInput) {
    try {
      console.log('GetAssetVariationWatermark >>> AssetWatermarkInput:', watermarkInput);
      const [imageWatermarkBuffer, imageOptimizedS3] = await Promise.all([
        WatermarkService.getImageWatermarkBuffer(watermarkInput.orgId),
        S3Service.get(getPublicKey(watermarkInput.optimizedKey, true)),
      ]);
      const contentType = imageOptimizedS3.ContentType;

      const isSvg: boolean = contentType === 'image/svg+xml';
      if (isSvg) {
        const svgWatermark = await this.getSvgVariationWatermark(watermarkInput as SvgWatermarkInput, imageWatermarkBuffer, imageOptimizedS3);
        return svgWatermark;
      }

      const isGif: boolean = contentType === 'image/gif';

      const getSharpOptions = async () => {
        const options = {
          limitInputPixels: false,
          failOn: 'none' as any,
        };
        if (!isGif) {
          return options;
        }
        const metadata: sharp.Metadata = await sharp(<Buffer>imageOptimizedS3.Body, options as any).metadata();
        const pages: number = metadata?.pages || 1;
        return {
          ...options,
          animated: true,
          pages: pages > 50 ? 50 : pages
        };
      }

      const sharpOptions: any = await getSharpOptions();
      const imageOptimizedShape: sharp.Sharp = sharp(imageOptimizedS3.Body as Buffer, sharpOptions as any);
      let imageOptimizedMeta: sharp.Metadata;

      let imageWatermarkShape: sharp.Sharp;
      let imageWatermarkMeta: sharp.Metadata;

      const { origWidth, origHeight } = watermarkInput as AssetWatermarkInput;
      const isResizeOriginalToOptimized: boolean = origWidth > this.OPTIMIZED_SIZE || origHeight > this.OPTIMIZED_SIZE;
      if (!isGif && isResizeOriginalToOptimized) {
        const origWatermark: sharp.Sharp = sharp(imageWatermarkBuffer);
        const { width: overlayWidth = 1, height: overlayHeight = 1 } = await origWatermark.metadata();
        const ratio: number = Math.min(origWidth, origHeight) / this.OPTIMIZED_SIZE;
        const resizeWidthWatermark: number = Math.floor(overlayWidth / ratio);
        const resizeHeightWatermark: number = Math.floor(overlayHeight / ratio);

        imageWatermarkShape = sharp(imageWatermarkBuffer)
          .resize(resizeWidthWatermark, resizeHeightWatermark, {
            fit: sharp.fit.outside,
            withoutEnlargement: true,
          });
        const response = await Promise.all([
          imageOptimizedShape.metadata(),
          sharp(await imageWatermarkShape.toBuffer()).metadata(),
        ]);
        imageOptimizedMeta = response[0];
        imageWatermarkMeta = response[1];
      } else {
        imageWatermarkShape = sharp(imageWatermarkBuffer);
        const result = await Promise.all([
          imageOptimizedShape.metadata(),
          imageWatermarkShape.metadata(),
        ]);
        imageOptimizedMeta = result[0];
        imageWatermarkMeta = result[1];
      }

      const getWidthHeightOptimized = () => {
        const { width = 1, height = 1, pageHeight } = imageOptimizedMeta;
        if (!isGif) {
          return {
            width,
            height,
          };
        }
        const pages = sharpOptions?.pages || 1;
        return {
          width,
          height: pageHeight || (height / pages),
        };
      }

      const resizeWatermarkIfNeeded = async () => {
        const sizeLimit = {
          width: 160,
          height: 160,
        };

        const { width: widthImageWatermark = 1, height: heightImageWatermark = 1 } = imageWatermarkMeta;
        const { width: widthImageOptimized, height: heightImageOptimized } = getWidthHeightOptimized();

        if (widthImageWatermark < sizeLimit.width || heightImageWatermark < sizeLimit.height) {
          return imageWatermarkShape.resize(sizeLimit.width, sizeLimit.height).toBuffer();
        }

        const isWatermarkSmaller = widthImageOptimized >= widthImageWatermark && heightImageOptimized >= heightImageWatermark;
        if (!isWatermarkSmaller) {
          const width = Math.min(widthImageOptimized, widthImageWatermark);
          const height = Math.min(heightImageOptimized, heightImageWatermark);
          return imageWatermarkShape
            .extract({
              width,
              height,
              left: 0,
              top: 0,
            })
            .toBuffer();
        }
        if (isResizeOriginalToOptimized) {
          return imageWatermarkShape.toBuffer();
        }
        return imageWatermarkBuffer;
      };

      const bodyWatermark = imageOptimizedShape.composite([
        {
          input: await resizeWatermarkIfNeeded(),
          gravity: 'northwest',
          tile: true,
        },
      ]);

      switch (contentType) {
        case 'image/gif':
          bodyWatermark.webp();
          break;
        case 'image/jpg':
        case 'image/jpeg':
          bodyWatermark.jpeg({ quality: 100 });
          break;
        default:
          bodyWatermark.png({ quality: 100 });
          break;
      }

      const demoWatermarkBuffer = await bodyWatermark.toBuffer();

      const filePath = `public/assets/org/${watermarkInput.orgId}/image/watermarked/${randomString(true)}`;
      await S3Service.put({
        Bucket: `${process.env.S3_USER_CONTENT_BUCKET}`,
        Key: filePath,
        Body: demoWatermarkBuffer,
        ContentType: contentType,
        CacheControl: 'no-cache',
      });

      const assetVariation = {
        assetVariation: AssetVariation.DEMO_WATERMARK,
        filePath: getPublicKey(filePath),
        fileSize: getBytesSizeOfBuffer(demoWatermarkBuffer),
      };

      console.log('GetAssetVariationWatermark >>> End: AssetVariation', assetVariation);
      return assetVariation;
    } catch (error) {
      console.log('GetAssetVariationWatermark >>> Error:', error);
      throw error;
    }
  }

  private static async getImageWatermarkBuffer(orgId: string) {
    const settingByCategory = await SettingApi.getSettingByEntityCategory({
      entityType: SettingEntityType.ORGANIZATION,
      category: SettingCategory.DEMO,
      entityId: orgId,
      limit: 1,
    });
    console.log('GetImageWatermarkBuffer >>> SettingByCategory:', settingByCategory);
    const setting = JSON.parse(settingByCategory?.setting ?? '{}');
    if (setting?.watermarkSettings && setting.watermarkSettings?.imageWatermarkPath) {
      const { Body: watermarkBuffer } = await S3Service.get(getPublicKey(setting.watermarkSettings.imageWatermarkPath, true));
      return watermarkBuffer as Buffer;
    }

    const imageWatermarkPath = `${process.env.CORJL_ENV_DOMAIN}/cdn/assets/images/settings/WatermarkImage.png`;
    const response = await fetch(imageWatermarkPath);
    const watermarkBuffer = await response.buffer();
    return watermarkBuffer;
  }
}