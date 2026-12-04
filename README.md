# space-exploration-game-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kauliah/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kauliah/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starward Survey — Voyage of the Kestrel.** A complete original space exploration game: fly the survey ship *Kestrel* across the Vesper Reach, a star system of eight worlds and wonders, and chart them all before your twelve sols run out. Fuel makes every route a decision, discoveries change the next move — the Beacon points at a comet that should not be there — and the outer worlds pay the most survey data. Keyboard and mouse, desktop browser, no network: every file it loads lives under `game/`.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and press Enter to launch. Fly with WASD or the arrow keys, click a world to set the autopilot, press E to scan when you are in range, Space to brake, T to call the tug home when the tanks run dry.

## How it is built

- `game/index.html` — the page; everything is drawn on one canvas.
- `game/src/config.js` — every tuning number and the bodies of the Reach.
- `game/src/world.js` — builds the star system and moves its orbits.
- `game/src/ship.js` — the Kestrel's Newtonian flight and autopilot.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — everything you see: space, HUD, objectives, log.
- `game/src/audio.js` — synthesized WebAudio bleeps, no audio files.
- `game/src/log.js` — the mission log of what was found.
- `game/src/shots.js` — the four screenshot poses (`?shot=flight`, `start`, `scan`, `complete`).
- `game/src/main.js` — the loop, the mission rules, the score.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code in a browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1807xzra&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
