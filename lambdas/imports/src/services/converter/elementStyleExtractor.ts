import {
  MasterGradientElement,
  MasterShadowElement,
  MasterStrokeElement,
  MasterFilterElement,
  MasterFillElement,
} from '@imports/types/master-page-data';
import { FabricObject } from '@imports/types';
import { getColor, transformAngleByOffset } from '@shared/helpers/utility';
import { BLEND_MODES } from '../constants';

export class ElementStyleExtractor {
  /**
   * Extract stroke properties from fabric object
   */
  static getStroke(fabricObject: FabricObject): MasterStrokeElement | undefined {
    if (!fabricObject.stroke) {
      return undefined;
    }

    return {
      enabled: true,
      width: fabricObject.strokeWidth,
      color: getColor(fabricObject.stroke, 1),
      opacity: 100,
    };
  }

  /**
   * Extract shadow properties from fabric object
   */
  static getShadow(fabricObject: FabricObject): MasterShadowElement | undefined {
    if (!fabricObject.shadow) {
      return undefined;
    }

    const { offsetX, offsetY } = fabricObject.shadow;
    const { distance, angle } = transformAngleByOffset(offsetX, offsetY);

    return {
      enabled: true,
      color: fabricObject.shadow.color,
      blur: fabricObject.shadow.blur,
      distance,
      angle,
    };
  }

  /**
   * Extract gradient properties from fabric object
   */
  static getGradient(fabricObject: FabricObject): MasterGradientElement | undefined {
    if (!fabricObject.fill || typeof fabricObject.fill === 'string') {
      return undefined;
    }

    console.log(`getGradient`, fabricObject.fill);
    // TODO: Implement gradient extraction when needed
    return undefined;
  }

  /**
   * Extract opacity as a filter element
   */
  static getOpacity(fabricObject: FabricObject): MasterFilterElement | undefined {
    if (fabricObject.opacity === 1) {
      return {
        enabled: true,
        value: 100,
      };
    }

    return {
      enabled: true,
      value: fabricObject.opacity * 100,
    };
  }

  /**
   * Extract rotation as a filter element
   */
  static getRotation(fabricObject: FabricObject): MasterFilterElement | undefined {
    if (fabricObject.angle === 0) {
      return undefined;
    }

    return {
      enabled: true,
      value: fabricObject.angle,
    };
  }

  /**
   * Extract fill properties from fabric object
   */
  static getFill(
    fabricObject: FabricObject,
    overrideObject?: FabricObject
  ): MasterFillElement | undefined {
    const fill = overrideObject?.fill ?? fabricObject.fill;

    if (overrideObject && !fill) {
      return {
        enabled: true,
        value: getColor('#000000', 0),
        opacity: 0,
      };
    }

    if (typeof fill !== 'string') {
      return undefined;
    }

    let opacity = 100;
    if (fill.startsWith('rgba')) {
      const rgbaValues = fill.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/);
      if (rgbaValues) {
        const [, r, g, b, a] = rgbaValues;
        opacity = parseFloat(a) * 100;
        const color = getColor(`rgb(${r},${g},${b})`, opacity / 100);
        return {
          enabled: true,
          value: color,
          opacity: opacity,
        };
      }
    }

    return {
      enabled: true,
      value: fill,
      opacity: opacity,
    };
  }

  /**
   * Extract blend mode if it's a valid option
   */
  static getGlobalCompositeOperation(fabricObject: FabricObject): string | undefined {
    const blendMode = fabricObject.globalCompositeOperation;
    if (BLEND_MODES.includes(blendMode as any)) {
      return blendMode;
    }
    return undefined;
  }

  /**
   * Decompose a transform matrix into position, scale, and rotation
   */
  static decomposeTransformMatrix(matrix: number[]): {
    top: number;
    left: number;
    scaleX: number;
    scaleY: number;
    angle: number;
  } {
    const [a, b, c, d, e, f] = matrix;
    const scaleX = Math.sqrt(a * a + b * b);
    const scaleY = Math.sqrt(c * c + d * d);
    const angle = Math.atan2(b, a) * (180 / Math.PI);

    return {
      left: e,
      top: f,
      scaleX,
      scaleY,
      angle,
    };
  }
}