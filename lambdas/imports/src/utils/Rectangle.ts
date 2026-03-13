export class Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
  static staticArray = new Float32Array(2);

  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  getArea(): number {
    return this.width * this.height;
  }

  clone(): Rectangle {
    return new Rectangle(this.x, this.y, this.width, this.height);
  }

  contains(x: number, y: number): boolean {
    return x >= this.x && x <= this.x + this.width && (y >= this.y && y <= this.y + this.height);
  }

  containsPoint(point: { x: number; y: number }): boolean {
    return this.contains(point.x, point.y);
  }

  containsRectangle(rect: Rectangle): boolean {
    return this.x <= rect.x && this.y <= rect.y && rect.x + rect.width <= this.x + this.width && rect.y + rect.height <= this.y + this.height;
  }

  copyFrom(rect: Rectangle): void {
    this.x = rect.x;
    this.y = rect.y;
    this.width = rect.width;
    this.height = rect.height;
  }

  equals(rect: Rectangle): boolean {
    return this.x === rect.x && this.y === rect.y && this.width === rect.width && this.height === rect.height;
  }

  pad(x: number, y: number): void {
    this.x -= x;
    this.y -= y;
    this.width += 2 * x;
    this.height += 2 * y;
  }

  padByPoint(point: { x: number; y: number }): void {
    this.pad(point.x, point.y);
  }

  intersection(rect: Rectangle): Rectangle {
    const x = Math.max(this.x, rect.x);
    const y = Math.max(this.y, rect.y);
    const right = Math.min(this.x + this.width, rect.x + rect.width);
    const bottom = Math.min(this.y + this.height, rect.y + rect.height);
    
    if (right < x || bottom < y) {
      return new Rectangle();
    }
    return new Rectangle(x, y, right - x, bottom - y);
  }

  intersects(rect: Rectangle): boolean {
    if (rect.y + rect.height < this.y || rect.x > this.x + this.width || rect.y > this.y + this.height || rect.x + rect.width < this.x) {
      return false;
    }
    return true;
  }

  isEmpty(): boolean {
    return this.width <= 0 || this.height <= 0;
  }

  offset(x: number, y: number): void {
    this.x += x;
    this.y += y;
  }

  offsetByPoint(point: { x: number; y: number }): void {
    this.offset(point.x, point.y);
  }

  reset(): void {
    this.x = this.y = this.width = this.height = 0;
  }

  set(x: number, y: number, width: number, height: number): void {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  union(rect: Rectangle): Rectangle {
    if (this.isEmpty()) {
      return rect.clone();
    }
    if (rect.isEmpty()) {
      return this.clone();
    }
    const result = this.clone();
    result.include(rect);
    return result;
  }

  include(rect: Rectangle): void {
    if (rect.isEmpty()) {
      return;
    }
    if (this.isEmpty()) {
      this.copyFrom(rect);
      return;
    }
    this.includePoint(rect.x, rect.y);
    this.includePoint(rect.x + rect.width, rect.y + rect.height);
  }

  includePoint(x: number, y: number): void {
    const minX = Math.min(this.x, x);
    const minY = Math.min(this.y, y);
    this.width = Math.max(this.x + this.width, x) - minX;
    this.height = Math.max(this.y + this.height, y) - minY;
    this.x = minX;
    this.y = minY;
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.width = this.height = 0;
  }
}