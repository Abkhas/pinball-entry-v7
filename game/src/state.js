// state.js — the game state and its staged states. One consistent save state
// across all four shots: the same game's story, score climbing, ball 1 -> 2 -> 2
// -> 3, multiplier and missions only moving in the story's direction.
// Staging loads REAL game states (the same states live play reaches), so the
// proof screen and the staged frames are the game, not a mock.
import { makeBall } from './physics.js';
import { makeFlippers } from './flippers.js';
import { makePlunger } from './plunger.js';
import { buildTable, pathPointAt } from './table.js';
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
    frozen: false, // staged shot: render only, no physics
    frozenT: 0,
    encoreText: null, // fixed ENCORE countdown text for staged shots
    bonusLine: null, // {value, mult} bonus countdown line for staged shots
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
    bounty: makeBounty(), // VERA'S BOUNTY: beating a high-score row pays, once per row
    candy: makeCandyCart(), // CANDY CART: the cycling prize lane, 10,000 -> 25,000 -> 50,000 -> EXTRA BALL
    dunk: makeDunkTank(), // DUNK TANK: three hits dunk the clown, 25,000 -> 50,000 -> 100,000 -> 250,000
    extraBalls: 0, // extra balls banked from the cart, played after ball 3
    coasterRamp: 5000, // next coaster ride's base pay; +5,000 a ride, reset on drain
    shotLog: [], // the last shots with what each paid, for the receipt strip
    crowdExtra: 0, // extra crowd figures this shot — the crowd grows
    aimGuide: null, // staged shot only: {x0, y0, x1, y1} faint aim line
    stats: makeStats(),
    launchSpeed: 0,
  };
}

function setBallAt(game, x, y, vx, vy, trailFrom) {
  const b = makeBall(x, y);
  b.vx = vx;
  b.vy = vy;
  if (trailFrom) {
    // A curved 3-segment trail behind the ball, as if it just flew in.
    for (let i = 3; i >= 1; i--) {
      b.trail.push({
        x: x - vx * 0.016 * i - (trailFrom.bend || 0) * i * i,
        y: y - vy * 0.016 * i,
      });
    }
  }
  game.balls = [b];
  return b;
}

function setMission(game, id, progress, done) {
  const m = game.modes.missions.find((mm) => mm.id === id);
  if (m) {
    m.progress = progress;
    m.done = done;
  }
}

// Shot 1 — COVER. Full table, ball mid-flight toward the lit FERRIS WHEEL ramp,
// left flipper snapped up, right flipper at rest, a bumper flashing with the
// popper's arithmetic. Mid-run and climbing: 175,000, multiplier x3, 3 of 6
// missions done, tour 3/5, tickets 2/3, the first CROWN JEWEL banked (1/3)
// and the BANK CLOCK mid-countdown at 41s, x2 — the board printing BANK NOW
// 30,000 × 2 = 60,000 with 41s left before it cools to x1.5. The CANDY
// CART has paid its first prize (10,000) and the lamp names the next:
// 25,000.
export function stageCover(game) {
  game.phase = 'playing';
  game.frozen = true;
  game.frozenT = 1.35;
  game.scoring.score = 175000;
  game.ballNumber = 1;
  game.scoring.multiplier = 3;
  game.scoring.combo = 3;
  game.modes.locks = 2;
  game.modes.ticketsEarned = 2;
  game.modes.jackpotLit = true;
  setMission(game, 'ringtoss', 2, false);
  setMission(game, 'duckpond', 3, true);
  setMission(game, 'balloonpop', 10, true);
  setMission(game, 'strength', 8, true);
  setMission(game, 'whackamole', 3, false);
  setMission(game, 'carousel', 2, false);
  game.bank.targets[0].down = true;
  game.bank.targets[0].fall = 1;
  game.bank.targets[1].down = true;
  game.bank.targets[1].fall = 1;
  game.table.rollovers.forEach((r) => { r.lit = true; });
  game.poppers[2].flash = 8;
  game.stars[0].lit = true; // the left TICKET STAR is lit, the right one still dark
  game.scoring.popups.push({ x: 480, y: 330, text: 'POPPER 250 × 3 = 750', life: 0.8, maxLife: 1.1 });
  game.tour.booths[0].lit = true; // POPCORN + RING TOSS + DUCK POND lit, tour 3/5
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.grandCrown.jewels = 1; // the first jewel banked — the ladder starts here
  game.bankTimer.leftS = 41; // the BANK CLOCK, mid-countdown at x2: 41s left, cooling to x1.5 at 34s
  game.bankTimer.lastTickets = 2;
  game.coasterRamp = 10000; // the last ride paid at 5,000 — the ramp has climbed
  game.candy.index = 1; // the cart paid 10,000 — the lamp names 25,000 next
  game.candy.earned = 10000;
  game.dunk.hits = 1; // one hit on the dunk button — the clown wobbles, two hits from the first dunk
  game.shotLog = [
    { name: 'FERRIS WHEEL', value: 15000 },
    { name: 'COASTER', value: 15000 },
    { name: 'POPPER', value: 750 },
    { name: 'CANDY CART', value: 10000 },
  ];
  game.crowdExtra = 0;
  game.flippers.left.snap();
  game.flippers.left.angle = game.flippers.left.upAngle;
  game.flippers.left.angularVel = 0;
  const b = setBallAt(game, 430, 400, 260, -640, { bend: -6 });
  b.hero = true; // the cover ball draws hero-big with a gold ring
  b.trail = [
    { x: 412, y: 448 }, { x: 396, y: 496 }, { x: 382, y: 544 },
    { x: 370, y: 592 }, { x: 360, y: 640 },
  ];
  game.stats.longestBallS = 18.4;
  game.stats.ballsSaved = 0;
  game.stats.bestCombo = 3;
}

// Shot 2 — CONTROL / AIM. Ball cradled on the right flipper, plunger held
// compressed at 68% in the MEDIUM skill tier, faint aim guide to the lit
// BALLOON DARTS booth, right sling still flashing from the last kick. The
// ladder has climbed past the cover: 4 of 6 missions done, the second CROWN
// JEWEL banked (2/3), the BANK CLOCK at 37s, still x2, one more face in the crowd.
export function stageAim(game) {
  game.phase = 'playing';
  game.frozen = true;
  game.frozenT = 2.6;
  game.scoring.score = 310000;
  game.ballNumber = 2;
  game.scoring.multiplier = 3;
  game.scoring.combo = 4;
  game.modes.locks = 2;
  game.modes.ticketsEarned = 2;
  game.modes.jackpotLit = false;
  setMission(game, 'ringtoss', 6, true);
  setMission(game, 'duckpond', 3, true);
  setMission(game, 'balloonpop', 10, true);
  setMission(game, 'strength', 8, true);
  setMission(game, 'whackamole', 3, false);
  setMission(game, 'carousel', 2, false);
  game.bank.targets[0].down = true;
  game.bank.targets[0].fall = 1;
  game.bank.targets[1].down = true;
  game.bank.targets[1].fall = 1;
  game.bank.targets[2].down = true;
  game.bank.targets[2].fall = 1;
  game.bank.completions = 1; // the first bank of this ball is banked — the
  // HUD pill reads GRAND MIDWAY 1/2, and the three letters down are the
  // second bank already in progress.
  game.table.rollovers.forEach((r) => { r.lit = true; });
  game.tour.booths[0].lit = true; // POPCORN + RING TOSS + DUCK POND lit, aiming for BALLOON DARTS
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.grandCrown.jewels = 2; // the second jewel banked — one ride from the crown
  game.bankTimer.leftS = 37; // the BANK CLOCK, ticking down from the last ticket, still x2
  game.bankTimer.lastTickets = 2;
  game.coasterRamp = 15000; // a ride paid at 10,000 since the cover — the ramp climbs on
  game.candy.index = 2; // the cart paid 10,000, then 25,000 — the lamp names 50,000 next
  game.candy.earned = 35000;
  game.dunk.hits = 2; // two hits on the dunk button — one more dunks the clown for 25,000
  game.shotLog = [
    { name: 'RING TOSS', value: 3000 },
    { name: 'DUCK POND', value: 1500 },
    { name: 'CANDY CART', value: 25000 },
    { name: 'SOFT SKILL', value: 5000 },
  ];
  game.crowdExtra = 1;
  game.skill.earned = 5000; // ball 1 paid the SOFT tier
  game.plunger.charging = true;
  game.plunger.power = 0.68;
  game.table.slings[1].flash = 6;
  game.encoreText = 'ENCORE SAVE 3.2s';
  // The popup rides in the open arch, clear of the coaster arc above
  // it and the ramp label below it.
  game.scoring.popups.push({ x: 480, y: 660, text: 'SOFT SKILL +5,000', life: 0.9, maxLife: 1.1 });
  game.flippers.right.snap();
  game.flippers.right.angle = game.flippers.right.upAngle;
  game.flippers.right.angularVel = 0;
  // Cradled on the right flipper: mid-flipper, resting on the capsule, still.
  const b = makeBall(592, 1085);
  b.hero = true;
  b.vx = 0;
  b.vy = 0;
  b.trail = [];
  game.balls = [b];
  // Faint aim guide from the cradled ball to the BALLOON DARTS booth.
  game.aimGuide = { x0: 592, y0: 1085, x1: 630, y1: 740 };
  game.stats.longestBallS = 31.7;
  game.stats.ballsSaved = 1;
  game.stats.bestCombo = 5;
}

// Shot 3 — PROOF SCREEN. The ticket stub: 520,000 with the arithmetic on screen.
// The ladder's third rung: all three CROWN JEWELS banked (3/3) and the jackpot
// lit, 5 of 6 missions done. The proof ledger below must sum exactly —
// 520,000 = 230,000 play + 125,000 missions + 60,000 BANK CLOCK x2 + 25,000 tour
// + 20,000 skill + 35,000 candy cart + 25,000 dunk tank. The tickets were
// banked while the clock showed x2: 2 × 15,000 × 2 = 60,000.
export function stageProof(game) {
  game.phase = 'playing';
  game.frozen = true;
  game.frozenT = 3.1;
  game.showProof = true;
  game.scoring.score = 520000;
  game.ballNumber = 2;
  game.scoring.multiplier = 3;
  game.scoring.combo = 0;
  game.modes.locks = 2;
  game.modes.ticketsEarned = 2;
  game.modes.jackpotsCollected = 0;
  game.modes.jackpotLit = true; // 3/3 jewels — the jackpot is lit for the next ball
  setMission(game, 'ringtoss', 6, true);
  setMission(game, 'duckpond', 3, true);
  setMission(game, 'balloonpop', 10, true);
  setMission(game, 'strength', 8, true);
  setMission(game, 'whackamole', 6, true);
  setMission(game, 'carousel', 2, false);
  // One booth tour completed (25,000), the second already 3/5 lit, and two
  // skill tiers paid (SOFT 5,000, MEDIUM 15,000): the proof ledger below
  // must sum exactly — 520,000 = 230,000 play + 125,000 missions + 60,000
  // BANK CLOCK x2 + 25,000 tour + 20,000 skill + 35,000 candy cart + 25,000 dunk tank.
  game.tour.toursCompleted = 1;
  game.tour.tourBonusEarned = 25000;
  // The second tour is 3/5 lit, so the dimmed background behind the stub
  // reads TOUR 3/5 • DONE 1 — the same state the stub states.
  game.tour.booths.slice(0, 3).forEach((b) => { b.lit = true; });
  game.skill.earned = 20000;
  game.skill.tiersLit.med = true;
  game.grandCrown.jewels = 3; // all three sockets lit — the climb that opens GRAND CROWN
  game.bankTimer.leftS = 0; // the pot is spent — banked at x2 while the clock was hot
  game.bankTimer.banked = { base: 30000, mult: 2, paid: 60000 }; // BANK CLOCK x2: 2 × 15,000 → 60,000
  game.bankTimer.lastTickets = 2;
  game.coasterRamp = 20000; // a ride paid at 15,000 since the aim shot
  game.candy.index = 2; // the cart paid 10,000, then 25,000 — the proof carries its line
  game.candy.earned = 35000;
  game.dunk.dunks = 1; // the first dunk paid 25,000 — the pill names 50,000 next, the seat reset
  game.dunk.earned = 25000;
  game.dunk.index = 1;
  game.shotLog = [
    { name: 'MISSION PRIZE', value: 25000 },
    { name: 'TOUR BONUS', value: 25000 },
    { name: 'SKILL PRIZES', value: 20000 },
    { name: 'DUNK TANK', value: 25000 },
  ];
  game.crowdExtra = 2;
  game.stats.longestBallS = 42.3;
  game.stats.ballsSaved = 2;
  game.stats.bestCombo = 7;
}

// Shot 4 — STAKES / GRAND MIDWAY + CHAMPION + MIDWAY CROWN + GRAND CROWN.
// Two balls live, jackpot at 5x, TICKET 3/3 complete, ENCORE counting down,
// a ball at the drain. The bank completed three times this ball: the second
// started GRAND MIDWAY, the third lit CHAMPION, and all three wizard
// jackpots were collected, so MIDWAY CROWN is live — R-I-N-G-S stands again
// in gold, FERRIS WHEEL pays the 750,000 crown jackpot, poppers pay 5×.
// The crown was earned on ball 2 and KEPT ACROSS THE DRAIN into ball 3, so
// the HUD pill and the banner both name the drain survival. Three CROWN
// JEWELS banked under the crown opened GRAND CROWN: the full house paid
// its 25,000 encore as the window opened, the first grand rung (500,000)
// is paid, the next pays 750,000, and the first ball rides the
// CROWN JEWEL rail into the vault with all three sockets lit. The whole
// high-score card is beaten — every bounty paid, 500,000 for the card —
// so the VERA card stars all five rows and the shot log names the beating.
// The CANDY CART paid all three point prizes (85,000) and the EXTRA BALL
// is banked — the HUD reads BALL 3/3 ★EXTRA and the lamp names 10,000,
// the cycle restarted.
// Score is 2,390,000 — 405,000 of play + 500,000 bounties + 25,000
// FULL HOUSE ENCORE + 800,000 CHAMPION + 500,000 GRAND CROWN + 85,000
// CANDY CART + 75,000 DUNK TANK.
export function stageGrandPrize(game) {
  game.phase = 'playing';
  game.frozen = true;
  game.frozenT = 4.4;
  game.scoring.score = 2390000; // 405,000 play + 500,000 bounties + 25,000 FULL HOUSE ENCORE + 800,000 CHAMPION + 500,000 GRAND CROWN + 85,000 CANDY CART + 75,000 DUNK TANK
  game.ballNumber = 3;
  game.scoring.multiplier = 5;
  game.scoring.combo = 6;
  game.modes.locks = 3;
  game.modes.ticketsEarned = 3;
  game.modes.multiball = true;
  game.modes.jackpotLit = true;
  game.modes.jackpotsCollected = 0;
  setMission(game, 'ringtoss', 6, true);
  setMission(game, 'duckpond', 3, true);
  setMission(game, 'balloonpop', 10, true);
  setMission(game, 'strength', 8, true);
  setMission(game, 'whackamole', 6, true);
  setMission(game, 'carousel', 4, true);
  game.bank.targets.forEach((t) => { t.down = true; t.fall = 1; });
  game.bank.completions = 3; // the bank completed three times this ball —
  // the second completion started GRAND MIDWAY, the third lit CHAMPION,
  // so the shelf badge reads ×3 and the HUD pill names the wizard ladder.
  game.grandMidway.active = true;
  game.grandMidway.jackpotLit = true;
  game.grandMidway.spawned = true;
  game.champion.active = false;
  game.champion.rung = 3;
  game.champion.timeLeft = 0;
  game.champion.collected = 3;
  game.champion.earned = 800000; // the full ladder: 150,000 + 250,000 + 400,000
  game.crown.active = true;
  game.crown.paused = false;
  game.crown.timeLeft = 14;
  game.crown.jackpotPaid = false;
  game.crown.keptAcrossDrain = 1; // earned on ball 2, kept across the drain into ball 3
  game.grandCrown.active = true;
  game.grandCrown.rung = 1; // the first grand rung is paid, the next pays 750,000
  game.grandCrown.timeLeft = 12;
  game.grandCrown.collected = 1;
  game.grandCrown.earned = 500000; // the first grand rung
  game.grandCrown.jewels = 3; // all three sockets lit — the climb that opened it
  game.grandCrown.laneArmed = true;
  game.bankTimer.leftS = 0; // the tickets were spent on the crown — no pot left to cool
  game.bankTimer.lastTickets = 3;
  game.coasterRamp = 25000; // a ride paid at 20,000 on the way to the crown
  game.candy.index = 0; // the cart paid 10,000, 25,000 and 50,000, then the EXTRA BALL — the cycle restarted
  game.candy.earned = 85000;
  game.candy.extraBallEarned = true;
  game.dunk.dunks = 2; // two dunks paid 25,000 + 50,000 — one hit toward the 100,000 rung
  game.dunk.earned = 75000;
  game.dunk.index = 2;
  game.dunk.hits = 1;
  game.extraBalls = 1; // the top prize is banked — a fourth ball waits after ball 3
  game.bounty.paid = [true, true, true, true, true]; // the whole card beaten — ADA, PIP, MAX, ZOE, VERA
  game.bounty.earned = 500000; // every bounty paid: 25,000 + 50,000 + 75,000 + 100,000 + 250,000
  game.shotLog = [
    { name: 'CHAMPION', value: 400000 },
    { name: 'DUNK TANK', value: 50000 },
    { name: 'VERA BEATEN', value: 250000 },
    { name: 'GRAND CROWN', value: 500000 },
  ];
  game.crowdExtra = 2; // the fullest crowd — the midway is watching the crown
  game.table.rollovers.forEach((r) => { r.lit = true; });
  game.stars.forEach((s) => { s.lit = true; }); // both TICKET STARS lit in the late game
  // Second tour in progress: POPCORN, RING TOSS and DUCK POND lit — the
  // FULL skill tier on ball 3 lit the third booth directly. One tour
  // completed (25,000), three skill tiers paid (5,000 + 15,000 + 25,000).
  game.tour.toursCompleted = 1;
  game.tour.tourBonusEarned = 25000;
  game.tour.booths[0].lit = true;
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.skill.earned = 45000;
  game.skill.tiersLit.full = true;
  game.modes.banner = { text: 'GRAND CROWN — SUPER-WIZARD MODE!', sub: 'Jewels 3/3 — lit paths pay 500,000 → 1,000,000!' };
  game.modes.bannerLife = 99;
  game.encoreText = 'ENCORE SAVE 2.4s';
  game.bonusLine = { value: 12500, mult: 3 };
  game.flippers.right.snap();
  game.flippers.right.angle = game.flippers.right.upAngle;
  game.flippers.right.angularVel = 0;
  // Ball 1: riding the CROWN JEWEL rail into the vault, mid-arc, lifted
  // with a trail along the rail behind it. Ball 2: at the drain.
  const jp = pathPointAt(game.table.jewelPath, 0.55);
  const b1 = makeBall(jp.x, jp.y);
  b1.hero = true;
  b1.vx = 220;
  b1.vy = -560;
  b1.rail = { path: game.table.jewelPath, t: 0.55, speed: 620 };
  b1.railT = 0.55;
  b1.shadowLift = 14;
  b1.trail = [
    pathPointAt(game.table.jewelPath, 0.44),
    pathPointAt(game.table.jewelPath, 0.33),
    pathPointAt(game.table.jewelPath, 0.22),
    pathPointAt(game.table.jewelPath, 0.12),
    pathPointAt(game.table.jewelPath, 0.04),
  ];
  const b2 = makeBall(478, 1152, 60, 240);
  b2.hero = true;
  b2.trail = [
    { x: 470, y: 1110 }, { x: 462, y: 1072 }, { x: 456, y: 1040 },
    { x: 452, y: 1012 }, { x: 450, y: 988 },
  ];
  game.balls = [b1, b2];
  game.stats.longestBallS = 58.9;
  game.stats.ballsSaved = 2;
  game.stats.bestCombo = 9;
}

export const STAGES = {
  cover: stageCover,
  aim: stageAim,
  proof: stageProof,
  grandprize: stageGrandPrize,
};

export function applyStagedState(game, name) {
  const fn = STAGES[name];
  if (!fn) return false;
  fn(game);
  return true;
}
