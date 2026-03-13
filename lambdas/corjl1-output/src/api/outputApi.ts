import { GetOutputQuery } from '@shared/API';
import { getOutput } from '@corjl1-output/api/graphql/queries';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';

export default class OutputApi {
  public static async getOutput(outputId: string) {
    const res = await BaseGraphqlApi.get<GetOutputQuery>(getOutput, { outputId });
    return res.data.getOutput;
  }
}
