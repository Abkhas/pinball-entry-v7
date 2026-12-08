// scoring.js — score, multiplier ladder, combo chain, ticket meter and the
// floating score popups. Every award is earned by an aimed shot: the value is
// printed where the shot happened, and the multiplier is a streak you can lose.
import { MULTIPLIER_MAX } from './constants.js';

export const COMBO_WINDOW_S = 4;
export const POPUP_LIFE_S = 1.1;

// Every score event, for the playtest log: {cause, value, total}.
export const SCORE_LOG = [];
export function logScore(cause, value, total) {
  SCORE_LOG.push({ cause, value, total });
  if (SCORE_LOG.length > 200) SCORE_LOG.shift();
}

export function makeScoring() {
  return {
    score: 0,
    multiplier: 2, // the ladder starts at x2; x5 is the jackpot level
    combo: 0,
    comboTimer: 0,
    tickets: 0, // ticket progress toward the next lock (3 ramp hits = 1 ticket)
    popups: [], // {x, y, text, life, maxLife}
  };
}

export function fmt(n) {
  return Math.floor(n).toLocaleString('en-US');
}

// Award points: value times the multiplier, plus a combo bonus for quick chains.
// The combo bonus is capped: a ball bouncing on one feature must never be able
// to farm the ladder.
export function award(sc, x, y, base, label) {
  const comboBonus = Math.min(2500, sc.combo > 1 ? (sc.combo - 1) * 250 : 0);
  const value = base * sc.multiplier + comboBonus;
  sc.score += value;
  logScore(label || 'award', value, sc.score);
  sc.combo += 1;
  sc.comboTimer = COMBO_WINDOW_S;
  sc.popups.push({
    x, y, text: `+${fmt(value)}${label ? ' ' + label : ''}`,
    life: POPUP_LIFE_S, maxLife: POPUP_LIFE_S,
  });
  return value;
}

export function addPopup(sc, x, y, text) {
  sc.popups.push({ x, y, text, life: POPUP_LIFE_S, maxLife: POPUP_LIFE_S });
}

export function tickScoring(sc, dt) {
  if (sc.comboTimer > 0) {
    sc.comboTimer -= dt;
    if (sc.comboTimer <= 0) sc.combo = 0;
  }
  for (const p of sc.popups) p.life -= dt;
  sc.popups = sc.popups.filter((p) => p.life > 0);
}

export function raiseMultiplier(sc) {
  if (sc.multiplier < MULTIPLIER_MAX) {
    sc.multiplier += 1;
    return true;
  }
  return false;
}

// A drain breaks the streak: the ladder falls back to x2.
export function resetMultiplier(sc) {
  sc.multiplier = 2;
  sc.combo = 0;
  sc.comboTimer = 0;
}

// Ramp completions feed the ticket meter: 3 ramp hits earn 1 ticket.
export function feedTicketMeter(sc) {
  sc.tickets += 1;
  if (sc.tickets >= 3) {
    sc.tickets = 0;
    return true; // a ticket is earned
  }
  return false;
}
