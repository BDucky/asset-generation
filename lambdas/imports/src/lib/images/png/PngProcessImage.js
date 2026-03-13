/* eslint-disable @typescript-eslint/no-empty-function */
import { UPNG } from '../../UPNG.js';
import { Rectangle } from '../../utils/Rectangle.js';


const PngProcessImage = function PngProcessImage() {}

PngProcessImage.prototype.encodePngImage = function(imageData, width, height) {
  const config = { qual: 100,rept: 0 };
  const pngOptions = { sRGB: 1, loop: config.rept };

  const firstImageData = imageData[0];
  const bitDepth = Math.floor(firstImageData[0].byteLength / (width * height * 4)) * 8;
  if (firstImageData[5]) {
    delete pngOptions.sRGB;
    pngOptions.iCCP = firstImageData[5];
  }
  
  if (firstImageData[2]) {
    const dpi = Math.round(firstImageData[2] * (1e4 / 254));
    pngOptions.pHYs = [dpi, dpi, 1];
  }

  const quality = config.qual;
  let compressionLevel = quality == 100 ? 0 : Math.max(2, Math.floor(quality * 5));
  if (compressionLevel == 5) {
    compressionLevel = 4;
  }

  const imageBuffers = [];
  const frameDelays = [];
  for (let i = 0; i < imageData.length; i++) {
    imageBuffers.push(imageData[i][0]);
    frameDelays.push(imageData[i][1]);
  }

  let encodedData = null;
  if (bitDepth == 8) {
    encodedData = UPNG.encode(imageBuffers, width, height, compressionLevel, frameDelays, pngOptions, config.nplt);
  } else {
    const swappedBuffers = [];
    for (let i = 0; i < imageBuffers.length; i++) {
      const buffer = swappedBuffers[i] = imageBuffers[i].slice(0);
      const uint8Array = new Uint8Array(buffer);
      for (let j = 0; j < uint8Array.length; j += 2) {
        const temp = uint8Array[j];
        uint8Array[j] = uint8Array[j + 1];
        uint8Array[j + 1] = temp;
      }
    }
    encodedData = UPNG.encodeLL(swappedBuffers, width, height, 3, 1, 16, frameDelays, pngOptions, !1)
  }
  return encodedData;
}
;

PngProcessImage.prototype.processImageChannels = function(imageBuffer, width, height, swapEndian) {
    let uint8Array = new Uint8Array(imageBuffer);
    const channels = ~~(uint8Array.length / (width * height * 2));
    let resultBuffer;
    if (swapEndian) {
      for (let i = 0; i < uint8Array.length; i += 2) {
        const temp = uint8Array[i];
        uint8Array[i] = uint8Array[i + 1];
        uint8Array[i + 1] = temp;
      }
    }
       
    uint8Array = new Uint16Array(uint8Array.buffer, 0, uint8Array.buffer.byteLength >>> 1);
    if (channels == 4) {
      resultBuffer = uint8Array.buffer;
    } else if (channels == 3 || channels == 2 || channels == 1) {
        const outputArray = new Uint16Array(width * height * 4);
        resultBuffer = outputArray.buffer;
        outputArray.fill(65535);
        for (let index = 0; index < outputArray.length; index += 4) {
          const i = index >>> 2;
          const grayIndex = index >>> 1;
          const rgbIndex = i * 3;
          if (channels == 3) {
            outputArray[index] = uint8Array[rgbIndex];
            outputArray[index + 1] = uint8Array[rgbIndex + 1];
            outputArray[index + 2] = uint8Array[rgbIndex + 2];
          } else if (channels == 2) {
            outputArray[index] = outputArray[index + 1] = outputArray[index + 2] = uint8Array[grayIndex];
            outputArray[index + 3] = uint8Array[grayIndex + 1];
          } else {
            outputArray[index] = outputArray[index + 1] = outputArray[index + 2] = uint8Array[i];
          }
        }
    } else {
      throw channels;
    }
    return resultBuffer;
}

PngProcessImage.prototype.processImage = function(pngData) {
  const decodedPng = UPNG.decode(pngData)
  const width = decodedPng.width
  const height = decodedPng.height
  let bitDepth = 8
  let imageData = []
  let iccProfile = decodedPng.tabs.iCCP
  let dpi = 0
  if (decodedPng.tabs.pHYs) {
    dpi = Math.round(decodedPng.tabs.pHYs[0] * 254 / 1e4);
  }

  if (decodedPng.depth == 16) {
    const buffer = decodedPng.data.buffer.slice(0, width * height * 8)
    imageData = [
      this.processImageChannels(buffer, width, height, true)
    ];
    bitDepth = 16;
  } else {
    imageData = UPNG.toRGBA8(decodedPng);
  }

  if (imageData.length == 1) {
    return [{
      eE: new Rectangle(0,0,width,height),
      data: imageData[0],
      Ge: dpi,
      fc: iccProfile,
      depth: bitDepth
    }];
  }
  
  const frames = [];
  for (let frameIndex = 0; frameIndex < imageData.length; frameIndex++) {
    frames.push({
      IK: "_a_frm" + frameIndex + "," + decodedPng.frames[frameIndex].delay,
      eE: new Rectangle(0,0,width,height),
      data: imageData[frameIndex],
      Ge: dpi,
      fc: iccProfile,
      depth: bitDepth
    });
  }
  return frames
}
;

export { PngProcessImage };
