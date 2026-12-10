// probe-bounty-r38.mjs — live probe of VERA'S BOUNTY (round 38).
// The bounty ladder pays once per high-score row crossed by PLAY score —
// ADA 25,000, PIP 50,000, MAX 75,000, ZOE 100,000, VERA 250,000 —
// 500,000 for the full card; a bounty can never trigger the next row.
// Staged: cover/aim/proof pay nothing (scores below ADA), grandprize has
// all five paid and VERA BEATEN +250,000 in the shot log; the proof ledger
// must still sum exactly to 520,000 with a Champion bounties line of 0.
// Live: crossing a row pays exactly once, and paying one bounty must not
// cascade into the next row. Exits non-zero on failure.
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

// 1. Staged shots: bounty state per shot.
for (const [shot, wantEarned, wantPaid] of [
  ['cover', 0, [false, false, false, false, false]],
  ['aim', 0, [false, false, false, false, false]],
  ['proof', 0, [false, false, false, false, false]],
  ['grandprize', 500000, [true, true, true, true, true]],
]) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => {
    const g = window.__midway;
    return g ? { earned: g.bounty.earned, paid: g.bounty.paid, score: g.scoring.score, log: g.shotLog } : null;
  });
  check(`staged ${shot} bounty earned ${wantEarned}`, s && s.earned === wantEarned, JSON.stringify(s && { earned: s.earned, score: s.score }));
  check(`staged ${shot} bounty paid flags`, s && JSON.stringify(s.paid) === JSON.stringify(wantPaid), JSON.stringify(s && s.paid));
}
await page.goto(`${BASE}?shot=grandprize&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const gp = await page.evaluate(() => {
  const g = window.__midway;
  return g ? { log: g.shotLog } : null;
});
check(
  'staged grandprize log has VERA BEATEN +250,000',
  gp && gp.log.some((e) => e.name === 'VERA BEATEN' && e.value === 250000),
  JSON.stringify(gp && gp.log),
);
check(
  'staged grandprize log keeps FULL HOUSE ENCORE +25,000',
  gp && gp.log.some((e) => e.name === 'FULL HOUSE ENCORE' && e.value === 25000),
  JSON.stringify(gp && gp.log),
);

// 2. Proof ledger: sums exactly, with a Champion bounties line of 0.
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
  'proof ledger has Champion bounties 0',
  proof && proof.lines.some(([label, v]) => label === 'Champion bounties' && v === 0),
  JSON.stringify(proof && proof.lines),
);

// 3. Live: cross rows one at a time; no double-pay, no cascade.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(900);
await page.evaluate(() => {
  const g = window.__midway;
  g.phase = 'playing';
  g.frozen = false;
});
const live = async (score) => page.evaluate((s) => {
  const g = window.__midway;
  g.scoring.score = s;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
}, score);
const waitTick = () => page.waitForTimeout(400);

let s = await live(639999);
await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check('live 639,999 pays nothing', s.earned === 0 && s.score === 639999, JSON.stringify(s));

await live(640000);
await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check('live crossing ADA pays +25,000 once', s.earned === 25000 && s.score === 665000 && s.paid[0] === true, JSON.stringify(s));

await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check('live ADA does not double-pay', s.earned === 25000 && s.score === 665000, JSON.stringify(s));

// Jump so play score crosses PIP and MAX together: 905,000 - 25,000 = 880,000.
// Both pay (50,000 + 75,000); the payment itself must NOT cascade to ZOE.
await live(905000);
await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check(
  'live PIP+MAX pay together, no cascade to ZOE',
  s.earned === 150000 && s.score === 1030000 && JSON.stringify(s.paid) === JSON.stringify([true, true, true, false, false]),
  JSON.stringify(s),
);

// ZOE: play score must reach 940,000 on its own. Set score 1,090,000:
// play = 1,090,000 - 150,000 = 940,000 exactly.
await live(1090000);
await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check(
  'live ZOE pays +100,000, VERA still unpaid',
  s.earned === 250000 && s.score === 1190000 && s.paid[3] === true && s.paid[4] === false,
  JSON.stringify(s),
);

// VERA: play score 1,050,000 needs score 1,300,000 with 250,000 earned.
await live(1300000);
await waitTick();
s = await page.evaluate(() => {
  const g = window.__midway;
  return { score: g.scoring.score, earned: g.bounty.earned, paid: g.bounty.paid };
});
check(
  'live VERA pays +250,000, full card 500,000',
  s.earned === 500000 && s.score === 1550000 && s.paid.every(Boolean),
  JSON.stringify(s),
);

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  fails.push('page-errors');
}
if (fails.length) {
  console.error(`\nprobe-bounty-r38: ${fails.length} FAILURES: ${fails.join(', ')}`);
  process.exit(1);
}
console.log('\nprobe-bounty-r38: ALL PASS');
