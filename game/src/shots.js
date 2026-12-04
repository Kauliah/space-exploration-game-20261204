// Starward Survey — screenshot poses.
// One file, one job: put the game into a fixed, photogenic state for
// each ?shot= pose so the entry's screenshots are reproducible renders
// of the game's own code, never a hand-made picture.
//
//   ?shot=start    — the title screen over the whole Reach
//   ?shot=flight   — mid-flight toward Thalassa, log already filling
//   ?shot=scan     — a scan landing on Cinder, banner up
//   ?shot=complete — the mission-complete summary
//
// Every pose starts from a fresh seeded game and then sets ship, bodies
// and log entries directly; nothing here draws anything itself.

import { bodyById, revealHidden, surveyProgress } from './world.js';
import { logEntry } from './log.js';

function parkShipNear(game, body, dx, dy) {
  game.ship.x = body.x + dx;
  game.ship.y = body.y + dy;
  game.ship.vx = 18;
  game.ship.vy = -8;
  game.ship.heading = Math.atan2(body.y - game.ship.y, body.x - game.ship.x);
  game.ship.target = body;
}

export function applyShot(game, name) {
  const { system, ship, mission, log } = game;
  const cinder = bodyById(system, 'cinder');
  const thalassa = bodyById(system, 'thalassa');
  const varkesh = bodyById(system, 'varkesh');
  const halcyon = bodyById(system, 'halcyon');
  const beacon = bodyById(system, 'beacon');
  const ghost = bodyById(system, 'ghost');

  if (name === 'start') {
    game.state = 'title';
    ship.x = 1150;
    ship.y = 640;
    ship.heading = -2.4;
    return;
  }

  game.state = 'playing';
  game.started = true;

  if (name === 'flight') {
    // Sol 4, two worlds charted, en route to Thalassa with the log full.
    mission.sol = 4;
    mission.data = 100;
    mission.helium = 0;
    mission.relics = 0;
    cinder.scanned = true;
    halcyon.scanned = true;
    ship.fuel = 62;
    parkShipNear(game, thalassa, -260, 190);
    logEntry(log, 1, 'Launched from Port Meridian. The Reach is open.', 'info');
    logEntry(log, 1, 'Cinder surveyed: glass deserts, a lost probe.', 'find');
    logEntry(log, 2, 'Boarded the SS Halcyon. Her log ends mid-sentence.', 'find');
    logEntry(log, 3, 'Varkesh storms ahead — helium-3 on the scopes.', 'info');
    logEntry(log, 4, 'Autopilot set for Thalassa. Ocean world below.', 'info');
    game.banner = {
      title: 'DISCOVERY · SS HALCYON',
      text: 'Her log ends mid-sentence: “it followed us home”.',
      age: 0.5,
    };
    return;
  }

  if (name === 'scan') {
    // Mid-scan on Cinder: the ring is half drawn, the log already
    // celebrates the two worlds found before it.
    mission.sol = 2;
    mission.data = 40;
    mission.helium = 0;
    mission.relics = 0;
    ship.fuel = 81;
    parkShipNear(game, cinder, -95, 60);
    ship.vx = 0;
    ship.vy = 0;
    cinder.scanned = false;
    game.scan = { body: cinder, progress: 0.55 };
    logEntry(log, 1, 'Launched from Port Meridian. The Reach is open.', 'info');
    logEntry(log, 1, 'Thalassa surveyed: a reef of singing crystal.', 'find');
    logEntry(log, 2, 'Closing on Cinder. Scanner hot.', 'info');
    return;
  }

  if (name === 'complete') {
    // The whole Reach charted, Ghost Comet found, score on the board.
    mission.sol = 9;
    mission.data = 640;
    mission.helium = 40;
    mission.relics = 1;
    ship.fuel = 34;
    for (const b of system.bodies) if (b.survey) b.scanned = true;
    revealHidden(system, 'ghost');
    parkShipNear(game, beacon, -160, 120);
    logEntry(log, 6, 'The Beacon is pointing — a comet that should not be there.', 'find');
    logEntry(log, 7, 'Nyx surveyed: a frozen garden under the ice.', 'find');
    logEntry(log, 8, 'Ghost Comet found. It is a ship, asleep, waiting for a name.', 'find');
    logEntry(log, 9, 'Survey complete. Every world of the Reach is charted.', 'find');
    const prog = surveyProgress(system);
    mission.score = mission.data + mission.helium * 2 + mission.relics * 60
      + Math.max(0, (mission.sols - mission.sol)) * 15;
    mission.outcome = 'complete';
    game.state = 'complete';
    return;
  }

  // Unknown pose: plain playing state, no staging.
}
