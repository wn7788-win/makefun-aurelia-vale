// The courier: weighted movement with acceleration, stamina for running,
// a dash, click-to-move, and mounting. Facing is kept in screen space so
// the sprite leans the way the player is actually travelling.

import { clamp, lerp, lerpAngle, dist } from './random.js';
import { groundShadow, roundRect } from './landmarks.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0,
    facing: Math.PI / 4,       // screen-space angle
    speedNow: 0,
    stamina: 1,
    mount: null,               // null | 'horse' | 'boat'
    moveTarget: null,
    stepCycle: 0,
    dashCooldown: 0,
    hop: 0,
  };
}

// Screen direction -> world direction for the isometric grid.
export function screenToWorld(sx, sy) {
  return { x: (sx + sy * 2) / 2, y: (sy * 2 - sx) / 2 };
}

export function updatePlayer(player, input, world, dt, events) {
  const wish = input.moveVector();
  let wx = 0, wy = 0;
  if (wish.x || wish.y) {
    const w = screenToWorld(wish.x, wish.y);
    const len = Math.hypot(w.x, w.y) || 1;
    wx = w.x / len; wy = w.y / len;
    player.moveTarget = null;
  } else if (player.moveTarget) {
    const d = dist(player.x, player.y, player.moveTarget.x, player.moveTarget.y);
    if (d < 0.6) player.moveTarget = null;
    else {
      wx = (player.moveTarget.x - player.x) / d;
      wy = (player.moveTarget.y - player.y) / d;
    }
  }

  const mounted = player.mount !== null;
  const running = input.down('shift') && player.stamina > 0.02 && !mounted;
  let topSpeed = mounted ? (player.mount === 'boat' ? 11.5 : 13.5) : running ? 8.6 : 5.4;
  topSpeed *= world.speedFactor(player.x, player.y);

  if (running && (wx || wy)) player.stamina = clamp(player.stamina - dt * 0.22, 0, 1);
  else player.stamina = clamp(player.stamina + dt * (mounted ? 0.3 : 0.14), 0, 1);

  // Dash: a short burst with a hop, on foot only.
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  if (input.hit(' ') && !mounted && player.dashCooldown === 0 && (wx || wy)) {
    player.vx += wx * 9; player.vy += wy * 9;
    player.hop = 1; player.dashCooldown = 1.1;
    events.push({ type: 'dash' });
  }
  player.hop = Math.max(0, player.hop - dt * 3.2);

  const accel = mounted ? 2.1 : 5.2;
  const k = 1 - Math.exp(-dt * accel);
  player.vx = lerp(player.vx, wx * topSpeed, k);
  player.vy = lerp(player.vy, wy * topSpeed, k);

  // Axis-separated collision so the courier slides along riverbanks.
  const onBoat = player.mount === 'boat';
  const nx = player.x + player.vx * dt;
  const ny = player.y + player.vy * dt;
  if (world.walkable(nx, player.y, onBoat)) player.x = nx; else player.vx *= 0.2;
  if (world.walkable(player.x, ny, onBoat)) player.y = ny; else player.vy *= 0.2;
  player.x = clamp(player.x, 3, 257);
  player.y = clamp(player.y, 3, 257);

  player.speedNow = Math.hypot(player.vx, player.vy);
  if (player.speedNow > 0.4) {
    // World velocity -> screen angle for the sprite.
    const sx = player.vx - player.vy;
    const sy = (player.vx + player.vy) * 0.5;
    player.facing = lerpAngle(player.facing, Math.atan2(sy, sx), 1 - Math.exp(-dt * 10));
    player.stepCycle += dt * player.speedNow * (mounted ? 0.85 : 1.55);
    if (Math.sin(player.stepCycle * Math.PI * 2) > 0.96 && player.speedNow > 2) {
      events.push({ type: 'step', x: player.x, y: player.y, mounted });
    }
  }
}

export function drawCourier(ctx, x, y, s, player, t) {
  const bob = Math.abs(Math.sin(player.stepCycle * Math.PI * 2)) * (player.speedNow > 0.4 ? 3.2 : 0.8) * s;
  const hop = Math.sin(player.hop * Math.PI) * 16 * s;
  const lean = Math.cos(player.facing) * 3 * s;
  groundShadow(ctx, x, y + 3 * s, 15 * s, 5.5 * s, 0.28);
  const baseY = y - bob - hop;

  // Legs, swinging with the step cycle.
  const swing = Math.sin(player.stepCycle * Math.PI * 2) * (player.speedNow > 0.4 ? 8 : 0) * s;
  ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 5.5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, baseY - 16 * s); ctx.lineTo(x + swing, baseY - 1 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, baseY - 16 * s); ctx.lineTo(x - swing, baseY - 1 * s); ctx.stroke();

  // Teal courier coat with a cream scarf.
  ctx.fillStyle = '#1f7a7d';
  roundRect(ctx, x - 10 * s + lean * 0.4, baseY - 40 * s, 20 * s, 27 * s, 7 * s); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 10 * s + lean * 0.4, baseY - 24 * s, 20 * s, 4 * s);
  // Parcel satchel on the back.
  ctx.fillStyle = '#b5814a';
  roundRect(ctx, x - 17 * s + lean * 0.4, baseY - 38 * s, 11 * s, 14 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#8a5f30'; ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(x - 17 * s + lean * 0.4, baseY - 31 * s);
  ctx.lineTo(x - 6 * s + lean * 0.4, baseY - 31 * s);
  ctx.stroke();

  // Arms.
  ctx.strokeStyle = '#1a686b'; ctx.lineWidth = 5 * s;
  ctx.beginPath(); ctx.moveTo(x - 8 * s + lean * 0.4, baseY - 36 * s);
  ctx.lineTo(x - 13 * s - swing * 0.7, baseY - 20 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 * s + lean * 0.4, baseY - 36 * s);
  ctx.lineTo(x + 13 * s + swing * 0.7, baseY - 20 * s); ctx.stroke();

  // Head, hair, and a fluttering scarf tail.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + lean, baseY - 48 * s, 9.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath(); ctx.arc(x + lean, baseY - 51 * s, 9.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(x - 9.5 * s + lean, baseY - 52 * s, 19 * s, 4 * s);
  const flutter = Math.sin(t * 7) * 3 * s - player.speedNow * 0.9 * s;
  ctx.fillStyle = '#f6ead2';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s + lean, baseY - 42 * s);
  ctx.quadraticCurveTo(x - 18 * s + flutter, baseY - 40 * s, x - 24 * s + flutter, baseY - 34 * s);
  ctx.quadraticCurveTo(x - 14 * s, baseY - 34 * s, x - 4 * s + lean, baseY - 37 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8d9b8';
  roundRect(ctx, x - 8 * s + lean, baseY - 44 * s, 16 * s, 6 * s, 3 * s); ctx.fill();
}
