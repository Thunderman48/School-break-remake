// Rectangles and pixel masks that behave like pygame.Rect and pygame.mask,
// so collisions work the same way as in the original Python game.

// pygame rounds float coordinates half away from zero when storing them in a Rect.
export function pgRound(value) {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

export class Rect {
  constructor(x, y, w, h) {
    this.x = pgRound(x);
    this.y = pgRound(y);
    this.w = pgRound(w);
    this.h = pgRound(h);
  }

  get right() { return this.x + this.w; }
  get bottom() { return this.y + this.h; }
  get centerx() { return this.x + Math.trunc(this.w / 2); }
  get centery() { return this.y + Math.trunc(this.h / 2); }

  setTopLeft(x, y) {
    this.x = pgRound(x);
    this.y = pgRound(y);
  }

  setCenter(cx, cy) {
    this.x = pgRound(cx) - Math.trunc(this.w / 2);
    this.y = pgRound(cy) - Math.trunc(this.h / 2);
  }

  colliderect(other) {
    if (this.w === 0 || this.h === 0 || other.w === 0 || other.h === 0) return false;
    return Math.min(this.x, this.right) < Math.max(other.x, other.right) &&
      Math.min(this.y, this.bottom) < Math.max(other.y, other.bottom) &&
      Math.max(this.x, this.right) > Math.min(other.x, other.right) &&
      Math.max(this.y, this.bottom) > Math.min(other.y, other.bottom);
  }

  collidepoint(px, py) {
    return px >= this.x && px < this.right && py >= this.y && py < this.bottom;
  }

  copy() {
    return new Rect(this.x, this.y, this.w, this.h);
  }
}

// A bitmask of the solid pixels of an image (alpha > 127, like pygame.mask.from_surface).
export class Mask {
  constructor(width, height, bits) {
    this.width = width;
    this.height = height;
    this.bits = bits;
  }

  static fromCanvas(canvas) {
    const { width, height } = canvas;
    const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const bits = new Uint8Array(width * height);
    for (let i = 0; i < bits.length; i++) {
      bits[i] = data[i * 4 + 3] > 127 ? 1 : 0;
    }
    return new Mask(width, height, bits);
  }

  // True if any solid pixel of `other`, placed at (offsetX, offsetY) relative
  // to this mask, lands on a solid pixel of this mask.
  overlap(other, offsetX, offsetY) {
    const x0 = Math.max(0, offsetX);
    const y0 = Math.max(0, offsetY);
    const x1 = Math.min(this.width, offsetX + other.width);
    const y1 = Math.min(this.height, offsetY + other.height);
    for (let y = y0; y < y1; y++) {
      const row = y * this.width;
      const otherRow = (y - offsetY) * other.width - offsetX;
      for (let x = x0; x < x1; x++) {
        if (this.bits[row + x] && other.bits[otherRow + x]) return true;
      }
    }
    return false;
  }
}

// Same test as point_in_triangle() in the original.
export function pointInTriangle(pt, v1, v2, v3) {
  const sign = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const b1 = sign(pt, v1, v2) < 0;
  const b2 = sign(pt, v2, v3) < 0;
  const b3 = sign(pt, v3, v1) < 0;
  return b1 === b2 && b2 === b3;
}

// Minimal pygame.Vector2 replacement.
export class Vec2 {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  copy() { return new Vec2(this.x, this.y); }
  sub(other) { return new Vec2(this.x - other.x, this.y - other.y); }
  length() { return Math.hypot(this.x, this.y); }

  scaleToLength(length) {
    const current = this.length();
    this.x = this.x / current * length;
    this.y = this.y / current * length;
  }
}
