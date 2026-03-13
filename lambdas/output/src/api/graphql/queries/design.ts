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
      orgId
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

export const getOrder = /* GraphQL */ `
  query GetOrder($orderId: ID!) {
    getOrder(orderId: $orderId) {
      orderId
      designs {
        designId
        listingId
        lineItem
        sortIndex
        buyerDesignId
        designStatus
        designListingAttributes
        designName
        thumbnailFilePath
        downloadsAllowed
        downloadsUsed
        expirationDate
        listingDesignType
      }
      orgId
      orderClaimCode
      legacyOrderId
      sourceAttributes
      source
      sourceOrderId
      status
      importPending
      workflowStatus
      createdAt
      updatedAt
    }
  }
`;