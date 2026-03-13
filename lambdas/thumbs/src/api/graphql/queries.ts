export const getIntegrationMeta = /* GraphQL */ `
  query GetIntegrationMeta($integrationId: ID!) {
    getIntegrationMeta(integrationId: $integrationId) {
      integrationId
      orgId
      source
      type
      status
      integrationUserId
      credentials
      attributes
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
      listingThumbnail
      migrationVersion
      createdAt
      updatedAt
      __typename
    }
  }
`;