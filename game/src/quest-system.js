// The courier's work: a chain of deliveries between the five landmarks,
// coins for each, star shards hidden in the wilds, and a discovery banner
// the first time each landmark is reached.

import { dist, hash2 } from './random.js';
import { placeById } from './landmarks.js';

export const QUESTS = [
  { id: 'q1', title: 'Flour for the Windmill', from: 'mabel', to: 'wren', place: 'windmill',
    item: 'a sack of Brambleford flour', reward: 30,
    brief: 'Deliver flour to Miller Wren at the Windmill of Breezes.',
    thanks: 'Flour! The sails were getting hungry. Take these coins, courier.' },
  { id: 'q2', title: 'A Banner for Ember Castle', from: 'wren', to: 'captain', place: 'castle',
    item: 'a folded ember banner', reward: 45,
    brief: 'Carry the new banner north to Captain Ember at Ember Castle.',
    thanks: 'Fine stitching. The Court will fly it by dusk.' },
  { id: 'q3', title: 'Star Charts for Noor', from: 'captain', to: 'noor', place: 'observatory',
    item: 'a tube of star charts', reward: 60,
    brief: 'Take the star charts east to Astronomer Noor at the Obsidian Observatory.',
    thanks: 'Exactly the charts I needed. Tonight, a new constellation.' },
  { id: 'q4', title: 'Lamp Oil for Sunspire', from: 'noor', to: 'keeper', place: 'lighthouse',
    item: 'a flask of lamp oil', reward: 75,
    brief: 'Ride the coast road south with lamp oil for Keeper Sella at Sunspire Lighthouse.',
    thanks: 'Sunspire stays lit another season, thanks to you.' },
  { id: 'q5', title: 'A Letter for the Harbourmaster', from: 'keeper', to: 'brine', place: 'harbor',
    item: 'a sealed letter smelling of salt', reward: 60,
    brief: 'Deliver Sella\'s letter to Harbourmaster Brine at Coral Harbor.',
    thanks: 'From Sella? Then it is good news. Gullwing is yours, courier.' },
  { id: 'q6', title: 'Home to Brambleford', from: 'brine', to: 'mabel', place: 'brambleford',
    item: 'a crate of coral-pink shells', reward: 90,
    brief: 'Bring the shells home to Guildmaster Mabel in Brambleford Village.',
    thanks: 'Every landmark, one courier. The vale is smaller because of you.' },
];

export function makeQuestState() {
  return {
    index: 0,              // current quest
    carrying: true,        // first parcel is already in the satchel
    coins: 12,
    shards: 0,
    discovered: new Set(['brambleford']),
    finished: false,
  };
}

export function currentQuest(state) {
  return state.finished ? null : QUESTS[state.index];
}

export function objectivePoint(state, npcs) {
  const quest = currentQuest(state);
  if (!quest) return null;
  const npc = npcs.find((n) => n.id === quest.to);
  const place = placeById(quest.place);
  return { x: npc ? npc.x : place.x, y: npc ? npc.y : place.y, place, quest };
}

// Talking to the right NPC completes a delivery and hands over the next.
export function tryDeliver(state, npc) {
  const quest = currentQuest(state);
  if (!quest || npc.id !== quest.to || !state.carrying) return null;
  state.coins += quest.reward;
  const done = { quest, reward: quest.reward };
  state.index += 1;
  if (state.index >= QUESTS.length) {
    state.finished = true;
    state.carrying = false;
  } else {
    state.carrying = true;
  }
  return done;
}

// Twelve star shards scattered off-road; each is worth coins and glory.
export function makeShards() {
  const spots = [
    [96, 132], [58, 66], [150, 70], [214, 84], [30, 176], [88, 204],
    [132, 196], [176, 128], [226, 150], [108, 24], [52, 224], [164, 238],
  ];
  return spots.map(([x, y], i) => ({ id: i, x: x + hash2(i, 3, 17) * 3, y: y + hash2(i, 9, 17) * 3, taken: false }));
}

export function collectShards(state, shards, player) {
  const found = [];
  for (const shard of shards) {
    if (!shard.taken && dist(player.x, player.y, shard.x, shard.y) < 2.2) {
      shard.taken = true;
      state.shards += 1;
      state.coins += 15;
      found.push(shard);
    }
  }
  return found;
}

export function drawShard(ctx, x, y, s, t, seed) {
  const floatY = y - 26 * s + Math.sin(t * 2.4 + seed) * 5 * s;
  ctx.save();
  ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 16 * s;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  const r = 11 * s;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + t * 0.8;
    const rad = i % 2 ? r * 0.42 : r;
    const px = x + Math.cos(ang) * rad, py = floatY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
