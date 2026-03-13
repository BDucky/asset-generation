/* tslint:disable */
/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const addLogEvent = /* GraphQL */ `
  mutation AddLogEvent($input: AddLogEventInput!) {
    addLogEvent(input: $input)
  }
`;
export const createDailyAffiliateStat = /* GraphQL */ `
  mutation CreateDailyAffiliateStat($input: CreateDailyAffiliateStatInput!) {
    createDailyAffiliateStat(input: $input) {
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
export const upsertCampaignPeriodStat = /* GraphQL */ `
  mutation UpsertCampaignPeriodStat($input: UpsertCampaignPeriodStatInput!) {
    upsertCampaignPeriodStat(input: $input) {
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
export const createAsset = /* GraphQL */ `
  mutation CreateAsset($input: CreateAssetInput!) {
    createAsset(input: $input) {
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
export const addAssetVariation = /* GraphQL */ `
  mutation AddAssetVariation($input: AddAssetVariationInput!) {
    addAssetVariation(input: $input) {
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
export const rebuildAssetMeta = /* GraphQL */ `
  mutation RebuildAssetMeta($input: RebuildAssetMetaInput!) {
    rebuildAssetMeta(input: $input) {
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
export const updateAsset = /* GraphQL */ `
  mutation UpdateAsset($input: UpdateAssetInput!) {
    updateAsset(input: $input) {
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
export const updateAssetVariation = /* GraphQL */ `
  mutation UpdateAssetVariation($input: AddAssetVariationInput!) {
    updateAssetVariation(input: $input) {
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
export const copyAssetToOrg = /* GraphQL */ `
  mutation CopyAssetToOrg($input: CopyAssetToOrgInput!) {
    copyAssetToOrg(input: $input) {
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
export const deleteAsset = /* GraphQL */ `
  mutation DeleteAsset($input: DeleteAssetInput!) {
    deleteAsset(input: $input) {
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
export const deleteAssetVariation = /* GraphQL */ `
  mutation DeleteAssetVariation($input: DeleteAssetVariationInput!) {
    deleteAssetVariation(input: $input) {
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
export const recycleAsset = /* GraphQL */ `
  mutation RecycleAsset($input: DeleteAssetInput!, $restore: Boolean) {
    recycleAsset(input: $input, restore: $restore) {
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
export const addPaymentMethod = /* GraphQL */ `
  mutation AddPaymentMethod($orgId: String!, $paymentMethodId: String!) {
    addPaymentMethod(orgId: $orgId, paymentMethodId: $paymentMethodId)
  }
`;
export const createSubscription = /* GraphQL */ `
  mutation CreateSubscription($input: CreateSubscriptionInput!) {
    createSubscription(input: $input) {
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
  }
`;
export const startSignupCheckout = /* GraphQL */ `
  mutation StartSignupCheckout($input: StartSignupCheckoutInput!) {
    startSignupCheckout(input: $input) {
      clientSecret
      setupIntentId
      paymentIntentId
      __typename
    }
  }
`;
export const finishSignupCheckout = /* GraphQL */ `
  mutation FinishSignupCheckout($input: FinishSignupCheckoutInput!) {
    finishSignupCheckout(input: $input) {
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
export const updateCachedPlans = /* GraphQL */ `
  mutation UpdateCachedPlans($input: UpdateCachedPlansInput) {
    updateCachedPlans(input: $input)
  }
`;
export const updateSubscription = /* GraphQL */ `
  mutation UpdateSubscription($input: UpdateSubscriptionInput!) {
    updateSubscription(input: $input) {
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
  }
`;
export const changeFreeTrialPlan = /* GraphQL */ `
  mutation ChangeFreeTrialPlan($input: UpdateSubscriptionInput!) {
    changeFreeTrialPlan(input: $input) {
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
  }
`;
export const cancelSubscription = /* GraphQL */ `
  mutation CancelSubscription($orgId: String!, $subscriptionId: String!) {
    cancelSubscription(orgId: $orgId, subscriptionId: $subscriptionId) {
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
export const cancelUpcomingPlanChange = /* GraphQL */ `
  mutation CancelUpcomingPlanChange(
    $orgId: String!
    $upcomingChangeSubscriptionId: String
  ) {
    cancelUpcomingPlanChange(
      orgId: $orgId
      upcomingChangeSubscriptionId: $upcomingChangeSubscriptionId
    ) {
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
  }
`;
export const deletePaymentMethod = /* GraphQL */ `
  mutation DeletePaymentMethod($orgId: String!, $paymentMethodId: String!) {
    deletePaymentMethod(orgId: $orgId, paymentMethodId: $paymentMethodId)
  }
`;
export const setDefaultPaymentMethod = /* GraphQL */ `
  mutation SetDefaultPaymentMethod($orgId: String!, $paymentMethodId: String!) {
    setDefaultPaymentMethod(orgId: $orgId, paymentMethodId: $paymentMethodId)
  }
`;
export const createPrepaidOrder = /* GraphQL */ `
  mutation CreatePrepaidOrder($input: CreatePrepaidOrderInput!) {
    createPrepaidOrder(input: $input) {
      orderId
      customerId
      orgId
      status
      totalPrice
      orderItems {
        productId
        productName
        unitPrice
        quantity
        total
        __typename
      }
      __typename
    }
  }
`;
export const addItemToCart = /* GraphQL */ `
  mutation AddItemToCart($input: AddItemToCartInput!) {
    addItemToCart(input: $input) {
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
export const removeCartItem = /* GraphQL */ `
  mutation RemoveCartItem($input: RemoveCartItemInput!) {
    removeCartItem(input: $input) {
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
export const updateCartItem = /* GraphQL */ `
  mutation UpdateCartItem($input: UpdateCartItemInput!) {
    updateCartItem(input: $input) {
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
  }
`;
export const updateCartStatus = /* GraphQL */ `
  mutation UpdateCartStatus($input: UpdateCartStatusInput!) {
    updateCartStatus(input: $input) {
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
export const updateCartShipping = /* GraphQL */ `
  mutation UpdateCartShipping($input: UpdateCartShippingInput!) {
    updateCartShipping(input: $input) {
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
export const startPurchaseCheckout = /* GraphQL */ `
  mutation StartPurchaseCheckout($input: StartPurchaseCheckoutInput!) {
    startPurchaseCheckout(input: $input) {
      clientSecret
      paymentIntentId
      orderConfirmationEmail
      nextAction
      setupIntentId
      __typename
    }
  }
`;
export const initiateFulfillmentOrder = /* GraphQL */ `
  mutation InitiateFulfillmentOrder($input: InitiateFulfillmentOrderInput!) {
    initiateFulfillmentOrder(input: $input)
  }
`;
export const rebuildDesignMeta = /* GraphQL */ `
  mutation RebuildDesignMeta($input: RebuildDesignMetaInput!) {
    rebuildDesignMeta(input: $input) {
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
export const createDesign = /* GraphQL */ `
  mutation CreateDesign(
    $input: CreateDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    createDesign(input: $input, condition: $condition) {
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
export const migrateDesign = /* GraphQL */ `
  mutation MigrateDesign(
    $input: MigrateDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    migrateDesign(input: $input, condition: $condition) {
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
export const importDesign = /* GraphQL */ `
  mutation ImportDesign(
    $input: ImportDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    importDesign(input: $input, condition: $condition) {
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
export const importDesign2 = /* GraphQL */ `
  mutation ImportDesign2($input: ImportDesign2Input!) {
    importDesign2(input: $input) {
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
export const startImportDesignFromTemplett = /* GraphQL */ `
  mutation StartImportDesignFromTemplett(
    $input: StartImportDesignFromTemplettInput!
  ) {
    startImportDesignFromTemplett(input: $input)
  }
`;
export const copyDesign = /* GraphQL */ `
  mutation CopyDesign(
    $input: CopyDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    copyDesign(input: $input, condition: $condition) {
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
export const revertOrderDesign = /* GraphQL */ `
  mutation RevertOrderDesign(
    $input: RevertOrderDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    revertOrderDesign(input: $input, condition: $condition) {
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
export const copyDesignToBuyer = /* GraphQL */ `
  mutation CopyDesignToBuyer(
    $input: CopyDesignToBuyerInput!
    $condition: ModelDesignConditionInput
  ) {
    copyDesignToBuyer(input: $input, condition: $condition) {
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
export const copyDesignToOrder = /* GraphQL */ `
  mutation CopyDesignToOrder(
    $input: CopyDesignToOrderInput!
    $condition: ModelDesignConditionInput
  ) {
    copyDesignToOrder(input: $input, condition: $condition) {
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
export const generateDesignOutput = /* GraphQL */ `
  mutation GenerateDesignOutput(
    $input: GenerateDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    generateDesignOutput(input: $input, condition: $condition) {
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
export const createDesignVersion = /* GraphQL */ `
  mutation CreateDesignVersion(
    $input: CreateDesignVersionInput!
    $condition: ModelDesignConditionInput
  ) {
    createDesignVersion(input: $input, condition: $condition) {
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
export const promoteDesignVersion = /* GraphQL */ `
  mutation PromoteDesignVersion(
    $input: PromoteDesignVersionInput!
    $condition: ModelDesignConditionInput
  ) {
    promoteDesignVersion(input: $input, condition: $condition) {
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
export const addDesignPage = /* GraphQL */ `
  mutation AddDesignPage(
    $input: AddDesignPageInput!
    $condition: ModelDesignConditionInput
  ) {
    addDesignPage(input: $input, condition: $condition) {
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
export const updateDesignDetails = /* GraphQL */ `
  mutation UpdateDesignDetails(
    $input: UpdateDesignDetailsInput!
    $condition: ModelDesignConditionInput
  ) {
    updateDesignDetails(input: $input, condition: $condition) {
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
export const updateDesignMeta = /* GraphQL */ `
  mutation UpdateDesignMeta(
    $input: UpdateDesignMetaInput!
    $condition: ModelDesignConditionInput
  ) {
    updateDesignMeta(input: $input, condition: $condition) {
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
export const deleteDesign = /* GraphQL */ `
  mutation DeleteDesign(
    $input: DeleteDesignInput!
    $condition: ModelDesignConditionInput
  ) {
    deleteDesign(input: $input, condition: $condition) {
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
export const updateDesignPageSections = /* GraphQL */ `
  mutation UpdateDesignPageSections($input: UpdateDesignPageSectionsInput!) {
    updateDesignPageSections(input: $input) {
      section
      payload
      lastModifiedToken
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;
export const updateDesignPage = /* GraphQL */ `
  mutation UpdateDesignPage($input: UpdateDesignPageInput!) {
    updateDesignPage(input: $input) {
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
export const addCustomerAssetsToDesign = /* GraphQL */ `
  mutation AddCustomerAssetsToDesign($input: CustomerDesignAssetsInput!) {
    addCustomerAssetsToDesign(input: $input) {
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
export const removeCustomerAssetsFromDesign = /* GraphQL */ `
  mutation RemoveCustomerAssetsFromDesign($input: CustomerDesignAssetsInput!) {
    removeCustomerAssetsFromDesign(input: $input) {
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
export const createEntitlementInstance = /* GraphQL */ `
  mutation CreateEntitlementInstance($input: CreateEntitlementInstanceInput!) {
    createEntitlementInstance(input: $input) {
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
export const createEntitlementInstanceFromOrder = /* GraphQL */ `
  mutation CreateEntitlementInstanceFromOrder(
    $input: CreateEntitlementInstanceFromOrderInput!
  ) {
    createEntitlementInstanceFromOrder(input: $input) {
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
export const createEntitlementInstanceUsage = /* GraphQL */ `
  mutation CreateEntitlementInstanceUsage(
    $input: CreateEntitlementInstanceUsageInput!
  ) {
    createEntitlementInstanceUsage(input: $input) {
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
export const cancelPrintOrder = /* GraphQL */ `
  mutation CancelPrintOrder($fulfillmentId: ID!) {
    cancelPrintOrder(fulfillmentId: $fulfillmentId)
  }
`;
export const removeItemFromPrintOrder = /* GraphQL */ `
  mutation RemoveItemFromPrintOrder($fulfillmentId: ID!, $lineItem: Int!) {
    removeItemFromPrintOrder(fulfillmentId: $fulfillmentId, lineItem: $lineItem)
  }
`;
export const updatePrintOrderShipping = /* GraphQL */ `
  mutation UpdatePrintOrderShipping($input: UpdateShippingInput!) {
    updatePrintOrderShipping(input: $input)
  }
`;
export const updateFulfillmentMeta = /* GraphQL */ `
  mutation UpdateFulfillmentMeta($input: UpdateFulfillmentMetaInput!) {
    updateFulfillmentMeta(input: $input) {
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
export const updateFulfillmentItem = /* GraphQL */ `
  mutation UpdateFulfillmentItem($input: UpdateFulfillmentItemInput!) {
    updateFulfillmentItem(input: $input) {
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
  }
`;
export const connectEtsyIntegration = /* GraphQL */ `
  mutation ConnectEtsyIntegration(
    $input: ConnectEtsyIntegrationInput!
    $condition: ModelIntegrationConditionInput
  ) {
    connectEtsyIntegration(input: $input, condition: $condition)
  }
`;
export const createIntegration = /* GraphQL */ `
  mutation CreateIntegration(
    $input: CreateIntegrationInput!
    $condition: ModelIntegrationConditionInput
  ) {
    createIntegration(input: $input, condition: $condition) {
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
export const updateIntegration = /* GraphQL */ `
  mutation UpdateIntegration(
    $input: UpdateIntegrationInput!
    $condition: ModelIntegrationConditionInput
  ) {
    updateIntegration(input: $input, condition: $condition) {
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
export const deleteIntegration = /* GraphQL */ `
  mutation DeleteIntegration(
    $input: DeleteIntegrationInput!
    $condition: ModelIntegrationConditionInput
  ) {
    deleteIntegration(input: $input, condition: $condition) {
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
export const integrationOrderCheckComplete = /* GraphQL */ `
  mutation IntegrationOrderCheckComplete(
    $input: IntegrationOrderCheckCompleteInput!
    $condition: ModelIntegrationConditionInput
  ) {
    integrationOrderCheckComplete(input: $input, condition: $condition) {
      source
      status
      batch
      lastCompletedAt
      lastFetchedAt
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const rebuildItemSet = /* GraphQL */ `
  mutation RebuildItemSet($input: RebuildItemSetInput!) {
    rebuildItemSet(input: $input) {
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
export const createItemSet = /* GraphQL */ `
  mutation CreateItemSet(
    $input: CreateItemSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    createItemSet(input: $input, condition: $condition) {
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
export const importItemsToSet = /* GraphQL */ `
  mutation ImportItemsToSet(
    $input: AddItemsToSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    importItemsToSet(input: $input, condition: $condition) {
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
export const addItemsToSet = /* GraphQL */ `
  mutation AddItemsToSet(
    $input: AddItemsToSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    addItemsToSet(input: $input, condition: $condition) {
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
export const addItemToSets = /* GraphQL */ `
  mutation AddItemToSets(
    $input: AddItemToSetsInput!
    $condition: ModelItemSetConditionInput
  ) {
    addItemToSets(input: $input, condition: $condition) {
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
export const recalculateItemSetCount = /* GraphQL */ `
  mutation RecalculateItemSetCount(
    $input: RecalculateItemSetCountInput!
    $condition: ModelItemSetConditionInput
  ) {
    recalculateItemSetCount(input: $input, condition: $condition) {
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
export const removeItemsFromSet = /* GraphQL */ `
  mutation RemoveItemsFromSet(
    $input: RemoveItemsFromSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    removeItemsFromSet(input: $input, condition: $condition) {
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
export const updateItemSet = /* GraphQL */ `
  mutation UpdateItemSet(
    $input: UpdateItemSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    updateItemSet(input: $input, condition: $condition) {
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
export const deleteItemSet = /* GraphQL */ `
  mutation DeleteItemSet(
    $input: DeleteItemSetInput!
    $condition: ModelItemSetConditionInput
  ) {
    deleteItemSet(input: $input, condition: $condition) {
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
export const createListing = /* GraphQL */ `
  mutation CreateListing(
    $input: CreateListingInput!
    $condition: ModelListingConditionInput
  ) {
    createListing(input: $input, condition: $condition) {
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
export const importListing = /* GraphQL */ `
  mutation ImportListing(
    $input: ImportListingInput!
    $condition: ModelListingConditionInput
  ) {
    importListing(input: $input, condition: $condition) {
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
export const updateListing = /* GraphQL */ `
  mutation UpdateListing(
    $input: UpdateListingInput!
    $condition: ModelListingConditionInput
  ) {
    updateListing(input: $input, condition: $condition) {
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
export const tmpUpdateLegacyListingIdListing = /* GraphQL */ `
  mutation TmpUpdateLegacyListingIdListing($input: LegacyListingInput!) {
    tmpUpdateLegacyListingIdListing(input: $input) {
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
export const updateListingDesign = /* GraphQL */ `
  mutation UpdateListingDesign(
    $input: UpdateListingDesignInput!
    $condition: ModelListingConditionInput
  ) {
    updateListingDesign(input: $input, condition: $condition) {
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
  }
`;
export const deleteListing = /* GraphQL */ `
  mutation DeleteListing(
    $input: DeleteListingInput!
    $condition: ModelListingConditionInput
  ) {
    deleteListing(input: $input, condition: $condition) {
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
export const rebuildListingMeta = /* GraphQL */ `
  mutation RebuildListingMeta($input: RebuildListingMetaInput!) {
    rebuildListingMeta(input: $input) {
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
export const copyListing = /* GraphQL */ `
  mutation CopyListing(
    $input: CopyListingInput!
    $condition: ModelListingConditionInput
  ) {
    copyListing(input: $input, condition: $condition) {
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
export const addDesignToListing = /* GraphQL */ `
  mutation AddDesignToListing(
    $input: AddDesignToListingInput!
    $condition: ModelListingConditionInput
  ) {
    addDesignToListing(input: $input, condition: $condition) {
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
  }
`;
export const addListingIntegration = /* GraphQL */ `
  mutation AddListingIntegration(
    $input: AddListingIntegrationInput!
    $condition: ModelListingConditionInput
  ) {
    addListingIntegration(input: $input, condition: $condition) {
      listingId
      sourceListingId
      source
      integrationId
      integrationAttributes
      demoKey
      __typename
    }
  }
`;
export const importListingIntegration = /* GraphQL */ `
  mutation ImportListingIntegration(
    $input: ImportListingIntegrationInput!
    $condition: ModelListingConditionInput
  ) {
    importListingIntegration(input: $input, condition: $condition) {
      listingId
      sourceListingId
      source
      integrationId
      integrationAttributes
      demoKey
      __typename
    }
  }
`;
export const updateListingIntegration = /* GraphQL */ `
  mutation UpdateListingIntegration(
    $input: UpdateListingIntegrationInput!
    $condition: ModelListingConditionInput
  ) {
    updateListingIntegration(input: $input, condition: $condition) {
      listingId
      sourceListingId
      source
      integrationId
      integrationAttributes
      demoKey
      __typename
    }
  }
`;
export const deleteListingIntegration = /* GraphQL */ `
  mutation DeleteListingIntegration(
    $input: DeleteListingIntegrationInput!
    $condition: ModelListingConditionInput
  ) {
    deleteListingIntegration(input: $input, condition: $condition) {
      listingId
      sourceListingId
      source
      integrationId
      integrationAttributes
      demoKey
      __typename
    }
  }
`;
export const removeDesignFromListing = /* GraphQL */ `
  mutation RemoveDesignFromListing(
    $input: RemoveDesignFromListingInput!
    $condition: ModelListingConditionInput
  ) {
    removeDesignFromListing(input: $input, condition: $condition) {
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
export const _emptyMutation = /* GraphQL */ `
  mutation _emptyMutation {
    _emptyMutation
  }
`;
export const cOrder = /* GraphQL */ `
  mutation COrder(
    $input: ResendOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    cOrder(input: $input, condition: $condition)
  }
`;
export const fixOrderLookups = /* GraphQL */ `
  mutation FixOrderLookups(
    $input: ResendOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    fixOrderLookups(input: $input, condition: $condition)
  }
`;
export const claimOrder = /* GraphQL */ `
  mutation ClaimOrder(
    $input: ClaimOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    claimOrder(input: $input, condition: $condition) {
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
export const redeemPreOrder = /* GraphQL */ `
  mutation RedeemPreOrder(
    $input: ClaimOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    redeemPreOrder(input: $input, condition: $condition) {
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
export const resendOrderEmail = /* GraphQL */ `
  mutation ResendOrderEmail(
    $input: ResendOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    resendOrderEmail(input: $input, condition: $condition) {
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
export const initiateManualOrder = /* GraphQL */ `
  mutation InitiateManualOrder(
    $input: InitiateManualOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    initiateManualOrder(input: $input, condition: $condition) {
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
export const initiateOrder = /* GraphQL */ `
  mutation InitiateOrder(
    $input: InitiateOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    initiateOrder(input: $input, condition: $condition) {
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
export const createPreOrder = /* GraphQL */ `
  mutation CreatePreOrder(
    $input: CreatePreOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    createPreOrder(input: $input, condition: $condition) {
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
export const importOrder = /* GraphQL */ `
  mutation ImportOrder(
    $input: ImportOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    importOrder(input: $input, condition: $condition) {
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
export const importOrderMeta = /* GraphQL */ `
  mutation ImportOrderMeta(
    $input: ImportOrderMetaInput!
    $condition: ModelOrderConditionInput
  ) {
    importOrderMeta(input: $input, condition: $condition) {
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
export const importOrderData = /* GraphQL */ `
  mutation ImportOrderData(
    $input: ImportOrderDataInput!
    $condition: ModelOrderConditionInput
  ) {
    importOrderData(input: $input, condition: $condition) {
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
export const importOrderLog = /* GraphQL */ `
  mutation ImportOrderLog($input: ImportOrderLogInput!) {
    importOrderLog(input: $input)
  }
`;
export const rebuildOrderMeta = /* GraphQL */ `
  mutation RebuildOrderMeta($input: RebuildOrderMetaInput!) {
    rebuildOrderMeta(input: $input) {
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
export const rebuildOrderId = /* GraphQL */ `
  mutation RebuildOrderId($input: RebuildOrderMetaInput!) {
    rebuildOrderId(input: $input) {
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
export const updateOrder = /* GraphQL */ `
  mutation UpdateOrder(
    $input: UpdateOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    updateOrder(input: $input, condition: $condition) {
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
export const updateOrderBillingStatus = /* GraphQL */ `
  mutation UpdateOrderBillingStatus(
    $input: UpdateOrderBillingStatusInput!
    $condition: ModelOrderConditionInput
  ) {
    updateOrderBillingStatus(input: $input, condition: $condition) {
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
export const updateOrderListing = /* GraphQL */ `
  mutation UpdateOrderListing($input: OrderListingInput!) {
    updateOrderListing(input: $input) {
      listingId
      lineItem
      listingName
      listingOrderData
      isComplete
      expirationDate
      __typename
    }
  }
`;
export const updateOrderMeta = /* GraphQL */ `
  mutation UpdateOrderMeta(
    $input: UpdateOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    updateOrderMeta(input: $input, condition: $condition) {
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
export const customerUpdateOrderMeta = /* GraphQL */ `
  mutation CustomerUpdateOrderMeta(
    $input: CustomerUpdateOrderMetaInput!
    $condition: ModelOrderConditionInput
  ) {
    customerUpdateOrderMeta(input: $input, condition: $condition) {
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
export const updateOrderDesign = /* GraphQL */ `
  mutation UpdateOrderDesign(
    $input: OrderDesignUpdateInput!
    $condition: ModelOrderConditionInput
  ) {
    updateOrderDesign(input: $input, condition: $condition) {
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
  }
`;
export const updateBuyerOrderDesign = /* GraphQL */ `
  mutation UpdateBuyerOrderDesign(
    $input: OrderBuyerDesignUpdateInput!
    $condition: ModelOrderConditionInput
  ) {
    updateBuyerOrderDesign(input: $input, condition: $condition) {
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
  }
`;
export const approveOrderDesignProof = /* GraphQL */ `
  mutation ApproveOrderDesignProof($input: ApproveOrderDesignProofInput!) {
    approveOrderDesignProof(input: $input)
  }
`;
export const addDesignsToOrder = /* GraphQL */ `
  mutation AddDesignsToOrder(
    $input: AddDesignsToOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    addDesignsToOrder(input: $input, condition: $condition) {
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
  }
`;
export const addListingDesignsToOrder = /* GraphQL */ `
  mutation AddListingDesignsToOrder(
    $input: AddListingDesignsToOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    addListingDesignsToOrder(input: $input, condition: $condition) {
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
  }
`;
export const addListingToOrder = /* GraphQL */ `
  mutation AddListingToOrder(
    $input: AddListingToOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    addListingToOrder(input: $input, condition: $condition) {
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
  }
`;
export const addListingToNewOrder = /* GraphQL */ `
  mutation AddListingToNewOrder(
    $input: AddListingToOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    addListingToNewOrder(input: $input, condition: $condition) {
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
  }
`;
export const removeDesignFromOrder = /* GraphQL */ `
  mutation RemoveDesignFromOrder(
    $input: RemoveDesignFromOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    removeDesignFromOrder(input: $input, condition: $condition) {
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
  }
`;
export const removeLineItemFromOrder = /* GraphQL */ `
  mutation RemoveLineItemFromOrder(
    $input: RemoveLineItemFromOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    removeLineItemFromOrder(input: $input, condition: $condition) {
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
export const batchImportOrganization = /* GraphQL */ `
  mutation BatchImportOrganization(
    $input: BatchImportOrganizationInput!
    $condition: ModelOrganizationConditionInput
  ) {
    batchImportOrganization(input: $input, condition: $condition) {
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
export const createOrganization = /* GraphQL */ `
  mutation CreateOrganization(
    $input: CreateOrganizationInput!
    $condition: ModelOrganizationConditionInput
  ) {
    createOrganization(input: $input, condition: $condition) {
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
export const deleteOrganization = /* GraphQL */ `
  mutation DeleteOrganization(
    $input: RebuildOrganizationInput!
    $condition: ModelOrganizationConditionInput
  ) {
    deleteOrganization(input: $input, condition: $condition) {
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
export const rebuildOrganization = /* GraphQL */ `
  mutation RebuildOrganization($input: RebuildOrganizationInput!) {
    rebuildOrganization(input: $input) {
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
export const updateOrganization = /* GraphQL */ `
  mutation UpdateOrganization(
    $input: UpdateOrganizationInput!
    $condition: ModelOrganizationConditionInput
  ) {
    updateOrganization(input: $input, condition: $condition) {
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
export const incrementOrganizationUsageEstimate = /* GraphQL */ `
  mutation IncrementOrganizationUsageEstimate(
    $input: IncrementOrganizationUsageEstimateInput!
    $condition: ModelOrganizationConditionInput
  ) {
    incrementOrganizationUsageEstimate(input: $input, condition: $condition) {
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
export const userUpdateOrganization = /* GraphQL */ `
  mutation UserUpdateOrganization(
    $input: UserUpdateOrganizationInput!
    $condition: ModelOrganizationConditionInput
  ) {
    userUpdateOrganization(input: $input, condition: $condition) {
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
export const generateOutputCorjl1 = /* GraphQL */ `
  mutation GenerateOutputCorjl1($input: GenerateOutputCorjl1Input!) {
    generateOutputCorjl1(input: $input) {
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
export const generateOutput = /* GraphQL */ `
  mutation GenerateOutput($input: GenerateOutputInput!) {
    generateOutput(input: $input) {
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
export const createOutputMetaForFulfillment = /* GraphQL */ `
  mutation CreateOutputMetaForFulfillment(
    $input: CreateOutputMetaForFulfillmentInput!
  ) {
    createOutputMetaForFulfillment(input: $input) {
      OutputMeta {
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
      DesignPages {
        pageId
        bucket
        key
        __typename
      }
      __typename
    }
  }
`;
export const updateOutput = /* GraphQL */ `
  mutation UpdateOutput(
    $input: UpdateOutputInput!
    $condition: ModelOutputConditionInput
  ) {
    updateOutput(input: $input, condition: $condition) {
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
export const updateOutput2 = /* GraphQL */ `
  mutation UpdateOutput2(
    $input: UpdateOutput2Input!
    $condition: ModelOutputConditionInput
  ) {
    updateOutput2(input: $input, condition: $condition) {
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
export const updateOutputNotifyEmail = /* GraphQL */ `
  mutation UpdateOutputNotifyEmail($input: UpdateOutputEmailInput!) {
    updateOutputNotifyEmail(input: $input) {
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
export const createPlugin = /* GraphQL */ `
  mutation CreatePlugin(
    $input: CreatePluginInput!
    $condition: ModelPluginConditionInput
  ) {
    createPlugin(input: $input, condition: $condition) {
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
export const updatePlugin = /* GraphQL */ `
  mutation UpdatePlugin(
    $input: UpdatePluginInput!
    $condition: ModelPluginConditionInput
  ) {
    updatePlugin(input: $input, condition: $condition) {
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
export const deletePlugin = /* GraphQL */ `
  mutation DeletePlugin(
    $input: DeletePluginInput!
    $condition: ModelPluginConditionInput
  ) {
    deletePlugin(input: $input, condition: $condition) {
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
export const createSetting = /* GraphQL */ `
  mutation CreateSetting(
    $input: CreateSettingInput!
    $condition: ModelSettingConditionInput
  ) {
    createSetting(input: $input, condition: $condition) {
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
export const updateSettingAttribute = /* GraphQL */ `
  mutation UpdateSettingAttribute(
    $input: UpdateSettingAttributeInput!
    $condition: ModelSettingConditionInput
  ) {
    updateSettingAttribute(input: $input, condition: $condition) {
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
export const updateOrderSettingAttribute = /* GraphQL */ `
  mutation UpdateOrderSettingAttribute(
    $input: UpdateOrderSettingAttributeInput!
  ) {
    updateOrderSettingAttribute(input: $input) {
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
export const updateSetting = /* GraphQL */ `
  mutation UpdateSetting(
    $input: UpdateSettingInput!
    $condition: ModelSettingConditionInput
  ) {
    updateSetting(input: $input, condition: $condition) {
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
export const deleteSetting = /* GraphQL */ `
  mutation DeleteSetting(
    $input: DeleteSettingInput!
    $condition: ModelSettingConditionInput
  ) {
    deleteSetting(input: $input, condition: $condition) {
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
export const createDailyStat = /* GraphQL */ `
  mutation CreateDailyStat($input: CreateDailyStatInput!) {
    createDailyStat(input: $input) {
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
export const createStat = /* GraphQL */ `
  mutation CreateStat($input: CreateStatInput!) {
    createStat(input: $input) {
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
export const incrementStat = /* GraphQL */ `
  mutation IncrementStat($input: IncrementStatInput!) {
    incrementStat(input: $input) {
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
export const sendEmail = /* GraphQL */ `
  mutation SendEmail($input: SendEmailInput!) {
    sendEmail(input: $input)
  }
`;
export const cognitoSaveAndSendAuthCode = /* GraphQL */ `
  mutation CognitoSaveAndSendAuthCode(
    $input: CognitoSaveAndSendAuthCodeInput!
  ) {
    cognitoSaveAndSendAuthCode(input: $input)
  }
`;
export const createUser = /* GraphQL */ `
  mutation CreateUser(
    $input: CreateUserInput!
    $condition: ModelUserConditionInput
  ) {
    createUser(input: $input, condition: $condition) {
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
export const updateUser = /* GraphQL */ `
  mutation UpdateUser(
    $input: UpdateUserInput!
    $condition: ModelUserConditionInput
  ) {
    updateUser(input: $input, condition: $condition) {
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
export const updateUserSelf = /* GraphQL */ `
  mutation UpdateUserSelf($input: UpdateUserSelfInput!) {
    updateUserSelf(input: $input) {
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
export const inviteUserToOrg = /* GraphQL */ `
  mutation InviteUserToOrg($input: InviteUserToOrgInput!) {
    inviteUserToOrg(input: $input) {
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
export const addUserToOrg = /* GraphQL */ `
  mutation AddUserToOrg($input: AddUserToOrgInput!) {
    addUserToOrg(input: $input) {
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
export const updateUserOrgRole = /* GraphQL */ `
  mutation UpdateUserOrgRole($input: UpdateUserOrgRoleInput!) {
    updateUserOrgRole(input: $input) {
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
export const removeUserFromOrg = /* GraphQL */ `
  mutation RemoveUserFromOrg($input: RemoveUserFromOrgInput!) {
    removeUserFromOrg(input: $input) {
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
