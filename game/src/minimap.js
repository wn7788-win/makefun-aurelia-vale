// Maps that match the world: both the corner minimap and the full-screen
// chart (M) render the actual terrain grid, roads, landmarks, the dotted
// route to the objective, and the courier's position.

import { WORLD_W, WORLD_H, TILE, TILE_COLOURS } from './world-terrain.js';
import { PLACES } from './landmarks.js';
import { roundRect } from './landmarks.js';
import { clamp } from './random.js';

let terrainCanvas = null;

function buildTerrainImage(world) {
  terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = WORLD_W;
  terrainCanvas.height = WORLD_H;
  const ctx = terrainCanvas.getContext('2d');
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const tile = world.tiles[y * WORLD_W + x];
      ctx.fillStyle = TILE_COLOURS[tile][(x * 7 + y * 13) % 4];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawRoute(ctx, fromX, fromY, toX, toY, scale, originX, originY, t) {
  ctx.save();
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = Math.max(2, scale * 1.6);
  ctx.setLineDash([scale * 3.2, scale * 2.6]);
  ctx.lineDashOffset = -t * scale * 6;
  ctx.shadowColor = 'rgba(90,50,10,0.55)';
  ctx.shadowBlur = 3;
  ctx.beginPath();
  ctx.moveTo(originX + fromX * scale, originY + fromY * scale);
  // A gentle curve, like a route sketched by Pip the Mapmaker.
  const midX = originX + ((fromX + toX) / 2) * scale;
  const midY = originY + ((fromY + toY) / 2) * scale - Math.abs(toX - fromX) * scale * 0.08;
  ctx.quadraticCurveTo(midX, midY, originX + toX * scale, originY + toY * scale);
  ctx.stroke();
  ctx.restore();
}

function drawPlaceMarkers(ctx, scale, originX, originY, discovered, fontPx, labels) {
  for (const place of PLACES) {
    const x = originX + place.x * scale, y = originY + place.y * scale;
    const known = discovered.has(place.id);
    ctx.fillStyle = known ? '#f2c14e' : 'rgba(240,235,220,0.75)';
    ctx.strokeStyle = '#6b4a1e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - 7); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 6, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (labels) {
      ctx.font = `bold ${fontPx}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(247,238,218,0.92)';
      const w = ctx.measureText(place.name).width + 14;
      roundRect(ctx, x - w / 2, y + 9, w, fontPx + 9, 7); ctx.fill();
      ctx.fillStyle = '#33404f';
      ctx.fillText(place.name, x, y + 9 + fontPx + 2);
    }
  }
}

export function drawMinimap(ctx, world, player, objective, discovered, t, viewW) {
  if (!terrainCanvas) buildTerrainImage(world);
  const size = 196, pad = 18;
  const x0 = viewW - size - pad, y0 = pad + 62;
  ctx.save();
  ctx.shadowColor = 'rgba(10,20,35,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#f7eed8';
  roundRect(ctx, x0 - 7, y0 - 7, size + 14, size + 14, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b5814a'; ctx.lineWidth = 2.4;
  roundRect(ctx, x0 - 7, y0 - 7, size + 14, size + 14, 16); ctx.stroke();

  ctx.save();
  roundRect(ctx, x0, y0, size, size, 11); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(terrainCanvas, x0, y0, size, size);
  const scale = size / WORLD_W;
  if (objective) drawRoute(ctx, player.x, player.y, objective.x, objective.y, scale, x0, y0, t);
  drawPlaceMarkers(ctx, scale, x0, y0, discovered, 0, false);
  if (objective) {
    const ox = x0 + objective.x * scale, oy = y0 + objective.y * scale;
    const pulse = 6 + Math.sin(t * 4) * 2;
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(ox, oy, pulse + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e0642e';
    ctx.beginPath(); ctx.arc(ox, oy, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  // Courier arrow, pointing the way they face on screen.
  const px = x0 + player.x * scale, py = y0 + player.y * scale;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(player.facing + Math.PI / 4);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f5a5d'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();

  ctx.fillStyle = '#5a4630';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('AURELIA VALE · M', x0 + size / 2, y0 + size + 24);
}

export function drawFullMap(ctx, world, player, objective, discovered, t, viewW, viewH) {
  if (!terrainCanvas) buildTerrainImage(world);
  ctx.fillStyle = 'rgba(16,28,44,0.72)';
  ctx.fillRect(0, 0, viewW, viewH);
  const size = Math.min(viewW - 140, viewH - 150);
  const x0 = (viewW - size) / 2, y0 = (viewH - size) / 2 + 16;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#f7eed8';
  roundRect(ctx, x0 - 16, y0 - 52, size + 32, size + 84, 20); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b5814a'; ctx.lineWidth = 3;
  roundRect(ctx, x0 - 16, y0 - 52, size + 32, size + 84, 20); ctx.stroke();

  ctx.fillStyle = '#33404f';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Aurelia Vale', viewW / 2, y0 - 14);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#8a6a45';
  ctx.fillText('charted by Pip the Mapmaker · M or Esc to close', viewW / 2, y0 + size + 26);

  ctx.save();
  roundRect(ctx, x0, y0, size, size, 12); ctx.clip();
  ctx.drawImage(terrainCanvas, x0, y0, size, size);
  const scale = size / WORLD_W;
  if (objective) drawRoute(ctx, player.x, player.y, objective.x, objective.y, scale, x0, y0, t);
  drawPlaceMarkers(ctx, scale, x0, y0, discovered, 14, true);
  if (objective) {
    const ox = x0 + objective.x * scale, oy = y0 + objective.y * scale;
    ctx.strokeStyle = '#e0642e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ox, oy, 13 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  const px = x0 + clamp(player.x, 0, WORLD_W) * scale, py = y0 + clamp(player.y, 0, WORLD_H) * scale;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f5a5d'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1f5a5d';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('You', px, py - 14);
  ctx.restore();

  // Compass rose.
  const cx = x0 + size - 34, cy = y0 + 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(247,238,218,0.9)';
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c2502e';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33404f';
  ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, -30);
  ctx.restore();
  void TILE;
}
