// STARLIGHT DRIFT — the chart of the Veil Reach.
// One job: build the system from a seed, and answer questions about it
// (where is a body, what does a scan cost, what does a landing risk).

import { PLANET_DEFS, DERELICT, COMET, STAR } from './config.js';
import { makeRng } from './random.js';

const TWO_PI = Math.PI * 2;

// Planet hues, hand-mixed per world type so each reads as a place.
const TYPE_HUES = {
  rocky: ['#b0704a', '#7d4a30', '#d99a68'],
  ocean: ['#2e6f9e', '#1d4d73', '#6fb7d9'],
  gas: ['#c9a35e', '#8f6f3a', '#e8cf9a'],
  desert: ['#c98f4e', '#9a6a30', '#e8c184'],
  ice: ['#a8c8d8', '#7ba3bd', '#e4f2f8'],
  volcanic: ['#8a2f22', '#5c1d14', '#e07a3a'],
  temperate: ['#4f8a5a', '#2f5c3a', '#9ac98f'],
};

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const planets = PLANET_DEFS.map((def, i) => {
    const hues = TYPE_HUES[def.type];
    return {
      id: i,
      name: def.name,
      type: def.type,
      orbit: def.orbit,
      size: def.size,
      // Angle and drift are seeded, so the same seed charts the same Reach.
      angle: rng.range(0, TWO_PI),
      orbitSpeed: (rng.range(0.008, 0.02) * (i % 2 === 0 ? 1 : -1)) / Math.sqrt(def.orbit / 340),
      hues,
      yieldData: def.data + rng.int(0, 6),
      yieldAlloys: def.alloys + rng.int(0, 4),
      hazard: def.hazard,
      scanned: false,
      visited: false,
      samplesLeft: 3,
      // Surface flavour: craters / bands / caps drawn from the seed.
      craters: Array.from({ length: rng.int(4, 9) }, () => ({
        a: rng.range(0, TWO_PI),
        r: rng.range(0.15, 0.75),
        s: rng.range(0.08, 0.2),
      })),
      bands: def.type === 'gas' ? rng.int(4, 6) : 0,
    };
  });
  const derelict = {
    id: 'derelict',
    name: DERELICT.name,
    type: 'derelict',
    orbit: 560,
    angle: rng.range(0, TWO_PI),
    orbitSpeed: 0.006,
    size: 14,
    yieldData: DERELICT.data,
    yieldAlloys: DERELICT.alloys,
    hazard: 'Dead ship. Something still hums inside.',
    scanned: false,
    visited: false,
  };
  const comet = {
    id: 'comet',
    name: COMET.name,
    type: 'comet',
    orbit: 1250,
    angle: rng.range(0, TWO_PI),
    orbitSpeed: 0.05,
    size: 10,
    yieldData: COMET.data,
    yieldAlloys: 0,
    hazard: 'A fast, icy wanderer. Match its speed to scan.',
    scanned: false,
    visited: false,
  };
  return { seed, star: STAR, planets, derelict, comet, time: 0 };
}

export function allBodies(world) {
  return [...world.planets, world.derelict, world.comet];
}

// Where a body is right now (world coordinates, star at 0,0).
export function bodyPosition(body, time) {
  const a = body.angle + body.orbitSpeed * time;
  return { x: Math.cos(a) * body.orbit, y: Math.sin(a) * body.orbit };
}

export function nearestBody(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of allBodies(world)) {
    const p = bodyPosition(b, world.time);
    const d = Math.hypot(p.x - x, p.y - y) - b.size;
    if (d < bestD) {
      bestD = d;
      best = { body: b, pos: p, edgeDist: d };
    }
  }
  return best;
}

// Scan economy: a scan costs one charge and reveals yield + hazard.
// Returns null when there is nothing in range or no charges left.
export function scanBody(world, state, body, edgeDist) {
  const SCAN_RANGE = 260;
  if (edgeDist > SCAN_RANGE) return { ok: false, reason: 'Too far to scan — close in first.' };
  if (state.scans <= 0) return { ok: false, reason: 'No scan charges left.' };
  if (body.scanned) return { ok: false, reason: `${body.name} is already charted.` };
  body.scanned = true;
  state.scans -= 1;
  state.data += 2; // a scan itself is worth a little xenodata
  return { ok: true, body };
}

// Landing risk: only scanned rocky / ice / desert / temperate / volcanic worlds
// take the rover, and a blind (unscanned) landing is never offered.
export function canLand(body) {
  if (!body || body.type === 'gas' || body.type === 'derelict' || body.type === 'comet') return false;
  return body.scanned;
}

// Hull risk of touching down: unscanned is impossible, scanned is safe,
// but Ember-class worlds still bite.
export function landingHullRisk(body) {
  if (body.type === 'volcanic') return 12;
  if (body.type === 'ice') return 6;
  return 2;
}

export function rankForData(data, ranks) {
  for (const r of ranks) if (data >= r.min) return r.title;
  return ranks[ranks.length - 1].title;
}
