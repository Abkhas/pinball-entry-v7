// bank-timer.js — the BANK CLOCK on the BANK-or-RIDE choice. Unbanked
// tickets sit under a 49-second countdown: the pot cools in printed steps
// as seconds tick — x2 while 35s or more are left, x1.5 to 20s, x1 to 8s,
// x0.5 for the last 7 seconds — and at 0s it holds at x0.5, never below.
// A new ticket re-arms the clock to 49s. Banking spends the tickets: the
// record of the last bank (base, multiplier, paid) rides on the timer for
// the receipt strip and the proof ledger. The clock only ticks while a
// ball is live, and it clears when the tickets are spent on the GRAND
// PRIZE lock. The panel in panels.js reads this state, so the countdown
// the player sees is the real one.
export const BANK_WINDOW_S = 49;
export const BANK_CLOCK_STEPS = [
  { from: 49, to: 35, mult: 2, color: '#ffd166' },
  { from: 34, to: 20, mult: 1.5, color: '#ffb347' },
  { from: 19, to: 8, mult: 1, color: '#ff7a45' },
  { from: 7, to: 0, mult: 0.5, color: '#ff4d4d' },
];

export function makeBankTimer() {
  return {
    leftS: 0, // seconds left on the clock, 0 when held at the floor or no tickets
    lastTickets: 0, // ticketsEarned the clock was last armed for
    banked: null, // the last bank: {base, mult, paid}, for the receipt and the proof
  };
}

// The step the clock sits in, by seconds left — ceiling, so a fresh 49s reads x2.
export function bankClockStep(leftS) {
  const s = Math.max(0, Math.ceil(leftS));
  return BANK_CLOCK_STEPS.find((st) => s <= st.from && s >= st.to) || BANK_CLOCK_STEPS[3];
}

// The pot multiplier right now: the step's, x0.5 at 0s.
export function bankClockMult(bt) {
  return bankClockStep(bt.leftS).mult;
}

// The next step down and the second it starts, or null at the floor.
export function bankClockNext(bt) {
  const i = BANK_CLOCK_STEPS.indexOf(bankClockStep(bt.leftS));
  if (i >= BANK_CLOCK_STEPS.length - 1) return null;
  const next = BANK_CLOCK_STEPS[i + 1];
  return { mult: next.mult, at: next.from };
}

export function tickBankTimer(game, dt) {
  const bt = game.bankTimer;
  const n = game.modes.ticketsEarned;
  if (n === 0) {
    bt.leftS = 0;
    bt.lastTickets = 0;
    bt.banked = null;
    return;
  }
  // A new ticket re-arms the clock at the full window and clears the old bank.
  if (n !== bt.lastTickets) {
    bt.leftS = BANK_WINDOW_S;
    bt.lastTickets = n;
    bt.banked = null;
  }
  if (bt.leftS > 0) {
    bt.leftS -= dt;
    if (bt.leftS <= 0) bt.leftS = 0; // holds at x0.5 — the floor, never below
  }
}
