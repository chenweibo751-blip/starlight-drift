// STARLIGHT DRIFT — procedural WebAudio sounds.
// One job: every sound is synthesized live. No audio files, no network.

let ctx = null;
let padNodes = null;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Start the ambient pad on first user gesture; it hums under everything.
export function startAudio() {
  const ac = audioCtx();
  if (!ac || padNodes) return;
  const master = ac.createGain();
  master.gain.value = 0.05;
  master.connect(ac.destination);
  const oscA = ac.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 55;
  const oscB = ac.createOscillator();
  oscB.type = 'triangle';
  oscB.frequency.value = 82.4;
  const gB = ac.createGain();
  gB.gain.value = 0.4;
  oscA.connect(master);
  oscB.connect(gB);
  gB.connect(master);
  oscA.start();
  oscB.start();
  padNodes = { master, oscA, oscB };
}

function blip(freq, dur, type, vol, slideTo) {
  const ac = audioCtx();
  if (!ac) return;
  const o = ac.createOscillator();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur);
}

export function playThrust() {
  blip(70, 0.18, 'sawtooth', 0.05, 110);
}
export function playScanPing() {
  blip(880, 0.5, 'sine', 0.14, 1320);
}
export function playDiscovery() {
  blip(523, 0.4, 'sine', 0.14);
  setTimeout(() => blip(784, 0.5, 'sine', 0.14), 120);
  setTimeout(() => blip(1046, 0.7, 'sine', 0.12), 260);
}
export function playSample() {
  blip(660, 0.25, 'triangle', 0.14, 990);
}
export function playHurt() {
  blip(160, 0.3, 'square', 0.1, 70);
}
export function playClick() {
  blip(440, 0.08, 'sine', 0.08);
}
