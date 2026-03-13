import { fabric } from 'fabric';
import { ProcessImageClippingParams, ClipPathResult, CropInfo } from './types';
import { GeometryUtils } from './GeometryUtils';
import { PathProcessor } from './PathProcessor';

export class ImageProcessor {
  private imageProcess: any;

  constructor() {
    const ImageProcess = require('@imports/lib/images/ImageProcess.js').ImageProcess;
    this.imageProcess = new ImageProcess();
  }

  /**
   * Process image with clipping path
   */
  processImageClipping(params: ProcessImageClippingParams): ClipPathResult {
    const { imageObjectPdf, imageLeft, imageTop, imageWidth, imageHeight } = params;

    if (!imageObjectPdf.cpth) {
      return null;
    }

    const clipPath = imageObjectPdf.cpth;
    const clipCmds = clipPath.cmds;
    const clipCrds = clipPath.crds;

    // Check if it's a simple rectangle clip
    const isRectangle = GeometryUtils.isRectanglePath(clipCmds, clipCrds);

    if (isRectangle) {
      // Handle rectangular clipping as crop
      const clipBounds = GeometryUtils.calculateBoundingRectangle(clipCrds);
      const cropInfo = this.calculateCropInfo(
        clipBounds,
        imageLeft,
        imageTop,
        imageWidth,
        imageHeight
      );

      return { clipPath: null, cropInfo };
    } else {
      // Handle complex clipping path
      const pathString = PathProcessor.convertPathToString(clipPath, imageObjectPdf.ctm);
      const fabricClipPath = new fabric.Path(pathString);

      fabricClipPath.set({
        absolutePositioned: false,
        inverted: false
      });

      return { clipPath: fabricClipPath, cropInfo: null };
    }
  }

  /**
   * Calculate crop information for rectangular clips
   */
  private calculateCropInfo(
    clipBounds: { minX: number; minY: number; maxX: number; maxY: number },
    imageLeft: number,
    imageTop: number,
    imageWidth: number,
    imageHeight: number
  ): CropInfo {
    const cropX = Math.max(0, clipBounds.minX - imageLeft);
    const cropY = Math.max(0, clipBounds.minY - imageTop);
    const cropWidth = Math.min(imageWidth - cropX, clipBounds.maxX - clipBounds.minX);
    const cropHeight = Math.min(imageHeight - cropY, clipBounds.maxY - clipBounds.minY);

    return {
      cropX: GeometryUtils.parseFloat(cropX),
      cropY: GeometryUtils.parseFloat(cropY),
      cropWidth: GeometryUtils.parseFloat(cropWidth),
      cropHeight: GeometryUtils.parseFloat(cropHeight),
      clipPathLeft: GeometryUtils.parseFloat(clipBounds.minX),
      clipPathTop: GeometryUtils.parseFloat(clipBounds.minY)
    };
  }

  /**
   * Process image buffer and create fabric.Image
   */
  async createFabricImage(
    inputImageBuff: any,
    imageWidth: number,
    imageHeight: number,
    inputImageMaskBuff: any,
    options: {
      left?: number;
      top?: number;
      scaleX?: number;
      scaleY?: number;
      angle?: number;
      flipX?: boolean;
      flipY?: boolean;
      opacity?: number;
      cropInfo?: CropInfo | null;
      clipPath?: fabric.Path | null;
    } = {}
  ): Promise<fabric.Image> {
    return new Promise((resolve, reject) => {
      try {
        // Prepare image data
        const hasImageMask = inputImageMaskBuff && inputImageMaskBuff.length > 0;
        let images: any[] = [];

        if (hasImageMask) {
          // Apply mask if present
          images = this.imageProcess.applyMask(
            inputImageBuff,
            imageWidth,
            imageHeight,
            inputImageMaskBuff
          );
        } else {
          // Use image directly
          images = this.imageProcess.decode(inputImageBuff);
        }

        if (images.length === 0) {
          reject(new Error('No images decoded'));
          return;
        }

        const imageData = images[0];

        // Trim transparent pixels if needed
        const trimResult = this.imageProcess.trimImage(
          imageData.data,
          imageData.width,
          imageData.height
        );

        let finalImageData = imageData;
        let trimOffsetX = 0;
        let trimOffsetY = 0;

        if (trimResult.trimmed) {
          finalImageData = {
            data: trimResult.data,
            width: trimResult.width,
            height: trimResult.height
          };
          trimOffsetX = trimResult.trimX;
          trimOffsetY = trimResult.trimY;
        }

        // Create canvas and draw image
        const tempCanvas = fabric.util.createCanvasElement();
        tempCanvas.width = finalImageData.width;
        tempCanvas.height = finalImageData.height;
        const ctx = tempCanvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Create image data and put it on canvas
        const imgData = ctx.createImageData(finalImageData.width, finalImageData.height);
        imgData.data.set(finalImageData.data);
        ctx.putImageData(imgData, 0, 0);

        // Create fabric.Image from canvas
        const img = new fabric.Image(tempCanvas);

        // Apply transformations
        img.set({
          left: (options.left || 0) + trimOffsetX,
          top: (options.top || 0) + trimOffsetY,
          scaleX: options.scaleX || 1,
          scaleY: options.scaleY || 1,
          angle: options.angle || 0,
          flipX: options.flipX || false,
          flipY: options.flipY || false,
          opacity: options.opacity || 1
        });

        // Apply cropping if specified
        if (options.cropInfo) {
          const crop = options.cropInfo;
          img.set({
            cropX: crop.cropX,
            cropY: crop.cropY,
            width: crop.cropWidth,
            height: crop.cropHeight,
            left: crop.clipPathLeft,
            top: crop.clipPathTop
          });
        }

        // Apply clipping path if specified
        if (options.clipPath) {
          img.set({ clipPath: options.clipPath });
        }

        // Store source as data URL for serialization
        (img as any).src = tempCanvas.toDataURL('image/png');
        (img as any)._element = tempCanvas;

        resolve(img);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Detect if image needs special handling (flip, rotation, etc.)
   */
  static detectImageTransformations(ctm: number[]): {
    flipX: boolean;
    flipY: boolean;
    angle: number;
    scaleX: number;
    scaleY: number;
  } {
    const scaleX = Math.sqrt(ctm[0] * ctm[0] + ctm[1] * ctm[1]);
    const scaleY = Math.sqrt(ctm[2] * ctm[2] + ctm[3] * ctm[3]);

    // Detect flips
    const flipX = ctm[0] < 0;
    const flipY = ctm[3] < 0;

    // Calculate angle
    const angle = GeometryUtils.getAngleFromMatrix(ctm);

    return {
      flipX,
      flipY,
      angle,
      scaleX,
      scaleY
    };
  }

  /**
   * Calculate image position and size from transformation matrix
   */
  static calculateImageBounds(ctm: number[], width: number, height: number): {
    left: number;
    top: number;
    width: number;
    height: number;
  } {
    const left = GeometryUtils.parseFloat(ctm[4]);
    const top = GeometryUtils.parseFloat(ctm[5]);
    const scaledWidth = GeometryUtils.parseFloat(Math.abs(ctm[0]) * width);
    const scaledHeight = GeometryUtils.parseFloat(Math.abs(ctm[3]) * height);

    return {
      left,
      top,
      width: scaledWidth,
      height: scaledHeight
    };
  }
}