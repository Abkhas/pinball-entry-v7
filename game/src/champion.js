// champion.js — the third rung on the R-I-N-G-S bank: CHAMPION wizard mode.
import { showBanner } from './modes.js';
import { JACKPOT_LANE } from './grandmidway.js';
import { startCrown } from './crown.js';
import { fmt } from './scoring.js';
import { sfx } from './audio.js';

export const CHAMPION_LADDER = [150000, 250000, 400000];
export const CHAMPION_DURATION_S = 25;
export const CHAMPION_TOTAL = CHAMPION_LADDER[0] + CHAMPION_LADDER[1] + CHAMPION_LADDER[2];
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

export function championCurrent(ch) {
  return CHAMPION_LADDER[Math.min(ch.rung, CHAMPION_LADDER.length - 1)];
}

export function championNext(ch) {
  return ch.rung + 1 < CHAMPION_LADDER.length ? CHAMPION_LADDER[ch.rung + 1] : null;
}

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

export function clearChampion(ch) {
  ch.active = false;
  ch.timeLeft = 0;
  ch.rung = 0;
  ch.laneArmed = true;
}
