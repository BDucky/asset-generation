import { API } from '@aws-amplify/api';
import {} from "@shared/api/graphql/mutations";
import {
  listAssetsByIds,
  listAssetsByOrgByType,
} from '@shared/api/graphql/queries';
import {
  ListAssetsByOrgByTypeQuery,
  ListAssetsByOrgByTypeQueryVariables,
  AssetMeta,
  ListAssetsByIdsQuery,
  ListAssetsByIdsQueryVariables,
} from '@shared/API';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';

API.configure({
  aws_appsync_graphqlEndpoint: process.env.APPSYNC_API_ENDPOINT,
  aws_appsync_region: process.env.APPSYNC_API_REGION,
  aws_appsync_authenticationType: "API_KEY",
  aws_appsync_apiKey: process.env.APPSYNC_API_KEY,
  base_url: process.env.BASE_URL ?? '',
  endpoints: [
    {
      name: "ExternalAPI",
      endpoint: `${process.env.EXTERNAL_API_ENDPOINT}`,
    },
  ],
});

export default class TestApi {
  public static async getListAssetsByOrgByType(variables: ListAssetsByOrgByTypeQueryVariables) {
    try {
      const getListAssetsByOrgByType = async (input: ListAssetsByOrgByTypeQueryVariables) => {
        const assets: AssetMeta[] = [];
        let nextToken: string | null = '';

        while (nextToken !== null) {
          const variables: ListAssetsByOrgByTypeQueryVariables = {
            ...input,
            nextToken,
          };
          const result = await BaseGraphqlApi.get<ListAssetsByOrgByTypeQuery>(listAssetsByOrgByType, variables);

          const items = result?.data?.listAssetsByOrgByType?.items ?? [];
          console.log('listAssetsByOrgByType items >>>', items.length);
          assets.push(...(items.filter(Boolean) as AssetMeta[]));
          nextToken = result?.data?.listAssetsByOrgByType?.nextToken ?? null;
          if (input.limit) {
            nextToken = null;
          }
        }
        return assets.filter(Boolean) as AssetMeta[];
      };

      const res = await getListAssetsByOrgByType(variables);
      return res;
    } catch (error) {
      return [];
    }
  }

  public static async getListAssetsByIds(variables: ListAssetsByIdsQueryVariables) {
    let assets: Array<AssetMeta> = [];
    try {
      variables.assetIds = [...new Set(variables.assetIds)];
      const res = await BaseGraphqlApi.fetch<ListAssetsByIdsQuery>(listAssetsByIds, variables);
      assets = (res.data.listAssetsByIds?.items ?? []) as Array<AssetMeta>;
    } catch (error) {
      return [];
    }
    return assets.filter(Boolean) as Array<AssetMeta>;
  }
}
