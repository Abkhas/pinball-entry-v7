// grandmidway.js — the second rung on the R-I-N-G-S bank: GRAND MIDWAY
import { showBanner } from './modes.js';
import { makeBall } from './physics.js';
import { PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';
import { addPopup, fmt, logScore } from './scoring.js';
import { startEncore } from './encore.js';
import { sfx } from './audio.js';

export const GRAND_MIDWAY_JACKPOT = 100000;
export const JACKPOT_LANE = { x: 240, y: 1095, r: 26 };

export function makeGrandMidway() {
  return {
    active: false,
    jackpotLit: false,
    spawned: false, // the second ball has been served
    jackpotsCollected: 0, // paid jackpots this game
    flash: 0,
  };
}

export function startGrandMidway(game) {
  const gm = game.grandMidway;
  gm.active = true;
  gm.jackpotLit = true;
  gm.spawned = false;
  showBanner(game.modes, 'GRAND MIDWAY — MULTIBALL!', 'Second ball live — JACKPOT lane lit in the left lane — 100,000!');
  sfx.grandMidway();
}

export function relightGrandJackpot(game) {
  const gm = game.grandMidway;
  if (!gm.active || gm.jackpotLit) return;
  gm.jackpotLit = true;
  addPopup(game.scoring, 480, 760, 'JACKPOT LANE LIT AGAIN!');
  sfx.ticket();
}

export function maybeSpawnGrandMidway(game) {
  const g = game;
  if (!g.grandMidway.active || g.grandMidway.spawned) return;
  if (g.balls.length !== 1 || g.balls[0].y >= 1100) return;
  const b2 = makeBall(PLUNGER_X, PLUNGER_REST_Y - 40);
  b2.vy = -1400;
  g.balls.push(b2);
  g.grandMidway.spawned = true;
}

export function hitJackpotLane(b, gm, championLit) {
  if (!gm.jackpotLit && !championLit) return null;
  const dx = b.x - JACKPOT_LANE.x;
  const dy = b.y - JACKPOT_LANE.y;
  if (dx * dx + dy * dy < (b.r + JACKPOT_LANE.r) * (b.r + JACKPOT_LANE.r)) {
    gm.flash = 8;
    return JACKPOT_LANE;
  }
  return null;
}

export function collectGrandJackpot(game) {
  const gm = game.grandMidway;
  if (!gm.jackpotLit) return 0;
  gm.jackpotsCollected += 1;
  gm.jackpotLit = false;
  gm.active = false;
  gm.spawned = false;
  showBanner(game.modes, 'GRAND MIDWAY JACKPOT WON!', `Jackpot ${fmt(GRAND_MIDWAY_JACKPOT)} — the midway roars!`);
  // Winning the grand starts ENCORE: the crowd wants one more number,
  // at higher stakes than the grand itself.
  startEncore(game);
  return GRAND_MIDWAY_JACKPOT;
}

// The mode ends with the ball: the last ball out clears it, so the next ball starts dark.
export function clearGrandMidway(gm) {
  gm.active = false;
  gm.jackpotLit = false;
  gm.spawned = false;
}

export function tickGrandMidway(gm) {
  if (gm.flash > 0) gm.flash--;
}
