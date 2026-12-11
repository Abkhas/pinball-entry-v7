// r54 live smoke test: play the real game in headless Chrome and
// exercise the STAKES system live, plus the r53 systems still standing.
// Exits non-zero on any page error or failed assertion.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8123/game/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => { console.error('FAIL:', msg); process.exit(1); };

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

await page.goto(BASE, { waitUntil: 'load' });
await sleep(500);
let g = await page.evaluate(() => ({ phase: window.__midway.phase }));
if (g.phase !== 'attract') fail(`expected attract, got ${g.phase}`);
console.log('attract OK');

// Start the game; leave the ball staged on the plunger — the phase is
// 'playing', the rival target grows and the trade ticks, and the ball
// cannot drain while staged. The launch comes later, for the drain test.
await page.keyboard.press('Enter');
await sleep(300);
g = await page.evaluate(() => {
  const m = window.__midway;
  return { phase: m.phase, balls: m.balls.length, staged: m.plunger.ballStaged, score: m.scoring.score };
});
console.log('after start:', JSON.stringify(g));
if (g.phase !== 'playing' || g.balls !== 1 || !g.staged) fail('game did not start with a staged ball');
// RIVAL: the target grows live while the ball is staged.
const r0 = await page.evaluate(() => window.__midway.rival.target);
await sleep(3000);
const r1 = await page.evaluate(() => window.__midway.rival.target);
console.log(`rival target ${r0} -> ${r1}`);
if (!(r1 > r0)) fail('rival target did not grow');

// STAKES with no ticket: S does nothing, no ticket spent.
await page.keyboard.press('KeyS');
await sleep(200);
g = await page.evaluate(() => ({
  staked: window.__midway.rival.staked,
  tickets: window.__midway.modes.ticketsEarned,
}));
console.log('stake with 0 tickets:', JSON.stringify(g));
if (g.staked || g.tickets !== 0) fail('stake placed without a ticket');

// STAKES: give two banked tickets, press S — the stake lands, exactly one
// ticket is spent, and the clock keeps cooling from 40s (never re-arms).
await page.evaluate(() => {
  const m = window.__midway;
  m.modes.ticketsEarned = 2;
  m.modes.locks = 2;
  m.bankTimer.lastTickets = 2;
  m.bankTimer.leftS = 40;
});
await page.keyboard.press('KeyS');
await sleep(300);
g = await page.evaluate(() => ({
  staked: window.__midway.rival.staked,
  tickets: window.__midway.modes.ticketsEarned,
  locks: window.__midway.modes.locks,
  clock: window.__midway.bankTimer.leftS,
}));
console.log('stake placed:', JSON.stringify(g));
if (!g.staked || g.tickets !== 1 || g.locks !== 1) fail('stake did not spend exactly one ticket');
if (g.clock > 41 || g.clock <= 0) fail(`bank clock wrong after a stake spend (leftS ${g.clock})`);
// A second S does nothing — one stake per ball.
await page.keyboard.press('KeyS');
await sleep(200);
g = await page.evaluate(() => ({
  staked: window.__midway.rival.staked,
  tickets: window.__midway.modes.ticketsEarned,
}));
if (!g.staked || g.tickets !== 1) fail('second stake changed state');

// RIVAL beat, staked: put the score on the target; the next tick pays 300,000.
await page.evaluate(() => { window.__midway.scoring.score = window.__midway.rival.target; });
await sleep(500);
g = await page.evaluate(() => ({
  beaten: window.__midway.rival.beaten,
  earned: window.__midway.rival.earned,
  pursePaid: window.__midway.rival.pursePaid,
  stakesWon: window.__midway.rival.stakesWon,
  tickets: window.__midway.modes.ticketsEarned,
  score: window.__midway.scoring.score,
}));
console.log('staked rival beat:', JSON.stringify(g));
if (!g.beaten || g.earned !== 300000 || g.pursePaid !== 300000) fail('staked purse did not pay 300,000');
if (g.stakesWon !== 1) fail('staked win not counted');
if (g.tickets < 2) fail('staked win did not steal the ticket back');

// TRADE still works after the stake: buy the live rate with a ticket.
await page.keyboard.press('KeyT');
await sleep(300);
g = await page.evaluate(() => ({
  active: window.__midway.trade.active,
  bought: window.__midway.trade.boughtRate,
  mult: window.__midway.scoring.tradeMult,
}));
console.log('trade after stake:', JSON.stringify(g));
if (!g.active || g.mult !== g.bought || g.mult < 2) fail('trade did not lock after a stake');

// STAKES LOST: launch the ball, drain it with a fresh stake standing —
// the next ball posts a new rival, the lost stake is counted, the ticket
// stays lost.
await page.keyboard.down('Space');
await sleep(900);
await page.keyboard.up('Space');
await sleep(800);
await page.evaluate(() => {
  const m = window.__midway;
  m.modes.ticketsEarned = 1;
  m.modes.locks = 1;
  m.bankTimer.lastTickets = 1;
  m.bankTimer.leftS = 40;
  // A fresh live rival well above the score, as a new ball would post it.
  m.scoring.score = 100000;
  m.rival.beaten = false;
  m.rival.staked = false;
  m.rival.posted = 600000;
  m.rival.elapsed = 0;
  m.rival.target = 600000;
});
await page.keyboard.press('KeyS');
await sleep(200);
g = await page.evaluate(() => ({ staked: window.__midway.rival.staked }));
if (!g.staked) fail('second stake did not place');
const ballBefore = await page.evaluate(() => window.__midway.ballNumber);
// Force the drain: kill the ball save, drop the ball past the drain line.
await page.evaluate(() => {
  const m = window.__midway;
  m.ballSave.saveActive = false;
  const b = m.balls[0];
  if (b) { b.rail = null; b.x = 480; b.y = 1210; b.vx = 0; b.vy = 300; }
});
await sleep(1500);
g = await page.evaluate(() => ({ phase: window.__midway.phase, ball: window.__midway.ballNumber }));
console.log('after forced drain:', JSON.stringify(g));
// The bonus was 0 (no tickets, no missions), so it may already be ball 2.
for (let i = 0; i < 40 && !(g.phase === 'playing' && g.ball === ballBefore + 1); i++) {
  await sleep(500);
  g = await page.evaluate(() => ({ phase: window.__midway.phase, ball: window.__midway.ballNumber }));
}
console.log('next ball:', JSON.stringify(g));
if (g.phase !== 'playing' || g.ball !== ballBefore + 1) fail('next ball did not start');
g = await page.evaluate(() => ({
  stakesLost: window.__midway.rival.stakesLost,
  staked: window.__midway.rival.staked,
  beaten: window.__midway.rival.beaten,
  name: window.__midway.rival.name,
  stakesWon: window.__midway.rival.stakesWon,
}));
console.log('lost stake counted:', JSON.stringify(g));
if (g.stakesLost !== 1) fail('lost stake was not counted');
if (g.staked || g.beaten) fail('new rival is not fresh');
if (g.stakesWon !== 1) fail('stakesWon did not survive the ball');

// Proof toggle still works.
await page.keyboard.press('KeyP');
await sleep(200);
g = await page.evaluate(() => ({ showProof: window.__midway.showProof }));
if (!g.showProof) fail('P did not open the proof screen');
await page.keyboard.press('KeyP');
await sleep(200);

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('smoke: OK — stakes place/spend/refund/loss, staked purse 300,000, trade, proof all pass, no page errors');
