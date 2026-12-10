// spec.js — the table's published rule stack: the four wizard rungs, each
// with its trigger and its payoff, plus the CANDY CART's cycling prize, the
// DUNK TANK's three-hit ladder and the BANK CLOCK's 49-second cooling
// ladder — so the sheet reads as rules, not counts. RINGS twice starts
// GRAND MIDWAY (JACKPOT lane 100,000); a third time lights CHAMPION
// (150,000 → 250,000 → 400,000); completing CHAMPION crowns MIDWAY CROWN
// (FERRIS WHEEL 750,000, poppers 5×); three CROWN JEWELS under the crown
// open GRAND CROWN (500,000 → 750,000 → 1,000,000); the cart lane pays
// 10,000 → 25,000 → 50,000 → EXTRA BALL, the top prize once per game; three
// hits on the dunk button pay 25,000 → 50,000 → 100,000 → 250,000; and
// unbanked tickets cool x2 → x1.5 → x1 → x0.5 over 49s, holding at x0.5.
export function ruleStackLine() {
  return 'CLOCK 49s x2→x0.5 • RINGS×2 MIDWAY 100k • ×3 CHAMP 400k • CROWN 750k • JEWELS 1M • CANDY EXTRA • DUNK 250k';
}
