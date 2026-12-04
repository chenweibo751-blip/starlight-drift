// STARLIGHT DRIFT — ship flight: thrust, drift, gravity slingshots.
// One job: pure flight physics the game loop and the tests both use.

import { SHIP } from './config.js';

// Gravity of the star and of planets, in world units.
export function gravityAccel(x, y, world) {
  let ax = 0;
  let ay = 0;
  // The star pulls everything inward.
  const dStar = Math.hypot(x, y) || 1;
  const gStar = 52000 / (dStar * dStar + 9000);
  ax += (-x / dStar) * gStar;
  ay += (-y / dStar) * gStar;
  // Planets tug gently — enough to bend a course, never to trap it.
  for (const p of world.planets) {
    const px = Math.cos(p.angle + p.orbitSpeed * world.time) * p.orbit;
    const py = Math.sin(p.angle + p.orbitSpeed * world.time) * p.orbit;
    const dx = px - x;
    const dy = py - y;
    const d = Math.hypot(dx, dy) || 1;
    const g = (p.size * p.size * 0.55) / (d * d + 400);
    ax += (dx / d) * g;
    ay += (dy / d) * g;
  }
  return { ax, ay };
}

// A close pass inside slingshotRadius planet-radii gives free velocity.
// Returns the boost multiplier applied (1 when no slingshot).
export function slingshotCheck(ship, body, pos) {
  const d = Math.hypot(ship.x - pos.x, ship.y - pos.y);
  if (body.type === 'gas' || body.type === 'rocky' || body.type === 'ice') {
    if (d < body.size * SHIP.slingshotRadius && d > body.size * 0.9) {
      return SHIP.slingshotBoost;
    }
  }
  return 1;
}

// Fuel burned by one second of thrusting.
export function thrustFuelCost(seconds) {
  return SHIP.thrustFuelPerSec * seconds;
}

export function newShip() {
  return {
    x: 420,
    y: 0,
    vx: 0,
    vy: -46,
    angle: -Math.PI / 2,
    thrusting: false,
    slingshotFlash: 0,
    skimFlash: 0,
  };
}

// One physics step. `thrust` is {x, y} unit vector or null; `dt` in seconds.
export function stepShip(ship, world, state, thrust, dt) {
  const g = gravityAccel(ship.x, ship.y, world);
  ship.vx += g.ax * dt;
  ship.vy += g.ay * dt;
  ship.thrusting = false;
  if (thrust && state.fuel > 0) {
    ship.vx += thrust.x * SHIP.thrustAccel * dt;
    ship.vy += thrust.y * SHIP.thrustAccel * dt;
    state.fuel = Math.max(0, state.fuel - thrustFuelCost(dt));
    ship.angle = Math.atan2(thrust.y, thrust.x);
    ship.thrusting = true;
  }
  // Gentle drag keeps drift controllable without killing the float.
  ship.vx *= 1 - SHIP.drag * dt;
  ship.vy *= 1 - SHIP.drag * dt;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Slingshot: a close pass multiplies velocity once per pass.
  for (const p of world.planets) {
    const pos = { x: Math.cos(p.angle + p.orbitSpeed * world.time) * p.orbit, y: Math.sin(p.angle + p.orbitSpeed * world.time) * p.orbit };
    const boost = slingshotCheck(ship, p, pos);
    if (boost > 1 && ship.slingshotFlash <= 0) {
      ship.vx *= boost;
      ship.vy *= boost;
      ship.slingshotFlash = 1.2;
    }
  }
  if (ship.slingshotFlash > 0) ship.slingshotFlash -= dt;
  if (ship.skimFlash > 0) ship.skimFlash -= dt;
  return ship;
}

// Skimming a gas giant refuels the ship at the cost of hull (radiation).
// Returns {fuel, hull} gained/lost this step, or null when not skimming.
export function skimStep(ship, world, state, dt) {
  for (const p of world.planets) {
    if (p.type !== 'gas') continue;
    const pos = { x: Math.cos(p.angle + p.orbitSpeed * world.time) * p.orbit, y: Math.sin(p.angle + p.orbitSpeed * world.time) * p.orbit };
    const d = Math.hypot(ship.x - pos.x, ship.y - pos.y);
    if (d < p.size * 2.1 && d > p.size * 0.8 && state.fuel < SHIP.maxFuel) {
      const gain = Math.min(SHIP.skimFuelPerSec * dt, SHIP.maxFuel - state.fuel);
      state.fuel += gain;
      state.hull = Math.max(0, state.hull - SHIP.skimHullPerSec * dt);
      ship.skimFlash = 0.4;
      return { fuel: gain, hull: -SHIP.skimHullPerSec * dt };
    }
  }
  return null;
}
