// Starward Survey — the Vesper Reach itself.
// One file, one job: build the star system from the config, move its
// bodies along their orbits, and answer "what is near the ship?".

import { BODIES, STAR } from './config.js';
import { makeNebulae, makeStars } from './random.js';

export function buildSystem(seed) {
  const bodies = BODIES.map((def) => ({
    ...def,
    x: Math.cos(def.angle) * def.orbit,
    y: Math.sin(def.angle) * def.orbit,
    scanned: false,
    revealed: !def.hidden,
  }));
  return {
    seed,
    star: { ...STAR, x: 0, y: 0 },
    bodies,
    stars: makeStars(seed, 420, 2100),
    nebulae: makeNebulae(seed),
    elapsed: 0,
  };
}

// Advance every orbit by dt seconds. Planets keep their own slow pace,
// so the map you memorised is never quite the map you return to.
export function tickSystem(system, dt) {
  system.elapsed += dt;
  for (const body of system.bodies) {
    const a = body.angle + body.speed * dt;
    body.angle = a;
    body.x = Math.cos(a) * body.orbit;
    body.y = Math.sin(a) * body.orbit;
  }
}

export function bodyById(system, id) {
  return system.bodies.find((b) => b.id === id);
}

// The closest revealed body within range of a point, or null.
export function nearestBody(system, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const body of system.bodies) {
    if (!body.revealed) continue;
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best ? { body: best, dist: bestDist } : null;
}

export function surveyProgress(system) {
  const targets = system.bodies.filter((b) => b.survey);
  const done = targets.filter((b) => b.scanned).length;
  return { done, total: targets.length, pct: Math.round((done / targets.length) * 100) };
}

// The Beacon's discovery: a comet that was never on any chart.
export function revealHidden(system, id) {
  const body = bodyById(system, id);
  if (body) body.revealed = true;
  return body;
}
