// STARLIGHT DRIFT — rover surface mode.
// One job: the little ground game — drive, dodge craters, collect samples.

import { ROVER } from './config.js';
import { makeRng } from './random.js';

// Build a surface strip for a planet: rolling ground, craters, sample sites.
export function buildSurface(planet, seed) {
  const rng = makeRng(`${seed}:${planet.name}`);
  const width = 2400;
  const ground = [];
  for (let x = 0; x <= width; x += 40) {
    ground.push({ x, h: 30 + rng.range(-26, 26) + Math.sin(x / 260) * 22 });
  }
  const craters = [];
  for (let i = 0; i < 7; i++) {
    craters.push({ x: rng.range(200, width - 200), r: rng.range(26, 52) });
  }
  const samples = [];
  for (let i = 0; i < ROVER.maxSamples; i++) {
    samples.push({ x: rng.range(260, width - 260), taken: false, kind: rng.pick(['xenospore', 'crystal', 'fossil', 'ice core']) });
  }
  return { planet, width, ground, craters, samples, skyHue: planet.hues[0] };
}

export function groundHeightAt(surface, x) {
  const g = surface.ground;
  if (x <= g[0].x) return g[0].h;
  for (let i = 1; i < g.length; i++) {
    if (x <= g[i].x) {
      const t = (x - g[i - 1].x) / (g[i].x - g[i - 1].x);
      return g[i - 1].h + (g[i].h - g[i - 1].h) * t;
    }
  }
  return g[g.length - 1].h;
}

export function newRover(surface) {
  return { x: 120, vx: 0, y: 0, airborne: 0, samples: 0, craterHits: 0 };
}

// One rover step. `drive` is -1, 0 or 1. Returns events that happened.
export function stepRover(rover, surface, state, drive, dt) {
  const events = [];
  rover.vx += drive * ROVER.driveSpeed * 2.2 * dt;
  rover.vx *= 1 - 2.4 * dt;
  rover.x = Math.max(40, Math.min(surface.width - 40, rover.x + rover.vx * dt));
  const groundY = groundHeightAt(surface, rover.x);
  rover.y = groundY;
  // Crater hit at speed costs hull.
  for (const c of surface.craters) {
    if (Math.abs(rover.x - c.x) < c.r && Math.abs(rover.vx) > 90 && rover.airborne <= 0) {
      rover.vx *= -0.4;
      rover.airborne = 0.5;
      rover.craterHits += 1;
      state.hull = Math.max(0, state.hull - ROVER.craterHull);
      events.push({ type: 'crater', hull: -ROVER.craterHull });
    }
  }
  if (rover.airborne > 0) rover.airborne -= dt;
  // Sample pickup.
  for (const s of surface.samples) {
    if (!s.taken && Math.abs(rover.x - s.x) < 34) {
      s.taken = true;
      rover.samples += 1;
      state.data += ROVER.sampleData;
      state.alloys += ROVER.sampleAlloys;
      events.push({ type: 'sample', kind: s.kind, data: ROVER.sampleData, alloys: ROVER.sampleAlloys });
    }
  }
  return events;
}
