import {
  LessInfoCorjlAsset,
  FabricObject,
  DataInfoConvertToMasterElement,
} from '@imports/types';
import {
  MasterTextboxElement,
  MasterImageElement,
  MasterSvgElement,
  MasterShapeElement,
  MasterClippingMaskElement,
  MasterClippingTextElement,
} from '@imports/types/master-page-data';
import { getFontSize } from '@shared/helpers/units';
import { getElementKey, getColor } from '@shared/helpers/utility';
import { generateChecksum } from '@shared/helpers/file';
import { ElementStyleExtractor } from './elementStyleExtractor';

export default class MasterElementConverter {
  private fabricObject: FabricObject;
  private dataInfo: DataInfoConvertToMasterElement;
  private elementKey: string;
  constructor(fabricObject: FabricObject, dataInfo: DataInfoConvertToMasterElement) {
    this.elementKey = getElementKey();
    this.fabricObject = fabricObject;
    this.dataInfo = dataInfo;
  }

  private getStroke() {
    return ElementStyleExtractor.getStroke(this.fabricObject);
  }

  private getShadow() {
    return ElementStyleExtractor.getShadow(this.fabricObject);
  }

  private getGradient() {
    return ElementStyleExtractor.getGradient(this.fabricObject);
  }

  private getOpacity() {
    return ElementStyleExtractor.getOpacity(this.fabricObject);
  }

  private getRotation() {
    return ElementStyleExtractor.getRotation(this.fabricObject);
  }

  private getFill(fabricObject?: FabricObject) {
    return ElementStyleExtractor.getFill(this.fabricObject, fabricObject);
  }

  private getGlobalCompositeOperation() {
    return ElementStyleExtractor.getGlobalCompositeOperation(this.fabricObject);
  }

  private getAttributes(assetInfo?: LessInfoCorjlAsset) {
    const attributes = assetInfo?.attributes ?? {
      scaleX: 1,
      scaleY: 1,
      optimizeWidth: this.fabricObject.width,
      optimizeHeight: this.fabricObject.height,
    };
    const scaleX = (this.fabricObject.width / attributes.optimizeWidth) * this.fabricObject.scaleX;
    const scaleY = (this.fabricObject.height / attributes.optimizeHeight) * this.fabricObject.scaleY;
    return {
      optimizeWidth: attributes.optimizeWidth,
      optimizeHeight: attributes.optimizeHeight,
      scaleX: parseFloat(scaleX.toFixed(2)),
      scaleY: parseFloat(scaleY.toFixed(2)),
    };
  }

  private decomposeTransformMatrix(matrix: number[]) {
    return ElementStyleExtractor.decomposeTransformMatrix(matrix);
  }

  convertToBaseMasterElement() {
    // if (this.fabricObject.transformMatrix) {
    //   const resultTransform = this.decomposeTransformMatrix(this.fabricObject.transformMatrix);
    //   this.fabricObject.left += resultTransform.left;
    //   this.fabricObject.top += resultTransform.top;
    //   this.fabricObject.scaleX *= resultTransform.scaleX;
    //   this.fabricObject.scaleY *= resultTransform.scaleY;
    //   this.fabricObject.angle += resultTransform.angle;
    //   this.fabricObject.transformMatrix = undefined;
    // }

    const left = this.fabricObject.left;
    const top = this.fabricObject.top;
    return {
      sectionIndex: this.dataInfo.sectionIndex,
      name: this.fabricObject.name || undefined,
      originX: 'left',
      originY: 'top',
      left: left,
      top: top,
      angle: this.fabricObject.angle,
      flipX: this.fabricObject.flipX,
      flipY: this.fabricObject.flipY,
      globalCompositeOperation: this.getGlobalCompositeOperation(),
      skewX: this.fabricObject.skewX,
      skewY: this.fabricObject.skewY,
      selectable: true,
      visible: this.fabricObject.visible,
      lockByDesigner: false,
      lockByCustomer: false,
      backstage: {
        stroke: this.getStroke(),
        shadow: this.getShadow(),
        gradient: this.getGradient(),
        opacity: this.getOpacity(),
        rotation: this.getRotation(),
        fill: this.getFill(),
      }
    }
  }

  async convertToMasterTextboxElement(): Promise<MasterTextboxElement> {
    const wrapText = this.fabricObject.type === 'textbox';
    const pixelsPerUnit = 96;
    const fontInfo = this.dataInfo.assetBySrc[this.fabricObject.fontFamily];
    const baseMasterElement = this.convertToBaseMasterElement();
    const fontSize = getFontSize(this.fabricObject.fontSize, pixelsPerUnit);
    const text = this.fabricObject.text;
    const width = this.fabricObject.width;
    const height = this.fabricObject.height;
    const scaleX = this.fabricObject.scaleX;
    const scaleY = this.fabricObject.scaleY;
    // console.log(`textbox: ${text} | width: ${width} | height: ${height} | scaleX: ${scaleX} | scaleY: ${scaleY} | fontSize: ${this.fabricObject.fontSize} -> ${fontSize}`);
    const element: MasterTextboxElement = {
      elementKey: this.elementKey,
      type: 'textbox',
      text: text,
      originalText: text,
      ...baseMasterElement,
      width: width,
      height: height,
      scaleX: scaleX,
      scaleY: scaleY,
      fontSize: fontSize,
      textAlign: this.fabricObject.textAlign,
      styles: this.fabricObject.styles,
      fontStyle: this.fabricObject.fontStyle,
      fontWeight: this.fabricObject.fontWeight,
      fontFamily: fontInfo?.attributes?.fontFamily,
      underline: this.fabricObject.underline,
      linethrough: this.fabricObject.linethrough,
      charSpacing: this.fabricObject.charSpacing,
      wrapText,
      fill: typeof this.fabricObject.fill === 'string' ? this.fabricObject.fill : '#000000',
      asset: {
        selected: fontInfo?.assetId,
        available: fontInfo?.assetId ? [fontInfo.assetId] : [],
        originFontFamily: fontInfo?.originFontFamily,
      },
      protection: {
        elementSettings: {
          customerHiddenLayers: false,
          requireText: false,
          lockSize: false,
          lockColor: false,
          lockFont: false,
          lockText: false,
          lockStyle: false,
        }
      },
    };
    return element;
  }
  
  async convertMasterImageElement(): Promise<MasterImageElement | MasterSvgElement> {
    let fileNameByHash = '';
    let extension = 'png';
    if(this.fabricObject.svgContent) {
      fileNameByHash = generateChecksum(this.fabricObject.svgContent);
      extension = 'svg';
    } else {
      fileNameByHash = generateChecksum(this.fabricObject.src);
    }

    const assetInfo = this.dataInfo.assetBySrc[fileNameByHash];
    if (!assetInfo) {
      console.log(`convertMasterImageElement not found ${this.dataInfo.designName}`);
    }

    const attributes = assetInfo?.attributes ?? {
      scaleX: 1,
      scaleY: 1,
      optimizeWidth: this.fabricObject.width,
      optimizeHeight: this.fabricObject.height,
    };

    let type: 'image' | 'svg' = 'image';
    let numberOfColors: number | undefined = undefined;
    let colors: string[] | undefined = undefined;
    let scaleX = this.fabricObject.scaleX * attributes.scaleX;
    let scaleY = this.fabricObject.scaleY * attributes.scaleY;
    let needSetCorrectSvg = false;
    if (extension === 'svg') {
      type = 'svg';
      numberOfColors = assetInfo?.attributes?.numberOfColors;
      colors = assetInfo?.attributes?.colors ?? [];
      scaleX = (this.fabricObject.width / attributes.optimizeWidth) * this.fabricObject.scaleX;
      scaleY = (this.fabricObject.height / attributes.optimizeHeight) * this.fabricObject.scaleY;
      needSetCorrectSvg = attributes.optimizeWidth !== attributes.origWidth && attributes.optimizeHeight !== attributes.origHeight;
    }

    const baseMasterElement = this.convertToBaseMasterElement();
    const displayWidth = this.fabricObject.cropWidth ? this.fabricObject.cropWidth / scaleX : attributes.optimizeWidth;
    const displayHeight = this.fabricObject.cropHeight ? this.fabricObject.cropHeight / scaleY : attributes.optimizeHeight;
    if (this.fabricObject.cropX || this.fabricObject.cropY) {
      console.log('convertMasterImageElement', {
        optimizeWidth: attributes.optimizeWidth,
        optimizeHeight: attributes.optimizeHeight,
        width: this.fabricObject.width,
        height: this.fabricObject.height,
        cropWidth: this.fabricObject.cropWidth,
        cropHeight: this.fabricObject.cropHeight,
        displayWidth,
        displayHeight,
        cropX: this.fabricObject.cropX,
        cropY: this.fabricObject.cropY,
        scaleX,
        scaleY,
      });
    }

    const element: MasterImageElement | MasterSvgElement = {
      elementKey: this.elementKey,
      type: type,
      ...baseMasterElement,
      cropX: this.fabricObject.cropX,
      cropY: this.fabricObject.cropY,
      scaleX,
      scaleY,
      width: displayWidth,
      height: displayHeight,
      asset: assetInfo ? {
        selected: assetInfo.assetId,
        available: [assetInfo.assetId],
      } : undefined,
      numberOfColors,
      colors,
      svgCorrectDims: needSetCorrectSvg ?  {
        width: attributes.optimizeWidth,
        height: attributes.optimizeHeight,
      } : undefined,
    };
  
    return element;
  }

  async convertPathTypeToMasterSvgElement(): Promise<MasterSvgElement | MasterShapeElement> {
    const svgContent = this.fabricObject.svgContent;
    const listColors = [this.fabricObject.fill].map((val) => typeof val === 'string' ? val : getColor(val, 100));
    const fileNameByHash = generateChecksum(svgContent);
    const assetInfo = this.dataInfo.assetBySrc[fileNameByHash];
    const baseMasterElement = this.convertToBaseMasterElement();
    const attributes = assetInfo?.attributes ?? {
      scaleX: 1,
      scaleY: 1,
      optimizeWidth: this.fabricObject.width,
      optimizeHeight: this.fabricObject.height,
      origWidth: this.fabricObject.width,
      origHeight: this.fabricObject.height,
      colors: listColors,
    };

    if (!assetInfo) {
      console.log(`convertPathTypeToMasterSvgElement asset not found ${this.dataInfo.designName}`, svgContent);
    }

    const scaleX = (this.fabricObject.width / attributes.optimizeWidth) * this.fabricObject.scaleX;
    const scaleY = (this.fabricObject.height / attributes.optimizeHeight) * this.fabricObject.scaleY;
    const needSetCorrectSvg = attributes.optimizeWidth !== attributes.origWidth && attributes.optimizeHeight !== attributes.origHeight;
    let svgObjectColors = attributes.colors;
    if (attributes.colors?.length === listColors.length) {
      svgObjectColors = listColors;
    }

    const element: MasterSvgElement = {
      elementKey: this.elementKey,
      type: 'svg',
      ...baseMasterElement,
      scaleX: parseFloat(scaleX.toFixed(2)),
      scaleY: parseFloat(scaleY.toFixed(2)),
      width: attributes.optimizeWidth,
      height: attributes.optimizeHeight,
      asset: assetInfo ? {
        selected: assetInfo.assetId,
        available: [assetInfo.assetId],
      } : undefined,
      numberOfColors: assetInfo?.attributes?.numberOfColors,
      colors: svgObjectColors,
      svgCorrectDims: needSetCorrectSvg ?  {
        width: attributes.optimizeWidth,
        height: attributes.optimizeHeight,
      } : undefined,
    };
    return element;
  }

  async convertShapeTypeToMasterShapeElement(): Promise<MasterShapeElement> {
    const baseMasterElement = this.convertToBaseMasterElement();
    const svgContent = this.fabricObject.svgContent;
    const fileNameByHash = generateChecksum(svgContent);
    const corjlShapeAsset: LessInfoCorjlAsset | undefined = this.dataInfo.assetBySrc[fileNameByHash];
    if (!corjlShapeAsset) {
      console.log(`convertShapeTypeToMasterShapeElement asset not found ${this.dataInfo.designName}`, svgContent);
    }

    const shapeInfo = this.fabricObject.shapeInfo;
    const rotation = shapeInfo?.rotation ?? 0;
    const attributes = this.getAttributes(corjlShapeAsset);    // Calculate the correct position after rotation
    const originalAngle = this.fabricObject.angle || 0;
    const newAngle = rotation || 0;
    const width = attributes.optimizeWidth * attributes.scaleX;
    const height = attributes.optimizeHeight * attributes.scaleY;
    const originalRad = (originalAngle || 0) * Math.PI / 180;
    const newRad = (newAngle || 0) * Math.PI / 180;
    const angleDiff = newRad - originalRad;
    const centerX = this.fabricObject.left + width / 2;
    const centerY = this.fabricObject.top + height / 2;
    const offsetX = -width / 2;
    const offsetY = -height / 2;
    const rotatedOffsetX = offsetX * Math.cos(angleDiff) - offsetY * Math.sin(angleDiff);
    const rotatedOffsetY = offsetX * Math.sin(angleDiff) + offsetY * Math.cos(angleDiff);
    const newLeft = centerX + rotatedOffsetX;
    const newTop = centerY + rotatedOffsetY;
    const element: MasterShapeElement = {
      elementKey: this.elementKey,
      type: 'shape',
      ...baseMasterElement,
      angle: newAngle,
      top: newTop,
      left: newLeft,
      originX: this.fabricObject.originX,
      originY: this.fabricObject.originY,
      fill: this.fabricObject.fill,
      stroke: this.fabricObject.stroke,
      strokeWidth: this.fabricObject.strokeWidth,
      strokeDashArray: this.fabricObject.strokeDashArray,
      opacity: this.fabricObject.opacity,
      scaleX: attributes.scaleX,
      scaleY: attributes.scaleY,
      flipX:  shapeInfo?.type === 'ParallelogramLeft' ? true : false,
      width: attributes.optimizeWidth,
      height: attributes.optimizeHeight,
      asset: corjlShapeAsset ? {
        selected: corjlShapeAsset.assetId,
        available: [corjlShapeAsset.assetId],
      } : undefined,
      backstage: {
        ...baseMasterElement.backstage,
        fill: this.getFill(this.fabricObject),
      },
    };
    return element;
  }

  
  private caculateViewport(imageCanvasScale: number, originalClipPathObject: MasterShapeElement | MasterSvgElement, originalImageObject: MasterImageElement | MasterSvgElement) {
    const clippingWidth = (originalClipPathObject.width ?? 0) * (originalClipPathObject.scaleX ?? 1);
    const clippingHeight = (originalClipPathObject.height ?? 0) * (originalClipPathObject.scaleY ?? 1);
    const imageWidth = (originalImageObject.width ?? 0) * (originalImageObject.scaleX ?? 1);
    const imageHeight = (originalImageObject.height ?? 0) * (originalImageObject.scaleY ?? 1);
    const viewportWidth = clippingWidth / imageWidth;
    const viewportHeight = clippingHeight / imageHeight;
    const clippingLeft = (originalClipPathObject.left ?? 0);
    const clippingTop = (originalClipPathObject.top ?? 0);
    const imageLeft = (originalImageObject.left ?? 0);
    const imageTop = (originalImageObject.top ?? 0);
    const imageAngle = (originalImageObject.angle ?? 0);
    const widthByImageCanvasScale = viewportWidth * imageCanvasScale;
    const heightByImageCanvasScale = viewportHeight * imageCanvasScale;
    // If image is rotated, we need to calculate viewport based on actual rotated coordinates
    if (imageAngle !== 0) {
      return {
        x: 0,
        y: 0,
        width: widthByImageCanvasScale,
        height: heightByImageCanvasScale,
      };
    } else {
      // Original calculation for non-rotated images
      const viewportLeft = (clippingLeft - imageLeft) / imageWidth;
      const viewportTop = (clippingTop - imageTop) / imageHeight;

      return {
        x: Math.abs(viewportLeft),
        y: Math.abs(viewportTop),
        width: widthByImageCanvasScale,
        height: heightByImageCanvasScale,
      };
    }
  }

  async createClippingMark() {
    const clipPath = this.fabricObject.clipPath as FabricObject;
    const elementKey = getElementKey();
    const clippingShapeConverter = new MasterElementConverter(clipPath, this.dataInfo);
    let clippingShapeMasterElement: MasterSvgElement | MasterShapeElement | undefined;
    if (clipPath.type === 'shape') {
      clippingShapeMasterElement = await clippingShapeConverter.convertShapeTypeToMasterShapeElement();
    } else {
      clippingShapeMasterElement = await clippingShapeConverter.convertPathTypeToMasterSvgElement();
    }

    const originalImageObject = await this.convertMasterImageElement();
    const imageCanvasScale = 1;
    const imageViewport = this.caculateViewport(imageCanvasScale, clippingShapeMasterElement, originalImageObject);
    const element = <MasterClippingMaskElement>{
      ...clippingShapeMasterElement,
      elementKey,
      isMakeClippingMask: true,
      isPreviewClippingMask: false,
      indexClipPath: 2,
      indexImage: 1,
      imageCrop: {
        x: 0,
        y: 0,
        width: originalImageObject.width ?? 0,
        height: originalImageObject.height ?? 0,
      },
      tileImageOption: { enabled: false, value: 100 },
      imageAngle: originalImageObject.angle ?? 0,
      type: 'clipping-mask',
      name: `Clipping mask ${elementKey}`,
      originalClipPathObject: {
        ...clippingShapeMasterElement,
        isMakeClippingMask: true,
        selectable: true,
        lockByDesigner: false,
        lockByCustomer: false,
      },
      originalImageObject: {
        ...originalImageObject,
        selectable: true,
        lockByDesigner: false,
        lockByCustomer: false,
      },
      imageFlipX: originalImageObject.flipX,
      imageFlipY: originalImageObject.flipY,
      isCreateFirst: true,
      imageCanvasScale,
      imageViewport,
    };
    // console.log(`convertClipPathToMasterClippingElement element`, JSON.stringify(element));
    return element;
  }

  async createClippingText() {
    const clipPath = this.fabricObject.clipPath as FabricObject;
    const elementKey = getElementKey();
    const imageObjectClipping = await this.convertMasterImageElement();
    const originalImageAngle = imageObjectClipping.angle ?? 0;
    const clippingTextConverter = new MasterElementConverter(clipPath, this.dataInfo);
    const masterTextboxElement = await clippingTextConverter.convertToMasterTextboxElement();
    return <MasterClippingTextElement>{
      ...masterTextboxElement,
      elementKey,
      isMakeClippingMask: true,
      isPreviewClippingMask: false,
      indexClipPath: 2,
      indexImage: 1,
      imageCrop: {
        x: 0,
        y: 0,
        width: imageObjectClipping.width ?? 0,
        height: imageObjectClipping.height ?? 0,
      },
      tileImageOption: { enabled: false, value: 100 },
      imageAngle: originalImageAngle,
      type: 'clipping-text',
      originalClipPathObject: imageObjectClipping,
    };
  }

  async convertClipPathToMasterClippingElement(): Promise<MasterClippingMaskElement | MasterClippingTextElement | undefined> {
    const clipPath = this.fabricObject.clipPath as FabricObject;
    if (clipPath.type === 'textbox' || clipPath.type === 'i-text') {
      return await this.createClippingText();
    }
    return await this.createClippingMark();
  }
}
