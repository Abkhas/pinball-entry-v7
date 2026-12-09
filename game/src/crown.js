// crown.js — the fourth rung above CHAMPION: MIDWAY CROWN.
// Completing the CHAMPION ladder — all three wizard jackpots, 150,000 +
// 250,000 + 400,000 — crowns the player: a 20-second window where the
// table itself changes. The R-I-N-G-S bank re-stands in gold, the FERRIS
// WHEEL ramp pays a single CROWN JACKPOT of 750,000, and every POPCORN
// POPPER pays 5x until the window closes. The crown belongs to the GAME,
// not the ball: a drain cannot take it. When the last ball drains the
// window PAUSES with its seconds left, and it resumes on the next ball's
// serve — the player keeps the crown they earned instead of losing the
// whole endgame to one bad bounce. It only ends when the 20 seconds run
// out in play, or when a new game starts. One job: the CROWN state, its
// start, its jackpot, its countdown, and its survival across the drain.
// The ladder completion itself lives in champion.js; the ramp payout in
// rails.js; the popper payout in collisions.js; the gold bank and the HUD
// pill in features.js and hud.js.
import { showBanner } from './modes.js';
import { fmt } from './scoring.js';
import { clearGrandCrown } from './grand-crown.js';
import { sfx } from './audio.js';

// The single crown jackpot, paid once per crown by the FERRIS WHEEL ramp.
export const CROWN_JACKPOT = 750000;
export const CROWN_DURATION_S = 20;
// Poppers pay this many times their base value while the crown is live.
export const CROWN_POPPER_MULT = 5;

export function makeCrown() {
  return {
    active: false,
    paused: false, // true while the window waits out a drain, between balls
    timeLeft: 0, // seconds left in the crown window
    jackpotPaid: false, // the FERRIS WHEEL crown jackpot pays once per crown
    collected: 0, // crown jackpots paid this game, for the proof panel
    earned: 0, // total value paid by the crown, for the proof panel
    keptAcrossDrain: 0, // drains the crown survived this game, for the proof panel
    flash: 0,
  };
}

// Open MIDWAY CROWN: the window starts, the bank re-stands in gold, and
// the table calls it out. The banner names the crown stakes in one breath
// — the ramp jackpot, the popper multiplier and the drain survival — so
// the player reads them without opening the proof.
export function startCrown(game) {
  const crown = game.crown;
  if (crown.active) return;
  crown.active = true;
  crown.paused = false;
  crown.timeLeft = CROWN_DURATION_S;
  crown.jackpotPaid = false;
  crown.flash = 8;
  showBanner(game.modes, 'MIDWAY CROWN — CHAMPION COMPLETE!', 'FERRIS WHEEL pays 750,000 — poppers pay 5× — survives the drain!');
  sfx.crown();
}

// Collect the crown jackpot: the FERRIS WHEEL ramp pays 750,000 once per
// crown. Returns the value paid, or 0 when the mode is not live or the
// jackpot is already spent — the window itself stays open, so the poppers
// keep paying 5x until it closes.
export function collectCrownJackpot(game) {
  const crown = game.crown;
  if (!crown.active || crown.paused || crown.jackpotPaid) return 0;
  crown.jackpotPaid = true;
  crown.collected += 1;
  crown.earned += CROWN_JACKPOT;
  crown.flash = 8;
  showBanner(game.modes, `CROWN JACKPOT +${fmt(CROWN_JACKPOT)}!`, 'The FERRIS WHEEL pays the crown — poppers still pay 5× until the window closes.');
  sfx.crownJackpot();
  return CROWN_JACKPOT;
}

// The crown window counts down once per tick — but only while a ball is
// live. Between balls it waits: the drain pauses the clock, it never
// steals the seconds. At zero the mode ends — the bank drops back to its
// ordinary state and the poppers pay plain again. The crown can only be
// earned again by climbing the ladder anew.
export function tickCrown(game, dt) {
  const crown = game.crown;
  if (crown.flash > 0) crown.flash--;
  if (!crown.active || crown.paused) return;
  crown.timeLeft -= dt;
  if (crown.timeLeft <= 0) {
    crown.active = false;
    crown.timeLeft = 0;
    // The feeder is gone: the grand window closes with the crown.
    clearGrandCrown(game);
    showBanner(game.modes, 'CROWN OVER', 'The midway bows to its champion — climb the ladder again to re-crown.');
  }
}

// The drain cannot take the crown: when the last ball drains with the
// window live, the clock freezes and the crown waits for the next ball.
// Called from the drain module, which owns the last-ball decision.
export function pauseCrownOnDrain(game) {
  const crown = game.crown;
  if (!crown.active || crown.paused) return;
  crown.paused = true;
  crown.keptAcrossDrain += 1;
}

// The next ball is served: a paused crown resumes with the seconds it
// had left, and the table says so — the player sees the crown they kept.
export function resumeCrown(game) {
  const crown = game.crown;
  if (!crown.active || !crown.paused) return;
  crown.paused = false;
  crown.flash = 8;
  showBanner(game.modes, 'MIDWAY CROWN RESUMES!', `Kept across the drain — ${Math.max(0, Math.ceil(crown.timeLeft))}s left, FERRIS WHEEL still pays ${fmt(CROWN_JACKPOT)}.`);
  sfx.crown();
}

// A new game starts dark: the crown clears, and the kept count resets
// with it. Only a fresh game — never a drain — ends a crown early.
export function clearCrown(crown) {
  crown.active = false;
  crown.paused = false;
  crown.timeLeft = 0;
  crown.jackpotPaid = false;
  crown.keptAcrossDrain = 0;
}
