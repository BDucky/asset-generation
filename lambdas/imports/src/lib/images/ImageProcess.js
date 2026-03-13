import { JpgProcessImage } from './jpg/JpgProcessImage.js';
import { PngProcessImage } from './png/PngProcessImage.js';
import { ImageBitConverter } from '../utils/ImageBitConverter.js';

const ImageProcess = function ImageProcess() {
	this.jpgProcessImage = new JpgProcessImage();
	this.pngProcessImage = new PngProcessImage();
	this.imageBitConverter = new ImageBitConverter();
}

ImageProcess.prototype._isEqual = function(buffer, pattern, startOffset = 0) {
	if (startOffset == null) {
		startOffset = 0;
	}
	
	for (let i = 0; i < pattern.length; i++) {
		if (pattern[i] != -1 && buffer[startOffset + i] != pattern[i]) {
			return false;
		}
	}
	return true;
}

ImageProcess.prototype._readInt32 = function(buffer, offset) {
	return buffer[offset] * (256 * 256 * 256) + (buffer[offset + 1] << 16) | (buffer[offset + 2] << 8) | buffer[offset + 3];
}

ImageProcess.prototype._readString = function(buffer, offset, length) {
	let result = "";
	for (let i = 0; i < length; i++) {
		result += String.fromCharCode(buffer[offset + i]);
	}
	return result;
}


ImageProcess.prototype._isWhitespace = function(charCode) {
	const WHITESPACE_CODES = {
		TAB: 9,
		LINE_FEED: 10,
		CARRIAGE_RETURN: 13,
		SPACE: 32
	};
	return charCode === WHITESPACE_CODES.TAB ||
		charCode === WHITESPACE_CODES.LINE_FEED ||
		charCode === WHITESPACE_CODES.CARRIAGE_RETURN ||
		charCode === WHITESPACE_CODES.SPACE;
}

ImageProcess.prototype._skipWhitespace = function(buffer, startIndex, direction = 1) {
	let index = startIndex;
	while (index >= 0 && index < buffer.length && this._isWhitespace(buffer[index])) {
		index += direction;
	}
	return index;
}

ImageProcess.prototype.getImageType = function(buff) {
	const imageBuffer = new Uint8Array(buff);
	let imageType;
	let startIndex = 0;
	// let endIndex = imageBuffer.length - 1;

	// Skip BOM if present
	if (this._isEqual(imageBuffer, [239, 187, 191])) {
		startIndex = 3;
	}

	// Skip leading whitespace
	startIndex = this._skipWhitespace(imageBuffer, startIndex);
	// Skip trailing whitespace
	// // endIndex = this._skipWhitespace(imageBuffer, endIndex, -1);
			
	// Check for PNG signature
	const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
	const isPng = this._isEqual(imageBuffer, PNG_SIGNATURE);
	if (isPng) {
		imageType = "png";
		let chunkIndex = 8;
		while (chunkIndex < imageBuffer.length) {
			const chunkLength = this._readInt32(imageBuffer, chunkIndex);
			chunkIndex += 4;
			const chunkType = this._readString(imageBuffer, chunkIndex, 4);
			chunkIndex += 4;
			if (chunkType === "mkTS") {
				imageType = "fpng";
			}
			chunkIndex += chunkLength + 4;
		}
	}

	// Check for RIFF/WEBP signature
	// const RIFF_SIGNATURE = [82, 73, 70, 70];
	// if (this._isEqual(imageBuffer, RIFF_SIGNATURE)) {
	// 	const riffHeader = aL.g9(imageBuffer);
	// 	const formatType = riffHeader.Xc;
	// 	if (formatType === "WEBP") {
	// 		imageType = "webp";
	// 	}
	// }

	// Check for JPEG signatures
	const JPEG_SIGNATURE = [255, 216, 255];
	const JPEG2000_SIGNATURE = [0, 0, 0, 12, 106, 80, 32, 32];
	if (this._isEqual(imageBuffer, JPEG_SIGNATURE) || 
		this._isEqual(imageBuffer, JPEG2000_SIGNATURE)) {
		imageType = "jpg";
	}

	// Check for GIF signature
	const GIF_SIGNATURE = [71, 73, 70, 56];
	if (this._isEqual(imageBuffer, GIF_SIGNATURE)) {
		imageType = "gif";
	}

	// Check for JXL signatures
	const JXL_SIGNATURE1 = [255, 10];
	const JXL_SIGNATURE2 = [0, 0, 0, 12, 74, 88, 76, 32, 13, 10, 135, 10];
	if (this._isEqual(imageBuffer, JXL_SIGNATURE1) || 
		this._isEqual(imageBuffer, JXL_SIGNATURE2)) {
		imageType = "jxl";
	}

	// Check for ICO signatures
	const ICO_SIGNATURE1 = [0, 0, 1, 0];
	const ICO_SIGNATURE2 = [0, 0, 2, 0];
	if ((this._isEqual(imageBuffer, ICO_SIGNATURE1) || this._isEqual(imageBuffer, ICO_SIGNATURE2)) && imageBuffer[4] != 0) {
		imageType = "ico";
	}

	// Check for BMP signatures
	const BMP_SIGNATURE1 = [66, 77];
	const BMP_SIGNATURE2 = [40, 0, 0, 0];
	if (this._isEqual(imageBuffer, BMP_SIGNATURE1) || 
		this._isEqual(imageBuffer, BMP_SIGNATURE2)) {
		imageType = "bmp";
	}

	// Check for TIFF signatures
	const TIFF_SIGNATURES = [
		[73, 73, 42, 0],
		[77, 77, 0, 42],
		[73, 73, 85, 0],
		[73, 73, 82, 83],
		[73, 73, 82, 79]
	];
	
	for (const signature of TIFF_SIGNATURES) {
		if (this._isEqual(imageBuffer, signature)) {
			imageType = "tiff";
			break;
		}
	}

	// Check for RAF signature
	const RAF_SIGNATURE = [70, 85, 74, 73, 70, 73, 76, 77];
	if (this._isEqual(imageBuffer, RAF_SIGNATURE)) {
		imageType = "raf";
	}

	// Check for EXR signature
	const EXR_SIGNATURE = [118, 47, 49, 1];
	if (this._isEqual(imageBuffer, EXR_SIGNATURE)) {
		imageType = "exr";
	}

	// Check for HDR signatures
	const HDR_SIGNATURE1 = [35, 63, 82, 65];
	const HDR_SIGNATURE2 = [35, 63, 82, 71];
	if (this._isEqual(imageBuffer, HDR_SIGNATURE1) || 
		this._isEqual(imageBuffer, HDR_SIGNATURE2)) {
		imageType = "hdr";
	}

	// Check for SVG signatures
	const SVG_SIGNATURE1 = [255, 254, 60, 0];
	const SVG_SIGNATURE2 = [60, 115, 118, 103];
	if (this._isEqual(imageBuffer, SVG_SIGNATURE1, startIndex) || 
		this._isEqual(imageBuffer, SVG_SIGNATURE2, startIndex)) {
		imageType = "svg";
	}

	return imageType;
}

ImageProcess.prototype.getFunctionProcessImage = function(imageType) {
	const functionProcessImage = {
		JPG: this.jpgProcessImage,
		PNG: this.pngProcessImage,
	};
	return functionProcessImage[imageType.toUpperCase()]
}

ImageProcess.prototype.processImageData = function(imageData, width, height, options, isInverted) {
	const imageType = this.getImageType(imageData.buffer);
	if (imageType == "jpg") {
		try {
			imageData = new Uint8Array(this.jpgProcessImage.processJpegWithAlpha(imageData.buffer))
		} catch (error) {
			console.error(error);
			imageData = new Uint8Array(width * height * 4)
		}
	} else if (imageType == "jb2") {
		imageData = new Uint8Array(this.jpgProcessImage.processImageChannels(imageData.buffer, width, height, options, isInverted)[0].data)
	} else if (imageData.length != width * height * 4) {
		const outputBuffer = new Uint8Array(width * height * 4);
		const bytesPerRow = Math.ceil(width / 8);
		const decodedBuffer = new Uint8Array(height * bytesPerRow);
		const isWhiteBackground = decodedBuffer[0] == (isInverted ? 255 : 0);
		for (let row = 0; row < height; row++) {
			const rowOffset = bytesPerRow * row;
			for (let col = 0; col < width; col++) {
					var pixelIndex = row * width + col
						, pixelOffset = pixelIndex * 4
						, pixelValue = (decodedBuffer[rowOffset + (col >> 3)] >> 7 - (col & 7) & 1) * 255;
					if (isWhiteBackground)
							pixelValue = 255 - pixelValue;
					outputBuffer[pixelOffset] = pixelValue;
					outputBuffer[pixelOffset + 1] = pixelValue;
					outputBuffer[pixelOffset + 2] = pixelValue;
					outputBuffer[pixelOffset + 3] = 255
			}
		}
		imageData = outputBuffer;
	}
	return imageData
}

ImageProcess.prototype.processImageBuffer = function(buffer, width, height, options, config) {
	if (buffer.length != width * height * 4) {
			const imageType = this.getImageType(buffer);
			if (imageType == "jb2") {
				throw "e";
			}
					
			let imageProcessor = this.getFunctionProcessImage(imageType);
			if (imageProcessor == null || imageType == "tga") {
				imageProcessor = this.jpgProcessImage;
			}
				
			buffer = new Uint8Array(imageProcessor.processImage(buffer, options, config)[0].data)
	}
	return buffer
}
;

ImageProcess.prototype.processPngImage = function(imageData, imageWidth, imageHeight) {
	const newImageData = [[imageData.buffer, 0]];
	const processedBuffer = this.pngProcessImage.encodePngImage(newImageData, imageWidth, imageHeight);
	return new Uint8Array(processedBuffer);
}
;

ImageProcess.prototype.processImage = function(buff) {
	try {
		const imageType = this.getImageType(buff);
		const functionProcessImage = this.getFunctionProcessImage(imageType);
		return functionProcessImage.processImage(buff);
	} catch (error) {
		console.error(error);
		return [];
	}
}

ImageProcess.prototype.trimImage = function(imageData, width, height, tolerance = 10) {
	// Find bounds of non-transparent/non-white pixels
	let minX = width;
	let minY = height;
	let maxX = 0;
	let maxY = 0;
	
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const idx = (y * width + x) * 4;
			const r = imageData[idx];
			const g = imageData[idx + 1];
			const b = imageData[idx + 2];
			const a = imageData[idx + 3];
			
			// Check if pixel is not transparent and not white (with tolerance)
			const isWhite = r >= (255 - tolerance) && g >= (255 - tolerance) && b >= (255 - tolerance);
			const isTransparent = a < tolerance;
			
			if (!isTransparent && !isWhite) {
				minX = Math.min(minX, x);
				minY = Math.min(minY, y);
				maxX = Math.max(maxX, x);
				maxY = Math.max(maxY, y);
			}
		}
	}
	
	// If entire image is transparent/white, return original
	if (minX > maxX || minY > maxY) {
		return {
			data: imageData,
			width: width,
			height: height,
			trimmed: false
		};
	}
	
	// Calculate trimmed dimensions
	const trimmedWidth = maxX - minX + 1;
	const trimmedHeight = maxY - minY + 1;
	
	// If no trimming needed, return original
	if (trimmedWidth === width && trimmedHeight === height) {
		return {
			data: imageData,
			width: width,
			height: height,
			trimmed: false
		};
	}
	
	// Create trimmed image data
	const trimmedData = new Uint8ClampedArray(trimmedWidth * trimmedHeight * 4);
	
	for (let y = 0; y < trimmedHeight; y++) {
		for (let x = 0; x < trimmedWidth; x++) {
			const srcIdx = ((y + minY) * width + (x + minX)) * 4;
			const dstIdx = (y * trimmedWidth + x) * 4;
			
			trimmedData[dstIdx] = imageData[srcIdx];
			trimmedData[dstIdx + 1] = imageData[srcIdx + 1];
			trimmedData[dstIdx + 2] = imageData[srcIdx + 2];
			trimmedData[dstIdx + 3] = imageData[srcIdx + 3];
		}
	}
	
	return {
		data: trimmedData,
		width: trimmedWidth,
		height: trimmedHeight,
		trimmed: true,
		offsetX: minX,
		offsetY: minY
	};
}

export { ImageProcess };