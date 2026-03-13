import json
import logging
import os
import asyncio
import boto3
from .utility import generateRandomString, generateThumbnail
from .services import getAssetDetail, updateAsset, updateAssetVariation

logger = logging.getLogger()
logger.setLevel(logging.INFO)

async def generateThumbFont(inputThumbFont):
    try:
        s3DestinationBucket = os.getenv('S3_USER_CONTENT_BUCKET')
        s3Client = boto3.client('s3')
        s3Object = s3Client.get_object(
            Bucket=s3DestinationBucket,
            Key=inputThumbFont['key']
        )

        splitTup = os.path.splitext(os.path.basename(inputThumbFont['key']))
        fileNameFont = ''.join(splitTup)
        fileNameNoExtension = splitTup[0]
        tmpDirPath = f"/tmp/{generateRandomString(size=4)}/"
        inputFileTmp = tmpDirPath + fileNameFont
        outputThumTmp = f"{tmpDirPath}{fileNameNoExtension}.png"

        os.mkdir(tmpDirPath)

        with open(inputFileTmp, "wb") as f:
            f.write(s3Object['Body'].read())

        randomString = generateRandomString(size=16)
        prefix = f"{randomString[:2]}/{randomString}"
        publicPath = f"public/assets/org/{inputThumbFont['orgId']}/font"
        thumbKey = f"{publicPath}/thumb/{prefix}.png"

        isGenThumb = generateThumbnail(inputFileTmp, outputThumTmp, inputThumbFont['text'])
        if isGenThumb is True:
            s3Client.put_object(
                Bucket=s3DestinationBucket,
                Body=open(outputThumTmp, 'rb'),
                Key=thumbKey,
                ContentType='image/png',
                CacheControl="no-cache",
            )

        fileSizeThumb = os.path.getsize(outputThumTmp)

        assetVariationThumb = {
            'assetVariation': 'THUMBNAIL',
            'filePath': "/".join(thumbKey.strip("/").split('/')[1:]),
            'fileSize': fileSizeThumb,
        }

        logger.info('assetVariationThumb: ' + json.dumps(assetVariationThumb))
        return assetVariationThumb
    except Exception as error:
        logging.error("Error fontHandler... %s", exc_info=error)
        return None

async def renameFontHandler(record):
    input = json.loads(record['body'])
    logger.info('input: ' + json.dumps(input))

    try:
        newName = input['newName']
        assetDetail = getAssetDetail({
            'assetId': input['assetId'],
            'assetType': 'FONT',
            'assetVariations': ['OPTIMIZED'],
        })
        logger.info('assetDetail: ' + json.dumps(assetDetail))
        if assetDetail is None:
            return

        inputThumbFont = {
            'orgId': assetDetail['orgId'],
            'text': newName,
        }
        for variation in assetDetail['assetVariations']:
            if variation['assetVariation'] == 'OPTIMIZED':
                inputThumbFont['key'] = f"public/{variation['filePath']}"
                break

        updateAssetVariationInput = await generateThumbFont(inputThumbFont)
        if updateAssetVariationInput is None:
            return

        updateAssetVariationInput['assetId'] = assetDetail['assetId']
        logger.info('updateAssetVariationInput: ' + json.dumps(updateAssetVariationInput))
        updateAssetVariationResult = updateAssetVariation(updateAssetVariationInput)
        logger.info('updateAssetVariationResult: ' + json.dumps(updateAssetVariationResult))

        attributes = assetDetail['attributes']
        attributes = json.loads(attributes) if attributes else {}
        attributes['fontname'] = newName
        updateAssetInput = {
            'assetId': assetDetail['assetId'],
            'assetType': assetDetail['assetType'],
            'assetSubType': assetDetail['assetSubType'],
            'name': newName,
            'attributes': json.dumps(attributes),
        }
        logger.info('updateAssetInput: ' + json.dumps(updateAssetInput))
        updateAssetResult = updateAsset(updateAssetInput)
        logger.info('updateAssetResult: ' + json.dumps(updateAssetResult))
        return updateAssetResult
    except Exception as error:
        logging.error("Error renameFontHandler... %s", exc_info=error)

async def main(event):
    logger.info('event: ' + json.dumps(event))
    tasks = []
    for record in event['Records']:
        tasks.append(renameFontHandler(record=record))

    await asyncio.gather(*tasks)

def handler(event, context):
    asyncio.run(main(event))
