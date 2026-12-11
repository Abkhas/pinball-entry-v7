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
// STAKES: the priced side-bet on the chase. While a rival is live and
// unbeaten, press S with a banked ticket to stake it: the purse doubles
// to 300,000. Beat the rival and the doubled purse pays plus the ticket
// is stolen back; let the ball drain unbeaten and the staked ticket is
// lost. One stake per ball, and the stake is a ticket that can no longer
// bank, buy a TRADE window, or count toward the GRAND PRIZE lock — the
// same ticket is contested by BANK, TRADE and STAKES. The BANK CLOCK
// prices WHEN you bank; HURRY-UP prices HOW FAST; MYSTERY prices WHAT;
// the RIVAL prices WHETHER you outscore a moving target; STAKES prices
// HOW MUCH of your own ticket you risk on that answer.
import { fmt, logScore, addPopup } from './scoring.js';
import { showBanner, earnTicket } from './modes.js';
import { sfx } from './audio.js';

export const RIVAL_PURSE = 150000;
export const RIVAL_STAKED_PURSE = 300000; // the purse, doubled by a stake
export const RIVAL_GROWTH_PER_S = 1000;
export const RIVAL_OPENING_TARGET = 600000;
export const RIVAL_TARGET_GAP = 300000;
export const RIVAL_BASE_STEP = 40000;
export const STAKE_COST_TICKETS = 1;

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
    staked: false, // a ticket is staked on this ball's rival
    stakesWon: 0, // staked purses won this game, for the proof ledger
    stakesLost: 0, // stakes lost to a drain this game
    pursePaid: 0, // the purse the last beat paid (150,000 or 300,000)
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
// so a late-game ball always posts a chase worth running. A stake left
// standing when the last ball drained is lost here: the rival kept it.
export function postRival(game) {
  const r = game.rival;
  if (!r) return;
  if (r.staked && !r.beaten) r.stakesLost += 1;
  r.staked = false;
  r.pursePaid = 0;
  const n = game.ballNumber;
  r.name = RIVAL_ROSTER[(n - 1) % RIVAL_ROSTER.length];
  const base = RIVAL_OPENING_TARGET + RIVAL_BASE_STEP * (n - 1);
  r.posted = Math.max(base, game.scoring.score + RIVAL_TARGET_GAP);
  r.elapsed = 0;
  r.target = r.posted;
  r.beaten = false;
}

// Stake a ticket on the live rival: the purse doubles to 300,000. One
// stake per ball, only while the rival is live and unbeaten, only with a
// banked ticket to spend. Spending the ticket is the price — that ticket
// no longer banks at the BANK CLOCK's rate, buys a TRADE window, or
// counts toward the GRAND PRIZE lock — and the bank clock never re-arms
// on a spend, only on a newly earned ticket, like a TRADE.
export function placeStake(game) {
  const r = game.rival;
  if (!r || r.beaten || r.staked) return false;
  if (game.modes.ticketsEarned < STAKE_COST_TICKETS) return false;
  game.modes.ticketsEarned -= STAKE_COST_TICKETS;
  game.modes.locks = Math.min(3, game.modes.ticketsEarned);
  r.staked = true;
  addPopup(game.scoring, 237, 340, '★ STAKES PLACED — PURSE 300,000 ★');
  showBanner(game.modes, 'STAKES PLACED!', `One ticket on ${r.name} — the purse doubles to ${fmt(RIVAL_STAKED_PURSE)}! Beat it or lose the ticket.`);
  sfx.stake();
  return true;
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
// target pays the purse and steals a ticket, once per ball. A staked
// rival pays the doubled purse, and the win counts as a staked purse for
// the proof ledger — the stolen ticket refunds the stake.
export function checkRival(game) {
  const r = game.rival;
  if (!r || r.beaten) return false;
  if (game.scoring.score < rivalTarget(r)) return false;
  r.beaten = true;
  r.purses += 1;
  const purse = r.staked ? RIVAL_STAKED_PURSE : RIVAL_PURSE;
  if (r.staked) r.stakesWon += 1;
  r.pursePaid = purse;
  r.earned += purse;
  game.scoring.score += purse;
  logScore(`RIVAL ${r.name} BEATEN`, purse, game.scoring.score);
  addPopup(game.scoring, 237, 340, `${r.name} BEATEN +${fmt(purse)}`);
  earnTicket(game.modes);
  addPopup(game.scoring, 237, 366, '★ STOLE THE RIVAL TICKET ★');
  showBanner(game.modes, `${r.name} BEATEN!`, r.staked
    ? `Purse +${fmt(purse)} — STAKED — and you stole their ticket!`
    : `Purse +${fmt(purse)} — and you stole their ticket!`);
  sfx.rival();
  return true;
}

// The HUD pill segment while the rival is close: the gap to go, naming
// the purse. A staked rival names its doubled purse and the risk instead —
// the pill is the live stake, whatever the gap. Null while the chase is
// far off or already won.
export function rivalPill(game) {
  const r = game.rival;
  if (!r || r.beaten) return null;
  if (r.staked) {
    return `★ STAKED — PURSE ${fmt(RIVAL_STAKED_PURSE)} — BEAT IT OR LOSE THE TICKET ★`;
  }
  const gap = rivalGap(game);
  if (gap > 150000) return null;
  const hint = game.modes.ticketsEarned >= 1 ? ' • PRESS S TO STAKE, PURSE ×2' : '';
  return `★ RIVAL — ${fmt(gap)} TO GO — BEAT IT FOR +${fmt(RIVAL_PURSE)}${hint} ★`;
}
