// STARLIGHT DRIFT — logic tests for the world chart.
// Run: node --test tests/

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, bodyPosition, scanBody, canLand, landingHullRisk, allBodies } from '../game/src/world.js';
import { thrustFuelCost, slingshotCheck, newShip } from '../game/src/ship.js';
import { SHIP, ROVER } from '../game/src/config.js';
import { buildSurface, stepRover, newRover } from '../game/src/rover.js';

function freshState() {
  return { fuel: 100, hull: 100, alloys: 0, data: 0, scans: 6, sol: 0, charted: 0, samples: 0 };
}

test('world: same seed charts the same Reach', () => {
  const a = buildWorld('veil-2026');
  const b = buildWorld('veil-2026');
  assert.equal(a.planets.length, 9);
  for (let i = 0; i < 9; i++) {
    assert.equal(a.planets[i].angle, b.planets[i].angle);
    assert.equal(a.planets[i].yieldData, b.planets[i].yieldData);
  }
  assert.notEqual(buildWorld('veil-2026').planets[0].angle, buildWorld('other-seed').planets[0].angle);
});

test('world: nine named planets plus derelict and comet', () => {
  const w = buildWorld('veil-2026');
  assert.equal(new Set(w.planets.map((p) => p.name)).size, 9);
  assert.equal(allBodies(w).length, 11);
  assert.equal(w.derelict.name, 'SS Meridian');
  assert.equal(w.comet.name, 'Kestrel Comet');
});

test('world: planets orbit the star at their orbit radius', () => {
  const w = buildWorld('veil-2026');
  for (const p of w.planets) {
    const pos = bodyPosition(p, 0);
    assert.ok(Math.abs(Math.hypot(pos.x, pos.y) - p.orbit) < 0.001);
  }
});

test('scan economy: a scan costs one charge and reveals the yield', () => {
  const w = buildWorld('veil-2026');
  const state = freshState();
  const body = w.planets[0];
  const ok = scanBody(w, state, body, 100);
  assert.equal(ok.ok, true);
  assert.equal(body.scanned, true);
  assert.equal(state.scans, 5);
  assert.equal(state.data, 2);
  // Second scan of the same world is refused.
  assert.equal(scanBody(w, state, body, 100).ok, false);
  assert.equal(state.scans, 5);
});

test('scan economy: too far, or no charges, refuses', () => {
  const w = buildWorld('veil-2026');
  const state = freshState();
  assert.equal(scanBody(w, state, w.planets[0], 999).ok, false);
  state.scans = 0;
  assert.equal(scanBody(w, state, w.planets[0], 100).ok, false);
});

test('landing risk: only scanned landable worlds take the rover', () => {
  const w = buildWorld('veil-2026');
  const gas = w.planets.find((p) => p.type === 'gas');
  assert.equal(canLand(gas), false);
  const rocky = w.planets.find((p) => p.type === 'rocky');
  assert.equal(canLand(rocky), false); // unscanned: no blind landing
  rocky.scanned = true;
  assert.equal(canLand(rocky), true);
  assert.equal(canLand(w.derelict), false);
  assert.equal(canLand(w.comet), false);
});

test('landing risk: volcanic worlds bite hardest', () => {
  const w = buildWorld('veil-2026');
  const volc = w.planets.find((p) => p.type === 'volcanic');
  const ice = w.planets.find((p) => p.type === 'ice');
  assert.ok(landingHullRisk(volc) > landingHullRisk(ice));
  assert.equal(landingHullRisk(volc), 12);
});

test('fuel math: thrust burns fuel at the tuned rate', () => {
  assert.equal(thrustFuelCost(1), SHIP.thrustFuelPerSec);
  assert.equal(thrustFuelCost(10), SHIP.thrustFuelPerSec * 10);
  // Ten seconds of thrust leaves 68 fuel from a full tank.
  assert.equal(100 - thrustFuelCost(10), 68);
});

test('slingshot: close pass boosts, far pass does not', () => {
  const w = buildWorld('veil-2026');
  const p = w.planets[0];
  const pos = bodyPosition(p, 0);
  const ship = newShip();
  ship.x = pos.x + p.size * 1.5;
  ship.y = pos.y;
  assert.equal(slingshotCheck(ship, p, pos), SHIP.slingshotBoost);
  ship.x = pos.x + p.size * 10;
  assert.equal(slingshotCheck(ship, p, pos), 1);
});

test('rover: collecting a sample pays data and alloys', () => {
  const w = buildWorld('veil-2026');
  const surface = buildSurface(w.planets[3], 'veil-2026');
  const rover = newRover(surface);
  const state = freshState();
  const sample = surface.samples[0];
  rover.x = sample.x;
  rover.vx = 0;
  const events = stepRover(rover, surface, state, 0, 0.016);
  assert.equal(events.some((e) => e.type === 'sample'), true);
  assert.equal(state.data, ROVER.sampleData);
  assert.equal(state.alloys, ROVER.sampleAlloys);
  assert.equal(rover.samples, 1);
});

test('rover: surface is deterministic for a planet and seed', () => {
  const w = buildWorld('veil-2026');
  const a = buildSurface(w.planets[3], 'veil-2026');
  const b = buildSurface(w.planets[3], 'veil-2026');
  assert.deepEqual(a.ground, b.ground);
  assert.deepEqual(a.samples.map((s) => s.x), b.samples.map((s) => s.x));
});
