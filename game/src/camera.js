// Isometric camera: the world is a diamond grid, tall things rise toward
// the top of the screen, and the camera leans ahead of the courier so the
// road and the next landmark stay in frame.

import { clamp, lerp } from './random.js';

export const TILE_W = 62;   // diamond width at zoom 1
export const TILE_H = 31;   // diamond height at zoom 1

export class Camera {
  constructor() {
    this.x = 72; this.y = 152;
    this.zoom = 0.92;
    this.targetZoom = 0.92;
    this.shake = 0;
    this.width = 1280; this.height = 800;
  }

  resize(w, h) { this.width = w; this.height = h; }

  follow(px, py, vx, vy, dt, mounted) {
    const look = mounted ? 5.5 : 3.2;
    const tx = px + vx * look * 0.32;
    const ty = py + vy * look * 0.32;
    const k = 1 - Math.exp(-dt * 3.4);
    this.x = lerp(this.x, tx, k);
    this.y = lerp(this.y, ty, k);
    this.zoom = lerp(this.zoom, this.targetZoom, 1 - Math.exp(-dt * 4));
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }

  snapTo(px, py) { this.x = px; this.y = py; }

  // World tile coordinates -> screen pixels. `lift` raises a point off the
  // ground (roofs, heads, floating markers).
  project(wx, wy, lift = 0) {
    const dx = (wx - wy) - (this.x - this.y);
    const dy = (wx + wy) - (this.x + this.y);
    const shakeX = this.shake ? (Math.random() - 0.5) * this.shake * 7 : 0;
    const shakeY = this.shake ? (Math.random() - 0.5) * this.shake * 5 : 0;
    return {
      x: this.width / 2 + dx * (TILE_W / 2) * this.zoom + shakeX,
      y: this.height / 2 + dy * (TILE_H / 2) * this.zoom - lift * this.zoom + shakeY,
    };
  }

  // Screen pixels -> world tile coordinates (ground plane).
  unproject(sx, sy) {
    const dx = (sx - this.width / 2) / ((TILE_W / 2) * this.zoom);
    const dy = (sy - this.height / 2) / ((TILE_H / 2) * this.zoom);
    const sum = dy + (this.x + this.y);
    const diff = dx + (this.x - this.y);
    return { x: (sum + diff) / 2, y: (sum - diff) / 2 };
  }

  // Tile range that could be visible, for terrain culling.
  visibleRange(margin = 6) {
    const corners = [
      this.unproject(-80, -140), this.unproject(this.width + 80, -140),
      this.unproject(-80, this.height + 80), this.unproject(this.width + 80, this.height + 80),
    ];
    const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
    return {
      x0: Math.floor(Math.min(...xs)) - margin,
      x1: Math.ceil(Math.max(...xs)) + margin,
      y0: Math.floor(Math.min(...ys)) - margin,
      y1: Math.ceil(Math.max(...ys)) + margin,
    };
  }

  zoomBy(factor) {
    this.targetZoom = clamp(this.targetZoom * factor, 0.5, 1.7);
  }
}
