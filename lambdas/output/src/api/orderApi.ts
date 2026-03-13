import {
  CustomerUpdateOrderMetaInput,
  CustomerUpdateOrderMetaMutation,
  GetOrderQuery,
  GetOrderQueryVariables,
  OrderDesignAttributes,
  OrderDesignUpdateInput,
  UpdateOrderDesignMutation,
} from '@shared/API';
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import { customerUpdateOrderMeta, updateOrderDesign } from '@shared/api/graphql/mutations';
import { getOrder } from '@shared/api/graphql/queries';

export default class OrderApi {
  public static async getOrderInfo(orderId: string) {
    try {
      const variables: GetOrderQueryVariables = { orderId };
      const res = await BaseGraphqlApi.get<GetOrderQuery>(getOrder, variables);
      console.log('getOrderInfo:', res.data.getOrder);
      return res.data.getOrder;
    } catch (error) {
      console.error('Error:', error);
      return undefined;
    }
  }

  public static async customerUpdateOrderMeta(input: CustomerUpdateOrderMetaInput) {
    try {
      const res = await BaseGraphqlApi.put<CustomerUpdateOrderMetaMutation>(customerUpdateOrderMeta, { input });
      console.log('customerUpdateOrderMeta:', res.data.customerUpdateOrderMeta);
      return res.data.customerUpdateOrderMeta;
    } catch (error) {
      console.error('Error:', error);
      return undefined;
    }
  }

  public static async updateOrderDesign(input: OrderDesignUpdateInput) {
    try {
      const res = await BaseGraphqlApi.put<UpdateOrderDesignMutation>(updateOrderDesign, { input });
      console.log('updateOrderDesign:', res.data.updateOrderDesign);
      return res.data.updateOrderDesign as OrderDesignAttributes;
    } catch (error) {
      console.error('Error:', error);
      return undefined;
    }
  }
}
