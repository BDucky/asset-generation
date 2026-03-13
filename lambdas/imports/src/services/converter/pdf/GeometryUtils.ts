import { BoundingBox } from './types';

export class GeometryUtils {
  /**
   * Parse float and handle negative zero
   */
  static parseFloat(value: number): number {
    const result = parseFloat(value.toFixed(2));
    return result === 0 ? 0 : result; // Convert -0 to 0
  }

  /**
   * Normalize zero (convert -0 to 0)
   */
  static normalizeZero(value: number): number {
    return value === 0 ? 0 : value;
  }

  /**
   * Scale a matrix
   */
  static scaleMatrix(m: number[], scale: number): void {
    for (let i = 0; i < 4; i++) {
      m[i] *= scale;
    }
  }

  /**
   * Concatenate two transformation matrices
   */
  static concatMatrices(m: number[], w: number[]): number[] {
    return [
      m[0] * w[0] + m[2] * w[1],
      m[1] * w[0] + m[3] * w[1],
      m[0] * w[2] + m[2] * w[3],
      m[1] * w[2] + m[3] * w[3],
      m[0] * w[4] + m[2] * w[5] + m[4],
      m[1] * w[4] + m[3] * w[5] + m[5]
    ];
  }

  /**
   * Multiply a point by a transformation matrix
   */
  static multiplyPointByMatrix(m: number[], p: number[]): number[] {
    return [
      p[0] * m[0] + p[1] * m[2] + m[4],
      p[0] * m[1] + p[1] * m[3] + m[5]
    ];
  }

  /**
   * Get angle from transformation matrix
   */
  static getAngleFromMatrix(matrix: number[]): number {
    const angle = Math.atan2(matrix[1], matrix[0]) * (180 / Math.PI);

    if (angle !== 0) {
      const normalizedAngle = Math.abs((angle + 360) % 360);
      const roundedAngle = Math.round(normalizedAngle);
      return roundedAngle === 360 ? 0 : roundedAngle;
    }

    return 0;
  }

  /**
   * Calculate bounding rectangle for a set of points
   */
  static calculateBoundingRectangle(
    points: number[],
    startIndex: number | null = null,
    endIndex: number | null = null
  ): BoundingBox {
    if (startIndex == null) {
      startIndex = 0;
    }

    if (endIndex == null) {
      endIndex = points.length;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let i = startIndex; i < endIndex; i += 2) {
      const x = points[i];
      const y = points[i + 1];
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }

    return { minX, minY, maxX, maxY };
  }

  /**
   * Calculate distance between two bounding boxes
   */
  static calculateBoxDistance(box1: BoundingBox, box2: BoundingBox): number {
    const dx = Math.max(0, Math.max(box1.minX, box2.minX) - Math.min(box1.maxX, box2.maxX));
    const dy = Math.max(0, Math.max(box1.minY, box2.minY) - Math.min(box1.maxY, box2.maxY));
    const minDistance = Math.sqrt(dx * dx + dy * dy);

    if (minDistance <= 0) {
      // Boxes overlap, calculate center distance
      const centerX1 = (box1.minX + box1.maxX) / 2;
      const centerY1 = (box1.minY + box1.maxY) / 2;
      const centerX2 = (box2.minX + box2.maxX) / 2;
      const centerY2 = (box2.minY + box2.maxY) / 2;
      return Math.sqrt(Math.pow(centerX2 - centerX1, 2) + Math.pow(centerY2 - centerY1, 2));
    }

    return minDistance;
  }

  /**
   * Check if two rectangles are vertically aligned
   */
  static areVerticallyAligned(box1: BoundingBox, box2: BoundingBox, tolerance = 5): boolean {
    return Math.abs(box1.minX - box2.minX) < tolerance ||
           Math.abs(box1.maxX - box2.maxX) < tolerance;
  }

  /**
   * Check if two rectangles are horizontally aligned
   */
  static areHorizontallyAligned(box1: BoundingBox, box2: BoundingBox, tolerance = 5): boolean {
    return Math.abs(box1.minY - box2.minY) < tolerance ||
           Math.abs(box1.maxY - box2.maxY) < tolerance;
  }

  /**
   * Check if a path represents a rectangle
   */
  static isRectanglePath(cmds: string[], coords: number[]): boolean {
    return cmds.length === 5 &&
           cmds[0] === 'M' &&
           cmds[1] === 'L' &&
           cmds[2] === 'L' &&
           cmds[3] === 'L' &&
           cmds[4] === 'Z' &&
           coords.length === 8;
  }

  /**
   * Check if a path represents a circle
   */
  static isCirclePath(path: any): boolean {
    if (!path || !Array.isArray(path.cmds) || !Array.isArray(path.crds)) {
      return false;
    }

    if (path.cmds.length !== 5) {
      return false;
    }

    if (!(path.cmds[0] === 'M' && path.cmds.slice(1).every((cmd: string) => cmd === 'C'))) {
      return false;
    }

    if (path.crds.length !== 13 * 2) {
      return false;
    }

    return true;
  }

  /**
   * Transform coordinates by a matrix
   */
  static transformCoordinates(coords: number[], matrix: number[]): number[] {
    const transformed: number[] = [];

    for (let i = 0; i < coords.length; i += 2) {
      const x = coords[i];
      const y = coords[i + 1];
      const tx = x * matrix[0] + y * matrix[2] + matrix[4];
      const ty = x * matrix[1] + y * matrix[3] + matrix[5];
      transformed.push(tx, ty);
    }

    return transformed;
  }
}