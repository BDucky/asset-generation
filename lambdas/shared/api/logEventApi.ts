import {
  AddLogEventInput,
  AddLogEventMutationVariables,
  AddLogEventMutation,
} from '@shared/API';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { addLogEvent } from '@shared/api/graphql/mutations';

export default class LogEventApi {
  public static async addLogEvent(input: AddLogEventInput) {
    try {
      const variables: AddLogEventMutationVariables = { input };
      const res = await BaseGraphqlApi.post<AddLogEventMutation>(addLogEvent, variables);
      console.log('addLogEvent', JSON.stringify(res.data?.addLogEvent));
      return res.data?.addLogEvent;
    } catch (error) {
      console.error(error, 'error');
      return undefined;
    }
  }
}  