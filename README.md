# Aurora Mail Run — Night Flight Rescue

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/sisyphus-19/aurora-mail-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/sisyphus-19/aurora-mail-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A complete browser flight game built for the
[make.fun "Make the best flight game" bounty](https://make.fun/bounty/best-flight-game-20261220-1200).

Fly the night mail under the aurora: thread **10 glowing rings** over snow
peaks and lit villages in a chase view (C for the cockpit), watch altitude,
airspeed and heading on lit instrument tapes, manage throttle, fuel and hull
through rising crosswind gusts and ice spires — then land slow, low and
centred on the lit runway to deliver the mail and earn a pilot grade.

## Play

Open `game/index.html` through any static server, or:

```sh
node serve.ts        # http://localhost:8080
```

- **← → / A D** bank · **↑ ↓** climb / dive · **W / S** throttle
- **Mouse or touch drag** steers · **Space** boost · **C** cockpit/chase
- **P** pause · **M** mute · **R** restart
- The gold ring is next; clean rings build a combo and top up fuel.
- Stall below 84 kt; ice spires cost hull; gusts strengthen down-route.
- Land at 72–128 kt on the runway lights to finish the sortie.

## Structure

- `game/src/world.js` — night-mail course: rings, spires, villages, projection
- `game/src/flight.js` — aircraft physics: bank, pitch, stall, wind, landing
- `game/src/render.js` — aurora sky, snow terrain, rings, runway, the aircraft
- `game/src/hud.js` — instrument tapes, compass, gauges, title/debrief screens
- `game/src/input.js` — keyboard, mouse and touch controls
- `game/src/audio.js` — synthesized engine and effects (no audio files)
- `game/src/main.js` — game state, mission flow, main loop
- `main.ts` — writes the hand-in dossier with the kit's `buildDossier`

No build step, no network requests: every file the game loads lives under `game/`.
MIT licensed.
