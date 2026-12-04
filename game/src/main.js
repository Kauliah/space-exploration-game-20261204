// Starward Survey — the game loop and the rules of the mission.
// One file, one job: own the state machine (title / playing / complete /
// failed), run each frame, resolve scans, and keep the score.

import { MISSION_SOLS, PANEL_X, SCAN, SHIP, SOL_SECONDS, TUG, VIEW_H, VIEW_W } from './config.js';
import { buildSystem, bodyById, nearestBody, revealHidden, surveyProgress, tickSystem } from './world.js';
import { flyShip, makeShip, towHome } from './ship.js';
import { makeAudio } from './audio.js';
import { makeCamera, render, screenToWorld, updateCamera } from './render.js';
import { makeInput, takeClick, takePresses } from './input.js';
import { logEntry, makeLog } from './log.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || 7);
const SHOT = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const audio = makeAudio();
const input = makeInput(canvas);

function newGame() {
  const system = buildSystem(SEED);
  const ship = makeShip();
  const log = makeLog();
  const game = {
    state: 'title',
    started: false,
    system,
    ship,
    log,
    cam: makeCamera(),
    mission: {
      sol: 1,
      sols: MISSION_SOLS,
      timeInSol: 0,
      data: 0,
      helium: 0,
      relics: 0,
      score: 0,
      outcome: null,
      reason: '',
      canScan: false,
    },
    scan: null,
    banner: null,
    time: 0,
    scanButton: { x: PANEL_X + 16, y: VIEW_H - 62, w: 136, h: 40 },
    tugButton: { x: PANEL_X + 164, y: VIEW_H - 62, w: 136, h: 40 },
  };
  logEntry(log, 1, 'Kestrel cleared for departure. Survey the Reach.', 'info');
  if (SHOT) applyShot(game, SHOT);
  return game;
}

let game = newGame();

// --- scanning -----------------------------------------------------------

function startScan() {
  const near = nearestBody(game.system, game.ship.x, game.ship.y, SHIP.scanRange);
  if (!near || near.body.scanned || game.scan) return;
  game.scan = { body: near.body, progress: 0 };
  audio.scanTick();
}

function finishScan() {
  const body = game.scan.body;
  game.scan = null;
  body.scanned = true;
  const dist = body.orbit;
  const gained = body.data + Math.round(dist * SCAN.distanceBonusPerUnit);
  game.mission.data += gained;
  game.ship.fuel = Math.min(SHIP.maxFuel, game.ship.fuel + SCAN.fuelScoop);
  let extra = `Survey data +${gained}.`;
  if (body.fuel) {
    game.mission.helium += body.fuel;
    game.ship.fuel = Math.min(SHIP.maxFuel, game.ship.fuel + body.fuel);
    extra += ` Helium-3 +${body.fuel} — tanks refilled.`;
  }
  if (body.relic) {
    game.mission.relics += 1;
    game.mission.data += SCAN.relicBonus;
    extra += ` Relic recovered (+${SCAN.relicBonus} data).`;
  }
  logEntry(game.log, game.mission.sol, `${body.name}: ${body.blurb}`, 'find');
  game.banner = { title: `DISCOVERY · ${body.name.toUpperCase()}`, text: extra, age: 0 };
  audio.discovery();
  if (body.reveals) {
    const hidden = revealHidden(game.system, body.reveals);
    if (hidden) {
      logEntry(game.log, game.mission.sol, `New contact on the scopes: ${hidden.name}, far out past the Beacon.`, 'warn');
    }
  }
  checkComplete();
}

function checkComplete() {
  const prog = surveyProgress(game.system);
  if (prog.done < prog.total) return;
  endMission('complete', '');
}

function endMission(outcome, reason) {
  if (game.state !== 'playing') return;
  game.state = outcome;
  game.mission.outcome = outcome;
  game.mission.reason = reason;
  game.scan = null;
  const prog = surveyProgress(game.system);
  game.mission.score = game.mission.data
    + game.mission.helium * 2
    + game.mission.relics * 60
    + prog.pct * 2
    + Math.max(0, game.mission.sols - game.mission.sol) * 15;
  audio.stopHum();
  if (outcome === 'complete') audio.discovery();
  else audio.warning();
}

// --- input --------------------------------------------------------------

function inButton(btn, x, y) {
  return x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}

function handleClick(click) {
  if (!click) return;
  if (game.state === 'title') return;
  if (inButton(game.scanButton, click.x, click.y)) {
    startScan();
    return;
  }
  if (inButton(game.tugButton, click.x, click.y)) {
    callTug();
    return;
  }
  if (click.x > PANEL_X) return; // the panel is readouts, not space
  const world = screenToWorld(game.cam, click.x, click.y);
  const near = nearestBody(game.system, world.x, world.y, 90);
  if (near) {
    game.ship.target = near.body;
    audio.click();
  } else {
    game.ship.target = null;
  }
}

function callTug() {
  if (game.state !== 'playing') return;
  const m = game.mission;
  if (m.sol + TUG.sols > m.sols) {
    logEntry(game.log, m.sol, 'Tug refused: not enough sols left to tow.', 'warn');
    audio.warning();
    return;
  }
  m.sol += TUG.sols;
  m.data = Math.max(0, m.data - TUG.data);
  towHome(game.ship, game.system);
  logEntry(game.log, m.sol, `Tug hauled the Kestrel home (−${TUG.sols} sols, −${TUG.data} data). Tanks full.`, 'warn');
  audio.warning();
}

// --- frame --------------------------------------------------------------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.banner) game.banner.age += dt;

  const pressed = takePresses(input);
  const click = takeClick(input);

  if (pressed.Enter && game.state === 'title') {
    game.state = 'playing';
    game.started = true;
    audio.unlock();
    audio.startHum();
    logEntry(game.log, 1, 'Engines lit. The Reach is open.', 'info');
  }
  if (pressed.KeyR && (game.state === 'complete' || game.state === 'failed')) {
    game = newGame();
    game.state = 'playing';
    game.started = true;
    audio.startHum();
  }
  if (pressed.KeyM) {
    const muted = audio.toggleMute();
    logEntry(game.log, game.mission.sol, muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
  if (pressed.KeyE && game.state === 'playing') startScan();
  if (pressed.KeyT && game.state === 'playing') callTug();

  handleClick(click);

  if (game.state === 'playing') {
    tickSystem(game.system, dt);
    flyShip(game.ship, input, dt);
    updateCamera(game.cam, game.ship);

    // The mission clock: a sol passes, the Reach gets one sol older.
    const m = game.mission;
    m.timeInSol += dt;
    if (m.timeInSol >= SOL_SECONDS) {
      m.timeInSol = 0;
      m.sol += 1;
      if (m.sol > m.sols) {
        endMission('failed', 'The twelve sols are spent. The Reach keeps its secrets — for now.');
      }
    }

    // Stranded: no fuel, far from home, drifting. The tug is the way out.
    const port = bodyById(game.system, 'meridian');
    const homeDist = Math.hypot(game.ship.x - port.x, game.ship.y - port.y);
    const speed = Math.hypot(game.ship.vx, game.ship.vy);
    if (game.ship.fuel <= 0 && homeDist > 200 && speed < 5 && !game.strandedWarned) {
      game.strandedWarned = true;
      logEntry(game.log, m.sol, 'Tanks dry and drifting. Press T to call the tug.', 'warn');
      audio.warning();
    }
    if (game.ship.fuel > 0 || homeDist <= 200) game.strandedWarned = false;

    // Docking at Port Meridian refuels the Kestrel, free of charge.
    if (homeDist < port.radius + 60) {
      if (game.ship.fuel < SHIP.maxFuel) {
        game.ship.fuel = SHIP.maxFuel;
        logEntry(game.log, m.sol, 'Docked at Port Meridian. Tanks refilled.', 'info');
        audio.scanDone();
      }
    }

    // A scan in progress ticks forward; finishing it lands the discovery.
    if (game.scan) {
      game.scan.progress += dt / SHIP.scanSeconds;
      if (Math.floor(game.scan.progress * 4) !== Math.floor((game.scan.progress - dt / SHIP.scanSeconds) * 4)) {
        audio.scanTick();
      }
      if (game.scan.progress >= 1) finishScan();
    }

    const near = nearestBody(game.system, game.ship.x, game.ship.y, SHIP.scanRange);
    m.canScan = Boolean(near && !near.body.scanned && !game.scan);
    game.nearBody = near ? near.body : null;
  }

  render(ctx, game, game.time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
