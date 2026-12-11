// rival.js — the RIVAL carnival: a travelling rival posts a live target
// score that grows while you play; beat it inside the ball to steal its
// purse. Each ball posts a fresh rival: the opening rival posts a flat
// 600,000, later rivals post your score + 300,000 (or the roster base,
// whichever is higher), and the target grows 1,000 a second while the ball
// is live — the rival carnival is earning too. Beating the target pays the
// 150,000 purse flat and steals the rival's ticket: one more lock toward
// the GRAND PRIZE. The purse can push the score over a bounty row, so a
// stolen purse can pay a bounty in the same tick. If the ball drains
// unbeaten, the rival keeps the purse and the next ball posts a new one.
// The BANK CLOCK prices WHEN you bank; HURRY-UP prices HOW FAST you hit a
// lit shot; MYSTERY prices WHAT you get; the RIVAL prices WHETHER you
// outscore a moving target before the drain.
import { fmt, logScore, addPopup } from './scoring.js';
import { showBanner, earnTicket } from './modes.js';
import { sfx } from './audio.js';

export const RIVAL_PURSE = 150000;
export const RIVAL_GROWTH_PER_S = 1000;
export const RIVAL_OPENING_TARGET = 600000;
export const RIVAL_TARGET_GAP = 300000;
export const RIVAL_BASE_STEP = 40000;

export const RIVAL_ROSTER = [
  "ZORA'S ZEPHYR",
  'THE GILDED COMET',
  "MADAME LUNA'S LOT",
];

export function makeRival() {
  return {
    name: RIVAL_ROSTER[0],
    posted: RIVAL_OPENING_TARGET, // the target when the ball started
    elapsed: 0, // seconds the target has been growing this ball
    target: RIVAL_OPENING_TARGET, // posted + 1,000 per whole second elapsed
    beaten: false, // this ball's rival already paid its purse
    purses: 0, // purses stolen this game, for the proof ledger
    earned: 0, // purse money paid so far this game, for the proof ledger
  };
}

// The target right now: the posted value plus 1,000 per whole second the
// ball has been live — whole seconds only, so the ledger sums exactly.
export function rivalTarget(r) {
  if (!r) return 0;
  return r.posted + RIVAL_GROWTH_PER_S * Math.floor(r.elapsed);
}

export function rivalGap(game) {
  const r = game.rival;
  if (!r) return 0;
  return Math.max(0, rivalTarget(r) - game.scoring.score);
}

// A new ball posts a fresh rival: the roster cycles, the base climbs
// 40,000 a ball, and the target is never below your score + 300,000 —
// so a late-game ball always posts a chase worth running.
export function postRival(game) {
  const r = game.rival;
  if (!r) return;
  const n = game.ballNumber;
  r.name = RIVAL_ROSTER[(n - 1) % RIVAL_ROSTER.length];
  const base = RIVAL_OPENING_TARGET + RIVAL_BASE_STEP * (n - 1);
  r.posted = Math.max(base, game.scoring.score + RIVAL_TARGET_GAP);
  r.elapsed = 0;
  r.target = r.posted;
  r.beaten = false;
}

// One tick while a ball is live: the target grows. The growth freezes
// while the bonus counts down, like the BANK CLOCK and HURRY-UP.
export function tickRival(game, dt) {
  const r = game.rival;
  if (!r || r.beaten) return;
  r.elapsed += dt;
  r.target = rivalTarget(r);
}

// The beat check, once per tick next to the bounty check: crossing the
// target pays the purse and steals a ticket, once per ball.
export function checkRival(game) {
  const r = game.rival;
  if (!r || r.beaten) return false;
  if (game.scoring.score < rivalTarget(r)) return false;
  r.beaten = true;
  r.purses += 1;
  r.earned += RIVAL_PURSE;
  game.scoring.score += RIVAL_PURSE;
  logScore(`RIVAL ${r.name} BEATEN`, RIVAL_PURSE, game.scoring.score);
  addPopup(game.scoring, 237, 340, `${r.name} BEATEN +${fmt(RIVAL_PURSE)}`);
  earnTicket(game.modes);
  addPopup(game.scoring, 237, 366, '★ STOLE THE RIVAL TICKET ★');
  showBanner(game.modes, `${r.name} BEATEN!`, `Purse +${fmt(RIVAL_PURSE)} — and you stole their ticket!`);
  sfx.rival();
  return true;
}

// The HUD pill segment while the rival is close: the gap to go, naming
// the purse. Null while the chase is far off or already won.
export function rivalPill(game) {
  const r = game.rival;
  if (!r || r.beaten) return null;
  const gap = rivalGap(game);
  if (gap > 150000) return null;
  return `★ RIVAL — ${fmt(gap)} TO GO — BEAT IT FOR +${fmt(RIVAL_PURSE)} ★`;
}
