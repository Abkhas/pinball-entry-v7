// probe-grandcrown-r22.mjs — live probe of the GRAND CROWN fifth rung and the
// CROWN JEWEL rail. Loads the staged shots and drives the real game: the
// staged grandprize state (GRAND CROWN live, first rung paid, ball riding
// the jewel rail), the proof arithmetic (GRAND CROWN line 0, total 520,000),
// three live rail rides banking three jewels and opening GRAND CROWN, a
// fourth ride paying the first grand rung, a fourth bank completion banking
// a jewel, and the drain clearing the grand window while the crown pauses.
// Exits non-zero on any failure.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8124/index.html';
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

// 1. Staged shot 4: GRAND CROWN live, first rung paid, ball on the jewel rail.
await page.goto(`${BASE}?shot=grandprize&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
let s = await page.evaluate(() => {
  const g = window.__midway;
  const b1 = g.balls[0];
  return g ? {
    score: g.scoring.score, ball: g.ballNumber,
    gcActive: g.grandCrown.active, gcRung: g.grandCrown.rung, gcT: g.grandCrown.timeLeft,
    gcEarned: g.grandCrown.earned, gcJewels: g.grandCrown.jewels,
    crownActive: g.crown.active, crownT: g.crown.timeLeft, kept: g.crown.keptAcrossDrain,
    ballOnRail: !!b1.rail, railT: b1.rail ? Math.round(b1.rail.t * 100) / 100 : null,
    ballX: Math.round(b1.x), ballY: Math.round(b1.y), lift: b1.shadowLift,
    banner: g.modes.banner ? g.modes.banner.text : null,
  } : null;
});
console.log('staged shot 4:', JSON.stringify(s));
check('shot 4 score 2,280,000 (980k play + 800k CHAMPION + 500k GRAND CROWN)', s && s.score === 2280000, JSON.stringify(s));
check('GRAND CROWN live, rung 1, 12s, 500,000 earned, 3/3 jewels', s && s.gcActive && s.gcRung === 1 && s.gcT === 12 && s.gcEarned === 500000 && s.gcJewels === 3, JSON.stringify(s));
check('crown still live underneath (14s, kept across the drain)', s && s.crownActive && s.crownT === 14 && s.kept === 1, JSON.stringify(s));
check('ball 1 rides the jewel rail mid-arc, lifted', s && s.ballOnRail && s.railT === 0.55 && s.lift === 14, JSON.stringify(s));
check('banner names GRAND CROWN', s && s.banner && s.banner.includes('GRAND CROWN'), JSON.stringify(s));

// 2. Proof screen: the GRAND CROWN line is 0 and the ledger still sums to 520,000.
await page.goto(`${BASE}?shot=proof&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
s = await page.evaluate(async () => {
  const g = window.__midway;
  const m = await import('/src/hud.js');
  const lines = m.breakdownLines(g);
  const sum = lines.reduce((a, [, v]) => a + v, 0);
  const gcLine = lines.find(([label]) => label.includes('GRAND CROWN'));
  return { score: g.scoring.score, sum, gcLine: gcLine ? gcLine[1] : null, n: lines.length };
});
console.log('proof:', JSON.stringify(s));
check('proof sums exactly to 520,000 with the GRAND CROWN line at 0', s && s.score === 520000 && s.sum === 520000 && s.gcLine === 0, JSON.stringify(s));

// 3. Live rail rides: light the crown, ride the jewel rail three times —
// each ride banks a jewel, the third opens GRAND CROWN; a fourth ride pays
// the first grand rung.
await page.goto(`${BASE}?shot=cover&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.evaluate(async () => {
  const g = window.__midway;
  const m = await import('/src/crown.js');
  m.startCrown(g);
});
for (let ride = 1; ride <= 4; ride++) {
  await page.evaluate(async () => {
    const g = window.__midway;
    // ENCORE armed for the probe: a drain re-serves instead of ending the
    // ball, so the crown and its jewels survive the rides' loose drops.
    g.ballSave.saveActive = true;
    g.ballSave.saveUntil = performance.now() + 60000;
    g.frozen = false;
    g.phase = 'playing';
    if (g.balls.length === 0) {
      const gf = await import('/src/gameflow.js');
      gf.serveBall(g, null);
      g.phase = 'playing';
    }
    const b = g.balls[0];
    b.x = 140; b.y = 550; b.vx = 300; b.vy = -600; b.trail = []; b.rail = null;
  });
  await page.waitForTimeout(1600);
  s = await page.evaluate(() => {
    const g = window.__midway;
    return g ? {
      jewels: g.grandCrown.jewels, gcActive: g.grandCrown.active,
      gcRung: g.grandCrown.rung, gcEarned: g.grandCrown.earned, rampHits: g.stats.rampHits,
    } : null;
  });
  console.log(`ride ${ride}:`, JSON.stringify(s));
  if (ride <= 2) check(`ride ${ride} banks jewel ${ride}/3, window still closed`, s && s.jewels === ride && !s.gcActive, JSON.stringify(s));
  if (ride === 3) check('ride 3 banks the third jewel and opens GRAND CROWN', s && s.jewels === 3 && s.gcActive && s.gcRung === 0, JSON.stringify(s));
  if (ride === 4) check('ride 4 pays the first grand rung (500,000) while the window is live', s && s.gcActive && s.gcRung === 1 && s.gcEarned === 500000, JSON.stringify(s));
}

// 4. Fourth bank completion banks a jewel: crown lit, bank at 3 completions,
// drop the last target.
await page.goto(`${BASE}?shot=cover&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.evaluate(async () => {
  const g = window.__midway;
  const m = await import('/src/crown.js');
  m.startCrown(g);
  g.bank.completions = 3;
  g.bank.targets.forEach((t, i) => { if (i < 5) { t.down = true; t.fall = 1; } });
  g.frozen = false;
  g.phase = 'playing';
  const t5 = g.bank.targets[5];
  const b = g.balls[0];
  b.x = t5.x + 31; b.y = t5.y + 15; b.vx = 0; b.vy = 0; b.trail = []; b.rail = null;
});
await page.waitForTimeout(1500);
s = await page.evaluate(() => {
  const g = window.__midway;
  return g ? { completions: g.bank.completions, jewels: g.grandCrown.jewels } : null;
});
console.log('bank 4th:', JSON.stringify(s));
check('fourth bank completion banks a jewel (1/3)', s && s.completions === 4 && s.jewels === 1, JSON.stringify(s));

// 5. The drain clears the grand window but the crown pauses with its seconds.
await page.goto(`${BASE}?shot=grandprize&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const g = window.__midway;
  g.frozen = false;
  g.phase = 'playing';
  for (const b of g.balls) { b.y = g.table.drainY + 30; b.vy = 400; b.vx = 0; b.rail = null; }
});
await page.waitForTimeout(1200);
s = await page.evaluate(() => {
  const g = window.__midway;
  return g ? {
    gcActive: g.grandCrown.active, jewels: g.grandCrown.jewels,
    crownActive: g.crown.active, crownPaused: g.crown.paused,
    crownT: g.crown.timeLeft, kept: g.crown.keptAcrossDrain,
  } : null;
});
console.log('after drain:', JSON.stringify(s));
check('drain clears GRAND CROWN and resets the jewels', s && !s.gcActive && s.jewels === 0, JSON.stringify(s));
check('drain pauses the crown (14s kept, kept count 2)', s && s.crownActive && s.crownPaused && Math.abs(s.crownT - 14) < 0.05 && s.kept === 2, JSON.stringify(s));

check('no page errors during probe', errors.length === 0, errors.join(' | '));
await browser.close();
if (fails.length) { console.error(`PROBE FAILED: ${fails.join(', ')}`); process.exit(1); }
console.log('probe-grandcrown-r22: OK — GRAND CROWN fifth rung live, jewel rail banks, drain clears the window');
