import {
  ListAssetsByIdsQueryVariables,
  ListAssetsByIdsQuery,
  AssetType,
  AssetSubType,
  GetAssetQueryVariables,
  GetAssetQuery,
  AssetVariation,
  Asset,
} from '@shared/API';
import {
  CustomAssetMeta,
  AssetAttributes,
} from '@output/types';
import { listAssetsByIds, getAsset } from "@output/api/graphql/queries/asset";
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import S3 from '@shared/services/s3';

export default class AssetApi {
  private static async getAssetDetail(variables: GetAssetQueryVariables) {
    try {
      const res = await BaseGraphqlApi.fetch<GetAssetQuery>(getAsset, variables);
      const asset = res.data.getAsset;
      const assetVariations = asset?.assetVariations ?? [];
      return {
        ...asset,
        filePath: assetVariations[0]?.filePath ?? asset?.optimizedFilePath,
      };
    } catch (error) {
      return undefined;
    }
  }

  private static async getAttributesByAsset(asset: Asset) {
    try {
      if (!asset.attributes) {
        return asset.attributes;
      }
      const attributes = JSON.parse(asset.attributes);
      if (attributes.format !== 'png') {
        return asset.attributes;
      }

      const isThumb = (asset.filePath ?? '').indexOf('/thumb/') !== -1;
      if (isThumb) {
        return asset.attributes;
      }

      const pathOriginal = `restricted/${asset.filePath}`;
      const pathOptimized = `public/${asset.optimizedFilePath}`;
      const sizeOf = require('image-size');
      const [s3ObjectOriginal, s3ObjecOptimized] = await Promise.all([
        S3.get(pathOriginal, process.env.S3_USER_CONTENT_BUCKET),
        S3.get(pathOptimized, process.env.S3_USER_CONTENT_BUCKET),
      ]);
  
      const dimensionsOriginal = sizeOf(s3ObjectOriginal.Body)
      const dimensionsOptimized = sizeOf(s3ObjecOptimized.Body)
  
      const newAttributes = {
        ...attributes,
        origWidth: dimensionsOriginal.width,
        origHeight: dimensionsOriginal.height,
        optimizeWidth: dimensionsOptimized.width,
        optimizeHeight: dimensionsOptimized.height,
      };
      return JSON.stringify(newAttributes);
    } catch (error) {
      console.error('>API: Error occurred while calling graphql getAttributesByAsset: ', error);
      return asset.attributes;
    }
  }

  public static async getListAssetsByIds(variables: ListAssetsByIdsQueryVariables) {
    if (variables.assetIds.length === 0) {
      return [];
    }

    let assets: Array<CustomAssetMeta> = [];

    try {
      variables.assetIds = [...new Set(variables.assetIds)];
      console.info('>>getListAssetsByIds: ', JSON.stringify(variables.assetIds));
      const res = await BaseGraphqlApi.fetch<ListAssetsByIdsQuery>(listAssetsByIds, variables);
      assets = (res.data.listAssetsByIds?.items ?? []) as Array<CustomAssetMeta>;
      assets = await Promise.all(assets.map(async asset => {
        if (asset && asset.attributes && asset.assetType === AssetType.GRAPHIC) {
          asset.attributes = await this.getAttributesByAsset(asset as Asset) as string;
        }
        return asset;
      }));
    } catch (error) {
      console.error('>API: Error occurred while calling graphql ListAssetByIds: ', error);
      assets = [];
    }

    if(assets.length === 0) {
      assets = await Promise.all(variables.assetIds.map(async id => {
        const assetVariation = variables.assetVariation as AssetVariation;
        const assetId = id as string;
        let assetType = AssetType.GRAPHIC;
        if (assetId && assetId.indexOf('AF') === 0) {
          assetType = AssetType.FONT;
        }
        const asset = await this.getAssetDetail({ assetId, assetType, assetVariations: [assetVariation] });

        if (asset && asset.attributes && assetType === AssetType.GRAPHIC) {
          asset.attributes = await this.getAttributesByAsset(asset as Asset);
        }
        return asset;
      })) as Array<CustomAssetMeta>;
    }

    return assets.filter(asset => asset !== undefined) as Array<CustomAssetMeta>;
  }

  public static async getBodyAssetFromS3(asset: CustomAssetMeta, isBackgroundElement: boolean): Promise<string> {
    const attributes: AssetAttributes = JSON.parse(asset.attributes ?? '{}');
    const isSvgImage = (attributes.format == 'svg' || asset.assetSubType == AssetSubType.SVG);
    const isThumb = asset.filePath.indexOf('/thumb/') !== -1;
    const isOriginal = asset.filePath.indexOf('/original/') !== -1;
    const isWoffFont = asset.assetSubType === AssetSubType.WOFF;
    try {
      // get body s3 convert to base64
      const prefixAsset = isOriginal ? 'restricted/' : 'public/';
      let filePath = `${prefixAsset}${asset.filePath}`;
      if (isThumb && isSvgImage) {
        filePath = `${prefixAsset}${asset.optimizedFilePath}`;
      }
      // Use optimizedFilePath for WOFF fonts
      if (isWoffFont && asset.optimizedFilePath) {
        filePath = `${prefixAsset}${asset.optimizedFilePath}`;
      }

      const s3Object = await S3.get(filePath, process.env.S3_USER_CONTENT_BUCKET);
      if (isSvgImage && isBackgroundElement) {
        const base64String = s3Object.Body?.toString('base64');
        return `data:image/svg+xml;base64,${base64String}`;
      }

      if (isSvgImage) {
        return s3Object.Body?.toString() as string;
      }
      
      const base64String = s3Object.Body?.toString('base64');
      let prefixBase64 = `data:image/${attributes.format};base64`;
      if (asset.assetType === AssetType.FONT) {
        prefixBase64 = 'data:application/x-font-woff;charset=utf-8;base64';
      }
      return `${prefixBase64},${base64String}`;
    } catch (error) {
      const prefixAsset = isOriginal ? 'restricted' : '';
      let filePath = `${prefixAsset}/${asset.filePath}`;
      if (isThumb && isSvgImage) {
        filePath = `${prefixAsset}/${asset.optimizedFilePath}`;
      }
      // Use optimizedFilePath for WOFF fonts in error case
      if (isWoffFont && asset.optimizedFilePath) {
        filePath = `${prefixAsset}/${asset.optimizedFilePath}`;
      }
      console.error(`>API: Error occurred while getting Asset content for key ${asset.filePath} `, error);
      return `${process.env.CORJL_ENV_DOMAIN}/${filePath}`;
    }
  }

  public static async getFullFilePathFromAssets(assets: CustomAssetMeta[], isBackgroundElement: boolean, assetVariation = AssetVariation.OPTIMIZED) {
    const result = await Promise.all(assets.map(async (asset) => {
      let optimizedAssetSubTypes = [AssetSubType.WOFF, AssetSubType.SHAPE];
      if(assetVariation === AssetVariation.THUMBNAIL) {
        optimizedAssetSubTypes = [AssetSubType.SHAPE];
      }

      const attributes: AssetAttributes = JSON.parse(asset.attributes ?? '{}');
      const isSvg = attributes.format == 'svg';
      const isGif = attributes.format == 'gif';
      const shouldUseDirectUrl = optimizedAssetSubTypes.includes(asset.assetSubType) || isSvg || isGif;
      console.log(`shouldUseDirectUrl ${asset.assetId} - ${asset.assetSubType}`, shouldUseDirectUrl);
      if (shouldUseDirectUrl) {
        const value = { ...asset, filePath: `${process.env.CORJL_ENV_DOMAIN}/${asset.optimizedFilePath}` };
        return value;
      }

      const filePathBase64 = await this.getBodyAssetFromS3(asset, isBackgroundElement);
      return { ...asset, filePath: filePathBase64 };

    }));
    return result;
  }
}

