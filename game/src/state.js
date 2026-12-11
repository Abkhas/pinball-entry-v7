// state.js — the game state. One consistent save state rides from shot
// to shot: every counter the table prints is a field here, so a run's
// progress reads the same from every angle.
import { makeFlippers } from './flippers.js';
import { makePlunger } from './plunger.js';
import { buildTable } from './table.js';
import { makePoppers } from './bumpers.js';
import { makeDropBank, makeStarTargets } from './targets.js';
import { makeSpinner } from './spinner.js';
import { makeScoring } from './scoring.js';
import { makeModes } from './modes.js';
import { makeGrandMidway } from './grandmidway.js';
import { makeChampion } from './champion.js';
import { makeCrown } from './crown.js';
import { makeGrandCrown } from './grand-crown.js';
import { makeBallSave } from './ballsave.js';
import { makeBonus } from './bonus.js';
import { makeBoothTour } from './booths.js';
import { makeSkillShot } from './skillshot.js';
import { makeBankTimer } from './bank-timer.js';
import { makeBounty } from './bounty.js';
import { makeCandyCart } from './candy.js';
import { makeDunkTank } from './dunk.js';
import { makeHurryUp } from './hurryup.js';
import { makeMystery } from './mystery.js';
import { makeRival } from './rival.js';
import { makeTrade } from './trade.js';
import { makeEncore } from './encore.js';
import { makeBuyBack } from './buyback.js';

export function makeStats() {
  return {
    longestBallS: 0,
    ballsSaved: 0,
    bestCombo: 0,
    ballStartT: 0,
    ferrisHits: 0,
    coasterHits: 0,
    rampHits: 0,
    shotsFired: 0,
  };
}

export function makeGame() {
  return {
    phase: 'attract', // attract | playing | bonus | gameover
    showProof: false,
    frozen: false, // render pause: the playtest harness freezes a frame to
    frozenT: 0, // photograph it; live play never sets this
    bonusLine: null, // {value, mult} bonus countdown line, set live in the bonus phase
    time: 0,
    balls: [],
    ballNumber: 1,
    flippers: makeFlippers(),
    plunger: makePlunger(),
    table: buildTable(),
    poppers: makePoppers(),
    bank: makeDropBank(),
    stars: makeStarTargets(),
    spinner: makeSpinner(),
    scoring: makeScoring(),
    modes: makeModes(),
    grandMidway: makeGrandMidway(),
    champion: makeChampion(),
    crown: makeCrown(),
    grandCrown: makeGrandCrown(),
    ballSave: makeBallSave(),
    bonus: makeBonus(),
    tour: makeBoothTour(),
    skill: makeSkillShot(),
    bankTimer: makeBankTimer(), // the BANK CLOCK on BANK-or-RIDE
    bounty: makeBounty(), // VERA'S BOUNTY: beating a high-score row pays once
    candy: makeCandyCart(), // CANDY CART: prizes 10,000 -> 25,000 -> 50,000 -> EXTRA BALL
    dunk: makeDunkTank(), // DUNK TANK: three hits dunk the clown, 25,000 -> 250,000
    hurryup: makeHurryUp(), // HURRY-UP: the tour's 18s decaying prize, 200,000 - 10,000/s to 20,000
    mystery: makeMystery(), // MYSTERY: the IN-lane ? target, awards 50,000 up to LIGHT GRAND MIDWAY
    rival: makeRival(), // RIVAL: the travelling carnival's live target, 150,000 purse + a stolen ticket
    trade: makeTrade(), // TRADE: the moving rate, x2 -> x4, one banked ticket locks it for 20s
    encore: makeEncore(), // ENCORE: the sixth rung above LIGHT GRAND MIDWAY, 750,000 -> 1,500,000
    buyback: makeBuyBack(), // BUY-BACK: the drain rescue, 1 ticket re-serves the same ball
    extraBalls: 0, // extra balls banked from the cart, played after ball 3
    coasterRamp: 5000, // next coaster ride's base pay; +5,000 a ride, reset on drain
    shotLog: [], // the last shots with what each paid
    crowdExtra: 0, // crowd rank override, set by the playtest harness
    aimGuide: null, // the aim line while the plunger charges: {x0, y0, x1, y1}
    stats: makeStats(),
    launchSpeed: 0,
  };
}

