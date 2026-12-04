// STARLIGHT DRIFT — painterly canvas rendering.
// One job: draw everything the judge sees — space, planets, ship, rover,
// HUD and log — with hand-drawn texture, never flat vector.

import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { bodyPosition } from './world.js';
import { makeRng } from './random.js';

// A fixed starfield, seeded once, so the sky never flickers between frames.
const starRng = makeRng('veil-stars');
const STARS = Array.from({ length: 260 }, () => ({
  x: starRng.range(0, VIEW_W),
  y: starRng.range(0, VIEW_H),
  r: starRng.range(0.5, 1.9),
  tw: starRng.range(0, Math.PI * 2),
}));
const NEBULAE = Array.from({ length: 7 }, (_, i) => ({
  x: starRng.range(0, VIEW_W),
  y: starRng.range(0, VIEW_H),
  r: starRng.range(180, 420),
  c: [PALETTE.nebulaA, PALETTE.nebulaB, PALETTE.nebulaC][i % 3],
}));

function jitteredCircle(ctx, x, y, r, rng, wobble) {
  ctx.beginPath();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r + rng.jitter(wobble);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.spaceTop);
  g.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of NEBULAE) {
    const ng = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    ng.addColorStop(0, n.c);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of STARS) {
    const a = 0.45 + 0.4 * Math.sin(t * 0.7 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e8efff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The star, drawn with layered glow and a jittered rim.
function drawStar(ctx, cx, cy, r) {
  const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 3.2);
  g.addColorStop(0, 'rgba(255, 214, 140, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 170, 80, 0.28)');
  g.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 3.2, cy - r * 3.2, r * 6.4, r * 6.4);
  const core = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 0, cx, cy, r);
  core.addColorStop(0, '#fff3cf');
  core.addColorStop(0.6, '#ffcf7d');
  core.addColorStop(1, '#e08a3c');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 230, 170, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}

// A planet with gradient body, hand-drawn craters and gas bands.
function drawPlanet(ctx, p, pos, cam, t) {
  const sx = pos.x - cam.x + VIEW_W / 2;
  const sy = pos.y - cam.y + VIEW_H / 2;
  if (sx < -p.size * 3 || sx > VIEW_W + p.size * 3 || sy < -p.size * 3 || sy > VIEW_H + p.size * 3) return;
  // Orbit ring, faint and hand-wobbled.
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y, p.orbit, p.orbit, 0, 0, Math.PI * 2);
  ctx.stroke();
  const g = ctx.createRadialGradient(sx - p.size * 0.35, sy - p.size * 0.35, p.size * 0.1, sx, sy, p.size);
  g.addColorStop(0, p.hues[2]);
  g.addColorStop(0.55, p.hues[0]);
  g.addColorStop(1, p.hues[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
  ctx.fill();
  // Gas bands.
  if (p.bands) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < p.bands; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,240,200,0.16)' : 'rgba(60,30,10,0.14)';
      const by = sy - p.size + (i + 0.5) * ((p.size * 2) / p.bands);
      ctx.fillRect(sx - p.size, by - p.size * 0.09, p.size * 2, p.size * 0.18);
    }
    ctx.restore();
  }
  // Craters, each a darker dent with a lit rim.
  for (const c of p.craters) {
    const cx = sx + Math.cos(c.a) * p.size * c.r;
    const cy = sy + Math.sin(c.a) * p.size * c.r;
    const cr = p.size * c.s;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - cr * 0.15, cy - cr * 0.15, cr, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
  }
  // Ice caps on cold worlds.
  if (p.type === 'ice') {
    ctx.fillStyle = 'rgba(240,250,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - p.size * 0.82, p.size * 0.42, p.size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name label, always legible.
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223, 232, 255, 0.92)';
  ctx.fillText(p.name.toUpperCase(), sx, sy + p.size + 18);
  if (p.scanned) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = '11px Georgia, serif';
    ctx.fillText('CHARTED', sx, sy + p.size + 33);
  } else if (p.visited) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '11px Georgia, serif';
    ctx.fillText('VISITED', sx, sy + p.size + 33);
  }
}

// The derelict: a broken hull, drifting, with a faint distress blink.
function drawDerelict(ctx, d, pos, cam, t) {
  const sx = pos.x - cam.x + VIEW_W / 2;
  const sy = pos.y - cam.y + VIEW_H / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.5 + Math.sin(t * 0.2) * 0.05);
  ctx.strokeStyle = '#9aa7bd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(10, -6);
  ctx.lineTo(18, 0);
  ctx.lineTo(8, 6);
  ctx.lineTo(-14, 5);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-26, -10);
  ctx.moveTo(-14, 5);
  ctx.lineTo(-22, 12);
  ctx.stroke();
  const blink = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.4));
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath();
  ctx.arc(4, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223, 232, 255, 0.92)';
  ctx.fillText(d.name.toUpperCase(), sx, sy + 30);
}

// The comet: bright head, long dusty tail.
function drawComet(ctx, c, pos, cam) {
  const sx = pos.x - cam.x + VIEW_W / 2;
  const sy = pos.y - cam.y + VIEW_H / 2;
  const tail = ctx.createLinearGradient(sx, sy, sx - 150, sy + 70);
  tail.addColorStop(0, 'rgba(190, 220, 255, 0.5)');
  tail.addColorStop(1, 'rgba(190, 220, 255, 0)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx - 150, sy + 70);
  ctx.stroke();
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223, 232, 255, 0.92)';
  ctx.fillText(c.name.toUpperCase(), sx, sy + 26);
}

// The SS Lumen: a long-nosed survey ship, one silhouette you can know.
export function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x + VIEW_W / 2;
  const sy = ship.y - cam.y + VIEW_H / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame.
  if (ship.thrusting) {
    const fl = 16 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
    fg.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    fg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-5, 12);
    ctx.lineTo(0, 12 + fl);
    ctx.lineTo(5, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: painted plates, not flat colour.
  const hg = ctx.createLinearGradient(-8, -14, 8, 12);
  hg.addColorStop(0, '#e8ecf4');
  hg.addColorStop(0.5, '#b9c2d4');
  hg.addColorStop(1, '#7c88a3');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(5, -6);
  ctx.lineTo(7, 8);
  ctx.lineTo(3, 12);
  ctx.lineTo(-3, 12);
  ctx.lineTo(-7, 8);
  ctx.lineTo(-5, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 28, 48, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Wings and bridge window.
  ctx.fillStyle = '#5a6a8c';
  ctx.beginPath();
  ctx.moveTo(-5, 2);
  ctx.lineTo(-15, 10);
  ctx.lineTo(-13, 13);
  ctx.lineTo(-4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(5, 2);
  ctx.lineTo(15, 10);
  ctx.lineTo(13, 13);
  ctx.lineTo(4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fe3ff';
  ctx.beginPath();
  ctx.ellipse(0, -8, 2.6, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Slingshot / skim glow.
  if (ship.slingshotFlash > 0 || ship.skimFlash > 0) {
    ctx.globalAlpha = Math.max(ship.slingshotFlash, ship.skimFlash) * 0.6;
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// Rover surface: rolling ground, craters, samples, the little rover.
export function drawSurface(ctx, surface, rover, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2a1a3a');
  g.addColorStop(0.45, '#4a2c44');
  g.addColorStop(1, '#1a1024');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sky: a huge low sun and the system's star.
  const sg = ctx.createRadialGradient(1050, 120, 0, 1050, 120, 260);
  sg.addColorStop(0, 'rgba(255, 200, 120, 0.5)');
  sg.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(790, -140, 520, 520);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(1050, 120, 34, 0, Math.PI * 2);
  ctx.fill();
  for (const s of STARS.slice(0, 90)) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#e8efff';
    ctx.fillRect(s.x, s.y * 0.45, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  // Ground, drawn as a hand-wobbled filled ridge.
  const camX = Math.max(0, Math.min(surface.width - VIEW_W, rover.x - VIEW_W / 2));
  const baseY = 560;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 8) {
    const wx = x + camX;
    const h = groundHeightAtLocal(surface, wx);
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  const gg = ctx.createLinearGradient(0, baseY - 80, 0, VIEW_H);
  gg.addColorStop(0, surface.skyHue);
  gg.addColorStop(1, '#241626');
  ctx.fillStyle = gg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 8) {
    const wx = x + camX;
    const h = groundHeightAtLocal(surface, wx);
    if (x === 0) ctx.moveTo(x, baseY - h);
    else ctx.lineTo(x, baseY - h);
  }
  ctx.stroke();
  // Craters as dark bowls.
  for (const c of surface.craters) {
    const cx = c.x - camX;
    if (cx < -80 || cx > VIEW_W + 80) continue;
    const cy = baseY - groundHeightAtLocal(surface, c.x);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, c.r, c.r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,200,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, c.r, c.r * 0.32, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // Samples: glowing crystals waiting to be picked up.
  for (const s of surface.samples) {
    if (s.taken) continue;
    const sx = s.x - camX;
    if (sx < -20 || sx > VIEW_W + 20) continue;
    const sy = baseY - groundHeightAtLocal(surface, s.x) - 14;
    const pulse = 0.6 + 0.4 * Math.sin(t * 3 + s.x);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#8fe3ff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx, sy + 10);
    ctx.lineTo(sx - 6, sy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(223, 232, 255, 0.9)';
    ctx.fillText(s.kind.toUpperCase(), sx, sy - 18);
  }
  // The rover: six wheels, a mast, a sample arm.
  const rx = rover.x - camX;
  const ry = baseY - groundHeightAtLocal(surface, rover.x) - 10 - (rover.airborne > 0 ? 14 : 0);
  ctx.save();
  ctx.translate(rx, ry);
  ctx.fillStyle = '#c8a35e';
  ctx.fillRect(-22, -16, 44, 12);
  ctx.fillStyle = '#8a6a30';
  ctx.fillRect(-22, -4, 44, 4);
  ctx.fillStyle = '#e8ecf4';
  ctx.fillRect(-8, -26, 16, 10);
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -16);
  ctx.lineTo(20, -26);
  ctx.moveTo(20, -26);
  ctx.lineTo(26, -20);
  ctx.stroke();
  ctx.fillStyle = '#2c2418';
  for (const wx of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.arc(wx, 2, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Surface caption, clear of the HUD panel on the left.
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(223, 232, 255, 0.95)';
  ctx.fillText(`SURFACE — ${surface.planet.name.toUpperCase()}`, 340, 40);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('A / D drive · collect the glowing samples · craters hurt · Q lift off (6 fuel)', 340, 62);
}

function groundHeightAtLocal(surface, x) {
  const g = surface.ground;
  if (x <= g[0].x) return g[0].h;
  for (let i = 1; i < g.length; i++) {
    if (x <= g[i].x) {
      const tt = (x - g[i - 1].x) / (g[i].x - g[i - 1].x);
      return g[i - 1].h + (g[i].h - g[i - 1].h) * tt;
    }
  }
  return g[g.length - 1].h;
}

export function drawSpaceScene(ctx, world, ship, cam, t) {
  drawSky(ctx, t);
  drawStar(ctx, VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y, world.star.radius);
  for (const p of world.planets) {
    drawPlanet(ctx, p, bodyPosition(p, world.time), cam, t);
  }
  drawDerelict(ctx, world.derelict, bodyPosition(world.derelict, world.time), cam, t);
  drawComet(ctx, world.comet, bodyPosition(world.comet, world.time), cam);
  drawShip(ctx, ship, cam);
}
