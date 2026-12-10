// hurryup.js — HURRY-UP: a timed decaying-value shot. Completing the BOOTH
// TOUR (5/5) starts an 18-second window: the prize starts at 200,000 and
// cools 10,000 a second to a 20,000 floor, and one strike on the CAROUSEL
// spinner banks whatever it is worth at that second. The BANK CLOCK prices
// WHEN you bank a ticket pot; HURRY-UP prices HOW FAST you hit a lit shot.
import { fmt, logScore, addPopup, registerAimedHit } from './scoring.js';
import { sfx } from './audio.js';

export const HURRYUP_WINDOW_S = 18;
export const HURRYUP_START_VALUE = 200000;
export const HURRYUP_DECAY_PER_S = 10000;
export const HURRYUP_FLOOR_VALUE = 20000;

export function makeHurryUp() {
  return {
    active: false, // a window is live: the spinner is the lit shot
    elapsed: 0, // seconds since the window opened
    banked: null, // the last bank: {value, secondsLeft}, for the receipt and proof
    earned: 0, // hurry-up money paid this game, for the proof ledger
  };
}

// The prize right now: 200,000 minus 10,000 per whole second elapsed,
// never below the 20,000 floor — whole seconds only, so the banked value
// is always a whole number and the proof ledger sums exactly. The floor
// is reached exactly as the window ends.
export function hurryUpValue(hu) {
  if (!hu || !hu.active) return 0;
  return Math.max(HURRYUP_FLOOR_VALUE, HURRYUP_START_VALUE - HURRYUP_DECAY_PER_S * Math.floor(hu.elapsed));
}

export function hurryUpSecondsLeft(hu) {
  if (!hu || !hu.active) return 0;
  return Math.max(0, Math.ceil(HURRYUP_WINDOW_S - hu.elapsed));
}

// The trigger: a completed tour starts (or restarts) the window. It never
// fires during multiball — three balls on the table would make a timed
// single shot meaningless — so a tour completed mid-multiball still pays
// its bonus and ticket, just without opening a window.
export function startHurryUp(game) {
  if (!game || !game.hurryup) return false;
  if (game.modes.multiball || (game.grandMidway && game.grandMidway.active)) return false;
  const hu = game.hurryup;
  hu.active = true;
  hu.elapsed = 0;
  hu.banked = null;
  return true;
}

// One tick while a ball is live: the window cools, and at 18s it closes
// unbanked — the prize is gone, not held.
export function tickHurryUp(game, dt) {
  const hu = game.hurryup;
  if (!hu || !hu.active) return;
  hu.elapsed += dt;
  if (hu.elapsed >= HURRYUP_WINDOW_S) {
    hu.active = false;
    hu.elapsed = HURRYUP_WINDOW_S;
    addPopup(game.scoring, 480, 860, 'HURRY-UP COOLED — GONE');
  }
}

// One spinner strike banks the current decaying value and closes the
// window. Returns the value banked, or 0 when no window is live.
export function tryBankHurryUp(game) {
  const hu = game.hurryup;
  if (!hu || !hu.active) return 0;
  const value = hurryUpValue(hu);
  const secondsLeft = hurryUpSecondsLeft(hu);
  hu.active = false;
  hu.banked = { value, secondsLeft };
  hu.earned += value;
  game.scoring.score += value;
  logScore('HURRY-UP', value, game.scoring.score);
  registerAimedHit(game.scoring);
  addPopup(game.scoring, 480, 860, `HURRY-UP +${fmt(value)} • ${secondsLeft}s LEFT`);
  sfx.jackpot();
  return value;
}

// The HUD pill segment while a window is live: the live value and the
// seconds left, naming the shot. Null when no window is live.
export function hurryUpPill(hu) {
  if (!hu || !hu.active) return null;
  return `⏱ HURRY-UP ${fmt(hurryUpValue(hu))} • ${hurryUpSecondsLeft(hu)}s — HIT THE SPINNER`;
}

// The draw: a countdown bar under the HUD pill, and on the spinner a
// pulsing gold lamp ring naming the live value with the cooling formula
// under it — the target shot is lit and priced while the window runs.
export function drawHurryUp(ctx, game) {
  const hu = game.hurryup;
  if (!hu || !hu.active) return;
  const frac = Math.max(0, (HURRYUP_WINDOW_S - hu.elapsed) / HURRYUP_WINDOW_S);
  ctx.save();
  ctx.fillStyle = 'rgba(22, 11, 51, 0.95)';
  ctx.fillRect(330, 101, 300, 7);
  ctx.fillStyle = frac > 0.5 ? '#ffd166' : frac > 0.25 ? '#ffb347' : '#ff4d4d';
  ctx.fillRect(330, 101, 300 * frac, 7);
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 1;
  ctx.strokeRect(330, 101, 300, 7);
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 6);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(480, 920, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`HURRY-UP ${fmt(hurryUpValue(hu))}`, 480, 988);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '11px sans-serif';
  ctx.fillText('200,000 − 10,000/s → 20,000', 480, 1006);
  ctx.restore();
}
