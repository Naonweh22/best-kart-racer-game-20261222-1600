# Aurora Kart Cup — Neon Harbor Grand Prix

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Naonweh22/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Naonweh22/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

Eight colour-distinct karts race 5 laps around the Neon Harbor island circuit:
a starting grid under the Aurora Cup gantry, glowing item boxes, a lap counter,
boost pads, a dirt shortcut with its own reward pad, and a checkered finish
you can cross first. Drift through hairpins to charge a mini-turbo; trailing
racers draw stronger comeback items (homing Comet Chaser, Storm Bell) while
the leader mostly draws defence (Bubble Shield, Ink Slick). One clean spin per
hit, then brief immunity.

## Play

Open `game/index.html` in a desktop browser — fully offline, no network, no
build step. Or serve it: `node serve.ts`, then http://localhost:8080.

- **WASD / arrows** — drive
- **Shift** — drift (release a full charge for a mini-turbo)
- **Space / E / mouse click** — fire your item
- **Mouse hold** — hold a screen half to steer, kart auto-accelerates
- **P** pause · **M** mute · **R** reset to track · **Enter** start / race again

All art is drawn in canvas code and all sound is synthesised live (engine,
drift, item chimes, marimba loop) — no assets, no libraries.

## Source layout

- `game/src/config.js` — racers, items, tuning, comeback item weighting
- `game/src/track.js` — circuit spline, geometry, shortcut, scenery
- `game/src/karts.js` — kart physics: drift, boost, spin, laps, ranking
- `game/src/ai.js` — rival drivers: racing lines, item intent, rubber-banding
- `game/src/items.js` — item boxes, comets, slicks, shields, storm
- `game/src/render.js` — harbour, island circuit, karts, particles
- `game/src/hud.js` — menu, countdown, HUD, minimap, podium
- `game/src/audio.js` — synthesised engine, effects and music
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — staged screenshot scenes (`?shot=grid|race|item|finish`)
- `game/src/main.js` — race state machine and main loop
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

MIT licensed. Original names, art and sounds throughout.
