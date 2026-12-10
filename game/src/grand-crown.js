// grand-crown.js — the fifth rung above CROWN: GRAND CROWN.
// Three CROWN JEWELS banked while MIDWAY CROWN is lit open it: a short
// timed super-wizard window where the three lit paths — the CROWN JEWEL
// rail, the FERRIS WHEEL ramp and the left inlane JACKPOT lane — pay a
// GRAND CROWN jackpot on an escalating ladder instead of their usual prize.
// The ladder climbs 500,000, then 750,000, then 1,000,000; collecting all
// three ends the window with the table calling the total. The window is
// timed, so the ladder is a race the player can see counting down in the
// HUD pill. The mode belongs to the ball: when the last ball drains it
// clears, and the jewels reset so the climb starts again. One job: the
// GRAND CROWN state, its start, its ladder and its countdown. The jewels
// themselves are banked in crown-jewel.js; the ramp payout in rails.js;
// the lane hit in collisions.js; the HUD pill in hud.js.
import { showBanner } from './modes.js';
import { JACKPOT_LANE } from './grandmidway.js';
import { fmt, logScore } from './scoring.js';
import { FULL_HOUSE_ENCORE_VALUE } from './constants.js';
import { sfx } from './audio.js';

// The escalating ladder: first, second and final grand jackpots.
export const GRAND_CROWN_LADDER = [500000, 750000, 1000000];
export const GRAND_CROWN_DURATION_S = 15;
export const GRAND_CROWN_TOTAL = GRAND_CROWN_LADDER[0] + GRAND_CROWN_LADDER[1] + GRAND_CROWN_LADDER[2];
// Jewels banked toward the window: three open it.
export const GRAND_CROWN_JEWELS_NEEDED = 3;
// The lane re-arms only once every ball is this far from its centre —
// wider than the trigger, so a ball rolling out of the trigger on the
// guide cannot pay twice from the same pass.
export const GRAND_CROWN_LANE_REARM_R = 80;

export function makeGrandCrown() {
  return {
    active: false,
    rung: 0, // 0..2, the next ladder value to pay
    timeLeft: 0, // seconds left in the super-wizard window
    collected: 0, // ladder jackpots paid this game, for the proof panel
    earned: 0, // total value paid by the ladder, for the proof panel
    jewels: 0, // CROWN JEWELS banked toward the window, 0..3
    laneArmed: true, // the lane pays one rung per pass through it
    flash: 0,
  };
}

// The current ladder value — the one the next lit lane or ramp pays.
export function grandCrownCurrent(gc) {
  return GRAND_CROWN_LADDER[Math.min(gc.rung, GRAND_CROWN_LADDER.length - 1)];
}

// The next ladder value after the current one, or null on the final rung.
export function grandCrownNext(gc) {
  return gc.rung + 1 < GRAND_CROWN_LADDER.length ? GRAND_CROWN_LADDER[gc.rung + 1] : null;
}

// Open GRAND CROWN: the window starts, the ladder resets to its first
// rung, and the table calls it out. A second start while the mode is live
// does nothing — the jewels keep counting, the window does not restart.
// The opening also pays the FULL HOUSE ENCORE once: the third jewel fills
// the house (crowd rank 2 from the jewels plus the live crown is 48/48),
// so the room erupts for a flat 25,000 — no multiplier, no combo, the same
// flat-pay shape as the DUCK POND payoff — printed on the crowd meter line
// and logged on the receipt strip. A later re-opening pays it again.
export function startGrandCrown(game) {
  const gc = game.grandCrown;
  if (gc.active) return;
  gc.active = true;
  gc.rung = 0;
  gc.timeLeft = GRAND_CROWN_DURATION_S;
  gc.laneArmed = true;
  gc.flash = 8;
  showBanner(game.modes, 'GRAND CROWN — SUPER-WIZARD MODE!', 'Three grand jackpots: 500,000 → 750,000 → 1,000,000 — jewel rail, FERRIS WHEEL and JACKPOT lane pay!');
  sfx.grandCrown();
  game.scoring.score += FULL_HOUSE_ENCORE_VALUE;
  logScore('FULL_HOUSE_ENCORE', FULL_HOUSE_ENCORE_VALUE, game.scoring.score);
}

// Collect one ladder rung: pay the current value and climb to the next
// rung. Collecting all three ends the window with the total called out,
// and the jewels reset so the climb can start again while the crown is
// still lit. Returns the value paid, or 0 when the mode is not live.
export function collectGrandCrownJackpot(game) {
  const gc = game.grandCrown;
  if (!gc.active) return 0;
  const value = grandCrownCurrent(gc);
  gc.collected += 1;
  gc.earned += value;
  gc.rung += 1;
  gc.flash = 8;
  if (gc.rung >= GRAND_CROWN_LADDER.length) {
    gc.active = false;
    gc.timeLeft = 0;
    gc.jewels = 0;
    showBanner(game.modes, 'GRAND CROWN COMPLETE!', `All three grand jackpots — ${fmt(GRAND_CROWN_TOTAL)} — the midway bows to its grand champion!`);
  }
  sfx.grandCrownJackpot();
  return value;
}

// The super-wizard window counts down once per tick. At zero the mode ends
// quietly — the ladder values not yet won are simply gone, and the jewels
// reset so the climb starts again. The lane re-arms once every ball has
// left it: a ball parked in the lane pays one rung per pass through, never
// the whole ladder from one spot. The window needs its feeder: if the crown
// is gone, the window closes with it.
export function tickGrandCrown(game, dt) {
  const gc = game.grandCrown;
  if (gc.flash > 0) gc.flash--;
  if (!gc.laneArmed) {
    const inLane = game.balls.some((b) => {
      const dx = b.x - JACKPOT_LANE.x;
      const dy = b.y - JACKPOT_LANE.y;
      return dx * dx + dy * dy < GRAND_CROWN_LANE_REARM_R * GRAND_CROWN_LANE_REARM_R;
    });
    if (!inLane) gc.laneArmed = true;
  }
  if (!gc.active) return;
  if (!game.crown.active) {
    clearGrandCrown(game);
    return;
  }
  gc.timeLeft -= dt;
  if (gc.timeLeft <= 0) {
    gc.active = false;
    gc.timeLeft = 0;
    gc.jewels = 0;
    showBanner(game.modes, 'GRAND CROWN OVER', 'The super-wizard window closed — bank three jewels again to re-open it.');
  }
}

// The window ends with the ball: the last ball out clears it, so the next
// ball starts dark and the ladder cannot pay on a ball that is gone. The
// jewels reset with it — the climb starts again. A window that was never
// live leaves the banked jewels alone: the crown's progress survives the
// drain even when the window does not.
export function clearGrandCrown(game) {
  const gc = game.grandCrown;
  if (!gc.active) return;
  gc.active = false;
  gc.timeLeft = 0;
  gc.rung = 0;
  gc.jewels = 0;
  gc.laneArmed = true;
}

// A new game starts dark: the window, the ladder ledger and the jewels
// all clear with it.
export function resetGrandCrown(gc) {
  gc.active = false;
  gc.rung = 0;
  gc.timeLeft = 0;
  gc.collected = 0;
  gc.earned = 0;
  gc.jewels = 0;
  gc.laneArmed = true;
  gc.flash = 0;
}
