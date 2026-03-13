# pylint: disable=bare-except
# pylint: disable=invalid-name
# pylint: disable=line-too-long
# pylint: disable=logging-not-lazy
# pylint: disable=missing-module-docstring
# pylint: disable=missing-function-docstring
# pylint: disable=logging-fstring-interpolation

import json
import pusher
import logging
import os
import traceback
import asyncio
import urllib3
import hashlib
import boto3
from urllib.parse import unquote, unquote_plus
from fontTools.ttLib import TTFont
from .sqs import sqs_send_message
from .utility import (
    convertWoff2,
    generateRandomString,
    generateThumbnail,
    isNoneOrEmpty,
    fetchAGDMapping,
    findAvailableUnicode,
    getDataFromReturnedError,
    clampCoordinate,
)
from .services import (
    createAsset,
    deleteAsset,
    getAssetByChecksum,
    getAssetDetail,
)

logger = logging.getLogger()
logger.setLevel(logging.INFO)
http = urllib3.PoolManager()


def getFontSettings(_weight, _italicangle, _macstyle, _fontname):
    weight = str(_weight).upper()

    lockWeight = True if ('BOLD' in weight) | ('BLACK' in weight) else None

    settings = {
        'lockWeight': lockWeight,
        'lockItalic': True if _italicangle != 0 else None
    }

    match int(_macstyle):
        case 1:
            settings['lockWeight'] = True
        case 2:
            settings['lockItalic'] = True
        case -1:
            if _fontname:
                fontnames = _fontname.split('-')
                fontStyle = fontnames[fontnames.lent - 1].upper()

                if lockWeight:
                    settings.lockWeight = True
                if 'ITALIC' in fontStyle:
                    settings.lockItalic = True

    return settings

def cleanNameTables(nameTable):
    try:
        MAX_NAME_TABLE_SIZE = 65536 #64KB
        currentSize = 0
        records = []

        for record in nameTable.names:
            try:
                if record.nameID not in [11, 12]:
                    records.append(record)
                    continue

                stringData = record.string if isinstance(record.string, bytes) else record.string.encode('utf-8', errors='ignore')
                recordSize = 12 + len(stringData)
                if currentSize + recordSize > MAX_NAME_TABLE_SIZE:
                    logger.warning(f"Skipping record: {record.nameID} due to size limit")
                    break

                records.append(record)
                currentSize += recordSize
            except Exception:
                continue

        logger.info(f"Name table: nameTable.names {len(nameTable.names)} records, {len(records)} records kept, {currentSize} bytes for URLs")
        return records
    except Exception as nameError:
        logger.warning(f"Could not clean URL records: {nameError}")

def repairFontWithFontTools(inputFileTmp, outputFileTmp):
    logger.info(f"Repairing font with FontTools: {inputFileTmp}")
    fontOriginal = TTFont(inputFileTmp, lazy=False)
    INT16_MIN = -32768
    INT16_MAX = 32767

    try:
        if 'glyf' in fontOriginal:
            glyf = fontOriginal['glyf']
            for glyphName in fontOriginal.getGlyphOrder():
                if glyphName not in glyf:
                    continue

                glyph = glyf[glyphName]
                if glyph.numberOfContours == 0:
                    continue

                try:
                    if hasattr(glyph, 'coordinates'):
                        coords = glyph.coordinates
                        needsFix = False
                        for i, (x, y) in enumerate(coords):
                            if x < INT16_MIN or x > INT16_MAX or y < INT16_MIN or y > INT16_MAX:
                                coords[i] = (clampCoordinate(x), clampCoordinate(y))
                                needsFix = True

                        if needsFix:
                            glyph.coordinates = coords

                    if hasattr(glyph, 'xMin'):
                        glyph.xMin = clampCoordinate(glyph.xMin)
                        glyph.xMax = clampCoordinate(glyph.xMax)
                        glyph.yMin = clampCoordinate(glyph.yMin)
                        glyph.yMax = clampCoordinate(glyph.yMax)
                except Exception:
                    pass

        if 'head' in fontOriginal:
            head = fontOriginal['head']
            xMin = clampCoordinate(head.xMin)
            xMax = clampCoordinate(head.xMax)
            yMin = clampCoordinate(head.yMin)
            yMax = clampCoordinate(head.yMax)

            if xMin >= xMax:
                xMin = min(xMin, -1000)
                xMax = max(xMax, 1000)

            if yMin >= yMax:
                yMin = min(yMin, -1000)
                yMax = max(yMax, 1000)

            logger.warning(f"Invalid x bounding box: xMin={xMin}, xMax={xMax}, fixing...")
            logger.warning(f"Invalid y bounding box: yMin={yMin}, yMax={yMax}, fixing...")
            head.xMin = xMin
            head.xMax = xMax
            head.yMin = yMin
            head.yMax = yMax
        
        if 'glyf' not in fontOriginal:
            fontOriginal.recalcBBoxes = False

        # Normalize contour winding directions before saving
        try:
            normalizeGlyphContours(fontOriginal)
        except Exception as normError:
            logger.warning(f"normalizeGlyphContours failed during repair (non-fatal): {normError}")

        fontOriginal.flavor = 'woff'
        fontOriginal.save(outputFileTmp)
        fontOriginal.close()
        logger.info(f"FontTools repair successfully: {inputFileTmp} → {outputFileTmp}")
        return outputFileTmp
    except Exception as error:
        logging.error(f"FontTools repair failed: {error} {inputFileTmp} → {outputFileTmp}")
        fontOriginal.close()
        raise

def normalizeGlyphContours(font):
    """Normalize contour winding directions for correct nonzero fill-rule rendering.

    TrueType fonts use the non-zero winding rule. For correct rendering:
    - Outer contours must be clockwise (positive signed area in Y-up coords)
    - Inner contours (holes) must be counterclockwise (negative signed area)

    This function detects and corrects wrongly-wound contours using the
    shoelace formula for signed area and bounding box containment for nesting.

    Only processes TrueType (glyf) fonts. CFF fonts use even-odd fill rule
    and don't need winding normalization.
    """
    if 'glyf' not in font:
        logger.info("normalizeGlyphContours: No glyf table found (CFF font), skipping")
        return

    glyf = font['glyf']
    fixedCount = 0

    for glyphName in font.getGlyphOrder():
        if glyphName not in glyf:
            continue

        glyph = glyf[glyphName]

        # Skip composite glyphs and empty glyphs
        if glyph.numberOfContours <= 0:
            continue

        if not hasattr(glyph, 'coordinates') or not hasattr(glyph, 'endPtsOfContours'):
            continue

        if not glyph.endPtsOfContours or not glyph.coordinates:
            continue

        coords = list(glyph.coordinates)
        flags = list(glyph.flags)
        endPts = list(glyph.endPtsOfContours)

        # Split into contours
        contourRanges = []
        startIdx = 0
        for endIdx in endPts:
            contourRanges.append((startIdx, endIdx))
            startIdx = endIdx + 1

        if len(contourRanges) <= 1:
            # Single contour — no inner/outer distinction needed
            continue

        # Calculate signed area and bounding box for each contour
        contourData = []
        for ci, (start, end) in enumerate(contourRanges):
            pts = [(coords[i][0], coords[i][1]) for i in range(start, end + 1)]

            # Signed area using shoelace formula
            # Positive = clockwise in Y-up (outer), Negative = counterclockwise (inner/hole)
            area = 0.0
            n = len(pts)
            if n < 3:
                contourData.append({'index': ci, 'start': start, 'end': end, 'area': 0, 'bbox': (0, 0, 0, 0), 'depth': 0})
                continue

            for i in range(n):
                j = (i + 1) % n
                area += pts[i][0] * pts[j][1]
                area -= pts[j][0] * pts[i][1]
            area /= 2.0

            # Bounding box
            xs = [p[0] for p in pts]
            ys = [p[1] for p in pts]
            bbox = (min(xs), min(ys), max(xs), max(ys))

            contourData.append({
                'index': ci,
                'start': start,
                'end': end,
                'area': area,
                'bbox': bbox,
                'depth': 0,
            })

        # Determine nesting depth: count how many other contours contain each one
        def bbox_contains(outer, inner):
            return (outer[0] <= inner[0] and outer[1] <= inner[1] and
                    outer[2] >= inner[2] and outer[3] >= inner[3])

        for i, cd in enumerate(contourData):
            depth = 0
            for j, other in enumerate(contourData):
                if i == j:
                    continue
                if bbox_contains(other['bbox'], cd['bbox']):
                    depth += 1
            cd['depth'] = depth

        # Normalize winding: even depth = outer (CW, positive area),
        # odd depth = inner/hole (CCW, negative area)
        glyphFixed = False
        for cd in contourData:
            isOuter = (cd['depth'] % 2) == 0
            isCW = cd['area'] > 0

            if (isOuter and not isCW) or (not isOuter and isCW):
                # Wrong direction: reverse this contour's coordinates and flags
                start = cd['start']
                end = cd['end']
                # Reverse the coordinates and flags for this contour segment
                contourCoords = coords[start:end + 1]
                contourFlags = flags[start:end + 1]
                contourCoords.reverse()
                contourFlags.reverse()
                coords[start:end + 1] = contourCoords
                flags[start:end + 1] = contourFlags
                glyphFixed = True

        if glyphFixed:
            from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
            glyph.coordinates = GlyphCoordinates(coords)
            glyph.flags = bytearray(flags)
            fixedCount += 1

    if fixedCount > 0:
        logger.info(f"normalizeGlyphContours: Fixed winding in {fixedCount} glyphs")
    else:
        logger.info("normalizeGlyphContours: All glyphs already have correct winding")


def convertFontByFontTools(inputFileTmp, outputFileTmp):
    logger.info(f"Start convertFont by FontTools: {inputFileTmp}")
    try:
        fontOriginal = TTFont(inputFileTmp)
        cmapTable = None
        for table in fontOriginal["cmap"].tables:
            if table.format in [4, 12]:
                cmapTable = table
        if not cmapTable:
            raise Exception("No valid cmap table found! The font might be corrupted or may not support cmap.")

        _unicode = 57346
        maxPrivateUseArea = 63742  # https://en.wikipedia.org/wiki/Private_Use_Areas
        unicodesExist = set()
        unicodesExist.update(cmapTable.cmap.keys())
        for glyphName in fontOriginal.getGlyphOrder():
            if glyphName in [".notdef", ".null", "NULL", "nonmarkingreturn"]:
                continue

            if glyphName not in cmapTable.cmap.values():
                _unicode = findAvailableUnicode(_unicode, unicodesExist)
                if _unicode >= maxPrivateUseArea:
                    logger.warning(f"No space left in PUA, skipping glyph: {glyphName}")
                    continue

                cmapTable.cmap[_unicode] = glyphName
                unicodesExist.add(_unicode)

        glyphsToRename = [g for g in fontOriginal.getGlyphOrder() if g.startswith("glyph")]
        if len(glyphsToRename) > 0:
            AGD_MAPPING = fetchAGDMapping()
            existingGlyphNames = set(fontOriginal.getGlyphOrder())
            unicodeToName = {}

            for unicodeValue, glyphName in cmapTable.cmap.items():
                if glyphName in glyphsToRename:
                    newName = AGD_MAPPING.get(unicodeValue, f"uni{unicodeValue:04X}")
                    while newName in existingGlyphNames:
                        newName += "_"
                    unicodeToName[glyphName] = newName
                    existingGlyphNames.add(newName)

            for oldName, newName in unicodeToName.items():
                if 'glyf' in fontOriginal and oldName in fontOriginal["glyf"].glyphs:
                    fontOriginal["glyf"].glyphs[newName] = fontOriginal["glyf"].glyphs.pop(oldName)

                cmapTable.cmap = {k: (newName if v == oldName else v) for k, v in cmapTable.cmap.items()}
                if oldName in fontOriginal.glyphOrder:
                    fontOriginal.glyphOrder[fontOriginal.glyphOrder.index(oldName)] = newName

        if 'name' in fontOriginal:
            nameTable = fontOriginal['name']
            records = cleanNameTables(nameTable)
            if records:
                nameTable.names = records

        # Normalize contour winding directions before saving
        # This prevents glyph fill issues (filled counters) in SVG/PNG/JPG exports
        try:
            normalizeGlyphContours(fontOriginal)
        except Exception as normError:
            logger.warning(f"normalizeGlyphContours failed (non-fatal): {normError}")

        fontOriginal.flavor = "woff"
        fontOriginal.save(outputFileTmp)
        fontOriginal.close()
        logger.info(f"Done convertFont by FontTools: {inputFileTmp} → {outputFileTmp}")
        return outputFileTmp

    except Exception as error:
        # logging.error("convertFontByFontTools: %s", exc_info=error)
        return repairFontWithFontTools(inputFileTmp, outputFileTmp)

def getAttributeFont(inputFileTmp):
    fontOriginal = TTFont(inputFileTmp)
    tableNamesInfo = fontOriginal['name']
    tableHeadInfo = fontOriginal['head']
    tableMaxpInfo = fontOriginal['maxp']
    tablePostInfo = fontOriginal['post']

    fontLicense = licenseOriginal = tableNamesInfo.getDebugName(14)
    if fontLicense is not None and fontLicense.find('www.apache.org') != -1:
        fontLicense = 'https://www.apache.org/licenses/LICENSE-2.0'
    else:
        fontLicense = 'https://scripts.sil.org/cms/scripts/page.php?site_id=nrsi&id=OFL'

    weight = tableNamesInfo.getDebugName(2)
    italicangle = int(tablePostInfo.italicAngle)
    macstyle = tableHeadInfo.macStyle
    fontname = tableNamesInfo.getDebugName(4)

    return {
        "fontname": fontname,
        "origFontfamily": tableNamesInfo.getDebugName(4),
        "fontfamily":  'font-' + generateRandomString(size = 10),
        "weight": weight,
        "fontversion": tableHeadInfo.fontRevision,
        "glyphsLength": tableMaxpInfo.numGlyphs,
        "macstyle": tableHeadInfo.macStyle,
        "italicangle": italicangle,
        "license": fontLicense,
        "licenseOriginal": licenseOriginal,
        "settings": getFontSettings(weight, italicangle, macstyle, fontname)
    }

def getFontName(isCorjl1, metadata, fontAttrs, fileNameNoExtension):
    if isCorjl1 is True and 'name' in metadata:
        return unquote(metadata['name'])

    if 'replace_asset_id' in metadata and 'name' in metadata:
        return unquote(metadata['name'])

    fontName = fontAttrs.get("fontname")
    if isNoneOrEmpty(fontName) is False:
        return fontName

    origFontFamily = fontAttrs.get("origFontfamily")
    if isNoneOrEmpty(origFontFamily) is False:
        return origFontFamily

    return unquote(fileNameNoExtension)

async def replaceAssetVariations(assetId):
    assetDetail = getAssetDetail({
        'assetId': assetId,
        'assetType': 'FONT',
        'assetVariations': ['ORIGINAL'],
    })
    logger.info('getAssetDetail: ' + json.dumps(assetDetail))
    if assetDetail is None:
        return None

    assetVariationOriginal = assetDetail['assetVariations'][0]

    randomString = generateRandomString(size=16)
    pathDirTmp = f"/tmp/{randomString[:4]}/"
    pathOriginalTmp = f"{pathDirTmp}{assetDetail['filename']}"
    pathOptimizedTmp = f"{pathDirTmp}{assetDetail['name']}.woff"
    pathThumbnailTmp = f"{pathDirTmp}{assetDetail['name']}.png"

    s3KeyPrefix = f"{randomString[:2]}/{randomString}"
    s3KeyOriginal = f"restricted/{assetVariationOriginal['filePath']}"
    s3KeyOptimized = f"assets/org/{assetDetail['orgId']}/font/optimized/{s3KeyPrefix}.woff"
    s3KeyThumbnail = f"assets/org/{assetDetail['orgId']}/font/thumb/{s3KeyPrefix}.png"

    os.mkdir(pathDirTmp)
    s3Bucket = os.getenv('S3_USER_CONTENT_BUCKET')
    s3Client = boto3.client('s3')
    s3Object = s3Client.get_object(Bucket=s3Bucket, Key=s3KeyOriginal)

    with open(pathOriginalTmp, 'wb') as f:
        f.write(s3Object['Body'].read())

    convertFontByFontTools(pathOriginalTmp, pathOptimizedTmp)

    generateThumbnail(pathOriginalTmp, pathThumbnailTmp, assetDetail['name'])

    s3Client.put_object(
        Bucket=s3Bucket,
        Body=open(pathOptimizedTmp, 'rb'),
        Key=f"public/{s3KeyOptimized}",
        ContentType='font/woff',
        CacheControl='no-cache',
    )

    s3Client.put_object(
        Bucket=s3Bucket,
        Body=open(pathThumbnailTmp, 'rb'),
        Key=f"public/{s3KeyThumbnail}",
        ContentType='image/png',
        CacheControl='no-cache',
    )

    assetVariations = [
        assetVariationOriginal,
        {
            'assetVariation': 'OPTIMIZED',
            'filePath': s3KeyOptimized,
            'fileSize': os.path.getsize(pathOptimizedTmp),
        },
        {
            'assetVariation': 'THUMBNAIL',
            'filePath': s3KeyThumbnail,
            'fileSize': os.path.getsize(pathThumbnailTmp),
        },
    ]
    logger.info('AssetVariations: ' + json.dumps(assetVariations))
    return assetVariations

async def processFontUpload(record):
    s3UserUploadKey = unquote_plus(record['s3']['object']['key'])
    splitTup = os.path.splitext(os.path.basename(s3UserUploadKey))
    fileNameFont = ''.join(splitTup)
    fileNameNoExtension = splitTup[0]

    fileExtension = splitTup[1].replace('.', '')
    fileExtension = fileExtension.lower() if fileExtension else ""

    allowedExtensions = ["otf", "ttf", "woff", 'woff2']
    if not fileExtension in allowedExtensions:
        raise Exception("File not support")

    s3DestinationBucket = os.getenv('S3_USER_CONTENT_BUCKET')
    s3UserUploadBucketName = record['s3']['bucket']['name']
    s3Client = boto3.client('s3')
    s3Object = s3Client.get_object(
        Bucket=s3UserUploadBucketName,
        Key=s3UserUploadKey
    )

    eTag = record['s3']['object']['eTag']
    checksum = ''
    orgId = '0'
    sourceFont = 'DESIGNER_UPLOADED'
    metadata = s3Object['Metadata']

    if 'org_id' in metadata:
        orgId = metadata['org_id']

    if 'source' in metadata:
        sourceFont = metadata['source']

    logger.info('metadata: ' + json.dumps(metadata))
    tmpDirPath = f"/tmp/{generateRandomString(size=4)}/"
    inputFileTmp = tmpDirPath + fileNameFont
    outputFileTmp = f"{tmpDirPath}{fileNameNoExtension}.woff"
    outputThumTmp = f"{tmpDirPath}{fileNameNoExtension}.png"

    os.mkdir(tmpDirPath)

    with open(inputFileTmp, "wb") as f:
        f.write(s3Object['Body'].read())

    with open(inputFileTmp, 'rb') as f:
        bytesData = f.read()
        checksum = hashlib.md5(bytesData).hexdigest() + '-' + generateRandomString(size=4)
        logger.info('checksum gen: ' + checksum)

    isCorjl1 = 'corjl_version' in metadata and metadata['corjl_version'] == '1'
    isNoNotify = 'no_notify' in metadata and metadata['no_notify'] == 'true'

    assetByChecksum = getAssetByChecksum(checksum, 'FONT')
    logger.info('assetByChecksum: ' + json.dumps(assetByChecksum))
    if assetByChecksum:
        fontName = metadata['name'] if 'name' in metadata else fileNameNoExtension
        fontName = unquote(fontName)

        attrs = assetByChecksum['attributes']
        currentAttrs = json.loads(attrs) if attrs else {}
        currentAttrs['source'] = sourceFont

        if isCorjl1:
            currentAttrs['isMigration'] = True
            currentAttrs['fontname'] = fontName

        attrs = json.dumps(currentAttrs)
        assetInput = {
            'notify': not isNoNotify,
            'assetType': 'FONT',
            'assetSubType': 'WOFF',
            'assetVariations': [],
            'name': fontName,
            'filename': fileNameFont,
            'orgId': orgId,
            'checksum': checksum,
            'attributes': attrs,
            'eTag': eTag,
        }
        return assetInput

    ContentType = f"font/{fileExtension}"

    randomString = generateRandomString(size=16)
    prefix = f"{randomString[:2]}/{randomString}"
    publicPath = f"public/assets/org/{orgId}/font"
    restrictedPath = f"restricted/assets/org/{orgId}/font"

    copyOriginalToKey = f"{restrictedPath}/original/{prefix}.{fileExtension}"
    optimizedKey = f"{publicPath}/optimized/{prefix}.woff"
    thumbKey = f"{publicPath}/thumb/{prefix}.png"
    logger.info('copyOriginalToKey: ' + copyOriginalToKey)
    logger.info('optimizedKey: ' + optimizedKey)
    logger.info('thumbKey: ' + thumbKey)

    fontAttributes = getAttributeFont(inputFileTmp)
    fontAttributes['fileSize'] = os.path.getsize(inputFileTmp)
    fontAttributes['source'] = sourceFont
    fontAttributes['format'] = fileExtension

    fontName = getFontName(isCorjl1, metadata, fontAttributes, fileNameNoExtension)
    if isCorjl1:
        fontAttributes['isMigration'] = True
        fontAttributes['fontname'] = fontName

    logger.info(f"inputFileTmp... {inputFileTmp}")
    logger.info(f"outputFileTmp... {outputFileTmp}")
    logger.info(f"outputThumTmp... {outputThumTmp}")

    if fileExtension == 'woff2':
        convertedToWoff = convertWoff2(inputFilePath=inputFileTmp, outputFilePath=outputFileTmp)
        if convertedToWoff:
            inputFileTmp = outputFileTmp

    try:
        outputFileTmp = inputFileTmp if fileExtension in ['woff', 'woff2'] else convertFontByFontTools(inputFileTmp, outputFileTmp)
    except Exception as error:
        logging.error("Font uploaded by Original... %s", exc_info=error)
        outputFileTmp = inputFileTmp

    isGenThumb = generateThumbnail(inputFileTmp, outputThumTmp, fontAttributes['fontname'])
    if isGenThumb is True:
        s3Client.put_object(
            Bucket=s3DestinationBucket,
            Body=open(outputThumTmp, 'rb'),
            Key=thumbKey,
            ContentType='image/png',
            CacheControl="no-cache",
        )

    s3Client.put_object(
        Bucket=s3DestinationBucket,
        Body=open(outputFileTmp, 'rb'),
        Key=optimizedKey,
        ContentType='font/woff',
        CacheControl="no-cache",
    )
    s3Client.copy_object(
        Bucket=s3DestinationBucket,
        CopySource={'Bucket': s3UserUploadBucketName, "Key": s3UserUploadKey},
        Key=copyOriginalToKey,
        ContentType=ContentType,
        CacheControl="no-cache",
    )

    fileSizeOriginal = fontAttributes['fileSize']
    fileSizeThumb = os.path.getsize(outputThumTmp)
    fileSizeOptimized = os.path.getsize(outputFileTmp)
    logger.info(f"fileSizeOriginal: {fileSizeOriginal}")
    logger.info(f"fileSizeThumb: {fileSizeThumb}")
    logger.info(f"fileSizeOptimized: {fileSizeOptimized}")

    assetVariationOriginal = {
        'assetVariation': 'ORIGINAL',
        'filePath': "/".join(copyOriginalToKey.strip("/").split('/')[1:]),
        'fileSize': fileSizeOriginal,
    }
    assetVariationThumb = {
        'assetVariation': 'THUMBNAIL',
        'filePath': "/".join(thumbKey.strip("/").split('/')[1:]),
        'fileSize': fileSizeThumb,
    }
    assetVariationOptimized = {
        'assetVariation': 'OPTIMIZED',
        'filePath': "/".join(optimizedKey.strip("/").split('/')[1:]),
        'fileSize': fileSizeOptimized,
    }

    attrs = json.dumps(fontAttributes)
    logger.info("attrs: " + attrs)

    assetInput = {
        'notify': not isNoNotify,
        'assetType': 'FONT',
        'assetSubType': 'WOFF',
        'assetVariations': [
            assetVariationOriginal,
            assetVariationThumb,
            assetVariationOptimized,
        ],
        'name': fontName,
        'filename': fileNameFont,
        'orgId': orgId,
        'checksum': checksum,
        'attributes': json.dumps(fontAttributes),
        'eTag': eTag,
    }

    if 'created_at' in metadata:
        assetInput['createdAt'] = metadata['created_at']

    if 'updated_at' in metadata:
        assetInput['updatedAt'] = metadata['updated_at']

    return assetInput

async def updateOrCreateAssetForCorjl1(metadata, asset):
    if 'corjl_version' not in metadata or metadata['corjl_version'] != '1':
        return

    domain = os.environ.get('DOMAIN_CORJL1_CALLBACK', 'https://api.corjl.com')

    endpoint = f"{domain}/api/migrations/assets"
    if 'corjl1_asset_id' in metadata:
        endpoint = f"{endpoint}/update-corjl2-asset-id/{metadata['corjl1_asset_id']}"
    else:
        endpoint = f"{endpoint}/upload-corjl2-asset"

    logger.info('Endpoint: ' + endpoint)

    headers = {
        "Content-Type": 'application/json',
        "x-orgid": metadata['org_id'],
        "x-userid": metadata['corjl1_user_id'],
    }

    attributes = {}
    if 'attributes' in asset:
        attributes = json.loads(asset['attributes'])

    payload = {
        'orgId': metadata['org_id'],
        'userId': metadata['corjl1_user_id'],
        'corjl2AssetId': asset['assetId'],
        'assetType': metadata['asset_type'],
        'assetSubType': metadata['asset_sub_type'],
        'dataSources': metadata['data_sources'],
        'attributes': attributes,
    }

    if 'source' in metadata:
        payload['source'] = metadata['source']

    if 'payload' in metadata:
        payload['payload'] = metadata['payload']

    # response = http.request(
    #     method = "POST",
    #     url = endpoint,
    #     headers=headers,
    #     body=json.dumps(payload).encode('UTF-8')
    # )

    # responseData = response.data.decode('utf-8')
    # logger.info(f'updateOrCreateAssetForCorjl1 Corjl 1 Response Data: {responseData}')
    # return json.loads(response.data)

async def handlerReplaceAssetId(createAssetInput):
    try:
        logger.info('handlerReplaceAssetId: ' + json.dumps(createAssetInput))
        if 'assetId' not in createAssetInput:
            return

        assetByChecksum = getAssetByChecksum(createAssetInput['checksum'], 'FONT')
        logger.info('getAssetByChecksum: ' + json.dumps(assetByChecksum))
        if assetByChecksum:
            randomString = generateRandomString(size=4)
            assetVariations = await replaceAssetVariations(assetByChecksum['assetId'])
            createAssetInput['assetVariations'] = assetVariations
            createAssetInput['checksum'] = f"{createAssetInput['checksum']}-{randomString}-replaced"

        deleteAssetInput = {
            'orgId': createAssetInput['orgId'],
            'assetId': createAssetInput['assetId'],
            'maintainAssociations': True,
        }
        logger.info('deleteAssetInput: ' + json.dumps(deleteAssetInput))
        deleteAssetResult = deleteAsset(deleteAssetInput)
        logger.info('deleteAssetResult: ' + json.dumps(deleteAssetResult))

        logger.info('createAssetInput: ' + json.dumps(createAssetInput))
        createAssetResult = createAsset(createAssetInput)
        logger.info('createAssetResult: ' + json.dumps(createAssetResult))

        assetAttributes = json.loads(createAssetInput['attributes']) if createAssetInput['attributes'] else {}
        if assetAttributes['isMigration']:
            endpoint = os.environ.get('DOMAIN_CORJL1_CALLBACK')
            if endpoint is None:
                return

            endpoint = f"{endpoint}/api/admin/corjl2/replace-font"
            logger.info('Endpoint: ' + endpoint)
            payload = {
                'org_id': createAssetInput['orgId'],
                'replace_asset_id': createAssetInput['assetId'],
            }
            response = http.request(
                method='POST',
                url=endpoint,
                headers={
                    'Content-Type': 'application/json',
                    'x-userpoolid': os.environ.get('USER_POOL_ID'),
                },
                body=json.dumps(payload).encode('UTF-8'),
            )

            responseData = response.data.decode('utf-8')
            logger.info(f'handlerReplaceAsset Corjl 1 Response Data: {responseData}')
    except Exception as error:
        logging.error("handlerReplaceAsset Error: %s", exc_info=error)

async def fontHandler(record):
    key = unquote_plus(record['s3']['object']['key'])
    bucket = record['s3']['bucket']['name']
    logger.info('key: ' + key)
    logger.info('bucket: ' + bucket)
    s3Object = boto3.client('s3').get_object(Bucket=bucket, Key=key)
    metadata = s3Object['Metadata']

    try:
        assetInput = await processFontUpload(record=record)

        setIds = []
        if 'tags' in metadata:
            setIds = json.loads(metadata['tags'])

        if 'set_id' in metadata and metadata['set_id'] and metadata['set_id'].strip():
            setIds.append(metadata['set_id'])

        if len(setIds) > 0:
            assetInput['itemSets'] = list(set(setIds))

        logger.info('assetInput: ' + json.dumps(assetInput))

        if assetInput['orgId'].startswith('GS') and 'user_id' in metadata:
            assetInput['cognitoUserId'] = metadata['user_id']

        if 'replace_asset_id' in metadata and metadata['replace_asset_id']:
            assetInput['assetId'] = metadata['replace_asset_id']
            return await handlerReplaceAssetId(assetInput)

        result = createAsset(assetInput)
        asset = result['data']['createAsset']
        logger.info('createAsset: ' + json.dumps(asset))

        if asset:
            await updateOrCreateAssetForCorjl1(metadata, asset)
        else:
            asset = getDataFromReturnedError(result)
            if asset is not None and 'assetId' in asset:
                logger.info('Duplicate Asset Uploaded: ' + json.dumps(asset))
                await updateOrCreateAssetForCorjl1(metadata, asset)
    except Exception as error:
        logging.error("Error fontHandler... %s", exc_info=error)
        message_body = json.dumps(
            {
                "error": traceback.format_exc(),
                "extraData": {
                    "key": key,
                    "bucket": bucket,
                    "metadata": metadata,
                },
                "tags": {},
            }
        )
        logger.info(f"asset error{message_body}")
        pusherClient = pusher.Pusher(
            app_id=os.getenv('PUSHER_APP_ID'),
            key=os.getenv('PUSHER_APP_KEY'),
            secret=os.getenv('PUSHER_APP_SECRET'),
            cluster=os.getenv('PUSHER_APP_CLUSTER'),
            ssl=True
        )

        filename = key.split('/')[-1]
        name = metadata['name'] if 'name' in metadata else filename.split('.')[0]

        pusherChannel = metadata['user_id'] if metadata['org_id'].startswith('GS') else metadata['org_id']
        pusherClient.trigger(metadata['org_id'], 'FONT-uploaded', {
            'asset': {
                'assetType': 'FONT',
                'filename': filename,
                'name': name,
                'eTag': record['s3']['object']['eTag'],
            },
            'status': {
                'code': 415,
                'message': 'Unable To Process Asset',
            }
        })

        sqsQueueUrl = os.getenv('SENTRY_SQS_URL')
        sqs_send_message(queue_url=sqsQueueUrl, message_body=message_body)

async def main(event):
    logger.info('event: ' + json.dumps(event))
    tasks = []

    for record in event['Records']:
        tasks.append(fontHandler(record=record))

    await asyncio.gather(*tasks)

def handler(event, context):
    asyncio.run(main(event))
