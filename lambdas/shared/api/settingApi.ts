import {
  GetSettingByEntityQuery,
  GetSettingByEntityQueryVariables,
  GetSettingByEntityCategoryQueryVariables,
  GetSettingByEntityCategoryQuery,
  CreateSettingInput,
  CreateSettingMutation,
  UpdateSettingAttributeInput,
  UpdateSettingAttributeMutation,
  SettingEntityCategory,
} from '@shared/API';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { getSettingByEntity, getSettingByEntityCategory } from '@shared/api/graphql/queries';
import { createSetting, updateSettingAttribute } from '@shared/api/graphql/mutations';

export default class SettingApi {
  public static async getSettings(variables: GetSettingByEntityQueryVariables) {
    const result = await BaseGraphqlApi.get<GetSettingByEntityQuery>(getSettingByEntity, variables)
    const settings = result.data?.getSettingByEntity?.items;
    if (!settings) {
      throw new Error(`No Settings available for entity ${variables.entityType} id: ${variables.entityId}`);
    }
    return settings;
  }

  public static async getSettingByEntityCategory(variables: GetSettingByEntityCategoryQueryVariables) {
    try {
      const result = await BaseGraphqlApi.get<GetSettingByEntityCategoryQuery>(getSettingByEntityCategory, variables)
      return result.data.getSettingByEntityCategory as SettingEntityCategory;
    } catch (error) {
      console.log('Error:', JSON.stringify(error), '\nVariables:', JSON.stringify(variables), '\nGetSettingByEntityCategory:', getSettingByEntityCategory);
      throw error;
    }
  }

  public static async createSetting(input: CreateSettingInput) {
    try {
      const result = await BaseGraphqlApi.get<CreateSettingMutation>(createSetting, { input })
      return result.data.createSetting;
    } catch (error) {
      console.log('Error:', JSON.stringify(error), '\nInput:', JSON.stringify({ input }), '\nCreateSetting:', createSetting);
      throw error;
    }
  }

  public static async updateSettingAttribute(input: UpdateSettingAttributeInput) {
    try {
      const result = await BaseGraphqlApi.get<UpdateSettingAttributeMutation>(updateSettingAttribute, { input })
      return result.data.updateSettingAttribute;
    } catch (error) {
      console.log('Error:', JSON.stringify(error), '\nInput:', JSON.stringify({ input }), '\nUpdateSettingAttribute:', updateSettingAttribute);
      throw error;
    }
  }
}