// spec.js — the table's published rule stack: the four wizard rungs, each
// with its trigger and its payoff, plus the CANDY CART's cycling prize and
// the DUNK TANK's three-hit ladder — so the sheet reads as rules, not counts.
// RINGS twice starts GRAND MIDWAY (JACKPOT lane 100,000); a third time lights
// CHAMPION (150,000 → 250,000 → 400,000); completing CHAMPION crowns MIDWAY
// CROWN (FERRIS WHEEL 750,000, poppers 5×); three CROWN JEWELS under the crown
// open GRAND CROWN (500,000 → 750,000 → 1,000,000); the cart lane pays
// 10,000 → 25,000 → 50,000 → EXTRA BALL, the top prize once per game; three
// hits on the dunk button pay 25,000 → 50,000 → 100,000 → 250,000.
export function ruleStackLine() {
  return 'RINGS×2→MIDWAY 100k • ×3→CHAMPION 150k→400k • CROWN→FERRIS 750k • 3 JEWELS→GRAND 1M • CANDY→EXTRA BALL • DUNK×3→250k';
}
