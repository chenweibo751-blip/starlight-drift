// STARLIGHT DRIFT — HUD, captain's log, screens and modals.
// One job: everything drawn on top of the scene, in the fiction's voice.

import { VIEW_W, VIEW_H, PALETTE, TOTAL_SOLS } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(label, x, y - 5);
}

function fmtSol(sol) {
  return `SOL ${Math.min(TOTAL_SOLS, Math.floor(sol) + 1)} / ${TOTAL_SOLS}`;
}

// The resource strip: Fuel, Hull, Alloys, Data, Scan charges, Sol clock.
// Returns nothing; always on screen in flight and on the surface.
export function drawHud(ctx, state) {
  panel(ctx, 12, 12, 300, 132);
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('SS LUMEN', 24, 34);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(fmtSol(state.sol), 200, 34);
  bar(ctx, 24, 52, 130, 10, state.fuel / 100, state.fuel < 25 ? PALETTE.bad : PALETTE.accent, `FUEL ${Math.ceil(state.fuel)}`);
  bar(ctx, 170, 52, 130, 10, state.hull / 100, state.hull < 30 ? PALETTE.bad : PALETTE.good, `HULL ${Math.ceil(state.hull)}`);
  ctx.font = '600 14px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`ALLOYS  ${state.alloys}`, 24, 96);
  ctx.fillText(`DATA  ${state.data}`, 170, 96);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = state.scans > 0 ? PALETTE.hudText : PALETTE.bad;
  ctx.fillText(`SCAN CHARGES  ${state.scans} / 6`, 24, 122);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('E scan · L land · P pause', 170, 122);
}

// The captain's log: dated entries of what was found, newest first.
export function drawLog(ctx, log) {
  const x = VIEW_W - 312;
  panel(ctx, x, 12, 300, 220);
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText("CAPTAIN'S LOG", x + 14, 34);
  ctx.font = '12px Georgia, serif';
  const shown = log.slice(-8).reverse();
  shown.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.logText : PALETTE.hudDim;
    ctx.fillText(truncateTo(ctx, entry, 272), x + 14, 56 + i * 20);
  });
  if (log.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('No entries yet. Scan a world.', x + 14, 56);
  }
}

function truncateTo(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let cut = text.length;
  while (cut > 0 && ctx.measureText(text.slice(0, cut) + '…').width > maxW) cut--;
  return text.slice(0, cut) + '…';
}

function wrapText(ctx, text, x, y, maxW) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += 16;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

// Context hint bar at the bottom: what the nearest body offers.
export function drawHint(ctx, text) {
  if (!text) return;
  ctx.font = '600 14px Georgia, serif';
  const w = ctx.measureText(text).width + 28;
  panel(ctx, (VIEW_W - w) / 2, VIEW_H - 44, w, 30);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 24);
}

// Discovery modal: a scan result or a derelict find, with its story.
export function drawDiscoveryModal(ctx, discovery) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 300;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(discovery.title, VIEW_W / 2, y + 44);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  wrapCenter(ctx, discovery.body, VIEW_W / 2, y + 80, w - 80);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = PALETTE.good;
  ctx.fillText(discovery.reward, VIEW_W / 2, y + 210);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press ENTER or click to continue', VIEW_W / 2, y + 262);
}

function wrapCenter(ctx, text, cx, y, maxW) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = w;
      yy += 22;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, cx, yy);
}

function bigButton(ctx, cx, y, label) {
  ctx.font = '700 17px Georgia, serif';
  const w = Math.max(220, ctx.measureText(label).width + 48);
  panel(ctx, cx - w / 2, y, w, 46);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(label, cx, y + 29);
  return { x: cx - w / 2, y, w, h: 46 };
}

// Title screen. Returns the start button rect.
export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(6, 8, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('STARLIGHT DRIFT', VIEW_W / 2, 220);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Chart the Veil Reach in thirty sols. Bring back the data.', VIEW_W / 2, 262);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Fuel is the route. Scan before you commit. Mind the clock.', VIEW_W / 2, 300);
  ctx.fillText('WASD / arrows — thrust    ·    E — scan    ·    L — land    ·    P — pause', VIEW_W / 2, 330);
  const btn = bigButton(ctx, VIEW_W / 2, 400, 'BEGIN THE EXPEDITION');
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Nine worlds, one derelict, one comet. The log remembers everything.', VIEW_W / 2, 500);
  return { start: btn };
}

// Pause / help screen. Returns the resume button rect.
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.65)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('PAUSED — SHIP’S ORDERS', VIEW_W / 2, 150);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  const lines = [
    'Thrust burns fuel. Skim a gas giant to refuel — radiation wears the hull.',
    'Scan a world (E) to learn its yield and its hazard before you land.',
    'Land (L) on a scanned rocky or ice world to drive the rover and take samples.',
    'A close pass by a planet slingshots you — free speed, no fuel.',
    'Data is the score. The expedition ends on Sol 30, on empty tanks, or on hull 0.',
    'R — restart the expedition.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 210 + i * 30));
  return { resume: bigButton(ctx, VIEW_W / 2, 440, 'RESUME') };
}

// Mission end: rank, totals and the log's story. Returns restart button rect.
export function drawEnd(ctx, state, rankTitle, endReason) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('EXPEDITION COMPLETE', VIEW_W / 2, 120);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(endReason, VIEW_W / 2, 156);
  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = PALETTE.good;
  ctx.fillText(rankTitle, VIEW_W / 2, 216);
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`DATA  ${state.data}      ALLOYS  ${state.alloys}      WORLDS CHARTED  ${state.charted}      SAMPLES  ${state.samples}`, VIEW_W / 2, 258);
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('— THE LOG REMEMBERS —', VIEW_W / 2, 306);
  ctx.font = '13px Georgia, serif';
  const shown = state.log.slice(-7);
  shown.forEach((entry, i) => {
    ctx.fillStyle = PALETTE.logText;
    ctx.fillText(entry, VIEW_W / 2, 334 + i * 22);
  });
  return { restart: bigButton(ctx, VIEW_W / 2, 520, 'FLY AGAIN  (R)') };
}

export function inRect(pt, r) {
  return pt && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
}
