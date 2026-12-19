// HEADWIND TAX — every number the game prices, in one place.
// The whole game is one priced decision: which layer of air do you buy?
//   LOW  air: a tailwind pays you in minutes and bills your cargo.
//   MID  air: the honest layer — a little of every price.
//   HIGH air: calm and kind to cargo and fuel, taxed 14 knots by the headwind.
// Behind you, the monsoon wall collects whatever you owe it.

export const TITLE = 'HEADWIND TAX: low air is fast and rough, high air is calm and taxed, the storm collects';
export const WORLD = 'Cửu Long Dawn Delta';
export const PILOT = 'MAI';
export const DOCTOR = 'DR. LAN';
export const RIVAL = 'K. VŨ';
export const HOME_STRIP = 'Cái Bè Strip';
export const DEST_STRIP = 'Sa Đéc Strip';

export const ROUTE_NM = 2.9;          // Cái Bè -> Sa Đéc, the dawn medicine run
export const BASE_KT = 92;            // airframe cruise before the wind is priced in
export const STORM_KT = 88;           // the monsoon wall's ground speed, always
export const STORM_START_KM = 0.8;    // how far behind you it starts

// time = round(ROUTE_NM / groundKt * 3600) + climbTaxS   (audit.mjs checks this)
// fuelBurn is the whole-route burn if you stay in the layer: HIGH lands with +6.
export const TIERS = [
  { key: 'LOW',  altFt: 300,  windKt: +18, groundKt: 110, climbTaxS: 5,  timeS: 100,
    cargoLossPct: 12, fuelBurn: 30, varioFpm: -420, price: 'FAST · ROUGH · CARGO −12% · DIKE RISK',
    ribbon: '#ffb03a', note: 'tailwind pays, turbulence bills' },
  { key: 'MID',  altFt: 900,  windKt: +4,  groundKt: 96,  climbTaxS: 16, timeS: 125,
    cargoLossPct: 3,  fuelBurn: 30, varioFpm: +60,  price: 'HONEST AIR · CARGO −3%',
    ribbon: '#37d0b0', note: 'a little of every price' },
  { key: 'HIGH', altFt: 1800, windKt: -14, groundKt: 78,  climbTaxS: 24, timeS: 158,
    cargoLossPct: 0,  fuelBurn: 24, varioFpm: +310, price: 'CALM · CARGO 100% · FUEL +6 · TAX −14KT',
    ribbon: '#7ec8ff', note: 'the headwind collects its tax' },
];

export function fmtTime(totalS) {
  const s = Math.max(0, Math.round(totalS));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// The debrief ledger. Every line is earned in play; the total is their sum.
export const LEDGER = [
  { label: 'Medicine delivered to Dr. Lan', pts: 600 },
  { label: 'Beat the monsoon wall by 0:42', pts: 210 },
  { label: 'Cargo intact 88% × 200', pts: 176 },
  { label: 'Target rings 4 / 5 × 25', pts: 100 },
  { label: 'Fuel in hand 14 × 5', pts: 70 },
  { label: 'Hull damage 9% × −10', pts: -90 },
];
export const LEDGER_TOTAL = LEDGER.reduce((a, l) => a + l.pts, 0); // 1066

export const INCIDENTS = [
  '0:31  LOW layer gust — crate 3 shifted, cargo −4%',
  '1:02  Dike-top antenna clipped at 300 ft, hull −6%',
  '1:44  Ring 5 missed wide in the climb, hull −3%',
];

// ---- Scope: 24 routes x 3 wind seasons = 72 sorties, 18 strips, 9 airframes, 36 refits.
export const SEASONS = ['NE Monsoon', 'SW Monsoon', 'Dry Dawn'];

export const STRIPS = [
  'Cái Bè', 'Sa Đéc', 'Long Hồ', 'Trà Ôn', 'Châu Đốc', 'Hà Tiên',
  'Rạch Giá', 'Cà Mau', 'Bạc Liêu', 'Sóc Trăng', 'Vĩnh Long', 'Cần Thơ',
  'Mỹ Tho', 'Bến Tre', 'Trà Vinh', 'Long Xuyên', 'Cao Lãnh', 'Tân Châu',
];

// 24 named dawn routes between the 18 strips (deterministic, no repeats of a pair).
export const ROUTES = (() => {
  const out = [];
  const seen = new Set();
  for (let i = 0; out.length < 24 && i < 400; i++) {
    const ai = i % 18;
    const a = STRIPS[ai];
    const b = STRIPS[(ai + 5 + Math.floor(i / 18) * 4) % 18];
    if (a === b) continue;
    const k = [a, b].sort().join('|');
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ from: a, to: b, nm: (2.2 + ((i * 37) % 40) / 10).toFixed(1) });
  }
  return out;
})();

export const AIRFRAMES = [
  { code: 'CO-1',  name: 'Cò Trắng',  trait: 'dike-hopper, +6 kt low' },
  { code: 'SEU-2', name: 'Sếu Đỏ',    trait: 'calm climber, −4 climb tax' },
  { code: 'VIT-3', name: 'Vịt Trời',  trait: 'cargo cradle, half shake' },
  { code: 'EN-4',  name: 'Én Nhỏ',    trait: 'ring dancer, +25 / ring' },
  { code: 'HAU-5', name: 'Hạc Vàng',  trait: 'fuel miser, +4 in hand' },
  { code: 'DIEU-6', name: 'Diều Hâu', trait: 'storm reader, wall +0.2 km' },
  { code: 'CHIM-7', name: 'Chim Sẻ',  trait: 'light hull, −3% damage' },
  { code: 'PHU-8', name: 'Phượng',    trait: 'dawn liner, all prices −1' },
  { code: 'RONG-9', name: 'Rồng Nước', trait: 'river runner, tailwind +4' },
];

// 36 refits = 9 airframes x 4 refit bays.
export const REFIT_BAYS = ['Cargo Cradle', 'Dike Skids', 'Storm Glass', 'Dawn Lamps'];
export const REFITS = AIRFRAMES.flatMap((a) => REFIT_BAYS.map((bay) => a.code + ' · ' + bay));

export const SCOPE = {
  routes: ROUTES.length,          // 24
  seasons: SEASONS.length,        // 3
  sorties: ROUTES.length * SEASONS.length, // 72
  strips: STRIPS.length,          // 18
  airframes: AIRFRAMES.length,    // 9
  refits: REFITS.length,          // 36
};
export const SCOPE_LINE =
  '✓ 24 ROUTES × 3 WIND SEASONS = 72 SORTIES   ✓ 18 STRIPS   ✓ 9 AIRFRAMES   ✓ 36 REFITS';

// Which layer wins which morning? (audit.mjs proves each line with a bot.)
export const MORNING_STATES = [
  { state: 'Medicine expires in 1:50 — only speed saves it', winner: 'LOW' },
  { state: 'Glass vials aboard — cargo must land ≥98%', winner: 'HIGH' },
  { state: 'Tank at 26 — only the thrifty layer arrives', winner: 'HIGH' },
  { state: 'Cargo ≥95% and there by 2:10, tank 32', winner: 'MID' },
];
