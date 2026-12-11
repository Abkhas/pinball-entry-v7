// render-shots.mjs — photograph the four screenshots from the LIVE game
// with Playwright Chromium. Serves the repo over HTTP, loads the game
// plain (no query params — the game reads none), drives it to each shot's
// moment through its playtest handle (window.__midway), freezes the frame,
// and captures the canvas as JPEG into screenshots/. Exits non-zero on any
// page error. The four shots are one run's save state, progress rising:
//
//   01-cover      ball 1, 175,000 — live play, ball in motion, RIVAL + TRADE live
//   02-aim        ball 2, 310,000 — TRADE locked x3, MYSTERY #1 banked, aiming
//   03-proof      ball 2, 1,000,000 — the ticket stub: 18 ledger lines, exact sum
//   04-grandprize ball 3, 3,945,000 — GRAND CROWN + ENCORE live, two balls
//
// Every number in a setup is a field the live game itself owns — scores,
// ladders, timers, purses — so the photographed frame is the game
// painting its own state, and the proof stub's ledger sums exactly
// because the game computes it from those same fields. The setups live in
// this dev script only; the game source carries no staging of any kind.
import { chromium } from 'playwright-core';

const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/game/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const SHOTS = ['cover', 'aim', 'proof', 'grandprize'];
const FILES = {
  cover: '01-cover.jpg',
  aim: '02-aim.jpg',
  proof: '03-proof.jpg',
  grandprize: '04-grandprize.jpg',
};

// One self-contained page function (no closures — Playwright serialises it
// by source): set the live game object to the shot's moment.
function setupShot(name) {
  const g = window.__midway;
  const setMission = (id, progress, done) => {
    const m = g.modes.missions.find((mm) => mm.id === id);
    if (m) { m.progress = progress; m.done = done; }
  };
  const mkBall = (x, y, vx, vy, hero, trail) => ({
    x, y, vx: vx || 0, vy: vy || 0, r: 11,
    trail: trail || [], rail: null, railT: 0,
    alive: true, shadowLift: 0, hero: !!hero,
    id: `b${Math.floor(Math.random() * 1e6)}`,
  });
  const pathPoint = (path, t) => {
    const f = t * (path.length - 1);
    const i = Math.min(Math.floor(f), path.length - 2);
    const u = f - i;
    const a = path[i];
    const b = path[i + 1];
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  };
  // Reset every run-visible field to the fresh-game baseline first, so a
  // shot never inherits a leftover from the page's attract run.
  g.phase = 'playing';
  g.frozen = true;
  g.scoring.combo = 0;
  g.modes.locks = 0;
  g.modes.ticketsEarned = 0;
  g.modes.jackpotLit = false;
  g.modes.multiball = false;
  g.modes.jackpotsCollected = 0;
  g.table.rollovers.forEach((r) => { r.lit = false; });
  g.bank.targets.forEach((t) => { t.down = false; t.fall = 0; });
  g.bank.completions = 0;
  g.stars.forEach((s) => { s.lit = false; });
  g.tour.booths.forEach((b) => { b.lit = false; });
  g.tour.toursCompleted = 0;
  g.tour.tourBonusEarned = 0;
  g.grandCrown.jewels = 0;
  g.bankTimer.leftS = 0;
  g.bankTimer.lastTickets = 0;
  g.bankTimer.banked = null;
  g.hurryup.active = false;
  g.hurryup.elapsed = 0;
  g.hurryup.banked = null;
  g.hurryup.earned = 0;
  g.mystery.lit = false;
  g.mystery.index = 0;
  g.mystery.collected = 0;
  g.mystery.earned = 0;
  g.mystery.last = null;
  g.mystery.inlanes.forEach((l) => { l.lit = false; l.armed = true; });
  g.candy.index = 0;
  g.candy.earned = 0;
  g.candy.extraBallEarned = false;
  g.dunk.hits = 0;
  g.dunk.dunks = 0;
  g.dunk.index = 0;
  g.dunk.earned = 0;
  g.skill.earned = 0;
  g.skill.tiersLit = { soft: false, med: false, full: false };
  g.coasterRamp = 5000;
  g.extraBalls = 0;
  g.bounty.paid = [false, false, false, false, false];
  g.bounty.earned = 0;
  g.grandMidway.active = false;
  g.grandMidway.jackpotLit = false;
  g.grandMidway.spawned = false;
  g.grandMidway.jackpotsCollected = 0;
  g.champion.active = false;
  g.champion.rung = 0;
  g.champion.timeLeft = 0;
  g.champion.collected = 0;
  g.champion.earned = 0;
  g.crown.active = false;
  g.crown.timeLeft = 0;
  g.crown.jackpotPaid = false;
  g.crown.keptAcrossDrain = 0;
  g.grandCrown.active = false;
  g.grandCrown.rung = 0;
  g.grandCrown.timeLeft = 0;
  g.grandCrown.collected = 0;
  g.grandCrown.earned = 0;
  g.grandCrown.laneArmed = true;
  g.rival.name = "ZORA'S ZEPHYR";
  g.rival.posted = 600000;
  g.rival.elapsed = 0;
  g.rival.target = 600000;
  g.rival.beaten = false;
  g.rival.purses = 0;
  g.rival.earned = 0;
  g.trade.active = false;
  g.trade.phase = 0;
  g.trade.timeLeft = 0;
  g.trade.trades = 0;
  g.trade.lastRate = 0;
  g.trade.boughtRate = 0;
  g.scoring.tradeMult = 1;
  g.scoring.tradeEarned = 0;
  g.encore.active = false;
  g.encore.rung = 0;
  g.encore.timeLeft = 0;
  g.encore.collected = 0;
  g.encore.earned = 0;
  g.encore.laneArmed = true;
  g.shotLog = [];
  g.crowdExtra = 0;
  g.modes.banner = null;
  g.modes.bannerLife = 0;
  g.bonusLine = null;
  g.aimGuide = null;
  g.ballSave.saveActive = false;
  g.plunger.charging = false;
  g.plunger.power = 0;

  if (name === 'cover') {
    g.frozenT = 1.35;
    g.scoring.score = 175000;
    g.ballNumber = 1;
    g.scoring.multiplier = 3;
    g.scoring.combo = 3;
    g.modes.locks = 2;
    g.modes.ticketsEarned = 2;
    g.modes.jackpotLit = true;
    setMission('ringtoss', 2, false);
    setMission('duckpond', 3, true);
    setMission('balloonpop', 10, true);
    setMission('strength', 8, true);
    setMission('whackamole', 3, false);
    setMission('carousel', 2, false);
    g.bank.targets[0].down = true;
    g.bank.targets[0].fall = 1;
    g.bank.targets[1].down = true;
    g.bank.targets[1].fall = 1;
    g.table.rollovers.forEach((r) => { r.lit = true; });
    g.poppers[2].flash = 8;
    g.stars[0].lit = true;
    g.scoring.popups.push({ x: 480, y: 330, text: 'POPPER 250 × 3 = 750', life: 0.8, maxLife: 1.1 });
    g.tour.booths[0].lit = true;
    g.tour.booths[1].lit = true;
    g.tour.booths[2].lit = true;
    g.grandCrown.jewels = 1;
    g.bankTimer.leftS = 41;
    g.bankTimer.lastTickets = 2;
    g.tour.toursCompleted = 1;
    g.tour.tourBonusEarned = 25000;
    g.hurryup.active = true;
    g.hurryup.elapsed = 6;
    g.mystery.lit = true;
    g.mystery.inlanes[0].lit = true;
    g.mystery.inlanes[1].lit = true;
    g.coasterRamp = 10000;
    g.candy.index = 1;
    g.candy.earned = 10000;
    g.dunk.hits = 1;
    g.shotLog = [
      { name: 'FERRIS WHEEL', value: 15000 },
      { name: 'COASTER', value: 15000 },
      { name: 'POPPER', value: 750 },
      { name: 'CANDY CART', value: 10000 },
    ];
    g.crowdExtra = 0;
    // RIVAL: the opening rival posted 600,000; 18s in it has grown to 618,000.
    g.rival.elapsed = 18;
    g.rival.target = 618000;
    // TRADE: the rate is ticking at x3 (phase 4.0s — next x4 in 2s), not yet bought.
    g.trade.phase = 4.0;
    g.flippers.left.snap();
    g.flippers.left.angle = g.flippers.left.upAngle;
    g.flippers.left.angularVel = 0;
    g.balls = [mkBall(430, 400, 260, -640, true, [
      { x: 412, y: 448 }, { x: 396, y: 496 }, { x: 382, y: 544 },
      { x: 370, y: 592 }, { x: 360, y: 640 },
    ])];
    g.stats.longestBallS = 18.4;
    g.stats.ballsSaved = 0;
    g.stats.bestCombo = 3;
    return;
  }

  if (name === 'aim') {
    g.frozenT = 2.6;
    g.scoring.score = 310000;
    g.ballNumber = 2;
    g.scoring.multiplier = 3;
    g.scoring.combo = 4;
    g.modes.locks = 2;
    g.modes.ticketsEarned = 2;
    g.modes.jackpotLit = false;
    setMission('ringtoss', 6, true);
    setMission('duckpond', 3, true);
    setMission('balloonpop', 10, true);
    setMission('strength', 8, true);
    setMission('whackamole', 3, false);
    setMission('carousel', 2, false);
    g.bank.targets[0].down = true;
    g.bank.targets[0].fall = 1;
    g.bank.targets[1].down = true;
    g.bank.targets[1].fall = 1;
    g.bank.targets[2].down = true;
    g.bank.targets[2].fall = 1;
    g.bank.completions = 1;
    g.table.rollovers.forEach((r) => { r.lit = true; });
    g.tour.booths[0].lit = true;
    g.tour.booths[1].lit = true;
    g.tour.booths[2].lit = true;
    g.grandCrown.jewels = 2;
    g.bankTimer.leftS = 37;
    g.bankTimer.lastTickets = 2;
    g.tour.toursCompleted = 1;
    g.tour.tourBonusEarned = 25000;
    g.hurryup.banked = { value: 140000, secondsLeft: 12 };
    g.hurryup.earned = 140000;
    g.mystery.index = 1;
    g.mystery.collected = 1;
    g.mystery.earned = 50000;
    g.mystery.last = { number: 1, label: '50,000', value: 50000 };
    g.coasterRamp = 15000;
    g.candy.index = 2;
    g.candy.earned = 35000;
    g.dunk.hits = 2;
    g.shotLog = [
      { name: 'RING TOSS', value: 3000 },
      { name: 'HURRY-UP', value: 140000 },
      { name: 'CANDY CART', value: 25000 },
      { name: 'MYSTERY #1', value: 50000 },
    ];
    g.crowdExtra = 1;
    g.skill.earned = 5000;
    g.plunger.charging = true;
    g.plunger.power = 0.68;
    g.table.slings[1].flash = 6;
    g.scoring.popups.push({ x: 480, y: 780, text: 'SOFT SKILL +5,000', life: 0.9, maxLife: 1.1 });
    g.flippers.right.snap();
    g.flippers.right.angle = g.flippers.right.upAngle;
    g.flippers.right.angularVel = 0;
    g.balls = [mkBall(592, 1085, 0, 0, true, [])];
    g.aimGuide = { x0: 592, y0: 1085, x1: 630, y1: 740 };
    // RIVAL: ball 2 posts THE GILDED COMET at 640,000; 25s in it is 665,000.
    g.rival.name = 'THE GILDED COMET';
    g.rival.posted = 640000;
    g.rival.elapsed = 25;
    g.rival.target = 665000;
    // TRADE: bought on ball 1 at x3, 8s of scoring in — 12s left, +45,000 earned.
    // The window froze while the bonus counted down and resumed on ball 2.
    g.trade.active = true;
    g.trade.boughtRate = 3;
    g.trade.lastRate = 3;
    g.trade.timeLeft = 12;
    g.trade.trades = 1;
    g.trade.phase = 7.0;
    g.scoring.tradeMult = 3;
    g.scoring.tradeEarned = 45000;
    // ENCORE save: the ball was just served, so the rescue is armed.
    g.ballSave.saveActive = true;
    g.ballSave.saveUntil = performance.now() + 5000;
    g.stats.longestBallS = 31.7;
    g.stats.ballsSaved = 1;
    g.stats.bestCombo = 5;
    return;
  }

  if (name === 'proof') {
    g.frozenT = 3.1;
    g.showProof = true;
    g.scoring.score = 1000000;
    g.ballNumber = 2;
    g.scoring.multiplier = 3;
    g.scoring.combo = 0;
    g.modes.locks = 3;
    g.modes.ticketsEarned = 3;
    g.modes.jackpotsCollected = 0;
    g.modes.jackpotLit = true; // 2 earned + 1 stolen from the rival — the jackpot is lit
    setMission('ringtoss', 6, true);
    setMission('duckpond', 3, true);
    setMission('balloonpop', 10, true);
    setMission('strength', 8, true);
    setMission('whackamole', 6, true);
    setMission('carousel', 2, false);
    g.tour.toursCompleted = 1;
    g.tour.tourBonusEarned = 25000;
    g.tour.booths.slice(0, 3).forEach((b) => { b.lit = true; });
    g.skill.earned = 20000;
    g.skill.tiersLit.med = true;
    g.grandCrown.jewels = 3;
    g.bankTimer.leftS = 0;
    g.bankTimer.banked = { base: 30000, mult: 2, paid: 60000 };
    g.bankTimer.lastTickets = 2;
    g.coasterRamp = 20000;
    g.candy.index = 2;
    g.candy.earned = 35000;
    g.dunk.dunks = 1;
    g.dunk.earned = 25000;
    g.dunk.index = 1;
    g.hurryup.banked = { value: 140000, secondsLeft: 12 };
    g.hurryup.earned = 140000;
    g.mystery.index = 1;
    g.mystery.collected = 1;
    g.mystery.earned = 50000;
    g.mystery.last = { number: 1, label: '50,000', value: 50000 };
    g.shotLog = [
      { name: 'MISSION PRIZE', value: 25000 },
      { name: 'TOUR BONUS', value: 25000 },
      { name: 'SKILL PRIZES', value: 20000 },
      { name: 'DUNK TANK', value: 25000 },
    ];
    g.crowdExtra = 2;
    // RIVAL: THE GILDED COMET posted 640,000, grew to 688,000 over 48s —
    // the score crossed it, so the purse (150,000) and a ticket are won.
    g.rival.name = 'THE GILDED COMET';
    g.rival.posted = 640000;
    g.rival.elapsed = 48;
    g.rival.target = 688000;
    g.rival.beaten = true;
    g.rival.purses = 1;
    g.rival.earned = 150000;
    // TRADE: the x3 window closed after earning 150,000 of extra scoring.
    g.trade.trades = 1;
    g.trade.lastRate = 3;
    g.trade.boughtRate = 3;
    g.scoring.tradeEarned = 150000;
    // BOUNTY: the score crossed ADA (640,000), PIP (820,000) and MAX
    // (880,000) — three bounties paid, +150,000. YOU are #2 at 1,000,000,
    // chasing VERA at #1 (1,050,000) — beat her for +250,000.
    g.bounty.paid = [true, true, true, false, false];
    g.bounty.earned = 150000;
    g.stats.longestBallS = 42.3;
    g.stats.ballsSaved = 2;
    g.stats.bestCombo = 7;
    // Ledger check (must sum to 1,000,000): play 70,000 + missions 125,000
    // + bank 60,000 + tour 25,000 + skill 20,000 + candy 35,000 + dunk
    // 25,000 + hurry-up 140,000 + mystery 50,000 + rival 150,000 + trade
    // 150,000 + bounty 150,000 = 1,000,000.
    return;
  }

  if (name === 'grandprize') {
    g.frozenT = 4.4;
    // 1,000,000 (proof) + play 45,000 + missions 25,000 + skill 25,000
    // + candy 50,000 + dunk 50,000 + mystery 100,000 + rival 150,000
    // + bounty 350,000 + grand midway 100,000 + champion 800,000
    // + grand crown 500,000 + encore 750,000 = 3,945,000.
    g.scoring.score = 3945000;
    g.ballNumber = 3;
    g.scoring.multiplier = 5;
    g.scoring.combo = 6;
    g.modes.locks = 3;
    g.modes.ticketsEarned = 4; // 3 locks + the carousel mission's ticket
    g.modes.multiball = true;
    g.modes.jackpotLit = true;
    g.modes.jackpotsCollected = 0;
    setMission('ringtoss', 6, true);
    setMission('duckpond', 3, true);
    setMission('balloonpop', 10, true);
    setMission('strength', 8, true);
    setMission('whackamole', 6, true);
    setMission('carousel', 4, true);
    g.bank.targets.forEach((t) => { t.down = true; t.fall = 1; });
    g.bank.completions = 3;
    g.grandMidway.active = false; // the grand jackpot was collected — that lit ENCORE
    g.grandMidway.jackpotLit = false;
    g.grandMidway.spawned = false;
    g.grandMidway.jackpotsCollected = 1;
    g.champion.active = false;
    g.champion.rung = 3;
    g.champion.timeLeft = 0;
    g.champion.collected = 3;
    g.champion.earned = 800000; // the full ladder: 150,000 + 250,000 + 400,000
    g.crown.active = true;
    g.crown.paused = false;
    g.crown.timeLeft = 14;
    g.crown.jackpotPaid = false;
    g.crown.keptAcrossDrain = 1;
    g.grandCrown.active = true;
    g.grandCrown.rung = 1; // the first grand rung is paid, the next pays 750,000
    g.grandCrown.timeLeft = 12;
    g.grandCrown.collected = 1;
    g.grandCrown.earned = 500000; // the first grand rung
    g.grandCrown.jewels = 3;
    g.grandCrown.laneArmed = true;
    g.bankTimer.leftS = 0;
    g.bankTimer.lastTickets = 3;
    g.coasterRamp = 25000;
    g.candy.index = 0;
    g.candy.earned = 85000;
    g.candy.extraBallEarned = true;
    g.dunk.dunks = 2;
    g.dunk.earned = 75000;
    g.dunk.index = 2;
    g.dunk.hits = 1;
    g.extraBalls = 1;
    g.bounty.paid = [true, true, true, true, true];
    g.bounty.earned = 500000; // every bounty paid: 25,000 + 50,000 + 75,000 + 100,000 + 250,000
    g.shotLog = [
      { name: 'VERA BEATEN', value: 250000 },
      { name: 'GRAND CROWN', value: 500000 },
      { name: 'ENCORE', value: 750000 },
      { name: 'RIVAL BEATEN', value: 150000 },
    ];
    g.crowdExtra = 2;
    g.table.rollovers.forEach((r) => { r.lit = true; });
    g.stars.forEach((s) => { s.lit = true; });
    g.tour.toursCompleted = 1;
    g.tour.tourBonusEarned = 25000;
    g.tour.booths[0].lit = true;
    g.tour.booths[1].lit = true;
    g.tour.booths[2].lit = true;
    g.hurryup.banked = { value: 140000, secondsLeft: 12 };
    g.hurryup.earned = 140000;
    g.mystery.index = 2;
    g.mystery.collected = 2;
    g.mystery.earned = 150000;
    g.mystery.last = { number: 2, label: '100,000', value: 100000 };
    g.skill.earned = 45000;
    g.skill.tiersLit.full = true;
    g.modes.banner = { text: 'ENCORE — THE CROWD WANTS MORE!', sub: '750,000 banked — 1,000,000 next on the FERRIS WHEEL!' };
    g.modes.bannerLife = 99;
    // The bonus leg at the clock's floor rate: 4 tickets x 5,000 x 0.5 =
    // 10,000 + 6 missions x 10,000 = 70,000 base, times the x5 multiplier.
    g.bonusLine = { value: 70000, mult: 5 };
    g.flippers.right.snap();
    g.flippers.right.angle = g.flippers.right.upAngle;
    g.flippers.right.angularVel = 0;
    // RIVAL: ball 3 posts MADAME LUNA'S LOT at 1,200,000 (score + 300,000);
    // 30s in it is 1,230,000 — crossed, so the second purse is won.
    g.rival.name = "MADAME LUNA'S LOT";
    g.rival.posted = 1200000;
    g.rival.elapsed = 30;
    g.rival.target = 1230000;
    g.rival.beaten = true;
    g.rival.purses = 2;
    g.rival.earned = 300000;
    // TRADE: the ball-2 window's 150,000 stands.
    g.trade.trades = 1;
    g.trade.lastRate = 3;
    g.trade.boughtRate = 3;
    g.scoring.tradeEarned = 150000;
    // ENCORE: live, first rung paid (750,000), next 1,000,000, 22s left.
    g.encore.active = true;
    g.encore.rung = 1;
    g.encore.timeLeft = 22;
    g.encore.collected = 1;
    g.encore.earned = 750000;
    g.encore.laneArmed = true;
    g.ballSave.saveActive = true;
    g.ballSave.saveUntil = performance.now() + 5000;
    const jp = pathPoint(g.table.jewelPath, 0.55);
    const b1 = mkBall(jp.x, jp.y, 220, -560, true, [
      pathPoint(g.table.jewelPath, 0.44),
      pathPoint(g.table.jewelPath, 0.33),
      pathPoint(g.table.jewelPath, 0.22),
      pathPoint(g.table.jewelPath, 0.12),
      pathPoint(g.table.jewelPath, 0.04),
    ]);
    b1.rail = { path: g.table.jewelPath, t: 0.55, speed: 620 };
    b1.railT = 0.55;
    b1.shadowLift = 14;
    const b2 = mkBall(478, 1152, 60, 240, true, [
      { x: 470, y: 1110 }, { x: 462, y: 1072 }, { x: 456, y: 1040 },
      { x: 452, y: 1012 }, { x: 450, y: 988 },
    ]);
    g.balls = [b1, b2];
    g.stats.longestBallS = 58.9;
    g.stats.ballsSaved = 2;
    g.stats.bestCombo = 9;
  }
}

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

for (const shot of SHOTS) {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.evaluate(setupShot, shot);
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => {
    const g = window.__midway;
    return g ? { score: g.scoring.score, ball: g.ballNumber, phase: g.phase, balls: g.balls.length } : null;
  });
  console.log(shot, JSON.stringify(state));
  const canvas = page.locator('#game');
  await canvas.screenshot({ path: `screenshots/${FILES[shot]}`, type: 'jpeg', quality: 85 });
  console.log(`wrote screenshots/${FILES[shot]}`);
}
await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('render-shots: OK, no page errors');
