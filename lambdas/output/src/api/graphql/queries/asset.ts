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
      createdAt
      updatedAt
      expirationTime
      __typename
    }
  }
`;