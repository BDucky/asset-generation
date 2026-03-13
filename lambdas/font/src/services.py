# pylint: disable=invalid-name
# pylint: disable=logging-not-lazy
# pylint: disable=missing-module-docstring
# pylint: disable=missing-function-docstring
# pylint: disable=logging-fstring-interpolation
import os
import json
import urllib3
import logging

logger = logging.getLogger()
logger.setLevel(logging.INFO)
http = urllib3.PoolManager()


def queryGQL(query, variables):
    endpoint = os.environ.get("APPSYNC_API_ENDPOINT")
    apiKey = os.environ.get("APPSYNC_API_KEY")
    payload = {"query": query, "variables": variables}
    resp = http.request(
        method="POST",
        url=endpoint,
        headers={"x-api-key": apiKey},
        body=json.dumps(payload).encode("UTF-8"),
    )
    data = json.loads(resp.data)
    return data


def createAsset(inputData):
    query = """
        mutation CreateAsset($input: CreateAssetInput!) {
            createAsset(input: $input) {
                assetId
                assetType
                assetSubType
                thumbnailFilePath
                attributes
                name
                filename
                orgId
                orgIcon
                createdAt
                updatedAt
                expirationTime
            }
        }
        """
    result = queryGQL(query, {"input": inputData})
    return result

def getAssetByChecksum(checksum, assetType):
    try:
        query = """
            query GetAssetByChecksum($checksum: String!, $assetType: AssetType!) {
                getAssetByChecksum(checksum: $checksum, assetType: $assetType) {
                assetId
                assetType
                assetSubType
                attributes
                checksum
                name
                filename
                orgId
                }
            }
            """
        result = queryGQL(query, {"checksum": checksum, "assetType": assetType})
        return result.get("data", {}).get("getAssetByChecksum")
    except Exception as e:
        logger.info(f"Error: {e}")
        return None

def deleteAsset(deleteAssetInput):
    query = """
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
            migrationVersion
            createdAt
            updatedAt
            expirationTime
            __typename
            }
        }
        """
    result = queryGQL(query, {"input": deleteAssetInput})
    return result

def getAssetDetail(getAssetInput):
    try:
        query = """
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
                    }
                    attributes
                    name
                    filename
                    orgId
                }
            }
            """
        result = queryGQL(query, getAssetInput)
        return result.get("data", {}).get("getAsset")
    except Exception as e:
        logger.info(f"Error: {e}")
        return None

def updateAsset(updateAssetInput):
    try:
        query = """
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
                migrationVersion
            }
        }
        """
        result = queryGQL(query, {"input": updateAssetInput})
        return result.get("data", {}).get("updateAsset")
    except Exception as e:
        logger.info(f"Error: {e}")
        return None


def updateAssetVariation(updateAssetVariationInput):
    try:
        query = """
         mutation UpdateAssetVariation($input: AddAssetVariationInput!) {
            updateAssetVariation(input: $input) {
                assetId
                assetType
                assetSubType
                assetVariations {
                    assetVariation
                    filePath
                    fileSize
                }
                thumbnailFilePath
                optimizedFilePath
                watermarkDemo
                filePath
                attributes
                name
                filename
                orgId
            }
        }
        """
        result = queryGQL(query, {"input": updateAssetVariationInput})
        return result.get("data", {}).get("updateAssetVariation")
    except Exception as e:
        logger.info(f"Error: {e}")
        return None
