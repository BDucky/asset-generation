import {
  DesignDetails,
  UpdateDesignMetaInput,
  UpdateDesignMetaMutation,
  UpdateDesignPageInput,
  UpdateDesignPageMutation,
  GetDesignMetaQueryVariables,
  GetDesignMetaQuery,
  DesignMeta,
  GetDesignDetailsQueryVariables,
  GetDesignDetailsQuery,
  OrderDesignUpdateInput,
  UpdateOrderDesignMutation,
  Order,
  GetOrderQueryVariables,
  GetOrderQuery,
  ListingDesignType,
  UpdateOrderInput,
  UpdateOrderMutation,
  GetDesignPageQuery,
  GetDesignPageQueryVariables,
  DesignPage,
} from '@shared/API';
import { GenerateDesignPage } from "@output/types";
import {
  getOrder,
  getDesignMeta,
  getDesignDetails,
  getDesignPage,
} from "@output/api/graphql/queries/design";
import {
  updateDesignMeta,
  updateDesignPage,
  updateOrderDesign,
  updateOrder,
} from "@output/api/graphql/mutations/design";
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';


export default class DesignApi {
  public static async getDesignMeta(designId: string) {
    const variables: GetDesignMetaQueryVariables = { designId };
    const res = await BaseGraphqlApi.get<GetDesignMetaQuery>(getDesignMeta, variables)
    const designMeta = res.data.getDesignMeta as DesignMeta;
    return designMeta;
  }

  public static async getDesignDetails(designId: string, version: number) {
    const variables: GetDesignDetailsQueryVariables = { designId, version };
    const res = await BaseGraphqlApi.get<GetDesignDetailsQuery>(getDesignDetails, variables)
    const designDetails = res.data.getDesignDetails as DesignDetails;
    return designDetails;
  }

  public static async getDesignPage(designId: string, version: string | number, pageId: string | number) {
    const variables: GetDesignPageQueryVariables = { designId, version: Number(version), pageId: Number(pageId) };
    const res = await BaseGraphqlApi.get<GetDesignPageQuery>(getDesignPage, variables)
    const designPage = res.data.getDesignPage as DesignPage;
    return designPage;
  }

  public static async updateDesignMeta(input: UpdateDesignMetaInput) {
    try {
      const res = await BaseGraphqlApi.put<UpdateDesignMetaMutation>(updateDesignMeta, { input })
      return res.data.updateDesignMeta;
    } catch (error) {
      console.error('Error:', error);
    }
  }

  public static async updateDesignPage(input: UpdateDesignPageInput) {
    try {
      const res = await BaseGraphqlApi.put<UpdateDesignPageMutation>(updateDesignPage, { input })
      return res.data.updateDesignPage;
    } catch (error) {
      console.error('Error:', error);
    }
  }

  public static async getOrder(orderId: string): Promise<Order | undefined> {
    try {
      const variables: GetOrderQueryVariables = { orderId };
      const res = await BaseGraphqlApi.get<GetOrderQuery>(getOrder, variables);
      return res.data.getOrder as Order;
    } catch (error) {
      console.error('Error:', error);
      return undefined;
    }
  }

  public static async updateOrder(input: UpdateOrderInput) {
    try {
      const res = await BaseGraphqlApi.put<UpdateOrderMutation>(updateOrder, { input });
      return res.data.updateOrder as Order;
    } catch (error) {
      console.error('Error:', error);
    }
  }

  public static async updateOrderDesign(input: OrderDesignUpdateInput) {
    try {
      const res = await BaseGraphqlApi.put<UpdateOrderDesignMutation>(updateOrderDesign, { input })
      return res.data.updateOrderDesign;
    } catch (error) {
      console.error('Error:', error);
    }
  }

  public static async updateThumbDesignPage(input: GenerateDesignPage, resultthumbnailFilePath: string) {
    try {
      const thumbnailFilePath = resultthumbnailFilePath.replace('public/', '');
      const designId = input.designId;
      const pageId = Number(input.pageId);
      const version = Number(input.version);
      const promises: any[] = [];
      promises.push(this.updateDesignPage({
        designId,
        pageId,
        version,
        pageThumbnailFilePath: thumbnailFilePath,
      }));
  
      const [ designDetails, designMeta ] = await Promise.all([
        this.getDesignDetails(designId, version),
        this.getDesignMeta(designId),
      ])
  
      const pageMap = designDetails?.pageMap ?? [];
      if (pageMap[0]?.pageId !== pageId) {
        const res = await Promise.all(promises);
        return res;
      }

      if (designMeta.orderId) {
        console.log(`updated thumb order and design order ${designMeta.orderId} ${designId} ${pageId}`);
        promises.push(this.updateDesignMeta({ designId, thumbnailFilePath, skipUpdatedAt: true }));
        const order = await this.getOrder(designMeta.orderId);
        const orderDesigns = order?.designs ?? [];
        const defaultOrderDesign = orderDesigns.filter(val => val?.listingDesignType === ListingDesignType.EDITABLE)[0];
        const orderDesign = orderDesigns.find(val => val?.buyerDesignId === designId);
        if (orderDesign) {
          promises.push(this.updateOrderDesign({
            orderId: designMeta.orderId,
            designId: orderDesign.designId,
            lineItem: orderDesign.lineItem,
            thumbnailFilePath: thumbnailFilePath,
          }));
        }

        if (defaultOrderDesign?.buyerDesignId === designId) {
          promises.push(this.updateOrder({
            orderId: designMeta.orderId,
            thumbnailOrder: thumbnailFilePath,
          }));
        }
      } else if (designMeta.publishedVersion == version) {
        console.log(`updated thumbnail of design page ${designId} ${pageId}`);
        promises.push(this.updateDesignMeta({ designId, thumbnailFilePath, skipUpdatedAt: true }));
      }
  
      const res = await Promise.all(promises);
      return res;
    } catch (error) {
      console.error(error);
    }
  }
}
