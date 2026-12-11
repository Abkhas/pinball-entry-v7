// scoring.js — score, multiplier ladder, combo chain, ticket meter and the
import { MULTIPLIER_MAX } from './constants.js';

export const COMBO_WINDOW_S = 4;
export const POPUP_LIFE_S = 1.1;
export const COMBO_STEP_HITS = [3, 6, 10]; // combo hits that raise x3, x4, x5

export const SCORE_LOG = [];
export function logScore(cause, value, total) {
  SCORE_LOG.push({ cause, value, total });
  if (SCORE_LOG.length > 200) SCORE_LOG.shift();
}

export function makeScoring() {
  return {
    score: 0,
    multiplier: 2, // the ladder starts at x2; x5 is the jackpot level
    combo: 0, // consecutive aimed hits this streak
    comboTimer: 0, // time since the last hit; shown, never a decay trigger
    hitsSinceFlipper: 0, // aimed hits since the ball last left the flippers
    tickets: 0, // ticket progress toward the next lock (3 ramp hits = 1 ticket)
    popups: [], // {x, y, text, life, maxLife}
    tradeMult: 1, // the TRADE window's locked rate, 1 when no window is live
    tradeEarned: 0, // the extra the live TRADE rate has added, for the proof ledger
  };
}

export function fmt(n) {
  return Math.floor(n).toLocaleString('en-US');
}

export function registerAimedHit(sc) {
  sc.combo += 1;
  sc.comboTimer = COMBO_WINDOW_S;
  sc.hitsSinceFlipper += 1;
  const rung = sc.combo >= COMBO_STEP_HITS[2] ? 5
    : sc.combo >= COMBO_STEP_HITS[1] ? 4
    : sc.combo >= COMBO_STEP_HITS[0] ? 3 : 2;
  sc.multiplier = Math.max(sc.multiplier, rung);
}

export function award(sc, x, y, base, label) {
  const comboBonus = Math.min(2500, sc.combo > 1 ? (sc.combo - 1) * 250 : 0);
  const baseValue = base * sc.multiplier + comboBonus;
  // A live TRADE window multiplies the shot on top of the combo ladder,
  // and the extra it adds is the trade's earnings, tracked exactly.
  const tradeMult = sc.tradeMult || 1;
  const value = baseValue * tradeMult;
  if (tradeMult > 1) sc.tradeEarned = (sc.tradeEarned || 0) + (value - baseValue);
  sc.score += value;
  logScore(label || 'award', value, sc.score);
  registerAimedHit(sc);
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
  // The combo never decays on a timer: only a whiff or a drain breaks it.
  if (sc.comboTimer > 0) sc.comboTimer -= dt;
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
  sc.hitsSinceFlipper = 0;
}

// A whiff: the ball reached the flippers without hitting anything since it
// last left them. The streak breaks, the ladder steps down one rung.
export function registerWhiff(sc) {
  const dropped = sc.combo > 0 || sc.multiplier > 2;
  sc.combo = 0;
  sc.comboTimer = 0;
  sc.hitsSinceFlipper = 0;
  sc.multiplier = Math.max(2, sc.multiplier - 1);
  return dropped;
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
