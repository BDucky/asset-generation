/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const fetchOrderLogs = /* GraphQL */ `
  query FetchOrderLogs(
    $orderId: ID!
    $orgId: ID!
    $sortDirection: ModelSortDirection
    $pagination: SearchPaginationInput
  ) {
    fetchOrderLogs(
      orderId: $orderId
      orgId: $orgId
      sortDirection: $sortDirection
      pagination: $pagination
    ) {
      items {
        eventTime
        itemId
        itemType
        eventType
        eventModel
        cognitoUserId
        creatorOrgId
        endUserOrgId
        country
        viewerType
        platform
        userAgent
        message
        status
        role
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const fetchActivityLogs = /* GraphQL */ `
  query FetchActivityLogs(
    $orgId: ID!
    $type: LogEventOrgType!
    $filters: ActivityLogFiltersInput
    $sortDirection: ModelSortDirection
    $pagination: SearchPaginationInput
  ) {
    fetchActivityLogs(
      orgId: $orgId
      type: $type
      filters: $filters
      sortDirection: $sortDirection
      pagination: $pagination
    ) {
      items {
        eventTime
        itemId
        itemType
        eventType
        eventModel
        cognitoUserId
        creatorOrgId
        endUserOrgId
        country
        viewerType
        platform
        userAgent
        message
        status
        role
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const fetchUserActivityLogs = /* GraphQL */ `
  query FetchUserActivityLogs(
    $userId: ID!
    $sortDirection: ModelSortDirection
    $pagination: SearchPaginationInput
  ) {
    fetchUserActivityLogs(
      userId: $userId
      sortDirection: $sortDirection
      pagination: $pagination
    ) {
      items {
        eventTime
        itemId
        itemType
        eventType
        eventModel
        cognitoUserId
        creatorOrgId
        endUserOrgId
        country
        viewerType
        platform
        userAgent
        message
        status
        role
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const supportSearchActivityLogs = /* GraphQL */ `
  query SupportSearchActivityLogs(
    $orgId: ID!
    $sortDirection: ModelSortDirection
    $pagination: SearchPaginationInput
  ) {
    supportSearchActivityLogs(
      orgId: $orgId
      sortDirection: $sortDirection
      pagination: $pagination
    ) {
      items {
        eventTime
        itemId
        itemType
        eventType
        eventModel
        cognitoUserId
        creatorOrgId
        endUserOrgId
        country
        viewerType
        platform
        userAgent
        message
        status
        role
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getAffiliateIframeQueryString = /* GraphQL */ `
  query GetAffiliateIframeQueryString(
    $orgId: String!
    $iframeType: IframeType!
  ) {
    getAffiliateIframeQueryString(orgId: $orgId, iframeType: $iframeType)
  }
`;
export const getStatByCampaignPeriod = /* GraphQL */ `
  query GetStatByCampaignPeriod(
    $utmCampaign: String!
    $utmSource: String!
    $year: String
    $month: String
  ) {
    getStatByCampaignPeriod(
      utmCampaign: $utmCampaign
      utmSource: $utmSource
      year: $year
      month: $month
    ) {
      id
      utmCampaign
      utmSource
      orgId
      affiliateId
      orderId
      listingId
      referenceId
      orderCount
      netOrderSales
      commissionPercentage
      affiliateCommission
      payoutPeriod
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listAffiliateStatsByPeriod = /* GraphQL */ `
  query ListAffiliateStatsByPeriod(
    $utmSource: String!
    $year: String!
    $month: String!
  ) {
    listAffiliateStatsByPeriod(
      utmSource: $utmSource
      year: $year
      month: $month
    ) {
      id
      utmCampaign
      utmSource
      orgId
      affiliateId
      orderId
      listingId
      referenceId
      orderCount
      netOrderSales
      commissionPercentage
      affiliateCommission
      payoutPeriod
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listAffiliateStatsByOrg = /* GraphQL */ `
  query ListAffiliateStatsByOrg(
    $orgId: ID!
    $year: String!
    $month: String!
    $utmSource: String
  ) {
    listAffiliateStatsByOrg(
      orgId: $orgId
      year: $year
      month: $month
      utmSource: $utmSource
    ) {
      id
      utmCampaign
      utmSource
      orgId
      affiliateId
      orderId
      listingId
      referenceId
      orderCount
      netOrderSales
      commissionPercentage
      affiliateCommission
      payoutPeriod
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getAffiliateStatSummary = /* GraphQL */ `
  query GetAffiliateStatSummary($orgId: ID!, $year: String, $month: String) {
    getAffiliateStatSummary(orgId: $orgId, year: $year, month: $month) {
      orgId
      payoutPeriod
      summaryBySource {
        utmSource
        payoutPeriod
        orderCount
        netOrderSales
        affiliateCommission
        __typename
      }
      stats {
        id
        utmCampaign
        utmSource
        orgId
        affiliateId
        orderId
        listingId
        referenceId
        orderCount
        netOrderSales
        commissionPercentage
        affiliateCommission
        payoutPeriod
        createdAt
        updatedAt
        __typename
      }
      __typename
    }
  }
`;
export const getPayeeInfo = /* GraphQL */ `
  query GetPayeeInfo($orgId: String!) {
    getPayeeInfo(orgId: $orgId) {
      tipaltiId
      refCode
      status
      statusReason
      isPayable
      paymentMethodType
      currency
      __typename
    }
  }
`;
export const searchAssets = /* GraphQL */ `
  query SearchAssets(
    $orgId: ID!
    $assetType: AssetType!
    $searchTerms: AssetSearchInput!
    $pagination: SearchPaginationInput
  ) {
    searchAssets(
      orgId: $orgId
      assetType: $assetType
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      itemSets {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getAsset = /* GraphQL */ `
  query GetAsset(
    $assetId: ID!
    $assetType: AssetType!
    $assetSubType: AssetSubType
    $assetVariations: [AssetVariation]
  ) {
    getAsset(
      assetId: $assetId
      assetType: $assetType
      assetSubType: $assetSubType
      assetVariations: $assetVariations
    ) {
      assetId
      assetType
      assetSubType
      assetVariations {
        assetVariation
        filePath
        fileSize
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      thumbnailFilePath
      optimizedFilePath
      watermarkDemo
      filePath
      attributes
      name
      filename
      orgId
      orgIcon
      metadata
      keywords
      description
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getAssetByOrgETag = /* GraphQL */ `
  query GetAssetByOrgETag($eTag: String!, $orgId: ID) {
    getAssetByOrgETag(eTag: $eTag, orgId: $orgId) {
      assetId
      assetType
      assetSubType
      filePath
      thumbnailFilePath
      optimizedFilePath
      watermarkDemo
      attributes
      checksum
      name
      filename
      orgId
      orgIcon
      metadata
      keywords
      description
      migrationVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getAssetByETag = /* GraphQL */ `
  query GetAssetByETag($eTag: String!) {
    getAssetByETag(eTag: $eTag) {
      assetId
      assetType
      assetSubType
      filePath
      thumbnailFilePath
      optimizedFilePath
      watermarkDemo
      attributes
      checksum
      name
      filename
      orgId
      orgIcon
      metadata
      keywords
      description
      migrationVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getAssetByChecksum = /* GraphQL */ `
  query GetAssetByChecksum($checksum: String!, $assetType: AssetType!) {
    getAssetByChecksum(checksum: $checksum, assetType: $assetType) {
      assetId
      assetType
      assetSubType
      filePath
      thumbnailFilePath
      optimizedFilePath
      watermarkDemo
      attributes
      checksum
      name
      filename
      orgId
      orgIcon
      metadata
      keywords
      description
      migrationVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const listAssetsByChecksum = /* GraphQL */ `
  query ListAssetsByChecksum($checksum: String!, $assetType: AssetType!) {
    listAssetsByChecksum(checksum: $checksum, assetType: $assetType) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listAssetsByOrgByType = /* GraphQL */ `
  query ListAssetsByOrgByType(
    $orgId: ID!
    $assetType: AssetType!
    $assetSubType: AssetSubType
    $sortBy: ListAssetSortFields
    $sortDirection: ModelSortDirection
    $filter: ModelAssetFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listAssetsByOrgByType(
      orgId: $orgId
      assetType: $assetType
      assetSubType: $assetSubType
      sortBy: $sortBy
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listAssetsByIds = /* GraphQL */ `
  query ListAssetsByIds(
    $assetIds: [ID]!
    $assetVariation: AssetVariation
    $assetType: AssetType
    $limit: Int
    $nextToken: String
  ) {
    listAssetsByIds(
      assetIds: $assetIds
      assetVariation: $assetVariation
      assetType: $assetType
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listAssetsByDesign = /* GraphQL */ `
  query ListAssetsByDesign(
    $designId: ID!
    $version: ID!
    $assetType: AssetType!
    $limit: Int
    $nextToken: String
  ) {
    listAssetsByDesign(
      designId: $designId
      version: $version
      assetType: $assetType
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listCustomerAssetsByDesign = /* GraphQL */ `
  query ListCustomerAssetsByDesign(
    $designId: ID!
    $version: ID!
    $assetType: AssetType!
    $limit: Int
    $nextToken: String
  ) {
    listCustomerAssetsByDesign(
      designId: $designId
      version: $version
      assetType: $assetType
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listAssetsByDemoDesign = /* GraphQL */ `
  query ListAssetsByDemoDesign(
    $designId: ID!
    $assetType: AssetType!
    $limit: Int
    $nextToken: String
  ) {
    listAssetsByDemoDesign(
      designId: $designId
      assetType: $assetType
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        assetId
        assetType
        assetSubType
        filePath
        thumbnailFilePath
        optimizedFilePath
        watermarkDemo
        attributes
        checksum
        name
        filename
        orgId
        orgIcon
        metadata
        keywords
        description
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listInvoices = /* GraphQL */ `
  query ListInvoices($orgId: String!, $pageNum: Int) {
    listInvoices(orgId: $orgId, pageNum: $pageNum) {
      items {
        invoiceId
        invoiceNumber
        invoicePdfUrl
        billingDate
        dueDate
        amount
        balance
        status
        __typename
      }
      __typename
    }
  }
`;
export const listSubscriptions = /* GraphQL */ `
  query ListSubscriptions($orgId: String!, $status: SubscriptionStatus) {
    listSubscriptions(orgId: $orgId, status: $status) {
      items {
        subscriptionId
        customerId
        status
        autoRenew
        cancellationDate
        currentTermStartDate
        currentTermEndDate
        serviceStartDate
        contractEffectiveDate
        contractTerm
        renewalTerm
        createdDate
        updatedDate
        freeTrialEndDate
        plans {
          planId
          planName
          planType
          description
          productId
          productName
          chargeName
          billingPeriod
          billingDay
          billingScheduleId
          revenueScheduleId
          subscriptionLineId
          currentPeriodStartDate
          currentPeriodEndDate
          lastChargeDate
          pricePerPeriod
          __typename
        }
        __typename
      }
      __typename
    }
  }
`;
export const getBillingCustomer = /* GraphQL */ `
  query GetBillingCustomer($orgId: String!) {
    getBillingCustomer(orgId: $orgId) {
      customerId
      name
      accountStatus
      balance
      currency
      paymentGatewayId
      lastInvoicedDate
      billingCycleDay
      freeTrialEndDate
      payNowUrl
      __typename
    }
  }
`;
export const getBillingSchedule = /* GraphQL */ `
  query GetBillingSchedule($billingScheduleId: String!) {
    getBillingSchedule(billingScheduleId: $billingScheduleId) {
      billingScheduleId
      productId
      startDate
      endDate
      scheduleLines {
        billId
        description
        chargeReadyDate
        startDate
        endDate
        unitPrice
        quantity
        amount
        invoiced
        __typename
      }
      __typename
    }
  }
`;
export const getPlan = /* GraphQL */ `
  query GetPlan($planId: String!) {
    getPlan(planId: $planId) {
      planId
      name
      status
      corjlPlanStatus
      description
      planType
      recurringChargeId
      recurringChargeName
      recurringChargeProductId
      recurringChargeBillingPeriod
      recurringChargeListPrice
      usageChargeId
      usageChargeName
      usageChargeProductId
      usageChargeBillingPeriod
      usageChargeListPrice
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listActivePlans = /* GraphQL */ `
  query ListActivePlans($planType: PlanType, $currentPlanId: String) {
    listActivePlans(planType: $planType, currentPlanId: $currentPlanId) {
      items {
        planId
        name
        status
        corjlPlanStatus
        description
        planType
        recurringChargeId
        recurringChargeName
        recurringChargeProductId
        recurringChargeBillingPeriod
        recurringChargeListPrice
        usageChargeId
        usageChargeName
        usageChargeProductId
        usageChargeBillingPeriod
        usageChargeListPrice
        createdAt
        updatedAt
        __typename
      }
      __typename
    }
  }
`;
export const listPrepaidPlans = /* GraphQL */ `
  query ListPrepaidPlans($planName: PlanName!) {
    listPrepaidPlans(planName: $planName) {
      quantity
      unitPriceInCents
      basePriceInCents
      saleUpfrontCost
      baseUpfrontCost
      savings
      __typename
    }
  }
`;
export const listPaymentMethods = /* GraphQL */ `
  query ListPaymentMethods($orgId: String!) {
    listPaymentMethods(orgId: $orgId) {
      items {
        paymentMethodId
        paymentType
        type
        accountNumber
        accountHolderName
        paymentGatewayId
        expiry
        default
        __typename
      }
      __typename
    }
  }
`;
export const getPaymentMethod = /* GraphQL */ `
  query GetPaymentMethod($orgId: String!, $paymentMethodId: String!) {
    getPaymentMethod(orgId: $orgId, paymentMethodId: $paymentMethodId) {
      paymentMethodId
      paymentType
      type
      accountNumber
      accountHolderName
      paymentGatewayId
      expiry
      default
      __typename
    }
  }
`;
export const listUpcomingUsageCharges = /* GraphQL */ `
  query ListUpcomingUsageCharges($orgId: String!, $pageNum: Int) {
    listUpcomingUsageCharges(orgId: $orgId, pageNum: $pageNum) {
      items {
        usageId
        date
        description
        chargeAmount
        quantity
        runningTotal
        __typename
      }
      __typename
    }
  }
`;
export const previewSubscriptionChange = /* GraphQL */ `
  query PreviewSubscriptionChange($orgId: String!, $newPlanId: String!) {
    previewSubscriptionChange(orgId: $orgId, newPlanId: $newPlanId) {
      newPlan {
        planName
        recurringPrice
        usagePrice
        billingPeriod
        __typename
      }
      previousPlan {
        planName
        recurringPrice
        usagePrice
        billingPeriod
        __typename
      }
      changeEffectiveDate
      proratedCredit
      proratedCharge
      totalAmountDueToday
      __typename
    }
  }
`;
export const listAddressesByOrg = /* GraphQL */ `
  query ListAddressesByOrg($orgId: String!) {
    listAddressesByOrg(orgId: $orgId) {
      id
      userId
      cognitoUserId
      orgId
      streetAddress
      streetAddress2
      city
      stateOrProvince
      postalCode
      country
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getCartById = /* GraphQL */ `
  query GetCartById($cartId: ID!) {
    getCartById(cartId: $cartId) {
      cartId
      status
      buyerOrgId
      buyerEmail
      userId
      cognitoUserId
      sessionID
      items {
        cartId
        cartItemId
        designId
        designerOrgId
        designerEmail
        itemThumbnail
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        orderId
        quantity
        internalSku
        duplex
        partner
        envelopeSku
        createdAt
        updatedAt
        __typename
      }
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      fulfillmentMetaId
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getCartByUserId = /* GraphQL */ `
  query GetCartByUserId($userId: ID!, $status: CartStatus) {
    getCartByUserId(userId: $userId, status: $status) {
      cartId
      status
      buyerOrgId
      buyerEmail
      userId
      cognitoUserId
      sessionID
      items {
        cartId
        cartItemId
        designId
        designerOrgId
        designerEmail
        itemThumbnail
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        orderId
        quantity
        internalSku
        duplex
        partner
        envelopeSku
        createdAt
        updatedAt
        __typename
      }
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      fulfillmentMetaId
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getCartBySessionId = /* GraphQL */ `
  query GetCartBySessionId($sessionId: ID!) {
    getCartBySessionId(sessionId: $sessionId) {
      cartId
      status
      buyerOrgId
      buyerEmail
      userId
      cognitoUserId
      sessionID
      items {
        cartId
        cartItemId
        designId
        designerOrgId
        designerEmail
        itemThumbnail
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        orderId
        quantity
        internalSku
        duplex
        partner
        envelopeSku
        createdAt
        updatedAt
        __typename
      }
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      fulfillmentMetaId
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getCartForCurrentUser = /* GraphQL */ `
  query GetCartForCurrentUser {
    getCartForCurrentUser {
      cartId
      status
      buyerOrgId
      buyerEmail
      userId
      cognitoUserId
      sessionID
      items {
        cartId
        cartItemId
        designId
        designerOrgId
        designerEmail
        itemThumbnail
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        orderId
        quantity
        internalSku
        duplex
        partner
        envelopeSku
        createdAt
        updatedAt
        __typename
      }
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      fulfillmentMetaId
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listProductTypes = /* GraphQL */ `
  query ListProductTypes {
    listProductTypes {
      productTypeId
      productType
      name
      description
      filterLabelInt1
      filterLabelInt2
      filterLabelDecimal1
      filterLabelText1
      attributes {
        attributeName
        attributeValues
        __typename
      }
      __typename
    }
  }
`;
export const getProductType = /* GraphQL */ `
  query GetProductType($productCategory: ProductCategory!) {
    getProductType(productCategory: $productCategory) {
      productTypeId
      productType
      name
      description
      filterLabelInt1
      filterLabelInt2
      filterLabelDecimal1
      filterLabelText1
      attributes {
        attributeName
        attributeValues
        __typename
      }
      __typename
    }
  }
`;
export const listPricingTiersBySkuId = /* GraphQL */ `
  query ListPricingTiersBySkuId($skuId: Int!, $quantity: Int) {
    listPricingTiersBySkuId(skuId: $skuId, quantity: $quantity) {
      pricingTierId
      skuId
      internalSku
      quantityMin
      quantityMax
      retailPriceInCents
      wholesalePriceInCents
      __typename
    }
  }
`;
export const getSkuById = /* GraphQL */ `
  query GetSkuById($skuId: Int!) {
    getSkuById(skuId: $skuId) {
      skuId
      productName
      vendorName
      vendorSku
      pricingType
      internalSku
      retailPriceInCents
      costInCents
      wholesalePriceInCents
      pricingTiers {
        pricingTierId
        skuId
        internalSku
        quantityMin
        quantityMax
        retailPriceInCents
        wholesalePriceInCents
        __typename
      }
      attributes {
        name
        value
        __typename
      }
      relatedItems {
        skuId
        productName
        vendorName
        vendorSku
        pricingType
        internalSku
        retailPriceInCents
        costInCents
        wholesalePriceInCents
        stock
        __typename
      }
      stock
      __typename
    }
  }
`;
export const getSku = /* GraphQL */ `
  query GetSku($internalSku: String!) {
    getSku(internalSku: $internalSku) {
      internalSku
      vendorId
      productName
      pricingType
      retailPriceInCents
      minQuantity
      __typename
    }
  }
`;
export const listSkusByCriteria = /* GraphQL */ `
  query ListSkusByCriteria(
    $productCategory: ProductCategory!
    $field1: String!
    $field2: String
    $field3: String
  ) {
    listSkusByCriteria(
      productCategory: $productCategory
      field1: $field1
      field2: $field2
      field3: $field3
    ) {
      internalSku
      vendorId
      productName
      pricingType
      retailPriceInCents
      minQuantity
      __typename
    }
  }
`;
export const listRelatedSkus = /* GraphQL */ `
  query ListRelatedSkus($internalSku: String!) {
    listRelatedSkus(internalSku: $internalSku) {
      internalSku
      vendorId
      productName
      pricingType
      retailPriceInCents
      minQuantity
      __typename
    }
  }
`;
export const listPricingTiersBySku = /* GraphQL */ `
  query ListPricingTiersBySku($internalSku: String!, $quantity: Int) {
    listPricingTiersBySku(internalSku: $internalSku, quantity: $quantity) {
      pricingTierId
      skuId
      internalSku
      quantityMin
      quantityMax
      retailPriceInCents
      wholesalePriceInCents
      __typename
    }
  }
`;
export const searchDesigns = /* GraphQL */ `
  query SearchDesigns(
    $orgId: ID!
    $designType: DesignType
    $searchTerms: DesignSearchInput!
    $pagination: SearchPaginationInput
  ) {
    searchDesigns(
      orgId: $orgId
      designType: $designType
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        designId
        designName
        description
        metaDescription
        designType
        editorType
        legacyId
        orderId
        draftVersion
        publishedVersion
        publishedEditorType
        thumbnailFilePath
        orgId
        sellerOrgId
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      itemSets {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getDesign = /* GraphQL */ `
  query GetDesign(
    $designId: ID!
    $designVersionType: DesignVersionType!
    $pageId: Int
    $version: Int
  ) {
    getDesign(
      designId: $designId
      designVersionType: $designVersionType
      pageId: $pageId
      version: $version
    ) {
      designDetails {
        designId
        version
        pageCount
        designName
        designType
        pageMap {
          pageId
          pageThumbnailFilePath
          name
          primary
          __typename
        }
        pixelsPerUnit
        displayUnit
        pixelDensityUnit
        defaultPageRows
        defaultPageColumns
        defaultPageHeight
        defaultPageWidth
        defaultPageBleed
        defaultDisplayPageBleed
        defaultSectionHeight
        defaultSectionWidth
        editorType
        editorVersion
        payload
        customerBackgrounds
        customerFonts
        customerGraphics
        customerShapes
        designFonts
        designGraphics
        orgId
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      designPage {
        pageId
        pageRows
        pageColumns
        pageHeight
        pageWidth
        pageBleed
        displayPageBleed
        sectionHeight
        sectionWidth
        customThumbnail
        pageThumbnailFilePath
        payload
        createdAt
        updatedAt
        expirationTime
        pageSections {
          section
          payload
          lastModifiedToken
          createdAt
          updatedAt
          expirationTime
          __typename
        }
        __typename
      }
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getDesignMeta = /* GraphQL */ `
  query GetDesignMeta($designId: ID!) {
    getDesignMeta(designId: $designId) {
      designId
      designName
      description
      metaDescription
      designType
      editorType
      legacyId
      orderId
      draftVersion
      publishedVersion
      publishedEditorType
      thumbnailFilePath
      orgId
      sellerOrgId
      migrationVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getDesignDetails = /* GraphQL */ `
  query GetDesignDetails($designId: ID!, $version: Int!) {
    getDesignDetails(designId: $designId, version: $version) {
      designId
      version
      pageCount
      designName
      designType
      pageMap {
        pageId
        pageThumbnailFilePath
        name
        primary
        __typename
      }
      pixelsPerUnit
      displayUnit
      pixelDensityUnit
      defaultPageRows
      defaultPageColumns
      defaultPageHeight
      defaultPageWidth
      defaultPageBleed
      defaultDisplayPageBleed
      defaultSectionHeight
      defaultSectionWidth
      editorType
      editorVersion
      payload
      customerBackgrounds
      customerFonts
      customerGraphics
      customerShapes
      designFonts
      designGraphics
      orgId
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getDesignPage = /* GraphQL */ `
  query GetDesignPage($designId: ID!, $pageId: Int!, $version: Int!) {
    getDesignPage(designId: $designId, pageId: $pageId, version: $version) {
      pageId
      pageRows
      pageColumns
      pageHeight
      pageWidth
      pageBleed
      displayPageBleed
      sectionHeight
      sectionWidth
      customThumbnail
      pageThumbnailFilePath
      payload
      createdAt
      updatedAt
      expirationTime
      pageSections {
        section
        payload
        lastModifiedToken
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      __typename
    }
  }
`;
export const listDesignsByOrg = /* GraphQL */ `
  query ListDesignsByOrg(
    $orgId: ID!
    $designType: DesignType!
    $sortBy: DesignSortFields
    $sortDirection: ModelSortDirection
    $filter: ModelDesignFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listDesignsByOrg(
      orgId: $orgId
      designType: $designType
      sortBy: $sortBy
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        designId
        designName
        description
        metaDescription
        designType
        editorType
        legacyId
        orderId
        draftVersion
        publishedVersion
        publishedEditorType
        thumbnailFilePath
        orgId
        sellerOrgId
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listDesignsByAsset = /* GraphQL */ `
  query ListDesignsByAsset(
    $assetId: ID!
    $assetType: AssetType!
    $orgId: ID
    $sortDirection: ModelSortDirection
    $filter: ModelDesignFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listDesignsByAsset(
      assetId: $assetId
      assetType: $assetType
      orgId: $orgId
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        designId
        designName
        description
        metaDescription
        designType
        editorType
        legacyId
        orderId
        draftVersion
        publishedVersion
        publishedEditorType
        thumbnailFilePath
        orgId
        sellerOrgId
        migrationVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listActiveEntitlementsByOrgByFeature = /* GraphQL */ `
  query ListActiveEntitlementsByOrgByFeature(
    $orgId: ID!
    $entitlementFeature: EntitlementFeature!
  ) {
    listActiveEntitlementsByOrgByFeature(
      orgId: $orgId
      entitlementFeature: $entitlementFeature
    ) {
      entitlementInstanceId
      orgId
      entitlementFeature
      entitlementTerm
      entitlementStatus
      includedQuantity
      usedQuantity
      startDate
      endDate
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listEntitlementsByOrg = /* GraphQL */ `
  query ListEntitlementsByOrg(
    $orgId: ID!
    $entitlementStatus: EntitlementStatus!
  ) {
    listEntitlementsByOrg(
      orgId: $orgId
      entitlementStatus: $entitlementStatus
    ) {
      entitlementInstanceId
      orgId
      entitlementFeature
      entitlementTerm
      entitlementStatus
      includedQuantity
      usedQuantity
      startDate
      endDate
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getFulfillmentMeta = /* GraphQL */ `
  query GetFulfillmentMeta($fulfillmentId: ID!) {
    getFulfillmentMeta(fulfillmentId: $fulfillmentId) {
      fulfillmentId
      cartId
      status
      buyerOrgId
      buyerEmail
      cognitoUserId
      userId
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      expectedShipDate
      trackingNumber
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getFulfillmentOrder = /* GraphQL */ `
  query GetFulfillmentOrder($fulfillmentId: ID!) {
    getFulfillmentOrder(fulfillmentId: $fulfillmentId) {
      fulfillmentId
      cartId
      fulfillmentItems {
        fulfillmentId
        outputId
        designId
        designerOrgId
        designerEmail
        itemThumbnail
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        orderId
        quantity
        internalSku
        envelopeSku
        duplex
        partner
        lineItem
        createdAt
        updatedAt
        __typename
      }
      status
      buyerOrgId
      buyerEmail
      cognitoUserId
      shippingMethod
      shippingAddressee
      shippingCompany
      shippingAddress1
      shippingAddress2
      shippingCity
      shippingState
      shippingPostalCode
      shippingCountryCode
      expectedShipDate
      trackingNumber
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getIntegrationMeta = /* GraphQL */ `
  query GetIntegrationMeta($integrationId: ID!) {
    getIntegrationMeta(integrationId: $integrationId) {
      integrationId
      orgId
      batch
      source
      type
      status
      integrationUserId
      credentials
      attributes
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const listIntegrationsByOrg = /* GraphQL */ `
  query ListIntegrationsByOrg(
    $orgId: ID!
    $source: IntegrationSource
    $filter: ModelIntegrationFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listIntegrationsByOrg(
      orgId: $orgId
      source: $source
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        integrationId
        orgId
        batch
        source
        type
        status
        integrationUserId
        credentials
        attributes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const fetchNextIntegrationBatch = /* GraphQL */ `
  query FetchNextIntegrationBatch(
    $source: IntegrationSource!
    $status: IntegrationStatus!
    $batch: Int
    $limit: Int
    $nextToken: String
  ) {
    fetchNextIntegrationBatch(
      source: $source
      status: $status
      batch: $batch
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        integrationId
        orgId
        batch
        source
        type
        status
        integrationUserId
        credentials
        attributes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const searchItemSets = /* GraphQL */ `
  query SearchItemSets(
    $orgId: ID!
    $itemType: ItemType!
    $setType: SetType!
    $searchTerms: ItemSetSearchInput!
    $pagination: SearchPaginationInput
  ) {
    searchItemSets(
      orgId: $orgId
      itemType: $itemType
      setType: $setType
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const listItemSetsByOrg = /* GraphQL */ `
  query ListItemSetsByOrg(
    $itemType: ItemType!
    $setType: SetType!
    $orgId: ID!
    $parentId: ID
    $limit: Int
    $nextToken: String
  ) {
    listItemSetsByOrg(
      itemType: $itemType
      setType: $setType
      orgId: $orgId
      parentId: $parentId
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listSetsByItem = /* GraphQL */ `
  query ListSetsByItem(
    $itemId: ID!
    $itemType: ItemType!
    $setType: [SetType!]!
    $orgId: ID
    $limit: Int
    $nextToken: String
  ) {
    listSetsByItem(
      itemId: $itemId
      itemType: $itemType
      setType: $setType
      orgId: $orgId
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listSetsBySetType = /* GraphQL */ `
  query ListSetsBySetType(
    $setType: SetType!
    $setTypeId: ID!
    $setTypeVersion: Int
    $limit: Int
    $nextToken: String
  ) {
    listSetsBySetType(
      setType: $setType
      setTypeId: $setTypeId
      setTypeVersion: $setTypeVersion
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        setId
        itemType
        setType
        setTypeId
        setTypeVersion
        itemCount
        name
        parentId
        orgId
        migrationVersion
        hasChildren
        updatedAt
        createdAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listItemsBySetType = /* GraphQL */ `
  query ListItemsBySetType(
    $setTypeId: ID!
    $setType: SetType!
    $itemType: ItemType!
    $setTypeVersion: Int
    $limit: Int
    $nextToken: String
  ) {
    listItemsBySetType(
      setTypeId: $setTypeId
      setType: $setType
      itemType: $itemType
      setTypeVersion: $setTypeVersion
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        ... on AssetMeta {
          assetId
          assetType
          assetSubType
          filePath
          thumbnailFilePath
          optimizedFilePath
          watermarkDemo
          attributes
          checksum
          name
          filename
          orgId
          orgIcon
          metadata
          keywords
          description
          migrationVersion
          createdAt
          updatedAt
          expirationTime
        }
        ... on DesignMeta {
          designId
          designName
          description
          metaDescription
          designType
          editorType
          legacyId
          orderId
          draftVersion
          publishedVersion
          publishedEditorType
          thumbnailFilePath
          orgId
          sellerOrgId
          migrationVersion
          createdAt
          updatedAt
          expirationTime
        }
        ... on ListingMeta {
          listingId
          name
          description
          metaDescription
          orgId
          publishedVersion
          legacyListingId
          draftVersion
          orderCount
          migrationVersion
          integrationSources
          listingThumbnail
          createdAt
          updatedAt
          expirationTime
        }
        ... on ItemSetMeta {
          setId
          itemType
          setType
          setTypeId
          setTypeVersion
          itemCount
          name
          parentId
          orgId
          migrationVersion
          hasChildren
          updatedAt
          createdAt
          expirationTime
        }
        ... on Plugin {
          pluginId
          name
          slug
          briefDescription
          previewImage
          pluginStatus
          minVersion
          maxVersion
          createdAt
          updatedAt
          expirationTime
        }
      }
      nextToken
      __typename
    }
  }
`;
export const listItemsBySet = /* GraphQL */ `
  query ListItemsBySet(
    $setId: ID!
    $setType: SetType!
    $itemType: ItemType!
    $orgId: ID
    $limit: Int
    $sortBy: ListItemItemsSetSortFields
    $sortDirection: ModelSortDirection
    $nextToken: String
  ) {
    listItemsBySet(
      setId: $setId
      setType: $setType
      itemType: $itemType
      orgId: $orgId
      limit: $limit
      sortBy: $sortBy
      sortDirection: $sortDirection
      nextToken: $nextToken
    ) {
      items {
        ... on AssetMeta {
          assetId
          assetType
          assetSubType
          filePath
          thumbnailFilePath
          optimizedFilePath
          watermarkDemo
          attributes
          checksum
          name
          filename
          orgId
          orgIcon
          metadata
          keywords
          description
          migrationVersion
          createdAt
          updatedAt
          expirationTime
        }
        ... on DesignMeta {
          designId
          designName
          description
          metaDescription
          designType
          editorType
          legacyId
          orderId
          draftVersion
          publishedVersion
          publishedEditorType
          thumbnailFilePath
          orgId
          sellerOrgId
          migrationVersion
          createdAt
          updatedAt
          expirationTime
        }
        ... on ListingMeta {
          listingId
          name
          description
          metaDescription
          orgId
          publishedVersion
          legacyListingId
          draftVersion
          orderCount
          migrationVersion
          integrationSources
          listingThumbnail
          createdAt
          updatedAt
          expirationTime
        }
        ... on ItemSetMeta {
          setId
          itemType
          setType
          setTypeId
          setTypeVersion
          itemCount
          name
          parentId
          orgId
          migrationVersion
          hasChildren
          updatedAt
          createdAt
          expirationTime
        }
        ... on Plugin {
          pluginId
          name
          slug
          briefDescription
          previewImage
          pluginStatus
          minVersion
          maxVersion
          createdAt
          updatedAt
          expirationTime
        }
      }
      nextToken
      __typename
    }
  }
`;
export const getItemSetMeta = /* GraphQL */ `
  query GetItemSetMeta(
    $setId: ID!
    $itemType: ItemType!
    $setType: SetType!
    $orgId: ID
  ) {
    getItemSetMeta(
      setId: $setId
      itemType: $itemType
      setType: $setType
      orgId: $orgId
    ) {
      setId
      itemType
      setType
      setTypeId
      setTypeVersion
      itemCount
      name
      parentId
      orgId
      migrationVersion
      hasChildren
      updatedAt
      createdAt
      expirationTime
      __typename
    }
  }
`;
export const searchListings = /* GraphQL */ `
  query SearchListings(
    $orgId: ID!
    $searchTerms: ListingSearchInput!
    $pagination: SearchPaginationInput
  ) {
    searchListings(
      orgId: $orgId
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        listingId
        name
        description
        metaDescription
        orgId
        publishedVersion
        legacyListingId
        draftVersion
        orderCount
        migrationVersion
        integrationSources
        listingThumbnail
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      itemSets
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getListing = /* GraphQL */ `
  query GetListing(
    $listingId: ID!
    $listingVersionType: ListingVersionType!
    $version: Int
  ) {
    getListing(
      listingId: $listingId
      listingVersionType: $listingVersionType
      version: $version
    ) {
      listingId
      version
      orgId
      name
      attributes
      defaultMaxDownloads
      defaultExpireDays
      orderCount
      integrations {
        listingId
        sourceListingId
        source
        integrationId
        integrationAttributes
        demoKey
        __typename
      }
      designMap
      designs {
        listingId
        designId
        orgId
        designName
        designPrintOptions
        designListingAttributes
        designType
        maxDownloads
        expireDays
        listingDesignType
        excludeFromUsage
        designThumbnail
        createdAt
        updatedAt
        __typename
      }
      designCount
      listingThumbnail
      migrationVersion
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const getListingByDemoKey = /* GraphQL */ `
  query GetListingByDemoKey($demoKey: String!) {
    getListingByDemoKey(demoKey: $demoKey) {
      listingId
      version
      orgId
      name
      attributes
      defaultMaxDownloads
      defaultExpireDays
      orderCount
      integrations {
        listingId
        sourceListingId
        source
        integrationId
        integrationAttributes
        demoKey
        __typename
      }
      designMap
      designs {
        listingId
        designId
        orgId
        designName
        designPrintOptions
        designListingAttributes
        designType
        maxDownloads
        expireDays
        listingDesignType
        excludeFromUsage
        designThumbnail
        createdAt
        updatedAt
        __typename
      }
      designCount
      listingThumbnail
      migrationVersion
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const isVersion2DemoKey = /* GraphQL */ `
  query IsVersion2DemoKey($demoKey: String!) {
    isVersion2DemoKey(demoKey: $demoKey)
  }
`;
export const getListingByIntegrationSourceListingId = /* GraphQL */ `
  query GetListingByIntegrationSourceListingId(
    $sourceListingId: ID!
    $source: IntegrationSource!
    $integrationId: ID
  ) {
    getListingByIntegrationSourceListingId(
      sourceListingId: $sourceListingId
      source: $source
      integrationId: $integrationId
    ) {
      listingId
      name
      description
      metaDescription
      orgId
      publishedVersion
      legacyListingId
      draftVersion
      orderCount
      migrationVersion
      integrationSources
      listingThumbnail
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const listListingsByIntegrationSourceListingId = /* GraphQL */ `
  query ListListingsByIntegrationSourceListingId(
    $sourceListingId: ID!
    $source: IntegrationSource!
    $integrationId: ID
  ) {
    listListingsByIntegrationSourceListingId(
      sourceListingId: $sourceListingId
      source: $source
      integrationId: $integrationId
    ) {
      items {
        listingId
        sourceListingId
        source
        integrationId
        integrationAttributes
        demoKey
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listListingsByDesign = /* GraphQL */ `
  query ListListingsByDesign($designId: ID!) {
    listListingsByDesign(designId: $designId) {
      items {
        listingId
        name
        description
        metaDescription
        orgId
        publishedVersion
        legacyListingId
        draftVersion
        orderCount
        migrationVersion
        integrationSources
        listingThumbnail
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listListingsByOrg = /* GraphQL */ `
  query ListListingsByOrg(
    $orgId: ID!
    $sortBy: ListingSortFields
    $sortDirection: ModelSortDirection
    $filter: ModelListingFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listListingsByOrg(
      orgId: $orgId
      sortBy: $sortBy
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        listingId
        name
        description
        metaDescription
        orgId
        publishedVersion
        legacyListingId
        draftVersion
        orderCount
        migrationVersion
        integrationSources
        listingThumbnail
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const _emptyQuery = /* GraphQL */ `
  query _emptyQuery {
    _emptyQuery
  }
`;
export const getOrder = /* GraphQL */ `
  query GetOrder($orderId: ID!) {
    getOrder(orderId: $orderId) {
      orderId
      parentOrderId
      buyerAttributes
      buyerEmail
      buyerOrgId
      buyerId
      orderCost
      contactEmail
      orderType
      orderName
      customerOrderName
      invoiceId
      usageId
      listings {
        listingId
        lineItem
        listingName
        listingOrderData
        isComplete
        expirationDate
        __typename
      }
      designs {
        designId
        designVersion
        listingId
        lineItem
        sortIndex
        buyerDesignId
        designStatus
        designListingAttributes
        designPrintOptions
        designType
        designName
        thumbnailFilePath
        downloadsAllowed
        downloadsUsed
        expirationDate
        listingDesignType
        __typename
      }
      orgId
      orderClaimCode
      designerClaimCode
      legacyOrderId
      source
      sourceAttributes
      sourceOrderId
      ordersAllowed
      ordersUsed
      billingStatus
      billedQuantity
      usageCharge
      usageChargeAmount
      status
      inventoryStatus
      importPending
      logsImported
      exportComplete
      workflowStatus
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const validateOrderEmail = /* GraphQL */ `
  query ValidateOrderEmail($orderClaimCode: ID!, $emailAddress: String!) {
    validateOrderEmail(
      orderClaimCode: $orderClaimCode
      emailAddress: $emailAddress
    )
  }
`;
export const getOrderBySourceOrderId = /* GraphQL */ `
  query GetOrderBySourceOrderId(
    $source: OrderSource!
    $sourceOrderId: ID!
    $buyerEmail: String
  ) {
    getOrderBySourceOrderId(
      source: $source
      sourceOrderId: $sourceOrderId
      buyerEmail: $buyerEmail
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getOrderByClaimCode = /* GraphQL */ `
  query GetOrderByClaimCode($claimCode: String!) {
    getOrderByClaimCode(claimCode: $claimCode) {
      orderId
      parentOrderId
      buyerAttributes
      buyerEmail
      buyerOrgId
      buyerId
      contactEmail
      orderType
      orderName
      customerOrderName
      customerAttributes
      invoiceId
      usageId
      orgId
      legacyLink
      source
      sourceAttributes
      orderClaimCode
      sourceOrderId
      ordersAllowed
      ordersUsed
      billingQuantity
      billedQuantity
      usageCharge
      usageChargeAmount
      billingStatus
      status
      inventoryStatus
      migrationVersion
      workflowStatus
      importPending
      logsImported
      exportComplete
      createdAt
      updatedAt
      thumbnailOrder
      __typename
    }
  }
`;
export const getOrderByLegacyLink = /* GraphQL */ `
  query GetOrderByLegacyLink($legacyLink: String) {
    getOrderByLegacyLink(legacyLink: $legacyLink) {
      orderId
      parentOrderId
      buyerAttributes
      buyerEmail
      buyerOrgId
      buyerId
      contactEmail
      orderType
      orderName
      customerOrderName
      customerAttributes
      invoiceId
      usageId
      orgId
      legacyLink
      source
      sourceAttributes
      orderClaimCode
      sourceOrderId
      ordersAllowed
      ordersUsed
      billingQuantity
      billedQuantity
      usageCharge
      usageChargeAmount
      billingStatus
      status
      inventoryStatus
      migrationVersion
      workflowStatus
      importPending
      logsImported
      exportComplete
      createdAt
      updatedAt
      thumbnailOrder
      __typename
    }
  }
`;
export const getOrderByCorjl1OrderId = /* GraphQL */ `
  query GetOrderByCorjl1OrderId($corjl1OrderId: String) {
    getOrderByCorjl1OrderId(corjl1OrderId: $corjl1OrderId) {
      orderId
      parentOrderId
      buyerAttributes
      buyerEmail
      buyerOrgId
      buyerId
      contactEmail
      orderType
      orderName
      customerOrderName
      customerAttributes
      invoiceId
      usageId
      orgId
      legacyLink
      source
      sourceAttributes
      orderClaimCode
      sourceOrderId
      ordersAllowed
      ordersUsed
      billingQuantity
      billedQuantity
      usageCharge
      usageChargeAmount
      billingStatus
      status
      inventoryStatus
      migrationVersion
      workflowStatus
      importPending
      logsImported
      exportComplete
      createdAt
      updatedAt
      thumbnailOrder
      __typename
    }
  }
`;
export const getOrderLineItem = /* GraphQL */ `
  query GetOrderLineItem(
    $emailAddress: String!
    $limit: Int
    $nextToken: String
  ) {
    getOrderLineItem(
      emailAddress: $emailAddress
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrdersByEmail = /* GraphQL */ `
  query ListOrdersByEmail(
    $emailAddress: String!
    $sortDirection: ModelSortDirection
    $limit: Int
    $nextToken: String
  ) {
    listOrdersByEmail(
      emailAddress: $emailAddress
      sortDirection: $sortDirection
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listPrepaidOrders = /* GraphQL */ `
  query ListPrepaidOrders(
    $entitlementInstanceId: ID!
    $sortDirection: ModelSortDirection
    $limit: Int
    $nextToken: String
  ) {
    listPrepaidOrders(
      entitlementInstanceId: $entitlementInstanceId
      sortDirection: $sortDirection
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrdersByBuyerOrgId = /* GraphQL */ `
  query ListOrdersByBuyerOrgId(
    $buyerOrgId: ID!
    $sortDirection: ModelSortDirection
    $filter: ModelOrderFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listOrdersByBuyerOrgId(
      buyerOrgId: $buyerOrgId
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listUnclaimedOrdersByBuyerOrgId = /* GraphQL */ `
  query ListUnclaimedOrdersByBuyerOrgId(
    $buyerOrgId: ID!
    $sortDirection: ModelSortDirection
    $filter: ModelOrderFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listUnclaimedOrdersByBuyerOrgId(
      buyerOrgId: $buyerOrgId
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrdersByOrg = /* GraphQL */ `
  query ListOrdersByOrg(
    $orgId: ID!
    $year: String!
    $month: String!
    $sortDirection: ModelSortDirection
    $filter: ModelOrderFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listOrdersByOrg(
      orgId: $orgId
      year: $year
      month: $month
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listPreOrdersByOrg = /* GraphQL */ `
  query ListPreOrdersByOrg(
    $orgId: ID!
    $inventoryStatus: InventoryStatus!
    $sortDirection: ModelSortDirection
    $filter: ModelOrderFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listPreOrdersByOrg(
      orgId: $orgId
      inventoryStatus: $inventoryStatus
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrdersByStatus = /* GraphQL */ `
  query ListOrdersByStatus(
    $year: String!
    $month: String!
    $day: String!
    $billingStatus: OrderBillingStatus!
    $limit: Int
    $nextToken: String
  ) {
    listOrdersByStatus(
      year: $year
      month: $month
      day: $day
      billingStatus: $billingStatus
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrdersByPreOrderId = /* GraphQL */ `
  query ListOrdersByPreOrderId(
    $orderId: ID!
    $billingStatus: OrderBillingStatus!
    $limit: Int
    $nextToken: String
  ) {
    listOrdersByPreOrderId(
      orderId: $orderId
      billingStatus: $billingStatus
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const searchOrders = /* GraphQL */ `
  query SearchOrders(
    $orgId: ID!
    $asBuyer: Boolean
    $status: OrderStatus
    $workflowStatus: WorkflowStatus
    $source: OrderSource
    $searchTerms: OrderSearchInput!
    $pagination: SearchPaginationInput
  ) {
    searchOrders(
      orgId: $orgId
      asBuyer: $asBuyer
      status: $status
      workflowStatus: $workflowStatus
      source: $source
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const supportSearchOrders = /* GraphQL */ `
  query SupportSearchOrders(
    $orgId: ID
    $status: OrderStatus
    $workflowStatus: WorkflowStatus
    $source: OrderSource
    $searchTerms: OrderSearchInput!
    $pagination: SearchPaginationInput
  ) {
    supportSearchOrders(
      orgId: $orgId
      status: $status
      workflowStatus: $workflowStatus
      source: $source
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        orderId
        parentOrderId
        buyerAttributes
        buyerEmail
        buyerOrgId
        buyerId
        contactEmail
        orderType
        orderName
        customerOrderName
        customerAttributes
        invoiceId
        usageId
        orgId
        legacyLink
        source
        sourceAttributes
        orderClaimCode
        sourceOrderId
        ordersAllowed
        ordersUsed
        billingQuantity
        billedQuantity
        usageCharge
        usageChargeAmount
        billingStatus
        status
        inventoryStatus
        migrationVersion
        workflowStatus
        importPending
        logsImported
        exportComplete
        createdAt
        updatedAt
        thumbnailOrder
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getOrganization = /* GraphQL */ `
  query GetOrganization($orgId: ID!) {
    getOrganization(orgId: $orgId) {
      orgId
      type
      status
      statusConfirmed
      name
      billingUserId
      billingCycleDay
      planId
      paymentUserId
      affiliateAccountId
      affiliateStatus
      pusherId
      parentOrgId
      managementOrgId
      corjlVersion
      attributes
      logoUrl
      avatarUrl
      designCount
      imageCount
      fontCount
      firstOrderDate
      listingCount
      outputCount
      orderCount
      migrationVersion
      billingPeriodOrderCount
      billingPeriodTransactionCost
      pendingOrderCount
      contactEmail
      totalStorageKBytes
      originalStorageKBytes
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getOrganizationByBillingUserId = /* GraphQL */ `
  query GetOrganizationByBillingUserId($billingUserId: String!) {
    getOrganizationByBillingUserId(billingUserId: $billingUserId) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getOrganizationByAffiliateAccountId = /* GraphQL */ `
  query GetOrganizationByAffiliateAccountId($affiliateAccountId: String!) {
    getOrganizationByAffiliateAccountId(
      affiliateAccountId: $affiliateAccountId
    ) {
      orgId
      type
      status
      statusConfirmed
      name
      billingUserId
      billingCycleDay
      planId
      paymentUserId
      affiliateAccountId
      affiliateStatus
      pusherId
      parentOrgId
      managementOrgId
      corjlVersion
      attributes
      logoUrl
      avatarUrl
      designCount
      imageCount
      fontCount
      firstOrderDate
      listingCount
      outputCount
      orderCount
      migrationVersion
      billingPeriodOrderCount
      billingPeriodTransactionCost
      pendingOrderCount
      contactEmail
      totalStorageKBytes
      originalStorageKBytes
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const listOrganizationsByOrg = /* GraphQL */ `
  query ListOrganizationsByOrg(
    $orgId: ID!
    $filter: ModelOrganizationFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listOrganizationsByOrg(
      orgId: $orgId
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOrganizations = /* GraphQL */ `
  query ListOrganizations(
    $status: OrgStatus!
    $type: OrgType!
    $bucket: Int!
    $billingCycleDay: Int
    $filter: ModelOrganizationFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listOrganizations(
      status: $status
      type: $type
      bucket: $bucket
      billingCycleDay: $billingCycleDay
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listMyOrganizations = /* GraphQL */ `
  query ListMyOrganizations(
    $filter: ModelOrganizationFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listMyOrganizations(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const supportSearchOrganizations = /* GraphQL */ `
  query SupportSearchOrganizations(
    $orgType: OrgType
    $searchTerms: OrganizationSearchInput!
    $pagination: SearchPaginationInput
  ) {
    supportSearchOrganizations(
      orgType: $orgType
      searchTerms: $searchTerms
      pagination: $pagination
    ) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const getOutput = /* GraphQL */ `
  query GetOutput($outputId: ID!) {
    getOutput(outputId: $outputId) {
      designId
      version
      outputId
      orderId
      orgId
      creatorOrgId
      designName
      source
      process
      outputUrl
      checksum
      thumbnail
      status
      printPageMap {
        pageId
        resultFilePath
        resultFileSize
        pageStatus
        printSide
        __typename
      }
      presetOptions
      copies
      outputHeight
      outputWidth
      outputUnit
      outputPixelsPerUnit
      outputPixelDensityUnit
      outputPageBleed
      outputPageRows
      outputPageColumns
      multiplePerPage
      flatten
      scaleToFit
      fitToEdge
      showBleed
      showTrimMarks
      doubleSided
      orientation
      reverseSheetOrder
      backgroundTransparent
      printInColor
      title
      durationMbSeconds
      processorVersion
      resultFileSize
      attemptCount
      pageFormat
      outputFormat
      notifyEmail
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listOutputByDesign = /* GraphQL */ `
  query ListOutputByDesign($designId: ID!, $status: OutputStatus) {
    listOutputByDesign(designId: $designId, status: $status) {
      items {
        designId
        version
        outputId
        orderId
        orgId
        creatorOrgId
        designName
        source
        process
        outputUrl
        checksum
        thumbnail
        status
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        presetOptions
        copies
        outputHeight
        outputWidth
        outputUnit
        outputPixelsPerUnit
        outputPixelDensityUnit
        outputPageBleed
        outputPageRows
        outputPageColumns
        multiplePerPage
        flatten
        scaleToFit
        fitToEdge
        showBleed
        showTrimMarks
        doubleSided
        orientation
        reverseSheetOrder
        backgroundTransparent
        printInColor
        title
        durationMbSeconds
        processorVersion
        resultFileSize
        attemptCount
        pageFormat
        outputFormat
        notifyEmail
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOutputByHour = /* GraphQL */ `
  query ListOutputByHour($year: Int!, $month: Int!, $day: Int!, $hour: Int!) {
    listOutputByHour(year: $year, month: $month, day: $day, hour: $hour) {
      items {
        designId
        version
        outputId
        orderId
        orgId
        creatorOrgId
        designName
        source
        process
        outputUrl
        checksum
        thumbnail
        status
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        presetOptions
        copies
        outputHeight
        outputWidth
        outputUnit
        outputPixelsPerUnit
        outputPixelDensityUnit
        outputPageBleed
        outputPageRows
        outputPageColumns
        multiplePerPage
        flatten
        scaleToFit
        fitToEdge
        showBleed
        showTrimMarks
        doubleSided
        orientation
        reverseSheetOrder
        backgroundTransparent
        printInColor
        title
        durationMbSeconds
        processorVersion
        resultFileSize
        attemptCount
        pageFormat
        outputFormat
        notifyEmail
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listOutputByOrganization = /* GraphQL */ `
  query ListOutputByOrganization($orgId: ID!, $status: OutputStatus) {
    listOutputByOrganization(orgId: $orgId, status: $status) {
      items {
        designId
        version
        outputId
        orderId
        orgId
        creatorOrgId
        designName
        source
        process
        outputUrl
        checksum
        thumbnail
        status
        printPageMap {
          pageId
          resultFilePath
          resultFileSize
          pageStatus
          printSide
          __typename
        }
        presetOptions
        copies
        outputHeight
        outputWidth
        outputUnit
        outputPixelsPerUnit
        outputPixelDensityUnit
        outputPageBleed
        outputPageRows
        outputPageColumns
        multiplePerPage
        flatten
        scaleToFit
        fitToEdge
        showBleed
        showTrimMarks
        doubleSided
        orientation
        reverseSheetOrder
        backgroundTransparent
        printInColor
        title
        durationMbSeconds
        processorVersion
        resultFileSize
        attemptCount
        pageFormat
        outputFormat
        notifyEmail
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getPlugin = /* GraphQL */ `
  query GetPlugin($pluginId: ID!) {
    getPlugin(pluginId: $pluginId) {
      pluginId
      name
      slug
      briefDescription
      previewImage
      pluginStatus
      minVersion
      maxVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getPluginBySlug = /* GraphQL */ `
  query GetPluginBySlug($slug: String!) {
    getPluginBySlug(slug: $slug) {
      pluginId
      name
      slug
      briefDescription
      previewImage
      pluginStatus
      minVersion
      maxVersion
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const listAllPlugins = /* GraphQL */ `
  query ListAllPlugins(
    $pluginStatus: PluginStatus!
    $sortDirection: ModelSortDirection
    $filter: ModelPluginFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listAllPlugins(
      pluginStatus: $pluginStatus
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        pluginId
        name
        slug
        briefDescription
        previewImage
        pluginStatus
        minVersion
        maxVersion
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getSetting = /* GraphQL */ `
  query GetSetting(
    $entityType: SettingEntityType!
    $entityId: ID!
    $entityVersion: Int
    $category: SettingCategory
    $subCategory: String!
    $limit: Int
    $nextToken: String
  ) {
    getSetting(
      entityType: $entityType
      entityId: $entityId
      entityVersion: $entityVersion
      category: $category
      subCategory: $subCategory
      limit: $limit
      nextToken: $nextToken
    ) {
      entityType
      entityId
      entityVersion
      category
      subCategory
      payload
      orgId
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getSettingByEntity = /* GraphQL */ `
  query GetSettingByEntity(
    $entityType: SettingEntityType!
    $entityId: ID!
    $entityVersion: Int
    $category: SettingCategory
    $limit: Int
    $nextToken: String
  ) {
    getSettingByEntity(
      entityType: $entityType
      entityId: $entityId
      entityVersion: $entityVersion
      category: $category
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        entityType
        entityId
        entityVersion
        category
        subCategory
        payload
        orgId
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getSettingByEntityCategory = /* GraphQL */ `
  query GetSettingByEntityCategory(
    $entityType: SettingEntityType!
    $entityId: ID!
    $entityVersion: Int
    $category: SettingCategory!
    $limit: Int
    $nextToken: String
  ) {
    getSettingByEntityCategory(
      entityType: $entityType
      entityId: $entityId
      entityVersion: $entityVersion
      category: $category
      limit: $limit
      nextToken: $nextToken
    ) {
      entityType
      entityId
      entityVersion
      category
      setting
      __typename
    }
  }
`;
export const getStatByEntity = /* GraphQL */ `
  query GetStatByEntity(
    $statType: StatType!
    $period: StatPeriod!
    $entityId: ID!
    $year: String
    $month: String
    $day: String
  ) {
    getStatByEntity(
      statType: $statType
      period: $period
      entityId: $entityId
      year: $year
      month: $month
      day: $day
    ) {
      entityId
      entityType
      period
      statType
      quantity
      netSales
      corjlCommission
      customerCommission
      recordDate
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listStatsByDate = /* GraphQL */ `
  query ListStatsByDate(
    $statType: StatType!
    $entityType: EntityType!
    $year: String!
    $month: String!
    $day: String
    $nextToken: String
  ) {
    listStatsByDate(
      statType: $statType
      entityType: $entityType
      year: $year
      month: $month
      day: $day
      nextToken: $nextToken
    ) {
      items {
        entityId
        entityType
        period
        statType
        quantity
        netSales
        corjlCommission
        customerCommission
        recordDate
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const fetchSignupStatusChanges = /* GraphQL */ `
  query FetchSignupStatusChanges($startDate: AWSDate!, $endDate: AWSDate!) {
    fetchSignupStatusChanges(startDate: $startDate, endDate: $endDate) {
      items {
        date
        stats {
          signupType
          statusChangeType
          count
          __typename
        }
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const fetchOrderCount = /* GraphQL */ `
  query FetchOrderCount(
    $startDate: AWSDate!
    $endDate: AWSDate!
    $granularity: StatGranularity
  ) {
    fetchOrderCount(
      startDate: $startDate
      endDate: $endDate
      granularity: $granularity
    ) {
      items {
        date
        stats {
          orderBillingStatus
          count
          __typename
        }
        __typename
      }
      compareItems {
        date
        stats {
          orderBillingStatus
          count
          __typename
        }
        __typename
      }
      granularity
      nextToken
      __typename
    }
  }
`;
export const fetchSubscriptionCounts = /* GraphQL */ `
  query FetchSubscriptionCounts($startDate: AWSDate!, $endDate: AWSDate!) {
    fetchSubscriptionCounts(startDate: $startDate, endDate: $endDate) {
      items {
        date
        stats {
          count
          status
          __typename
        }
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getUser = /* GraphQL */ `
  query GetUser($userId: ID!) {
    getUser(userId: $userId) {
      userId
      email
      cognitoUserId
      userStatus
      attributes
      firstName
      lastName
      avatar
      userOrgs {
        role
        orgId
        __typename
      }
      language
      hasBuyerOrg
      ephemeralState
      lastLogin
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const login = /* GraphQL */ `
  query Login($email: String!) {
    login(email: $email) {
      email
      userStatus
      providerTypes
      __typename
    }
  }
`;
export const getUserByCognitoId = /* GraphQL */ `
  query GetUserByCognitoId($cognitoUserId: String!) {
    getUserByCognitoId(cognitoUserId: $cognitoUserId) {
      userId
      email
      cognitoUserId
      userStatus
      attributes
      firstName
      lastName
      avatar
      userOrgs {
        role
        orgId
        __typename
      }
      language
      hasBuyerOrg
      ephemeralState
      lastLogin
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getUserSelf = /* GraphQL */ `
  query GetUserSelf {
    getUserSelf {
      userId
      email
      cognitoUserId
      userStatus
      attributes
      firstName
      lastName
      avatar
      userOrgs {
        role
        orgId
        __typename
      }
      language
      hasBuyerOrg
      ephemeralState
      lastLogin
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const getMyOrgs = /* GraphQL */ `
  query GetMyOrgs {
    getMyOrgs {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listUsersByOrg = /* GraphQL */ `
  query ListUsersByOrg(
    $orgId: ID!
    $role: UserOrganizationRoleType
    $filter: ModelUserFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listUsersByOrg(
      orgId: $orgId
      role: $role
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        userId
        email
        cognitoUserId
        userStatus
        attributes
        firstName
        lastName
        avatar
        userOrgs {
          role
          orgId
          __typename
        }
        language
        hasBuyerOrg
        ephemeralState
        lastLogin
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const listUserOrgs = /* GraphQL */ `
  query ListUserOrgs($userId: ID!, $role: UserOrganizationRoleType!) {
    listUserOrgs(userId: $userId, role: $role) {
      items {
        orgId
        type
        status
        statusConfirmed
        name
        billingUserId
        billingCycleDay
        planId
        paymentUserId
        affiliateAccountId
        affiliateStatus
        pusherId
        parentOrgId
        managementOrgId
        corjlVersion
        attributes
        logoUrl
        avatarUrl
        designCount
        imageCount
        fontCount
        firstOrderDate
        listingCount
        outputCount
        orderCount
        migrationVersion
        billingPeriodOrderCount
        billingPeriodTransactionCost
        pendingOrderCount
        contactEmail
        totalStorageKBytes
        originalStorageKBytes
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const supportSearchUsers = /* GraphQL */ `
  query SupportSearchUsers(
    $searchTerms: UserSearchInput!
    $pagination: SearchPaginationInput
  ) {
    supportSearchUsers(searchTerms: $searchTerms, pagination: $pagination) {
      items {
        userId
        email
        cognitoUserId
        userStatus
        attributes
        firstName
        lastName
        avatar
        userOrgs {
          role
          orgId
          __typename
        }
        language
        hasBuyerOrg
        ephemeralState
        lastLogin
        createdAt
        updatedAt
        expirationTime
        __typename
      }
      pageNumber
      resultsPerPage
      matchCount
      hasNextPage
      __typename
    }
  }
`;
export const cognitoSendAuthCode = /* GraphQL */ `
  query CognitoSendAuthCode(
    $cognitoUserId: String!
    $codeType: CognitoCodeType!
  ) {
    cognitoSendAuthCode(cognitoUserId: $cognitoUserId, codeType: $codeType)
  }
`;
