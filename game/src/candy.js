// candy.js — the CANDY CART's cycling prize lane. The cart was set
// dressing; now it pays. A rollover lane runs through the cart, high on
// the right mid-table above the coaster crossing: each pass through it
// collects the currently-lit prize and advances the lamp — 10,000, then
// 25,000, then 50,000, then the EXTRA BALL — and the cycle restarts. The
// lamp above the cart always names the NEXT prize, so the gamble is a
// calculation: ride the lane now for the small prize, or wait for the
// ball to come back around when the big one is lit. The EXTRA BALL is
// the top prize and the only way to earn a fourth ball: it pays once per
// game, and once earned the cycle walks the three point prizes only.
// Prizes pay FLAT, never multiplied — like the bounties, the cart is a
// prize, not a farm — but a pass counts as an aimed hit, so the combo
// ladder still credits the shot. One job: the ladder, the hit, the payout.
import { fmt, logScore, addPopup, registerAimedHit } from './scoring.js';
import { showBanner } from './modes.js';
import { sfx } from './audio.js';

// The cart's footprint on the table: the body spans x 748-834, y 578-612.
export const CANDY_X = 791;
export const CANDY_Y = 595;
export const CANDY_R = 40;

export const CANDY_PRIZES = [
  { label: '10,000', value: 10000, extra: false },
  { label: '25,000', value: 25000, extra: false },
  { label: '50,000', value: 50000, extra: false },
  { label: 'EXTRA BALL', value: 0, extra: true },
];

export function makeCandyCart() {
  return {
    index: 0, // the prize the lamp names next
    earned: 0, // point prizes paid so far this game, for the proof ledger
    extraBallEarned: false, // the top prize pays once per game
    armed: true, // a pass collects only on entry; re-arms once the ball leaves
    flash: 0,
  };
}

// The prize the lamp names: the cycle skips the EXTRA BALL once earned.
export function nextCandyPrize(cart) {
  if (!cart) return CANDY_PRIZES[0];
  for (let i = 0; i < CANDY_PRIZES.length; i++) {
    const p = CANDY_PRIZES[(cart.index + i) % CANDY_PRIZES.length];
    if (!p.extra || !cart.extraBallEarned) return p;
  }
  return CANDY_PRIZES[0];
}

// A ball in the cart lane: collect the lit prize, once per entry. A ball
// parked in the zone pays once, then the lane re-arms only after every
// ball leaves it — the same arming rule as the jackpot lane.
export function hitCandyCart(b, cart) {
  if (!cart || !cart.armed) return null;
  const dx = b.x - CANDY_X;
  const dy = b.y - CANDY_Y;
  if (dx * dx + dy * dy >= (CANDY_R + b.r) * (CANDY_R + b.r)) return null;
  cart.armed = false;
  cart.flash = 8;
  return nextCandyPrize(cart);
}

// Pay the collected prize: points flat, or the extra ball with its call.
// The lamp advances either way, so the next pass names the next prize.
export function collectCandyPrize(game, prize) {
  const cart = game.candy;
  if (!cart || !prize) return null;
  registerAimedHit(game.scoring);
  if (prize.extra) {
    cart.extraBallEarned = true;
    game.extraBalls += 1;
    showBanner(game.modes, 'EXTRA BALL!', 'The CANDY CART pays the top prize — one more ball!');
    addPopup(game.scoring, CANDY_X, CANDY_Y - 44, '★ EXTRA BALL ★');
    sfx.candyExtra();
  } else {
    cart.earned += prize.value;
    game.scoring.score += prize.value;
    logScore('CANDY_CART', prize.value, game.scoring.score);
    addPopup(game.scoring, CANDY_X, CANDY_Y - 44, `CANDY CART +${fmt(prize.value)}`);
    sfx.candy();
  }
  cart.index = (cart.index + 1) % CANDY_PRIZES.length;
  return prize;
}

// Per-tick: re-arm the lane once no ball is inside it, decay the flash.
export function tickCandyCart(game) {
  const cart = game.candy;
  if (!cart) return;
  if (cart.flash > 0) cart.flash--;
  if (cart.armed) return;
  const inside = (game.balls || []).some((b) => {
    const dx = b.x - CANDY_X;
    const dy = b.y - CANDY_Y;
    return dx * dx + dy * dy < (CANDY_R + b.r + 10) * (CANDY_R + b.r + 10);
  });
  if (!inside) cart.armed = true;
}
