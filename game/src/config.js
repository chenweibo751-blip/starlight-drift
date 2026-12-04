// STARLIGHT DRIFT — tuning, names and palette.
// One job: every number and name the rest of the game reads, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Expedition clock: 30 sols. One sol passes every SOL_SECONDS of real flight time,
// and scans / landings cost extra sols, so every detour is a decision.
export const TOTAL_SOLS = 30;
export const SOL_SECONDS = 24;

// Ship economy.
export const SHIP = {
  startFuel: 100,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  startAlloys: 0,
  startData: 0,
  startScans: 6,
  maxScans: 6,
  thrustAccel: 260, // px/s^2 of thrust
  thrustFuelPerSec: 3.2, // fuel burned while thrusting
  drag: 0.12, // gentle space drag so drift stays controllable
  scanCostSol: 0.4, // sols a scan takes
  landCostSol: 0.6, // sols a landing takes
  launchFuel: 6, // fuel to lift off a surface again
  skimFuelPerSec: 9, // fuel gained skimming a gas giant
  skimHullPerSec: 2.5, // radiation wear while skimming
  slingshotBoost: 1.35, // velocity multiplier on a close pass
  slingshotRadius: 1.9, // in planet radii
};

// Rover economy.
export const ROVER = {
  maxSamples: 3, // samples per surface visit
  sampleData: 14, // xenodata per sample
  sampleAlloys: 6, // alloys per sample
  craterHull: 8, // hull lost hitting a crater at speed
  driveSpeed: 170,
};

// Scoring: Data (xenodata) is the score. Rank bands shown on the end screen.
export const RANKS = [
  { min: 220, title: 'MASTER CARTOGRAPHER' },
  { min: 150, title: 'STAR CHARTIST' },
  { min: 90, title: 'SEASONED SURVEYOR' },
  { min: 40, title: 'ROOKIE DRIFTER' },
  { min: 0, title: 'LOST IN THE VEIL' },
];

// The Veil Reach: one star, nine named planets, a derelict and a comet.
export const STAR = { name: 'Veil', radius: 64 };

export const PLANET_DEFS = [
  { name: 'Cinder', type: 'rocky', orbit: 340, size: 26, data: 18, alloys: 10, hazard: 'Scorching winds scour the hull.' },
  { name: 'Brine', type: 'ocean', orbit: 480, size: 34, data: 26, alloys: 4, hazard: 'Tidal swells hide the shore.' },
  { name: 'Aurelia', type: 'gas', orbit: 640, size: 58, data: 8, alloys: 2, hazard: 'Radiation belts bite while skimming.' },
  { name: 'Dune', type: 'desert', orbit: 800, size: 30, data: 22, alloys: 12, hazard: 'Dust storms blind the rover.' },
  { name: 'Frost', type: 'ice', orbit: 980, size: 32, data: 20, alloys: 8, hazard: 'Brittle ice, deep crevasses.' },
  { name: 'Ember', type: 'volcanic', orbit: 1150, size: 28, data: 30, alloys: 16, hazard: 'Lava flows. Land with care.' },
  { name: 'Gale', type: 'gas', orbit: 1340, size: 62, data: 10, alloys: 2, hazard: 'Storm shear tears at the hull.' },
  { name: 'Haven', type: 'temperate', orbit: 1540, size: 36, data: 34, alloys: 6, hazard: 'Gentle world. Few surprises.' },
  { name: 'Ivo', type: 'ice', orbit: 1760, size: 22, data: 24, alloys: 10, hazard: 'Far out. Long, cold nights.' },
];

export const DERELICT = { name: 'SS Meridian', data: 45, alloys: 20 };
export const COMET = { name: 'Kestrel Comet', data: 18, alloys: 0 };

// Painterly palette: deep ink space, warm starlight, hand-mixed planet hues.
export const PALETTE = {
  spaceTop: '#0a0e24',
  spaceBottom: '#1a1030',
  nebulaA: 'rgba(94, 63, 160, 0.20)',
  nebulaB: 'rgba(28, 110, 130, 0.16)',
  nebulaC: 'rgba(150, 70, 90, 0.12)',
  star: '#ffd9a0',
  hudBg: 'rgba(8, 12, 28, 0.78)',
  hudBorder: 'rgba(150, 190, 255, 0.35)',
  hudText: '#dfe8ff',
  hudDim: '#8fa3cc',
  accent: '#ffc46b',
  good: '#7ee2a8',
  warn: '#ffb454',
  bad: '#ff7a6b',
  logText: '#c9d6f2',
};
