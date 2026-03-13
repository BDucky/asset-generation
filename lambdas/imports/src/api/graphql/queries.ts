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
        pageMap {
          pageId
          name
          primary
          pageThumbnailFilePath
        }
        designName
        pixelsPerUnit
        displayUnit
        defaultPageRows
        defaultPageColumns
        defaultPageHeight
        defaultPageWidth
        defaultPageBleed
        defaultDisplayPageBleed
        defaultSectionHeight
        defaultSectionWidth
        editorType
        designType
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
      }
    }
  }
`;