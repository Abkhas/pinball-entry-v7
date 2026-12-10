// probe-candy-r39.mjs — live probe of the CANDY CART (round 39).
// The cart lane pays a cycling prize per pass — 10,000, then 25,000, then
// 50,000, then the EXTRA BALL (once per game) — and the lamp above the
// cart always names the next prize. Prizes pay flat, never multiplied.
// Staged: cover paid 10,000 (lamp 25,000), aim/proof paid 35,000 (lamp
// 50,000), grandprize paid 85,000 + the EXTRA BALL banked (lamp 10,000,
// HUD BALL 3/4 ★EXTRA); the proof ledger must still sum exactly to
// 520,000 with a Candy cart prizes line of 35,000. Live: a ball through
// the lane collects once per entry, re-arms only after leaving, walks the
// whole cycle, and the extra ball extends the game to a fourth ball.
// Exits non-zero on failure.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8123/game/index.html';
const fails = [];
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ` — ${extra}` : ''}`);
  if (!cond) fails.push(name);
};

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

// 1. Staged shots: candy state per shot.
for (const [shot, want] of [
  ['cover', { index: 1, earned: 10000, extra: false, balls: 0, score: 175000 }],
  ['aim', { index: 2, earned: 35000, extra: false, balls: 0, score: 310000 }],
  ['proof', { index: 2, earned: 35000, extra: false, balls: 0, score: 520000 }],
  ['grandprize', { index: 0, earned: 85000, extra: true, balls: 1, score: 2390000 }],
]) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => {
    const g = window.__midway;
    return g ? {
      index: g.candy.index, earned: g.candy.earned,
      extra: g.candy.extraBallEarned, balls: g.extraBalls,
      score: g.scoring.score, log: g.shotLog,
    } : null;
  });
  check(`staged ${shot} candy index ${want.index} earned ${want.earned}`,
    s && s.index === want.index && s.earned === want.earned,
    JSON.stringify(s && { index: s.index, earned: s.earned }));
  check(`staged ${shot} extra ball ${want.extra} banked ${want.balls}`,
    s && s.extra === want.extra && s.balls === want.balls,
    JSON.stringify(s && { extra: s.extra, balls: s.balls }));
  check(`staged ${shot} score ${want.score}`,
    s && s.score === want.score, JSON.stringify(s && { score: s.score }));
}
await page.goto(`${BASE}?shot=cover&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const coverLog = await page.evaluate(() => window.__midway && window.__midway.shotLog);
check('staged cover log has CANDY CART +10,000',
  coverLog && coverLog.some((e) => e.name === 'CANDY CART' && e.value === 10000),
  JSON.stringify(coverLog));
await page.goto(`${BASE}?shot=grandprize&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const gpLog = await page.evaluate(() => window.__midway && window.__midway.shotLog);
check('staged grandprize log has CANDY CART +50,000',
  gpLog && gpLog.some((e) => e.name === 'CANDY CART' && e.value === 50000),
  JSON.stringify(gpLog));

// 2. Proof ledger: sums exactly, with a Candy cart prizes line of 35,000.
await page.goto(`${BASE}?shot=proof&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const proof = await page.evaluate(async () => {
  const g = window.__midway;
  const { breakdownLines } = await import('/game/src/hud.js');
  const lines = breakdownLines(g);
  return { lines, total: lines.reduce((s, [, v]) => s + v, 0), score: g.scoring.score };
});
check('proof ledger sums to 520,000', proof && proof.total === 520000 && proof.score === 520000, JSON.stringify(proof && { total: proof.total, score: proof.score }));
check(
  'proof ledger has Candy cart prizes 35,000',
  proof && proof.lines.some(([label, v]) => label === 'Candy cart prizes' && v === 35000),
  JSON.stringify(proof && proof.lines),
);
check(
  'proof ledger play line is 285,000',
  proof && proof.lines.some(([label, v]) => label === 'Bumpers, targets & lanes (play)' && v === 285000),
  JSON.stringify(proof && proof.lines),
);

// 3. Live, through the real collision path: a ball in the cart lane
// collects once per entry, re-arms only after leaving, walks the cycle.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(900);
await page.evaluate(async () => {
  const g = window.__midway;
  g.phase = 'playing';
  g.frozen = false;
  const { makeBall } = await import('/game/src/physics.js');
  g.balls = [makeBall(791, 595)];
});
const live = () => page.evaluate(() => {
  const g = window.__midway;
  return { index: g.candy.index, earned: g.candy.earned, extra: g.candy.extraBallEarned, balls: g.extraBalls, armed: g.candy.armed };
});
await page.waitForTimeout(300);
let s = await live();
check('live first pass collects 10,000, lamp advances to 25,000',
  s.earned === 10000 && s.index === 1, JSON.stringify(s));
await page.waitForTimeout(150);
s = await live();
check('live parked ball does not double-collect', s.earned === 10000 && s.index === 1, JSON.stringify(s));
const passAgain = async () => {
  await page.evaluate(async () => {
    const g = window.__midway;
    const { makeBall } = await import('/game/src/physics.js');
    g.balls = [makeBall(791, 595)];
  });
  await page.waitForTimeout(300);
  return live();
};
s = await passAgain();
check('live second pass collects 25,000, lamp advances to 50,000',
  s.earned === 35000 && s.index === 2, JSON.stringify(s));
s = await passAgain();
check('live third pass collects 50,000, lamp advances to EXTRA BALL',
  s.earned === 85000 && s.index === 3, JSON.stringify(s));
s = await passAgain();
check('live fourth pass banks the EXTRA BALL once, cycle restarts at 10,000',
  s.earned === 85000 && s.extra === true && s.balls === 1 && s.index === 0, JSON.stringify(s));
s = await passAgain();
check('live fifth pass collects 10,000 again — no second extra ball',
  s.earned === 95000 && s.balls === 1 && s.index === 1, JSON.stringify(s));

// 4. The extra ball extends the game: ball 3 does not end it, ball 4 does.
const flow = await page.evaluate(async () => {
  const g = window.__midway;
  const { nextBallOrGameOver } = await import('/game/src/gameflow.js');
  g.ballNumber = 3;
  g.extraBalls = 1;
  g.phase = 'playing';
  nextBallOrGameOver(g, null);
  const after3 = { ball: g.ballNumber, phase: g.phase };
  nextBallOrGameOver(g, null);
  return { after3, after4: { ball: g.ballNumber, phase: g.phase } };
});
check('extra ball: ball 3 serves ball 4, not game over',
  flow.after3.ball === 4 && flow.after3.phase === 'playing', JSON.stringify(flow));
check('extra ball: ball 4 ends the game',
  flow.after4.phase === 'gameover', JSON.stringify(flow));

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  fails.push('page-errors');
}
if (fails.length) {
  console.error(`\nprobe-candy-r39: ${fails.length} FAILURES: ${fails.join(', ')}`);
  process.exit(1);
}
console.log('\nprobe-candy-r39: ALL PASS');
