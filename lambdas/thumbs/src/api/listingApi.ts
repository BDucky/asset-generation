import {
  UpdateListingInput,
  UpdateListingMutation,
  GetListingQueryVariables,
  GetListingQuery
} from '@shared/API';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import {
  getListing,
} from "@thumbs/api/graphql/queries";
import {
  updateListing,
} from "@thumbs/api/graphql/mutations";



export default class ListingApi {
  public static async getListing(variables: GetListingQueryVariables) {
    const res = await BaseGraphqlApi.get<GetListingQuery>(getListing, variables)
    return res.data.getListing;
  }

  public static async updateListing(input: UpdateListingInput) {
    console.log(JSON.stringify(input), 'updateListing...');
    const actionFn = async () => {
      const res = BaseGraphqlApi.put<UpdateListingMutation>(updateListing, { input })
      return res;
    }
    const res = await retryWithBackoff(actionFn)
    return res.data.updateListing;
  }
}
