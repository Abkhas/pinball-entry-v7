// scoring.js — score, multiplier ladder, combo chain, ticket meter and the
// floating score popups. Every award is earned by an aimed shot: the value is
// printed where the shot happened, and the multiplier is a streak you can lose.
// The multiplier ladder climbs on consecutive aimed hits (x2 -> x3 at 3 hits,
// x4 at 6, x5 at 10) and steps DOWN on a whiff — a ball that reaches the
// flippers without hitting anything — or on a drain. It never decays on a
// timer the player cannot see.
import { MULTIPLIER_MAX } from './constants.js';

export const COMBO_WINDOW_S = 4;
export const POPUP_LIFE_S = 1.1;
export const COMBO_STEP_HITS = [3, 6, 10]; // combo hits that raise x3, x4, x5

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
    combo: 0, // consecutive aimed hits this streak
    comboTimer: 0, // time since the last hit; shown, never a decay trigger
    hitsSinceFlipper: 0, // aimed hits since the ball last left the flippers
    tickets: 0, // ticket progress toward the next lock (3 ramp hits = 1 ticket)
    popups: [], // {x, y, text, life, maxLife}
  };
}

export function fmt(n) {
  return Math.floor(n).toLocaleString('en-US');
}

// One aimed hit lands: the streak grows, and the multiplier steps up at
// the ladder rungs. Never steps DOWN here — only a whiff or a drain does.
export function registerAimedHit(sc) {
  sc.combo += 1;
  sc.comboTimer = COMBO_WINDOW_S;
  sc.hitsSinceFlipper += 1;
  const rung = sc.combo >= COMBO_STEP_HITS[2] ? 5
    : sc.combo >= COMBO_STEP_HITS[1] ? 4
    : sc.combo >= COMBO_STEP_HITS[0] ? 3 : 2;
  sc.multiplier = Math.max(sc.multiplier, rung);
}

// Award points: value times the multiplier, plus a combo bonus for quick chains.
// The combo bonus is capped: a ball bouncing on one feature must never be able
// to farm the ladder.
export function award(sc, x, y, base, label) {
  const comboBonus = Math.min(2500, sc.combo > 1 ? (sc.combo - 1) * 250 : 0);
  const value = base * sc.multiplier + comboBonus;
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
  // The combo never decays on a timer: only a whiff or a drain breaks the
  // streak. The timer is kept as a display value only.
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
// last left them. The streak breaks and the ladder steps down one rung,
// never below x2. Returns true when anything actually dropped.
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
