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