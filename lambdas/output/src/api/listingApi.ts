import {
  GetListingQueryVariables,
  UpdateListingInput,
  UpdateListingMutation,
  GetListingQuery,
} from '@shared/API';
import { getListing } from "@output/api/graphql/queries/listing";
import { updateListing } from "@output/api/graphql/mutations/listing";
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';


export default class ListingApi {
  public static async getListing(variables: GetListingQueryVariables) {
    const res = await BaseGraphqlApi.get<GetListingQuery>(getListing, variables)
    return res.data.getListing;
  }

  public static async updateListing(input: UpdateListingInput) {
    const res = await BaseGraphqlApi.put<UpdateListingMutation>(updateListing, { input })
    return res.data.updateListing;
  }
}
