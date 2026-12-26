// The vale itself: a 260x260-tile world with five biomes, a river with
// bridges, a coast, mountains, and a road network joining every landmark.
// Generated once from a fixed seed; the minimap renders this same grid.

import { fbm, hash2, clamp, dist } from './random.js';
import { PLACES } from './landmarks.js';

export const WORLD_W = 260;
export const WORLD_H = 260;

export const TILE = {
  MEADOW: 0, FOREST: 1, DESERT: 2, SNOW: 3, SAND: 4, WATER: 5,
  RIVER: 6, ROAD: 7, BRIDGE: 8, ROCK: 9, PLAZA: 10, DOCK: 11,
};

export const TILE_COLOURS = {
  [TILE.MEADOW]: ['#7cb85a', '#80bc5e', '#78b356', '#84c062'],
  [TILE.FOREST]: ['#3f7d4e', '#448554', '#3a7449', '#498c59'],
  [TILE.DESERT]: ['#e6c47c', '#eccb88', '#dfba6e', '#f0d294'],
  [TILE.SNOW]: ['#eef4f6', '#e6eff3', '#f4f8fa', '#dfeaf0'],
  [TILE.SAND]: ['#f0d9a0', '#f4e0ac', '#ecd194', '#f7e6ba'],
  [TILE.WATER]: ['#3d8fc4', '#45a0d2', '#3585ba', '#4faad8'],
  [TILE.RIVER]: ['#4aa3d8', '#55b0e0', '#4198cc', '#60b8e6'],
  [TILE.ROAD]: ['#c9a876', '#d2b282', '#c09e6a', '#dab98c'],
  [TILE.BRIDGE]: ['#a9743f', '#b57f47', '#9c6836', '#c08a50'],
  [TILE.ROCK]: ['#8d95a3', '#99a1ae', '#818a99', '#a5adb9'],
  [TILE.PLAZA]: ['#d8c49a', '#e0cda6', '#cfb98e', '#e6d4b0'],
  [TILE.DOCK]: ['#9c6f42', '#a87a4a', '#8f6338', '#b38452'],
};

// Roads as polylines through waypoints, so the route bends like a real road
// and crosses the river only at bridges.
export const ROADS = [
  [[72, 152], [58, 128], [42, 96]],                       // village -> windmill
  [[72, 152], [92, 118], [104, 84], [118, 54]],          // village -> castle
  [[118, 54], [152, 44], [192, 42]],                     // castle -> observatory
  [[72, 152], [104, 166], [140, 178], [176, 190], [198, 228]], // village -> harbor
  [[198, 228], [216, 214], [228, 196]],                  // harbor -> lighthouse
  [[118, 54], [140, 96], [158, 140], [176, 190]],        // castle -> coast road
  [[42, 96], [70, 76], [104, 84]],                       // windmill -> pine road
];

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

export function riverCenterX(y) {
  return 148 + Math.sin(y * 0.045) * 16 + Math.sin(y * 0.013 + 2) * 10;
}

export class World {
  constructor() {
    this.tiles = new Uint8Array(WORLD_W * WORLD_H);
    this.height = new Float32Array(WORLD_W * WORLD_H);
    this.decor = [];   // trees, rocks, flowers, lamps: {x, y, kind, seed}
    this.generate();
  }

  idx(x, y) { return y * WORLD_W + x; }
  inBounds(x, y) { return x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H; }
  tileAt(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (!this.inBounds(tx, ty)) return TILE.WATER;
    return this.tiles[this.idx(tx, ty)];
  }
  heightAt(x, y) {
    const tx = clamp(Math.floor(x), 0, WORLD_W - 1), ty = clamp(Math.floor(y), 0, WORLD_H - 1);
    return this.height[this.idx(tx, ty)];
  }

  generate() {
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const i = this.idx(x, y);
        const n = fbm(x, y, 11);
        const moist = fbm(x + 400, y, 23);
        // Elevation: high in the north, falling to the southern coast.
        let h = (1 - y / WORLD_H) * 0.75 + n * 0.55 - 0.18;
        const coast = 218 + Math.sin(x * 0.03) * 10 + (x - 150) * 0.22;
        if (y > coast) h -= (y - coast) * 0.09;
        if (x > 238) h -= (x - 238) * 0.06;
        this.height[i] = h;

        let tile;
        if (h < 0.02) tile = TILE.WATER;
        else if (h < 0.09) tile = TILE.SAND;
        else if (y < 84 && h > 0.55) tile = TILE.SNOW;
        else if (x < 46 + moist * 52 && y > 112 + moist * 34 && moist < 0.56) tile = TILE.DESERT;
        else if (moist > 0.56 && y < 190) tile = TILE.FOREST;
        else tile = TILE.MEADOW;
        if (h > 0.98) tile = TILE.ROCK;
        this.tiles[i] = tile;
      }
    }

    // River, north to south, widening near the sea.
    for (let y = 0; y < WORLD_H; y++) {
      const cx = riverCenterX(y);
      const half = y > 200 ? 3.4 : 2.1;
      for (let x = Math.floor(cx - half - 1); x <= cx + half + 1; x++) {
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);
        if (Math.abs(x - cx) <= half && this.tiles[i] !== TILE.WATER) {
          this.tiles[i] = TILE.RIVER;
          this.height[i] = Math.min(this.height[i], 0.05);
        }
      }
    }

    // Roads on top; where a road crosses water it becomes a bridge.
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        let onRoad = false;
        for (const road of ROADS) {
          for (let s = 0; s < road.length - 1 && !onRoad; s++) {
            if (segmentDistance(x, y, road[s][0], road[s][1], road[s + 1][0], road[s + 1][1]) < 1.35) onRoad = true;
          }
          if (onRoad) break;
        }
        if (!onRoad) continue;
        const i = this.idx(x, y);
        const t = this.tiles[i];
        this.tiles[i] = (t === TILE.WATER || t === TILE.RIVER) ? TILE.BRIDGE : TILE.ROAD;
      }
    }

    // Plazas around every named place, and a dock at the harbor.
    for (const place of PLACES) {
      const r = place.kind === 'village' ? 8 : 6;
      for (let y = place.y - r; y <= place.y + r; y++) {
        for (let x = place.x - r; x <= place.x + r; x++) {
          if (!this.inBounds(x, y) || dist(x, y, place.x, place.y) > r) continue;
          const i = this.idx(x, y);
          if (this.tiles[i] !== TILE.WATER && this.tiles[i] !== TILE.RIVER) this.tiles[i] = TILE.PLAZA;
        }
      }
    }
    for (let y = 234; y <= 242; y++) {
      for (let x = 197; x <= 199; x++) {
        if (this.inBounds(x, y)) this.tiles[this.idx(x, y)] = TILE.DOCK;
      }
    }

    this.scatterDecor();
  }

  scatterDecor() {
    for (let y = 2; y < WORLD_H - 2; y++) {
      for (let x = 2; x < WORLD_W - 2; x++) {
        const tile = this.tiles[this.idx(x, y)];
        const r = hash2(x, y, 99);
        const nearPlace = PLACES.some((p) => dist(x, y, p.x, p.y) < 9);
        if (nearPlace) continue;
        if (tile === TILE.FOREST && r < 0.34) {
          this.decor.push({ x: x + hash2(x, y, 5), y: y + hash2(x, y, 6), kind: r < 0.2 ? 'pine' : 'oak', seed: r * 100 });
        } else if (tile === TILE.MEADOW && r < 0.045) {
          this.decor.push({ x: x + 0.5, y: y + 0.5, kind: r < 0.02 ? 'autumn' : 'oak', seed: r * 100 });
        } else if (tile === TILE.MEADOW && r > 0.93) {
          this.decor.push({ x: x + hash2(x, y, 8), y: y + hash2(x, y, 9), kind: 'flowers', seed: r * 100 });
        } else if (tile === TILE.DESERT && r < 0.03) {
          this.decor.push({ x: x + 0.5, y: y + 0.5, kind: 'cactus', seed: r * 100 });
        } else if (tile === TILE.SNOW && r < 0.1) {
          this.decor.push({ x: x + 0.5, y: y + 0.5, kind: 'snowpine', seed: r * 100 });
        } else if (tile === TILE.SAND && r < 0.035) {
          this.decor.push({ x: x + 0.5, y: y + 0.5, kind: 'palm', seed: r * 100 });
        } else if ((tile === TILE.ROCK || tile === TILE.SNOW) && r > 0.9) {
          this.decor.push({ x: x + 0.5, y: y + 0.5, kind: 'rock', seed: r * 100 });
        }
      }
    }
    // Lamps along the roads near places, so night routes glow.
    for (const road of ROADS) {
      for (let s = 0; s < road.length - 1; s++) {
        const [ax, ay] = road[s], [bx, by] = road[s + 1];
        const steps = Math.floor(dist(ax, ay, bx, by) / 9);
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const x = ax + (bx - ax) * t + 1.8, y = ay + (by - ay) * t + 1.8;
          if (this.tileAt(x, y) !== TILE.WATER && this.tileAt(x, y) !== TILE.RIVER) {
            this.decor.push({ x, y, kind: 'lamp', seed: i * 7 + s });
          }
        }
      }
    }
    this.decor.sort((a, b) => (a.x + a.y) - (b.x + b.y));
  }

  // Can the courier stand here? Boats invert the water rule.
  walkable(x, y, onBoat = false) {
    const tile = this.tileAt(x, y);
    if (onBoat) return tile === TILE.WATER || tile === TILE.RIVER || tile === TILE.DOCK;
    return tile !== TILE.WATER && tile !== TILE.RIVER && tile !== TILE.ROCK;
  }

  speedFactor(x, y) {
    const tile = this.tileAt(x, y);
    if (tile === TILE.ROAD || tile === TILE.PLAZA || tile === TILE.BRIDGE || tile === TILE.DOCK) return 1.18;
    if (tile === TILE.FOREST || tile === TILE.SNOW || tile === TILE.DESERT || tile === TILE.SAND) return 0.78;
    return 1;
  }

  biomeName(x, y) {
    const tile = this.tileAt(x, y);
    if (tile === TILE.DESERT) return 'the Saffron Dunes';
    if (tile === TILE.SNOW || tile === TILE.ROCK) return 'the White Heights';
    if (tile === TILE.FOREST) return 'Pinewhisper Forest';
    if (tile === TILE.SAND || tile === TILE.WATER) return 'the Coral Coast';
    if (tile === TILE.RIVER || tile === TILE.BRIDGE) return 'the River Liss';
    return 'Aurelia Meadow';
  }

  nearestPlace(x, y, maxDist = 14) {
    let best = null, bestD = maxDist;
    for (const place of PLACES) {
      const d = dist(x, y, place.x, place.y);
      if (d < bestD) { bestD = d; best = place; }
    }
    return best;
  }
}
