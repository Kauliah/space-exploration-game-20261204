// Starward Survey — the survey ship Kestrel.
// One file, one job: the ship's state, its Newtonian flight, and the
// autopilot that flies it toward a clicked target.

import { SHIP } from './config.js';

export function makeShip() {
  return {
    // Parked in a holding orbit just off Port Meridian, nose to the stars.
    x: 330,
    y: -90,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 2,
    fuel: SHIP.maxFuel,
    thrusting: false,
    braking: false,
    target: null, // a body the autopilot is flying to, or null
    trail: [], // engine exhaust, newest last
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

// Steer the ship for one frame. `ctl` carries the held keys; the
// autopilot takes over when a target is set and no key is held.
export function flyShip(ship, ctl, dt) {
  ship.thrusting = false;
  ship.braking = false;
  const manual = ctl.up || ctl.down || ctl.left || ctl.right || ctl.brake;

  if (ctl.left) ship.heading -= SHIP.turnRate * dt;
  if (ctl.right) ship.heading += SHIP.turnRate * dt;

  if (ctl.up && ship.fuel > 0) {
    burn(ship, ship.heading, SHIP.thrustAccel * dt, SHIP.fuelPerSecond * dt);
  }
  if (ctl.down && ship.fuel > 0) {
    burn(ship, ship.heading + Math.PI, SHIP.thrustAccel * 0.55 * dt, SHIP.fuelPerSecond * 0.6 * dt);
  }

  // Autopilot: turn toward the target, burn while the nose is close to
  // the line, and ease off as the ship closes in.
  if (ship.target && !manual) {
    const dx = ship.target.x - ship.x;
    const dy = ship.target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
    ship.heading += turn;
    if (Math.abs(diff) < 0.5 && dist > ship.target.radius + 90 && ship.fuel > 0) {
      const power = dist > 400 ? 1 : 0.45;
      burn(ship, ship.heading, SHIP.thrustAccel * power * dt, SHIP.fuelPerSecond * power * dt);
    }
    if (dist < ship.target.radius + 70) {
      // Arrived: hold station instead of overshooting the body.
      ship.vx *= 0.94;
      ship.vy *= 0.94;
    }
  }

  if (ctl.brake && ship.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const nx = -ship.vx / speed;
      const ny = -ship.vy / speed;
      ship.vx += nx * SHIP.brakeAccel * dt;
      ship.vy += ny * SHIP.brakeAccel * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.brakeFuelPerSecond * dt);
      ship.braking = true;
    }
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  clampSpeed(ship);

  // The exhaust trail remembers the last second of flight.
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  if (ship.thrusting) {
    ship.trail.push({
      x: ship.x - Math.cos(ship.heading) * 14,
      y: ship.y - Math.sin(ship.heading) * 14,
      life: 0.5,
    });
  }
}

function burn(ship, heading, accel, fuel) {
  ship.vx += Math.cos(heading) * accel;
  ship.vy += Math.sin(heading) * accel;
  ship.fuel = Math.max(0, ship.fuel - fuel);
  ship.thrusting = true;
}

// The tug hauls a stranded ship home: it costs two sols and twenty
// survey data, and the Kestrel wakes up docked at Port Meridian.
export function towHome(ship, system) {
  const port = system.bodies.find((b) => b.id === 'meridian');
  ship.x = port.x + 70;
  ship.y = port.y - 40;
  ship.vx = 0;
  ship.vy = 0;
  ship.heading = Math.atan2(port.y - ship.y, port.x - ship.x);
  ship.fuel = SHIP.maxFuel;
  ship.target = null;
  ship.trail = [];
}
