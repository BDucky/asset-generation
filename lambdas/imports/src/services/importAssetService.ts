
import { AssetType, AssetMeta } from '@shared/API';
import { AssetBySrc, FabricObject } from '@imports/types';
import { generateChecksum } from '@shared/helpers/file';
import { jsonParse } from '@shared/helpers/string';
import AssetApi from '@imports/api/assetApi';
import { AssetUploader } from './utils/assetUploader';
import { FontMatcher } from './utils/fontMatcher';
import { SHAPE_TYPE_MAPPINGS } from './constants';


export default class ImportAssetService {

  private static async uploadImageContentToS3(orgId: string, urlOrContent: string): Promise<AssetMeta | undefined> {
    return AssetUploader.uploadImageContent(orgId, urlOrContent);
  }

  private static async getListGraphicMapsFromSvgContent(orgId: string, graphicContents: string[]) {
    const assetImageBySrc: AssetBySrc = {};
    await Promise.all(graphicContents.map(async (graphicContent) => {
      const fileNameByHash = generateChecksum(graphicContent); 
      let corjlAsset = await AssetApi.getAssetByUrlOrContent(orgId, graphicContent, AssetType.GRAPHIC);
      if (corjlAsset) {
        assetImageBySrc[fileNameByHash] = {
          assetId: corjlAsset.assetId,
          filePath: `${corjlAsset.optimizedFilePath}`,
          name: corjlAsset.name,
          filename: corjlAsset.filename,
          attributes: jsonParse(corjlAsset.attributes),
        };
        return;
      }

      corjlAsset = await this.uploadImageContentToS3(orgId, graphicContent);
      if (corjlAsset) {
        assetImageBySrc[fileNameByHash] = {
          assetId: corjlAsset.assetId,
          filePath: `${corjlAsset.optimizedFilePath}`,
          name: corjlAsset.name,
          filename: corjlAsset.filename,
          attributes: jsonParse(corjlAsset.attributes),
        };
      }
    }));
    return assetImageBySrc;
  }

  private static async getListShapeFromObjectShapeType(_orgId: string, objects: FabricObject[]) {
    const basicShapes = await AssetApi.getBasicShapes();
    const listObjectShapes = objects.filter(object => object.type === 'shape').flat();
    const listObjectImageHasClipPaths = objects.filter((object) => object.clipPath && object.clipPath?.type === 'shape').flat();
    const listObjectClipPaths = listObjectImageHasClipPaths.map((object) => object.clipPath as FabricObject).flat();
    const allListShapes = [...listObjectShapes, ...listObjectClipPaths];
    const assetShapeBySrc: AssetBySrc = {};

    for (const shape of allListShapes) {
      let shapeName = shape.shapeInfo?.type;

      // Apply shape type mappings
      if (shapeName && SHAPE_TYPE_MAPPINGS[shapeName]) {
        shapeName = SHAPE_TYPE_MAPPINGS[shapeName];
      }

      const corjlShape = basicShapes.find((val) => (val.name === shapeName));
      if (corjlShape) {
        const fileNameByHash = generateChecksum(shape.svgContent as string);
        assetShapeBySrc[fileNameByHash] = corjlShape;
      }
    }
    return assetShapeBySrc;
  }

  private static async getListSvgFromObjectPathType(orgId: string, objects: FabricObject[]) {
    const listObjectPaths = objects.filter(object => object.type === 'path').flat();
    const listObjectImageHasClipPaths = objects.filter((object) => object.clipPath && object.clipPath?.type === 'path').flat();
    const listObjectClipPaths = listObjectImageHasClipPaths.map((object) => object.clipPath as FabricObject).flat();
    // console.log('getListSvgFromObjectPathType', JSON.stringify(listObjectClipPaths, null, 2));
    const allListPaths = [...listObjectPaths, ...listObjectClipPaths];
    const paths = [...new Set(allListPaths.map((object) => object.svgContent as string))];
    const assetSvgBySrc = await this.getListGraphicMapsFromSvgContent(orgId, paths);
    return assetSvgBySrc;
  }

  public static async getListGraphicMapsFromObjects(orgId: string, objects: FabricObject[]) {
    const svgContents = objects.filter((object) => object.type === 'svg').map((object) => object.svgContent as string).flat();
    const imageContents = objects.filter((object) => object.src).map((object) => object.src as string).flat();
    const graphicContents = [...svgContents, ...imageContents];
    const assetImageBySrc = await this.getListGraphicMapsFromSvgContent(orgId, graphicContents);
    const assetSvgBySrc = await this.getListSvgFromObjectPathType(orgId, objects);
    const assetShapeBySrc = await this.getListShapeFromObjectShapeType(orgId, objects);
    return {
      ...assetImageBySrc,
      ...assetSvgBySrc,
      ...assetShapeBySrc,
    };
  }


  public static async getListFontMapsFromObjects(orgId: string, objects: FabricObject[]) {
    const textObjects = objects.filter((object) => object.fontFamily);
    const listFontFamily = [...new Set(textObjects.map((object) => object.fontFamily))];
    const assetFontByFontFamily: AssetBySrc = {};

    await Promise.all(
      listFontFamily.map(async (originFontFamily) => {
        const matchedFont = await FontMatcher.getMatchingFont(orgId, originFontFamily);

        if (!matchedFont) {
          // Try fallback to Times font
          console.log(`${originFontFamily}: no suitable match found, using Times fallback`);
          const fallbackFont = await FontMatcher.getMatchingFont(orgId, 'Times');
          if (fallbackFont) {
            assetFontByFontFamily[originFontFamily] = { ...fallbackFont, originFontFamily };
          }
        } else {
          assetFontByFontFamily[originFontFamily] = matchedFont;
        }
      })
    );

    return assetFontByFontFamily;
  }

}