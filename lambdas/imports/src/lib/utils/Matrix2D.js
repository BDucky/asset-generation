import { Vector2D } from './Vector2D.js';

export class Matrix2D {
  constructor(
    scaleX = 1,
    skewY = 0,
    skewX = 0,
    scaleY = 1,
    translateX = 0,
    translateY = 0
  ) {
    this.scaleX = scaleX;
    this.skewY = skewY;
    this.skewX = skewX;
    this.scaleY = scaleY;
    this.translateX = translateX;
    this.translateY = translateY;
  }

  determinant() {
    return Math.sqrt(Math.abs(this.scaleX * this.scaleY - this.skewY * this.skewX));
  }

  normalize() {
    const normalizeValue = (matrixValue) => Math.abs(matrixValue) < 1e-9 ? 0 : matrixValue;
    
    this.scaleX = normalizeValue(this.scaleX);
    this.skewY = normalizeValue(this.skewY);
    this.skewX = normalizeValue(this.skewX);
    this.scaleY = normalizeValue(this.scaleY);
    this.translateX = normalizeValue(this.translateX);
    this.translateY = normalizeValue(this.translateY);
  }

  transformPoint(point) {
    return new Vector2D(
      point.x * this.scaleX + point.y * this.skewX + this.translateX,
      point.x * this.skewY + point.y * this.scaleY + this.translateY
    );
  }

  translate(x, y) {
    this.translateX += x;
    this.translateY += y;
  }

  rotate(angle) {
    const rotationMatrix = new Matrix2D(
      Math.cos(angle),
      -Math.sin(angle),
      Math.sin(angle),
      Math.cos(angle),
      0,
      0
    );
    this.multiply(rotationMatrix);
  }

  scale(x, y) {
    const scaleMatrix = new Matrix2D(x, 0, 0, y, 0, 0);
    this.multiply(scaleMatrix);
  }

  multiply(matrix) {
    this.setFromMatrix(new Matrix2D(
      this.scaleX * matrix.scaleX + this.skewY * matrix.skewX,
      this.scaleX * matrix.skewY + this.skewY * matrix.scaleY,
      this.skewX * matrix.scaleX + this.scaleY * matrix.skewX,
      this.skewX * matrix.skewY + this.scaleY * matrix.scaleY,
      this.translateX * matrix.scaleX + this.translateY * matrix.skewX + matrix.translateX,
      this.translateX * matrix.skewY + this.translateY * matrix.scaleY + matrix.translateY
    ));
  }

  invert() {
    const determinant = this.scaleX * this.scaleY - this.skewY * this.skewX;
    this.setFromMatrix(new Matrix2D(
      this.scaleY / determinant,
      -this.skewY / determinant,
      -this.skewX / determinant,
      this.scaleX / determinant,
      (this.skewX * this.translateY - this.scaleY * this.translateX) / determinant,
      (this.skewY * this.translateX - this.scaleX * this.translateY) / determinant
    ));
  }

  clone() {
    return new Matrix2D(
      this.scaleX,
      this.skewY,
      this.skewX,
      this.scaleY,
      this.translateX,
      this.translateY
    );
  }

  setFromMatrix(matrix) {
    this.scaleX = matrix.scaleX;
    this.skewY = matrix.skewY;
    this.skewX = matrix.skewX;
    this.scaleY = matrix.scaleY;
    this.translateX = matrix.translateX;
    this.translateY = matrix.translateY;
  }

  static toArray(matrix) {
    return [
      matrix.scaleX,
      matrix.skewY,
      matrix.skewX,
      matrix.scaleY,
      matrix.translateX,
      matrix.translateY
    ];
  }

  static fromArray(array) {
    return new Matrix2D(
      array[0],
      array[1],
      array[2],
      array[3],
      array[4],
      array[5]
    );
  }
}
