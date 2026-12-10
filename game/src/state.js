// state.js — the game state and its staged states. One consistent save state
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
import { makeHurryUp } from './hurryup.js';
import { makeMystery } from './mystery.js';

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
    frozen: false, // staged shot: render only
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
    bounty: makeBounty(), // VERA'S BOUNTY: beating a high-score row pays once
    candy: makeCandyCart(), // CANDY CART: prizes 10,000 -> 25,000 -> 50,000 -> EXTRA BALL
    dunk: makeDunkTank(), // DUNK TANK: three hits dunk the clown, 25,000 -> 250,000
    hurryup: makeHurryUp(), // HURRY-UP: the tour's 18s decaying prize, 200,000 - 10,000/s to 20,000
    mystery: makeMystery(), // MYSTERY: the IN-lane ? target, awards 50,000 up to LIGHT GRAND MIDWAY
    extraBalls: 0, // extra balls banked from the cart, played after ball 3
    coasterRamp: 5000, // next coaster ride's base pay; +5,000 a ride, reset on drain
    shotLog: [], // the last shots with what each paid
    crowdExtra: 0, // extra crowd figures this shot
    aimGuide: null, // staged shot only: {x0, y0, x1, y1} aim line
    stats: makeStats(),
    launchSpeed: 0,
  };
}

function setBallAt(game, x, y, vx, vy, trailFrom) {
  const b = makeBall(x, y);
  b.vx = vx;
  b.vy = vy;
  if (trailFrom) {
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
  game.stars[0].lit = true; // the left TICKET STAR is lit, the right one dark
  game.scoring.popups.push({ x: 480, y: 330, text: 'POPPER 250 × 3 = 750', life: 0.8, maxLife: 1.1 });
  game.tour.booths[0].lit = true; // POPCORN + RING TOSS + DUCK POND lit, tour 3/5
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.grandCrown.jewels = 1; // the first jewel banked — the ladder starts here
  game.bankTimer.leftS = 41; // BANK CLOCK mid-countdown at x2: 41s left, cooling to x1.5 at 34s
  game.bankTimer.lastTickets = 2;
  game.tour.toursCompleted = 1; // one tour done (25,000) — it opened HURRY-UP; the second tour is 3/5
  game.tour.tourBonusEarned = 25000;
  game.hurryup.active = true; // HURRY-UP live on the cover: 6s in, 140,000 on the spinner, 12s left
  game.hurryup.elapsed = 6;
  game.mystery.lit = true; // MYSTERY lit on the cover too: both IN lanes rolled, #1 pays 50,000
  game.mystery.inlanes[0].lit = true;
  game.mystery.inlanes[1].lit = true;
  game.coasterRamp = 10000; // the last ride paid at 5,000 — the ramp has climbed
  game.candy.index = 1; // the cart paid 10,000 — the lamp names 25,000 next
  game.candy.earned = 10000;
  game.dunk.hits = 1; // one hit on the dunk button — two hits from the first dunk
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
  game.bank.completions = 1; // the first bank of this ball is banked
  game.table.rollovers.forEach((r) => { r.lit = true; });
  game.tour.booths[0].lit = true; // POPCORN + RING TOSS + DUCK POND lit, aiming for BALLOON DARTS
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.grandCrown.jewels = 2; // the second jewel banked — one ride from the crown
  game.bankTimer.leftS = 37; // BANK CLOCK ticking down from the last ticket, still x2
  game.bankTimer.lastTickets = 2;
  game.tour.toursCompleted = 1; // the cover's tour stands — one done (25,000), the second 3/5
  game.tour.tourBonusEarned = 25000;
  game.hurryup.banked = { value: 140000, secondsLeft: 12 }; // the cover's window banked 6s in: 200,000 - 10,000 x 6 = 140,000
  game.hurryup.earned = 140000;
  game.mystery.index = 1; // MYSTERY #1 paid 50,000 — the lamp names #2, 100,000, next
  game.mystery.collected = 1;
  game.mystery.earned = 50000;
  game.mystery.last = { number: 1, label: '50,000', value: 50000 };
  game.coasterRamp = 15000; // a ride paid at 10,000 since the cover — the ramp climbs on
  game.candy.index = 2; // the cart paid 10,000, then 25,000 — the lamp names 50,000 next
  game.candy.earned = 35000;
  game.dunk.hits = 2; // two hits on the dunk button — one more dunks for 25,000
  game.shotLog = [
    { name: 'RING TOSS', value: 3000 },
    { name: 'HURRY-UP', value: 140000 },
    { name: 'CANDY CART', value: 25000 },
    { name: 'MYSTERY #1', value: 50000 },
  ];
  game.crowdExtra = 1;
  game.skill.earned = 5000; // ball 1 paid the SOFT tier
  game.plunger.charging = true;
  game.plunger.power = 0.68;
  game.table.slings[1].flash = 6;
  game.encoreText = 'ENCORE SAVE 3.2s';
  game.scoring.popups.push({ x: 480, y: 660, text: 'SOFT SKILL +5,000', life: 0.9, maxLife: 1.1 });
  game.flippers.right.snap();
  game.flippers.right.angle = game.flippers.right.upAngle;
  game.flippers.right.angularVel = 0;
  const b = makeBall(592, 1085);
  b.hero = true;
  b.vx = 0;
  b.vy = 0;
  b.trail = [];
  game.balls = [b];
  game.aimGuide = { x0: 592, y0: 1085, x1: 630, y1: 740 };
  game.stats.longestBallS = 31.7;
  game.stats.ballsSaved = 1;
  game.stats.bestCombo = 5;
}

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
  game.tour.toursCompleted = 1;
  game.tour.tourBonusEarned = 25000;
  game.tour.booths.slice(0, 3).forEach((b) => { b.lit = true; });
  game.skill.earned = 20000;
  game.skill.tiersLit.med = true;
  game.grandCrown.jewels = 3; // all three sockets lit — the climb that opens GRAND CROWN
  game.bankTimer.leftS = 0; // the pot is spent — banked at x2 while the clock was hot
  game.bankTimer.banked = { base: 30000, mult: 2, paid: 60000 }; // BANK CLOCK x2: 2 × 15,000 → 60,000
  game.bankTimer.lastTickets = 2;
  game.coasterRamp = 20000; // a ride paid at 15,000 since the aim shot
  game.candy.index = 2; // the cart paid 10,000, then 25,000
  game.candy.earned = 35000;
  game.dunk.dunks = 1; // the first dunk paid 25,000 — the pill names 50,000 next
  game.dunk.earned = 25000;
  game.dunk.index = 1;
  game.hurryup.banked = { value: 140000, secondsLeft: 12 }; // HURRY-UP banked 6s in, 12s left: 200,000 - 10,000 x 6 = 140,000
  game.hurryup.earned = 140000;
  game.mystery.index = 1; // MYSTERY #1 paid 50,000 — the proof carries its line, #2 next
  game.mystery.collected = 1;
  game.mystery.earned = 50000;
  game.mystery.last = { number: 1, label: '50,000', value: 50000 };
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

export function stageGrandPrize(game) {
  game.phase = 'playing';
  game.frozen = true;
  game.frozenT = 4.4;
  game.scoring.score = 2390000; // 115,000 play + 150,000 MYSTERY + 140,000 HURRY-UP + 500,000 bounties + 25,000 FULL HOUSE ENCORE + 800,000 CHAMPION + 500,000 GRAND CROWN + 85,000 CANDY CART + 75,000 DUNK TANK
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
  game.bank.completions = 3; // the bank completed three times this ball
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
  game.candy.index = 0; // the cart paid 10,000, 25,000 and 50,000, then the EXTRA BALL
  game.candy.earned = 85000;
  game.candy.extraBallEarned = true;
  game.dunk.dunks = 2; // two dunks paid 25,000 + 50,000 — one hit toward 100,000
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
  game.tour.toursCompleted = 1;
  game.tour.tourBonusEarned = 25000;
  game.tour.booths[0].lit = true;
  game.tour.booths[1].lit = true;
  game.tour.booths[2].lit = true;
  game.hurryup.banked = { value: 140000, secondsLeft: 12 }; // the ball-1 window, banked 6s in before the crown
  game.hurryup.earned = 140000;
  game.mystery.index = 2; // MYSTERY paid #1 50,000 and #2 100,000 — the lamp names #3, 150,000, next
  game.mystery.collected = 2;
  game.mystery.earned = 150000;
  game.mystery.last = { number: 2, label: '100,000', value: 100000 };
  game.skill.earned = 45000;
  game.skill.tiersLit.full = true;
  game.modes.banner = { text: 'GRAND CROWN — SUPER-WIZARD MODE!', sub: 'Jewels 3/3 — lit paths pay 500,000 → 1,000,000!' };
  game.modes.bannerLife = 99;
  game.encoreText = 'ENCORE SAVE 2.4s';
  game.bonusLine = { value: 12500, mult: 3 };
  game.flippers.right.snap();
  game.flippers.right.angle = game.flippers.right.upAngle;
  game.flippers.right.angularVel = 0;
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
