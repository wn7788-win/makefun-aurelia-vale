// Aurelia Vale — Courier of the Five Landmarks.
// Glue: game state, the main loop, interactions, ambient life, particles,
// screenshot scenes, and wiring every module together.

import { World } from './world-terrain.js';
import { Camera } from './camera.js';
import { Input } from './input.js';
import { makePlayer, updatePlayer } from './player-controller.js';
import { makeVehicles, nearestVehicle, syncVehicle } from './vehicle.js';
import { makeNpcs, updateNpcs, nearestNpc, drawDialogue } from './npc-dialogue.js';
import {
  makeQuestState, currentQuest, objectivePoint, tryDeliver,
  makeShards, collectShards,
} from './quest-system.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import { drawWorld, daylightAt } from './renderer.js';
import {
  drawQuestCard, drawPurse, drawStamina, drawCompass, drawBanner,
  drawPrompt, drawTitle, drawHelp, drawPaused,
} from './hud.js';
import { AudioSynth } from './audio-synth.js';
import { saveGame, loadGame, clearSave } from './save-game.js';
import { placeById } from './landmarks.js';
import { clamp, dist, makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const world = new World();
const camera = new Camera();
const input = new Input(canvas);
const audio = new AudioSynth();
const rng = makeRng(20261225);

const state = {
  world, camera,
  player: makePlayer(72, 156),
  vehicles: makeVehicles(),
  npcs: makeNpcs(),
  quests: makeQuestState(),
  shards: makeShards(),
  objective: null,
  particles: [],
  creatures: [],
  birds: [],
  t: 0,
  dayTime: 0.42,          // mid-morning
  weather: 'clear',
  weatherTimer: 26,
  mode: 'title',          // title | play | map | help | pause
  dialogue: null,         // {npc, lineIndex, lines}
  banner: null,
  prompt: '',
  lastBiome: '',
  saveTimer: 0,
  hasSave: false,
};

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  camera.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

// Ambient creatures wander the meadows and forest edges.
for (let i = 0; i < 26; i++) {
  const kinds = ['rabbit', 'rabbit', 'deer', 'fox'];
  state.creatures.push({
    kind: kinds[i % kinds.length],
    x: 30 + rng() * 200, y: 40 + rng() * 180,
    homeX: 0, homeY: 0, phase: rng() * 20,
    dirX: 1, hopRate: 3 + rng() * 2, hopHeight: 4 + rng() * 4,
    targetX: 0, targetY: 0, retarget: rng() * 6,
  });
  const c = state.creatures[i];
  c.homeX = c.x; c.homeY = c.y; c.targetX = c.x; c.targetY = c.y;
}
for (let i = 0; i < 9; i++) {
  state.birds.push({ x: rng() * 1400, y: 40 + rng() * 190, speed: 26 + rng() * 30, phase: rng() * 9 });
}

function announce(text) { statusLine.textContent = text; }

function showBanner(kicker, title, sub) {
  state.banner = { kicker, title, sub, at: state.t };
  announce(`${title}. ${sub || ''}`);
}

function spawnParticles(x, y, count, colour, spread = 1.6, lift = 8) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rng() - 0.5) * spread,
      y: y + (rng() - 0.5) * spread,
      lift: lift + rng() * 22,
      vx: (rng() - 0.5) * 1.6, vy: (rng() - 0.5) * 1.6,
      life: 0.7 + rng() * 0.9, maxLife: 1.6,
      size: 2 + rng() * 3.4, colour, alpha: 0.75,
    });
  }
}

function restoreSave() {
  const save = loadGame();
  if (!save) return;
  state.hasSave = true;
  state.player.x = save.x ?? state.player.x;
  state.player.y = save.y ?? state.player.y;
  state.quests.coins = save.coins ?? state.quests.coins;
  state.quests.shards = save.shards ?? 0;
  state.quests.index = clamp(save.questIndex ?? 0, 0, 6);
  state.quests.finished = Boolean(save.finished);
  state.quests.discovered = new Set(save.discovered || ['brambleford']);
  for (const shard of state.shards) if ((save.takenShards || []).includes(shard.id)) shard.taken = true;
  state.dayTime = save.dayTime ?? state.dayTime;
}
restoreSave();
camera.snapTo(state.player.x, state.player.y);

// Deterministic posed scenes for the entry screenshots. Each is a real
// render of the game with the courier placed mid-route.
function setupShotScene(name) {
  state.mode = 'play';
  state.hasSave = false;
  if (name === 'cover') {
    // On Biscuit, on the coast road, Sunspire ahead, route dotted onward.
    state.player.x = 214; state.player.y = 204;
    camera.zoom = 0.76; camera.targetZoom = 0.76;
    state.player.mount = 'horse';
    state.player.facing = 0.5; state.player.speedNow = 9;
    state.quests.index = 3; state.quests.coins = 147; state.quests.shards = 4;
    state.quests.discovered = new Set(['brambleford', 'windmill', 'castle', 'observatory']);
    state.dayTime = 0.46;
    const horse = state.vehicles[0];
    horse.x = state.player.x; horse.y = state.player.y; horse.facing = 0.5;
    showBanner('✦ ON THE COAST ROAD ✦', 'Sunspire Lighthouse ahead', 'Lamp oil for Keeper Sella · follow the dotted route');
  } else if (name === 'map') {
    state.player.x = 128; state.player.y = 132;
    state.quests.index = 3; state.quests.coins = 147; state.quests.shards = 4;
    state.quests.discovered = new Set(['brambleford', 'windmill', 'castle', 'observatory']);
    state.dayTime = 0.46;
    state.mode = 'map';
  } else if (name === 'harbor') {
    state.player.x = 199; state.player.y = 229;
    state.quests.index = 4; state.quests.coins = 222; state.quests.shards = 6;
    state.quests.discovered = new Set(['brambleford', 'windmill', 'castle', 'observatory', 'lighthouse']);
    state.dayTime = 0.68;
    const brine = state.npcs.find((n) => n.id === 'brine');
    brine.x = 202; brine.y = 232;
    state.dialogue = { npc: brine, lineIndex: 0, lines: ['From Sella? Then it is good news. Gullwing is yours, courier — she sails the coast and up the River Liss.'] };
    showBanner('✦ DISCOVERED ✦', 'Coral Harbor', 'Boats, gulls, coral-pink roofs, and the tide coming in.');
  } else if (name === 'quest') {
    state.player.x = 54; state.player.y = 110;
    camera.zoom = 0.78; camera.targetZoom = 0.78;
    state.player.facing = -0.4;
    state.quests.index = 0; state.quests.coins = 42; state.quests.shards = 2;
    state.dayTime = 0.4;
    const wren = state.npcs.find((n) => n.id === 'wren');
    wren.x = 44; wren.y = 99;
    state.dialogue = { npc: wren, lineIndex: 0, lines: ['Flour! The sails were getting hungry. Take these coins, courier — and mind the pine road north.'] };
    showBanner('✦ DISCOVERED ✦', 'Windmill of Breezes', 'Its sails turn even on still days. Nobody asks why anymore.');
  } else if (name === 'night') {
    state.player.x = 96; state.player.y = 128;
    state.player.mount = 'horse';
    state.quests.index = 1;
    state.dayTime = 0.9;
    const horse = state.vehicles[0];
    horse.x = state.player.x; horse.y = state.player.y;
  }
  camera.snapTo(state.player.x, state.player.y);
  state.objective = objectivePoint(state.quests, state.npcs);
}
if (shot) setupShotScene(shot);

function startGame() {
  audio.start();
  state.mode = 'play';
  if (!state.hasSave) {
    showBanner('✦ BRAMBLEFORD VILLAGE ✦', 'Your first delivery', 'Flour for Miller Wren at the Windmill of Breezes — follow the dotted route.');
  }
  announce('Aurelia Vale. Deliver parcels between the five landmarks.');
}

function interact() {
  const player = state.player;
  if (state.dialogue) {
    state.dialogue.lineIndex += 1;
    audio.talk();
    if (state.dialogue.lineIndex >= state.dialogue.lines.length) state.dialogue = null;
    return;
  }
  // Dismount first when riding.
  if (player.mount) {
    const vehicle = state.vehicles.find((v) => v.id === player.mount);
    if (player.mount === 'boat' && !world.walkable(player.x + 1.5, player.y, false)
        && !world.walkable(player.x - 1.5, player.y, false)
        && !world.walkable(player.x, player.y + 1.5, false)
        && !world.walkable(player.x, player.y - 1.5, false)) {
      showBanner('✦ GULLWING ✦', 'Too deep to step ashore', 'Sail to a dock or a sandy shore, then press E.');
      return;
    }
    player.mount = null;
    if (vehicle) { vehicle.x = player.x; vehicle.y = player.y; }
    audio.splash();
    return;
  }
  const npc = nearestNpc(state.npcs, player);
  if (npc) {
    const delivered = tryDeliver(state.quests, npc);
    if (delivered) {
      audio.coin();
      spawnParticles(npc.x, npc.y, 26, '#ffd98a', 2.4, 30);
      showBanner('✉ DELIVERY MADE ✦', delivered.quest.title, `+${delivered.reward} coins · ${state.quests.finished ? 'every landmark served' : 'next parcel in your satchel'}`);
      state.dialogue = { npc, lineIndex: 0, lines: [delivered.quest.thanks, ...npc.lines] };
    } else {
      audio.talk();
      state.dialogue = { npc, lineIndex: 0, lines: [...npc.lines] };
    }
    state.objective = objectivePoint(state.quests, state.npcs);
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, player);
  if (vehicle) {
    player.mount = vehicle.id;
    player.x = vehicle.x; player.y = vehicle.y;
    if (vehicle.id === 'horse') audio.neigh(); else audio.splash();
    showBanner(vehicle.id === 'horse' ? '✦ BISCUIT ✦' : '✦ GULLWING ✦',
      vehicle.id === 'horse' ? 'Riding Biscuit' : 'Sailing Gullwing',
      vehicle.id === 'horse' ? 'Roads are fastest. E to dismount.' : 'Coast and river are yours. E at a dock to step ashore.');
  }
}

function updatePrompt() {
  const player = state.player;
  if (state.mode !== 'play' || state.dialogue) { state.prompt = ''; return; }
  if (player.mount) {
    state.prompt = player.mount === 'horse' ? 'E — dismount Biscuit' : 'E — step ashore';
    return;
  }
  const npc = nearestNpc(state.npcs, player);
  if (npc) {
    const quest = currentQuest(state.quests);
    state.prompt = quest && npc.id === quest.to
      ? `E — deliver ${quest.item} to ${npc.name}`
      : `E — talk to ${npc.name}`;
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, player);
  state.prompt = vehicle ? `E — ${vehicle.id === 'horse' ? 'ride Biscuit' : 'sail Gullwing'}` : '';
}

function updateAmbient(dt) {
  for (const creature of state.creatures) {
    creature.retarget -= dt;
    if (creature.retarget <= 0) {
      creature.retarget = 3 + rng() * 6;
      creature.targetX = clamp(creature.homeX + (rng() - 0.5) * 26, 6, 254);
      creature.targetY = clamp(creature.homeY + (rng() - 0.5) * 26, 6, 254);
    }
    const d = dist(creature.x, creature.y, creature.targetX, creature.targetY);
    const flee = dist(creature.x, creature.y, state.player.x, state.player.y);
    if (flee < 5 && state.player.speedNow > 3) {
      creature.targetX = creature.x + (creature.x - state.player.x) * 3;
      creature.targetY = creature.y + (creature.y - state.player.y) * 3;
    }
    if (d > 0.5) {
      const speed = creature.kind === 'deer' ? 3.4 : 2.6;
      const nx = creature.x + ((creature.targetX - creature.x) / d) * speed * dt;
      const ny = creature.y + ((creature.targetY - creature.y) / d) * speed * dt;
      if (world.walkable(nx, ny)) { creature.x = nx; creature.y = ny; }
      creature.dirX = creature.targetX - creature.x;
    }
  }
  for (const bird of state.birds) {
    bird.x += bird.speed * dt;
    bird.y += Math.sin(state.t * 1.4 + bird.phase) * 9 * dt;
    if (bird.x > camera.width + 60) { bird.x = -60; bird.y = 40 + rng() * 190; }
  }
  state.particles = state.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.lift += dt * 9;
    return p.life > 0;
  });
}

function checkDiscovery() {
  const place = world.nearestPlace(state.player.x, state.player.y, 13);
  if (place && !state.quests.discovered.has(place.id)) {
    state.quests.discovered.add(place.id);
    state.quests.coins += 20;
    audio.discovery();
    spawnParticles(place.x, place.y, 34, '#ffe9a8', 5, 60);
    showBanner('✦ DISCOVERED ✦', place.name, `${place.blurb}  (+20 coins)`);
  }
  const biome = world.biomeName(state.player.x, state.player.y);
  if (biome !== state.lastBiome && !place) {
    if (state.lastBiome) showBanner('✦ AURELIA VALE ✦', biome, '');
    state.lastBiome = biome;
  } else if (place) {
    state.lastBiome = biome;
  }
}

let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  state.t += dt;

  // Global keys.
  if (input.hit('n')) {
    const muted = audio.toggleMute();
    showBanner('✦ MUSIC ✦', muted ? 'Muted' : 'Playing', '');
  }
  if (state.mode === 'title') {
    if (input.hit('enter', ' ') || input.mouse.clicked) startGame();
  } else if (input.hit('m') && (state.mode === 'play' || state.mode === 'map')) {
    state.mode = state.mode === 'map' ? 'play' : 'map';
    audio.talk();
  } else if (input.hit('h') && (state.mode === 'play' || state.mode === 'help')) {
    state.mode = state.mode === 'help' ? 'play' : 'help';
  } else if ((input.hit('p') || input.hit('escape')) && state.mode !== 'title') {
    state.mode = state.mode === 'play' ? 'pause' : 'play';
  }
  if (input.hit('r') && state.mode === 'play' && !shot) {
    clearSave();
    location.reload();
  }

  const playing = state.mode === 'play' || state.mode === 'title';
  if (playing) {
    state.dayTime = (state.dayTime + dt / 420) % 1;   // a seven-minute day
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 30 + rng() * 40;
      state.weather = ['clear', 'clear', 'petals', 'rain'][Math.floor(rng() * 4)];
    }
    updateNpcs(state.npcs, state.t, dt);
    updateAmbient(dt);
    audio.update(daylightAt(state.dayTime));
  }

  if (state.mode === 'play') {
    if (input.wheel) camera.zoomBy(input.wheel > 0 ? 0.88 : 1.14);
    if (input.mouse.clicked && !state.dialogue) {
      audio.start();
      const target = camera.unproject(input.mouse.x, input.mouse.y);
      if (world.walkable(target.x, target.y, state.player.mount === 'boat')) {
        state.player.moveTarget = target;
        spawnParticles(target.x, target.y, 8, '#fff3cf', 0.8, 4);
      }
    }
    if (input.hit('e') || (input.mouse.clicked && state.dialogue)) interact();

    const events = [];
    if (!state.dialogue) updatePlayer(state.player, input, world, dt, events);
    for (const event of events) {
      if (event.type === 'step') {
        audio.step(event.mounted);
        spawnParticles(event.x, event.y, event.mounted ? 5 : 3, '#e8dcc0', 0.9, 2);
      } else if (event.type === 'dash') {
        audio.dash();
        spawnParticles(state.player.x, state.player.y, 12, '#bfe8e2', 1.4, 10);
      }
    }
    const ridden = state.vehicles.find((v) => v.id === state.player.mount);
    if (ridden) syncVehicle(ridden, state.player, dt);

    const found = collectShards(state.quests, state.shards, state.player);
    for (const shard of found) {
      audio.shard();
      spawnParticles(shard.x, shard.y, 24, '#ffe9a8', 2, 26);
      showBanner('✦ STAR SHARD ✦', `${state.quests.shards} of 12 found`, '+15 coins · the vale glitters a little less, you a little more.');
    }
    checkDiscovery();
    state.objective = objectivePoint(state.quests, state.npcs);
    updatePrompt();

    state.saveTimer -= dt;
    if (state.saveTimer <= 0 && !shot) {
      state.saveTimer = 4;
      saveGame(state);
    }
  }

  camera.follow(state.player.x, state.player.y, state.player.vx, state.player.vy, dt, Boolean(state.player.mount));

  // Draw.
  drawWorld(ctx, state);
  if (state.mode !== 'title') {
    drawQuestCard(ctx, currentQuest(state.quests), state.objective, state.player);
    drawPurse(ctx, state.quests.coins, state.quests.shards, camera.width);
    drawCompass(ctx, state.player, state.objective, camera.width);
    drawMinimap(ctx, world, state.player, state.objective, state.quests.discovered, state.t, camera.width);
    drawStamina(ctx, state.player, camera.height);
    drawBanner(ctx, state.banner, camera.width, state.t);
    drawPrompt(ctx, state.prompt, camera.width, camera.height);
    if (state.dialogue) {
      drawDialogue(ctx, camera.width, camera.height, state.dialogue.npc,
        state.dialogue.lines[state.dialogue.lineIndex],
        state.dialogue.lineIndex, state.dialogue.lines.length);
    }
  }
  if (state.mode === 'title') drawTitle(ctx, camera.width, camera.height, state.t, state.hasSave);
  if (state.mode === 'map') {
    drawFullMap(ctx, world, state.player, state.objective, state.quests.discovered, state.t, camera.width, camera.height);
  }
  if (state.mode === 'help') drawHelp(ctx, camera.width, camera.height);
  if (state.mode === 'pause') drawPaused(ctx, camera.width, camera.height);

  input.endFrame();
}
requestAnimationFrame(frame);

// A tiny handle for automated playtests: read-only state, no cheats.
window.__aurelia = { state, world, camera, placeById };
