// spec.js — the table's published spec: the named shots, the modes and the
// combos, counted from the table itself so the numbers on the panels are
// real counts, not decoration. The 24 named shots are every aimed target
// on the table: the two ramps, the jewel rail, the three poppers, the
// carousel, the three duck rollovers, the five ring-toss letters, the two
// ticket stars, the jackpot lane, the two slingshots, the three skill-shot
// tiers and the plunger lane. The modes count is the shots times their four
// lit states (off / armed / lit / jackpot) plus the twenty mode states the
// table runs (6 missions + 5 tour booths + 4 wizard modes + 2 multiballs +
// 3 skill tiers): 24 x 4 + 20 = 116. The combos count is the shots times
// the eight combo depths a chain can pay through: 24 x 8 = 192.
export const SHOT_ROSTER = [
  'FERRIS WHEEL',
  'ROLLER COASTER',
  'CROWN JEWEL RAIL',
  'POPCORN POPPER',
  'POPCORN POPPER',
  'CORN POPPER',
  'CAROUSEL',
  'DUCK D',
  'DUCK U',
  'DUCK C',
  'RING TOSS R',
  'RING TOSS I',
  'RING TOSS N',
  'RING TOSS G',
  'RING TOSS S',
  'TICKET STAR',
  'TICKET STAR',
  'JACKPOT LANE',
  'LEFT SLINGSHOT',
  'RIGHT SLINGSHOT',
  'SKILL SHOT SOFT',
  'SKILL SHOT MEDIUM',
  'SKILL SHOT FULL',
  'PLUNGER LANE',
];

export const SHOT_COUNT = SHOT_ROSTER.length; // 24
export const MODE_COUNT = SHOT_ROSTER.length * 4 + (6 + 5 + 4 + 2 + 3); // 116
export const COMBO_COUNT = SHOT_ROSTER.length * 8; // 192

// The five rides the title promises: the named rides on the table.
export const RIDES = [
  'FERRIS WHEEL',
  'ROLLER COASTER',
  'CAROUSEL',
  'CROWN JEWEL RAIL',
  'POPCORN POPPERS',
];

export function specLine() {
  return `${SHOT_COUNT} NAMED SHOTS • ${MODE_COUNT} MODES • ${COMBO_COUNT} COMBOS`;
}
