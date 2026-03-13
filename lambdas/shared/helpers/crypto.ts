import * as CryptoJS from 'crypto-js';
import * as pako from 'pako';
import { TextDecoder, TextEncoder } from 'util';

const enc = new TextEncoder();
const dec = new TextDecoder();

const bufferToBase64 = (buffer: ArrayBuffer | Uint8Array): string => {
  if (buffer instanceof ArrayBuffer) {
    return Buffer.from(new Uint8Array(buffer)).toString('base64');
  }
  return Buffer.from(buffer).toString('base64');
};

const base64ToBuffer = (b64: string): ArrayBuffer => {
  const buffer = Buffer.from(b64, 'base64');
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
};

const zipData = (data: string): string => {
  const compressed: Uint8Array = pako.deflate(enc.encode(data));
  const result: string = bufferToBase64(compressed);
  return result;
};

const unzipData = (data: string): string => {
  const encrypted: ArrayBuffer = base64ToBuffer(data);
  const unzipPayload = pako.inflate(new Uint8Array(encrypted));
  const result: string = dec.decode(unzipPayload);
  return result;
};

const getSecretKey = (codingKey: string): string => {
  const secretKey: string = codingKey.split('-')[3] + codingKey.split('-')[4];
  return secretKey;
};

export const encryptData = (data: string, codingKey: string): string => {
  try {
    const key: string = getSecretKey(codingKey);
    const iv = CryptoJS.enc.Utf8.parse(codingKey);
    const zip: string = zipData(data);
    const ciphertext: string = CryptoJS.AES.encrypt(zip, key, { iv }).toString();
    return ciphertext;
  } catch (error) {
    return data;
  }
};

export const decryptData = (data: string, codingKey: string): string => {
  try {
    const key: string = getSecretKey(codingKey);
    const iv = CryptoJS.enc.Utf8.parse(codingKey);
    const resultBytes = CryptoJS.AES.decrypt(data, key, { iv });
    const resultString: string = resultBytes.toString(CryptoJS.enc.Utf8);
    const unzip: string = unzipData(resultString);
    return unzip;
  } catch (error) {
    console.error('Crypto: error occurred during decryptData(): ', error);
    return data;
  }
};
