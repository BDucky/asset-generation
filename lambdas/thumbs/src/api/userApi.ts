import {
  UpdateUserInput,
  UpdateUserMutation,
} from '@shared/API';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import {
  updateUser,
} from "@thumbs/api/graphql/mutations";



export default class UserApi {
  public static async updateAvatarUser(userId: string, avatar: string) {
    const input: UpdateUserInput = { userId, avatar };
    console.log(JSON.stringify(input), 'updateAvatarUser...');
    const actionFn = async () => {
      const res = BaseGraphqlApi.put<UpdateUserMutation>(updateUser, { input })
      return res;
    }
    const res = await retryWithBackoff(actionFn);
    console.log(JSON.stringify(res.data.updateUser), 'updateAvatarUser done...');
    return res.data.updateUser;
  }
}
