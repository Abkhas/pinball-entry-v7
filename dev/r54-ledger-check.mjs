// r54 proof-ledger check (node): build the proof shot's state and run the
// game's own breakdownLines, asserting the lines sum exactly to the score.
import { breakdownLines } from '../game/src/hud.js';

const game = {
  scoring: { score: 1015000, multiplier: 3, tradeEarned: 45000 },
  modes: {
    ticketsEarned: 3,
    jackpotsCollected: 0,
    missions: [
      { name: 'RING TOSS', progress: 6, goal: 6, done: true },
      { name: 'DUCK POND', progress: 3, goal: 3, done: true },
      { name: 'BALLOON POP', progress: 10, goal: 10, done: true },
      { name: 'STRENGTH TEST', progress: 8, goal: 8, done: true },
      { name: 'WHACK-A-MOLE', progress: 6, goal: 6, done: true },
      { name: 'CAROUSEL', progress: 2, goal: 4, done: false },
    ],
  },
  ballNumber: 2,
  stats: { longestBallS: 42.3, ballsSaved: 2, bestCombo: 7 },
  bankTimer: { banked: { base: 15000, mult: 2, paid: 30000 } },
  tour: { booths: [{ lit: true }, { lit: true }, { lit: true }, { lit: false }, { lit: false }], toursCompleted: 1, tourBonusEarned: 25000 },
  skill: { earned: 20000 },
  candy: { earned: 35000 },
  dunk: { earned: 25000 },
  hurryup: { banked: { value: 140000, secondsLeft: 12 }, earned: 140000 },
  mystery: { earned: 50000, last: { number: 1, label: '50,000', value: 50000 } },
  rival: { name: 'THE GILDED COMET', purses: 1, earned: 300000, stakesWon: 1 },
  trade: { trades: 1, lastRate: 3 },
  bounty: { earned: 150000 },
  grandMidway: { jackpotsCollected: 0 },
  champion: { earned: 0 },
  crown: { earned: 0, keptAcrossDrain: 0 },
  grandCrown: { earned: 0 },
  encore: { earned: 0 },
  extraBalls: 0,
};

const lines = breakdownLines(game);
const sum = lines.reduce((s, [, v]) => s + v, 0);
console.log('ledger lines:');
for (const [label, value] of lines) console.log(`  ${String(value).padStart(7)}  ${label}`);
console.log(`sum ${sum} vs score ${game.scoring.score}`);
if (sum !== game.scoring.score) {
  console.error(`FAIL: ledger sums to ${sum}, not ${game.scoring.score}`);
  process.exit(1);
}
const rival = lines.find(([label]) => label.startsWith('RIVAL'));
if (!rival || rival[1] !== 300000 || !rival[0].includes('1 STAKED')) {
  console.error('FAIL: rival line is not the staked 300,000:', rival);
  process.exit(1);
}
console.log('ledger: OK — 18 lines sum exactly to 1,015,000, rival line names the stake');
