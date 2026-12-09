// crown.js — the fourth rung above CHAMPION: MIDWAY CROWN.
// Completing the CHAMPION ladder — all three wizard jackpots, 150,000 +
// 250,000 + 400,000 — crowns the player: a 20-second window where the
// table itself changes. The R-I-N-G-S bank re-stands in gold, the FERRIS
// WHEEL ramp pays a single CROWN JACKPOT of 750,000, and every POPCORN
// POPPER pays 5x until the window closes. The crown belongs to the ball:
// when the last ball drains it clears, and it can only be earned again by
// climbing the whole ladder a second time. One job: the CROWN state, its
// start, its jackpot and its countdown. The ladder completion itself lives
// in champion.js; the ramp payout in rails.js; the popper payout in
// collisions.js; the gold bank and the HUD pill in features.js and hud.js.
import { showBanner } from './modes.js';
import { fmt } from './scoring.js';
import { sfx } from './audio.js';

// The single crown jackpot, paid once per crown by the FERRIS WHEEL ramp.
export const CROWN_JACKPOT = 750000;
export const CROWN_DURATION_S = 20;
// Poppers pay this many times their base value while the crown is live.
export const CROWN_POPPER_MULT = 5;

export function makeCrown() {
  return {
    active: false,
    timeLeft: 0, // seconds left in the crown window
    jackpotPaid: false, // the FERRIS WHEEL crown jackpot pays once per crown
    collected: 0, // crown jackpots paid this game, for the proof panel
    earned: 0, // total value paid by the crown, for the proof panel
    flash: 0,
  };
}

// Open MIDWAY CROWN: the window starts, the bank re-stands in gold, and
// the table calls it out. The banner names the crown stakes in one breath
// — the ramp jackpot and the popper multiplier — so the player reads them
// without opening the proof.
export function startCrown(game) {
  const crown = game.crown;
  if (crown.active) return;
  crown.active = true;
  crown.timeLeft = CROWN_DURATION_S;
  crown.jackpotPaid = false;
  crown.flash = 8;
  showBanner(game.modes, 'MIDWAY CROWN — CHAMPION COMPLETE!', 'FERRIS WHEEL pays 750,000 — poppers pay 5× for 20s!');
  sfx.crown();
}

// Collect the crown jackpot: the FERRIS WHEEL ramp pays 750,000 once per
// crown. Returns the value paid, or 0 when the mode is not live or the
// jackpot is already spent — the window itself stays open, so the poppers
// keep paying 5x until it closes.
export function collectCrownJackpot(game) {
  const crown = game.crown;
  if (!crown.active || crown.jackpotPaid) return 0;
  crown.jackpotPaid = true;
  crown.collected += 1;
  crown.earned += CROWN_JACKPOT;
  crown.flash = 8;
  showBanner(game.modes, `CROWN JACKPOT +${fmt(CROWN_JACKPOT)}!`, 'The FERRIS WHEEL pays the crown — poppers still pay 5× until the window closes.');
  sfx.crownJackpot();
  return CROWN_JACKPOT;
}

// The crown window counts down once per tick. At zero the mode ends —
// the bank drops back to its ordinary state and the poppers pay plain
// again. The crown can only be earned again by climbing the ladder anew.
export function tickCrown(game, dt) {
  const crown = game.crown;
  if (crown.flash > 0) crown.flash--;
  if (!crown.active) return;
  crown.timeLeft -= dt;
  if (crown.timeLeft <= 0) {
    crown.active = false;
    crown.timeLeft = 0;
    showBanner(game.modes, 'CROWN OVER', 'The midway bows to its champion — climb the ladder again to re-crown.');
  }
}

// The crown ends with the ball: the last ball out clears it, so the next
// ball starts dark and the FERRIS WHEEL cannot pay a crown on a ball
// that is gone.
export function clearCrown(crown) {
  crown.active = false;
  crown.timeLeft = 0;
  crown.jackpotPaid = false;
}
