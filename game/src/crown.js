// crown.js — the fourth rung above CHAMPION: MIDWAY CROWN.
import { showBanner } from './modes.js';
import { fmt } from './scoring.js';
import { clearGrandCrown } from './grand-crown.js';
import { sfx } from './audio.js';

export const CROWN_JACKPOT = 750000;
export const CROWN_DURATION_S = 20;
export const CROWN_POPPER_MULT = 5;

export function makeCrown() {
  return {
    active: false,
    paused: false, // true while the window waits out a drain
    timeLeft: 0, // seconds left in the crown window
    jackpotPaid: false, // the FERRIS WHEEL crown jackpot pays once
    collected: 0, // crown jackpots paid this game
    earned: 0, // total value paid by the crown
    keptAcrossDrain: 0, // drains the crown survived this game
    flash: 0,
  };
}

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
// steals the seconds. At zero the mode ends and the poppers pay plain.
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
export function pauseCrownOnDrain(game) {
  const crown = game.crown;
  if (!crown.active || crown.paused) return;
  crown.paused = true;
  crown.keptAcrossDrain += 1;
}

// The next ball is served: a paused crown resumes with the seconds it
// had left, and the table says so.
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
