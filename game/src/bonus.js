// bonus.js — the end-of-ball bonus countdown, game over and the high-score
// table. A game that can END: last ball drains, the bonus counts down on screen,
// and the score lands on the table — still chasing the entries above it.
import { HIGH_SCORES, BALLS_PER_GAME } from './constants.js';

export const GAME_BALL_COUNT = BALLS_PER_GAME;
export const BONUS_PER_TICKET = 5000;
export const BONUS_PER_MISSION = 10000;

export function makeBonus() {
  return {
    counting: false, // bonus countdown running
    countValue: 0,
    countTimer: 0,
    gameOver: false,
    enteredInitials: false,
    finalRank: 0,
    newHigh: false,
  };
}

// Work out the bonus for this ball: tickets and missions pay out, times the
// multiplier. The ticket leg is priced by the BANK CLOCK: banked hot, the
// tickets pay double; banked cold, they pay half. Shown counting down on
// screen, never as a silent lump.
export function computeBonus(sc, modes, clockMult = 1) {
  const tickets = modes.ticketsEarned * BONUS_PER_TICKET * clockMult;
  const missions = modes.missions.filter((m) => m.done).length * BONUS_PER_MISSION;
  const base = tickets + missions;
  return { base, total: base * sc.multiplier, tickets, missions };
}

export function startBonusCount(bonus, total) {
  bonus.counting = true;
  bonus.countValue = total;
  bonus.countTimer = 0;
}

export function tickBonus(bonus, dt, onDone) {
  if (!bonus.counting) return;
  bonus.countTimer += dt;
  // Count down in visible chunks.
  if (bonus.countTimer > 0.06) {
    bonus.countTimer = 0;
    const step = Math.max(250, Math.floor(bonus.countValue / 12));
    bonus.countValue = Math.max(0, bonus.countValue - step);
    if (bonus.countValue === 0) {
      bonus.counting = false;
      if (onDone) onDone();
    }
  }
}

// Where does this score land on the high-score table? 0 = not on the table.
export function rankOnTable(score) {
  const table = [...HIGH_SCORES].sort((a, b) => b.score - a.score);
  for (let i = 0; i < table.length; i++) {
    if (score > table[i].score) return i + 1;
  }
  return 0;
}

export function highScoreTableWith(score, name) {
  const table = [...HIGH_SCORES, { name: name || 'YOU', score, you: true }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return table;
}
