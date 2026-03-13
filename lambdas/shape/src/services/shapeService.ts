import sharp, { Sharp } from 'sharp';
import { ParamsUploadAsset } from '@shape/types';
import { CreateAssetInput, Asset } from '@shared/API';
import { MetaDataUploadAsset } from '@shared/types';
import { caculatorSizeThumb, getDataFromReturnedError } from '@shared/helpers/utility';
import {
  calculateOutputDimensions,
  convertSvgToPngByPuppeteer,
  getSvgHtmlForPuppeteerScreenshot,
  parseSvgDimensions,
} from '@shape/helpers/svg-utils';
import { decodeURICatch } from '@shared/helpers/string';
import AssetApi from '@shared/api/assetApi';
import Corjl1Api from '@shared/api/corjl1Api';
import S3Service from '@shared/services/s3';
import GlobalReplaceService from '@shared/services/assets/globalReplace';

const updateAssetIdForCorjl1 = async (metadata: MetaDataUploadAsset, asset: Asset) => {
  if (metadata.corjl_version != '1') {
    return;
  }

  console.log('Update corjl2AssetId For Corjl1: ', metadata.corjl1_asset_id, ' | ', asset.assetId);
  const attributes = JSON.parse(asset?.attributes || '{}');
  await Corjl1Api.updateAssetIdForCorjl1(Number(metadata.corjl1_asset_id), {
    orgId: metadata.org_id,
    userId: Number(metadata.corjl1_user_id),
    corjl2AssetId: asset.assetId,
    assetType: metadata.asset_type,
    assetSubType: metadata.asset_sub_type,
    source: metadata.source,
    dataSources: metadata.data_sources,
    attributes,
  });
};

export const handlerAsset = async (
  metadata: MetaDataUploadAsset,
  processedAsset: CreateAssetInput
) => {
  try {
    const notify = metadata.corjl_version != '1' ? true : false;
    console.log(JSON.stringify(processedAsset), 'input handlerAsset...');
    const name = decodeURICatch(metadata.name ?? processedAsset.name);
    const createAssetInput: CreateAssetInput = {
      ...processedAsset,
      notify,
      name,
      createdAt: metadata.created_at,
      updatedAt: metadata.updated_at,
      keywords: metadata.keywords,
    };
    if (createAssetInput.orgId?.startsWith('GS') && metadata?.user_id) {
      createAssetInput.cognitoUserId = metadata.user_id;
    }

    const tagIdsToAddAsset: string[] = JSON.parse(metadata?.tags || '[]');
    const setIdToAddAsset = metadata?.set_id;
    if (setIdToAddAsset) {
      tagIdsToAddAsset.push(setIdToAddAsset);
    }
    if (tagIdsToAddAsset.length) {
      createAssetInput.itemSets = [...new Set(tagIdsToAddAsset)];
    }

    if (metadata.replace_asset_id) {
      createAssetInput.assetId = metadata.replace_asset_id;
      await GlobalReplaceService.handlerReplaceAsset(createAssetInput);
      return;
    }

    console.log(JSON.stringify(createAssetInput), 'createAssetInput');
    const asset = await AssetApi.createAsset(createAssetInput);
    console.log(JSON.stringify(asset), 'asset handlerAsset...');

    await updateAssetIdForCorjl1(metadata, asset);
    return asset;
  } catch (error: any) {
    const asset = getDataFromReturnedError(error);
    if (asset) {
      console.log('Duplicate Asset Uploaded:', JSON.stringify(asset));
      await updateAssetIdForCorjl1(metadata, asset);
      return;
    }
    console.error('HandlerAsset Error:', JSON.stringify(error));
    throw new Error(error);
  }
};

export const uploadThumbSVG = async (params: ParamsUploadAsset, originalSvg: Sharp) => {
  const metadataSvg = await originalSvg.metadata();
  const { widthThumb, heightThumb } = caculatorSizeThumb(metadataSvg.width, metadataSvg.height);
  console.log('start thumbnail clone...', JSON.stringify(params));
  const { data: body, info: metadata } = await originalSvg
    .clone()
    .resize(widthThumb, heightThumb)
    .toBuffer({ resolveWithObject: true });
  console.log('end thumbnail clone...', JSON.stringify(params.Bucket));
  const result = await S3Service.put({
    Bucket: params.Bucket,
    Body: body,
    Key: params.Key,
    ContentType: params.ContentType,
    // ACL: 'public-read',
  });
  console.log('uploaded thumb');
  return {
    result,
    metadata,
  };
};

export const uploadToPNG = async (
  params: ParamsUploadAsset,
  sharpObject: Sharp,
  areaToFit: { width: number; height: number }
) => {
  const { data: body, info: metadata } = await sharpObject
    .clone()
    .resize(areaToFit.width, areaToFit.height, { fit: sharp.fit.inside })
    .toBuffer({ resolveWithObject: true });
  const result = await S3Service.put({
    Bucket: params.Bucket,
    Body: body,
    Key: params.Key,
    ContentType: params.ContentType,
    // ACL: 'public-read',
  });
  return {
    metadata,
    result,
    body,
  };
};

export const uploadThumbSvgContainText = async (
  params: ParamsUploadAsset,
  svgContent: string
) => {
  const svgDimensions = parseSvgDimensions(svgContent);
  const { originalWidth, originalHeight } = svgDimensions;
  const { widthThumb, heightThumb } = caculatorSizeThumb(originalWidth, originalHeight);

  const targetSize = {
    maxWidth: widthThumb,
    maxHeight: heightThumb,
    maintainAspectRatio: true,
  };
  const outputDimensions = calculateOutputDimensions(svgDimensions, targetSize);

  const htmlString: string = getSvgHtmlForPuppeteerScreenshot(
    svgContent,
    svgDimensions,
    targetSize,
    outputDimensions
  );

  const { data, metadata } = await convertSvgToPngByPuppeteer(outputDimensions, htmlString);

  const result = await S3Service.put({
    Bucket: params.Bucket,
    Body: data,
    Key: params.Key,
    ContentType: params.ContentType,
    // ACL: 'public-read',
  });
  console.log('uploaded thumb svg contain text', params.Key);

  return {
    metadata,
    body: data,
    result,
  };
};

export const uploadSvgContainTextToPng = async (
  params: ParamsUploadAsset,
  svgContent: string,
  areaToFit: { width: number; height: number }
) => {
  const svgDimensions = parseSvgDimensions(svgContent);

  const targetSize = {
    maxWidth: areaToFit.width,
    maxHeight: areaToFit.height,
    maintainAspectRatio: true,
  };
  const outputDimensions = calculateOutputDimensions(svgDimensions, targetSize);

  const htmlString: string = getSvgHtmlForPuppeteerScreenshot(
    svgContent,
    svgDimensions,
    targetSize,
    outputDimensions
  );
  const { data, metadata } = await convertSvgToPngByPuppeteer(outputDimensions, htmlString);
  const result = await S3Service.put({
    Bucket: params.Bucket,
    Body: data,
    Key: params.Key,
    ContentType: params.ContentType,
    // ACL: 'public-read',
  });
  console.log('uploaded svg contain text to png', params.Key);

  return {
    metadata,
    body: data,
    result,
  };
};
