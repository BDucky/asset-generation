import {
  Asset,
  UpdateAssetInput,
  CreateAssetInput,
  CreateAssetMutation,
  GetAssetByChecksumQuery,
  GetAssetByChecksumQueryVariables,
  UpdateAssetMutation,
  AddAssetVariationInput,
  AddAssetVariationMutation,
  GetAssetQuery,
  GetAssetQueryVariables,
  UpdateAssetVariationMutation,
  DeleteAssetInput,
  DeleteAssetMutation,
  ListAssetsByOrgByTypeQuery,
  ListAssetsByOrgByTypeQueryVariables,
} from '@shared/API';
import {
  addAssetVariation,
  createAsset,
  deleteAsset,
  updateAsset,
  updateAssetVariation,
} from "@shared/api/graphql/mutations";
import { getAsset, getAssetByChecksum, listAssetsByOrgByType } from '@shared/api/graphql/queries';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';

export default class AssetApi {
  public static async createAsset(input: CreateAssetInput) {
    const result = await BaseGraphqlApi.post<CreateAssetMutation>(createAsset, { input });
    const asset = result.data?.createAsset as unknown as Asset;
    if (!asset) {
      throw new Error('Not create asset');
    }

    const attributes = asset?.attributes || '';
    const colorSvgMatch = attributes?.match(/colors=\[(.*?)]/);
    if (colorSvgMatch && colorSvgMatch[0]) {
      // big svg: remove colors field prevent pusher error big payload
      attributes?.replace(colorSvgMatch[0], '');
      asset.attributes = attributes;
    }

    return asset;
  }

  public static async getAssetByChecksum(variables: GetAssetByChecksumQueryVariables) {
    try {
      const result = await BaseGraphqlApi.get<GetAssetByChecksumQuery>(getAssetByChecksum, variables);
      return result?.data?.getAssetByChecksum;
    } catch (error) {
      console.error('getAssetByChecksum error...', error);
      return undefined;
    }
  }

  public static async getAssetDetail(variables: GetAssetQueryVariables) {
    try {
      const result = await BaseGraphqlApi.get<GetAssetQuery>(getAsset, variables);
      return result?.data?.getAsset;
    } catch (error) {
      console.error('getAssetDetail >>> Error:', error);
      return undefined;
    }
  }

  public static async updateAsset(input: UpdateAssetInput) {
    try {
      console.log('updateAsset >>> Input:', JSON.stringify(input));
      const result = await BaseGraphqlApi.get<UpdateAssetMutation>(updateAsset, { input });
      return result?.data?.updateAsset;
    } catch (error) {
      console.error('updateAsset >>> Error:', error);
      throw error;
    }
  }

  public static async addAssetVariation(input: AddAssetVariationInput) {
    try {
      console.log('addAssetVariation >>> Input:', JSON.stringify(input));
      const result = await BaseGraphqlApi.get<AddAssetVariationMutation>(addAssetVariation, { input });
      return result?.data?.addAssetVariation;
    } catch (error) {
      console.error('addAssetVariation >>> Error:', error);
      throw error;
    }
  }

  public static async updateAssetVariation(input: AddAssetVariationInput) {
    try {
      console.log('updateAssetVariation >>> Input:', JSON.stringify(input));
      const result = await BaseGraphqlApi.get<UpdateAssetVariationMutation>(updateAssetVariation, { input });
      return result?.data?.updateAssetVariation;
    } catch (error) {
      console.error('updateAssetVariation >>> Error:', error);
      throw error;
    }
  }

  public static async deleteAsset(input: DeleteAssetInput) {
    try {
      const result = await BaseGraphqlApi.get<DeleteAssetMutation>(deleteAsset, { input });
      return result?.data?.deleteAsset;
    } catch (error) {
      console.error('deleteAsset error', error);
      throw error;
    }
  }
}