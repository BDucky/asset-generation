// eslint-disable-next-line @typescript-eslint/no-empty-function
const ImageBitConverter = function ImageBitConverter() {}
  
ImageBitConverter.prototype.getImageBitDepth = function(imageArray) {
    return imageArray instanceof Float32Array ? 32 : imageArray instanceof Uint16Array ? 16 : 8
}
;
ImageBitConverter.prototype.roundUpToMultipleOf4 = function(number) {
    return number + (number % 4 == 0 ? 0 : 4 - number % 4)
}
;
ImageBitConverter.prototype.createTypedArray = function(length, bitDepth) {
    if (bitDepth == null) {
        bitDepth = 8;
    }
    const TypedArrayConstructor = bitDepth == 8 ? Uint8Array : bitDepth == 16 ? Uint16Array : Float32Array;
    if (bitDepth == 8) {
        length = this.roundUpToMultipleOf4(length);
    }
    if (bitDepth == 16) {
        length += length & 1;
    }
    try {
        const typedArray = new TypedArrayConstructor(length)
        return typedArray;
    } catch (error) {
        console.error("Not enough RAM! (need " + Math.round(length / (1 << 20)) + " MB)", 7e3);
        throw new Error('Not enough RAM!');
    }
}
;

ImageBitConverter.prototype.copyImageChannel = function(sourceArray, targetArray, channelIndex) {
    const arrayLength = Math.min(sourceArray.length / 4, targetArray.length);
    const bitDepth = this.getImageBitDepth(sourceArray);
    if (bitDepth != this.getImageBitDepth(targetArray)) {
        throw new Error('Bit depth mismatch');
    }
        
    if (bitDepth == 8) {
        for (let i = 0; i < arrayLength; i++) {
            targetArray[i] = sourceArray[(i << 2) + channelIndex]
        }
    } else
        for (let i = 0; i < arrayLength; i++) {
            targetArray[i] = sourceArray[(i << 2) + channelIndex]
        }
}
;

ImageBitConverter.prototype.writeChannelToRgbaBuffer = function(sourceArray, targetArray, channelIndex) {
    const bitDepth = this.getImageBitDepth(sourceArray);
    if (bitDepth != this.getImageBitDepth(targetArray)) {
        throw new Error('Bit depth mismatch');
    }
        
    const arrayLength = Math.min(targetArray.length >>> 2, sourceArray.length);
    if (bitDepth == 8) {
        const uint8View = new Uint8Array(targetArray.buffer)
          , uint32View = new Uint32Array(sourceArray.buffer);
        let i = 0;
        while (i + 4 < arrayLength) {
            const value = uint32View[i >>> 2];
            uint8View[(i << 2) + channelIndex] = value & 255;
            uint8View[(i << 2) + channelIndex + 4] = value >>> 8 & 255;
            uint8View[(i << 2) + channelIndex + 8] = value >>> 16 & 255;
            uint8View[(i << 2) + channelIndex + 12] = value >>> 24;
            i += 4
        }
        while (i < arrayLength) {
            uint8View[(i << 2) + channelIndex] = sourceArray[i];
            i++
        }
    } else {
        for (let i = 0; i < arrayLength; i++) {
            targetArray[(i << 2) + channelIndex] = sourceArray[i];
        }
            
    }
};

ImageBitConverter.prototype.fillUint32Array = function(array, value) {
  const uint32View = new Uint32Array(array.buffer);
  uint32View.fill(value);
};

ImageBitConverter.prototype.copyUint32Array = function(sourceArray, targetArray) {
    const q = targetArray.length;
    for (let m = 0; m < q; m += 4) {
        const o = sourceArray[m >>> 2];
        targetArray[m] = o;
        targetArray[m + 1] = o;
        targetArray[m + 2] = o
    }
};

export { ImageBitConverter };