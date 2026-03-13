import {
  GetDesignQueryVariables,
  GetDesignQuery,
  DesignDetails,
  ImportDesign2Input,
  ImportDesign2Mutation,
  SearchDesignsQuery,
  SearchDesignsQueryVariables,
  DesignMeta,
  DesignType,
  DesignSortFields,
  ModelSortDirection,
  DesignVersionType,
} from '@shared/API';
import {
  getDesign,
  searchDesigns,
} from '@shared/api/graphql/queries';
import {
  importDesign2,
} from '@shared/api/graphql/mutations';
// import { delay } from '@shared/helpers/utility';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';

export default class DesignApi {
  public static async searchDesigns(variables: SearchDesignsQueryVariables): Promise<DesignMeta[]> {
    const res = await BaseGraphqlApi.get<SearchDesignsQuery>(searchDesigns, variables);
    return (res.data?.searchDesigns?.items ?? []) as DesignMeta[];
  }

  public static async getDesignDetails(variables: GetDesignQueryVariables): Promise<DesignDetails | undefined> {
    try {
      const res = await BaseGraphqlApi.get<GetDesignQuery>(getDesign, variables);
      return res.data?.getDesign?.designDetails as DesignDetails;
    } catch (error) {
      return undefined;
    }
  }

  public static async findExistingDesign(orgId: string, designName: string): Promise<DesignDetails | undefined> {
    const designVersionType = DesignVersionType.DRAFT;
    const searchDesignsByCustomImport = await this.searchDesigns({
      orgId: orgId,
      designType: DesignType.COMPOSITION,
      searchTerms: {
        searchString: `${designName}`,
        sort: {
          sortField: DesignSortFields.createdAt,
          sortDirection: ModelSortDirection.DESC,
        },
      },
    });

    for (const design of searchDesignsByCustomImport) {
      if (design.designName === designName) {
        const designDetail = await this.getDesignDetails({ designId: design.designId, designVersionType });
        if (designDetail) {
          return designDetail;
        }
      }
    }
    return undefined;
  }

  public static async importDesign2(input: ImportDesign2Input) {
    try {
      const res = await BaseGraphqlApi.post<ImportDesign2Mutation>(importDesign2, { input });
      return res.data?.importDesign2;
    } catch (error) {
      console.log('Error:', JSON.stringify(error), '\nInput:', JSON.stringify({ input }), '\nImportDesign2:', importDesign2);
      throw error;
    }
  }

}

