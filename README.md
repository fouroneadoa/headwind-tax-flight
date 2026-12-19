# HEADWIND TAX

[![competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/fouroneadoa/headwind-tax-flight/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/fouroneadoa/headwind-tax-flight/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

**Low air is fast and rough, high air is calm and taxed, the storm collects.**

A dawn medicine run over the fictional Cửu Long Dawn Delta. Pilot Mai flies
crates of medicine from Cái Bè Strip to Dr. Lan at Sa Đéc Strip while a
monsoon wall advances behind her at 88 kt. The whole game is one priced
decision — which layer of air do you buy?

| Layer | Wind | Time | Price |
|---|---|---|---|
| **1 · LOW 300 FT** | tailwind +18 kt | 1:40 | turbulence, cargo −12%, dike risk |
| **2 · MID 900 FT** | +4 kt | 2:05 | honest air, cargo −3% |
| **3 · HIGH 1800 FT** | headwind tax −14 kt | 2:38 | calm, cargo 100%, fuel +6 |

Each layer wins a different morning: LOW when the medicine expires, HIGH
when the vials are glass or the tank is low, MID when you need both.
Delete the layers and there is no game left — that is the point.

## Play

Open `game/index.html` in a desktop browser (static files, no network).
Keys **1/2/3** buy a layer, **← → / A D** or mouse steers through the
5 target rings, **M** opens the atlas, **P** pauses.

Scope: 24 routes × 3 wind seasons = 72 sorties · 18 strips ·
9 airframes · 36 refits — all drawn in the atlas screen.

## Build / verify

```sh
node tools/audit.mjs                       # every printed number, proven
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle
```

Screenshots in `screenshots/` are real renders of the game's own code
(`game/index.html?shot=0..3`, frozen game states).
