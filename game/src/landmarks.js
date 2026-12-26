// The named places of Aurelia Vale and how each landmark is drawn.
// Every landmark is tall, coloured unlike its biome, and named on the map,
// so it pulls the courier forward long before they arrive.

export const PLACES = [
  { id: 'brambleford', name: 'Brambleford Village', short: 'Brambleford', x: 72, y: 152, kind: 'village',
    blurb: 'Home of the Courier Guild, the stable, and very good soup.' },
  { id: 'windmill', name: 'Windmill of Breezes', short: 'Windmill', x: 42, y: 96, kind: 'windmill',
    blurb: 'Its sails turn even on still days. Nobody asks why anymore.' },
  { id: 'castle', name: 'Ember Castle', short: 'Ember Castle', x: 118, y: 54, kind: 'castle',
    blurb: 'Banners of the Ember Court, above the pine road.' },
  { id: 'observatory', name: 'Obsidian Observatory', short: 'Observatory', x: 192, y: 42, kind: 'observatory',
    blurb: 'A black glass dome that charts stars nobody else can see.' },
  { id: 'lighthouse', name: 'Sunspire Lighthouse', short: 'Sunspire', x: 228, y: 196, kind: 'lighthouse',
    blurb: 'The tallest light on the coast, striped like a festival ribbon.' },
  { id: 'harbor', name: 'Coral Harbor', short: 'Coral Harbor', x: 198, y: 228, kind: 'harbor',
    blurb: 'Boats, gulls, coral-pink roofs, and the tide coming in.' },
];

export const placeById = (id) => PLACES.find((p) => p.id === id);

// Small helper: a soft ellipse shadow under anything that stands up.
export function groundShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function prism(ctx, x, y, w, h, depth, face, side, top) {
  // An isometric box: front face, right face, roof diamond.
  const hw = w / 2, skew = depth * 0.5;
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(x + hw, y - h); ctx.lineTo(x + hw + skew, y - h - depth * 0.28);
  ctx.lineTo(x + hw + skew, y - depth * 0.28); ctx.lineTo(x + hw, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = face;
  ctx.fillRect(x - hw, y - h, w, h);
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(x - hw, y - h); ctx.lineTo(x - hw + skew, y - h - depth * 0.28);
  ctx.lineTo(x + hw + skew, y - h - depth * 0.28); ctx.lineTo(x + hw, y - h);
  ctx.closePath(); ctx.fill();
}

function roofPrism(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2 + 4, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x, y - h); ctx.lineTo(x + w / 2 + 4, y); ctx.lineTo(x + 6, y);
  ctx.closePath(); ctx.fill();
}

function windows(ctx, x, y, cols, rows, lit) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillStyle = lit ? '#ffd98a' : '#31445c';
    ctx.fillRect(x + i * 13, y + j * 16, 7, 10);
  }
}

export function drawHouse(ctx, x, y, s, wall, roof, lit, seed = 0) {
  groundShadow(ctx, x, y + 2, 30 * s, 10 * s);
  prism(ctx, x, y, 46 * s, 34 * s, 22 * s, wall, shade(wall, -28), shade(wall, 18));
  roofPrism(ctx, x + 4 * s, y - 34 * s, 54 * s, 24 * s, roof);
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(x - 5 * s, y - 20 * s, 10 * s, 20 * s);
  windows(ctx, x - 18 * s, y - 28 * s, 1, 1, lit);
  windows(ctx, x + 11 * s, y - 28 * s, 1, 1, lit);
  if (seed % 3 === 0) { // chimney with a curl of smoke handled by particles elsewhere
    ctx.fillStyle = '#8a6a55';
    ctx.fillRect(x + 12 * s, y - 62 * s, 8 * s, 16 * s);
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawTree(ctx, x, y, s, kind, sway) {
  groundShadow(ctx, x, y + 2, 16 * s, 6 * s, 0.2);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 2.5 * s, y - 16 * s, 5 * s, 16 * s);
  const lean = Math.sin(sway) * 2 * s;
  if (kind === 'pine') {
    const greens = ['#2e6b4f', '#35795a', '#3f8a64'];
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, top = y - (30 + i * 20) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + lean * i * 0.4, y - (14 + i * 18) * s);
      ctx.lineTo(x + lean * (i + 1) * 0.4, top - 16 * s);
      ctx.lineTo(x + w / 2 + lean * i * 0.4, y - (14 + i * 18) * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'palm') {
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6 * s, y - 26 * s, x + 12 * s, y - 42 * s); ctx.stroke();
    ctx.strokeStyle = '#3f9e63'; ctx.lineWidth = 3.4 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + sway * 0.05;
      ctx.beginPath();
      ctx.moveTo(x + 12 * s, y - 42 * s);
      ctx.quadraticCurveTo(x + 12 * s + Math.cos(a) * 18 * s, y - 52 * s + Math.sin(a) * 5 * s,
        x + 12 * s + Math.cos(a) * 30 * s, y - 40 * s + Math.sin(a) * 10 * s);
      ctx.stroke();
    }
  } else if (kind === 'cactus') {
    ctx.fillStyle = '#4d9464';
    roundRect(ctx, x - 5 * s, y - 42 * s, 10 * s, 42 * s, 5 * s); ctx.fill();
    roundRect(ctx, x - 15 * s, y - 30 * s, 7 * s, 16 * s, 3.5 * s); ctx.fill();
    roundRect(ctx, x + 8 * s, y - 36 * s, 7 * s, 20 * s, 3.5 * s); ctx.fill();
    ctx.fillStyle = '#ff9fb2';
    ctx.beginPath(); ctx.arc(x, y - 44 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    const blobs = [[0, -42, 20], [-15, -30, 14], [15, -30, 14], [0, -26, 16]];
    const greens = kind === 'autumn' ? ['#d97b3f', '#e59a4a', '#c9642f', '#e8b15c']
      : kind === 'snowpine' ? ['#cfe4dd', '#bcd8d2', '#dcefe9', '#c8e2da']
      : ['#4c9a52', '#5cab5e', '#3f8a48', '#67b96a'];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.arc(x + dx * s + lean, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x - 7 * s + lean, y - 50 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One drawing routine per landmark kind; (x, y) is the ground point,
// s the zoom scale, t seconds, lit whether lamps/windows glow.
export function drawLandmark(ctx, place, x, y, s, t, lit) {
  const kind = place.kind;
  if (kind === 'windmill') {
    groundShadow(ctx, x, y + 4, 44 * s, 14 * s);
    ctx.fillStyle = '#e8dcc4';
    ctx.beginPath();
    ctx.moveTo(x - 26 * s, y); ctx.lineTo(x - 15 * s, y - 118 * s);
    ctx.lineTo(x + 15 * s, y - 118 * s); ctx.lineTo(x + 26 * s, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,90,60,0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 4 * s, y); ctx.lineTo(x + 8 * s, y - 118 * s);
    ctx.lineTo(x + 15 * s, y - 118 * s); ctx.lineTo(x + 26 * s, y);
    ctx.closePath(); ctx.fill();
    roofPrism(ctx, x, y - 116 * s, 44 * s, 30 * s, '#b5533c');
    ctx.fillStyle = '#5a3d28'; ctx.fillRect(x - 7 * s, y - 30 * s, 14 * s, 30 * s);
    windows(ctx, x - 5 * s, y - 96 * s, 1, 2, lit);
    // Sails
    const hubX = x, hubY = y - 122 * s, ang = t * 0.55;
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 4 * s;
    for (let i = 0; i < 4; i++) {
      const a = ang + i * Math.PI / 2;
      const ex = hubX + Math.cos(a) * 62 * s, ey = hubY + Math.sin(a) * 62 * s;
      ctx.beginPath(); ctx.moveTo(hubX, hubY); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = 'rgba(250,244,226,0.92)';
      const px = -Math.sin(a), py = Math.cos(a);
      ctx.beginPath();
      ctx.moveTo(hubX + Math.cos(a) * 14 * s, hubY + Math.sin(a) * 14 * s);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + px * 17 * s, ey + py * 17 * s);
      ctx.lineTo(hubX + Math.cos(a) * 14 * s + px * 17 * s, hubY + Math.sin(a) * 14 * s + py * 17 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.arc(hubX, hubY, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'lighthouse') {
    groundShadow(ctx, x, y + 4, 40 * s, 13 * s);
    for (let i = 0; i < 6; i++) {
      const wBot = 30 - i * 2.4, wTop = 30 - (i + 1) * 2.4;
      const yBot = y - i * 30 * s, yTop = y - (i + 1) * 30 * s;
      ctx.fillStyle = i % 2 ? '#f4ead8' : '#d84f3d';
      ctx.beginPath();
      ctx.moveTo(x - wBot * s, yBot); ctx.lineTo(x - wTop * s, yTop);
      ctx.lineTo(x + wTop * s, yTop); ctx.lineTo(x + wBot * s, yBot);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(90,40,30,0.18)';
      ctx.beginPath();
      ctx.moveTo(x + wBot * 0.35 * s, yBot); ctx.lineTo(x + wTop * 0.35 * s, yTop);
      ctx.lineTo(x + wTop * s, yTop); ctx.lineTo(x + wBot * s, yBot);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#31445c';
    ctx.fillRect(x - 19 * s, y - 196 * s, 38 * s, 8 * s);
    ctx.fillStyle = lit ? '#ffe9a8' : '#bfe3f2';
    ctx.fillRect(x - 12 * s, y - 218 * s, 24 * s, 22 * s);
    roofPrism(ctx, x, y - 218 * s, 36 * s, 24 * s, '#31445c');
    if (lit) {
      const beam = Math.sin(t * 0.7) * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(x, y - 207 * s);
      ctx.lineTo(x + Math.cos(beam) * 340 * s, y - 207 * s + Math.sin(beam) * 120 * s - 40 * s);
      ctx.lineTo(x + Math.cos(beam) * 340 * s, y - 207 * s + Math.sin(beam) * 120 * s + 40 * s);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#5a3d28'; ctx.fillRect(x - 7 * s, y - 28 * s, 14 * s, 28 * s);
  } else if (kind === 'castle') {
    groundShadow(ctx, x, y + 6, 86 * s, 24 * s);
    prism(ctx, x - 58 * s, y, 40 * s, 118 * s, 26 * s, '#9aa3b5', '#7c8699', '#b6bece');
    prism(ctx, x + 58 * s, y, 40 * s, 118 * s, 26 * s, '#9aa3b5', '#7c8699', '#b6bece');
    prism(ctx, x, y, 92 * s, 150 * s, 34 * s, '#aab3c4', '#8a94a9', '#c2c9d8');
    for (const dx of [-58, 0, 58]) {
      const topY = y - (dx === 0 ? 150 : 118) * s;
      ctx.fillStyle = '#6e788e';
      for (let i = -2; i <= 2; i++) ctx.fillRect(x + dx * s + i * 15 * s - 5 * s, topY - 12 * s, 10 * s, 12 * s);
      roofPrism(ctx, x + dx * s, topY - 10 * s, dx === 0 ? 56 : 44, (dx === 0 ? 52 : 42) * s, '#c2502e');
      // Ember banner
      ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 2.4 * s;
      const poleTop = topY - (dx === 0 ? 66 : 56) * s;
      ctx.beginPath(); ctx.moveTo(x + dx * s, topY - 8 * s); ctx.lineTo(x + dx * s, poleTop); ctx.stroke();
      ctx.fillStyle = '#e0642e';
      const wave = Math.sin(t * 3 + dx) * 3 * s;
      ctx.beginPath();
      ctx.moveTo(x + dx * s, poleTop);
      ctx.quadraticCurveTo(x + dx * s + 16 * s, poleTop + 4 * s + wave, x + dx * s + 30 * s, poleTop + 8 * s + wave);
      ctx.quadraticCurveTo(x + dx * s + 16 * s, poleTop + 12 * s + wave, x + dx * s, poleTop + 16 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#3d2c1e';
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y); ctx.lineTo(x - 16 * s, y - 34 * s);
    ctx.quadraticCurveTo(x, y - 52 * s, x + 16 * s, y - 34 * s);
    ctx.lineTo(x + 16 * s, y); ctx.closePath(); ctx.fill();
    windows(ctx, x - 34 * s, y - 128 * s, 5, 3, lit);
  } else if (kind === 'observatory') {
    groundShadow(ctx, x, y + 5, 62 * s, 18 * s);
    prism(ctx, x, y, 96 * s, 62 * s, 40 * s, '#3c4257', '#2c3145', '#4d546e');
    ctx.fillStyle = '#232838';
    ctx.beginPath();
    ctx.ellipse(x + 6 * s, y - 62 * s, 52 * s, 44 * s, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,200,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - 12 * s, y - 82 * s, 22 * s, 15 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Telescope slit and barrel
    ctx.save();
    ctx.translate(x + 18 * s, y - 96 * s);
    ctx.rotate(-0.62);
    ctx.fillStyle = '#c8a24a';
    ctx.fillRect(0, -6 * s, 74 * s, 12 * s);
    ctx.fillStyle = '#8a6d2a';
    ctx.fillRect(62 * s, -8 * s, 14 * s, 16 * s);
    ctx.restore();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x + 6 * s, y - 112 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    windows(ctx, x - 36 * s, y - 48 * s, 5, 2, true);
    ctx.fillStyle = '#1d2233'; ctx.fillRect(x - 8 * s, y - 30 * s, 16 * s, 30 * s);
  } else if (kind === 'harbor') {
    // Quay, crane and moored boats are drawn by the renderer; here the
    // coral-roofed harbour hall anchors the place.
    drawHouse(ctx, x - 52 * s, y - 30 * s, 1.3 * s, '#f2e3ce', '#e2705a', lit, 1);
    drawHouse(ctx, x + 40 * s, y - 38 * s, 1.1 * s, '#f6ecd9', '#d95f4b', lit, 2);
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(x - 4 * s, y - 96 * s, 7 * s, 96 * s);
    ctx.save();
    ctx.translate(x, y - 96 * s); ctx.rotate(0.5 + Math.sin(t * 0.4) * 0.04);
    ctx.fillRect(0, -3 * s, 78 * s, 6 * s);
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,45,30,0.7)'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(x + 66 * s, y - 132 * s); ctx.lineTo(x + 66 * s, y - 84 * s); ctx.stroke();
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(x + 54 * s, y - 84 * s, 24 * s, 18 * s);
  } else if (kind === 'village') {
    drawHouse(ctx, x - 62 * s, y + 8 * s, 1.1 * s, '#f0e2c8', '#b5533c', lit, 0);
    drawHouse(ctx, x + 58 * s, y + 2 * s, 1.0 * s, '#e9dcc0', '#7d9b57', lit, 3);
    drawHouse(ctx, x - 6 * s, y - 34 * s, 1.3 * s, '#f6ecd4', '#c25e3a', lit, 6);
    // Guild signpost with a parcel
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 2 * s, y - 64 * s, 5 * s, 64 * s);
    ctx.fillStyle = '#8a5a34'; roundRect(ctx, x - 26 * s, y - 78 * s, 52 * s, 20 * s, 4 * s); ctx.fill();
    ctx.fillStyle = '#f7ead0';
    ctx.font = `bold ${12 * s}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('COURIERS', x, y - 64 * s);
  }
}
