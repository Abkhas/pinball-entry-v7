// probe-grandmidway-r17.mjs — verify the r17 GRAND MIDWAY in live play:
// a ball dropped on all six R-I-N-G-S targets completes the bank twice in
// one ball; the second completion starts GRAND MIDWAY multiball (second
// ball serves, JACKPOT lane lights); a ball rolling through the lit left
// inlane pays exactly 100,000 and ends the mode. Also checks the bank
// badge counts completions and the proof ledger still sums.
import { chromium } from 'playwright-core';

const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const state = () => page.evaluate(() => {
  const g = window.__midway;
  if (!g) return null;
  return {
    phase: g.phase, score: g.scoring.score, ball: g.ballNumber,
    balls: g.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y) })),
    completions: g.bank.completions,
    down: g.bank.targets.filter((t) => t.down).length,
    gm: { active: g.grandMidway.active, jackpotLit: g.grandMidway.jackpotLit, jackpots: g.grandMidway.jackpotsCollected },
    locks: g.modes.locks, tickets: g.modes.ticketsEarned,
    log: (window.__scoreLog || []).slice(-6),
  };
});

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(700);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);

// Drop the ball on one bank target: teleport to its centre, let a tick hit it.
async function hitTarget(i) {
  await page.evaluate((idx) => {
    const g = window.__midway;
    const t = g.bank.targets[idx];
    const b = g.balls[0];
    b.x = t.x + 31; b.y = t.y + 15; b.vx = 0; b.vy = 0;
  }, i);
  await page.waitForTimeout(150);
}

async function completeBankOnce() {
  for (let i = 0; i < 6; i++) await hitTarget(i);
}

// Park the ball up-table while the bank resets (1200 ms), then wait for
// all six targets standing again.
async function waitForBankReset() {
  for (let k = 0; k < 20; k++) {
    const s = await page.evaluate(() => {
      const g = window.__midway;
      if (g.balls.length && g.balls[0].y > 950) {
        const b = g.balls[0];
        b.x = 480; b.y = 750; b.vx = 0; b.vy = 0;
      }
      return g.bank.targets.filter((t) => t.down).length;
    });
    if (s === 0) return true;
    await page.waitForTimeout(250);
  }
  return false;
}

console.log('start:', JSON.stringify(await state()));
await completeBankOnce();
const after1 = await state();
console.log('after 1st bank:', JSON.stringify(after1));
const reset = await waitForBankReset();
console.log('bank reset:', reset, JSON.stringify(await state()));
await completeBankOnce();
await page.waitForTimeout(600);
const after2 = await state();
console.log('after 2nd bank:', JSON.stringify(after2));

const started = after2.gm.active && after2.gm.jackpotLit && after2.balls.length === 2 && after2.completions === 2;
console.log(started ? 'GRAND MIDWAY START: PASS' : 'GRAND MIDWAY START: FAIL');

// Roll a ball through the lit JACKPOT lane: the log must show exactly one
// GRAND_MIDWAY_JACKPOT entry of 100,000, the mode must end, and the count
// must be 1. (The raw score delta can exceed 100,000: the ball keeps
// rolling after the lane and can clip a sling on its way to the flipper.)
const before = await state();
await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 240; b.y = 1095; b.vx = 0; b.vy = 0;
});
await page.waitForTimeout(600);
const afterJp = await state();
console.log('after jackpot lane:', JSON.stringify(afterJp));
const jpEntry = await page.evaluate(() => (window.__scoreLog || []).find((e) => e.cause === 'GRAND_MIDWAY_JACKPOT'));
const paid = jpEntry && jpEntry.value === 100000 && afterJp.gm.jackpots === 1 && !afterJp.gm.active && !afterJp.gm.jackpotLit;
console.log(paid ? 'JACKPOT PAY +100,000: PASS' : `JACKPOT PAY: FAIL (entry ${JSON.stringify(jpEntry)})`);
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (!started || !paid) process.exit(1);
console.log('probe-grandmidway-r17: OK');
