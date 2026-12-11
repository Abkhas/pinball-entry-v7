// bank-timer.js — the BANK CLOCK on the BANK-or-RIDE choice. Unbanked
export const BANK_WINDOW_S = 49;
export const BANK_CLOCK_STEPS = [
  { from: 49, to: 35, mult: 2, color: '#ffd166' },
  { from: 34, to: 20, mult: 1.5, color: '#ffb347' },
  { from: 19, to: 8, mult: 1, color: '#ff7a45' },
  { from: 7, to: 0, mult: 0.5, color: '#ff4d4d' },
];

export function makeBankTimer() {
  return {
    leftS: 0, // seconds left on the clock, 0 at the floor or with no tickets
    lastTickets: 0, // ticketsEarned the clock was last armed for
    banked: null, // the last bank {base, mult, paid}, for receipt and proof
  };
}

export function bankClockStep(leftS) {
  const s = Math.max(0, Math.ceil(leftS));
  return BANK_CLOCK_STEPS.find((st) => s <= st.from && s >= st.to) || BANK_CLOCK_STEPS[3];
}

export function bankClockMult(bt) {
  return bankClockStep(bt.leftS).mult;
}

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
  if (n > bt.lastTickets) {
    // A NEW ticket re-arms the clock to 49s and clears the old bank record.
    bt.leftS = BANK_WINDOW_S;
    bt.lastTickets = n;
    bt.banked = null;
  } else {
    // Spending a ticket (a TRADE) never re-arms the clock: the pot keeps
    // cooling from where it was, and the old bank record stands.
    bt.lastTickets = n;
  }
  if (bt.leftS > 0) {
    bt.leftS -= dt;
    if (bt.leftS <= 0) bt.leftS = 0; // holds at x0.5 — the floor, never below
  }
}
