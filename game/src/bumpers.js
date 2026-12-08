// bumpers.js — the three POPCORN POPPERS. A hit flashes the ring, pops a score
// popup, and kicks the ball away hard. Bumpers are seasoning, never the top scorer.
import { POP_BUMPER_VALUE, POP_BUMPER_HITS } from './constants.js';

export const POPPER_VALUE = POP_BUMPER_VALUE;
export const POPPER_KICK = 620;
export const POPPER_RADIUS = 34;

export function makePoppers() {
  return [
    { x: 360, y: 470, r: POPPER_RADIUS, flash: 0, hits: 0, label: 'POP' },
    { x: 600, y: 470, r: POPPER_RADIUS, flash: 0, hits: 0, label: 'CORN' },
    { x: 480, y: 372, r: POPPER_RADIUS, flash: 0, hits: 0, label: 'POP' },
  ];
}

// Test a ball against a popper. On hit: kick, flash, count, score.
// Returns the popper hit, or null.
export function hitPopper(b, poppers, onHit) {
  for (const p of poppers) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const dist = Math.hypot(dx, dy);
    const min = b.r + p.r;
    if (dist < min && dist > 0) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = p.x + nx * min;
      b.y = p.y + ny * min;
      // Kick away from the popper centre, keeping some of the incoming speed.
      const vn = b.vx * nx + b.vy * ny;
      const kick = Math.max(POPPER_KICK, -vn * 1.4);
      b.vx = nx * kick + b.vx * 0.25;
      b.vy = ny * kick + b.vy * 0.25;
      p.flash = 8;
      p.hits += 1;
      onHit(p, POPPER_VALUE);
      return p;
    }
  }
  return null;
}

export function tickPoppers(poppers) {
  for (const p of poppers) if (p.flash > 0) p.flash--;
}

// How many popper hits the game has seen (BALLOON POP mission reads this).
export function totalPopperHits(poppers) {
  return poppers.reduce((s, p) => s + p.hits, 0);
}
