// Rendering the vale: isometric terrain diamonds shaded by height, water
// that shimmers, sorted objects (trees, landmarks, people, the courier),
// ambient creatures, weather, and a day-night wash with lamp glow.

import { TILE, TILE_COLOURS, WORLD_W, WORLD_H } from './world-terrain.js';
import { PLACES, drawLandmark, drawTree, drawHouse, groundShadow, shade } from './landmarks.js';
import { TILE_W, TILE_H } from './camera.js';
import { drawCourier } from './player-controller.js';
import { drawHorse, drawBoat } from './vehicle.js';
import { drawNpc } from './npc-dialogue.js';
import { drawShard } from './quest-system.js';
import { hash2, clamp, lerp, fbm } from './random.js';

// Extra cottages that make the village and harbor feel lived in.
const COTTAGES = [
  { x: 60, y: 144, wall: '#f0e2c8', roof: '#7d9b57' }, { x: 84, y: 144, wall: '#e9dcc0', roof: '#b5533c' },
  { x: 62, y: 162, wall: '#f6ecd4', roof: '#c2782e' }, { x: 84, y: 162, wall: '#efe0c2', roof: '#5d8a8a' },
  { x: 188, y: 220, wall: '#f2e3ce', roof: '#e2705a' }, { x: 210, y: 220, wall: '#f6ecd9', roof: '#d95f4b' },
  { x: 36, y: 106, wall: '#f0e2c8', roof: '#b5533c' }, { x: 112, y: 66, wall: '#e9dcc0', roof: '#8a5a34' },
  { x: 222, y: 208, wall: '#f4ead8', roof: '#d84f3d' }, { x: 202, y: 54, wall: '#dfe6ee', roof: '#3c4257' },
];

export function daylightAt(dayTime) {
  // dayTime 0..1, 0.32 is dawn, 0.5 noon, 0.72 dusk, 0.9 deep night.
  const sun = Math.sin((dayTime - 0.28) / 0.48 * Math.PI);
  return clamp(sun, 0, 1);
}

function skyColours(daylight, dayTime) {
  const dawn = clamp(1 - Math.abs(dayTime - 0.32) * 9, 0, 1) + clamp(1 - Math.abs(dayTime - 0.72) * 9, 0, 1);
  return { dawn: clamp(dawn, 0, 1), daylight };
}

export function drawWorld(ctx, state) {
  const { world, camera, t, dayTime } = state;
  const daylight = daylightAt(dayTime);
  const { dawn } = skyColours(daylight, dayTime);
  const lit = daylight < 0.45;

  // Sky wash behind the terrain edges.
  const sky = ctx.createLinearGradient(0, 0, 0, camera.height);
  if (daylight > 0.6) { sky.addColorStop(0, '#a8d8f0'); sky.addColorStop(1, '#e8f4e2'); }
  else if (dawn > 0.4) { sky.addColorStop(0, '#f2b183'); sky.addColorStop(1, '#f7d9b8'); }
  else { sky.addColorStop(0, '#1c2c4c'); sky.addColorStop(1, '#2c3e5e'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, camera.width, camera.height);
  drawDistantPeaks(ctx, camera, daylight, dawn);

  drawTerrain(ctx, state, daylight);
  drawRouteInWorld(ctx, state);
  drawSortedObjects(ctx, state, lit);
  drawObjectiveBeacon(ctx, state);
  drawParticles(ctx, state);
  drawBirds(ctx, state, daylight);

  // Day-night wash, warm at dawn and dusk, deep blue at night.
  if (daylight < 0.98) {
    ctx.fillStyle = `rgba(18,28,58,${(1 - daylight) * 0.42})`;
    ctx.fillRect(0, 0, camera.width, camera.height);
  }
  if (dawn > 0.05) {
    ctx.fillStyle = `rgba(255,150,80,${dawn * 0.13})`;
    ctx.fillRect(0, 0, camera.width, camera.height);
  }
  if (lit) drawLampGlow(ctx, state);
  drawWeather(ctx, state);
  drawVignette(ctx, camera);
  return daylight;
}

function drawDistantPeaks(ctx, camera, daylight, dawn) {
  // A horizon of far mountains and the sea, parallaxing gently, so the
  // vale always feels like part of a larger world.
  const horizon = camera.height * 0.16;
  const shift = (-(camera.x - camera.y) * 2.2) % 420;
  ctx.save();
  ctx.globalAlpha = 0.5 + daylight * 0.3;
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0
      ? (daylight > 0.5 ? '#8fb6cc' : '#33456a')
      : (daylight > 0.5 ? '#6f9db8' : '#26365a');
    if (dawn > 0.4 && layer === 1) ctx.fillStyle = '#a87a8a';
    ctx.beginPath();
    ctx.moveTo(-40, horizon + layer * 26);
    for (let x = -40; x <= camera.width + 40; x += 70) {
      const peak = hash2(((x - shift) / 70 | 0) + layer * 40, layer, 3);
      ctx.lineTo(x + 35, horizon + layer * 26 - 46 - peak * 74);
      ctx.lineTo(x + 70, horizon + layer * 26);
    }
    ctx.lineTo(camera.width + 40, horizon + 90);
    ctx.lineTo(-40, horizon + 90);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawTerrain(ctx, state, daylight) {
  const { world, camera, t } = state;
  const range = camera.visibleRange(4);
  const hw = (TILE_W / 2) * camera.zoom + 1;
  const hh = (TILE_H / 2) * camera.zoom + 0.6;
  const x0 = clamp(range.x0, 0, WORLD_W - 1), x1 = clamp(range.x1, 0, WORLD_W - 1);
  const y0 = clamp(range.y0, 0, WORLD_H - 1), y1 = clamp(range.y1, 0, WORLD_H - 1);
  for (let sum = x0 + y0; sum <= x1 + y1; sum++) {
    for (let x = Math.max(x0, sum - y1); x <= Math.min(x1, sum - y0); x++) {
      const y = sum - x;
      const tile = world.tiles[y * WORLD_W + x];
      const p = camera.project(x + 0.5, y + 0.5);
      if (p.x < -90 || p.x > camera.width + 90 || p.y < -70 || p.y > camera.height + 70) continue;
      const variant = Math.min(3, (fbm(x * 0.6, y * 0.6, 13) * 4) | 0);
      let colour = TILE_COLOURS[tile][variant];
      const h = world.height[y * WORLD_W + x];
      if (tile === TILE.WATER || tile === TILE.RIVER) {
        const shimmer = Math.sin(t * 1.7 + x * 0.7 + y * 0.9) * 10;
        colour = shade(colour, shimmer | 0);
      } else if (tile !== TILE.ROAD && tile !== TILE.PLAZA) {
        colour = shade(colour, clamp((h - 0.45) * 46, -16, 30) | 0);
      }
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - hh);
      ctx.lineTo(p.x + hw, p.y);
      ctx.lineTo(p.x, p.y + hh);
      ctx.lineTo(p.x - hw, p.y);
      ctx.closePath(); ctx.fill();

      if (tile === TILE.BRIDGE || tile === TILE.DOCK) {
        ctx.strokeStyle = 'rgba(90,58,30,0.55)';
        ctx.lineWidth = 1.6 * camera.zoom;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(p.x - hw * 0.8, p.y + i * hh * 0.45);
          ctx.lineTo(p.x + hw * 0.8, p.y + i * hh * 0.45);
          ctx.stroke();
        }
      } else if (tile === TILE.ROAD && hash2(x, y, 21) > 0.72) {
        ctx.fillStyle = 'rgba(120,92,58,0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x + (hash2(x, y, 22) - 0.5) * 18 * camera.zoom, p.y, 5 * camera.zoom, 2.4 * camera.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if ((tile === TILE.WATER || tile === TILE.RIVER) && hash2(x, y, 31) > 0.86) {
        const wave = Math.sin(t * 2 + x + y) * 3 * camera.zoom;
        ctx.strokeStyle = 'rgba(230,248,255,0.65)';
        ctx.lineWidth = 1.8 * camera.zoom;
        ctx.beginPath();
        ctx.moveTo(p.x - 10 * camera.zoom + wave, p.y);
        ctx.quadraticCurveTo(p.x + wave, p.y - 3.4 * camera.zoom, p.x + 10 * camera.zoom + wave, p.y);
        ctx.stroke();
      }
      void daylight;
    }
  }
}

function drawRouteInWorld(ctx, state) {
  const { camera, player, objective, t } = state;
  if (!objective) return;
  const steps = Math.max(8, Math.floor(Math.hypot(objective.x - player.x, objective.y - player.y) / 2.4));
  for (let i = 1; i < steps; i++) {
    const frac = i / steps;
    // Match the minimap's gentle curve.
    const bend = Math.sin(frac * Math.PI) * clamp((objective.x - player.x) * 0.06, -7, 7);
    const wx = lerp(player.x, objective.x, frac);
    const wy = lerp(player.y, objective.y, frac) - bend * 0.4;
    const p = camera.project(wx, wy);
    if (p.x < -40 || p.x > camera.width + 40 || p.y < -40 || p.y > camera.height + 40) continue;
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.4 - i * 0.7);
    ctx.save();
    ctx.globalAlpha = 0.5 + pulse * 0.45;
    ctx.fillStyle = '#fff3cf';
    ctx.strokeStyle = 'rgba(146,96,30,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 10.5 * camera.zoom * pulse, 5.2 * camera.zoom * pulse, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawSortedObjects(ctx, state, lit) {
  const { world, camera, player, vehicles, npcs, shards, objective, t } = state;
  const s = camera.zoom;
  const range = camera.visibleRange(10);
  const items = [];

  for (const d of world.decor) {
    if (d.x < range.x0 || d.x > range.x1 || d.y < range.y0 || d.y > range.y1) continue;
    items.push({ sort: d.x + d.y, draw: () => drawDecor(ctx, camera, d, t, lit) });
  }
  for (const place of PLACES) {
    items.push({
      sort: place.x + place.y + 1.5,
      draw: () => {
        const p = camera.project(place.x, place.y + 2.2);
        drawLandmark(ctx, place, p.x, p.y, s * 1.16, t, lit);
        drawPlaceSign(ctx, camera, place, t);
      },
    });
  }
  for (const cottage of COTTAGES) {
    items.push({
      sort: cottage.x + cottage.y,
      draw: () => {
        const p = camera.project(cottage.x, cottage.y);
        drawHouse(ctx, p.x, p.y, s * 0.92, cottage.wall, cottage.roof, lit, cottage.x);
      },
    });
  }
  for (const shard of shards) {
    if (shard.taken) continue;
    items.push({
      sort: shard.x + shard.y,
      draw: () => {
        const p = camera.project(shard.x, shard.y);
        drawShard(ctx, p.x, p.y, s, t, shard.id * 1.3);
      },
    });
  }
  for (const creature of state.creatures) {
    items.push({ sort: creature.x + creature.y, draw: () => drawCreature(ctx, camera, creature, t) });
  }
  for (const npc of npcs) {
    const isTarget = objective && objective.quest && npc.id === objective.quest.to;
    items.push({
      sort: npc.x + npc.y,
      draw: () => {
        const p = camera.project(npc.x, npc.y);
        drawNpc(ctx, p.x, p.y, s, npc, t, isTarget);
        if (isTarget || Math.hypot(npc.x - player.x, npc.y - player.y) < 9) {
          ctx.font = `bold ${13.5 * s}px Georgia, serif`;
          ctx.textAlign = 'center';
          const w = ctx.measureText(npc.name).width + 16 * s;
          ctx.fillStyle = 'rgba(28,42,60,0.78)';
          ctx.beginPath();
          ctx.roundRect(p.x - w / 2, p.y - 96 * s, w, 21 * s, 8 * s);
          ctx.fill();
          ctx.fillStyle = '#fff3cf';
          ctx.fillText(npc.name, p.x, p.y - 81 * s);
        }
      },
    });
  }
  for (const vehicle of vehicles) {
    const ridden = player.mount === vehicle.id;
    items.push({
      sort: vehicle.x + vehicle.y + (ridden ? 0.4 : 0),
      draw: () => {
        const p = camera.project(vehicle.x, vehicle.y);
        if (vehicle.id === 'horse') drawHorse(ctx, p.x, p.y, s, vehicle, ridden ? player : null, t);
        else drawBoat(ctx, p.x, p.y, s, vehicle, ridden ? player : null, t);
        if (!ridden && Math.hypot(vehicle.x - player.x, vehicle.y - player.y) < 10) {
          ctx.font = `bold ${13 * s}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(28,42,60,0.78)';
          const label = vehicle.id === 'horse' ? 'Biscuit' : 'Gullwing';
          const w = ctx.measureText(label).width + 16 * s;
          ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 104 * s, w, 21 * s, 8 * s); ctx.fill();
          ctx.fillStyle = '#fff3cf';
          ctx.fillText(label, p.x, p.y - 89 * s);
        }
      },
    });
  }
  items.push({
    sort: player.x + player.y + (player.mount ? 0.9 : 0.2),
    draw: () => {
      const lift = player.mount === 'horse' ? 52 : player.mount === 'boat' ? 14 : 0;
      const p = camera.project(player.x, player.y, lift);
      drawCourier(ctx, p.x, p.y, s, player, t);
    },
  });

  items.sort((a, b) => a.sort - b.sort);
  for (const item of items) item.draw();
}

function drawDecor(ctx, camera, d, t, lit) {
  const p = camera.project(d.x, d.y);
  if (p.x < -90 || p.x > camera.width + 90 || p.y < -160 || p.y > camera.height + 60) return;
  const s = camera.zoom;
  if (d.kind === 'flowers') {
    const colours = ['#ff9fb2', '#ffd98a', '#c9a7eb', '#ffffff'];
    for (let i = 0; i < 5; i++) {
      const fx = p.x + (hash2(d.seed | 0, i, 51) - 0.5) * 30 * s;
      const fy = p.y + (hash2(d.seed | 0, i, 52) - 0.5) * 12 * s;
      ctx.fillStyle = colours[i % colours.length];
      ctx.beginPath(); ctx.arc(fx, fy, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (d.kind === 'rock') {
    groundShadow(ctx, p.x, p.y + 2, 20 * s, 7 * s, 0.22);
    ctx.fillStyle = '#8d95a3';
    ctx.beginPath();
    ctx.moveTo(p.x - 20 * s, p.y);
    ctx.lineTo(p.x - 8 * s, p.y - 30 * s);
    ctx.lineTo(p.x + 4 * s, p.y - 40 * s);
    ctx.lineTo(p.x + 19 * s, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eef4f6';
    ctx.beginPath();
    ctx.moveTo(p.x - 8 * s, p.y - 30 * s);
    ctx.lineTo(p.x + 4 * s, p.y - 40 * s);
    ctx.lineTo(p.x + 10 * s, p.y - 26 * s);
    ctx.lineTo(p.x, p.y - 22 * s);
    ctx.closePath(); ctx.fill();
  } else if (d.kind === 'lamp') {
    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(p.x - 1.8 * s, p.y - 44 * s, 3.6 * s, 44 * s);
    ctx.fillStyle = lit ? '#ffe9a8' : '#d8e4ea';
    ctx.beginPath(); ctx.arc(p.x, p.y - 50 * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#31445c';
    ctx.beginPath();
    ctx.moveTo(p.x - 9 * s, p.y - 54 * s); ctx.lineTo(p.x, p.y - 64 * s); ctx.lineTo(p.x + 9 * s, p.y - 54 * s);
    ctx.closePath(); ctx.fill();
  } else {
    const sway = t * 1.3 + d.seed;
    drawTree(ctx, p.x, p.y, s * (0.92 + (d.seed % 10) * 0.016), d.kind, sway);
  }
}

function drawPlaceSign(ctx, camera, place, t) {
  const p = camera.project(place.x, place.y + 2.2, place.kind === 'lighthouse' ? 252 : 168);
  if (p.x < -160 || p.x > camera.width + 160 || p.y < -60 || p.y > camera.height + 40) return;
  const s = camera.zoom;
  ctx.font = `bold ${15.5 * s}px Georgia, serif`;
  const w = ctx.measureText(place.name).width + 26 * s;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(28,42,60,0.8)';
  ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 15 * s + Math.sin(t * 1.6 + place.x) * 2 * s, w, 27 * s, 10 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.85)'; ctx.lineWidth = 1.6 * s; ctx.stroke();
  ctx.fillStyle = '#fff3cf';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(place.name, p.x, p.y + Math.sin(t * 1.6 + place.x) * 2 * s);
  ctx.restore();
}

function drawObjectiveBeacon(ctx, state) {
  const { camera, objective, t } = state;
  if (!objective) return;
  const p = camera.project(objective.x, objective.y);
  if (p.x < -80 || p.x > camera.width + 80) return;
  const s = camera.zoom;
  const grad = ctx.createLinearGradient(0, p.y - 260 * s, 0, p.y);
  grad.addColorStop(0, 'rgba(255,217,138,0)');
  grad.addColorStop(1, 'rgba(255,217,138,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(p.x - 13 * s, p.y - 260 * s, 26 * s, 260 * s);
  const markerY = p.y - 118 * s + Math.sin(t * 2.8) * 7 * s;
  ctx.fillStyle = '#e0642e';
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(p.x, markerY + 20 * s);
  ctx.lineTo(p.x - 13 * s, markerY - 6 * s);
  ctx.lineTo(p.x + 13 * s, markerY - 6 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawCreature(ctx, camera, creature, t) {
  const p = camera.project(creature.x, creature.y);
  if (p.x < -60 || p.x > camera.width + 60 || p.y < -60 || p.y > camera.height + 60) return;
  const s = camera.zoom;
  const hop = Math.abs(Math.sin(t * creature.hopRate + creature.phase)) * creature.hopHeight * s;
  groundShadow(ctx, p.x, p.y + 2, 11 * s, 4 * s, 0.2);
  const dir = creature.dirX >= 0 ? 1 : -1;
  if (creature.kind === 'deer') {
    ctx.fillStyle = '#b5814a';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 24 * s - hop, 17 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9c6f42'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    for (const lx of [-11, -6, 8, 13]) {
      ctx.beginPath(); ctx.moveTo(p.x + lx * s, p.y - 18 * s - hop); ctx.lineTo(p.x + lx * s, p.y - hop * 0.3); ctx.stroke();
    }
    ctx.fillStyle = '#b5814a';
    ctx.beginPath(); ctx.ellipse(p.x + 19 * dir * s, p.y - 38 * s - hop, 8 * s, 6 * s, dir * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(p.x + 16 * dir * s, p.y - 44 * s - hop);
    ctx.lineTo(p.x + 12 * dir * s, p.y - 56 * s - hop);
    ctx.moveTo(p.x + 16 * dir * s, p.y - 44 * s - hop);
    ctx.lineTo(p.x + 21 * dir * s, p.y - 57 * s - hop);
    ctx.stroke();
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(p.x - 6 * s, p.y - 27 * s - hop, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 3 * s, p.y - 22 * s - hop, 2.2 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    // Rabbit.
    ctx.fillStyle = creature.kind === 'fox' ? '#d97b3f' : '#e8e2d4';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 9 * s - hop, 11 * s, 7.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 10 * dir * s, p.y - 14 * s - hop, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = creature.kind === 'fox' ? '#d97b3f' : '#e8e2d4';
    ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x + 8 * dir * s, p.y - 19 * s - hop); ctx.lineTo(p.x + 6 * dir * s, p.y - 30 * s - hop); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 12 * dir * s, p.y - 19 * s - hop); ctx.lineTo(p.x + 13 * dir * s, p.y - 30 * s - hop); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x - 11 * dir * s, p.y - 12 * s - hop, 4 * s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, state) {
  const { camera, particles } = state;
  for (const particle of particles) {
    const p = camera.project(particle.x, particle.y, particle.lift);
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * particle.alpha;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, particle.size * camera.zoom * (1.6 - alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBirds(ctx, state, daylight) {
  if (daylight < 0.25) return;
  const { camera, birds, t } = state;
  ctx.strokeStyle = 'rgba(44,62,84,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const bird of birds) {
    const flap = Math.sin(t * 9 + bird.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(bird.x - 11, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 4, bird.x + 11, bird.y + flap);
    ctx.stroke();
  }
  void camera;
}

function drawLampGlow(ctx, state) {
  const { world, camera } = state;
  const range = camera.visibleRange(8);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const d of world.decor) {
    if (d.kind !== 'lamp' || d.x < range.x0 || d.x > range.x1 || d.y < range.y0 || d.y > range.y1) continue;
    const p = camera.project(d.x, d.y, 50);
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 74 * camera.zoom);
    grad.addColorStop(0, 'rgba(255,214,130,0.34)');
    grad.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, p.y, 74 * camera.zoom, 0, Math.PI * 2); ctx.fill();
  }
  // The courier carries a lantern at night.
  const p = camera.project(state.player.x, state.player.y, 34);
  const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 190 * camera.zoom);
  grad.addColorStop(0, 'rgba(255,220,150,0.3)');
  grad.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(p.x, p.y, 190 * camera.zoom, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWeather(ctx, state) {
  const { camera, weather, t, player, world } = state;
  const biome = world.biomeName(player.x, player.y);
  const snowing = biome === 'the White Heights';
  const raining = weather === 'rain' && !snowing;
  const petals = weather === 'petals' && !snowing;
  if (!raining && !snowing && !petals) return;
  const count = snowing ? 130 : raining ? 170 : 60;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seedX = hash2(i, 7, 61), seedY = hash2(i, 13, 61);
    const fall = snowing ? 34 : raining ? 620 : 46;
    const x = ((seedX * camera.width + t * (snowing ? 22 : raining ? -90 : 36)) % (camera.width + 60)) - 30;
    const y = ((seedY * camera.height + t * fall) % (camera.height + 40)) - 20;
    if (raining) {
      ctx.strokeStyle = 'rgba(190,220,245,0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    } else {
      ctx.fillStyle = snowing ? 'rgba(255,255,255,0.9)' : 'rgba(255,183,197,0.85)';
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t * 2 + i) * 9, y, snowing ? 2.6 : 4.2, snowing ? 2.6 : 2.6, t + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawVignette(ctx, camera) {
  const grad = ctx.createRadialGradient(
    camera.width / 2, camera.height / 2, Math.min(camera.width, camera.height) * 0.42,
    camera.width / 2, camera.height / 2, Math.max(camera.width, camera.height) * 0.78,
  );
  grad.addColorStop(0, 'rgba(10,20,35,0)');
  grad.addColorStop(1, 'rgba(10,20,35,0.26)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, camera.width, camera.height);
}
