// dunk.js — the DUNK TANK's target and its escalating prize ladder. The
// tank sits low on the left mid-table, under the VERA card and above the
// coaster crossing: a glass water tank with a clown on a hinged seat and a
// red target button on its front. Each ball entry into the target zone is
// one hit on the button — three hits dunk the clown, and the dunk pays the
// next rung of the ladder: 25,000, then 50,000, then 100,000, then the
// 250,000 top prize — and the ladder restarts. Prizes pay FLAT, never
// multiplied — like the bounties and the cart, the tank is a prize, not a
// farm — but a hit counts as an aimed hit, so the combo ladder still
// credits the shot. The pill under the tank always names the NEXT dunk
// prize, and three lamps on the tank's base show the hits toward it, so
// the gamble reads from the table: one more hit for the small prize, or
// the clown is already wobbling toward the big one. One job: the ladder,
// the hit, the payout.
import { fmt, logScore, addPopup, registerAimedHit } from './scoring.js';
import { showBanner } from './modes.js';
import { sfx } from './audio.js';

// The tank's footprint on the table: the body spans x 160-246, y 592-654,
// clear of the VERA card above it, the popcorn cart to its left, the
// coaster trestle to its right and the booth row below it.
export const DUNK_X = 203;
export const DUNK_Y = 623;
export const DUNK_R = 34;

export const DUNK_HITS_TO_DUNK = 3;
export const DUNK_PRIZES = [
  { label: '25,000', value: 25000 },
  { label: '50,000', value: 50000 },
  { label: '100,000', value: 100000 },
  { label: '250,000', value: 250000 },
];

export function makeDunkTank() {
  return {
    index: 0, // the rung the pill names next
    hits: 0, // hits on the button toward the next dunk (0-2)
    dunks: 0, // dunks paid so far this game, for the proof ledger
    earned: 0, // dunk money paid so far this game, for the proof ledger
    armed: true, // a hit counts only on entry; re-arms once the ball leaves
    flash: 0, // the target button's hit flash
    dunkFlash: 0, // the clown stays in the water this many ticks after a dunk
  };
}

// The prize the pill names: the ladder restarts after the top rung.
export function nextDunkPrize(tank) {
  if (!tank) return DUNK_PRIZES[0];
  return DUNK_PRIZES[tank.index % DUNK_PRIZES.length];
}

// A ball in the target zone: one hit on the button, once per entry. The
// third hit dunks the clown and returns the prize to pay; earlier hits
// return a hit marker. A ball parked in the zone hits once, then the
// button re-arms only after every ball leaves it — the same arming rule
// as the cart lane and the jackpot lane.
export function hitDunkTank(b, tank) {
  if (!tank || !tank.armed) return null;
  const dx = b.x - DUNK_X;
  const dy = b.y - DUNK_Y;
  if (dx * dx + dy * dy >= (DUNK_R + b.r) * (DUNK_R + b.r)) return null;
  tank.armed = false;
  tank.flash = 8;
  tank.hits += 1;
  if (tank.hits >= DUNK_HITS_TO_DUNK) {
    tank.hits = 0;
    tank.dunkFlash = 180; // the clown stays in the water ~1.5s
    return { dunk: true, prize: nextDunkPrize(tank) };
  }
  return { dunk: false, hits: tank.hits };
}

// Pay for a hit that is not yet a dunk: the combo ladder credits the
// aimed shot, and the button thunk sounds.
export function collectDunkHit(game, res) {
  const tank = game.dunk;
  if (!tank || !res || res.dunk) return null;
  registerAimedHit(game.scoring);
  addPopup(game.scoring, DUNK_X, DUNK_Y - 52, `DUNK ${res.hits}/3`);
  sfx.dunkHit();
  return res;
}

// Pay the dunk: points flat, the ladder advances, the clown takes the
// plunge with its call. The seat resets for the next climb.
export function collectDunkPrize(game, prize) {
  const tank = game.dunk;
  if (!tank || !prize) return null;
  registerAimedHit(game.scoring);
  tank.dunks += 1;
  tank.earned += prize.value;
  game.scoring.score += prize.value;
  logScore('DUNK_TANK', prize.value, game.scoring.score);
  addPopup(game.scoring, DUNK_X, DUNK_Y - 52, `★ DUNK! +${fmt(prize.value)} ★`);
  showBanner(game.modes, 'DUNKED!', `The clown takes the plunge — +${fmt(prize.value)}!`);
  sfx.dunk();
  tank.index = (tank.index + 1) % DUNK_PRIZES.length;
  return prize;
}

// Per-tick: re-arm the button once no ball is inside it, decay the flashes.
export function tickDunkTank(game) {
  const tank = game.dunk;
  if (!tank) return;
  if (tank.flash > 0) tank.flash--;
  if (tank.dunkFlash > 0) tank.dunkFlash--;
  if (tank.armed) return;
  const inside = (game.balls || []).some((b) => {
    const dx = b.x - DUNK_X;
    const dy = b.y - DUNK_Y;
    return dx * dx + dy * dy < (DUNK_R + b.r + 10) * (DUNK_R + b.r + 10);
  });
  if (!inside) tank.armed = true;
}
