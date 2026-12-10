// spec.js — the table's published rule stack: the four wizard rungs, each
// with its trigger and its payoff, so the sheet reads as rules, not counts.
// RINGS twice starts GRAND MIDWAY (JACKPOT lane 100,000); a third time
// lights CHAMPION (150,000 → 250,000 → 400,000); completing CHAMPION crowns
// MIDWAY CROWN (FERRIS WHEEL 750,000, poppers 5×); three CROWN JEWELS
// under the crown open GRAND CROWN (500,000 → 750,000 → 1,000,000).
export function ruleStackLine() {
  return 'RINGS×2→MIDWAY 100k • RINGS×3→CHAMPION 150k→400k • CROWN→FERRIS 750k • 3 JEWELS→GRAND CROWN 1M';
}
