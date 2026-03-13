// iO
export class Vector2D {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  add(vector) {
    return new Vector2D(this.x + vector.x, this.y + vector.y);
  }

  clone() {
    return new Vector2D(this.x, this.y);
  }

  set(vector) {
    this.x = vector.x;
    this.y = vector.y;
  }

  equals(vector) {
    return this.x === vector.x && this.y === vector.y;
  }

  normalize(length) {
    const magnitude = Math.sqrt(this.x * this.x + this.y * this.y);
    this.x *= length / magnitude;
    this.y *= length / magnitude;
  }

  offset(dx, dy) {
    this.x += dx;
    this.y += dy;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  subtract(vector) {
    return new Vector2D(this.x - vector.x, this.y - vector.y);
  }

  static distance(vector1, vector2) {
    return Vector2D.magnitude(vector1.x - vector2.x, vector1.y - vector2.y);
  }

  static lerp(start, end, t) {
    return new Vector2D(
      start.x + t * (end.x - start.x),
      start.y + t * (end.y - start.y)
    );
  }

  static fromPolar(length, angle) {
    return new Vector2D(length * Math.cos(angle), length * Math.sin(angle));
  }

  static magnitude(x, y) {
    return Math.sqrt(x * x + y * y);
  }
}

export class Matrix4 {
  static create() {
    return new Float32Array(4);
  }

  static add(matrix1, matrix2, result) {
    result[0] = matrix1[0] + matrix2[0];
    result[1] = matrix1[1] + matrix2[1];
    result[2] = matrix1[2] + matrix2[2];
    result[3] = matrix1[3] + matrix2[3];
  }

  static set(source, target) {
    target[0] = source[0];
    target[1] = source[1];
    target[2] = source[2];
    target[3] = source[3];
  }
}

export class Matrix16 {
  static create(matrix) {
    const result = new Float32Array(16);
    result[0] = result[5] = result[10] = result[15] = 1;
    if (matrix)
      Matrix16.set(matrix, result);
    return result;
  }

  static set(source, target) {
    target[0] = source[0];
    target[1] = source[1];
    target[2] = source[2];
    target[3] = source[3];
    target[4] = source[4];
    target[5] = source[5];
    target[6] = source[6];
    target[7] = source[7];
    target[8] = source[8];
    target[9] = source[9];
    target[10] = source[10];
    target[11] = source[11];
    target[12] = source[12];
    target[13] = source[13];
    target[14] = source[14];
    target[15] = source[15];
  }

  static multiply(matrix1, matrix2, result) {
    const a00 = matrix1[0],
      a01 = matrix1[1],
      a02 = matrix1[2],
      a03 = matrix1[3],
      a10 = matrix1[4],
      a11 = matrix1[5],
      a12 = matrix1[6],
      a13 = matrix1[7],
      a20 = matrix1[8],
      a21 = matrix1[9],
      a22 = matrix1[10],
      a23 = matrix1[11],
      a30 = matrix1[12],
      a31 = matrix1[13],
      a32 = matrix1[14],
      a33 = matrix1[15];

    let b00 = matrix2[0],
      b01 = matrix2[1],
      b02 = matrix2[2],
      b03 = matrix2[3];

    result[0] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
    result[1] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
    result[2] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
    result[3] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;

    b00 = matrix2[4];
    b01 = matrix2[5];
    b02 = matrix2[6];
    b03 = matrix2[7];

    result[4] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
    result[5] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
    result[6] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
    result[7] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;

    b00 = matrix2[8];
    b01 = matrix2[9];
    b02 = matrix2[10];
    b03 = matrix2[11];

    result[8] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
    result[9] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
    result[10] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
    result[11] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;

    b00 = matrix2[12];
    b01 = matrix2[13];
    b02 = matrix2[14];
    b03 = matrix2[15];

    result[12] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
    result[13] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
    result[14] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
    result[15] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;

    return result;
  }

  static inverse(matrix, result) {
    const a00 = matrix[0],
      a01 = matrix[1],
      a02 = matrix[2],
      a03 = matrix[3],
      a10 = matrix[4],
      a11 = matrix[5],
      a12 = matrix[6],
      a13 = matrix[7],
      a20 = matrix[8],
      a21 = matrix[9],
      a22 = matrix[10],
      a23 = matrix[11],
      a30 = matrix[12],
      a31 = matrix[13],
      a32 = matrix[14],
      a33 = matrix[15],
      b00 = a00 * a11 - a01 * a10,
      b01 = a00 * a12 - a02 * a10,
      b02 = a00 * a13 - a03 * a10,
      b03 = a01 * a12 - a02 * a11,
      b04 = a01 * a13 - a03 * a11,
      b05 = a02 * a13 - a03 * a12,
      b06 = a20 * a31 - a21 * a30,
      b07 = a20 * a32 - a22 * a30,
      b08 = a20 * a33 - a23 * a30,
      b09 = a21 * a32 - a22 * a31,
      b10 = a21 * a33 - a23 * a31,
      b11 = a22 * a33 - a23 * a32;

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;

    if (!det) {
      return null;
    }

    det = 1.0 / det;

    result[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    result[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    result[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    result[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    result[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    result[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    result[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    result[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    result[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    result[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    result[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    result[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    result[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    result[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    result[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    result[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;

    return result;
  }

  static transformPoint(matrix, point, result) {
    const x = point[0],
      y = point[1];
    result[0] = x * matrix[0] + y * matrix[4] + matrix[12];
    result[1] = x * matrix[1] + y * matrix[5] + matrix[13];
  }

  static transformVector(matrix, vector, result) {
    const x = vector[0],
      y = vector[1],
      z = vector[2],
      w = vector[3];
    result[0] = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12] * w;
    result[1] = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13] * w;
    result[2] = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14] * w;
    result[3] = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15] * w;
  }
}