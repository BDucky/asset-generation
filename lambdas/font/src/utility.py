# pylint: disable=invalid-name
# pylint: disable=logging-not-lazy
# pylint: disable=missing-module-docstring
# pylint: disable=missing-function-docstring
# pylint: disable=logging-fstring-interpolation
import os
import string
import random
import logging
from io import BytesIO
import urllib.request
from fontTools.ttLib import woff2
from PIL import Image, ImageDraw, ImageFont

logger = logging.getLogger()
logger.setLevel(logging.INFO)

def paramCase(fontName):
    return fontName.replace(" ", "-").lower()

def checkBrokenFont(fontPath):
    try:
        font = ImageFont.truetype(fontPath)

        left_a, top_a, right_a, bottom_a = font.getbbox("a")
        w_a = max(1, right_a - left_a)
        h_a = max(1, bottom_a - top_a)

        img_a = Image.new("L", (w_a, h_a), 255)
        draw_a = ImageDraw.Draw(img_a)
        draw_a.text((-left_a, -top_a), "a", font=font)

        left_b, top_b, right_b, bottom_b = font.getbbox("b")
        w_b = max(1, right_b - left_b)
        h_b = max(1, bottom_b - top_b)

        if img_a.size != (w_b, h_b):
            return False

        img_b = Image.new("L", (w_b, h_b), 255)
        draw_b = ImageDraw.Draw(img_b)
        draw_b.text((-left_b, -top_b), "b", font=font)

        return img_a.tobytes() == img_b.tobytes()
    except Exception as error:
        logging.error("Error check broken: %s", exc_info=error)
        return True


def generateRandomString(size=4, chars=string.ascii_lowercase + string.digits):
    return "".join(random.choice(chars) for _ in range(size))


def get_nested(obj, path, default=None):
    """
    Get nested dictionary/object attribute similar to pydash.get.

    Supports:
    - Dot notation: get_nested(obj, 'a.b.c')
    - Array indexing: get_nested(obj, 'a[0].b')
    - Mixed notation: get_nested(obj, 'a.b[1].c')

    Args:
        obj: The object to query
        path: Path as a string (e.g., 'a.b[0].c')
        default: The value to return if path doesn't exist

    Returns:
        The value at the path or default value

    Examples:
        >>> data = {'a': {'b': [{'c': 1}, {'c': 2}]}}
        >>> get_nested(data, 'a.b[0].c')
        1
        >>> get_nested(data, 'x.y.z', default='not found')
        'not found'
    """
    import re

    # Replace [n] with .n for easier splitting
    normalized_path = re.sub(r'\[(\d+)\]', r'.\1', path)
    keys = [k for k in normalized_path.split('.') if k]

    result = obj
    for key in keys:
        if result is None:
            return default

        # Try to convert to int for array indexing
        try:
            key_int = int(key)
            if isinstance(result, (list, tuple)):
                result = result[key_int] if 0 <= key_int < len(result) else None
            elif isinstance(result, dict):
                # Try int key first, fallback to string key
                result = result.get(key_int, result.get(key))
            else:
                result = None
        except (ValueError, TypeError):
            # Not an integer, treat as string key
            if isinstance(result, dict):
                result = result.get(key)
            elif isinstance(result, (list, tuple)):
                result = None
            else:
                result = getattr(result, key, None)

        if result is None:
            return default

    return result if result is not None else default

def getDataFromReturnedError(error):
    original_error_data = get_nested(error, 'errors[0].errorInfo.details.originalErrorData')
    return original_error_data

def getFontnameFromPath(fontPath):
    fontName = fontPath.split("/")[-1]
    fontName = fontName.split(".")[0]
    return fontName.replace("-", " ")

def getDefaultFont():
    buffer = urllib.request.urlopen(os.environ.get('FONT_DEFAULT')).read()
    return BytesIO(buffer)

def processThumbnail(inputFileTmp, outputThumbTmp, text, brokenFont):
    size = 90
    img = Image.new("RGBA", (2, 2), (255, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    image_font = ImageFont.truetype(inputFileTmp, size)
    bounding_box = draw.textbbox((0, 0), text, font=image_font, features=["-kern"])

    print(f"thumbnail bbox {bounding_box}")

    if bounding_box[2] > 1200:
        current_size = size
        while bounding_box[2] > 1200:
            current_size -= 5
            if brokenFont is True:
                image_font = image_font.font_variant(size=current_size)
            else:
                image_font = ImageFont.truetype(inputFileTmp, current_size)
            bounding_box = draw.textbbox( (0, 0), text, font=image_font, features=["-kern"])

    print(f"thumbnail bbox 2 {bounding_box}")

    img_width = bounding_box[2] - bounding_box[0]
    img_height = bounding_box[3] - bounding_box[1]
    img_size = (img_width, img_height)
    img = img.resize(img_size)
    draw = ImageDraw.Draw(img)
    draw.text((-bounding_box[0], -bounding_box[1]), text, fill="black", font=image_font, features=["-kern"])
    img.save(outputThumbTmp)

def generateThumbnail(inputFile, outputThumbTmp, fontName):
    text = getFontnameFromPath(inputFile) if fontName is None else fontName

    try:
        inputFileTmp = inputFile
        brokenFont = checkBrokenFont(fontPath=inputFileTmp)
        if brokenFont is True:
            logger.info("generate thumbnail failed")
            inputFileTmp = getDefaultFont()

        processThumbnail(inputFileTmp, outputThumbTmp, text, brokenFont)
        logger.info("done generate thumbnail")
        return True
    except Exception as error:
        logging.error("generate thumbnail error %s", exc_info=error)
        inputFileTmp = getDefaultFont()
        processThumbnail(inputFileTmp, outputThumbTmp, text, True)
        return True

def convertWoff2(inputFilePath, outputFilePath):
    try:
        _, file_extension = os.path.splitext(inputFilePath)
        if file_extension != ".woff2":
            logger.info(f"{inputFilePath} isn't .woff2 extension")
            return False
        woff2.decompress(inputFilePath, outputFilePath)
        logger.info(f"Converted {inputFilePath} to {outputFilePath}")
        return True
    except Exception as error:
        logging.error("Error convert .woff2... %s", exc_info=error)
        return False

def isNoneOrEmpty(value):
    return value is None or value == ""

def findAvailableUnicode(_unicode, unicodesExist):
    """Find an unused Unicode value within the Private Use Area (PUA)."""
    while _unicode in unicodesExist:
        _unicode += 1
    return _unicode

def fetchAGDMapping():
    """Fetch and create a Unicode -> Glyph Name mapping from Adobe Glyph List."""
    try:
        AGD_MAPPING = {}
        AGL_URL = "https://raw.githubusercontent.com/adobe-type-tools/agl-aglfn/master/glyphlist.txt"
        with urllib.request.urlopen(AGL_URL) as response:
            if response.getcode() != 200:
                return {}
            data = response.read().decode("utf-8")
            for line in data.splitlines():
                if not line.startswith("#") and line.strip():
                    parts = line.split(";")
                    glyphName = parts[0]
                    unicode_values = parts[1].split(" ")
                    for unicode_val in unicode_values:
                        AGD_MAPPING[int(unicode_val, 16)] = glyphName
        return AGD_MAPPING
    except Exception as error:
        print(f"Error fetching AGD mapping: {error}")
        return None

def clampCoordinate(value, INT16_MIN=-32768, INT16_MAX=32767):
    return max(INT16_MIN, min(INT16_MAX, int(value)))