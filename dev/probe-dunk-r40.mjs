// probe-dunk-r40.mjs — live probe of the DUNK TANK (round 40).
// The tank sits low on the left mid-table, under the VERA card: three hits
// on its target button dunk the clown and pay the next ladder rung —
// 25,000, then 50,000, then 100,000, then the 250,000 top prize — and the
// ladder restarts. Prizes pay flat, never multiplied. The pill below the
// tank always names the next dunk prize, and three lamps on the tank's base
// show the hits toward it. Staged: cover 1 hit (clown wobbles), aim 2 hits
// (one more dunks), proof one dunk paid 25,000 (pill 50,000), grandprize
// two dunks paid 75,000 (pill 100,000, one hit toward it); the proof ledger
// must still sum exactly to 520,000 with a Dunk tank prizes line of 25,000
// and play of 260,000. Live: a ball in the zone hits once per entry,
// re-arms only after leaving, walks the whole ladder, and the top rung
// restarts the ladder at 25,000. Exits non-zero on failure.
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

// 1. Staged shots: dunk state per shot, candy untouched.
for (const [shot, want] of [
  ['cover', { hits: 1, dunks: 0, earned: 0, index: 0, score: 175000, candy: 10000 }],
  ['aim', { hits: 2, dunks: 0, earned: 0, index: 0, score: 310000, candy: 35000 }],
  ['proof', { hits: 0, dunks: 1, earned: 25000, index: 1, score: 520000, candy: 35000 }],
  ['grandprize', { hits: 1, dunks: 2, earned: 75000, index: 2, score: 2390000, candy: 85000 }],
]) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => {
    const g = window.__midway;
    return g ? {
      hits: g.dunk.hits, dunks: g.dunk.dunks, earned: g.dunk.earned,
      index: g.dunk.index, score: g.scoring.score, candy: g.candy.earned,
      log: g.shotLog,
    } : null;
  });
  check(`staged ${shot} dunk hits ${want.hits} dunks ${want.dunks} earned ${want.earned} index ${want.index}`,
    s && s.hits === want.hits && s.dunks === want.dunks && s.earned === want.earned && s.index === want.index,
    JSON.stringify(s && { hits: s.hits, dunks: s.dunks, earned: s.earned, index: s.index }));
  check(`staged ${shot} score ${want.score}`,
    s && s.score === want.score, JSON.stringify(s && { score: s.score }));
  check(`staged ${shot} candy earned ${want.candy} (untouched)`,
    s && s.candy === want.candy, JSON.stringify(s && { candy: s.candy }));
}
await page.goto(`${BASE}?shot=proof&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const proofLog = await page.evaluate(() => window.__midway && window.__midway.shotLog);
check('staged proof log has DUNK TANK +25,000',
  proofLog && proofLog.some((e) => e.name === 'DUNK TANK' && e.value === 25000),
  JSON.stringify(proofLog));
await page.goto(`${BASE}?shot=grandprize&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const gpLog = await page.evaluate(() => window.__midway && window.__midway.shotLog);
check('staged grandprize log has DUNK TANK +50,000',
  gpLog && gpLog.some((e) => e.name === 'DUNK TANK' && e.value === 50000),
  JSON.stringify(gpLog));

// 2. Proof ledger: sums exactly, with a Dunk tank prizes line of 25,000.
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
  'proof ledger has Dunk tank prizes 25,000',
  proof && proof.lines.some(([label, v]) => label === 'Dunk tank prizes' && v === 25000),
  JSON.stringify(proof && proof.lines),
);
check(
  'proof ledger play line is 230,000',
  proof && proof.lines.some(([label, v]) => label === 'Bumpers, targets & lanes (play)' && v === 230000),
  JSON.stringify(proof && proof.lines),
);
check(
  'proof ledger has 13 lines',
  proof && proof.lines.length === 13,
  JSON.stringify(proof && proof.lines.length),
);

// 3. Live, through the real collision path: a ball in the tank zone hits
// once per entry, re-arms only after leaving, walks the ladder.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(900);
await page.evaluate(async () => {
  const g = window.__midway;
  g.phase = 'playing';
  g.frozen = false;
  const { makeBall } = await import('/game/src/physics.js');
  g.balls = [makeBall(203, 623)];
});
const live = () => page.evaluate(() => {
  const g = window.__midway;
  return { hits: g.dunk.hits, dunks: g.dunk.dunks, earned: g.dunk.earned, index: g.dunk.index, armed: g.dunk.armed };
});
await page.waitForTimeout(300);
let s = await live();
check('live first hit lands, no pay yet (1/3)',
  s.hits === 1 && s.earned === 0 && s.index === 0, JSON.stringify(s));
await page.waitForTimeout(150);
s = await live();
check('live parked ball does not double-hit', s.hits === 1 && s.earned === 0, JSON.stringify(s));
const hitAgain = async () => {
  // Move the ball out of the zone first, so the button re-arms, then place
  // a fresh ball at the centre — the same entry the live game sees.
  await page.evaluate(async () => {
    const g = window.__midway;
    const { makeBall } = await import('/game/src/physics.js');
    g.balls = [makeBall(480, 900)];
  });
  await page.waitForTimeout(200);
  await page.evaluate(async () => {
    const g = window.__midway;
    const { makeBall } = await import('/game/src/physics.js');
    g.balls = [makeBall(203, 623)];
  });
  await page.waitForTimeout(300);
  return live();
};
s = await hitAgain();
check('live second hit lands, still no pay (2/3)',
  s.hits === 2 && s.earned === 0 && s.index === 0, JSON.stringify(s));
s = await hitAgain();
check('live third hit dunks the clown, pays 25,000, ladder advances to 50,000',
  s.hits === 0 && s.dunks === 1 && s.earned === 25000 && s.index === 1, JSON.stringify(s));
s = await hitAgain(); // hit 1 of dunk 2
s = await hitAgain(); // hit 2 of dunk 2
s = await hitAgain(); // dunk 2 pays 50,000
check('live second dunk pays 50,000, ladder advances to 100,000',
  s.dunks === 2 && s.earned === 75000 && s.index === 2, JSON.stringify(s));
s = await hitAgain();
s = await hitAgain();
s = await hitAgain(); // dunk 3 pays 100,000
check('live third dunk pays 100,000, ladder advances to 250,000',
  s.dunks === 3 && s.earned === 175000 && s.index === 3, JSON.stringify(s));
s = await hitAgain();
s = await hitAgain();
s = await hitAgain(); // dunk 4 pays the 250,000 top rung
check('live fourth dunk pays the 250,000 top rung, ladder restarts at 25,000',
  s.dunks === 4 && s.earned === 425000 && s.index === 0, JSON.stringify(s));
s = await hitAgain();
s = await hitAgain();
s = await hitAgain(); // dunk 5 pays 25,000 again
check('live fifth dunk pays 25,000 again — the ladder restarted',
  s.dunks === 5 && s.earned === 450000 && s.index === 1, JSON.stringify(s));

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  fails.push('page-errors');
}
if (fails.length) {
  console.error(`\nprobe-dunk-r40: ${fails.length} FAILURES: ${fails.join(', ')}`);
  process.exit(1);
}
console.log('\nprobe-dunk-r40: ALL PASS');
