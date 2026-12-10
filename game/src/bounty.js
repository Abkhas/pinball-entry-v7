// bounty.js — VERA'S BOUNTY: beat the champion, take the bounty. Passing a
// high-score row mid-game pays once per row per game — ADA 25,000, PIP 50,000,
// MAX 75,000, ZOE 100,000, RINGMASTER VERA 250,000 — 500,000 for the full
// card. One job: the ladder, the check, the payout. A bounty pays only on
// score earned by PLAY: the check reads score minus bounties already paid,
// so paying one bounty can never cross the next row and trigger it.
import { HIGH_SCORES } from './constants.js';
import { fmt, logScore, addPopup } from './scoring.js';
import { showBanner } from './modes.js';
import { sfx } from './audio.js';

// One bounty per regular, cheapest row first. HIGH_SCORES is top-first,
// so the ladder is its reverse; the values climb with the row.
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

// Score earned by play alone: bounties never count toward the next bounty.
export function playScore(game) {
  return game.scoring.score - game.bounty.earned;
}

// The next row still to beat, or null once the whole card is beaten.
export function nextBounty(bounty) {
  const i = bounty.paid.indexOf(false);
  return i < 0 ? null : BOUNTY_LADDER[i];
}

export function bountyEarned(bounty) {
  return bounty.earned;
}

// Is this high-score name's bounty paid? For the VERA card and the stub.
export function bountyPaidFor(bounty, name) {
  const i = BOUNTY_LADDER.findIndex((row) => row.name === name);
  return i >= 0 && bounty.paid[i];
}

// Pay every row the play score has crossed and not yet paid. Checked
// against play score only, so a payment can never trigger the next row.
// Pays the popup on the VERA card, logs the beating for the receipt strip,
// and names the highest row beaten in the banner.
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
