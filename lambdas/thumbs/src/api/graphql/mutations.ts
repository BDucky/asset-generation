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
        sourceListingId
        source
        integrationId
        integrationAttributes
        demoKey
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
      }
      designCount
      listingThumbnail
      createdAt
      updatedAt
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
      source
      type
      status
      integrationUserId
      credentials
      attributes
      createdAt
      updatedAt
      expirationTime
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
      ephemeralState
      lastLogin
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;