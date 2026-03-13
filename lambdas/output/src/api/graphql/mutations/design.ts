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

export const updateOrder = /* GraphQL */ `
  mutation UpdateOrder(
    $input: UpdateOrderInput!
    $condition: ModelOrderConditionInput
  ) {
    updateOrder(input: $input, condition: $condition) {
      orderId
      buyerAttributes
      buyerEmail
      buyerOrgId
      buyerId
      orderType
      orderName
      orgId
      orderClaimCode
      source
      sourceAttributes
      sourceOrderId
      status
      createdAt
      updatedAt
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
    }
  }
`;