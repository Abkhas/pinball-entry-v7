// spinner.js — the CAROUSEL spinner: a spinning carousel horse on a pivot.
// A ball strike spins it up and gains a kick; each full turn pays. The spin is
// physical: the bar is a rotating segment the ball collides with.
import { SPINNER_VALUE } from './constants.js';
import { addPopup, fmt, logScore } from './scoring.js';
import { progressMission } from './modes.js';
import { sfx } from './audio.js';

export const SPINNER_VALUE_PER_TURN = SPINNER_VALUE;
export const SPINNER_HALF_LEN = 46;
export const SPINNER_RADIUS = 9;

export function makeSpinner() {
  return {
    x: 480, y: 920,
    angle: 0.4,
    spin: 0, // angular velocity, rad/s
    turns: 0,
    flash: 0,
    lastTurnMark: 0,
  };
}

// Rotating-segment collision: push the ball out and add the bar's surface speed.
export function collideSpinner(b, sp) {
  const tipX = sp.x + Math.cos(sp.angle) * SPINNER_HALF_LEN;
  const tipY = sp.y + Math.sin(sp.angle) * SPINNER_HALF_LEN;
  const dx = tipX - sp.x;
  const dy = tipY - sp.y;
  const len2 = dx * dx + dy * dy;
  let t = ((b.x - sp.x) * dx + (b.y - sp.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = sp.x + dx * t;
  const cy = sp.y + dy * t;
  let nx = b.x - cx;
  let ny = b.y - cy;
  const dist = Math.hypot(nx, ny);
  const min = b.r + SPINNER_RADIUS;
  if (dist >= min || dist === 0) return false;
  nx /= dist;
  ny /= dist;
  b.x = cx + nx * min;
  b.y = cy + ny * min;
  const rx = cx - sp.x;
  const ry = cy - sp.y;
  const svx = -sp.spin * ry;
  const svy = sp.spin * rx;
  const vn = (b.vx - svx) * nx + (b.vy - svy) * ny;
  if (vn < 0) {
    b.vx -= 1.5 * vn * nx;
    b.vy -= 1.5 * vn * ny;
  }
  // The strike spins the carousel up, in the direction of the hit.
  const tangential = (b.vx * -ry + b.vy * rx) / Math.max(Math.hypot(rx, ry), 1);
  sp.spin += Math.max(-9, Math.min(9, tangential * 0.02));
  sp.flash = 6;
  return true;
}

export function tickSpinner(sp, dt, onTurn) {
  sp.angle += sp.spin * dt;
  sp.spin *= Math.pow(0.35, dt); // friction: the carousel coasts down
  if (Math.abs(sp.spin) < 0.05) sp.spin = 0;
  const turns = Math.floor(Math.abs(sp.angle) / (Math.PI * 2));
  if (turns > sp.lastTurnMark) {
    const gained = turns - sp.lastTurnMark;
    sp.lastTurnMark = turns;
    sp.turns += gained;
    if (onTurn) onTurn(gained);
  }
  if (sp.flash > 0) sp.flash--;
}

// One tick of the carousel with its payout: each full turn pays 100 times
// the multiplier, feeds the strength mission, and pops the score where the
// carousel sits. The conductor calls this once per tick.
export function tickSpinnerPaid(game, dt) {
  tickSpinner(game.spinner, dt, (turns) => {
    const value = turns * 100 * game.scoring.multiplier;
    game.scoring.score += value;
    logScore('SPINNER', value, game.scoring.score);
    progressMission(game.modes, 'strength', turns);
    addPopup(game.scoring, game.spinner.x, game.spinner.y - 60, `SPIN +${fmt(value)}`);
    sfx.spinner();
  });
}
