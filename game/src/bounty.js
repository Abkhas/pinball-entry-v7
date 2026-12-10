// bounty.js — VERA'S BOUNTY: beat the champion, take the bounty. Passing a
import { HIGH_SCORES } from './constants.js';
import { fmt, logScore, addPopup } from './scoring.js';
import { showBanner } from './modes.js';
import { sfx } from './audio.js';

export const BOUNTY_VALUES = [25000, 50000, 75000, 100000, 250000];
export const BOUNTY_TOTAL = 500000;
export const BOUNTY_LADDER = [...HIGH_SCORES].reverse().map((r, i) => ({
  name: r.name,
  score: r.score,
  value: BOUNTY_VALUES[i],
}));

export function makeBounty() {
  return {
    paid: BOUNTY_LADDER.map(() => false),
    earned: 0, // bounty money paid so far this game, for the proof ledger
  };
}

export function playScore(game) {
  return game.scoring.score - game.bounty.earned;
}

export function nextBounty(bounty) {
  const i = bounty.paid.indexOf(false);
  return i < 0 ? null : BOUNTY_LADDER[i];
}

export function bountyEarned(bounty) {
  return bounty.earned;
}

export function bountyPaidFor(bounty, name) {
  const i = BOUNTY_LADDER.findIndex((row) => row.name === name);
  return i >= 0 && bounty.paid[i];
}

export function checkBounties(game) {
  const b = game.bounty;
  if (!b) return [];
  const ps = playScore(game);
  const due = BOUNTY_LADDER.filter((row, i) => !b.paid[i] && ps >= row.score);
  for (const row of due) {
    const i = BOUNTY_LADDER.indexOf(row);
    b.paid[i] = true;
    b.earned += row.value;
    game.scoring.score += row.value;
    logScore(`${row.name} BEATEN`, row.value, game.scoring.score);
    addPopup(game.scoring, 237, 520, `${row.name} BEATEN +${fmt(row.value)}`);
  }
  if (due.length > 0) {
    const top = due[due.length - 1];
    showBanner(game.modes, `${top.name} BEATEN!`, `Bounty +${fmt(top.value)} — the midway roars!`);
    sfx.bounty();
  }
  return due;
}
