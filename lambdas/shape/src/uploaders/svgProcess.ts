import axios from 'axios';
import { S3 } from "aws-sdk";
import { fabric } from "fabric";
import sharp, { Metadata } from "sharp";
import { AssetSubType, AssetType, AssetVariation, CreateAssetInput, OrgType } from "@shared/API";
import {
  ImageAttributes,
  ListColorsFromSVG,
  ParamsUploadAsset,
  SvgAttributes,
  SvgToPngInput,
  WatermarkConfig,
} from "@shape/types";
import { MetaDataUploadAsset } from "@shared/types";
import { generateChecksum } from "@shared/helpers/file";
import {stripFirstDirectory, randomString, getNameFromFile, decodeURICatch, isSvgHasFontFace, countBase64ImagesInSvg, getBytesSizeOfBuffer } from "@shared/helpers/string";
import { caculatorSizeThumb, getOrgType } from "@shared/helpers/utility";
import { toFixed } from "@shared/helpers/number";
import {
  patchSvgContent,
  getWidthHeightSvgContent,
  svgHasGroups,
  setDefaultFillForShape,
  updateSvgDimensions,
} from "@shared/helpers/svg";
import { countSvgElements, getSvgSharpInstance, pngIsFullTransparent, svgHasImageWithHrefInvalid } from '@shape/helpers/svg-utils';
import { getColors, getShapeSubTypeMigrate } from "@shape/helpers/svg-corjl1"
import { fileNameFromS3Key, generateRandomString } from "@shared/helpers/filename";
import SQS from '@shared/services/sqs';
import AssetApi from "@shared/api/assetApi";
import S3Service from '@shared/services/s3';
import WatermarkService from '@shared/services/assets/watermark';
import { uploadThumbSVG, uploadToPNG } from '@shape/services/shapeService';

export class SvgProcess {
  private static async copySVG(params: ParamsUploadAsset, Body: any) {
    console.log('start copy SVG', JSON.stringify({ params }));
    const result = await S3Service.put({
      Bucket: params.Bucket,
      Body,
      Key: params.Key,
      ContentType: params.ContentType,
      // ACL: 'public-read',
    });
    return result;
  }

  private static getInforSVG(
    content: string,
    originalAttributes: Metadata,
    isImport = false,
    isConvertToShape: boolean,
    assetSubType: AssetSubType,
    orgId: string,
    name: string,
  ): Promise<Record<string, any>> {
    const dimensions = getWidthHeightSvgContent(content);
    const origWidth = dimensions.width || (originalAttributes.width ?? 1);
    const origHeight = dimensions.height || (originalAttributes.height ?? 1);
    const domainServer = `${process.env.DOMAIN_ASSET_GENERATION_SERVER}/asset-generation/corjl2`;

    const defaultResponse = {
      origWidth,
      origHeight,
      widthSvg: origWidth,
      heightSvg: origHeight,
      scaleX: 1,
      scaleY: 1,
    }

    const isSvgMigrate: boolean = isImport && assetSubType !== AssetSubType.SHAPE;
    const isSvgHasTextElements: boolean = /<text[^>]*>([\s\S]*?)<\/text>/.test(content);
    console.log('isSvgHasTextElements', isSvgHasTextElements);
    return new Promise(async (resolve) => {
      if (isSvgMigrate) {
        resolve(defaultResponse);
        return;
      }
      if (isSvgHasTextElements) {
        const axiosUrl = `${domainServer}/api/get-svg-dimensions`;
        const { data } = (await axios.post(
          axiosUrl,
          {
            isConvertToShape,
            isImport,
            assetSubType,
            svgContent: content,
            orgId,
            name,
          },
          {
            headers: { 'Content-Type': 'application/json' },
          }
        )) as { data: { scaleX: number; scaleY: number; width: number; height: number } };
        console.log('get width height svg from puppeteer', JSON.stringify(data));
        resolve({
          origWidth,
          origHeight,
          widthSvg: data?.width || 1,
          heightSvg: data?.height || 1,
          scaleX: data?.scaleX || 1,
          scaleY: data?.scaleY || 1,
        });
        return;
      }

      const timeoutMs = 15 * 1000; // 15 seconds
      let isResolved = false;

      const timeoutId = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          console.log(`fabric calculation width, height SVG timeout after ${timeoutMs}ms`);
          resolve(defaultResponse);
        }
      }, timeoutMs);

      try {
        fabric.loadSVGFromString(content, (objects: any, options: any) => {
          if (isResolved) {
            return;
          }

          clearTimeout(timeoutId);
          isResolved = true;

          if (objects.length === 1) {
            // const isShapeMigrate: boolean = isImport && assetSubType === AssetSubType.SHAPE;
            // const needRecalcDims: boolean = isConvertToShape || isShapeMigrate;
            const needRecalcDims: boolean = assetSubType === AssetSubType.SHAPE;
            resolve({
              origWidth,
              origHeight,
              widthSvg: (needRecalcDims ? objects[0].width : options.width) || 1,
              heightSvg: (needRecalcDims ? objects[0].height : options.height) || 1,
              scaleX: 1,
              scaleY: 1,
            });
            return;
          }
          const groupElements = fabric.util.groupSVGElements(objects, options);
          resolve({
            origWidth,
            origHeight,
            widthSvg: groupElements?.width || 1,
            heightSvg: groupElements?.height || 1,
            scaleX: toFixed(groupElements.scaleX || 1),
            scaleY: toFixed(groupElements.scaleY || 1),
          });
        });
      } catch (error) {
        console.log('fabric loadSVGFromString error', error);
        if (!isResolved) {
          clearTimeout(timeoutId);
          isResolved = true;
          resolve(defaultResponse);
        }
      }
    })
  }


  public static async processSvg(
    destinationBucket: string,
    key: string,
    s3File: S3.GetObjectOutput,
    s3Bucket: string,
  ): Promise<{ processedAsset: CreateAssetInput | undefined, status: number}> {
    const metadata = s3File.Metadata as unknown as MetaDataUploadAsset;
    console.log('S3 Metadata: ', JSON.stringify(metadata));
    const isMigration: boolean = metadata.corjl_version === '1';
    const isImport: boolean = metadata.is_import ?? false;
    let shouldConvertToPNG = false;
    
    let convertFormat: 'image' | 'svg' = 'svg';
    const sizeInKB = (s3File.ContentLength || Buffer.byteLength(<Buffer>s3File.Body)) / 1024;

    console.log(isImport, 'isImport');
    if (!isImport) {
      const MAX_SVG_SIZE = 500;
      convertFormat = sizeInKB < MAX_SVG_SIZE ? 'svg' : 'image';
      shouldConvertToPNG = convertFormat === 'image' && !isImport;
    }

    const filename = fileNameFromS3Key(key);
    const orgId = metadata.org_id || '0';
    const assetVersion = metadata.asset_version ?? undefined;
    const publicPath = `public/assets/org/${orgId}/${convertFormat}/`;
    const restrictedPath = `restricted/assets/org/${orgId}/${convertFormat}/`;
    const thumbKey = publicPath.concat("thumb/", randomString(true));
    const optimizedKey = publicPath.concat("optimized/", randomString(true));
    const originalToKey = restrictedPath.concat("original/", randomString(true));
    const watermarkedKey = publicPath.concat("watermarked/", randomString(true));
    const originSvg: string = (<Buffer>s3File.Body).toString().replace(/\n/g, ' ');
    const notify = metadata.no_notify === 'true' ? false : true;
    let assetSubType = metadata.asset_sub_type ?? AssetSubType.IMAGE;

    console.log('patchSvgContent assetSubType', assetSubType)
    let contentSvg: string = patchSvgContent(originSvg);

    const svgElementsCount: number = countSvgElements(contentSvg);
    console.log('svgElementsCount', svgElementsCount);
    if (svgElementsCount > 10000) {
      // prevent lambda or EC2 server crash when processing
      throw new Error(`SVG contains ${svgElementsCount} elements (limit 10,000). Try reducing shapes, grouping elements, or using a simpler design.`);
    }

    const isConvertToShape: boolean = metadata.is_convert_to_shape === 'true';
    if (!isConvertToShape) {
      console.log('updateSvgDimensions...')
      // set max values is 2000 if it's exceed
      contentSvg = updateSvgDimensions(contentSvg);
    }

    let colors: string[] = [];
    let colorInfo: ListColorsFromSVG['colorInfo'] = undefined;
    if (!shouldConvertToPNG) {
      console.log('getColors...');
      try {
        const result = await getColors(contentSvg);
        colors = result.colors;
        colorInfo = result.colorInfo;
      } catch (error) {
        console.log('error', error);
        colors = [];
      }

      if (colors.length > 40 && !isImport) {
        shouldConvertToPNG = true;
      }
    }

    let shapeSubType: string | undefined;
    if (isMigration && metadata.corjl1_asset_type) {
      assetSubType = metadata.corjl1_asset_type as AssetSubType;
      if (assetSubType === AssetSubType.SHAPE) {
        shapeSubType = getShapeSubTypeMigrate(originSvg);
      }
    }

    if (isConvertToShape) {
      shouldConvertToPNG = false;
      contentSvg = setDefaultFillForShape(contentSvg, colors);
      assetSubType = AssetSubType.SHAPE;
    }

    if (shouldConvertToPNG && metadata.asset_sub_type !== AssetSubType.BACKGROUND) {
      // not change assetSubType if it's background
      assetSubType = AssetSubType.IMAGE;
    }

    const getChecksum = (): string => {
      const checksum: string = generateChecksum(s3File.Body as Buffer);
      const assetSubType = s3File.Metadata?.asset_sub_type as AssetSubType;
      return assetSubType === AssetSubType.BACKGROUND ? `${checksum}-background` : checksum;
    }

    let checksum = getChecksum();
    let assetByChecksum = await AssetApi.getAssetByChecksum({ checksum, assetType: AssetType.GRAPHIC });

    const isReplaceAsset = isMigration && metadata.replace_asset_id && assetByChecksum;
    if (isReplaceAsset) {
      assetByChecksum = undefined;
      checksum = `${checksum}-${generateRandomString(4)}-replaced`;
    }

    console.log('assetByChecksum', JSON.stringify(assetByChecksum));
    if (assetByChecksum) {
      const getAttributes = (): string => {
        if (!isMigration) {
          return assetByChecksum?.attributes || '{}';
        }
        const attrs = JSON.parse(assetByChecksum?.attributes || '{}');
        return JSON.stringify({
          ...attrs,
          isMigration: true,
        });
      };


      const assetInput: CreateAssetInput = {
        filename,
        assetType: AssetType.GRAPHIC,
        assetSubType,
        assetVariations: [],
        checksum,
        attributes: getAttributes(),
        name: decodeURICatch(metadata.name || getNameFromFile(filename)),
        orgId,
        notify,
        keywords: metadata.keywords,
      };
      return { status: 200, processedAsset: assetInput};
    }

    const uploadParams = {
      Bucket: destinationBucket,
      ContentType: 'image/svg+xml',
    };

    const processByServerHandler = async (svgContainText?: boolean, configs?: SvgToPngInput['configs']) => {
      const queueMessage: SvgToPngInput = {
        s3Info: {
          s3Key: key,
          bucket: s3Bucket,
          destinationBucket,
          eTag: JSON.parse(s3File.ETag || ''),
          originalMetadata: metadata,
        },
        asset: {
          checksum,
          assetSubType,
          shapeSubType,
          svgContainText,
        },
        assetVariation: {
          thumbKey,
          optimizedKey,
          originalToKey,
          watermarkedKey,
        },
        configs,
      };
      const queueUrl = process.env.SVG_PROCESS_SERVER_SQS_URL;
      console.log('process SVG by server', { queueUrl, queueMessage });
      await SQS.sendMessage(queueUrl, queueMessage);
    };

    if (shouldConvertToPNG) {
      const {status: hasImageWithHrefInvalid, xlinkHref } = svgHasImageWithHrefInvalid(contentSvg);
      if (hasImageWithHrefInvalid) {
        // SharpJs Layer or Puppeteer can't load <image > tags if xlink:href is invalid, result is blank PNG image
        throw new Error(`SVG contains an <image> tag with an invalid xlink:href="${xlinkHref}". Please remove or fix it and try again.`);
      }

      const svgBiggerThan15MB: boolean = sizeInKB > 15 * 1024;
      // current sharp layer can't rendering text if SVG contain text elements
      // https://sharp.pixelplumbing.com/install/#fonts
      const svgContainText: boolean = isSvgHasFontFace(contentSvg);

      const countBase64Images: number = countBase64ImagesInSvg(contentSvg);
      const svgHasMoreBase64Images: boolean = countBase64Images > 10;

      const svgHasMoreElements: boolean = svgElementsCount > 2500;

      const isProcessSvgByServer: boolean = svgBiggerThan15MB || svgContainText || svgHasMoreBase64Images || svgHasMoreElements;
      if (isProcessSvgByServer) {
        await processByServerHandler(svgContainText);
        return { status: 202, processedAsset: undefined };
      }
    }

    const { originalSvg, origMetadata } = await getSvgSharpInstance(contentSvg);

    let promises: Promise<any>[] = [];
    if (shouldConvertToPNG) {
      promises = [
        uploadToPNG({ ...uploadParams, Key: optimizedKey, ContentType: 'image/png' }, originalSvg, { width: 800, height: 800 }),
        uploadToPNG({ ...uploadParams, Key: originalToKey, ContentType: 'image/png' }, originalSvg, { width: 1200, height: 1200 }),
      ];
    } else {
      promises = [
        this.copySVG({ ...uploadParams, Key: optimizedKey }, contentSvg),
        this.copySVG({ ...uploadParams, Key: originalToKey }, contentSvg),
      ];
    }

    console.log('uploadThumbSVG...');
    const thumb = uploadThumbSVG({ ...uploadParams, Key: thumbKey, ContentType: 'image/png' }, originalSvg);
    promises.unshift(thumb);

    const watermarkType = s3File.Metadata?.watermark_type as WatermarkConfig['watermarkType'];
    const uploadValues = await Promise.all(promises);
    const thumbInfo = uploadValues[0].metadata as sharp.OutputInfo;

    let attributes: Record<string, any> = {};
    if (isMigration) {
      attributes.isMigration = true;
      if (shapeSubType) {
        attributes.shapeSubType = shapeSubType;
      }
    }

    const fileSizeConvert = {
      original: origMetadata.size,
      optimize: origMetadata.size,
      thumbnail: thumbInfo.size,
    };
    const name: string = getNameFromFile(filename);

    console.log('shouldConvertToPNG', shouldConvertToPNG);
    let svg2pngWatermarkFileSize = 0;
    if (shouldConvertToPNG) {
      const optimizedPngBuffer = uploadValues[uploadValues.length - 2].body as Buffer;
      const optimizedPngSize: number = getBytesSizeOfBuffer(optimizedPngBuffer);
      const isCorruptedConvertedPng: boolean = optimizedPngSize < 5 * 1024 && await pngIsFullTransparent(optimizedPngBuffer); // 5KB
      if (isCorruptedConvertedPng) {
        console.log('Error converting SVG to PNG by SharpJs layer, try process by Puppeteer on server');
        const configs: SvgToPngInput['configs'] = { forceUsePuppeteer: true };
        await processByServerHandler(undefined, configs);
        return { status: 202, processedAsset: undefined };
      }

      const originalInfo = uploadValues[uploadValues.length - 1]?.metadata as sharp.OutputInfo;
      const optimizeInfo = uploadValues[uploadValues.length - 2]?.metadata as sharp.OutputInfo;
      const { widthThumb, heightThumb } = caculatorSizeThumb(origMetadata.width, origMetadata.height);
      fileSizeConvert.original = originalInfo.size;
      fileSizeConvert.optimize = optimizeInfo.size;

      attributes = {
        ...attributes,
        format: 'png',
        origWidth: originalInfo.width,
        origHeight: originalInfo.height,
        optimizeWidth: optimizeInfo.width,
        optimizeHeight: optimizeInfo.height,
        thumbWidth: widthThumb,
        thumbHeight: heightThumb,
        fileSize: originalInfo.size,
        scaleX: 1,
        scaleY: 1,
      } as ImageAttributes;

      if (getOrgType(orgId) === OrgType.DESIGN && watermarkType) {
        const watermarkConfig: WatermarkConfig = {
          orgId,
          watermarkType,
        };
        const svgConvertedIntoPng = await S3Service.get(optimizedKey, uploadParams.Bucket);
        const originalImage = sharp(<Buffer>svgConvertedIntoPng.Body, <any>{ limitInputPixels: false, failOn: 'none' });
        const result = await WatermarkService.getSvg2PngWatermark({ ...uploadParams, Key: watermarkedKey, ContentType: 'image/png' }, originalImage, watermarkConfig);
        svg2pngWatermarkFileSize = result?.fileSize || 0;
      }
    } else {
      console.log('not convert, start getInforSVG...');
      const svgInfo = await this.getInforSVG(
        contentSvg,
        origMetadata,
        isImport,
        isConvertToShape,
        assetSubType,
        orgId,
        name,
      );
      attributes = {
        ...attributes,
        format: 'svg',
        scaleX: svgInfo.scaleX,
        scaleY: svgInfo.scaleY,
        origWidth: svgInfo.origWidth,
        origHeight: svgInfo.origHeight,
        optimizeWidth: svgInfo.widthSvg,
        optimizeHeight: svgInfo.heightSvg,
        thumbWidth: thumbInfo.width,
        thumbHeight: thumbInfo.height,
        numberOfColors: colors.length,
        colors: colors.length <= 40 ? colors : [],
        fileSize: origMetadata.size ?? 0,
        svgHasGroups: svgHasGroups(contentSvg) ? true : false,
        assetVersion,
      } as SvgAttributes;
      if (colorInfo) {
        attributes.colorInfo = colorInfo;
      }
    }

    console.log('FileSize:', fileSizeConvert);
    const assetVariations = [
      {
        assetVariation: AssetVariation.ORIGINAL,
        filePath: stripFirstDirectory(originalToKey),
        fileSize: fileSizeConvert.original,
      },
      {
        assetVariation: AssetVariation.THUMBNAIL,
        filePath: stripFirstDirectory(thumbKey),
        fileSize: fileSizeConvert.thumbnail,
      },
      {
        assetVariation: AssetVariation.OPTIMIZED,
        filePath: stripFirstDirectory(optimizedKey),
        fileSize: fileSizeConvert.optimize,
      },
    ];

    if (getOrgType(orgId) === OrgType.DESIGN && watermarkType) {
      if (shouldConvertToPNG) {
        assetVariations.push({
          assetVariation: AssetVariation.DEMO_WATERMARK,
          filePath: stripFirstDirectory(watermarkedKey),
          fileSize: svg2pngWatermarkFileSize,
        });
      } else {
        try {
          const assetVariationWatermark = await WatermarkService.getAssetVariationWatermark({ orgId, optimizedKey });
          if (assetVariationWatermark) {
            assetVariations.push(assetVariationWatermark);
          }
        } catch (error) {
          console.log('watermarkService.getAssetVariationWatermark error', JSON.stringify(error));
        }
      }
    }

    console.log('AssetVariations:', assetVariations);
    const processedAsset: CreateAssetInput = {
      assetType: AssetType.GRAPHIC,
      assetSubType,
      assetVariations,
      checksum,
      attributes: JSON.stringify(attributes),
      name,
      filename: filename,
      orgId,
      notify,
      keywords: metadata.keywords,
    };
    return { status: 200, processedAsset };
  }
}
