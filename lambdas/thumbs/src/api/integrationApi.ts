import {
  GetIntegrationMetaQueryVariables,
  GetIntegrationMetaQuery,
  UpdateIntegrationInput,
  UpdateIntegrationMutation,
} from '@shared/API';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { ShopIntegration } from '@shared/types';
import {
  getIntegrationMeta,
} from "@thumbs/api/graphql/queries";
import {
  updateIntegration,
} from "@thumbs/api/graphql/mutations";



export default class IntegrationApi {
  public static async getIntegration(integrationId: string): Promise<ShopIntegration | undefined> {
    const variables: GetIntegrationMetaQueryVariables = { integrationId };
    console.log(variables, 'getIntegration variables');
    const res = await BaseGraphqlApi.get<GetIntegrationMetaQuery>(getIntegrationMeta, variables);
    const integration = res.data.getIntegrationMeta;
    if (integration) {
      return {
        ...res.data.getIntegrationMeta,
        attributes: JSON.parse(integration?.attributes ?? '{}'),
        credentials: JSON.parse(integration?.credentials ?? '{}'),
      } as ShopIntegration;
    }
    return undefined;
  }

  public static async updateShopLogoIntegration(integrationId: string, shopLogo: string) {
    const integration = await this.getIntegration(integrationId);
    if (!integration) {
      return;
    }

    const input: UpdateIntegrationInput = {
      integrationId,
      attributes: JSON.stringify({
        ...integration.attributes,
        shopLogo,
      }),
    };
    console.log(JSON.stringify(input), 'updateShopLogoIntegration...');
    const actionFn = async () => {
      const res = BaseGraphqlApi.put<UpdateIntegrationMutation>(updateIntegration, { input })
      return res;
    }
    const res = await retryWithBackoff(actionFn);
    console.log(JSON.stringify(res.data.updateIntegration), 'updateShopLogoIntegration done...');
    return res.data.updateIntegration;
  }
}
