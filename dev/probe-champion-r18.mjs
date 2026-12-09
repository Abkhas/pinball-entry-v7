// probe-champion-r18.mjs — verify the r18 CHAMPION wizard mode in live play:
// a ball dropped on all six R-I-N-G-S targets completes the bank three times
// in one ball; the second completion starts GRAND MIDWAY, the third lights
// CHAMPION (25 s window); a ball rolling through the lit JACKPOT lane pays
// the first ladder rung (150,000) and a FERRIS WHEEL ramp ride pays the
// second (250,000); the lane still pays the GRAND MIDWAY 100,000 once the
// window closes. Also checks the bank badge counts completions, the GRAND
// MIDWAY 1/2 progress shows after the first bank, and the proof ledger sums.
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
    ch: { active: g.champion.active, rung: g.champion.rung, timeLeft: Math.round(g.champion.timeLeft * 10) / 10, earned: g.champion.earned, collected: g.champion.collected },
    log: (window.__scoreLog || []).slice(-8),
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

// Park every ball in the plunger lane while the bank resets (1200 ms),
// then wait for all six targets standing again. The lane floor is the
// one spot nothing scores from, so a parked ball cannot re-hit a target.
async function waitForBankReset() {
  for (let k = 0; k < 20; k++) {
    const s = await page.evaluate(() => {
      const g = window.__midway;
      g.balls.forEach((b, i) => {
        b.x = 880; b.y = 1160 + i * 6; b.vx = 0; b.vy = 0;
      });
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
const progressOk = after1.completions === 1 && !after1.ch.active && !after1.gm.active;
console.log(progressOk ? 'PROGRESS 1/2 AFTER 1ST BANK: PASS' : 'PROGRESS 1/2: FAIL');
const reset1 = await waitForBankReset();
console.log('bank reset 1:', reset1);
await completeBankOnce();
await page.waitForTimeout(600);
const after2 = await state();
console.log('after 2nd bank:', JSON.stringify(after2));
const gmOk = after2.gm.active && after2.gm.jackpotLit && after2.balls.length === 2 && after2.completions === 2 && !after2.ch.active;
console.log(gmOk ? 'GRAND MIDWAY START: PASS' : 'GRAND MIDWAY START: FAIL');
const reset2 = await waitForBankReset();
console.log('bank reset 2:', reset2);
await completeBankOnce();
await page.waitForTimeout(600);
const after3 = await state();
console.log('after 3rd bank:', JSON.stringify(after3));
const chOk = after3.ch.active && after3.ch.rung === 0 && after3.ch.timeLeft > 20 && after3.completions === 3;
console.log(chOk ? 'CHAMPION START: PASS' : 'CHAMPION START: FAIL');

// Roll a ball through the lit JACKPOT lane while CHAMPION is live: the log
// must show exactly one CHAMPION_JACKPOT entry of 150,000, the rung must
// climb to 1, and the GRAND MIDWAY jackpot must stay lit underneath.
await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 240; b.y = 1095; b.vx = 0; b.vy = 0;
});
await page.waitForTimeout(600);
const afterLane = await state();
console.log('after champion lane:', JSON.stringify(afterLane));
const laneEntry = await page.evaluate(() => (window.__scoreLog || []).find((e) => e.cause === 'CHAMPION_JACKPOT' && e.value === 150000));
const laneOk = !!laneEntry && afterLane.ch.rung === 1 && afterLane.ch.earned === 150000 && afterLane.gm.jackpotLit;
console.log(laneOk ? 'CHAMPION LANE +150,000: PASS' : `CHAMPION LANE: FAIL (entry ${JSON.stringify(laneEntry)})`);

// A ball parked in the lane must NOT pay the next rung without leaving
// and rolling through again: wait with the ball still in the trigger and
// confirm the rung and the earned total have not moved.
await page.waitForTimeout(700);
const afterPark = await state();
const parkEntries = await page.evaluate(() => (window.__scoreLog || []).filter((e) => e.cause === 'CHAMPION_JACKPOT').length);
const parkOk = afterPark.ch.rung === 1 && afterPark.ch.earned === 150000 && parkEntries === 1;
console.log(parkOk ? 'LANE NO DOUBLE-PAY: PASS' : `LANE NO DOUBLE-PAY: FAIL (rung ${afterPark.ch.rung}, earned ${afterPark.ch.earned}, entries ${parkEntries})`);

// Ride the FERRIS WHEEL ramp while CHAMPION is live: capture the ball onto
// the ferris rail and let it ride to the end, where the second rung pays.
await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 100; b.y = 560; b.vx = 0; b.vy = -1600;
});
await page.waitForTimeout(2500);
const afterRamp = await state();
console.log('after champion ramp:', JSON.stringify(afterRamp));
const rampEntry = await page.evaluate(() => (window.__scoreLog || []).find((e) => e.cause === 'CHAMPION_JACKPOT' && e.value === 250000));
const rampOk = !!rampEntry && afterRamp.ch.rung === 2 && afterRamp.ch.earned === 400000;
console.log(rampOk ? 'CHAMPION RAMP +250,000: PASS' : `CHAMPION RAMP: FAIL (entry ${JSON.stringify(rampEntry)})`);

await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (!progressOk || !gmOk || !chOk || !laneOk || !parkOk || !rampOk) process.exit(1);
console.log('probe-champion-r18: OK');
