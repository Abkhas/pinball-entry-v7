// targets.js — the R-I-N-G-S ring-toss drop bank and the duck rollovers.
// Six big high-contrast glyphs on a wooden ring-toss shelf. A hit drops the
// target; all six down lights the bank and pays a bonus.
import { TARGET_VALUE, ROLLOVER_VALUE } from './constants.js';

export const TARGET_DROP_VALUE = TARGET_VALUE;
export const ROLLOVER_HIT_VALUE = ROLLOVER_VALUE;
export const BANK_BONUS = 10000;
export const TARGET_W = 62;
export const TARGET_H = 30;

const LETTERS = ['R', 'I', 'N', 'G', 'S'];
// Six letters: R-I-N-G-S plus a star target that completes the bank.
export const BANK_LETTERS = ['R', 'I', 'N', 'G', 'S', '★'];

export function makeDropBank() {
  const targets = BANK_LETTERS.map((letter, i) => ({
    letter,
    x: 246 + i * 76,
    y: 800,
    w: TARGET_W,
    h: TARGET_H,
    down: false,
    fall: 0, // 0..1 fall animation
    flash: 0,
  }));
  return { targets, bankLit: false, bankFlash: 0, completions: 0 };
  // completions counts bank completions this ball: the first pays the bank
  // bonus, the second starts GRAND MIDWAY (see grandmidway.js). resetBank
  // never touches it — the next ball resets it, in gameflow.js.
}

// Circle vs the top edge of a standing target. Returns the target hit, or null.
export function hitDropTarget(b, bank, onHit) {
  for (const t of bank.targets) {
    if (t.down) continue;
    const cx = Math.max(t.x, Math.min(b.x, t.x + t.w));
    const cy = Math.max(t.y, Math.min(b.y, t.y + t.h));
    const dx = b.x - cx;
    const dy = b.y - cy;
    if (dx * dx + dy * dy < b.r * b.r) {
      t.down = true;
      t.fall = 0.01;
      t.flash = 8;
      // Bounce the ball back the way it came.
      if (Math.abs(dy) > Math.abs(dx)) b.vy = -Math.abs(b.vy) * 0.6 - 60;
      else b.vx = dx > 0 ? Math.abs(b.vx) * 0.6 + 60 : -Math.abs(b.vx) * 0.6 - 60;
      onHit(t, TARGET_VALUE);
      return t;
    }
  }
  return null;
}

export function bankDownCount(bank) {
  return bank.targets.filter((t) => t.down).length;
}

export function bankComplete(bank) {
  return bank.targets.every((t) => t.down);
}

export function resetBank(bank) {
  for (const t of bank.targets) {
    t.down = false;
    t.fall = 0;
  }
  bank.bankLit = false;
}

export function tickBank(bank) {
  for (const t of bank.targets) {
    if (t.down && t.fall < 1) t.fall = Math.min(1, t.fall + 0.12);
    if (t.flash > 0) t.flash--;
  }
  if (bank.bankFlash > 0) bank.bankFlash--;
}

// Rollover pass-through: light the duck, pay, and report the set state.
export function hitRollover(b, rollovers, onHit) {
  for (const r of rollovers) {
    if (r.lit) continue;
    const dx = b.x - r.x;
    const dy = b.y - r.y;
    if (dx * dx + dy * dy < (b.r + r.r) * (b.r + r.r)) {
      r.lit = true;
      r.flash = 8;
      onHit(r, ROLLOVER_VALUE);
      return r;
    }
  }
  return null;
}

export function rolloversLitCount(rollovers) {
  return rollovers.filter((r) => r.lit).length;
}

export function resetRollovers(rollovers) {
  for (const r of rollovers) r.lit = false;
}

export function tickRollovers(rollovers) {
  for (const r of rollovers) if (r.flash > 0) r.flash--;
}

// TICKET STARS: two lit star targets flanking the CAROUSEL in the lower
// mid-table, where the frame used to sit empty. A hit lights the star,
// pays, and feeds the ticket meter — stars feed tickets, tickets lock the
// GRAND PRIZE, so the lowest targets on the table feed the top prize. The
// stars stay lit until the ball drains; a fresh ball starts them dark.
export const STAR_TARGET_VALUE = 1000;
export const STAR_R = 22;

export function makeStarTargets() {
  return [
    { x: 290, y: 920, r: STAR_R, letter: '★', lit: false, flash: 0 },
    { x: 670, y: 920, r: STAR_R, letter: '★', lit: false, flash: 0 },
  ];
}

// Circle vs a star. A hit lights it, bounces the ball back the way it
// came, and pays. Returns the star hit, or null. A lit star still pays
// and flashes — the stars are always live, never dead targets.
export function hitStarTarget(b, stars, onHit) {
  for (const s of stars) {
    const dx = b.x - s.x;
    const dy = b.y - s.y;
    if (dx * dx + dy * dy < (b.r + s.r) * (b.r + s.r)) {
      s.lit = true;
      s.flash = 8;
      if (Math.abs(dy) > Math.abs(dx)) b.vy = -Math.abs(b.vy) * 0.6 - 60;
      else b.vx = dx > 0 ? Math.abs(b.vx) * 0.6 + 60 : -Math.abs(b.vx) * 0.6 - 60;
      // A lateral kick, always toward the middle of the table: a ball
      // dropped dead-centre onto a star would otherwise bounce straight up
      // and fall straight back down, pogoing on the star forever and
      // farming it. The inward kick throws the ball off the star toward
      // the CAROUSEL, so every hit ends with the ball leaving — never
      // outward into a slingshot, where a slow ball can bounce in place.
      b.vx += (s.x < 480 ? 1 : -1) * 240;
      onHit(s, STAR_TARGET_VALUE);
      return s;
    }
  }
  return null;
}

export function resetStars(stars) {
  for (const s of stars) {
    s.lit = false;
    s.flash = 0;
  }
}

export function tickStars(stars) {
  for (const s of stars) if (s.flash > 0) s.flash--;
}
