import fetch from 'node-fetch';
import {
  SearchAssetsQueryVariables,
  SearchAssetsQuery,
  ListAssetsByIdsQueryVariables,
  ListAssetsByIdsQuery,
  AssetMeta,
  AssetType,
  ListAssetsByChecksumQueryVariables,
  ListAssetsByChecksumQuery,
  AssetSortFields,
  ModelSortDirection,
  ListAssetsByOrgByTypeQueryVariables,
  AssetSubType,
  ListAssetSortFields,
  ListAssetsByOrgByTypeQuery,
} from '@shared/API';
import {
  LessInfoCorjlAsset,
} from '@imports/types';
import {
  listAssetsByIds,
  searchAssets,
  listAssetsByChecksum,
  listAssetsByOrgByType,
} from '@shared/api/graphql/queries';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { generateChecksum, getBufferFile } from '@shared/helpers/file';
import { jsonParse } from '@shared/helpers/string';

export default class AssetApi {
  private static corjlOrgIdSharedAsset = 'GS100001';
  private static corjlOrgIdCFAsset = 'GS100002';
  private static basicShapes: LessInfoCorjlAsset[] = [];

  public static getCorjlOrgIdSharedAsset() {
    return this.corjlOrgIdSharedAsset;
  }

  public static getCorjlOrgIdCFAsset() {
    return this.corjlOrgIdCFAsset;
  }

  public static getSharedOrgIds() {
    const corjlOrgIdSharedAsset =  AssetApi.getCorjlOrgIdSharedAsset();
    // const corjlOrgIdCFAsset =  AssetApi.getCorjlOrgIdCFAsset();
    return [corjlOrgIdSharedAsset];
  }

  public static async getBasicShapes(): Promise<LessInfoCorjlAsset[]> {
    if (this.basicShapes.length > 0) {
      return this.basicShapes;
    }
    
    await this.prepareBasicShapes();
    return this.basicShapes;
  }

  public static async prepareBasicShapes(): Promise<LessInfoCorjlAsset[]> {
    if (this.basicShapes.length > 0) {
      return this.basicShapes;
    }

    const lineVariables: ListAssetsByOrgByTypeQueryVariables = { 
      orgId: this.corjlOrgIdSharedAsset,
      limit: 1,
      assetType: AssetType.GRAPHIC,
      assetSubType: AssetSubType.LINE,
      sortBy: ListAssetSortFields.createdAt,
      sortDirection: ModelSortDirection.ASC
    };
    const resLineShape = await BaseGraphqlApi.get<ListAssetsByOrgByTypeQuery>(listAssetsByOrgByType, lineVariables);
    const lineShapeMeta = (resLineShape?.data?.listAssetsByOrgByType?.items ?? [])[0] as AssetMeta | undefined;
    if (lineShapeMeta) {
      this.basicShapes.push({
        assetId: lineShapeMeta.assetId,
        attributes: jsonParse(lineShapeMeta.attributes),
        filePath: `${lineShapeMeta.filePath}`,
        name: lineShapeMeta.name,
        filename: lineShapeMeta.filename,
      });
    }

    const variables: ListAssetsByOrgByTypeQueryVariables = { 
      orgId: this.corjlOrgIdSharedAsset,
      limit: 100,
      assetType: AssetType.GRAPHIC,
      assetSubType: AssetSubType.SHAPE,
      sortBy: ListAssetSortFields.createdAt,
      sortDirection: ModelSortDirection.ASC
    };
    const res = await BaseGraphqlApi.get<ListAssetsByOrgByTypeQuery>(listAssetsByOrgByType, variables);
    const items = (res?.data?.listAssetsByOrgByType?.items ?? []) as AssetMeta[];
    const itemsFiltered = items.filter((item) => item !== null).map((item) => {
      return {
        ...item,
        attributes: jsonParse(item.attributes),
      };
    });

    this.basicShapes = [
      ...this.basicShapes,
      ...itemsFiltered as LessInfoCorjlAsset[],
    ];
    return this.basicShapes;
  }

  public static async getContentSvgBasicShape(filePath: string): Promise<string> {
    const url = `${process.env.CORJL_ENV_DOMAIN}/${filePath}`;
    const result = await fetch(url);
    const svgContent = await result.text();
    return svgContent;
  }

  public static async searchAssets(variables: SearchAssetsQueryVariables): Promise<SearchAssetsQuery['searchAssets']> {
    const res = await BaseGraphqlApi.get<SearchAssetsQuery>(searchAssets, variables);
    return res?.data?.searchAssets;
  }

  public static async searchFonts(orgId: string, fontFamily: string): Promise<SearchAssetsQuery['searchAssets']> {
    const result = await AssetApi.searchAssets({
      orgId,
      assetType: AssetType.FONT,
      searchTerms: {
        sort: {
          sortField: AssetSortFields.createdAt,
          sortDirection: ModelSortDirection.DESC,
        },
        searchString: fontFamily,
        sharedOrgs: AssetApi.getSharedOrgIds(),
      },
      pagination: {
        resultsPerPage: 10,
        pageNumber: 1,
      },
    });
    return result;
  }

  public static async listAssetsByIds(variables: ListAssetsByIdsQueryVariables): Promise<AssetMeta[]> {
    try {
      const res = await BaseGraphqlApi.get<ListAssetsByIdsQuery>(listAssetsByIds, variables);
      return (res?.data?.listAssetsByIds?.items ?? []) as AssetMeta[];
    } catch (error) {
      return [];
    }
  }

  public static async listAssetsByChecksum(variables: ListAssetsByChecksumQueryVariables) {
    try {
      const result = await BaseGraphqlApi.get<ListAssetsByChecksumQuery>(listAssetsByChecksum, variables);
      return result?.data?.listAssetsByChecksum?.items;
    } catch (error) {
      console.error('listAssetsByChecksum error...', error);
      return undefined;
    }
  }

  public static async getAssetByOrgId(orgId: string, checksum: string, assetType: AssetType): Promise<AssetMeta | undefined> {
    const variables: ListAssetsByChecksumQueryVariables = { checksum, assetType };
    const listAssetsByChecksum = await AssetApi.listAssetsByChecksum(variables);
    if (!listAssetsByChecksum) {
      return undefined;
    }

    return listAssetsByChecksum.find((asset) => asset?.orgId === orgId || asset?.orgId === this.corjlOrgIdSharedAsset) as AssetMeta | undefined;
  }

  public static async getAssetByUrlOrContent(orgId: string, urlOrContent: string, assetType: AssetType) {
    try {
      const buffer = await getBufferFile(urlOrContent);
      const checksum = generateChecksum(buffer);
      const asset = await this.getAssetByOrgId(orgId, checksum, assetType);
      return asset;
    } catch (error) {
      console.error(error, 'getAssetByUrlOrContent err');
      return undefined;
    }
  }
}
