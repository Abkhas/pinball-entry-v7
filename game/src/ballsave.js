// ballsave.js — ENCORE ball save, nudge and the WOBBLE tilt meter. A ball you
// can keep alive by skill: the save is a visible countdown, the nudge is a
// managed resource, and a tilt ends the ball — shown, never hidden.
import { BALL_SAVE_MS } from './constants.js';

export const ENCORE_SAVE_MS = BALL_SAVE_MS;
export const NUDGE_COOLDOWN_S = 0.35;
export const WOBBLE_WARNINGS = 3;
export const WOBBLE_WINDOW_S = 6;

export function makeBallSave() {
  return {
    saveUntil: 0, // performance.now() ms until which a drain is rescued
    saveActive: false,
    nudges: [], // timestamps of recent nudges
    warnings: 0,
    tilted: false,
    tiltUntil: 0,
    lastNudge: 0,
  };
}

// Arm the ENCORE save for the next few seconds (after launch, after a rescue).
export function armBallSave(bs, nowMs) {
  bs.saveUntil = nowMs + ENCORE_SAVE_MS;
  bs.saveActive = true;
}

export function saveRemainingS(bs, nowMs) {
  if (!bs.saveActive) return 0;
  return Math.max(0, (bs.saveUntil - nowMs) / 1000);
}

export function tickBallSave(bs, nowMs) {
  if (bs.saveActive && nowMs > bs.saveUntil) bs.saveActive = false;
  if (bs.tilted && nowMs > bs.tiltUntil) bs.tilted = false;
  bs.nudges = bs.nudges.filter((t) => nowMs - t < WOBBLE_WINDOW_S * 1000);
}

// Nudge the table: a small impulse on every live ball. Too many nudges in the
// window raises a WOBBLE warning; three warnings tilt the table.
export function nudge(bs, balls, dx, dy, nowMs) {
  if (bs.tilted) return 'tilted';
  if (nowMs - bs.lastNudge < NUDGE_COOLDOWN_S * 1000) return 'cooldown';
  bs.lastNudge = nowMs;
  bs.nudges.push(nowMs);
  for (const b of balls) {
    b.vx += dx * 260;
    b.vy += dy * 160;
  }
  if (bs.nudges.length >= WOBBLE_WARNINGS) {
    bs.warnings += 1;
    bs.nudges = [];
    if (bs.warnings >= 2) {
      bs.tilted = true;
      bs.tiltUntil = nowMs + 4000;
      bs.warnings = 0;
      return 'tilt';
    }
    return 'warning';
  }
  return 'ok';
}

export function clearTilt(bs) {
  bs.tilted = false;
  bs.warnings = 0;
  bs.nudges = [];
}
