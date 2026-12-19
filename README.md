# Saltwind Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/fazri141114/saltwind-courier-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/fazri141114/saltwind-courier-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A complete, original flight game for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

Fly the coral kitewing mail plane over the Ember Coast at golden hour:
thread eight ring gates, drop a parcel under its parachute at Shoal Town,
then land gently on the home runway. Fuel, hull, stall and ridge gusts turn
the sortie into decisions; the lit instrument panel shows altitude, speed,
heading, attitude, fuel and hull the whole way.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser. No network requests, no build step, no dependencies.

- **Shift / E** throttle up, **Ctrl / Q** throttle down
- **Arrows or WASD** pitch and bank; the **mouse** steers too
- **F** flaps, **B** brake, **Space** drop the parcel
- **C** chase/cockpit camera, **P** pause, **M** mute

## Layout

- `game/src/world.js` — the Ember Coast: islands, runway, rings, towns
- `game/src/flight.js` — throttle, bank, stall, fuel and damage model
- `game/src/missions.js` — the ring, cargo and landing sortie
- `game/src/render.js` — chase-camera coast, sea, sky and gates
- `game/src/aircraft.js` — the kitewing and cockpit nose
- `game/src/hud.js` — lit gauges, compass tape, coast chart, mission card
- `game/src/input.js`, `game/src/audio.js` — controls and synthesised sound
- `main.ts` — hands `game/` and `screenshots/` in with a dossier

MIT licensed. Copyright (c) 2026 Fazri.
