[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohamad824/best-space-exploration-game-20261204-1200-v1/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohamad824/best-space-exploration-game-20261204-1200-v1/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# GALAXYATLAS: Cartographers of the Verge

You pilot the survey ship **Meridian-9** for the Cartographers' Guild, charting the Verge Spiral — a deterministic galaxy of **109,312 catalog stars** and more than **650,000 procedurally generated planets**, every one of them counted honestly from its star's seed at boot. Recover the **5 Lost Cartographer Relics** scattered toward the galactic core, then reach the **Core Beacon** before the expedition window of **40 sols** ends. Score is Atlas Points, and discoveries build a chain multiplier.

Four modes in one expedition: a 3D-projected **Galaxy Map** where fuel and sols make every route a decision; real-time **System Flight** with drift physics, scanning, stations, mines and solar flares; **Surface** walks on procedurally generated biomes where oxygen drains and procedural creatures wander; and the **Atlas**, your chart of everything found. Each relic reveals the sector of the next, scanning a gas giant unlocks fuel harvesting, creature scans raise sample values, and Data buys Guild upgrades that open deeper routes to the Core.

## How to play

- **Goal:** recover all 5 relics, then jump to the Core Beacon. Grade S–C by sols left and Atlas Points.
- **Lose:** hull reaches 0, or sols run out.
- **Galaxy Map:** drag to rotate, wheel to zoom, click a star within jump range to plot a route, then press JUMP or Enter. Watch the stranded warning — a jump can leave too little fuel to reach any station.
- **System Flight:** WASD or arrows to fly with thrust and drift. Hold the mouse or Space near a planet to scan it and reveal its data card. Press E near a Guild station to dock, refuel, repair and buy upgrades. Press L near a scanned landable planet to land. Collect fuel cells and data probes; dodge mines and telegraphed flare waves.
- **Surface:** WASD to walk. Oxygen drains constantly — farther artifacts pay more but risk the walk back. Hold E near a creature to log it, walk over artifacts to collect them, and press E at the lander to lift off.
- **Atlas:** Tab or M anywhere — chart progress, relics, upgrades and the full discovery log.
- **Zones:** the Outer Verge is safe but poor; the Mid Reach, Inner Drift and Core grow richer and more hazardous. The Core gate needs Engine Range level 2.

## How to run

Open `game/index.html` in a browser, or serve the entry directory with any static file server and visit `game/index.html`. The game is fully self-contained: no network requests, no external assets, sound synthesized with WebAudio. Add `?seed=` to the URL for a different galaxy (for example `game/index.html?seed=42`); the same seed always rebuilds the same world.
