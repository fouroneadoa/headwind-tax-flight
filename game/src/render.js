// HEADWIND TAX renderer — Canvas 2D, no assets, everything drawn in code.
// One consistent world: dawn over the Cửu Long Dawn Delta. Sun low on the LEFT,
// every shadow falls to the RIGHT, hand-hatched grain over emerald terraces,
// an S-river catching the light, mist on the far layer, the monsoon wall
// eating the world from behind-left. Three layers of air are drawn INTO the
// world as wind ribbons with their prices pinned on them.

import { TIERS, fmtTime, SCOPE_LINE } from './data.js';

export const W = 1280, H = 800;
export const HORIZON = 336;

// Deterministic seeded rng so screenshots and replays are byte-stable.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, s, x, y, size, color, align = 'left', weight = 800, font = 'system-ui, "Noto Sans", sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function shadowText(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,24,28,.65)';
  ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  text(ctx, s, x, y, size, color, align, weight);
  ctx.restore();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(13,32,38,.78)', stroke = 'rgba(255,214,150,.35)') {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
}

// ---------------------------------------------------------------- sky & light
export function drawSky(ctx, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  g.addColorStop(0, '#7fb6c9');
  g.addColorStop(0.42, '#c9d9b8');
  g.addColorStop(0.72, '#f6cf8e');
  g.addColorStop(1, '#ffb26b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 60);

  // Low sun, left of centre: the one light source for the whole frame.
  const sx = 668, sy = HORIZON - 30;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 330);
  glow.addColorStop(0, 'rgba(255,236,180,.95)');
  glow.addColorStop(0.18, 'rgba(255,205,120,.55)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 340, sy - 340, 680, 680);
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3cf'; ctx.fill();
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,170,80,.8)'; ctx.lineWidth = 3; ctx.stroke();

  // Dawn cloud shelves, warm-lit from below-left, hatched undersides.
  const R = rng(41);
  for (let i = 0; i < 9; i++) {
    const cx = 120 + R() * 1080, cy = 46 + R() * 190, cw = 130 + R() * 260;
    if (cx < 400 && cy > 120) continue; // keep the storm's corner clear
    cloudPuff(ctx, cx, cy, cw, 'rgba(255,240,214,.75)', 'rgba(214,150,110,.35)', R);
  }
  // Distant birds over the river bend.
  ctx.strokeStyle = 'rgba(40,60,66,.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const birds = [[838, 150], [884, 132], [928, 158], [796, 176], [972, 138]];
  for (const [bx, by] of birds) {
    const f = Math.sin(t * 3 + bx) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + f); ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 5, bx + 11, by + f);
    ctx.stroke();
  }
}

function cloudPuff(ctx, cx, cy, cw, top, under, R) {
  ctx.fillStyle = under;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + (R() - 0.5) * cw * 0.7, cy + 8 + R() * 8, cw * (0.22 + R() * 0.16), 13 + R() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = top;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + (R() - 0.5) * cw * 0.72, cy - R() * 10, cw * (0.2 + R() * 0.17), 15 + R() * 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ------------------------------------------------------------------- terrain
// Three depth layers: misty far terraces, mid fields with the S-river,
// near dike foreground. Converging dike lines run to one vanishing point.
export function drawTerrain(ctx, progress = 0.38, opts = {}) {
  const vx = 800, vy = HORIZON;
  const base = ctx.createLinearGradient(0, HORIZON, 0, H);
  base.addColorStop(0, '#8fbf7a');
  base.addColorStop(0.35, '#4f9e63');
  base.addColorStop(1, '#256b45');
  ctx.fillStyle = base;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Far terrace hills, left and right of the river mouth, mist-washed.
  terraceHill(ctx, -60, HORIZON + 6, 560, 120, '#6fae72', '#4c8a58');
  terraceHill(ctx, 900, HORIZON + 4, 460, 96, '#79b578', '#548f5c');

  // Field bands in perspective, alternating emerald / jade / young-rice gold.
  const shades = ['#57a866', '#3f9457', '#74bb6d', '#2f7f4c', '#8fc46a', '#478f52'];
  const rows = 9;
  for (let i = 0; i < rows; i++) {
    const p0 = i / rows, p1 = (i + 1) / rows;
    const y0 = HORIZON + Math.pow(p0, 1.7) * (H - HORIZON);
    const y1 = HORIZON + Math.pow(p1, 1.7) * (H - HORIZON);
    ctx.fillStyle = shades[(i + Math.floor(progress * 9)) % shades.length];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, y0, W, y1 - y0 + 1);
    ctx.globalAlpha = 1;
    // Terrace lip highlight on each band, lit from the left.
    ctx.fillStyle = 'rgba(255,226,160,.35)';
    ctx.fillRect(0, y0, W, Math.max(1.5, (y1 - y0) * 0.09));
  }
  // Converging dike lines to the vanishing point.
  ctx.lineCap = 'round';
  for (let i = -7; i <= 7; i++) {
    const bx = vx + i * 235;
    ctx.strokeStyle = i % 2 ? 'rgba(24,74,44,.55)' : 'rgba(255,230,170,.28)';
    ctx.lineWidth = i % 2 ? 5 : 2.5;
    ctx.beginPath(); ctx.moveTo(vx + i * 26, vy + 4); ctx.lineTo(bx, H); ctx.stroke();
  }
  // Hand-hatched texture strokes following the perspective.
  const R = rng(7);
  ctx.strokeStyle = 'rgba(18,64,38,.28)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 260; i++) {
    const p = Math.pow(R(), 0.6);
    const y = HORIZON + p * (H - HORIZON);
    const x = R() * W, len = 8 + p * 42;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + len * 0.16); ctx.stroke();
  }

  // Patchwork plots: gold stubble, lotus pink, deep jade — the delta's quilt.
  const Rp = rng(13);
  const patchCols = ['rgba(232,197,106,.5)', 'rgba(240,170,180,.42)', 'rgba(24,110,80,.5)', 'rgba(150,205,110,.5)'];
  for (let i = 0; i < 34; i++) {
    const p = 0.08 + Math.pow(Rp(), 1.3) * 0.85;
    const y = HORIZON + p * (H - HORIZON);
    const x = Rp() * W;
    const w = 40 + p * 190, h = 7 + p * 34;
    if (Math.abs(x - (742 - p * 90)) < 80) continue;
    ctx.fillStyle = patchCols[i % patchCols.length];
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w, y + h * 0.24);
    ctx.lineTo(x + w * 0.92, y + h); ctx.lineTo(x - w * 0.08, y + h * 0.76);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,236,190,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  }

  drawRiver(ctx);
  drawVillage(ctx, progress);
  if (!opts.noStrip) drawStrip(ctx, opts.stripGlow ?? 1);

  // Mist sheets on the far layer only — depth, not fog over everything.
  for (const [my, mh, a] of [[HORIZON + 16, 26, 0.34], [HORIZON + 58, 20, 0.2], [HORIZON + 112, 16, 0.12]]) {
    const mg = ctx.createLinearGradient(0, my - mh, 0, my + mh);
    mg.addColorStop(0, 'rgba(255,244,220,0)');
    mg.addColorStop(0.5, `rgba(255,244,220,${a})`);
    mg.addColorStop(1, 'rgba(255,244,220,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, my - mh, W, mh * 2);
  }
}

function terraceHill(ctx, x, yBase, w, h, light, dark) {
  for (let i = 0; i < 5; i++) {
    const yy = yBase - i * (h / 5);
    const inset = i * w * 0.07;
    ctx.beginPath();
    ctx.moveTo(x + inset, yy);
    ctx.quadraticCurveTo(x + w / 2, yy - h * 0.34, x + w - inset, yy);
    ctx.lineTo(x + w - inset, yy + h / 5 + 2);
    ctx.lineTo(x + inset, yy + h / 5 + 2);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? dark : light;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,170,.4)'; ctx.lineWidth = 2; ctx.stroke();
  }
}

// The S-river: one reflective ribbon from the horizon to the foreground.
export function drawRiver(ctx) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(742, HORIZON + 2);
    ctx.bezierCurveTo(700, 430, 920, 470, 880, 560);
    ctx.bezierCurveTo(845, 640, 620, 660, 600, H + 10);
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,70,60,.55)'; ctx.lineWidth = 96; path(); ctx.stroke();
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#ffd9a0');
  g.addColorStop(0.3, '#7fc4b8');
  g.addColorStop(1, '#2e7f86');
  ctx.strokeStyle = g; ctx.lineWidth = 78; path(); ctx.stroke();
  // Sun glints: short warm dashes down the left bank side of the water.
  const R = rng(19);
  ctx.strokeStyle = 'rgba(255,240,200,.85)';
  for (let i = 0; i < 46; i++) {
    const p = R();
    const y = HORIZON + 14 + p * (H - HORIZON - 30);
    const cx = 742 + Math.sin(p * 5.2) * 95 - p * 90;
    const len = 10 + p * 46;
    ctx.lineWidth = 1.6 + p * 2.6;
    ctx.beginPath(); ctx.moveTo(cx - len / 2 + (R() - 0.5) * 30, y); ctx.lineTo(cx + len / 2, y); ctx.stroke();
  }
  // Sampans with long shadows thrown right.
  for (const [bx, by, s] of [[806, 512, 1], [700, 636, 1.5], [884, 452, 0.7]]) {
    ctx.fillStyle = 'rgba(16,50,40,.35)';
    ctx.beginPath(); ctx.ellipse(bx + 26 * s, by + 7 * s, 30 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d3b26';
    ctx.beginPath();
    ctx.moveTo(bx - 26 * s, by); ctx.quadraticCurveTo(bx, by + 11 * s, bx + 28 * s, by - 3 * s);
    ctx.quadraticCurveTo(bx, by + 3 * s, bx - 26 * s, by);
    ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath(); ctx.moveTo(bx - 4 * s, by - 2 * s); ctx.lineTo(bx + 12 * s, by - 2 * s); ctx.lineTo(bx + 3 * s, by - 15 * s); ctx.closePath(); ctx.fill();
  }
}

function drawVillage(ctx, progress) {
  const R = rng(23);
  const spots = [];
  for (let i = 0; i < 26; i++) {
    const p = 0.12 + Math.pow(R(), 1.4) * 0.8;
    const y = HORIZON + p * (H - HORIZON);
    const x = 60 + R() * 1160;
    if (Math.abs(x - (742 - p * 90)) < 90) continue; // not in the river
    spots.push([x, y, 0.35 + p * 1.5]);
  }
  for (const [x, y, s] of spots) {
    // Long dawn shadow to the right, then the tree / house itself.
    ctx.fillStyle = 'rgba(14,52,34,.38)';
    ctx.beginPath(); ctx.ellipse(x + 34 * s, y + 4 * s, 36 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (s > 0.9 && R() > 0.45) {
      ctx.fillStyle = '#f2e3c2'; ctx.fillRect(x - 13 * s, y - 15 * s, 26 * s, 15 * s);
      ctx.fillStyle = '#b5502f';
      ctx.beginPath(); ctx.moveTo(x - 17 * s, y - 15 * s); ctx.lineTo(x, y - 27 * s); ctx.lineTo(x + 17 * s, y - 15 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 4 * s, y - 10 * s, 7 * s, 7 * s); // lit window
    } else {
      ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 3.4 * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2 * s, y - 18 * s); ctx.stroke();
      const tg = ctx.createRadialGradient(x - 8 * s, y - 30 * s, 2, x, y - 24 * s, 22 * s);
      tg.addColorStop(0, '#7fbf62'); tg.addColorStop(1, '#2c6e3e');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(x, y - 26 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 13 * s, y - 18 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 13 * s, y - 19 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Sa Đéc Strip ahead-right: runway trapezoid, threshold lights, Dr. Lan waiting.
export function drawStrip(ctx, glow = 1) {
  const tx = 1010, ty = HORIZON + 44;      // far threshold
  const bx = 1150, by = 640;               // near end, foreground right
  ctx.fillStyle = 'rgba(14,52,34,.4)';
  ctx.beginPath();
  ctx.moveTo(tx - 26, ty + 8); ctx.lineTo(bx - 66, by + 14); ctx.lineTo(bx + 120, by + 14); ctx.lineTo(tx + 60, ty + 8);
  ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, ty, 0, by);
  g.addColorStop(0, '#8a7a63'); g.addColorStop(1, '#5d5142');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(tx - 34, ty); ctx.lineTo(tx + 34, ty); ctx.lineTo(bx + 86, by); ctx.lineTo(bx - 86, by);
  ctx.closePath(); ctx.fill();
  // Centreline dashes in perspective.
  ctx.fillStyle = 'rgba(255,246,220,.92)';
  for (let i = 0; i < 6; i++) {
    const p = i / 6, p2 = p + 0.07;
    const y1 = ty + Math.pow(p, 1.6) * (by - ty), y2 = ty + Math.pow(p2, 1.6) * (by - ty);
    const cx1 = tx + (bx - tx) * p, cx2 = tx + (bx - tx) * p2;
    const w1 = 2 + p * 9, w2 = 2 + p2 * 9;
    ctx.beginPath();
    ctx.moveTo(cx1 - w1, y1); ctx.lineTo(cx1 + w1, y1); ctx.lineTo(cx2 + w2, y2); ctx.lineTo(cx2 - w2, y2);
    ctx.closePath(); ctx.fill();
  }
  // Threshold + edge lights, lit.
  for (let i = 0; i <= 8; i++) {
    const p = i / 8;
    const y = ty + Math.pow(p, 1.6) * (by - ty);
    const cx = tx + (bx - tx) * p;
    const half = 34 + p * 52;
    for (const sgn of [-1, 1]) {
      const lx = cx + sgn * half;
      const lg = ctx.createRadialGradient(lx, y, 0, lx, y, 13 * glow);
      lg.addColorStop(0, 'rgba(255,230,150,.95)');
      lg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, y, 13 * glow, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(lx, y, 2.4 + p * 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Windsleeve + the little clinic tent where Dr. Lan waits.
  ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(918, 492); ctx.lineTo(918, 438); ctx.stroke();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.moveTo(918, 438); ctx.lineTo(958, 446); ctx.lineTo(918, 456); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6efe0';
  ctx.beginPath(); ctx.moveTo(918, 540); ctx.lineTo(956, 500); ctx.lineTo(994, 540); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c93b2e';
  ctx.fillRect(951, 514, 10, 24); ctx.fillRect(944, 521, 24, 9);
  figure(ctx, 900, 556, 1.15, '#f2f2f2', '#c93b2e'); // Dr. Lan, white coat
  nameTag(ctx, 'DR. LAN WAITS · SA ĐÉC STRIP', 1002, 420, '#ffe9a8');
}

export function figure(ctx, x, y, s, coat, accent, wave = 0) {
  ctx.fillStyle = 'rgba(14,52,34,.4)';
  ctx.beginPath(); ctx.ellipse(x + 16 * s, y + 2, 18 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33302c'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x - 5 * s, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 5 * s, y); ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 14 * s); ctx.lineTo(x - 6 * s, y - 36 * s);
  ctx.lineTo(x + 6 * s, y - 36 * s); ctx.lineTo(x + 8 * s, y - 14 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = coat; ctx.lineWidth = 4.6 * s;
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 33 * s); ctx.lineTo(x - 14 * s, y - 20 * s); ctx.stroke();
  const wy = wave ? Math.sin(wave) * 5 * s : 0;
  ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 33 * s); ctx.lineTo(x + 15 * s, y - 44 * s + wy); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(x, y - 42 * s, 6.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(x, y - 45 * s, 6.6 * s, Math.PI, Math.PI * 2); ctx.fill();
}

export function nameTag(ctx, s, x, y, color = '#fff3cf', align = 'center') {
  ctx.font = '800 15px system-ui, "Noto Sans", sans-serif';
  const w = ctx.measureText(s).width + 22;
  const x0 = align === 'center' ? x - w / 2 : x;
  rr(ctx, x0, y - 14, w, 28, 14);
  ctx.fillStyle = 'rgba(13,32,38,.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, s, x0 + w / 2, y + 1, 15, color, 'center');
}

// ------------------------------------------------------------- monsoon wall
// The antagonist ACTS: a black rain wall advancing from behind-left,
// swallowing dikes and fields, its distance pinned on its face.
export function drawStorm(ctx, stormKm, t = 0, reach = 1) {
  const edge = 300 * reach; // how far into frame the wall has eaten
  const R = rng(31);
  // Rain curtain body.
  const g = ctx.createLinearGradient(0, 0, edge + 190, 0);
  g.addColorStop(0, 'rgba(16,26,38,.96)');
  g.addColorStop(0.62, 'rgba(28,42,58,.9)');
  g.addColorStop(1, 'rgba(40,58,74,.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(edge * 0.55, -10);
  for (let y = 0; y <= H; y += 46) {
    ctx.lineTo(edge + Math.sin(y * 0.012 + t * 0.7) * 34 + R() * 22, y);
  }
  ctx.lineTo(-10, H + 10);
  ctx.closePath(); ctx.fill();
  // Towering cloud heads with warm dawn rim on their right edges.
  for (let i = 0; i < 12; i++) {
    const cx = -30 + R() * edge * 0.95;
    const cy = 30 + R() * 300;
    const r = 52 + R() * 86;
    const cg = ctx.createRadialGradient(cx + r * 0.45, cy - r * 0.2, 6, cx, cy, r);
    cg.addColorStop(0, '#46586c');
    cg.addColorStop(0.55, '#26364a');
    cg.addColorStop(1, 'rgba(18,28,42,.92)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r - 2, -0.9, 0.75); ctx.stroke();
  }
  // Rain streaks slanting with the wind, denser near the wall.
  ctx.strokeStyle = 'rgba(190,220,235,.5)'; ctx.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = R() * (edge + 150), y = R() * H, len = 16 + R() * 30;
    ctx.lineWidth = 1 + R() * 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.34, y + len); ctx.stroke();
  }
  // A swallowed dike + drowned field lights fading inside the rain.
  ctx.strokeStyle = 'rgba(150,190,170,.35)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 618); ctx.quadraticCurveTo(140, 586, edge + 60, 640); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = 'rgba(255,220,150,.5)';
    ctx.beginPath(); ctx.arc(30 + R() * edge * 0.8, 520 + R() * 150, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Distance pinned on the wall's face.
  const tagX = Math.max(132, edge * 0.52), tagY = 252;
  panel(ctx, tagX - 118, tagY - 40, 236, 80, 'rgba(10,20,30,.82)', 'rgba(255,150,90,.65)');
  text(ctx, 'MONSOON WALL', tagX, tagY - 20, 17, '#ffb98a', 'center');
  if (stormKm > 0) {
    text(ctx, stormKm.toFixed(1) + ' KM BEHIND', tagX, tagY + 6, 25, '#ffffff', 'center', 900);
    text(ctx, 'closing at 88 kt ▸', tagX, tagY + 28, 14, '#bcd6e2', 'center', 700);
  } else {
    text(ctx, 'HELD AT THE DIKE', tagX, tagY + 6, 23, '#ffffff', 'center', 900);
    text(ctx, 'beaten by 0:42', tagX, tagY + 28, 14, '#b8ffd2', 'center', 700);
  }
}

// ------------------------------------------------------------- wind ribbons
// The priced decision, drawn into the world: three layers of air, arrows
// showing which way each layer pushes, price pinned on the ribbon itself.
export const RIBBON_Y = [470, 372, 196]; // LOW, MID, HIGH screen heights

export function drawRibbons(ctx, activeTier, t = 0) {
  // Draw HIGH first so the active lower ribbons sit on top.
  for (const i of [2, 1, 0]) {
    const tier = TIERS[i];
    const y = RIBBON_Y[i];
    const active = i === activeTier;
    const dir = tier.windKt >= 0 ? 1 : -1;
    // Translucent wash of air.
    const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, hexA(tier.ribbon, active ? 0.3 : 0.15));
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 30, W, 60);
    // Streamlines with chevrons flowing the way the wind pushes.
    const speed = Math.abs(tier.windKt) * 7;
    for (let row = -1; row <= 1; row++) {
      const yy = y + row * 17;
      ctx.strokeStyle = hexA(tier.ribbon, active ? 0.85 : 0.45);
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const wy = yy + Math.sin(x * 0.008 + t * (1 + i * 0.4) + row * 2.1) * 5;
        x === 0 ? ctx.moveTo(x, wy) : ctx.lineTo(x, wy);
      }
      ctx.stroke();
      const n = 7;
      for (let k = 0; k < n; k++) {
        let x = ((k / n) * W + dir * ((t * speed) % (W / n)) + W) % W;
        if (x < 330 && i !== 2) continue; // keep the storm's face readable
        chevron(ctx, x, yy + Math.sin(x * 0.008 + t + row * 2.1) * 5, dir, active ? 13 : 10,
          hexA(tier.ribbon, active ? 0.95 : 0.55));
      }
    }
    if (active) {
      ctx.strokeStyle = hexA(tier.ribbon, 0.9); ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(0, y - 32); ctx.lineTo(W, y - 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y + 32); ctx.lineTo(W, y + 32); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Price tags pinned on each ribbon, right side, clear of the strip label.
  for (let i = 0; i < 3; i++) {
    const tier = TIERS[i];
    const y = RIBBON_Y[i];
    const active = i === activeTier;
    const wind = (tier.windKt >= 0 ? '+' : '−') + Math.abs(tier.windKt) + 'KT';
    const line1 = `${i + 1} · ${tier.key} ${tier.altFt}FT  ${wind}  ${fmtTime(tier.timeS)}`;
    ctx.font = '900 19px system-ui, "Noto Sans", sans-serif';
    const w = Math.max(ctx.measureText(line1).width, 252) + 30;
    const x = W - w - 18;
    panel(ctx, x, y - 31, w, 62,
      active ? 'rgba(13,32,38,.92)' : 'rgba(13,32,38,.66)',
      active ? tier.ribbon : 'rgba(255,255,255,.28)');
    if (active) { ctx.fillStyle = tier.ribbon; rr(ctx, x, y - 31, 8, 62, 4); ctx.fill(); }
    text(ctx, line1, x + w / 2 + 4, y - 13, 19, active ? '#ffffff' : '#dfe9e4', 'center', 900);
    text(ctx, tier.price, x + w / 2 + 4, y + 13, 13.5, tier.ribbon, 'center', 800);
  }
}

function chevron(ctx, x, y, dir, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - dir * s * 0.6, y - s * 0.62);
  ctx.lineTo(x + dir * s * 0.6, y);
  ctx.lineTo(x - dir * s * 0.6, y + s * 0.62);
  ctx.stroke();
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// -------------------------------------------------------------------- plane
// Mai's CO-1 "Cò Trắng", chase view from behind-above-left: hero of the frame,
// cream-and-red livery, cargo pod of medicine crates under the belly, sun
// rim on the left edges, shadow side to the right.
export function drawPlane(ctx, cx, cy, s = 1, bank = 0, t = 0, opts = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  ctx.scale(s, s);
  const R = rng(53);

  // Ground shadow, thrown right by the low left sun.
  if (opts.shadow !== false) {
    ctx.save();
    ctx.rotate(-bank);
    ctx.fillStyle = 'rgba(12,46,32,.20)';
    ctx.beginPath(); ctx.ellipse(165, 172, 280, 34, 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(12,46,32,.16)';
    ctx.beginPath(); ctx.ellipse(165, 172, 190, 24, 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Far (left) wing, then fuselage, then near (right) wing over it.
  wing(ctx, -1, t);
  fuselage(ctx, t, opts);
  wing(ctx, 1, t);
  // Propeller blur disc at the nose (ahead, up-right in chase view).
  const noseX = 118, noseY = -88;
  const pg = ctx.createRadialGradient(noseX, noseY, 4, noseX, noseY, 74);
  pg.addColorStop(0, 'rgba(255,244,214,.06)');
  pg.addColorStop(0.78, 'rgba(255,244,214,.20)');
  pg.addColorStop(0.94, 'rgba(120,90,60,.30)');
  pg.addColorStop(1, 'rgba(120,90,60,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.ellipse(noseX, noseY, 30, 76, 0.32, 0, Math.PI * 2); ctx.fill();
  tail(ctx, t);

  // Fixed gear with spats, wheels turning.
  for (const gx of [-52, 58]) {
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(gx * 0.55, 62); ctx.lineTo(gx, 122); ctx.stroke();
    ctx.fillStyle = '#c93b2e';
    ctx.beginPath(); ctx.ellipse(gx, 128, 17, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26221e';
    ctx.beginPath(); ctx.ellipse(gx, 138, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc2';
    ctx.beginPath(); ctx.arc(gx, 138, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Wing struts down to the cargo pod.
  ctx.strokeStyle = '#7a4a30'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-128, -6); ctx.lineTo(-34, 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(150, 2); ctx.lineTo(44, 70); ctx.stroke();

  // Cargo pod: medicine crates strapped under the belly, red-cross lids.
  const shake = opts.cargoShake ? Math.sin(t * 31) * 3.2 : 0;
  ctx.save(); ctx.translate(shake, Math.abs(shake) * 0.5);
  const cg = ctx.createLinearGradient(-58, 52, 66, 118);
  cg.addColorStop(0, '#a9743f'); cg.addColorStop(0.5, '#8a5a30'); cg.addColorStop(1, '#68421f');
  rr(ctx, -58, 54, 124, 58, 10); ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,12,.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(46,28,12,.55)'; ctx.lineWidth = 2;
  for (const px of [-18, 24]) { ctx.beginPath(); ctx.moveTo(px, 56); ctx.lineTo(px, 110); ctx.stroke(); }
  ctx.fillStyle = '#3c2c1c';
  ctx.fillRect(-58, 76, 124, 7); // strap
  ctx.fillStyle = '#f6efe0';
  rr(ctx, -44, 60, 30, 30, 4); ctx.fill();
  ctx.fillStyle = '#c93b2e';
  ctx.fillRect(-33, 64, 8, 22); ctx.fillRect(-40, 71, 22, 8);
  text(ctx, 'MEDICINE', 26, 98, 13, '#ffe9c9', 'center', 900);
  if (opts.cargoShake) {
    ctx.strokeStyle = 'rgba(255,120,70,.9)'; ctx.lineWidth = 3;
    for (const [mx, my] of [[-72, 62], [80, 66], [-70, 100], [78, 102]]) {
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + (mx < 0 ? -13 : 13), my - 7); ctx.stroke();
    }
  }
  ctx.restore();

  ctx.restore();
}

function wing(ctx, side, t) {
  // side -1: far wing reaching left; +1: near wing reaching right (longer).
  const tipX = side < 0 ? -302 : 336;
  const tipY = side < 0 ? -88 : -58;
  const rootTopX = side < 0 ? -18 : 26;
  const g = ctx.createLinearGradient(side < 0 ? tipX : 0, tipY, side < 0 ? 0 : tipX, 30);
  g.addColorStop(0, side < 0 ? '#d84a35' : '#e85a3c');
  g.addColorStop(0.55, '#f3e3c2');
  g.addColorStop(1, '#e5cf9f');
  ctx.beginPath();
  ctx.moveTo(rootTopX, -52);
  ctx.quadraticCurveTo(side * 170, -74 + (side > 0 ? 12 : 0), tipX, tipY);
  ctx.quadraticCurveTo(tipX + side * 16, tipY + 22, tipX - side * 6, tipY + 34);
  ctx.quadraticCurveTo(side * 165, 6, side * 30, 26);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,24,.55)'; ctx.lineWidth = 2.4; ctx.stroke();
  // Red tip band + registration letters on the near wing.
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#c93b2e';
  ctx.fillRect(side < 0 ? tipX - 6 : tipX - 74, tipY - 26, 80, 96);
  ctx.fillStyle = 'rgba(255,214,150,.85)';
  ctx.fillRect(side < 0 ? tipX + 70 : tipX - 82, tipY - 26, 7, 96);
  // Panel lines + rivet rows, hand-drawn wobble.
  ctx.strokeStyle = 'rgba(120,80,44,.4)'; ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const px = side * (52 + i * 58);
    ctx.beginPath(); ctx.moveTo(px, -62 + i * 3); ctx.lineTo(px + side * 8, 22); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90,50,26,.5)';
  const R = rng(side < 0 ? 61 : 67);
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.arc(side * (44 + R() * 240), -44 + R() * 52, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sun rim along the leading edge (left light).
  ctx.strokeStyle = 'rgba(255,236,190,.9)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rootTopX, -52);
  ctx.quadraticCurveTo(side * 170, -74 + (side > 0 ? 12 : 0), tipX, tipY);
  ctx.stroke();
  ctx.restore();
  if (side > 0) {
    ctx.save();
    ctx.translate(196, -16); ctx.rotate(0.045);
    text(ctx, 'VN-HT1', 0, 0, 27, '#8a3b26', 'center', 900);
    ctx.restore();
  }
}

function fuselage(ctx, t, opts) {
  // Tapered body from tail (near camera, lower-left) to nose (ahead, up-right).
  const g = ctx.createLinearGradient(-70, -70, 90, 80);
  g.addColorStop(0, '#fff2d8');
  g.addColorStop(0.45, '#f3dfba');
  g.addColorStop(0.8, '#d9b983');
  g.addColorStop(1, '#b98f56');
  ctx.beginPath();
  ctx.moveTo(-84, 44);                       // tail cone bottom
  ctx.quadraticCurveTo(-96, -6, -52, -38);   // tail cone top
  ctx.quadraticCurveTo(6, -76, 66, -84);     // spine to cowling
  ctx.quadraticCurveTo(126, -88, 132, -62);  // nose
  ctx.quadraticCurveTo(128, -28, 84, -6);    // chin
  ctx.quadraticCurveTo(40, 44, -6, 62);      // belly
  ctx.quadraticCurveTo(-52, 70, -84, 44);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(90,52,26,.6)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.save(); ctx.clip();
  // Red cheatline sweeping the flank.
  ctx.fillStyle = '#c93b2e';
  ctx.beginPath();
  ctx.moveTo(-92, 22);
  ctx.quadraticCurveTo(10, -16, 134, -44);
  ctx.lineTo(134, -24);
  ctx.quadraticCurveTo(10, 8, -92, 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,150,.9)';
  ctx.beginPath();
  ctx.moveTo(-92, 16);
  ctx.quadraticCurveTo(10, -22, 134, -50);
  ctx.lineTo(134, -45);
  ctx.quadraticCurveTo(10, -17, -92, 21);
  ctx.closePath(); ctx.fill();
  // Exhaust stain + panel seams.
  ctx.fillStyle = 'rgba(70,52,40,.35)';
  ctx.beginPath(); ctx.ellipse(96, -14, 30, 9, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,44,.45)'; ctx.lineWidth = 1.8;
  for (const px of [-38, 8, 52, 92]) {
    ctx.beginPath(); ctx.moveTo(px, -80); ctx.quadraticCurveTo(px + 10, 0, px - 4, 66); ctx.stroke();
  }
  ctx.restore();

  // Canopy: glass dome, Mai inside with helmet + fluttering scarf.
  const cg = ctx.createLinearGradient(-40, -96, 40, -40);
  cg.addColorStop(0, 'rgba(210,240,248,.95)');
  cg.addColorStop(0.5, 'rgba(110,180,205,.85)');
  cg.addColorStop(1, 'rgba(52,110,140,.9)');
  ctx.beginPath();
  ctx.moveTo(-44, -44);
  ctx.quadraticCurveTo(-38, -96, 4, -100);
  ctx.quadraticCurveTo(46, -98, 48, -52);
  ctx.quadraticCurveTo(4, -36, -44, -44);
  ctx.closePath();
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = 'rgba(40,70,90,.8)'; ctx.lineWidth = 3; ctx.stroke();
  // Mai: helmet, face in profile looking ahead-right, scarf streaming left.
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(8, -72, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c93b2e';
  ctx.beginPath(); ctx.arc(5, -76, 14.5, Math.PI * 0.85, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#f6efe0';
  ctx.beginPath(); ctx.arc(5, -76, 14.5, Math.PI * 1.25, Math.PI * 1.62); ctx.fill();
  ctx.strokeStyle = '#33302c'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(8, -74); ctx.lineTo(21, -73); ctx.stroke(); // goggle strap
  ctx.fillStyle = '#2c3e4a';
  ctx.beginPath(); ctx.arc(19, -73, 4.6, 0, Math.PI * 2); ctx.fill();   // goggle lens
  const flut = Math.sin(t * 9) * 7;
  ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -62);
  ctx.quadraticCurveTo(-40, -58 + flut, -74, -44 + flut * 1.6);
  ctx.stroke();
  ctx.strokeStyle = '#e85a3c'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-4, -58);
  ctx.quadraticCurveTo(-36, -50 + flut, -66, -34 + flut * 1.4);
  ctx.stroke();
  // Glass glint from the left sun.
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-30, -88); ctx.quadraticCurveTo(-6, -98, 22, -94); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,70,90,.7)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(2, -100); ctx.lineTo(2, -42); ctx.stroke();
}

function tail(ctx, t) {
  // Fin + rudder near camera, red with a white egret mark and MAI's callsign.
  const g = ctx.createLinearGradient(-120, -90, -40, 30);
  g.addColorStop(0, '#e85a3c'); g.addColorStop(1, '#a82f22');
  ctx.beginPath();
  ctx.moveTo(-96, 34);
  ctx.quadraticCurveTo(-112, -44, -82, -78);
  ctx.quadraticCurveTo(-54, -84, -42, -58);
  ctx.quadraticCurveTo(-34, -10, -44, 36);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,20,.65)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,236,190,.85)'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-96, 30);
  ctx.quadraticCurveTo(-116, -50, -84, -90);
  ctx.stroke();
  // White egret silhouette on the fin.
  ctx.fillStyle = '#fff6e2';
  ctx.beginPath();
  ctx.moveTo(-86, -34);
  ctx.quadraticCurveTo(-66, -58, -50, -56);
  ctx.quadraticCurveTo(-64, -46, -62, -36);
  ctx.quadraticCurveTo(-52, -30, -58, -22);
  ctx.quadraticCurveTo(-74, -18, -86, -34);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(-72, 8); ctx.rotate(0.04);
  text(ctx, 'MAI', 0, 0, 19, '#fff6e2', 'center', 900);
  ctx.restore();
  // Tailplanes either side of the cone.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-66, 30);
    ctx.quadraticCurveTo(-66 + side * 74, 16, -66 + side * 118, 34);
    ctx.quadraticCurveTo(-66 + side * 70, 52, -60, 48);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? '#e5cf9f' : '#f3e3c2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,52,26,.55)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#c93b2e';
    ctx.beginPath(); ctx.ellipse(-66 + side * 104, 36, 15, 9, side * 0.2, 0, Math.PI * 2); ctx.fill();
  }
}

// Target ring ahead: lit torus the route threads through.
export function drawRing(ctx, x, y, r, label, t = 0, done = false) {
  const pulse = 1 + Math.sin(t * 2.6) * 0.02;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  ctx.strokeStyle = done ? 'rgba(90,220,150,.9)' : 'rgba(255,176,58,.95)';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,214,.95)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
  // Ring lights around the rim.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.6;
    const lx = Math.cos(a) * r * 0.82, ly = Math.sin(a) * r;
    ctx.fillStyle = i % 2 ? '#ffe9a8' : '#ff8a4a';
    ctx.beginPath(); ctx.arc(lx, ly, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (label) nameTag(ctx, label, x, y - r - 26, done ? '#b8ffd2' : '#ffd9a0');
}

// Foreground dike with kids waving a red flag — the human moment, near layer.
export function drawDikeKids(ctx, t = 0) {
  // Near dike bank sweeping the bottom-left corner.
  const g = ctx.createLinearGradient(0, 640, 0, H);
  g.addColorStop(0, '#3f9457'); g.addColorStop(1, '#1e5c38');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 706);
  ctx.quadraticCurveTo(210, 648, 430, 716);
  ctx.quadraticCurveTo(300, 782, 0, 800);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,170,.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 706); ctx.quadraticCurveTo(210, 648, 430, 716); ctx.stroke();
  // Grass blades, backlit.
  const R = rng(71);
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = R() * 420, y = 690 + R() * 100 - x * 0.04;
    const h = 14 + R() * 30;
    ctx.strokeStyle = R() > 0.5 ? 'rgba(150,220,130,.8)' : 'rgba(24,80,44,.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 4, y - h * 0.6, x + 9 + R() * 8, y - h);
    ctx.stroke();
  }
  // Three kids on the dike, one waving the red flag at Mai.
  figure(ctx, 168, 712, 1.25, '#ffd23c', '#c93b2e', t * 6);
  figure(ctx, 216, 722, 1.02, '#37b0d0', '#274b63', t * 6 + 2);
  figure(ctx, 128, 724, 0.9, '#f2f2f2', '#37a05a', t * 6 + 4);
  ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(186, 664); ctx.lineTo(196, 592); ctx.stroke();
  const wave = Math.sin(t * 7) * 7;
  ctx.fillStyle = '#d63a2a';
  ctx.beginPath();
  ctx.moveTo(196, 592);
  ctx.quadraticCurveTo(232, 584 + wave, 262, 596 + wave);
  ctx.quadraticCurveTo(232, 606 + wave, 194, 618);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(222, 600 + wave * 0.7, 7, 0, Math.PI * 2); ctx.fill();
  nameTag(ctx, 'KIDS ON THE DIKE — “GO, MAI!”', 196, 560, '#ffe9a8');
}

// ---------------------------------------------------------------------- HUD
export function drawHeadline(ctx, sub) {
  const g = ctx.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, 'rgba(11,28,36,.88)');
  g.addColorStop(1, 'rgba(11,28,36,.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = '#ffb03a';
  ctx.fillRect(0, 92, W, 3);
  text(ctx, 'HEADWIND TAX', 26, 34, 40, '#ffffff', 'left', 900);
  text(ctx, 'Cửu Long Dawn Delta · medicine run', 28, 70, 16, '#ffd9a0', 'left', 700);
  shadowText(ctx, 'LOW AIR IS FAST AND ROUGH · HIGH AIR IS CALM AND TAXED', W - 26, 34, 25, '#ffe9a8', 'right', 900);
  text(ctx, sub || 'the storm collects — pick your layer with 1 · 2 · 3', W - 26, 68, 17, '#cfe4dc', 'right', 700);
}

export function gauge(ctx, x, y, r, label, value, unit, frac, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,26,34,.9)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,.75)'; ctx.lineWidth = 2.6; ctx.stroke();
  // Tick arc.
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const r1 = r - 7, r2 = r - (i % 5 === 0 ? 15 : 11);
    ctx.strokeStyle = 'rgba(230,240,235,.75)'; ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.shadowColor = 'rgba(6,18,24,.9)'; ctx.shadowBlur = 4;
  text(ctx, label, x, y - r + 16, 13, '#9fd8c8', 'center', 900);
  text(ctx, value, x, y + 18, 21, '#ffffff', 'center', 900);
  ctx.restore();
  if (unit) text(ctx, unit, x, y + 34, 11, '#bcd6e2', 'center', 700);
}

// Bottom instrument row: five lit round gauges, the flight-game signature.
export function drawGauges(ctx, st) {
  const tier = TIERS[st.tier];
  const y = 716, r = 47;
  const xs = [430, 540, 650, 760, 870];
  gauge(ctx, xs[0], y, r, 'SPD', String(Math.round(tier.groundKt + (st.spdJitter || 0))), 'KT GND', tier.groundKt / 130, '#ffb03a');
  gauge(ctx, xs[1], y, r, 'ALT', String(tier.altFt), 'FT', tier.altFt / 2200, '#37d0b0');
  gauge(ctx, xs[2], y, r, 'HDG', String(118 + Math.round(st.x * 14)).padStart(3, '0') + '°', 'TO SA ĐÉC', 0.36 + st.x * 0.08, '#ffe9a8');
  gauge(ctx, xs[3], y, r, 'VARIO', (tier.varioFpm > 0 ? '+' : '') + tier.varioFpm, 'FT/MIN', 0.5 + tier.varioFpm / 1200, '#7ec8ff');
  gauge(ctx, xs[4], y, r, 'FUEL', String(Math.max(0, Math.round(st.fuel))), 'IN HAND', Math.max(0, st.fuel) / 60, st.fuel < 12 ? '#ff7a5c' : '#a8e063');
}

export function drawSidePanels(ctx, st) {
  // Live-number chips under the headline: sortie, clock, score, rival gap.
  const chips = [
    ['SORTIE 41/72 · NE MONSOON', '#9fd8c8'],
    ['CLOCK ' + fmtTime(st.elapsed), '#ffe9a8'],
    ['SCORE ' + st.score.toLocaleString('en-US'), '#ffffff'],
    ['YOU vs RIVAL ' + RIVAL_NAME + '  GAP +' + Math.round(st.rivalGapS) + 's', '#a8e063'],
  ];
  let cx = 18;
  ctx.font = '800 15.5px system-ui, "Noto Sans", sans-serif';
  for (const [label, color] of chips) {
    const w = ctx.measureText(label).width + 28;
    panel(ctx, cx, 106, w, 36, 'rgba(13,32,38,.8)');
    text(ctx, label, cx + w / 2, 125, 15.5, color, 'center', 800);
    cx += w + 10;
  }
  // Right: cargo / hull bars beside the gauges.
  panel(ctx, 1010, 640, 252, 102);
  text(ctx, 'Cái Bè ▸ Sa Đéc · 2.9 NM', 1026, 664, 15, '#ffffff', 'left', 800);
  bar(ctx, 1026, 692, 220, 'CARGO', st.cargo, st.cargo < 90 ? '#ffb03a' : '#37d0b0');
  bar(ctx, 1026, 720, 220, 'HULL', st.hull, st.hull < 92 ? '#ff9a6a' : '#7ec8ff');
}

const RIVAL_NAME = 'K. VŨ';

export function bar(ctx, x, y, w, label, pct, color, dark = false) {
  text(ctx, label, x, y, 13, dark ? '#6a5636' : '#cfe4dc', 'left', 800);
  rr(ctx, x + 58, y - 8, w - 112, 15, 7);
  ctx.fillStyle = dark ? 'rgba(90,70,40,.18)' : 'rgba(255,255,255,.16)'; ctx.fill();
  rr(ctx, x + 58, y - 8, Math.max(8, (w - 112) * Math.max(0, Math.min(100, pct)) / 100), 15, 7);
  ctx.fillStyle = color; ctx.fill();
  text(ctx, Math.round(pct) + '%', x + w, y, 15, dark ? '#274b3a' : '#ffffff', 'right', 900);
}

export function drawFooter(ctx) {
  ctx.fillStyle = 'rgba(11,28,36,.88)';
  ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = '#ffb03a';
  ctx.fillRect(0, H - 34, W, 2);
  text(ctx, SCOPE_LINE, W / 2, H - 16, 16.5, '#ffe9a8', 'center', 800);
}

// Hand grain + vignette over everything: texture, not a filter look.
export function grain(ctx, seed = 97, n = 900) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H;
    ctx.fillStyle = R() > 0.5 ? 'rgba(255,246,224,.05)' : 'rgba(16,32,36,.06)';
    ctx.fillRect(x, y, 1.8, 1.8);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,24,28,.26)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
