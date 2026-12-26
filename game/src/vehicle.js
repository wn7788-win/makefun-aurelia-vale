// Vehicles: Biscuit the horse for the roads, and a little sailboat at
// Coral Harbor for the coast and the River Liss. Mounting is contextual:
// stand near one and press E.

import { dist } from './random.js';
import { groundShadow, roundRect } from './landmarks.js';

export function makeVehicles() {
  return [
    { id: 'horse', name: 'Biscuit the horse', x: 78, y: 158, homeX: 78, homeY: 158, facing: 0.6, stepCycle: 0 },
    { id: 'boat', name: 'the sailboat Gullwing', x: 193, y: 240, homeX: 193, homeY: 240, facing: -0.4, stepCycle: 0 },
  ];
}

export function nearestVehicle(vehicles, player, maxDist = 6) {
  let best = null, bestD = maxDist;
  for (const v of vehicles) {
    const d = dist(player.x, player.y, v.x, v.y);
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}

export function syncVehicle(vehicle, player, dt) {
  vehicle.x = player.x; vehicle.y = player.y;
  vehicle.facing = player.facing;
  vehicle.stepCycle = player.stepCycle;
}

export function drawHorse(ctx, x, y, s, vehicle, rider, t) {
  const dir = Math.cos(vehicle.facing) >= 0 ? 1 : -1;
  const gallop = rider && rider.speedNow > 1;
  const bob = gallop ? Math.abs(Math.sin(vehicle.stepCycle * Math.PI * 2)) * 4 * s : Math.sin(t * 1.6) * 0.8 * s;
  groundShadow(ctx, x, y + 4 * s, 34 * s, 10 * s, 0.3);
  const baseY = y - bob;

  // Legs.
  ctx.strokeStyle = '#7a4a2c'; ctx.lineWidth = 5.5 * s; ctx.lineCap = 'round';
  const legSwing = gallop ? Math.sin(vehicle.stepCycle * Math.PI * 2) * 13 * s : 0;
  for (const [lx, phase] of [[-20, 0], [-13, 0.5], [16, 0.5], [23, 0]]) {
    const swing = Math.sin(vehicle.stepCycle * Math.PI * 2 + phase * Math.PI) * (gallop ? 12 : 0) * s;
    ctx.beginPath();
    ctx.moveTo(x + lx * dir * s, baseY - 26 * s);
    ctx.lineTo(x + (lx * dir + swing / s) * s, baseY - 1 * s);
    ctx.stroke();
  }
  void legSwing;

  // Body, neck, head.
  ctx.fillStyle = '#9c6238';
  roundRect(ctx, x - 30 * s, baseY - 48 * s, 60 * s, 27 * s, 13 * s); ctx.fill();
  ctx.fillStyle = '#8a542f';
  ctx.beginPath();
  ctx.moveTo(x + 20 * dir * s, baseY - 44 * s);
  ctx.lineTo(x + 40 * dir * s, baseY - 72 * s);
  ctx.lineTo(x + 50 * dir * s, baseY - 64 * s);
  ctx.lineTo(x + 34 * dir * s, baseY - 34 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 48 * dir * s, baseY - 66 * s, 13 * s, 8 * s, dir * 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Mane and tail.
  ctx.fillStyle = '#5e3a20';
  ctx.beginPath();
  ctx.moveTo(x + 18 * dir * s, baseY - 48 * s);
  ctx.quadraticCurveTo(x + 30 * dir * s, baseY - 78 * s, x + 42 * dir * s, baseY - 76 * s);
  ctx.quadraticCurveTo(x + 30 * dir * s, baseY - 60 * s, x + 26 * dir * s, baseY - 42 * s);
  ctx.closePath(); ctx.fill();
  const tailWave = Math.sin(t * 4) * 4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 29 * dir * s, baseY - 46 * s);
  ctx.quadraticCurveTo(x - 42 * dir * s, baseY - 30 * s + tailWave, x - 38 * dir * s, baseY - 12 * s + tailWave);
  ctx.quadraticCurveTo(x - 30 * dir * s, baseY - 26 * s, x - 24 * dir * s, baseY - 40 * s);
  ctx.closePath(); ctx.fill();
  // Eye and ear.
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.arc(x + 44 * dir * s, baseY - 70 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a542f';
  ctx.beginPath();
  ctx.moveTo(x + 38 * dir * s, baseY - 74 * s);
  ctx.lineTo(x + 40 * dir * s, baseY - 84 * s);
  ctx.lineTo(x + 45 * dir * s, baseY - 75 * s);
  ctx.closePath(); ctx.fill();
  // Saddle blanket and parcel bags.
  ctx.fillStyle = '#c2502e';
  roundRect(ctx, x - 15 * s, baseY - 52 * s, 30 * s, 16 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 15 * s, baseY - 40 * s, 30 * s, 3.5 * s);
  ctx.fillStyle = '#b5814a';
  roundRect(ctx, x - 27 * s, baseY - 44 * s, 12 * s, 15 * s, 3 * s); ctx.fill();
  roundRect(ctx, x + 16 * s, baseY - 44 * s, 12 * s, 15 * s, 3 * s); ctx.fill();
}

export function drawBoat(ctx, x, y, s, vehicle, rider, t) {
  const dir = Math.cos(vehicle.facing) >= 0 ? 1 : -1;
  const bob = Math.sin(t * 1.8) * 2.4 * s;
  const baseY = y + bob;
  // Wake and hull reflection.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2.4 * s;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * s, (30 + i * 13 + Math.sin(t * 2 + i) * 3) * s, (8 + i * 4) * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Hull.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(x - 38 * s, baseY - 12 * s);
  ctx.lineTo(x + 38 * s, baseY - 12 * s);
  ctx.quadraticCurveTo(x + 30 * s, baseY + 6 * s, x + 8 * s, baseY + 8 * s);
  ctx.lineTo(x - 20 * s, baseY + 8 * s);
  ctx.quadraticCurveTo(x - 34 * s, baseY + 4 * s, x - 38 * s, baseY - 12 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c2502e';
  ctx.fillRect(x - 38 * s, baseY - 15 * s, 76 * s, 5 * s);
  // Mast and sail.
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3.6 * s;
  ctx.beginPath(); ctx.moveTo(x, baseY - 12 * s); ctx.lineTo(x, baseY - 86 * s); ctx.stroke();
  const billow = Math.sin(t * 2.2) * 5 * s;
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.moveTo(x + 3 * dir * s, baseY - 84 * s);
  ctx.quadraticCurveTo(x + (34 + billow / s) * dir * s, baseY - 52 * s, x + 30 * dir * s, baseY - 18 * s);
  ctx.lineTo(x + 3 * dir * s, baseY - 18 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2705a';
  ctx.beginPath();
  ctx.moveTo(x + 3 * dir * s, baseY - 84 * s);
  ctx.quadraticCurveTo(x + 22 * dir * s, baseY - 66 * s, x + 20 * dir * s, baseY - 52 * s);
  ctx.lineTo(x + 3 * dir * s, baseY - 52 * s);
  ctx.closePath(); ctx.fill();
  // Pennant.
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath();
  ctx.moveTo(x, baseY - 86 * s);
  ctx.lineTo(x + 18 * dir * s, baseY - 82 * s + Math.sin(t * 6) * 2 * s);
  ctx.lineTo(x, baseY - 78 * s);
  ctx.closePath(); ctx.fill();
  void rider;
}
