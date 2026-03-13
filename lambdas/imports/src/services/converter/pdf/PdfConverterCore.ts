import { fabric } from 'fabric';
import { FabricObject } from '@imports/types';
import { ObjectPdf, PathGroup } from './types';
import { ColorUtils } from './ColorUtils';
import { PathProcessor } from './PathProcessor';
import { TextProcessor, TextGroup } from './TextProcessor';
import { ImageProcessor } from './ImageProcessor';
import { ExtendedTextObject } from './TextTypes';
import { FabricObjectFactory } from './FabricObjectFactory';

export interface PdfConverterOptions {
  fontFamilyDefault: string;
  pageWidth?: number;
  pageHeight?: number;
  viewBox?: number[] | null;
}

export interface PdfPage {
  objects: FabricObject[];
  backgroundColor?: string;
  pageWidth: number;
  pageHeight: number;
}

/**
 * Core PDF converter that processes PDF elements
 */
export class PdfConverterCore {
  private fontFamilyDefault: string;
  private pageWidth = 0;
  private pageHeight = 0;
  private scaleX = 1;
  private scaleY = 1;
  private viewBox: number[] | null = null;

  // Collections for processing
  private pathGroups: PathGroup = {};
  private textGroups: TextGroup = {};
  private fabricObjects: FabricObject[] = [];
  private imagePromises: Promise<fabric.Image>[] = [];

  // State tracking
  private bgColor: string | fabric.Gradient | undefined | null = null;
  private listPathString: string[] = [];
  private lastKeyObject: string | null = null;
  private lastPathGroupKey: string | null = null;
  private indexObject = 0;

  // Processors
  private imageProcessor: ImageProcessor;
  private UDOC: any;

  constructor(options: PdfConverterOptions) {
    this.fontFamilyDefault = options.fontFamilyDefault;
    this.pageWidth = options.pageWidth || 0;
    this.pageHeight = options.pageHeight || 0;
    this.viewBox = options.viewBox || null;

    this.imageProcessor = new ImageProcessor();
    this.UDOC = require('@imports/lib/UDOC.js').UDOC;
  }

  /**
   * Start a new page
   */
  startPage(_x: number, _y: number, w: number, h: number): void {
    this.pageWidth = w;
    this.pageHeight = h;
    this.scaleX = 1;
    this.scaleY = 1;

    if (this.viewBox && this.viewBox.length === 4) {
      const viewBoxWidth = this.viewBox[2];
      const viewBoxHeight = this.viewBox[3];
      this.scaleX = this.pageWidth / viewBoxWidth;
      this.scaleY = this.pageHeight / viewBoxHeight;
    }

    // Reset collections for new page
    this.pathGroups = {};
    this.textGroups = {};
    this.fabricObjects = [];
    this.imagePromises = [];
    this.listPathString = [];
    this.bgColor = null;
    this.indexObject = 0;
  }

  /**
   * Process a fill operation
   */
  fill(objectPdf: ObjectPdf): void {
    if (objectPdf.ca === 0) {
      return;
    }

    const pth = objectPdf.pth;
    if (!pth || pth.cmds.length === 0) {
      return;
    }

    // Check for simple line (not a fill)
    if (pth.cmds.length === 2 && JSON.stringify(pth.cmds) === '["M","L"]') {
      return;
    }

    // Check if path is empty
    const isEmpty = this.isPathEmpty(pth);
    if (isEmpty) {
      return;
    }

    const pathString = PathProcessor.convertPathToString(pth, objectPdf.ctm);

    // Check if this is the background
    const isBg = this.isBackgroundPath(pth, pathString);
    if (isBg) {
      this.bgColor = ColorUtils.getFillColor(objectPdf);
      return;
    }

    // Check for duplicate paths
    if (this.listPathString.includes(pathString)) {
      return;
    }
    this.listPathString.push(pathString);

    // Create and store path
    this.drawPath(objectPdf, pth);
  }

  /**
   * Process a stroke operation
   */
  stroke(objectPdf: ObjectPdf): void {
    if (objectPdf.CA === 0) {
      return;
    }

    const pth = objectPdf.pth;
    if (!pth || pth.cmds.length <= 1) {
      return;
    }

    const pathString = PathProcessor.convertPathToString(pth, objectPdf.ctm);
    const strokeColor = ColorUtils.getStrokeColor(objectPdf);

    // Create stroked path
    const strokeOptions = {
      fill: undefined,
      stroke: strokeColor,
      strokeWidth: objectPdf.lwidth,
      strokeDashArray: objectPdf.dash && objectPdf.dash.length > 0 ? objectPdf.dash : undefined
    };

    const path = PathProcessor.createFabricPath(objectPdf, pathString, strokeOptions);

    // Check if it's a shape
    const { isShape, shapeInfo } = PathProcessor.detectShape(pathString);
    if (isShape && shapeInfo) {
      const shapeObject = this.createShapeObject(path, shapeInfo);
      this.fabricObjects.push(shapeObject);
    } else {
      this.fabricObjects.push(this.convertPathToFabricObject(path));
    }

    this.indexObject++;
  }

  /**
   * Process text
   */
  putText(objectPdf: ObjectPdf, str: string): void {
    const textObject = TextProcessor.createTextObject(objectPdf, str, this.fontFamilyDefault);

    if (!textObject) {
      return;
    }

    // Generate key for text grouping
    const keyText = this.generateTextKey(textObject);
    this.lastKeyObject = keyText;

    if (!this.textGroups[keyText]) {
      this.textGroups[keyText] = [];
    }

    // Check for duplicates
    if (!TextProcessor.isDuplicateText(this.textGroups[keyText], textObject)) {
      this.textGroups[keyText].push(textObject);
    }

    this.indexObject++;
  }

  /**
   * Process image
   */
  putImage(
    imageObjectPdf: ObjectPdf,
    inputImageBuff: any,
    imageWidth: number,
    imageHeight: number,
    inputImageMaskBuff: any
  ): void {
    const transformations = ImageProcessor.detectImageTransformations(imageObjectPdf.ctm);
    const bounds = ImageProcessor.calculateImageBounds(imageObjectPdf.ctm, imageWidth, imageHeight);

    // Process clipping if present
    const clippingResult = this.imageProcessor.processImageClipping({
      imageObjectPdf,
      imageLeft: bounds.left,
      imageTop: bounds.top,
      imageWidth: bounds.width,
      imageHeight: bounds.height
    });

    // Create image with all options
    const imageOptions = {
      left: bounds.left,
      top: bounds.top,
      scaleX: transformations.scaleX,
      scaleY: transformations.scaleY,
      angle: transformations.angle,
      flipX: transformations.flipX,
      flipY: transformations.flipY,
      opacity: imageObjectPdf.ca,
      cropInfo: clippingResult?.cropInfo,
      clipPath: clippingResult?.clipPath
    };

    const imagePromise = this.imageProcessor.createFabricImage(
      inputImageBuff,
      imageWidth,
      imageHeight,
      inputImageMaskBuff,
      imageOptions
    );

    this.imagePromises.push(imagePromise);
    this.indexObject++;
  }

  /**
   * Complete processing and return results
   */
  async done(): Promise<PdfPage> {
    // Process paths
    this.addPaths();

    // Process texts
    this.addTexts();

    // Wait for all images to be processed
    const images = await Promise.all(this.imagePromises);
    for (const img of images) {
      if (img) {
        this.fabricObjects.push(this.convertImageToFabricObject(img));
      }
    }

    return {
      objects: this.fabricObjects,
      backgroundColor: this.bgColor ? String(this.bgColor) : undefined,
      pageWidth: this.pageWidth,
      pageHeight: this.pageHeight
    };
  }

  /**
   * Helper methods
   */
  private isPathEmpty(pth: any): boolean {
    if (!pth.crds || pth.crds.length === 0) {
      return true;
    }

    const uniqueCoords = new Set(pth.crds);
    return uniqueCoords.size <= 2;
  }

  private isBackgroundPath(pth: any, _pathString: string): boolean {
    const pathWidth = Math.abs(pth.crds[4] - pth.crds[0]);
    const pathHeight = Math.abs(pth.crds[5] - pth.crds[1]);

    const widthRatio = pathWidth / this.pageWidth;
    const heightRatio = pathHeight / this.pageHeight;

    return widthRatio > 0.98 && heightRatio > 0.98;
  }

  private drawPath(objectPdf: ObjectPdf, path: any): void {
    const pathString = PathProcessor.convertPathToString(path, objectPdf.ctm);
    const fabricPath = PathProcessor.createFabricPath(objectPdf, pathString);

    // Generate key for path grouping
    const baseKey = this.generatePathKey(objectPdf);

    if (this.lastPathGroupKey !== baseKey) {
      this.lastPathGroupKey = baseKey;
      let keyGroupPath = baseKey;

      // Handle collisions
      if (this.pathGroups[baseKey]) {
        let sequenceNum = 1;
        while (this.pathGroups[`${baseKey}#seq${sequenceNum}`]) {
          sequenceNum++;
        }
        keyGroupPath = `${baseKey}#seq${sequenceNum}`;
      }

      if (!this.pathGroups[keyGroupPath]) {
        this.pathGroups[keyGroupPath] = [];
      }

      this.pathGroups[keyGroupPath].push(fabricPath);
    } else {
      // Add to existing group
      const existingKeys = Object.keys(this.pathGroups).filter(k => k.startsWith(baseKey));
      if (existingKeys.length > 0) {
        const lastKey = existingKeys[existingKeys.length - 1];
        this.pathGroups[lastKey].push(fabricPath);
      }
    }
  }

  private addPaths(): void {
    const mergedGroups = PathProcessor.mergeConnectedGroups(this.pathGroups);

    for (const key in mergedGroups) {
      const pathsByKey = mergedGroups[key];

      if (pathsByKey.length === 1) {
        // Single path
        const path = pathsByKey[0];
        const pathString = PathProcessor.convertFabricPathToSvg(path);
        const { isShape, shapeInfo } = PathProcessor.detectShape(pathString);

        if (isShape && shapeInfo) {
          const shapeObject = this.createShapeObject(path, shapeInfo);
          this.fabricObjects.push(shapeObject);
        } else {
          this.fabricObjects.push(this.convertPathToFabricObject(path));
        }
      } else {
        // Group of paths
        const groupedPaths = PathProcessor.groupPaths(pathsByKey);

        for (const group of groupedPaths) {
          if (group.length === 1) {
            this.fabricObjects.push(this.convertPathToFabricObject(group[0]));
          } else {
            const fabricGroup = new fabric.Group(group);
            this.fabricObjects.push(this.convertGroupToFabricObject(fabricGroup));
          }
        }
      }
    }
  }

  private addTexts(): void {
    const textGroupsByStyle = TextProcessor.groupTextsByStyle(this.textGroups);

    for (const textGroup of textGroupsByStyle) {
      if (textGroup.lines.length === 1) {
        // Single line text
        const fabricText = TextProcessor.createFabricText(textGroup.lines[0]);
        this.fabricObjects.push(this.convertTextToFabricObject(fabricText, textGroup.lines[0]));
      } else {
        // Multi-line text with styles
        const fabricIText = TextProcessor.createFabricIText(textGroup);
        this.fabricObjects.push(this.convertITextToFabricObject(fabricIText));
      }
    }
  }

  private generatePathKey(objectPdf: ObjectPdf): string {
    const fill = ColorUtils.getFillColor(objectPdf);
    const fillKey = typeof fill === 'string' ? fill : 'gradient';
    return `path_${this.indexObject}_${fillKey}`;
  }

  private generateTextKey(textObject: any): string {
    return `text_${textObject.fontFamily}_${textObject.fontSize}_${textObject.fill}`;
  }

  /**
   * Convert fabric objects to FabricObject format
   */
  private convertPathToFabricObject(path: fabric.Path): FabricObject {
    const strokeValue = path.stroke ? (path.stroke as string) : null;
    const strokeWidthValue = path.strokeWidth || 0;

    return FabricObjectFactory.createPath({
      svgContent: PathProcessor.convertFabricPathToSvg(path),
      left: path.left || 0,
      top: path.top || 0,
      width: path.width || 0,
      height: path.height || 0,
      fill: (path.fill as string) || '',
      stroke: strokeValue as any,
      strokeWidth: strokeWidthValue as any,
      angle: path.angle || 0,
      scaleX: path.scaleX || 1,
      scaleY: path.scaleY || 1,
      opacity: path.opacity || 1
    });
  }

  private convertGroupToFabricObject(group: fabric.Group): FabricObject {
    const paths = (group as any)._objects as fabric.Path[];
    let combinedSvg = '<g>';

    for (const path of paths) {
      combinedSvg += PathProcessor.convertFabricPathToSvg(path);
    }
    combinedSvg += '</g>';

    return FabricObjectFactory.createSvg({
      svgContent: combinedSvg,
      left: group.left || 0,
      top: group.top || 0,
      width: group.width || 0,
      height: group.height || 0,
      scaleX: group.scaleX || 1,
      scaleY: group.scaleY || 1,
      angle: group.angle || 0,
      opacity: group.opacity || 1,
      fill: ''
    });
  }

  private convertTextToFabricObject(text: fabric.Text, textObject: ExtendedTextObject): FabricObject {
    return FabricObjectFactory.createText(textObject, {
      text: text.text || '',
      left: text.left || 0,
      top: text.top || 0,
      width: text.width || 0,
      height: text.height || 0
    });
  }

  private convertITextToFabricObject(itext: fabric.IText): FabricObject {
    return FabricObjectFactory.createIText({
      text: itext.text || '',
      left: itext.left || 0,
      top: itext.top || 0,
      width: itext.width || 0,
      height: itext.height || 0,
      fontFamily: itext.fontFamily || 'Arial',
      fontSize: itext.fontSize || 12,
      fill: (itext.fill as string) || 'black',
      angle: itext.angle || 0,
      scaleX: itext.scaleX || 1,
      scaleY: itext.scaleY || 1,
      opacity: itext.opacity || 1,
      styles: (itext as any).styles
    });
  }

  private convertImageToFabricObject(img: fabric.Image): FabricObject {
    return FabricObjectFactory.createImage({
      src: (img as any).src,
      left: img.left || 0,
      top: img.top || 0,
      width: img.width || 0,
      height: img.height || 0,
      scaleX: img.scaleX || 1,
      scaleY: img.scaleY || 1,
      angle: img.angle || 0,
      opacity: img.opacity || 1,
      flipX: img.flipX || false,
      flipY: img.flipY || false,
      cropX: (img as any).cropX,
      cropY: (img as any).cropY,
      cropWidth: (img as any).cropWidth,
      cropHeight: (img as any).cropHeight,
      clipPath: img.clipPath ? this.convertClipPath(img.clipPath) : undefined
    });
  }

  private convertClipPath(clipPath: any): FabricObject {
    if (clipPath instanceof fabric.Path) {
      return this.convertPathToFabricObject(clipPath);
    }
    return clipPath;
  }

  private createShapeObject(path: fabric.Path, shapeInfo: any): FabricObject {
    const strokeValue = path.stroke ? (path.stroke as string) : null;
    const strokeWidthValue = path.strokeWidth || 0;

    return FabricObjectFactory.createShape({
      shapeInfo,
      svgContent: PathProcessor.convertFabricPathToSvg(path),
      left: path.left || 0,
      top: path.top || 0,
      width: path.width || 0,
      height: path.height || 0,
      fill: (path.fill as string) || '',
      stroke: strokeValue as any,
      strokeWidth: strokeWidthValue as any,
      angle: shapeInfo.rotation || 0,
      scaleX: path.scaleX || 1,
      scaleY: path.scaleY || 1,
      opacity: path.opacity || 1
    });
  }
}