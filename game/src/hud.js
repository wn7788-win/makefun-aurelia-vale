// Heads-up display: quest card with the current delivery, coins and star
// shards, stamina, a compass strip, location banners, interaction prompts,
// the title screen, pause and help overlays.

import { roundRect } from './landmarks.js';
import { wrapText } from './npc-dialogue.js';
import { clamp } from './random.js';

function panel(ctx, x, y, w, h, fill = 'rgba(247,238,218,0.94)') {
  ctx.save();
  ctx.shadowColor = 'rgba(10,20,35,0.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b5814a'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawQuestCard(ctx, quest, objective, player, carryingItem) {
  const x = 18, y = 18, w = 342;
  if (!quest) {
    panel(ctx, x, y, w, 86);
    ctx.fillStyle = '#33404f';
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText('✦ Courier of the Five Landmarks', x + 18, y + 32);
    ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#6a5a42';
    ctx.fillText('Every delivery made. The vale is yours to roam.', x + 18, y + 58);
    return;
  }
  panel(ctx, x, y, w, 118);
  ctx.fillStyle = '#c2502e';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('✉  CURRENT DELIVERY', x + 18, y + 26);
  ctx.fillStyle = '#2c3a4a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(quest.title, x + 18, y + 52);
  ctx.fillStyle = '#5a4a36';
  ctx.font = '15px Georgia, serif';
  wrapText(ctx, quest.brief, x + 18, y + 76, w - 36, 19);
  if (objective) {
    const d = Math.round(Math.hypot(objective.x - player.x, objective.y - player.y) * 10);
    ctx.fillStyle = '#1f7a7d';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`◆ ${objective.place.name} · ${d} paces · reward ${quest.reward} coins`, x + 18, y + 108);
  }
  void carryingItem;
}

export function drawPurse(ctx, coins, shards, viewW) {
  const w = 196, x = viewW - w - 18, y = 18;
  panel(ctx, x, y, w, 40);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x + 24, y + 20, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#7a4a12';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('c', x + 24, y + 21);
  ctx.fillStyle = '#33404f';
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(String(coins), x + 42, y + 21);
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = '#c8a24a';
  star(ctx, x + 118, y + 20, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#33404f';
  ctx.fillText(`${shards} / 12`, x + 136, y + 21);
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? r * 0.42 : r;
    const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawStamina(ctx, player, viewH) {
  if (player.mount) return;
  const x = 18, y = viewH - 42, w = 190, h = 15;
  ctx.fillStyle = 'rgba(20,32,46,0.55)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 9); ctx.fill();
  ctx.fillStyle = 'rgba(247,238,218,0.35)';
  roundRect(ctx, x, y, w, h, 7); ctx.fill();
  const frac = clamp(player.stamina, 0, 1);
  ctx.fillStyle = frac > 0.3 ? '#7fc46a' : '#e0a23e';
  if (frac > 0.01) { roundRect(ctx, x, y, w * frac, h, 7); ctx.fill(); }
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA · SHIFT TO RUN', x + 8, y + h / 2 + 1);
}

export function drawCompass(ctx, player, objective, viewW) {
  const w = 300, x = (viewW - w) / 2, y = 16, h = 34;
  panel(ctx, x, y, w, h, 'rgba(28,42,60,0.72)');
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  // Screen facing -> compass bearing (north is up-left on the iso grid).
  const bearing = ((player.facing + Math.PI * 0.75) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    let rel = (i * Math.PI / 4) - bearing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const px = x + w / 2 + rel * (w / 2.3);
    ctx.fillStyle = dirs[i] === 'N' ? '#ff9d7a' : 'rgba(247,238,218,0.92)';
    ctx.font = `bold ${dirs[i].length === 1 ? 16 : 13}px Georgia, serif`;
    ctx.fillText(dirs[i], px, y + h / 2 + 1);
  }
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 6, y + 3); ctx.lineTo(x + w / 2 + 6, y + 3); ctx.lineTo(x + w / 2, y + 11);
  ctx.closePath(); ctx.fill();
  if (objective) {
    const ang = Math.atan2((objective.y - player.y) * 0.5 + (objective.x - player.x) * 0.0,
      (objective.x - player.x) - (objective.y - player.y));
    let rel = ((ang + Math.PI * 0.75) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - bearing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const px = x + w / 2 + clamp(rel, -1.15, 1.15) * (w / 2.3);
    ctx.fillStyle = '#e0642e';
    ctx.beginPath(); ctx.arc(px, y + h - 7, 4.4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBanner(ctx, banner, viewW, t) {
  if (!banner) return;
  const age = t - banner.at;
  if (age > 4.2) return;
  const fade = age < 0.4 ? age / 0.4 : age > 3.4 ? Math.max(0, (4.2 - age) / 0.8) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = 'bold 27px Georgia, serif';
  const titleW = ctx.measureText(banner.title).width;
  ctx.font = 'italic 15px Georgia, serif';
  const subW = banner.sub ? ctx.measureText(banner.sub).width : 0;
  const w = Math.min(viewW - 420, Math.max(380, titleW + 90, subW + 70));
  const x = (viewW - w) / 2, y = 72;
  panel(ctx, x, y, w, banner.sub ? 92 : 62, 'rgba(28,42,60,0.82)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(banner.kicker || '✦ DISCOVERED ✦', viewW / 2, y + 24);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(banner.title, viewW / 2, y + 52);
  if (banner.sub) {
    ctx.fillStyle = 'rgba(247,238,218,0.88)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(banner.sub, viewW / 2, y + 74);
  }
  ctx.restore();
}

export function drawPrompt(ctx, text, viewW, viewH) {
  if (!text) return;
  ctx.font = 'bold 17px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  const x = (viewW - w) / 2, y = viewH - 118;
  panel(ctx, x, y, w, 42, 'rgba(28,42,60,0.85)');
  ctx.fillStyle = '#fff7e6';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, viewW / 2, y + 22);
}

export function drawTitle(ctx, viewW, viewH, t, hasSave) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, 'rgba(18,32,54,0.25)');
  grad.addColorStop(0.55, 'rgba(18,32,54,0.08)');
  grad.addColorStop(1, 'rgba(18,32,54,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(10,20,35,0.65)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('Aurelia Vale', viewW / 2, viewH * 0.3);
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Courier of the Five Landmarks', viewW / 2, viewH * 0.3 + 52);
  ctx.restore();

  const lines = [
    'Ride the roads, sail the coast, and deliver parcels between five landmarks.',
    'WASD / Arrows — walk      Shift — run      Space — dash',
    'E — talk, mount, deliver      M — map      Mouse — click to walk, wheel to zoom',
    'Follow the dotted route. Find 12 star shards. Mind the river bridges.',
  ];
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#fff7e6' : 'rgba(247,238,218,0.92)';
    ctx.fillText(line, viewW / 2, viewH * 0.52 + i * 34);
  });

  const pulse = 1 + Math.sin(t * 2.6) * 0.03;
  ctx.save();
  ctx.translate(viewW / 2, viewH * 0.52 + 168);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c2502e';
  roundRect(ctx, -170, -30, 340, 60, 16); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.6;
  roundRect(ctx, -170, -30, 340, 60, 16); ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 24px Georgia, serif'; ctx.textBaseline = 'middle';
  ctx.fillText(hasSave ? '▶  Continue the route' : '▶  Begin the route', 0, 2);
  ctx.restore();
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(247,238,218,0.85)';
  ctx.fillText('Press Enter or click · H for help · P to pause · sound on first click', viewW / 2, viewH * 0.52 + 222);
}

export function drawHelp(ctx, viewW, viewH) {
  ctx.fillStyle = 'rgba(16,28,44,0.66)';
  ctx.fillRect(0, 0, viewW, viewH);
  const w = 620, h = 470, x = (viewW - w) / 2, y = (viewH - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#2c3a4a';
  ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('The Courier\'s Handbook', viewW / 2, y + 52);
  const rows = [
    ['WASD / Arrow keys', 'Walk the vale'],
    ['Shift (hold)', 'Run, while stamina lasts'],
    ['Space', 'Dash with a hop'],
    ['E', 'Talk, deliver, mount Biscuit or Gullwing'],
    ['Mouse click', 'Walk to a point · wheel zooms the camera'],
    ['M', 'Pip\'s full map of Aurelia Vale'],
    ['P / Esc', 'Pause'],
    ['N', 'Mute or unmute the music'],
    ['R', 'Start a fresh route (clears the save)'],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([key, what], i) => {
    const ry = y + 102 + i * 36;
    ctx.fillStyle = '#c2502e';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(key, x + 52, ry);
    ctx.fillStyle = '#44536a';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(what, x + 268, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a6a45';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Roads are faster than meadow. Bridges cross the River Liss. Lamps mark the way at night.', viewW / 2, y + h - 30);
}

export function drawPaused(ctx, viewW, viewH) {
  ctx.fillStyle = 'rgba(16,28,44,0.55)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'bold 52px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Paused', viewW / 2, viewH / 2 - 10);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = 'rgba(247,238,218,0.92)';
  ctx.fillText('P or Esc to resume · the vale waits for no courier, except now', viewW / 2, viewH / 2 + 34);
}
