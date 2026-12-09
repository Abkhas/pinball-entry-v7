// champion.js — the third rung on the R-I-N-G-S bank: CHAMPION wizard mode.
// Completing the ring-toss bank a THIRD time in one ball lights it: a short
// timed window where the two lit jackpot paths — the FERRIS WHEEL ramp and
// the left inlane JACKPOT lane — pay a CHAMPION jackpot on an escalating
// ladder instead of their usual prize. The ladder climbs 150,000, then
// 250,000, then 400,000; collecting all three crowns the player —
// MIDWAY CROWN opens above the ladder (see crown.js).
// The window is timed, so the ladder is a race the player can see counting
// down in the HUD pill. The mode belongs to the ball: when the last ball
// drains it clears, and the bank-completion count resets on the next ball.
// One job: the CHAMPION state, its start, its ladder and its countdown.
// The bank completion itself lives in collisions.js; the ramp payout in
// rails.js; the lane hit in collisions.js; the HUD pill in hud.js.
import { showBanner } from './modes.js';
import { JACKPOT_LANE } from './grandmidway.js';
import { startCrown } from './crown.js';
import { fmt } from './scoring.js';
import { sfx } from './audio.js';

// The escalating ladder: first, second and final wizard jackpots.
export const CHAMPION_LADDER = [150000, 250000, 400000];
export const CHAMPION_DURATION_S = 25;
export const CHAMPION_TOTAL = CHAMPION_LADDER[0] + CHAMPION_LADDER[1] + CHAMPION_LADDER[2];
// The lane re-arms only once every ball is this far from its centre —
// wider than the trigger, so a ball rolling out of the trigger on the
// guide cannot pay twice from the same pass.
export const CHAMPION_LANE_REARM_R = 80;

export function makeChampion() {
  return {
    active: false,
    rung: 0, // 0..2, the next ladder value to pay
    timeLeft: 0, // seconds left in the wizard window
    collected: 0, // ladder jackpots paid this game, for the proof panel
    earned: 0, // total value paid by the ladder, for the proof panel
    laneArmed: true, // the lane pays one rung per pass through it
    flash: 0,
  };
}

// The current ladder value — the one the next lit lane or ramp pays.
export function championCurrent(ch) {
  return CHAMPION_LADDER[Math.min(ch.rung, CHAMPION_LADDER.length - 1)];
}

// The next ladder value after the current one, or null on the final rung.
export function championNext(ch) {
  return ch.rung + 1 < CHAMPION_LADDER.length ? CHAMPION_LADDER[ch.rung + 1] : null;
}

// Open CHAMPION: the window starts, the ladder resets to its first rung,
// and the table calls it out. A second start while the mode is live does
// nothing — the bank keeps counting, the window does not restart.
export function startChampion(game) {
  const ch = game.champion;
  if (ch.active) return;
  ch.active = true;
  ch.rung = 0;
  ch.timeLeft = CHAMPION_DURATION_S;
  ch.laneArmed = true;
  showBanner(game.modes, 'CHAMPION — WIZARD MODE!', 'Three wizard jackpots: 150,000 → 250,000 → 400,000 — ramps and JACKPOT lane pay!');
  sfx.champion();
}

// Collect one ladder rung: pay the current value, climb to the next rung,
// and crown the player when the final rung is paid — the mode ends and
// MIDWAY CROWN opens above it (see crown.js). Returns the value paid, or
// 0 when the mode is not live.
export function collectChampionJackpot(game) {
  const ch = game.champion;
  if (!ch.active) return 0;
  const value = championCurrent(ch);
  ch.collected += 1;
  ch.earned += value;
  ch.rung += 1;
  ch.flash = 8;
  if (ch.rung >= CHAMPION_LADDER.length) {
    ch.active = false;
    ch.timeLeft = 0;
    startCrown(game);
  }
  sfx.championJackpot();
  return value;
}

// The wizard window counts down once per tick. At zero the mode ends
// quietly — the ladder values not yet won are simply gone. The lane
// re-arms once every ball has left it: a ball parked in the lane pays one
// rung per pass through, never the whole ladder from one spot.
export function tickChampion(game, dt) {
  const ch = game.champion;
  if (ch.flash > 0) ch.flash--;
  if (!ch.laneArmed) {
    const inLane = game.balls.some((b) => {
      const dx = b.x - JACKPOT_LANE.x;
      const dy = b.y - JACKPOT_LANE.y;
      return dx * dx + dy * dy < CHAMPION_LANE_REARM_R * CHAMPION_LANE_REARM_R;
    });
    if (!inLane) ch.laneArmed = true;
  }
  if (!ch.active) return;
  ch.timeLeft -= dt;
  if (ch.timeLeft <= 0) {
    ch.active = false;
    ch.timeLeft = 0;
    showBanner(game.modes, 'CHAMPION MODE OVER', 'The wizard window closed — complete the bank again to re-light it.');
  }
}

// The mode ends with the ball: the last ball out clears it, so the next
// ball starts dark and the ladder cannot pay on a ball that is gone.
export function clearChampion(ch) {
  ch.active = false;
  ch.timeLeft = 0;
  ch.rung = 0;
  ch.laneArmed = true;
}
