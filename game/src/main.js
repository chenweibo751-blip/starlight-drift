// STARLIGHT DRIFT — game loop and state machine.
// One job: own the screens (title → flight → surface → pause → end),
// run the clock, and wire input, physics, rendering and sound together.

import { VIEW_W, VIEW_H, TOTAL_SOLS, SOL_SECONDS, SHIP, RANKS } from './config.js';
import { buildWorld, nearestBody, scanBody, canLand, landingHullRisk, rankForData } from './world.js';
import { newShip, stepShip, skimStep } from './ship.js';
import { buildSurface, newRover, stepRover } from './rover.js';
import { drawSpaceScene, drawSurface } from './render.js';
import { drawHud, drawLog, drawHint, drawDiscoveryModal, drawTitle, drawPause, drawEnd, inRect } from './ui.js';
import { createInput } from './input.js';
import { startAudio, playScanPing, playDiscovery, playSample, playHurt, playClick, playThrust } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'veil-2026';
const shotName = params.get('shot') || '';

export const game = {
  screen: 'title', // title | flight | surface | pause | end
  world: buildWorld(seed),
  ship: newShip(),
  state: freshState(),
  surface: null,
  rover: null,
  discovery: null,
  log: [],
  endReason: '',
  cam: { x: 420, y: 0 },
  t: 0,
  skimming: false,
  thrustSoundAt: 0,
};

function freshState() {
  return { fuel: SHIP.startFuel, hull: SHIP.startHull, alloys: 0, data: 0, scans: SHIP.startScans, sol: 0, charted: 0, samples: 0 };
}

export function addLog(game, text) {
  const sol = Math.min(TOTAL_SOLS, Math.floor(game.state.sol) + 1);
  game.log.push(`Sol ${sol} — ${text}`);
  if (game.log.length > 40) game.log.shift();
}

function endExpedition(game, reason) {
  game.screen = 'end';
  game.endReason = reason;
  game.state.log = game.log;
}

function startExpedition(game) {
  game.world = buildWorld(seed);
  game.ship = newShip();
  game.state = freshState();
  game.log = [];
  game.surface = null;
  game.rover = null;
  game.discovery = null;
  game.screen = 'flight';
  addLog(game, 'SS Lumen departs. The Veil Reach awaits.');
}

function tryScan(game) {
  const near = nearestBody(game.world, game.ship.x, game.ship.y);
  if (!near) return;
  const res = scanBody(game.world, game.state, near.body, near.edgeDist);
  if (!res.ok) {
    addLog(game, res.reason);
    return;
  }
  game.state.sol += 0.4;
  game.state.charted += 1;
  playScanPing();
  const b = near.body;
  const kind = b.type === 'derelict' ? 'derelict' : b.type === 'comet' ? 'comet' : 'world';
  game.discovery = {
    title: b.type === 'derelict' ? 'DERELICT FOUND' : b.type === 'comet' ? 'COMET TRACKED' : `${b.name.toUpperCase()} CHARTED`,
    body: `${b.name} — ${b.hazard} Yield: ${b.yieldData} data, ${b.yieldAlloys} alloys.` +
      (b.type === 'gas' ? ' Skim its clouds to refuel.' : canLand(b) ? ' Landable. Press L to take the rover down.' : ''),
    reward: `+${b.yieldData} DATA on survey · scan charges left: ${game.state.scans}`,
  };
  game.state.data += b.yieldData;
  if (b.type === 'derelict') {
    game.state.alloys += b.yieldAlloys;
    playDiscovery();
    addLog(game, `Boarded the derelict ${b.name}. Recovered ${b.yieldAlloys} alloys and ${b.yieldData} data.`);
  } else {
    addLog(game, `Charted ${b.name}: ${b.yieldData} data, ${b.yieldAlloys} alloys. ${b.hazard}`);
  }
}

function tryLand(game) {
  const near = nearestBody(game.world, game.ship.x, game.ship.y);
  if (!near) return;
  const b = near.body;
  if (!b.scanned) {
    addLog(game, `${b.name} is uncharted — scan it before landing.`);
    return;
  }
  if (!canLand(b)) {
    addLog(game, `${b.name} cannot take the rover.`);
    return;
  }
  if (near.edgeDist > 120) {
    addLog(game, `Too far from ${b.name} to land — close in first.`);
    return;
  }
  const risk = landingHullRisk(b);
  game.state.hull = Math.max(0, game.state.hull - risk);
  game.state.sol += 0.6;
  game.surface = buildSurface(b, seed);
  game.rover = newRover(game.surface);
  b.visited = true;
  game.screen = 'surface';
  playClick();
  addLog(game, `Landed on ${b.name}. Rover deployed. Hull −${risk}.`);
}

function liftOff(game) {
  if (game.state.fuel < SHIP.launchFuel) {
    addLog(game, 'Not enough fuel to lift off. The rover stays.');
    return;
  }
  game.state.fuel -= SHIP.launchFuel;
  game.state.sol += 0.3;
  game.screen = 'flight';
  addLog(game, `Lifted off ${game.surface.planet.name}. Back to the drift.`);
}

function updateFlight(game, dt) {
  game.world.time += dt;
  game.state.sol += dt / SOL_SECONDS;
  const thrust = input.thrustVector();
  stepShip(game.ship, game.world, game.state, thrust, dt);
  if (thrust && game.t - game.thrustSoundAt > 0.4) {
    game.thrustSoundAt = game.t;
    playThrust();
  }
  const skim = skimStep(game.ship, game.world, game.state, dt);
  if (skim && !game.skimming) addLog(game, 'Skimming a gas giant — refuelling, hull wearing.');
  game.skimming = !!skim;
  // Camera follows the ship.
  game.cam.x += (game.ship.x - game.cam.x) * Math.min(1, dt * 3);
  game.cam.y += (game.ship.y - game.cam.y) * Math.min(1, dt * 3);
  // End conditions.
  if (game.state.sol >= TOTAL_SOLS) endExpedition(game, 'Thirty sols are up. The Lumen turns for home.');
  else if (game.state.fuel <= 0) endExpedition(game, 'Tanks dry. The Lumen drifts among the stars.');
  else if (game.state.hull <= 0) endExpedition(game, 'Hull failure. A rescue beacon is all that is left.');
}

function updateSurface(game, dt) {
  game.state.sol += dt / SOL_SECONDS;
  const events = stepRover(game.rover, game.surface, game.state, input.roverDrive(), dt);
  for (const ev of events) {
    if (ev.type === 'sample') {
      playSample();
      game.state.samples += 1;
      addLog(game, `Rover recovered a ${ev.kind} (+${ev.data} data, +${ev.alloys} alloys).`);
    } else if (ev.type === 'crater') {
      playHurt();
      addLog(game, `Rover hit a crater. Hull −${-ev.hull}.`);
    }
  }
  if (game.state.sol >= TOTAL_SOLS) endExpedition(game, 'Thirty sols are up. The Lumen turns for home.');
  else if (game.state.hull <= 0) endExpedition(game, 'Hull failure. A rescue beacon is all that is left.');
}

function hintText(game) {
  const near = nearestBody(game.world, game.ship.x, game.ship.y);
  if (!near || near.edgeDist > 400) return 'Thrust to fly · the Reach is wide, fuel is not';
  const b = near.body;
  if (!b.scanned) return `${b.name} uncharted — press E to scan (${Math.round(near.edgeDist)} away)`;
  if (b.type === 'gas') return `${b.name} — skim its clouds to refuel (radiation wears the hull)`;
  if (canLand(b)) return `${b.name} charted — press L to land the rover`;
  return `${b.name} charted — ${b.yieldData} data, ${b.yieldAlloys} alloys`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  game.t += dt;
  const click = input.takeClick();

  if (game.screen === 'title') {
    drawSpaceScene(ctx, game.world, game.ship, { x: 420, y: 0 }, game.t);
    const btns = drawTitle(ctx, game.t);
    if (click && inRect(click, btns.start)) {
      startAudio();
      playClick();
      startExpedition(game);
    }
  } else if (game.screen === 'flight') {
    if (game.discovery) {
      drawSpaceScene(ctx, game.world, game.ship, game.cam, game.t);
      drawHud(ctx, game.state);
      drawLog(ctx, game.log);
      drawDiscoveryModal(ctx, game.discovery);
      if (input.wasPressed('Enter') || click) game.discovery = null;
    } else {
      updateFlight(game, dt);
      drawSpaceScene(ctx, game.world, game.ship, game.cam, game.t);
      drawHud(ctx, game.state);
      drawLog(ctx, game.log);
      drawHint(ctx, hintText(game));
      if (input.wasPressed('e')) tryScan(game);
      if (input.wasPressed('l')) tryLand(game);
      if (input.wasPressed('p')) game.screen = 'pause';
      if (input.wasPressed('r')) startExpedition(game);
    }
  } else if (game.screen === 'surface') {
    updateSurface(game, dt);
    drawSurface(ctx, game.surface, game.rover, game.t);
    drawHud(ctx, game.state);
    drawLog(ctx, game.log);
    if (input.wasPressed('q')) liftOff(game);
    if (input.wasPressed('p')) game.screen = 'pause';
  } else if (game.screen === 'pause') {
    drawSpaceScene(ctx, game.world, game.ship, game.cam, game.t);
    const btns = drawPause(ctx);
    if (click && inRect(click, btns.resume)) game.screen = game.surface ? 'surface' : 'flight';
    if (input.wasPressed('p') || input.wasPressed('Escape')) game.screen = game.surface ? 'surface' : 'flight';
    if (input.wasPressed('r')) startExpedition(game);
  } else if (game.screen === 'end') {
    drawSpaceScene(ctx, game.world, game.ship, game.cam, game.t);
    const rank = rankForData(game.state.data, RANKS);
    const btns = drawEnd(ctx, game.state, rank, game.endReason);
    if (click && inRect(click, btns.restart)) startExpedition(game);
    if (input.wasPressed('r')) startExpedition(game);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshots: ?shot=cover|surface|discovery|end&seed=N renders a
// fixed, deterministic state once, then flags itself ready.
if (shotName) {
  stageShot(game, shotName, { addLog, startExpedition, endExpedition });
  window.__shotReady = true;
}

requestAnimationFrame(frame);
