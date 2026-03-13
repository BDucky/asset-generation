import { Readable } from 'stream';

export function getInputForSharp(body: AWS.S3.Body): Buffer | string | Readable {
  if (body instanceof Buffer || body instanceof Uint8Array) {
    return Buffer.from(body);
  } else if (typeof body === 'string') {
    return body;
  } else if (body instanceof Readable) {
    return body;
  } else if (body instanceof Blob) {
    throw new Error('Blob is not supported in a Node.js environment.');
  } else if (body === undefined) {
    throw new Error('S3 Body is undefined.');
  } else {
    throw new Error('Invalid body type.');
  }
}
