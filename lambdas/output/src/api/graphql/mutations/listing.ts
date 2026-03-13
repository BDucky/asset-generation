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