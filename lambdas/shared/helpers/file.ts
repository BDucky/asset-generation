import * as fs from 'fs';
import * as crypto from 'crypto';
import fetch from 'node-fetch';

export type FileFormat = 'pdf' | 'jpg' | 'png' | 'svg';

export function createWriteStream(stream: any, path: string) {
  return new Promise((resolve) => {
    const out = fs.createWriteStream(path);
    stream.pipe(out);
    out.on('finish', () =>  resolve(true));
  });
}

export function generateChecksum(
  data: string | Buffer | any,
  algorithm?: string,
  encoding?: crypto.BinaryToTextEncoding
) {
  return crypto
    .createHash(algorithm || 'md5')
    .update(data, 'utf8')
    .digest(encoding || 'hex');
}

export function getFileSize(filename: string) {
  const stats = fs.statSync(filename);
  const fileSizeInBytes = stats.size;
  return fileSizeInBytes;
}

export function isBase64(url: string) {
  return /^data:image\/(png|jpeg|jpg|svg\+xml);base64,/.test(url);
}

export function isSvgContent(urlOrContent: string) {
  const isSvg = urlOrContent.indexOf('<svg') !== -1 && urlOrContent.indexOf('</svg>') !== -1;
  return isSvg;
}

export async function getBufferFile(urlOrContent: string) {
  let buffer; 
  if (isBase64(urlOrContent)) {
    const base64Data = urlOrContent.split(',')[1];
    buffer = Buffer.from(base64Data, 'base64');
  } else if (isSvgContent(urlOrContent)) {
    buffer = Buffer.from(urlOrContent, 'utf8');
  } else {
    const response = await fetch(urlOrContent);
    buffer = await response.buffer();
  }
  return buffer;
}

export function generateFilenameFromBase64(base64String: string, extension = 'txt', isShortHash?: boolean): string {
  const hash = crypto.createHash('sha256').update(base64String).digest('hex');
  const shortHash = isShortHash ? hash.substring(0, 10) : hash;
  return `${shortHash}.${extension}`;
}
