// input.js — keyboard and mouse. Both must work: Z / Left flipper, / or Right
// flipper, SPACE hold-and-release plunger, N nudge, P ticket-stub proof screen.
export const KEY_LEFT = 'KeyZ';
export const KEY_LEFT_ALT = 'ArrowLeft';
export const KEY_RIGHT = 'Slash';
export const KEY_RIGHT_ALT = 'ArrowRight';
export const KEY_PLUNGER = 'Space';
export const KEY_NUDGE = 'KeyN';
export const KEY_PROOF = 'KeyP';
export const KEY_START = 'Enter';

export function makeInput() {
  return {
    leftDown: false,
    rightDown: false,
    plungerDown: false,
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    onKey: null, // (code, down) => void, set by the game
    onClick: null, // (x, y) => void
  };
}

export function bindInput(input, canvas) {
  const down = (e) => {
    if (e.code === KEY_PLUNGER || e.code === KEY_LEFT_ALT || e.code === KEY_RIGHT_ALT) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === KEY_LEFT || e.code === KEY_LEFT_ALT) input.leftDown = true;
    if (e.code === KEY_RIGHT || e.code === KEY_RIGHT_ALT) input.rightDown = true;
    if (e.code === KEY_PLUNGER) input.plungerDown = true;
    if (input.onKey) input.onKey(e.code, true);
  };
  const up = (e) => {
    input.keys.delete(e.code);
    if (e.code === KEY_LEFT || e.code === KEY_LEFT_ALT) input.leftDown = false;
    if (e.code === KEY_RIGHT || e.code === KEY_RIGHT_ALT) input.rightDown = false;
    if (e.code === KEY_PLUNGER) input.plungerDown = false;
    if (input.onKey) input.onKey(e.code, false);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    input.leftDown = false;
    input.rightDown = false;
    input.plungerDown = false;
    input.keys.clear();
  });
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    // Left half of the table = left flipper, right half = right flipper.
    if (p.y > 900) {
      if (p.x < 480) input.leftDown = true;
      else input.rightDown = true;
    }
    if (input.onClick) input.onClick(p.x, p.y);
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = toGame(e);
    if (p.y > 900) {
      if (p.x < 480) input.leftDown = false;
      else input.rightDown = false;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
}
