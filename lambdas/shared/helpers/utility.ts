import * as fs from "fs";
import tinycolor from 'tinycolor2';
import { Asset, AssetType, OrgType } from '@shared/API';
import { MetaDataUploadAsset, TypeUpload } from '@shared/types';
import { awsconfig } from '@shared/aws-config';
import { extractFileExtension } from '@shared/helpers/filename';

export const caculatorSizeThumb = (width = 300, height = 300) => {
  let widthThumb = 0,
    heightThumb = 0;
  if (width >= height) {
    widthThumb = 300;
    heightThumb = Math.round((widthThumb * height) / width);
  } else {
    heightThumb = 300;
    widthThumb = Math.round((heightThumb * width) / height);
  }
  return { widthThumb, heightThumb };
};


/**
 * Clears out an existing dir or creates it if it doesn't exist yet
 * @param workingDir - path to the working dir
 * @param clear - determines whether or not the existing dir is cleared out
 */
export function prepareWorkingDir(workingDir: string, clear = false) {
  if (clear && fs.existsSync(workingDir)) {
    deleteFolderContents(workingDir);
  } else if (!fs.existsSync(workingDir)) {
    fs.mkdirSync(workingDir);
  }
}

export function deleteFolderContents(path: string, recursive = false) {
  if (fs.existsSync(path)) {
    fs.readdirSync(path).forEach((file) => {
      if (fs.statSync(path + "/" + file).isDirectory()) {
        // recurse
        if (recursive) {
          deleteFolderContents(path + "/" + file, recursive);
        }
      } else {
        // delete file
        fs.unlinkSync(path + "/" + file);
      }
    });
  }
}

/* export function promiseAll<T>(values: T[], fun: Function) {
  const promises: Promise<unknown>[] = [];
  values.forEach((val) => {
    promises.push(fun(val));
  });
  return Promise.all(promises);
} */

export const calculateThumbnailSize = (width = 300, height = 300) => {
  let widthThumb = 0,
    heightThumb = 0;
  if (width >= height) {
    widthThumb = 300;
    heightThumb = Math.round((widthThumb * height) / width);
  } else {
    heightThumb = 300;
    widthThumb = Math.round((heightThumb * width) / height);
  }
  return { widthThumb, heightThumb, scale: heightThumb / height };
};

export function clone(value: any) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch (error) {
    return value;
  }
}

export function sleep(ms = 1000) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, ms);
  });
}

export function isJSONString(data: any) {
  try {
    const json = JSON.parse(data);
    if (typeof json === 'object') {
      return true;
    }
    return false;
  } catch (error: any) {
    return false;
  }
}


export function getContentTypeFile(format: string): string {
  const CONTENT_TYPE_MAP: Record<string, string> = {
    pdf: 'application/pdf',
    jpeg: 'image/jpg',
    jpg: 'image/jpg',
    png: 'image/png',
    svg: 'image/svg+xml',
    zip: 'application/zip',
  };
  return CONTENT_TYPE_MAP[format.toLowerCase()];
}

export function performTaskWithTimeLimit(task: () => Promise<any>, timeLimit = 10 * 1000) {
  return new Promise((resolve, reject) => {
    const timerId = setTimeout(() => {
      reject(new Error('Task timed out!'));
    }, timeLimit);

    task()
      .then((result: any) => {
        clearTimeout(timerId);
        resolve(result);
      })
      .catch((error: any) => {
        clearTimeout(timerId);
        reject(error);
      });
  });
}

export const blacklistCheck = (key: string) => {
  const blKeys: string[] = ['__MACOSX', '.DS_Store'];
  if (blKeys.some((v) => key.includes(v))) {
    return true;
  }
  return false;
};

export const fontsImagesCheck = (
  fileName: string,
  assetType: AssetType
): boolean => {
  if (!fileName) {
    return false;
  }
  const key = fileName.toLowerCase();
  const fontKeys: string[] = ['.woff', '.woff2', '.ttf', '.otf', '.zip'];
  const imageKeys: string[] = [
    '.svg',
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.heic',
    '.heif',
    '.zip',
  ];
  if (assetType === AssetType.FONT) {
    return fontKeys.some((value: string) => key.includes(value));
  }
  if (assetType === AssetType.GRAPHIC) {
    return imageKeys.some((value: string) => key.includes(value));
  }
  return imageKeys.some((value: string) => key.includes(value));
};

export const getUploadPrefixByType = (fileName: string) => {
  const extension = extractFileExtension(fileName);
  switch (extension) {
    case TypeUpload.JPG:
    case TypeUpload.JPEG:
    case TypeUpload.PNG:
    case TypeUpload.HEIC:
    case TypeUpload.HEIF:
    case TypeUpload.GIF:
      return awsconfig.Storage.AWSS3.customPrefix.image;
    case TypeUpload.SVG:
      return awsconfig.Storage.AWSS3.customPrefix.shape;
    case TypeUpload.ZIP:
      return awsconfig.Storage.AWSS3.customPrefix.zip;
    case TypeUpload.TTF:
    case TypeUpload.WOFF:
    case TypeUpload.WOFF2:
    case TypeUpload.OTF:
      return awsconfig.Storage.AWSS3.customPrefix.font;
    default:
      throw new Error(`Unsupported file type: ${extension}`);
  }
};

export const limitSizeOfType = (type: string) => {
  const MB_TO_BYTES_UNIT = 1024 * 1024;
  const JPG_LIMIT = 35 * MB_TO_BYTES_UNIT;
  const SVG_LIMIT = 35 * MB_TO_BYTES_UNIT;
  const GIF_LIMIT = 35 * MB_TO_BYTES_UNIT;

  switch (type) {
    case 'jpg':
    case 'png':
    case 'jpeg':
      return JPG_LIMIT;
    case 'svg':
      return SVG_LIMIT;
    case 'gif':
      return GIF_LIMIT;
    default:
      return JPG_LIMIT;
  }
};

export const getDataFromReturnedError = (error: any): Asset | undefined => {
  const errorDetails = error?.errors?.[0]?.errorInfo?.details;
  const { originalErrorData } = errorDetails || {};
  if (originalErrorData?.assetId) {
    return originalErrorData;
  }
  return undefined;
};

export const getFileTypeByContentType = ((contentType: string) => {
  switch (contentType) {
    case 'image/jpg':
      return TypeUpload.JPG;
    case 'image/jpeg':
      return TypeUpload.JPEG;
    case 'image/png':
      return TypeUpload.PNG;
    case 'image/svg+xml':
      return TypeUpload.SVG;
    default:
      throw new Error(`Unsupported file type: ${contentType}`);
  }
});

export const getOrgType = (orgId: string) => {
  if (orgId === 'GS100004') {
    return 'ANONYMOUS';
  }
  if (orgId.startsWith('GD')) {
    return OrgType.DESIGN;
  }
  if (orgId.startsWith('GE')) {
    return OrgType.ENDUSER;
  }
  return undefined;
}

export async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function getElementKey(length = 6) {
  let result = '';
  const characters = 'abcdef0123456789';
  const charactersLength = characters.length;
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}


export function getColor(color: string, alpha = 1) {
  const colorByAlpha = tinycolor(color);
  colorByAlpha.setAlpha(alpha);
  return (alpha === 1 ? colorByAlpha.toHexString() : colorByAlpha.toHex8String()).toUpperCase();
}

export function hexToRgb(hex: string): { r: number, g: number, b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function convertGradientToColor(gradient: { colorStops: Array<{ color: string }> }): string {
  if (!gradient.colorStops || gradient.colorStops.length === 0) {
    return '#000000'; // Default to black if no color stops
  }

  let totalR = 0, totalG = 0, totalB = 0;
  gradient.colorStops.forEach(stop => {
    const color = stop.color;
    const rgb = hexToRgb(color);
    if (rgb) {
      totalR += rgb.r;
      totalG += rgb.g;
      totalB += rgb.b;
    }
  });

  const numStops = gradient.colorStops.length;
  const avgR = Math.round(totalR / numStops);
  const avgG = Math.round(totalG / numStops);
  const avgB = Math.round(totalB / numStops);

  return rgbToHex(avgR, avgG, avgB);
}

export function transformAngleByOffset(offsetX: number, offsetY: number) {
  const distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
  const angle = Math.atan2(offsetY, offsetX) * (180 / Math.PI);
  return {
    distance: parseFloat(distance.toFixed(2)),
    angle: parseFloat(angle.toFixed(2)),
  };
}

export function getPusherChannel(metadata: MetaDataUploadAsset): string {
  // https://github.com/CorjlSoftware/service-app-api/commit/122bdc637d1d32080855ad5a1b7cedf98375ad4b
  if (metadata.org_id.startsWith("GS")) {
    // editAsBuyer and seller replace/upload asset with unclaim order
    return metadata.user_id;
  }
  return metadata.org_id;
}
