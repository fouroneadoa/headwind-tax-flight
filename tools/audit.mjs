// HEADWIND TAX audit — proves every number printed on the frames.
// Run: node tools/audit.mjs   (exit 1 on any FAIL)
import {
  TITLE, TIERS, ROUTE_NM, BASE_KT, LEDGER, LEDGER_TOTAL,
  SCOPE, MORNING_STATES, fmtTime,
} from '../game/src/data.js';
import { shotState } from '../game/src/scenes.js';

let fails = 0;
const check = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  — ' + detail : ''));
  if (!ok) fails++;
};

// Title fits the submission cap.
check('title length <= 90', TITLE.length <= 90, TITLE.length + ' chars: ' + TITLE);

// Tier prices: ground speed = base + wind; time = route/ground + climb tax.
for (const t of TIERS) {
  check(t.key + ' ground = base + wind', t.groundKt === BASE_KT + t.windKt,
    BASE_KT + (t.windKt >= 0 ? '+' : '') + t.windKt + ' = ' + t.groundKt + ' kt');
  const cruise = Math.round((ROUTE_NM / t.groundKt) * 3600);
  check(t.key + ' time = cruise + climb tax', cruise + t.climbTaxS === t.timeS,
    cruise + 's + ' + t.climbTaxS + 's = ' + t.timeS + 's = ' + fmtTime(t.timeS));
}
check('LOW price: 1:40, cargo -12%', TIERS[0].timeS === 100 && TIERS[0].cargoLossPct === 12);
check('MID price: 2:05, cargo -3%', TIERS[1].timeS === 125 && TIERS[1].cargoLossPct === 3);
check('HIGH price: 2:38, cargo 0%, fuel +6',
  TIERS[2].timeS === 158 && TIERS[2].cargoLossPct === 0 &&
  TIERS[0].fuelBurn - TIERS[2].fuelBurn === 6 && TIERS[1].fuelBurn - TIERS[2].fuelBurn === 6,
  'burns ' + TIERS.map((t) => t.fuelBurn).join('/'));

// Ledger sums exactly; no fake 100% (cargo 88, hull 91 on the debrief).
const sum = LEDGER.reduce((a, l) => a + l.pts, 0);
check('ledger sums to total', sum === LEDGER_TOTAL, LEDGER.map((l) => l.pts).join(' + ') + ' = ' + sum);
check('cargo line is 88% x 200 = 176', LEDGER[2].pts === Math.round(0.88 * 200));
check('hull line is -9% x 10 = -90 (hull 91%)', LEDGER[5].pts === -90);

// Scope: 24 x 3 = 72, 18 strips, 9 airframes, 36 refits = 9 x 4.
check('scope routes/seasons/sorties', SCOPE.routes === 24 && SCOPE.seasons === 3 && SCOPE.sorties === 72,
  SCOPE.routes + ' x ' + SCOPE.seasons + ' = ' + SCOPE.sorties);
check('scope strips/airframes/refits', SCOPE.strips === 18 && SCOPE.airframes === 9 && SCOPE.refits === 36,
  SCOPE.strips + ' strips, ' + SCOPE.airframes + ' airframes, ' + SCOPE.refits + ' refits');

// Bot: each layer wins the morning it is priced for, and only that layer.
function outcome(tier, tank) {
  return {
    timeS: tier.timeS,
    cargo: 100 - tier.cargoLossPct,
    fuelLeft: tank - tier.fuelBurn,
  };
}
const mornings = [
  { need: (o) => o.timeS <= 110, tank: 44 },                    // medicine expires 1:50
  { need: (o) => o.cargo >= 98, tank: 44 },                     // glass vials
  { need: (o) => o.fuelLeft >= 0, tank: 26 },                   // tank at 26
  { need: (o) => o.cargo >= 95 && o.timeS <= 130 && o.fuelLeft >= 0, tank: 32 }, // balanced
];
mornings.forEach((m, i) => {
  const winners = TIERS.filter((t) => m.need(outcome(t, m.tank))).map((t) => t.key);
  check('morning ' + (i + 1) + ' winner is ' + MORNING_STATES[i].winner + ' only',
    winners.length === 1 && winners[0] === MORNING_STATES[i].winner,
    MORNING_STATES[i].state + ' -> [' + winners.join(', ') + ']');
});

// Frame/ledger consistency: every frame shows the ledger's cargo 88 / hull 91.
for (const n of [0, 1]) {
  const st = shotState(n);
  check('shot ' + n + ' cargo/hull match ledger (88/91)',
    st.cargo === 88 && st.hull === 91, 'cargo ' + st.cargo + '%, hull ' + st.hull + '%');
}

// Storm arithmetic: LOW/MID outrun the 88 kt wall, HIGH is reeled in.
check('storm: LOW +22, MID +8, HIGH -10 vs wall',
  TIERS[0].groundKt - 88 === 22 && TIERS[1].groundKt - 88 === 8 && TIERS[2].groundKt - 88 === -10);

console.log(fails === 0 ? '\nAUDIT: ALL PASS' : '\nAUDIT: ' + fails + ' FAIL');
process.exit(fails === 0 ? 0 : 1);
