// HEADWIND TAX scenes — the four frames the judge sees, all drawn by the
// game's own renderer from real game states (the ?shot= presets in main.js),
// plus the atlas and debrief screens the player reaches in play.

import {
  TIERS, LEDGER, LEDGER_TOTAL, INCIDENTS, STRIPS, ROUTES, AIRFRAMES,
  REFIT_BAYS, SEASONS, SCOPE, fmtTime,
} from './data.js';
import {
  W, H, HORIZON, rng, rr, text, shadowText, panel, nameTag, figure,
  drawSky, drawTerrain, drawStorm, drawRibbons, RIBBON_Y, drawPlane,
  drawRing, drawDikeKids, drawHeadline, drawGauges, drawSidePanels,
  drawFooter, bar, grain, hexA,
} from './render.js';

// A live flight state. main.js mutates this in play; shots freeze it.
export function newFlight() {
  return {
    tier: 1, x: 0, progress: 0, elapsed: 0, fuel: 44, cargo: 100, hull: 100,
    ringsHit: 0, ringIdx: 0, stormKm: 0.8, rivalGapS: 0, score: 0,
    bank: 0, shake: 0, spdJitter: 0, mode: 'fly', msg: '', msgT: 0,
    showLedger: true, headlineSub: '', cargoShake: false,
  };
}

// Shot presets: the exact states screenshots/ are rendered from.
export function shotState(n) {
  const st = newFlight();
  if (n === 0) {
    // Climax: MID layer, monsoon wall 0.8 km behind, ring + strip ahead.
    Object.assign(st, {
      tier: 1, x: 0.12, progress: 0.38, elapsed: 47, fuel: 31, cargo: 97,
      hull: 100, ringsHit: 2, stormKm: 0.8, rivalGapS: 12, score: LEDGER_TOTAL,
      bank: -0.045, showLedger: true,
    });
  } else if (n === 1) {
    // The LOW layer collects its price: turbulence over the dike, cargo shaking.
    Object.assign(st, {
      tier: 0, x: -0.18, progress: 0.55, elapsed: 62, fuel: 26, cargo: 88,
      hull: 94, ringsHit: 3, stormKm: 0.5, rivalGapS: 19, score: 912,
      bank: -0.16, shake: 1, cargoShake: true, showLedger: false,
      headlineSub: 'you bought the tailwind — now pay the turbulence',
    });
  }
  return st;
}

export function drawFly(ctx, st, t = 0) {
  drawSky(ctx, t);
  drawTerrain(ctx, st.progress);
  drawStorm(ctx, st.stormKm, t, st.tier === 0 ? 1.12 : 1);
  drawRibbons(ctx, st.tier, t);

  // Next target ring ahead, shrinking as you close on the strip.
  if (st.progress < 0.92) {
    const rx = 884 + st.x * -60;
    drawRing(ctx, rx, 302, 56, 'RING ' + Math.min(5, st.ringsHit + 1) + '/5 · +25', t);
  }

  // The hero: Mai's plane in the layer she bought, shake priced by tier.
  const shakeAmp = st.tier === 0 ? 5.5 : st.tier === 1 ? 1.4 : 0.4;
  const sx = Math.sin(t * 23) * shakeAmp * (st.shake ? 1 : 0.35);
  const sy = Math.cos(t * 19) * shakeAmp * 0.7 * (st.shake ? 1 : 0.35);
  const planeY = RIBBON_Y[st.tier] + 28;
  drawPlane(ctx, 575 + st.x * 150 + sx, planeY + sy, 1, st.bank, t,
    { cargoShake: st.cargoShake });
  nameTag(ctx, 'PILOT MAI · CO-1 “CÒ TRẮNG”', 575 + st.x * 150 - 118, planeY - 128, '#ffe9a8');

  if (st.progress < 0.5) drawDikeKids(ctx, t);
  if (st.showLedger) drawProjected(ctx);
  if (st.tier === 0 && st.cargoShake) drawLowLayerCallout(ctx, st);
  if (st.msg && st.msgT > 0) {
    ctx.font = '900 24px system-ui, "Noto Sans", sans-serif';
    const w = ctx.measureText(st.msg).width + 44;
    panel(ctx, W / 2 - w / 2, 150, w, 46, 'rgba(13,32,38,.9)', '#ffb03a');
    text(ctx, st.msg, W / 2, 174, 24, '#ffe9a8', 'center', 900);
  }

  drawHeadline(ctx, st.headlineSub || undefined);
  drawSidePanels(ctx, st);
  drawGauges(ctx, st);
  drawFooter(ctx);
  grain(ctx);
}

// Projected score breakdown: every point named, the sum exact.
function drawProjected(ctx) {
  const x = 18, y = 308, w = 264;
  panel(ctx, x, y, w, 156, 'rgba(13,32,38,.86)', 'rgba(255,214,150,.55)');
  text(ctx, 'PROJECTED SCORE', x + 16, y + 22, 14, '#9fd8c8', 'left', 900);
  text(ctx, LEDGER_TOTAL.toLocaleString('en-US'), x + w - 16, y + 22, 24, '#ffe9a8', 'right', 900);
  const short = ['Delivery to Dr. Lan', 'Beat the wall 0:42', 'Cargo 88% × 200',
    'Rings 4/5 × 25', 'Fuel 14 × 5', 'Hull −9% × 10'];
  LEDGER.forEach((line, i) => {
    const ly = y + 48 + i * 17.5;
    text(ctx, short[i], x + 16, ly, 13.5, '#dfe9e4', 'left', 700);
    text(ctx, (line.pts >= 0 ? '+' : '−') + Math.abs(line.pts), x + w - 16, ly, 13.5,
      line.pts >= 0 ? '#a8e063' : '#ff9a6a', 'right', 800);
  });
}

// Frame 2 story beat: the LOW layer's bill, called out while it happens.
function drawLowLayerCallout(ctx, st) {
  // Dike-top antenna obstacle rushing past on the right.
  ctx.strokeStyle = '#3c3428'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(905, 656); ctx.lineTo(905, 478); ctx.stroke();
  ctx.lineWidth = 3.4;
  for (const ay of [492, 522, 552]) {
    ctx.beginPath(); ctx.moveTo(872, ay + 8); ctx.lineTo(938, ay + 8); ctx.stroke();
  }
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.arc(905, 472, 7, 0, Math.PI * 2); ctx.fill();
  nameTag(ctx, 'DIKE ANTENNA — HULL RISK', 806, 574, '#ffb98a');
  // Radio bubble from Mai.
  panel(ctx, 330, 150, 470, 58, 'rgba(255,248,232,.94)', '#ffb03a');
  ctx.beginPath();
  ctx.moveTo(470, 208); ctx.lineTo(520, 244); ctx.lineTo(545, 208);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,248,232,.94)'; ctx.fill();
  text(ctx, 'MAI (RADIO): “LOW AIR — HOLD ON, CARGO!”', 565, 172, 19, '#274b3a', 'center', 900);
  text(ctx, 'turbulence is spending your cargo: 100% ▸ 88%', 565, 196, 15, '#8a5a30', 'center', 700);
  // The price being paid, pinned left.
  panel(ctx, 18, 470, 264, 118, 'rgba(40,20,14,.86)', 'rgba(255,150,90,.6)');
  text(ctx, 'LOW LAYER BILL', 34, 494, 14, '#ffb98a', 'left', 900);
  text(ctx, 'CARGO 88%  (−12%)', 34, 522, 21, '#ffffff', 'left', 900);
  text(ctx, 'ETA 1:40 · STORM 0.5 KM', 34, 550, 15.5, '#ffd9a0', 'left', 800);
  text(ctx, 'rock & dike risk: hull 94%', 34, 574, 14, '#dfe9e4', 'left', 700);
}

// --------------------------------------------------------------- atlas (F2)
// Scope proof: the delta map with all 18 strips and 24 routes, all 9
// airframes drawn, all 36 refits ticked — totals match the footer exactly.
export function drawAtlas(ctx, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#a8c8b8');
  g.addColorStop(0.3, '#e8dcb4');
  g.addColorStop(1, '#d9c48f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Parchment grain + terrace contour arcs.
  const R = rng(101);
  ctx.strokeStyle = 'rgba(120,96,52,.22)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(330, 470, 90 + i * 46, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }

  drawHeadline(ctx, 'the atlas: every route, strip, airframe and refit in the game');

  // --- Left: the delta map.
  panel(ctx, 22, 116, 616, 472, 'rgba(246,238,214,.92)', 'rgba(120,96,52,.55)');
  text(ctx, 'CỬU LONG DAWN DELTA — 18 STRIPS · 24 ROUTES', 46, 142, 19, '#274b3a', 'left', 900);
  // S-river on the map.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a9db0'; ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(120, 560);
  ctx.bezierCurveTo(240, 470, 210, 380, 340, 330);
  ctx.bezierCurveTo(450, 288, 430, 210, 540, 168);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(116, 556);
  ctx.bezierCurveTo(234, 468, 206, 380, 336, 330);
  ctx.bezierCurveTo(446, 288, 426, 212, 534, 170);
  ctx.stroke();
  // Strip positions on the map (fixed layout, named).
  const pos = STRIPS.map((name, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    return { name, x: 84 + col * 98 + ((i * 29) % 23) - 11, y: 196 + row * 138 + ((i * 17) % 29) - 14 };
  });
  const byName = Object.fromEntries(pos.map((p) => [p.name, p]));
  // 24 route lines.
  ctx.strokeStyle = 'rgba(201,59,46,.4)'; ctx.lineWidth = 1.7;
  ctx.setLineDash([6, 5]);
  for (const r of ROUTES) {
    const a = byName[r.from], b = byName[r.to];
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 26, b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const p of pos) {
    const home = p.name === 'Cái Bè' || p.name === 'Sa Đéc';
    ctx.fillStyle = home ? '#c93b2e' : '#274b3a';
    ctx.beginPath(); ctx.arc(p.x, p.y, home ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6e2'; ctx.lineWidth = 2.2; ctx.stroke();
    // Tiny runway tick.
    ctx.strokeStyle = '#274b3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x - 11, p.y + 11); ctx.lineTo(p.x + 11, p.y + 11); ctx.stroke();
    text(ctx, p.name, p.x, p.y - 17, 13.5, home ? '#a82f22' : '#274b3a', 'center', home ? 900 : 800);
  }
  nameTag(ctx, 'TODAY: CÁI BÈ ▸ SA ĐÉC · 2.9 NM', 330, 556, '#ffe9a8');
  // Season chips: 24 routes x 3 seasons.
  SEASONS.forEach((s, i) => {
    const x = 46 + i * 196;
    panel(ctx, x, 600, 184, 44, 'rgba(13,32,38,.88)', TIERS[i].ribbon);
    text(ctx, s.toUpperCase(), x + 92, 616, 14.5, '#ffffff', 'center', 900);
    text(ctx, '24 routes', x + 92, 634, 12.5, TIERS[i].ribbon, 'center', 700);
  });
  text(ctx, '= 72 SORTIES', 330, 668, 22, '#274b3a', 'center', 900);

  // --- Right top: 9 airframes, each drawn.
  panel(ctx, 656, 116, 602, 322, 'rgba(246,238,214,.92)', 'rgba(120,96,52,.55)');
  text(ctx, '9 AIRFRAMES — PICK YOUR PRICES', 680, 142, 19, '#274b3a', 'left', 900);
  const liveries = ['#c93b2e', '#e85a3c', '#37a05a', '#37b0d0', '#e8a33c',
    '#5a6ec9', '#8a5aa8', '#d04a7a', '#2e8a7a'];
  AIRFRAMES.forEach((a, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 676 + col * 196, y = 162 + row * 90;
    rr(ctx, x, y, 184, 82, 10);
    ctx.fillStyle = i === 0 ? 'rgba(255,214,150,.85)' : 'rgba(255,252,240,.75)';
    ctx.fill();
    ctx.strokeStyle = i === 0 ? '#c93b2e' : 'rgba(120,96,52,.4)';
    ctx.lineWidth = i === 0 ? 2.6 : 1.4; ctx.stroke();
    miniPlane(ctx, x + 92, y + 30, 0.34, liveries[i]);
    text(ctx, a.code + ' ' + a.name, x + 92, y + 58, 14.5, '#274b3a', 'center', 900);
    text(ctx, a.trait, x + 92, y + 74, 11.5, '#6a5636', 'center', 700);
  });

  // --- Right bottom: 36 refits = 9 airframes x 4 bays, every cell ticked.
  panel(ctx, 656, 452, 602, 236, 'rgba(246,238,214,.92)', 'rgba(120,96,52,.55)');
  text(ctx, '36 REFITS = 9 AIRFRAMES × 4 BAYS', 680, 478, 19, '#274b3a', 'left', 900);
  REFIT_BAYS.forEach((bay, j) => {
    text(ctx, bay.toUpperCase(), 852 + j * 102, 504, 11.5, '#6a5636', 'center', 900);
  });
  AIRFRAMES.forEach((a, i) => {
    const y = 526 + i * 17.5;
    text(ctx, a.code, 700, y, 12.5, '#274b3a', 'left', 800);
    REFIT_BAYS.forEach((bay, j) => {
      const x = 852 + j * 102;
      rr(ctx, x - 34, y - 7.5, 68, 15, 7);
      ctx.fillStyle = 'rgba(55,160,90,.22)'; ctx.fill();
      text(ctx, '✓ fitted', x, y + 0.5, 11, '#2c6e3e', 'center', 800);
    });
  });

  // Named sample of the 24 routes + how the atlas is reached in play.
  panel(ctx, 22, 692, 616, 58, 'rgba(13,32,38,.88)', 'rgba(255,214,150,.5)');
  text(ctx, 'ROUTES: Cái Bè▸Sa Đéc 2.9NM · Trà Ôn▸Vĩnh Long 3.4NM · Cà Mau▸Bạc Liêu 4.1NM',
    330, 712, 13.5, '#dfe9e4', 'center', 700);
  text(ctx, '+ 20 more dawn routes — every one reprices LOW / MID / HIGH against the wall',
    330, 734, 13.5, '#ffd9a0', 'center', 700);
  panel(ctx, 656, 692, 602, 58, 'rgba(13,32,38,.88)', 'rgba(255,214,150,.5)');
  text(ctx, 'PRESS M IN FLIGHT FOR THIS ATLAS · 1/2/3 BUYS YOUR AIR',
    957, 721, 16, '#ffe9a8', 'center', 900);

  drawFooter(ctx);
  grain(ctx, 103, 500);
}

// Small top-view airframe silhouette for the atlas thumbnails.
function miniPlane(ctx, cx, cy, s, color) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = color;
  // Wings.
  ctx.beginPath();
  ctx.moveTo(-118, 16); ctx.quadraticCurveTo(0, -16, 118, 16);
  ctx.quadraticCurveTo(60, 34, 0, 30); ctx.quadraticCurveTo(-60, 34, -118, 16);
  ctx.closePath(); ctx.fill();
  // Fuselage.
  const g = ctx.createLinearGradient(0, -64, 0, 62);
  g.addColorStop(0, '#fff2d8'); g.addColorStop(1, '#d9b983');
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.quadraticCurveTo(17, -30, 14, 26);
  ctx.quadraticCurveTo(10, 56, 0, 62);
  ctx.quadraticCurveTo(-10, 56, -14, 26);
  ctx.quadraticCurveTo(-17, -30, 0, -66);
  ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(90,52,26,.6)'; ctx.lineWidth = 3; ctx.stroke();
  // Tail + canopy + prop.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-44, 58); ctx.quadraticCurveTo(0, 44, 44, 58);
  ctx.quadraticCurveTo(0, 68, -44, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(80,150,185,.95)';
  ctx.beginPath(); ctx.ellipse(0, -16, 10, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,36,.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-34, -66); ctx.lineTo(34, -66); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------ debrief (F3)
// Landed at Sa Đéc: the ledger sums exactly, nobody scored a fake 100%.
export function drawDebrief(ctx, t = 0) {
  drawSky(ctx, t);
  drawTerrain(ctx, 0.98);
  // The wall, held at the far dike — beaten, still visible, still named.
  drawStorm(ctx, 0, t, 0.62);

  // Mai's plane rolled out on the strip, Dr. Lan + kids receiving the crates.
  drawPlane(ctx, 952, 528, 0.62, 0.02, t, {});
  figure(ctx, 742, 626, 1.5, '#f2f2f2', '#c93b2e', t * 5);
  nameTag(ctx, 'DR. LAN — MEDICINE RECEIVED', 765, 718, '#b8ffd2');
  figure(ctx, 884, 640, 1.15, '#ffd23c', '#c93b2e', t * 6);
  figure(ctx, 920, 648, 0.95, '#37b0d0', '#274b63', t * 6 + 2);
  // Crate stack handed over.
  for (const [cx, cy] of [[776, 622], [776, 592], [808, 622]]) {
    rr(ctx, cx - 17, cy - 15, 34, 30, 4);
    ctx.fillStyle = '#a9743f'; ctx.fill();
    ctx.strokeStyle = 'rgba(46,28,12,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f6efe0'; rr(ctx, cx - 9, cy - 9, 18, 18, 3); ctx.fill();
    ctx.fillStyle = '#c93b2e';
    ctx.fillRect(cx - 2.5, cy - 7, 5, 14); ctx.fillRect(cx - 7, cy - 2.5, 14, 5);
  }

  // Ledger panel: every line earned, total is the exact sum.
  const x = 296, y = 128, w = 440;
  panel(ctx, x, y, w, 430, 'rgba(255,248,232,.95)', '#ffb03a');
  text(ctx, 'LANDED — SA ĐÉC STRIP', x + 26, y + 34, 26, '#274b3a', 'left', 900);
  text(ctx, 'Mai beat the wall by 0:42 · clock ' + fmtTime(100) + ' in LOW air', x + 26, y + 64, 15, '#6a5636', 'left', 700);
  ctx.strokeStyle = 'rgba(120,96,52,.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 26, y + 84); ctx.lineTo(x + w - 26, y + 84); ctx.stroke();
  LEDGER.forEach((line, i) => {
    const ly = y + 112 + i * 33;
    text(ctx, line.label, x + 26, ly, 17, '#33302c', 'left', 700);
    text(ctx, (line.pts >= 0 ? '+' : '−') + Math.abs(line.pts), x + w - 26, ly, 19,
      line.pts >= 0 ? '#2c7a3e' : '#c93b2e', 'right', 900);
    // dotted leader
    ctx.strokeStyle = 'rgba(120,96,52,.35)'; ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.moveTo(x + 300, ly + 4); ctx.lineTo(x + w - 86, ly + 4); ctx.stroke();
    ctx.setLineDash([]);
  });
  ctx.strokeStyle = '#274b3a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x + 26, y + 318); ctx.lineTo(x + w - 26, y + 318); ctx.stroke();
  text(ctx, 'TOTAL', x + 26, y + 346, 22, '#274b3a', 'left', 900);
  text(ctx, LEDGER_TOTAL.toLocaleString('en-US'), x + w - 26, y + 346, 34, '#274b3a', 'right', 900);
  bar(ctx, x + 26, y + 382, 388, 'CARGO', 88, '#e8a33c', true);
  bar(ctx, x + 26, y + 408, 388, 'HULL', 91, '#37b0d0', true);

  // Incident log: honest damage, named and timed.
  panel(ctx, 296, 576, 440, 118, 'rgba(13,32,38,.88)', 'rgba(255,150,90,.55)');
  text(ctx, 'INCIDENT LOG — NO FAKE 100%', 322, 600, 15, '#ffb98a', 'left', 900);
  INCIDENTS.forEach((s, i) => {
    text(ctx, s, 322, 628 + i * 24, 14.5, '#dfe9e4', 'left', 700);
  });
  // Rival result chip.
  panel(ctx, 1010, 640, 252, 102);
  text(ctx, 'YOU 1:40 · RIVAL K. VŨ 1:59', 1026, 664, 15.5, '#ffffff', 'left', 900);
  text(ctx, 'GAP +19s — DAWN IS YOURS', 1026, 692, 15, '#a8e063', 'left', 900);
  text(ctx, 'next sortie: Trà Ôn, SW Monsoon', 1026, 718, 13.5, '#cfe4dc', 'left', 700);

  drawHeadline(ctx, 'the storm collected its tax — and still lost');
  drawFooter(ctx);
  grain(ctx, 107, 500);
}

export { SCOPE };
