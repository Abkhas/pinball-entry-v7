// bank-timer.js — the priced clock on the BANK-or-RIDE choice. Unbanked
// tickets sit on the table under a countdown: bank them while the pot is
// hot and they pay double, let the clock run out and the pot cools to
// single. The timer starts at 60 seconds the moment the first ticket is
// earned, and re-arms at 60 whenever a new ticket lands. It only counts
// down while a ball is live, and it clears when the tickets are spent on
// the GRAND PRIZE lock. The panel in panels.js reads this state, so the
// countdown the player sees is the real one.
export const BANK_WINDOW_S = 60;
export const BANK_POT_MULT = 2;
export const BANK_COOL_MULT = 1;

export function makeBankTimer() {
  return {
    leftS: 0, // seconds left on the hot pot, 0 when cooled or no tickets
    hot: false, // the pot pays double while true
    lastTickets: 0, // ticketsEarned the timer was last armed for
  };
}

// The pot multiplier right now: double while the clock is hot, single after.
export function bankPotMult(bankTimer) {
  return bankTimer.hot ? BANK_POT_MULT : BANK_COOL_MULT;
}

export function tickBankTimer(game, dt) {
  const bt = game.bankTimer;
  const n = game.modes.ticketsEarned;
  if (n === 0) {
    bt.leftS = 0;
    bt.hot = false;
    bt.lastTickets = 0;
    return;
  }
  // A new ticket re-arms the pot at the full window.
  if (n !== bt.lastTickets) {
    bt.leftS = BANK_WINDOW_S;
    bt.hot = true;
    bt.lastTickets = n;
  }
  if (bt.hot && bt.leftS > 0) {
    bt.leftS -= dt;
    if (bt.leftS <= 0) {
      bt.leftS = 0;
      bt.hot = false;
    }
  }
}
