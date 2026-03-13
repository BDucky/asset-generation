import {
  GetOrganizationQuery,
  GetOrganizationQueryVariables,
  Organization,
  UpdateOrganizationInput,
  UpdateOrganizationMutation,
} from '@shared/API';
import { getOrganization } from '@shared/api/graphql/queries';
import { updateOrganization } from '@shared/api/graphql/mutations';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';

export default class OrganizationApi {
    public static async getOrganization(orgId: string) {
      try {
        const variables: GetOrganizationQueryVariables = { orgId }
        const res = await BaseGraphqlApi.get<GetOrganizationQuery>(getOrganization, variables);
        const org = res.data.getOrganization as Organization;
        return org;
      } catch (error) {
        console.error(error);
        return undefined;
      }
    }

    public static async updateOrganization(input: UpdateOrganizationInput) {
      try {
        console.log(JSON.stringify(input), 'updateAvatarOrg...');
        const actionFn = async () => {
          const res = BaseGraphqlApi.put<UpdateOrganizationMutation>(updateOrganization, { input })
          return res;
        }
        const res = await retryWithBackoff(actionFn);
        console.log(JSON.stringify(res.data.updateOrganization), 'updateAvatarOrg done...');
        return res.data.updateOrganization;
      } catch (error) {
        console.error(error);
        return undefined;
      }
    }
}  