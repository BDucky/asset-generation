import { graphqlOperation, API } from '@aws-amplify/api';
import { GraphQLResult } from '@shared/types';
import { awsconfig } from '@shared/aws-config';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';

API.configure(awsconfig.api);

export default class BaseGraphqlApi {
  public static async fetch<T>(query: string, variables: Object) {
    const result = (await API.graphql(graphqlOperation(query, variables))) as GraphQLResult<T>;
    return result;
  }

  public static async get<T>(query: string, variables: Object) {
    const result = (await API.graphql(graphqlOperation(query, variables))) as GraphQLResult<T>;
    return result;
  }

  public static async post<T>(query: string, variables: { input: Object }) {
    // API.configure(awsconfig);
    const actionFn = async () => {
      const result = (await API.graphql(graphqlOperation(query, variables))) as GraphQLResult<T>;
      return result;
    }
    const result = await retryWithBackoff(actionFn)
    return result;
  }

  public static async put<T>(query: string, variables: { input: Object }) {
    // API.configure(awsconfig);
    const actionFn = async () => {
      const result = (await API.graphql(graphqlOperation(query, variables))) as GraphQLResult<T>;
      return result;
    }
    const result = await retryWithBackoff(actionFn)
    return result;
  }

  public static async delete<T>(query: string, variables: { input: Object }) {
    // API.configure(awsconfig);
    const actionFn = async () => {
      const result = (await API.graphql(graphqlOperation(query, variables))) as GraphQLResult<T>;
      return result;
    }
    const result = await retryWithBackoff(actionFn)
    return result;
  }
}
