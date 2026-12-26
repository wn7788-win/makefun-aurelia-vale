// The people of the vale: named NPCs with routines (they wander a small
// patch around home), greetings, and dialogue boxes the courier reads
// with E. Quest givers are marked with a floating parcel icon.

import { dist, hash2 } from './random.js';
import { groundShadow, roundRect } from './landmarks.js';

export const NPCS = [
  { id: 'mabel', name: 'Guildmaster Mabel', place: 'brambleford', x: 70, y: 148, coat: '#8a4a7d', hat: '#f2c14e',
    lines: ['Morning, courier. The vale runs on letters, parcels and gossip — mostly gossip.',
            'Follow the dotted route, mind the river bridges, and Biscuit is yours whenever you need speed.'] },
  { id: 'tomas', name: 'Stablehand Tomas', place: 'brambleford', x: 79, y: 156, coat: '#5d7a3a', hat: '#8a5a34',
    lines: ['Biscuit loves the coast road. Hold Shift on foot, but a horse never asks for stamina.',
            'Press E beside Biscuit to ride. Roads are faster than meadow, remember.'] },
  { id: 'wren', name: 'Miller Wren', place: 'windmill', x: 45, y: 100, coat: '#c2782e', hat: '#f6ead2',
    lines: ['The sails turned all night again. Either the wind loves us, or the hill is dreaming.',
            'Star shards glint out in the wilds. Twelve of them make a fine story.'] },
  { id: 'captain', name: 'Captain Ember', place: 'castle', x: 114, y: 60, coat: '#a83a2a', hat: '#31445c',
    lines: ['The Ember Court thanks the Guild. Our banners fly because your parcels arrive.',
            'Snow slows boots in the White Heights. The pine road is kinder.'] },
  { id: 'noor', name: 'Astronomer Noor', place: 'observatory', x: 188, y: 47, coat: '#2c3a6e', hat: '#c8a24a',
    lines: ['I charted a new star last night. I named it after a courier, but I will not say which.',
            'At night the lamps mark every road. The vale is never truly lost.'] },
  { id: 'keeper', name: 'Keeper Sella', place: 'lighthouse', x: 224, y: 200, coat: '#d84f3d', hat: '#f4ead8',
    lines: ['Sunspire has not gone dark in ninety years. Your lamp oil helps, courier.',
            'From the top you can see Coral Harbor, the river, and weather coming an hour away.'] },
  { id: 'brine', name: 'Harbourmaster Brine', place: 'harbor', x: 202, y: 232, coat: '#1f6e8a', hat: '#e2705a',
    lines: ['Gullwing is yours when the road runs out. She sails the coast and up the River Liss.',
            'Mind the dock when you come ashore — press E beside the planks.'] },
  { id: 'pip', name: 'Pip the Mapmaker', place: 'brambleford', x: 66, y: 157, coat: '#3a7d8a', hat: '#d97b3f',
    lines: ['Press M for my map. Every road, roof and ridiculous landmark, drawn by hand.',
            'If the dotted route and the road disagree, trust the road. It has seniority.'] },
];

export function makeNpcs() {
  return NPCS.map((n, i) => ({
    ...n, homeX: n.x, homeY: n.y, phase: i * 1.7, facing: 0.8, stepCycle: 0, moving: 0,
  }));
}

export function updateNpcs(npcs, t, dt) {
  for (const npc of npcs) {
    // Slow wander around home, pausing often, like people with errands.
    const cycle = (t * 0.05 + npc.phase) % 1;
    const tx = npc.homeX + Math.sin(npc.phase * 7 + cycle * Math.PI * 2) * 3.2;
    const ty = npc.homeY + Math.cos(npc.phase * 5 + cycle * Math.PI * 2) * 2.6;
    const d = dist(npc.x, npc.y, tx, ty);
    if (d > 0.4) {
      const speed = 1.15;
      npc.x += ((tx - npc.x) / d) * speed * dt;
      npc.y += ((ty - npc.y) / d) * speed * dt;
      npc.moving = 1;
      npc.stepCycle += dt * 2.2;
      npc.facing = Math.atan2((ty - npc.y) * 0.5 + (tx - npc.x) * 0.0, (tx - npc.x) - (ty - npc.y));
    } else npc.moving = 0;
  }
}

export function nearestNpc(npcs, player, maxDist = 4.2) {
  let best = null, bestD = maxDist;
  for (const npc of npcs) {
    const d = dist(player.x, player.y, npc.x, npc.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}

export function drawNpc(ctx, x, y, s, npc, t, isQuestTarget) {
  const bob = npc.moving ? Math.abs(Math.sin(npc.stepCycle * Math.PI * 2)) * 2.4 * s : Math.sin(t * 1.8 + npc.phase) * 0.7 * s;
  groundShadow(ctx, x, y + 3 * s, 13 * s, 5 * s, 0.26);
  const baseY = y - bob;
  ctx.strokeStyle = '#3d3348'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  const swing = npc.moving ? Math.sin(npc.stepCycle * Math.PI * 2) * 6 * s : 0;
  ctx.beginPath(); ctx.moveTo(x, baseY - 15 * s); ctx.lineTo(x + swing, baseY - 1 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, baseY - 15 * s); ctx.lineTo(x - swing, baseY - 1 * s); ctx.stroke();
  ctx.fillStyle = npc.coat;
  roundRect(ctx, x - 9.5 * s, baseY - 38 * s, 19 * s, 26 * s, 7 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x - 9.5 * s, baseY - 22 * s, 19 * s, 3.4 * s);
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(x, baseY - 46 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  // Hat: brim and crown in the NPC's colours.
  ctx.fillStyle = npc.hat;
  ctx.beginPath(); ctx.ellipse(x, baseY - 52 * s, 13 * s, 4.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, x - 7.5 * s, baseY - 63 * s, 15 * s, 12 * s, 4 * s); ctx.fill();

  if (isQuestTarget) {
    const floatY = baseY - 86 * s + Math.sin(t * 2.6) * 4 * s;
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(x, floatY, 13 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2 * s; ctx.stroke();
    ctx.fillStyle = '#7a4a12';
    ctx.font = `bold ${16 * s}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', x, floatY + 1 * s);
  }
}

// Dialogue panel: name plate, wrapped text, and a continue hint.
export function drawDialogue(ctx, w, h, npc, line, lineIndex, lineCount) {
  const boxW = Math.min(680, w - 80), boxH = 128;
  const x = (w - boxW) / 2, y = h - boxH - 34;
  ctx.save();
  ctx.shadowColor = 'rgba(10,20,35,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(247,238,218,0.97)';
  roundRect(ctx, x, y, boxW, boxH, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b5814a'; ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, boxW, boxH, 16); ctx.stroke();
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = npc.coat;
  roundRect(ctx, x + 18, y - 16, ctx.measureText(npc.name).width + 44, 32, 10); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(npc.name, x + 34, y + 1);
  ctx.fillStyle = '#33404f';
  ctx.font = '19px Georgia, serif';
  wrapText(ctx, line, x + 30, y + 44, boxW - 60, 26);
  ctx.fillStyle = '#8a6a45';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(lineIndex + 1 < lineCount ? 'E / Click ▸' : 'E / Click to close', x + boxW - 24, y + boxH - 20);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

// Deterministic decorative jitter for ambient props.
export const jitter = (seed, amount) => (hash2(seed | 0, (seed * 13) | 0, 41) - 0.5) * amount;
