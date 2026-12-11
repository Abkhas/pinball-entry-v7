// trade.js — the TRADE exchange: banked tickets buy a timed multiplier
// at a moving rate. The rate ticks live, one step every 3 seconds, over
// the triangle x2 → x3 → x4 → x3, printed huge on the board. Press T with
// at least one banked ticket to lock the CURRENT rate for 20 seconds:
// every aimed shot pays times the locked rate on top of the combo
// multiplier, and the extra the rate adds is tracked exactly as the
// trade's earnings. Spending the ticket is the price — that ticket no
// longer banks at the BANK CLOCK's rate, no longer feeds the end-of-ball
// bonus, and no longer counts toward the GRAND PRIZE lock — so the trade
// is a priced choice between a safe bank and twenty seconds of hot
// scoring. The window freezes while the bonus counts down, like HURRY-UP,
// and resumes on the next ball. The rate itself keeps ticking while a ball
// is live, bought or not, so the board always shows a live price.
// The earnings accumulator lives on scoring — award() is the single
// scoring choke point, so the trade's share of every paid shot is exact.
import { fmt, addPopup } from './scoring.js';
import { showBanner } from './modes.js';
import { sfx } from './audio.js';

export const TRADE_RATES = [2, 3, 4, 3];
export const TRADE_TICK_S = 3;
export const TRADE_WINDOW_S = 20;
export const TRADE_COST_TICKETS = 1;

export function makeTrade() {
  return {
    active: false, // a locked rate is live right now
    phase: 0, // seconds the rate has been ticking this game
    timeLeft: 0, // seconds left on the locked window
    trades: 0, // windows bought this game
    lastRate: 0, // the rate of the last window bought, for the proof ledger
    boughtRate: 0, // the rate locked by the live window
  };
}

// The live rate right now: one step every 3 seconds over x2 → x3 → x4 → x3.
export function tradeRate(t) {
  if (!t) return TRADE_RATES[0];
  return TRADE_RATES[Math.floor(t.phase / TRADE_TICK_S) % TRADE_RATES.length];
}

// Seconds until the rate ticks to the next rung.
export function tradeNextIn(t) {
  if (!t) return TRADE_TICK_S;
  return Math.max(0, TRADE_TICK_S - (t.phase % TRADE_TICK_S));
}

// The next rung after the live one, for the board's "NEXT x4" line.
export function tradeNextRate(t) {
  if (!t) return TRADE_RATES[1];
  const i = Math.floor(t.phase / TRADE_TICK_S) % TRADE_RATES.length;
  return TRADE_RATES[(i + 1) % TRADE_RATES.length];
}

// One tick while a ball is live: the rate ticks on, and a locked window
// counts down. The window freezes while the bonus counts down.
export function tickTrade(game, dt) {
  const t = game.trade;
  if (!t) return;
  t.phase += dt;
  if (!t.active) return;
  t.timeLeft -= dt;
  if (t.timeLeft <= 0) {
    t.active = false;
    t.timeLeft = 0;
    game.scoring.tradeMult = 1;
    addPopup(game.scoring, 480, 700, 'TRADE WINDOW CLOSED');
  }
}

// Buy the live rate: spend one banked ticket, lock the current rate for
// 20 seconds. Returns false when there is nothing to spend or a window
// is already live.
export function buyTrade(game) {
  const t = game.trade;
  if (!t || t.active) return false;
  if (game.modes.ticketsEarned < TRADE_COST_TICKETS) return false;
  game.modes.ticketsEarned -= TRADE_COST_TICKETS;
  game.modes.locks = Math.min(3, game.modes.ticketsEarned);
  const rate = tradeRate(t);
  t.active = true;
  t.timeLeft = TRADE_WINDOW_S;
  t.trades += 1;
  t.lastRate = rate;
  t.boughtRate = rate;
  game.scoring.tradeMult = rate;
  addPopup(game.scoring, 480, 700, `TRADE LOCKED x${rate} — 20s!`);
  showBanner(game.modes, `TRADE LOCKED x${rate}!`, `One ticket spent — every shot pays x${rate} for ${TRADE_WINDOW_S} seconds!`);
  sfx.trade();
  return true;
}

// The HUD pill segment while a window is live: the locked rate, the
// seconds left, and what the window has earned so far.
export function tradePill(game) {
  const t = game.trade;
  if (!t || !t.active) return null;
  return `⇄ TRADE x${t.boughtRate} LOCKED • ${Math.max(0, Math.ceil(t.timeLeft))}s • EARNED +${fmt(game.scoring.tradeEarned || 0)}`;
}
