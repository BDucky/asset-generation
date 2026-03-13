import { fabric } from 'fabric';
import { ObjectPdf, GradientInfo, ColorInfo } from './types';

export class ColorUtils {
  /**
   * Get fill color from PDF color object
   */
  static getFill(colr: any, ca: any): string | fabric.Gradient | undefined {
    if (colr.typ == null) {
      return this.getColor(colr, ca);
    }

    const grd = colr as GradientInfo;
    const crd = grd.crds;
    const mat = grd.mat;

    if (grd.typ === 'lin') {
      const stops = [];
      const count = grd.stops?.length || 0;

      for (let i = 0; i < count; i++) {
        if (!grd.stops) continue;
        const gradientFill = this.getColor(grd.stops[i].color, grd.stops[i].opa);
        const stop = {
          offset: grd.stops[i].pos,
          color: gradientFill === 'transparent' ? 'rgba(0,0,0,0)' : gradientFill || '#000000'
        };
        stops.push(stop);
      }

      if (crd && mat) {
        const gradientUnits: 'percentage' | 'pixels' = 'percentage';

        const gradient = new fabric.Gradient({
          coords: {
            x1: (crd[0] - 0) * mat[0] + (crd[1] - 0) * mat[2] + mat[4],
            y1: (crd[0] - 0) * mat[1] + (crd[1] - 0) * mat[3] + mat[5],
            x2: (crd[2] - 0) * mat[0] + (crd[3] - 0) * mat[2] + mat[4],
            y2: (crd[2] - 0) * mat[1] + (crd[3] - 0) * mat[3] + mat[5],
          },
          colorStops: stops,
          gradientUnits,
          type: 'linear'
        });

        return gradient;
      }
    }

    console.log('Unsupported gradient type:', grd.typ);
    return undefined;
  }

  /**
   * Convert PDF color to CSS color string
   */
  static getColor(c: ColorInfo, a: number): string | undefined {
    if (!c) return undefined;

    const alpha = Math.round(a * 100) / 100;

    if (c.r !== undefined && c.g !== undefined && c.b !== undefined) {
      return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${alpha})`;
    }

    if (c.k !== undefined) {
      const v = Math.round((1 - c.k) * 255);
      return `rgba(${v},${v},${v},${alpha})`;
    }

    return undefined;
  }

  /**
   * Extract stroke color from PDF object
   */
  static getStrokeColor(objectPdf: ObjectPdf): string | undefined {
    return this.getColor(objectPdf.COLR, objectPdf.CA);
  }

  /**
   * Extract fill color from PDF object
   */
  static getFillColor(objectPdf: ObjectPdf): string | fabric.Gradient | undefined {
    return this.getFill(objectPdf.colr, objectPdf.ca);
  }

  /**
   * Check if color is transparent
   */
  static isTransparent(color: string | undefined): boolean {
    if (!color) return true;
    return color === 'transparent' || color === 'rgba(0,0,0,0)';
  }

  /**
   * Check if color is effectively invisible (transparent or very low opacity)
   */
  static isInvisible(color: string | undefined): boolean {
    if (!color) return true;
    if (this.isTransparent(color)) return true;

    // Check for very low opacity
    const match = color.match(/rgba?\([^,]+,[^,]+,[^,]+,?\s*([0-9.]+)?\)/);
    if (match && match[1]) {
      const opacity = parseFloat(match[1]);
      return opacity < 0.01;
    }

    return false;
  }
}