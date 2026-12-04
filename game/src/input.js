// STARLIGHT DRIFT — keyboard and mouse input.
// One job: track keys and clicks, and hand the game clean, consumed events.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys hit since last poll, consumed once
  let click = null; // {x, y} in canvas coordinates, consumed once

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    const k = keyName(e);
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    click = { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  });

  return {
    // Held keys: thrust directions.
    thrustVector() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    roverDrive() {
      if (keys.has('arrowleft') || keys.has('a')) return -1;
      if (keys.has('arrowright') || keys.has('d')) return 1;
      return 0;
    },
    // Was this key pressed since the last frame? Consumes it.
    wasPressed(name) {
      if (pressed.has(name)) {
        pressed.delete(name);
        return true;
      }
      return false;
    },
    // Click position since the last frame, in canvas pixels. Consumes it.
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
