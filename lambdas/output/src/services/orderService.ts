import {
  Order,
  CustomerUpdateOrderMetaInput,
  DesignOrderStatus,
  ListingDesignType,
  OrderDesignAttributes,
  WorkflowStatus,
  OrderDesignUpdateInput,
} from '@shared/API';
import { isDayOutOfDate } from '@shared/helpers/date';
import OrderApi from '@output/api/orderApi';

enum SupplementaryWorkflowStatus {
  APPROVED_AND_DOWNLOADED = 'APPROVED_AND_DOWNLOADED',
  APPROVED_AND_PARTIALLY_DOWNLOADED = 'APPROVED_AND_PARTIALLY_DOWNLOADED',
  PARTIALLY_APPROVED_AND_PARTIALLY_DOWNLOADED = 'PARTIALLY_APPROVED_AND_PARTIALLY_DOWNLOADED',
  PARTIALLY_APPROVED_AND_DOWNLOADED = 'PARTIALLY_APPROVED_AND_DOWNLOADED',
  NOT_EMAIL = 'NOT_EMAIL',
  UNKNOWN = 'UNKNOWN',
}

type WorkflowStatusTracking = WorkflowStatus | SupplementaryWorkflowStatus;

interface TrackingBuyerAttributes {
  workflowStatus: WorkflowStatusTracking,
  dateTime?: string | null,
}

interface OrderInfo extends Order {
  designs: OrderDesignAttributes[],
  buyerAttributes: string,
}

export class OrderService {
  private static readonly STATUS_LEVEL: Record<DesignOrderStatus, number> = {
    [DesignOrderStatus.INCOMPLETE]: 0,
    [DesignOrderStatus.EXPIRED]: 0,
    [DesignOrderStatus.SAVED]: 1,
    [DesignOrderStatus.APPROVED]: 2,
    [DesignOrderStatus.DOWNLOADED]: 2,
    [DesignOrderStatus.COMPLETE]: 3,
  };

  private static isDownloaded = (design: OrderDesignAttributes) => design.designStatus === DesignOrderStatus.DOWNLOADED;

  private static isApproved = (design: OrderDesignAttributes) => design.designStatus === DesignOrderStatus.APPROVED;

  private static isCustomerDownload = (design: OrderDesignAttributes) => {
    const designPrintOptions = JSON.parse(design.designPrintOptions || '{}');
    return !designPrintOptions.disableDownload;
  };

  private static isDesignerDownload = (design: OrderDesignAttributes) => {
    const designPrintOptions = JSON.parse(design.designPrintOptions || '{}');
    return Boolean(designPrintOptions.disableDownload);
  };

  private static getWorkflowStatusTrackingAttributes = (orderDesignAvailables: OrderDesignAttributes[]) => {
    if (!orderDesignAvailables.length) {
      return undefined;
    }

    const customerDownloads = orderDesignAvailables.filter(design => this.isCustomerDownload(design));
    const designerDownloads = orderDesignAvailables.filter(design => this.isDesignerDownload(design));

    const allDownloaded = customerDownloads.length > 0 ? customerDownloads.every(design => this.isDownloaded(design)) : false;
    const someDownloaded = customerDownloads.length > 0 ? customerDownloads.some(design => this.isDownloaded(design)) : false;

    const allApproved = designerDownloads.length > 0 ? designerDownloads.every(design => this.isApproved(design)) : false;
    const someApproved = designerDownloads.length > 0 ? designerDownloads.some(design => this.isApproved(design)) : false;

    const partialCustomerDownloads = customerDownloads.length > 0 ? customerDownloads.some(item => this.isDownloaded(item))
      && !customerDownloads.every(item => this.isDownloaded(item)) : false;
    const partialDesignerDownloads = designerDownloads.length > 0 ? designerDownloads.some(item => this.isApproved(item))
      && !designerDownloads.every(item => this.isApproved(item)) : false;

    if (orderDesignAvailables.length === 1) {
      if (this.isDownloaded(orderDesignAvailables[0])) {
        return WorkflowStatus.DOWNLOADED;
      }
      if (this.isApproved(orderDesignAvailables[0])) {
        return WorkflowStatus.APPROVED;
      }
    }

    if (allDownloaded && allApproved) {
      return SupplementaryWorkflowStatus.APPROVED_AND_DOWNLOADED;
    }

    if (allApproved && partialCustomerDownloads) {
      return SupplementaryWorkflowStatus.APPROVED_AND_PARTIALLY_DOWNLOADED;
    }

    if (allDownloaded && partialDesignerDownloads) {
      return SupplementaryWorkflowStatus.PARTIALLY_APPROVED_AND_DOWNLOADED;
    }

    if (partialCustomerDownloads && partialDesignerDownloads) {
      return SupplementaryWorkflowStatus.PARTIALLY_APPROVED_AND_PARTIALLY_DOWNLOADED;
    }

    if (orderDesignAvailables.length > 1) {
      if (allDownloaded) {
        return WorkflowStatus.DOWNLOADED;
      }
      if (someDownloaded && !allDownloaded) {
        return WorkflowStatus.PARTIALLY_DOWNLOADED;
      }
      if (allApproved) {
        return WorkflowStatus.APPROVED;
      }
      if (someApproved && !allApproved) {
        return WorkflowStatus.PARTIALLY_APPROVED;
      }
    }

    return undefined;
  }

  private static updateBuyerAttributes = (workflowStatus: WorkflowStatusTracking, buyerAttributes: string) => {
    const COMPLETED_STATUSES = new Set([
      SupplementaryWorkflowStatus.APPROVED_AND_DOWNLOADED,
      SupplementaryWorkflowStatus.APPROVED_AND_PARTIALLY_DOWNLOADED,
      SupplementaryWorkflowStatus.PARTIALLY_APPROVED_AND_PARTIALLY_DOWNLOADED,
      SupplementaryWorkflowStatus.PARTIALLY_APPROVED_AND_DOWNLOADED,
      WorkflowStatus.DOWNLOADED,
      WorkflowStatus.APPROVED,
      WorkflowStatus.PARTIALLY_DOWNLOADED,
      WorkflowStatus.PARTIALLY_APPROVED,
    ]);

    const buyerAttrs = JSON.parse(buyerAttributes);
    const tracking: TrackingBuyerAttributes[] = buyerAttrs.tracking ?? [];
    const trackingIndex = tracking.findIndex(track => COMPLETED_STATUSES.has(track.workflowStatus));

    const newRecord = {
      workflowStatus,
      dateTime: new Date().toISOString(),
    };

    if (trackingIndex >= 0) {
      tracking[trackingIndex] = newRecord;
    } else {
      tracking.push(newRecord);
    }

    return {
      ...buyerAttrs,
      tracking,
    };
  };

  private static updateOrderStatus = async (orderInfo: OrderInfo) => {
    const orderDesignAvailables = orderInfo.designs.filter(design => design.listingDesignType !== ListingDesignType.INSTRUCTIONS);
    const allDesignsExistWorkflowUpdate = orderDesignAvailables.every(design => design.designStatus === DesignOrderStatus.DOWNLOADED);
    const canUpdateOrderStatus = orderInfo.designs.some(design => design.designStatus === DesignOrderStatus.DOWNLOADED);

    let orderStatus: WorkflowStatus | undefined;
    if (allDesignsExistWorkflowUpdate) {
      orderStatus = WorkflowStatus.DOWNLOADED;
    } else if (canUpdateOrderStatus) {
      orderStatus = WorkflowStatus.PARTIALLY_DOWNLOADED;
    }

    if (!orderStatus) {
      return;
    }

    const workflowStatus = this.getWorkflowStatusTrackingAttributes(orderDesignAvailables);
    const customerUpdateOrderMetaInput: CustomerUpdateOrderMetaInput = {
      orderId: orderInfo.orderId,
      workflowStatus: orderStatus,
    };

    if (workflowStatus) {
      const newBuyerAttributes = this.updateBuyerAttributes(workflowStatus, orderInfo.buyerAttributes || '{}');
      const buyerAttributes = JSON.stringify({
        ...newBuyerAttributes,
        customerLastModifiedAt: new Date().toISOString(),
      });
      customerUpdateOrderMetaInput.buyerAttributes = buyerAttributes;
    }
    await OrderApi.customerUpdateOrderMeta(customerUpdateOrderMetaInput);
  }

  public static updateOrderDesign = async (orgId: string, designId: string, orderId?: string | null) => {
    const isEndUserDownload = orgId.startsWith('GE');
    if (!orderId || !isEndUserDownload) {
      return;
    }

    try {
      const orderInfo = await OrderApi.getOrderInfo(orderId) as OrderInfo;
      if (!orderInfo) {
        return;
      }

      const orderDesignIndex = [...orderInfo.designs].findIndex(design => design.buyerDesignId === designId);
      if (orderDesignIndex === -1) {
        return;
      }

      const orderDesign = orderInfo.designs[orderDesignIndex];
      const designStatus = DesignOrderStatus.DOWNLOADED;
      const currentStatus = orderDesign.designStatus ?? DesignOrderStatus.INCOMPLETE;
      const currentStatusLevel = this.STATUS_LEVEL[currentStatus ?? designStatus];

      let canUpdate = false;
      const designUpdateInput: OrderDesignUpdateInput = {
        orderId,
        designId: orderDesign.designId,
        lineItem: orderDesign.lineItem,
        buyerDesignId: orderDesign.buyerDesignId,
      };

      const orderDesignExpired = orderDesign.designStatus === DesignOrderStatus.EXPIRED || isDayOutOfDate(orderDesign.expirationDate);
      if (!orderDesignExpired && currentStatusLevel < this.STATUS_LEVEL[designStatus]) {
        orderDesign.designStatus = designStatus;
        designUpdateInput.designStatus = orderDesign.designStatus;
        canUpdate = true;
      }

      const downloadsAllowed = orderDesign.downloadsAllowed || -1;
      if (downloadsAllowed !== -1) {
        orderDesign.downloadsAllowed = downloadsAllowed - 1;
        designUpdateInput.downloadsAllowed = orderDesign.downloadsAllowed;
        canUpdate = true;
      }

      orderInfo.designs[orderDesignIndex] = orderDesign;

      const promises = [];
      if (canUpdate) {
        promises.push(OrderApi.updateOrderDesign(designUpdateInput));
      }

      if (!orderDesignExpired) {
        promises.push(this.updateOrderStatus(orderInfo));
      }

      await Promise.all(promises);

      return {
        designStatus: orderDesign.designStatus,
        downloadsAllowed: orderDesign.downloadsAllowed,
      };
    } catch (error) {
      console.error(error);
    }
  }
}
