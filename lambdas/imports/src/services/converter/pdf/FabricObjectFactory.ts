import { FabricObject } from '@imports/types';
import { ExtendedTextObject } from './TextTypes';

/**
 * Factory for creating valid FabricObject instances with all required fields
 * IMPORTANT: Only provides TypeScript-required fields - does NOT change any logic
 */
export class FabricObjectFactory {
  /**
   * Get minimal required defaults for FabricObject
   * These are ONLY to satisfy TypeScript - the actual values come from
   * the original converter logic and override these
   */
  private static getMinimalDefaults(): Partial<FabricObject> {
    return {
      // Basic positioning
      originX: 'left',
      originY: 'top',
      left: 0,
      top: 0,
      width: 0,
      height: 0,

      // Stroke properties
      stroke: null,
      strokeWidth: 0,
      strokeDashArray: null,
      strokeLineCap: 'butt',
      strokeLineJoin: 'miter',
      strokeMiterLimit: 10,

      // Transform properties
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      flipX: false,
      flipY: false,
      skewX: 0,
      skewY: 0,

      // Visual properties
      fill: '',
      opacity: 1,
      shadow: null,
      shadowWidth: 0,
      visible: true,
      clipTo: null,
      backgroundColor: '',
      fillRule: 'nonzero',
      globalCompositeOperation: 'source-over',

      // Layout properties
      crossOrigin: '',
      alignX: 'none',
      alignY: 'none',
      meetOrSlice: 'meet',
      rx: 0,
      ry: 0,

      // Interaction properties
      selectable: true,
      evented: true,
      hasControls: true,
      lockMovementX: false,
      lockMovementY: false,
      lockRotation: false,
      lockScalingX: false,
      lockScalingY: false,
      lockScalingFlip: false,
      lockSkewingX: false,
      lockSkewingY: false,
      lockUniScaling: false,
      lockColor: false,
      lockFontSize: false,
      lockFont: false,
      flip: false,

      // Text-specific defaults
      filters: [],
      resizeFilters: [],
      fontFamily: '',
      fontSize: 0,
      fontWeight: 'normal',
      fontStyle: 'normal',
      lineHeight: 1,
      text: '',
      textAlign: 'left',
      textBackgroundColor: '',
      charSpacing: 0,
      minWidth: 0,
      splitByGrapheme: false,
      underline: false,
      overline: false,
      linethrough: false,
      styles: {},

      // Type-specific arrays/objects
      src: '',
      path: [],
      objects: [],
      paths: [],
      indexObject: 0
    };
  }

  /**
   * Create a path FabricObject - preserves original values
   */
  static createPath(props: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'path',
      fill: '',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      ...props  // Original values override defaults
    } as FabricObject;
  }

  /**
   * Create an SVG FabricObject - preserves original values
   */
  static createSvg(props: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'svg',
      fill: '',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      ...props  // Original values override defaults
    } as FabricObject;
  }

  /**
   * Create a text FabricObject - preserves original values
   */
  static createText(textObj: ExtendedTextObject, props?: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'text',
      text: textObj.text,
      left: textObj.left,
      top: textObj.top,
      width: textObj.width,
      height: textObj.height,
      fill: textObj.fill,
      angle: textObj.angle,
      scaleX: textObj.scaleX,
      scaleY: textObj.scaleY,
      opacity: textObj.opacity,
      fontFamily: textObj.fontFamily,
      fontSize: textObj.fontSize,
      fontWeight: textObj.fontWeight,
      fontStyle: textObj.fontStyle as any,  // Original logic preserved
      underline: textObj.underline,
      linethrough: textObj.linethrough,
      textAlign: textObj.textAlign,
      stroke: textObj.stroke,
      strokeWidth: textObj.strokeWidth || 0,
      ...props  // Override with any additional props
    } as FabricObject;
  }

  /**
   * Create an i-text FabricObject - preserves original values
   */
  static createIText(props: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'i-text',
      fill: '',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      text: '',
      ...props  // Original values override defaults
    } as FabricObject;
  }

  /**
   * Create an image FabricObject - preserves original values
   */
  static createImage(props: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'image',
      fill: '',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      ...props  // Original values override defaults
    } as FabricObject;
  }

  /**
   * Create a shape FabricObject - preserves original values
   */
  static createShape(props: Partial<FabricObject>): FabricObject {
    return {
      ...this.getMinimalDefaults(),
      type: 'shape',
      fill: '',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
      ...props  // Original values override defaults
    } as FabricObject;
  }
}