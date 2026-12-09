// grandmidway.js — the second rung on the R-I-N-G-S bank: GRAND MIDWAY
// multiball. Completing the ring-toss bank a SECOND time in one ball starts
// it: a second ball serves from the plunger, and the left inlane lights as
// the JACKPOT lane — a ball rolling through the lit lane pays 100,000 and
// ends the mode. Completing the bank again while the mode is live re-lights
// a spent JACKPOT lane. A THIRD completion in the same ball lights
// CHAMPION wizard mode above it (see champion.js) — while CHAMPION is live
// the same lane pays the wizard ladder instead. The mode belongs to the
// ball: when the last ball drains it clears, and the bank-completion count
// resets on the next ball. One job: the GRAND MIDWAY state, its start, its
// jackpot lane and its second ball. The bank completion itself lives in
// collisions.js; the GRAND PRIZE multiball it must never disturb lives in
// modes.js.
import { showBanner } from './modes.js';
import { makeBall } from './physics.js';
import { PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';
import { addPopup, fmt, logScore } from './scoring.js';
import { sfx } from './audio.js';

export const GRAND_MIDWAY_JACKPOT = 100000;
// The JACKPOT lane: the left inlane, where the ball rolls down the guide
// toward the left flipper. The trigger sits on the ball's path along the
// guide, below the sling triangle and clear of a cradled ball — and high
// enough that its JACKPOT band clears the staged bonus line at the apron.
export const JACKPOT_LANE = { x: 240, y: 1095, r: 26 };
export const BANK_COMPLETIONS_NEEDED = 2;

export function makeGrandMidway() {
  return {
    active: false,
    jackpotLit: false,
    spawned: false, // the second ball has been served for this start
    jackpotsCollected: 0, // paid jackpots this game, for the proof panel
    flash: 0,
  };
}

// Open GRAND MIDWAY: the mode goes live, the JACKPOT lane lights, and the
// table calls it out. The second ball is served by maybeSpawnGrandMidway,
// once the live ball is clear of the flippers.
export function startGrandMidway(game) {
  const gm = game.grandMidway;
  gm.active = true;
  gm.jackpotLit = true;
  gm.spawned = false;
  showBanner(game.modes, 'GRAND MIDWAY — MULTIBALL!', 'Second ball live — JACKPOT lane lit in the left lane — 100,000!');
  sfx.grandMidway();
}

// The bank completed again while GRAND MIDWAY is live: the spent JACKPOT
// lane lights once more, so the bank stays worth shooting.
export function relightGrandJackpot(game) {
  const gm = game.grandMidway;
  if (!gm.active || gm.jackpotLit) return;
  gm.jackpotLit = true;
  addPopup(game.scoring, 480, 760, 'JACKPOT LANE LIT AGAIN!');
  sfx.ticket();
}

// GRAND MIDWAY multiball: once the mode opens, one extra ball serves from
// the plunger. Called once per tick from the conductor while the mode is
// lit. If a GRAND PRIZE multiball is already live, no ball is added — the
// mode still lights its JACKPOT lane.
export function maybeSpawnGrandMidway(game) {
  const g = game;
  if (!g.grandMidway.active || g.grandMidway.spawned) return;
  if (g.balls.length !== 1 || g.balls[0].y >= 1100) return;
  const b2 = makeBall(PLUNGER_X, PLUNGER_REST_Y - 40);
  b2.vy = -1400;
  g.balls.push(b2);
  g.grandMidway.spawned = true;
}

// Circle vs the lit JACKPOT lane. Returns the lane when the ball rolls
// through it while it is lit, or null. The caller pays the jackpot. The
// lane also reads as lit while CHAMPION is live — the wizard window pays
// its ladder through this same lane — so `championLit` forces the hit
// even after the GRAND MIDWAY jackpot itself was collected.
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

// Collecting the jackpot pays the lane value and ends the mode — the balls
// already live keep playing, but no further ball is served for it.
export function collectGrandJackpot(game) {
  const gm = game.grandMidway;
  if (!gm.jackpotLit) return 0;
  gm.jackpotsCollected += 1;
  gm.jackpotLit = false;
  gm.active = false;
  gm.spawned = false;
  showBanner(game.modes, 'GRAND MIDWAY JACKPOT WON!', `Jackpot ${fmt(GRAND_MIDWAY_JACKPOT)} — the midway roars!`);
  return GRAND_MIDWAY_JACKPOT;
}

// The mode ends with the ball: the last ball out clears it, so the next
// ball starts dark and the lane cannot pay on a ball that is gone.
export function clearGrandMidway(gm) {
  gm.active = false;
  gm.jackpotLit = false;
  gm.spawned = false;
}

export function tickGrandMidway(gm) {
  if (gm.flash > 0) gm.flash--;
}
