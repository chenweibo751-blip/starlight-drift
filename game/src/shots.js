// STARLIGHT DRIFT — staged screenshot states.
// One job: given ?shot=cover|surface|discovery|end, put the game into a
// fixed, deterministic state that shows the game at its best, then stop.
// These are real renders of the game's own code, staged, never edited.

import { SHIP } from './config.js';
import { buildWorld, bodyPosition, allBodies } from './world.js';
import { buildSurface, newRover } from './rover.js';
import { newShip } from './ship.js';

function placeShipNear(game, bodyName) {
  const body = allBodies(game.world).find((b) => b.name === bodyName);
  const pos = bodyPosition(body, game.world.time);
  game.ship.x = pos.x + body.size + 150;
  game.ship.y = pos.y - 60;
  game.ship.vx = 40;
  game.ship.vy = -12;
  game.ship.angle = -0.5;
  game.cam.x = game.ship.x;
  game.cam.y = game.ship.y;
  return body;
}

export function stageShot(game, name, hooks) {
  const { addLog } = hooks;
  // Start a real expedition first, then bend it into the staged state.
  hooks.startExpedition(game);
  game.state.fuel = 78;
  game.state.hull = 86;
  game.state.alloys = 24;
  game.state.data = 96;
  game.state.scans = 4;
  game.state.sol = 11.4;
  game.state.charted = 5;
  game.state.samples = 4;

  if (name === 'cover') {
    // Ship mid-flight near Aurelia, several worlds charted, log full.
    game.world.planets[0].scanned = true;
    game.world.planets[1].scanned = true;
    game.world.planets[3].scanned = true;
    game.world.planets[4].scanned = true;
    game.world.planets[7].scanned = true;
    game.world.planets[3].visited = true;
    placeShipNear(game, 'Aurelia');
    game.ship.thrusting = true;
    game.screen = 'flight';
    addLog(game, 'Charted Cinder: 21 data, 12 alloys. Scorching winds scour the hull.');
    addLog(game, 'Charted Brine: 29 data, 6 alloys. Tidal swells hide the shore.');
    addLog(game, 'Landed on Dune. Rover recovered a crystal (+14 data).');
    addLog(game, 'Slingshot past Frost — free speed, no fuel burned.');
    addLog(game, 'Aurelia ahead. Skim its clouds to refuel.');
  } else if (name === 'surface') {
    // Rover on Dune, one sample glowing nearby, one already taken.
    const dune = game.world.planets[3];
    dune.scanned = true;
    dune.visited = true;
    game.surface = buildSurface(dune, game.world.seed);
    game.rover = newRover(game.surface);
    game.surface.samples[0].taken = true;
    // Park the rover just short of a glowing sample, so it reads at a glance.
    game.rover.x = game.surface.samples[1].x - 140;
    game.screen = 'surface';
    addLog(game, 'Landed on Dune. Rover deployed. Hull −2.');
    addLog(game, 'Rover recovered a fossil (+14 data, +6 alloys).');
    addLog(game, 'Dust storms blind the rover. Drive steady.');
  } else if (name === 'discovery') {
    // The derelict scan modal, mid-discovery.
    const d = game.world.derelict;
    d.scanned = true;
    game.state.data += d.yieldData;
    game.state.alloys += d.yieldAlloys;
    game.state.charted += 1;
    placeShipNear(game, 'SS Meridian');
    game.screen = 'flight';
    game.discovery = {
      title: 'DERELICT FOUND',
      body: 'SS Meridian — Dead ship. Something still hums inside. Yield: 45 data, 20 alloys. Boarded the wreck and found the crew’s last chart: a route to Haven, still warm.',
      reward: '+45 DATA on survey · scan charges left: 4',
    };
    addLog(game, 'Boarded the derelict SS Meridian. Recovered 20 alloys and 45 data.');
    addLog(game, 'Charted Cinder: 21 data, 12 alloys.');
  } else if (name === 'end') {
    // Mission complete: rank, totals, log summary.
    game.state.data = 214;
    game.state.alloys = 58;
    game.state.charted = 9;
    game.state.samples = 11;
    game.state.sol = 30;
    game.world.planets.forEach((p) => {
      p.scanned = true;
    });
    game.world.derelict.scanned = true;
    placeShipNear(game, 'Haven');
    addLog(game, 'Charted Haven: 37 data, 8 alloys. Gentle world. Few surprises.');
    addLog(game, 'Boarded the derelict SS Meridian. Recovered 20 alloys and 45 data.');
    addLog(game, 'Rover recovered a crystal (+14 data, +6 alloys).');
    addLog(game, 'Slingshot past Frost — free speed, no fuel burned.');
    addLog(game, 'Thirty sols are up. The Lumen turns for home.');
    game.state.log = game.log;
    hooks.endExpedition(game, 'Thirty sols are up. The Lumen turns for home.');
  }
}
