// probe-hurryup-r42.mjs — live probe of HURRY-UP (round 42).
// Tour 5/5 starts an 18s window: 200,000 cooling 10,000/s to a 20,000
// floor; one CAROUSEL spinner strike banks the live value. Never fires
// during multiball; each completed tour restarts it. Staged: cover live
// at 6s (140,000, 12s left), aim banked 140,000 with 12s left, proof ledger
// exact 520,000 with the HURRY-UP line, grandprize earned 140,000.
// Exits non-zero on failure.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8125/game/index.html';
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

// 1. Staged shots: hurry-up state per shot.
for (const [shot, want] of [
  ['cover', { active: true, elapsed: 6, value: 140000, left: 12, banked: null, earned: 0, tours: 1 }],
  ['aim', { active: false, banked: { value: 140000, secondsLeft: 12 }, earned: 140000, tours: 1 }],
  ['proof', { active: false, banked: { value: 140000, secondsLeft: 12 }, earned: 140000, tours: 1 }],
  ['grandprize', { active: false, banked: { value: 140000, secondsLeft: 12 }, earned: 140000, tours: 1 }],
]) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(async () => {
    const g = window.__midway;
    const { hurryUpValue, hurryUpSecondsLeft } = await import('/game/src/hurryup.js');
    return {
      active: g.hurryup.active, elapsed: g.hurryup.elapsed,
      value: hurryUpValue(g.hurryup), left: hurryUpSecondsLeft(g.hurryup),
      banked: g.hurryup.banked, earned: g.hurryup.earned,
      tours: g.tour.toursCompleted, score: g.scoring.score,
    };
  });
  check(`staged ${shot} hurry-up ${JSON.stringify(want)}`,
    s && s.active === want.active && (want.elapsed === undefined || s.elapsed === want.elapsed)
    && (want.value === undefined || s.value === want.value)
    && (want.left === undefined || s.left === want.left)
    && JSON.stringify(s.banked) === JSON.stringify(want.banked)
    && s.earned === want.earned && s.tours === want.tours,
    JSON.stringify(s));
}

// 2. Proof ledger: sums exactly to 520,000, HURRY-UP line 140,000, play 90,000, 14 lines.
await page.goto(`${BASE}?shot=proof&seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(900);
const proof = await page.evaluate(async () => {
  const g = window.__midway;
  const { breakdownLines } = await import('/game/src/hud.js');
  const lines = breakdownLines(g);
  return { lines, total: lines.reduce((s, [, v]) => s + v, 0), score: g.scoring.score };
});
check('proof ledger sums to 520,000', proof && proof.total === 520000 && proof.score === 520000,
  JSON.stringify(proof && { total: proof.total, score: proof.score }));
check('proof ledger has HURRY-UP — banked with 12s left = 140,000',
  proof && proof.lines.some(([label, v]) => label === 'HURRY-UP — banked with 12s left' && v === 140000),
  JSON.stringify(proof && proof.lines));
check('proof ledger play line is 90,000',
  proof && proof.lines.some(([label, v]) => label === 'Bumpers, targets & lanes (play)' && v === 90000),
  JSON.stringify(proof && proof.lines));
check('proof ledger has 14 lines', proof && proof.lines.length === 14,
  JSON.stringify(proof && proof.lines.length));

// 3. Rule stack names HURRY-UP and fits both surfaces.
const stack = await page.evaluate(async () => {
  const { ruleStackLine } = await import('/game/src/spec.js');
  const c = document.createElement('canvas').getContext('2d');
  const line = ruleStackLine();
  c.font = 'bold 9px sans-serif';
  return { line, w9: c.measureText(line).width };
});
check('rule stack names HURRY-UP 200k→20k', stack && stack.line.includes('HURRY-UP 200k→20k'), stack && stack.line);
check('rule stack fits the receipt strip at the 9px floor (<=540px)', stack && stack.w9 <= 540, stack && `w9=${stack.w9.toFixed(0)}`);
check('rule stack fits the proof stub at the 9px floor (<=620px)', stack && stack.w9 <= 620, stack && `w9=${stack.w9.toFixed(0)}`);

// 4. Live, through the real functions: value decays, expiry closes,
// restart works, multiball blocks the start.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(900);
const live = await page.evaluate(async () => {
  const g = window.__midway;
  const { startHurryUp, tickHurryUp, hurryUpValue, hurryUpSecondsLeft, tryBankHurryUp } = await import('/game/src/hurryup.js');
  const out = {};
  // Start outside multiball.
  out.start = startHurryUp(g);
  out.value0 = hurryUpValue(g.hurryup);
  // Decay: 6s of ticks -> 140,000, 12s left.
  for (let i = 0; i < 6; i++) tickHurryUp(g, 1.0);
  out.value6 = hurryUpValue(g.hurryup);
  out.left6 = hurryUpSecondsLeft(g.hurryup);
  // Near expiry: 17.9s in -> 200,000 - 179,000 = 21,000; at 18s the window closes.
  tickHurryUp(g, 11.9);
  out.value179 = hurryUpValue(g.hurryup);
  // The floor binds past the window: the pure value never drops below 20,000.
  out.floorLate = hurryUpValue({ active: true, elapsed: 18.5 });
  out.floorFar = hurryUpValue({ active: true, elapsed: 25 });
  tickHurryUp(g, 0.2);
  out.expired = !g.hurryup.active;
  // Restart after expiry.
  out.restart = startHurryUp(g);
  // Bank at 6s in via the real bank function.
  for (let i = 0; i < 6; i++) tickHurryUp(g, 1.0);
  const before = g.scoring.score;
  const banked = tryBankHurryUp(g);
  out.bank = { banked, gained: g.scoring.score - before, active: g.hurryup.active, record: g.hurryup.banked, earned: g.hurryup.earned };
  // Second bank attempt pays nothing.
  out.bankAgain = tryBankHurryUp(g);
  // Multiball blocks the start.
  g.modes.multiball = true;
  out.blockedMulti = startHurryUp(g) === false && !g.hurryup.active;
  g.modes.multiball = false;
  g.grandMidway.active = true;
  out.blockedGrand = startHurryUp(g) === false && !g.hurryup.active;
  g.grandMidway.active = false;
  return out;
});
check('live start opens the window at 200,000', live && live.start === true && live.value0 === 200000, JSON.stringify(live && { start: live.start, value0: live.value0 }));
check('live value decays 10,000/s: 6s -> 140,000, 12s left', live && live.value6 === 140000 && live.left6 === 12, JSON.stringify(live && { value6: live.value6, left6: live.left6 }));
check('live value near expiry: 17.9s -> 30,000 (whole-second step)', live && live.value179 === 30000, JSON.stringify(live && { value179: live.value179 }));
check('live value floors at 20,000 past the window (pure function)', live && live.floorLate === 20000 && live.floorFar === 20000, JSON.stringify(live && { floorLate: live.floorLate, floorFar: live.floorFar }));
check('live window expires at 18s', live && live.expired === true, JSON.stringify(live && { expired: live.expired }));
check('live tour restart re-opens the window', live && live.restart === true, JSON.stringify(live && { restart: live.restart }));
check('live bank pays the decaying value once: 140,000, +140,000 score, record 12s left',
  live && live.bank.banked === 140000 && live.bank.gained === 140000 && live.bank.active === false
  && live.bank.record && live.bank.record.value === 140000 && live.bank.record.secondsLeft === 12 && live.bank.earned === 140000,
  JSON.stringify(live && live.bank));
check('live second bank pays 0', live && live.bankAgain === 0, JSON.stringify(live && { bankAgain: live.bankAgain }));
check('live multiball blocks the start', live && live.blockedMulti === true, JSON.stringify(live && { blockedMulti: live.blockedMulti }));
check('live GRAND MIDWAY blocks the start', live && live.blockedGrand === true, JSON.stringify(live && { blockedGrand: live.blockedGrand }));

// 5. Live trigger through completeTour, and the real spinner-strike bank.
const trig = await page.evaluate(async () => {
  const g = window.__midway;
  const { completeTour } = await import('/game/src/booths.js');
  g.phase = 'playing';
  g.frozen = false;
  g.modes.multiball = false;
  g.grandMidway.active = false;
  const before = g.scoring.score;
  completeTour(g, 25000);
  return { active: g.hurryup.active, value: g.scoring.score - before, tours: g.tour.toursCompleted };
});
check('live completeTour opens HURRY-UP and still pays the 25,000 tour bonus',
  trig && trig.active === true && trig.value === 25000 && trig.tours === 1, JSON.stringify(trig));
// Real spinner strike: put the ball on the carousel, let the physics step.
await page.evaluate(async () => {
  const g = window.__midway;
  const { makeBall } = await import('/game/src/physics.js');
  const b = makeBall(480, 920);
  b.vx = 0; b.vy = 0;
  g.balls = [b];
  g.phase = 'playing';
});
await page.waitForTimeout(1500);
const strike = await page.evaluate(() => {
  const g = window.__midway;
  return { active: g.hurryup.active, banked: g.hurryup.banked, earned: g.hurryup.earned, score: g.scoring.score };
});
check('live spinner strike banks the window (banked record set, earned > 0)',
  strike && strike.banked !== null && strike.earned > 0 && strike.active === false, JSON.stringify(strike));

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  fails.push('page-errors');
}
if (fails.length) {
  console.error(`\nprobe-hurryup-r42: ${fails.length} FAILURES: ${fails.join(', ')}`);
  process.exit(1);
}
console.log('\nprobe-hurryup-r42: ALL PASS');
