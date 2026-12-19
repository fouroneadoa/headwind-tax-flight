// HEADWIND TAX — game loop and input.
// One priced decision, played for real: keys 1/2/3 buy a layer of air,
// and the layer's price is charged every second — LOW pays minutes and
// bills cargo, HIGH keeps cargo and fuel and pays the headwind tax,
// MID splits every bill. The monsoon wall behind you collects the rest.

import { TIERS, STORM_KT } from './data.js';
import { W, H, panel, text } from './render.js';
import { newFlight, shotState, drawFly, drawAtlas, drawDebrief } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const RINGS = [
  { at: 0.18, x: -0.3 }, { at: 0.36, x: 0.25 }, { at: 0.54, x: -0.1 },
  { at: 0.72, x: 0.35 }, { at: 0.88, x: 0.0 },
];
const DIKES = [0.3, 0.58, 0.8]; // dike-top antennas, only a LOW-layer risk
const TIME_SCALE = 2.2;          // game clock runs fast; prices are per game-second

let st = newFlight();
let screen = 'title';            // title | fly | atlas | debrief
let paused = false;
let keys = new Set();
let mouseX = null;
let rivalProgress = 0;
let dikeHit = new Set();
let endMsg = '';

function reset() {
  st = newFlight();
  st.showLedger = false;
  rivalProgress = 0;
  dikeHit = new Set();
  endMsg = '';
  screen = 'fly';
  paused = false;
  say('Pick your air: 1 LOW · 2 MID · 3 HIGH');
}

function say(msg) { st.msg = msg; st.msgT = 3.2; }

function setTier(i) {
  if (st.tier === i) return;
  st.tier = i;
  const t = TIERS[i];
  say(t.key + ' ' + t.altFt + 'FT — ' + t.note);
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === '1') setTier(0);
  if (k === '2') setTier(1);
  if (k === '3') setTier(2);
  if (k === 'm' || k === 'tab') { e.preventDefault(); screen = screen === 'atlas' ? 'fly' : 'atlas'; }
  if (k === 'p') paused = !paused;
  if (k === 'enter' || k === ' ') {
    if (screen === 'title' || screen === 'debrief' || endMsg) reset();
  }
  if (k === 'r' && endMsg) reset();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
});
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const px = ((e.clientX - r.left) / r.width) * W;
  const py = ((e.clientY - r.top) / r.height) * H;
  if (screen === 'title' || screen === 'debrief' || endMsg) { reset(); return; }
  // Clicking a ribbon price tag buys that layer.
  const tagY = [470, 372, 196];
  for (let i = 0; i < 3; i++) {
    if (px > 940 && Math.abs(py - tagY[i]) < 34) setTier(i);
  }
});

function step(dt) {
  if (screen !== 'fly' || paused || endMsg) return;
  const tier = TIERS[st.tier];
  const gdt = dt * TIME_SCALE; // game seconds
  st.elapsed += gdt;
  if (st.msgT > 0) st.msgT -= dt;

  // Steering: arrows / A,D, or follow the mouse. LOW air shoves you around.
  let steer = 0;
  if (keys.has('arrowleft') || keys.has('a')) steer -= 1;
  if (keys.has('arrowright') || keys.has('d')) steer += 1;
  if (keys.has('arrowup') || keys.has('w')) setTier(Math.min(2, st.tier + 1));
  if (keys.has('arrowdown') || keys.has('s')) setTier(Math.max(0, st.tier - 1));
  if (steer !== 0) st.x += steer * dt * 1.5;
  else if (mouseX !== null) st.x += (mouseX * 0.85 - st.x) * Math.min(1, dt * 2.4);
  if (st.tier === 0) st.x += Math.sin(st.elapsed * 2.7) * dt * 0.55; // turbulence gusts
  st.x = Math.max(-1, Math.min(1, st.x));
  st.bank += ((steer * 0.22 + (st.tier === 0 ? Math.sin(st.elapsed * 3.1) * 0.09 : 0)) - st.bank) * Math.min(1, dt * 5);
  st.shake = st.tier === 0 ? 1 : 0;
  st.cargoShake = st.tier === 0 && st.cargo > 88.4;
  st.spdJitter = st.tier === 0 ? Math.sin(st.elapsed * 7) * 3 : 0;

  // The prices, charged per game-second in the layer you bought.
  const prevProgress = st.progress;
  st.progress += gdt / tier.timeS;
  st.fuel -= (tier.fuelBurn / tier.timeS) * gdt;
  if (tier.cargoLossPct > 0) {
    st.cargo = Math.max(100 - tier.cargoLossPct, st.cargo - (tier.cargoLossPct / tier.timeS) * gdt);
  }
  // The wall: 88 kt, always. LOW outruns it, HIGH is reeled in.
  st.stormKm += ((tier.groundKt - STORM_KT) / 3600) * 1.852 * gdt;
  rivalProgress += gdt / 119; // K. Vũ flies the honest layer, 1:59 pace
  st.rivalGapS = (st.progress - rivalProgress) * 125;

  // Rings: thread them for +25, judged on your lateral position.
  RINGS.forEach((ring, i) => {
    if (prevProgress < ring.at && st.progress >= ring.at) {
      if (Math.abs(st.x - ring.x) < 0.48) {
        st.ringsHit++;
        say('RING ' + (i + 1) + '/5 threaded · +25');
      } else {
        say('Ring ' + (i + 1) + ' missed wide');
      }
    }
  });
  // Dike antennas only bite in LOW air, near the dike line.
  DIKES.forEach((at, i) => {
    if (st.tier === 0 && !dikeHit.has(i) && prevProgress < at && st.progress >= at) {
      if (Math.abs(st.x) > 0.55) {
        dikeHit.add(i);
        st.hull -= 6;
        say('Dike antenna clipped — hull −6%');
      }
    }
  });

  st.score = Math.max(0, Math.round(
    600 * st.progress + st.ringsHit * 25 + (st.cargo - 88) * 2 + Math.max(0, st.stormKm - 0.8) * 40));

  if (st.progress >= 1) { screen = 'debrief'; return; }
  if (st.stormKm <= 0) endMsg = 'THE WALL COLLECTED — the monsoon caught Mai.';
  else if (st.fuel <= 0) endMsg = 'TANK DRY — the headwind tax came due.';
  else if (st.hull <= 0) endMsg = 'HULL GONE — the dikes collected.';
}

function drawTitle(t) {
  const demo = shotState(0);
  demo.showLedger = false;
  drawFly(ctx, demo, t);
  panel(ctx, 290, 520, 700, 196, 'rgba(13,32,38,.92)', '#ffb03a');
  text(ctx, 'Fly the medicine to Dr. Lan before the wall collects.', 640, 556, 22, '#ffffff', 'center', 900);
  text(ctx, '1 = LOW 300FT fast & rough · 2 = MID 900FT honest · 3 = HIGH 1800FT calm & taxed', 640, 592, 16.5, '#ffd9a0', 'center', 800);
  text(ctx, 'Steer with ← → / A D or mouse · thread 5 rings · M = atlas · P = pause', 640, 622, 16.5, '#cfe4dc', 'center', 700);
  text(ctx, 'PRESS ENTER OR CLICK TO FLY', 640, 668, 24, '#a8e063', 'center', 900);
}

function drawEnd() {
  panel(ctx, 240, 300, 800, 170, 'rgba(30,16,12,.93)', '#ff7a5c');
  text(ctx, endMsg, 640, 356, 27, '#ffb98a', 'center', 900);
  text(ctx, 'Every layer has a price. Pick a different one.', 640, 398, 18, '#dfe9e4', 'center', 700);
  text(ctx, 'PRESS R OR CLICK TO FLY AGAIN', 640, 436, 20, '#a8e063', 'center', 900);
}

// Screenshot presets: frozen real states, drawn once, deterministically.
if (shot !== null) {
  const n = Number(shot);
  if (n === 0 || n === 1) drawFly(ctx, shotState(n), 2.4);
  else if (n === 2) drawAtlas(ctx, 2.4);
  else if (n === 3) drawDebrief(ctx, 2.4);
  else drawTitle(2.4);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    const t = now / 1000;
    if (screen === 'title') drawTitle(t);
    else if (screen === 'atlas') drawAtlas(ctx, t);
    else if (screen === 'debrief') drawDebrief(ctx, t);
    else { drawFly(ctx, st, t); if (endMsg) drawEnd(); if (paused) {
      panel(ctx, 540, 360, 200, 56, 'rgba(13,32,38,.92)', '#ffb03a');
      text(ctx, 'PAUSED', 640, 389, 26, '#ffe9a8', 'center', 900);
    } }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
