/* eslint-disable no-useless-escape */
import { uuid } from "@shared/helpers/string";

export function extractFilename(key: string): string {
  const lastSlash = key.lastIndexOf('/') + 1;
  return key.substring(lastSlash);
}

export function filenameNoExtension(key: string): string {
  const lastSlash = key.lastIndexOf('/') + 1;
  const lastDot = key.lastIndexOf('.');
  return key.substring(lastSlash, lastDot);
}

export function generateRandomString(len: number): string {
  return Math.random().toString(36).substring(2, len + 2);
}

export function isGifFile(filename: string): boolean {
  return (/\.(gif)$/i).test(filename);
}

export function fileNameFromS3Key(srcKey: string): string {
  const lastSlash = srcKey.lastIndexOf('/') + 1;
  const filename = srcKey.substring(lastSlash).replace(/\+/g, ' ');
  return filename;
}

export const extractFileExtension = (key: string): string => {
  if (!key?.includes('.')) {
    return '';
  }
  const lastDot: number = key.lastIndexOf('.') + 1;
  const ext: string = key.substring(lastDot);
  return ext.toLowerCase();
};

export const getFileName = (filePath: string): string => {
  return filePath.lastIndexOf('/') === -1
    ? filePath
    : filePath.slice(filePath.lastIndexOf('/') + 1);
};

export function getNameFile(fileName = '') {
  return fileName.slice(0, fileName.lastIndexOf('.'));
}

export const slugify = (text = ''): string =>
  text
    .toString() // Cast to string (optional)
    .normalize('NFKD') // The normalize() using NFKD method returns the Unicode Normalization Form of a given string.
    .toLowerCase() // Convert the string to lowercase letters
    .trim() // Remove whitespace from both sides of a string (optional)
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w\-]+/g, '') // Remove all non-word chars
    .replace(/\_/g, '-') // Replace _ with -
    .replace(/\-\-+/g, '-') // Replace multiple - with single -
    .replace(/\-$/g, ''); // Remove trailing -

export const escapeFilePath = (filePath = ''): string => {
  const fileName = getFileName(filePath);
  const ext = extractFileExtension(fileName);
  const name = getNameFile(fileName);
  if (slugify(name) === '') {
    return `${uuid()}.${ext}`;
  }
  return `${slugify(name)}.${ext}`;
};

export function getPublicKey(filePath: string, isPublic = false) {
  if (isPublic && filePath.indexOf('public/') === -1) {
    return `public/${filePath}`;
  }
  if (!isPublic && filePath.indexOf('public/') !== -1) {
    return filePath.replace('public/', '');
  }
  return filePath;
}
