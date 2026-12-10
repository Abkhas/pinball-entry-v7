// probe-bankclock-r41.mjs — live probe of the BANK CLOCK (round 41).
// Unbanked tickets sit under a 49-second countdown: the pot cools in
// printed steps — 49–35s x2, 34–20s x1.5, 19–8s x1, 7–0s x0.5 — and at 0s
// it holds at x0.5, never below; a new ticket re-arms it to 49s. The drain
// banks the tickets at the clock's live rate: the clock prices the ticket
// leg of the end-of-ball bonus, the bank rides on the timer for the receipt
// strip and the proof ledger. Staged: cover 41s x2, aim 37s x2, proof banked
// x2 30,000 → 60,000 inside the exact-sum 520,000 ledger, grandprize spent;
// the proof ledger must still sum exactly to 520,000 with play of 230,000.
// Live: the clock ticks only while a ball is live, steps down at 34s/19s/7s,
// holds x0.5 at 0s, re-arms on a new ticket, and endBall banks at the live
// rate and logs the bank with its multiplier. Exits non-zero on failure.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8124/game/index.html';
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

// 1. Staged shots: clock state per shot, candy/dunk untouched.
for (const [shot, want] of [
  ['cover', { leftS: 41, mult: 2, banked: null, score: 175000, candy: 10000, dunk: 0 }],
  ['aim', { leftS: 37, mult: 2, banked: null, score: 310000, candy: 35000, dunk: 0 }],
  ['proof', { leftS: 0, mult: 0.5, banked: { base: 30000, mult: 2, paid: 60000 }, score: 520000, candy: 35000, dunk: 25000 }],
  ['grandprize', { leftS: 0, mult: 0.5, banked: null, score: 2390000, candy: 85000, dunk: 75000 }],
]) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const s = await page.evaluate(async () => {
    const g = window.__midway;
    if (!g) return null;
    const { bankClockMult } = await import('/game/src/bank-timer.js');
    return {
      leftS: g.bankTimer.leftS, mult: bankClockMult(g.bankTimer),
      banked: g.bankTimer.banked, score: g.scoring.score,
      candy: g.candy.earned, dunk: g.dunk.earned,
    };
  });
  check(`staged ${shot} clock ${want.leftS}s x${want.mult}`,
    s && s.leftS === want.leftS && s.mult === want.mult,
    JSON.stringify(s && { leftS: s.leftS, mult: s.mult }));
  check(`staged ${shot} banked ${JSON.stringify(want.banked)}`,
    s && JSON.stringify(s.banked) === JSON.stringify(want.banked),
    JSON.stringify(s && s.banked));
  check(`staged ${shot} score ${want.score} candy ${want.candy} dunk ${want.dunk} (untouched)`,
    s && s.score === want.score && s.candy === want.candy && s.dunk === want.dunk,
    JSON.stringify(s && { score: s.score, candy: s.candy, dunk: s.dunk }));
}

// 2. Proof ledger: sums exactly, with the BANK CLOCK line of 60,000.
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
  'proof ledger has BANK CLOCK x2 — 30,000 → 60,000',
  proof && proof.lines.some(([label, v]) => label === 'BANK CLOCK x2 — 30,000 → 60,000' && v === 60000),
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

// 3. Rule stack names the clock and fits both surfaces.
const stack = await page.evaluate(async () => {
  const { ruleStackLine } = await import('/game/src/spec.js');
  const c = document.createElement('canvas').getContext('2d');
  const line = ruleStackLine();
  // fitFont shrinks to a 9px floor on both surfaces: measure at the floor.
  c.font = 'bold 9px sans-serif';
  const w9 = c.measureText(line).width;
  return { line, w9 };
});
check('rule stack names the BANK CLOCK', stack && stack.line.includes('CLOCK 49s x2→x0.5'), stack && stack.line);
check('rule stack fits the receipt strip at the 9px floor (<=540px)', stack && stack.w9 <= 540, stack && `w9=${stack.w9.toFixed(0)}`);
check('rule stack fits the proof stub at the 9px floor (<=620px)', stack && stack.w9 <= 620, stack && `w9=${stack.w9.toFixed(0)}`);

// 4. Live, through the real tick: the clock cools in steps, holds at x0.5,
// re-arms on a new ticket. Ball rests in the plunger lane; the conductor ticks.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(900);
await page.evaluate(async () => {
  const g = window.__midway;
  g.phase = 'playing';
  g.frozen = false;
  const { makeBall } = await import('/game/src/physics.js');
  g.balls = [makeBall(904, 1120)];
  g.modes.ticketsEarned = 2;
  g.bankTimer.lastTickets = 2;
  g.bankTimer.leftS = 36;
  g.bankTimer.banked = null;
});
await page.waitForTimeout(2500);
let live = await page.evaluate(async () => {
  const g = window.__midway;
  const { bankClockMult } = await import('/game/src/bank-timer.js');
  return { leftS: g.bankTimer.leftS, mult: bankClockMult(g.bankTimer), phase: g.phase, banked: g.bankTimer.banked };
});
check('live clock ticks while a ball is live (36s -> ~33.5s, stepped to x1.5)',
  live && live.phase === 'playing' && live.banked === null && live.leftS < 35 && live.leftS > 32 && live.mult === 1.5,
  JSON.stringify(live));
// Step boundaries, through the real tick function on the real state.
live = await page.evaluate(async () => {
  const g = window.__midway;
  const { tickBankTimer, bankClockMult } = await import('/game/src/bank-timer.js');
  const out = {};
  for (const [from, want] of [[19.5, 1], [8.0, 0.5]]) {
    g.bankTimer.leftS = from;
    tickBankTimer(g, 1.0);
    out[`from${from}`] = { leftS: g.bankTimer.leftS, mult: bankClockMult(g.bankTimer), want };
  }
  // Hold at 0s: tick past zero, the pot stays x0.5.
  g.bankTimer.leftS = 0.5;
  tickBankTimer(g, 2.0);
  out.hold = { leftS: g.bankTimer.leftS, mult: bankClockMult(g.bankTimer) };
  // A new ticket re-arms to 49s at x2 and clears the old bank.
  g.modes.ticketsEarned = 3;
  g.bankTimer.banked = { base: 30000, mult: 2, paid: 60000 };
  tickBankTimer(g, 0.1);
  out.rearm = { leftS: g.bankTimer.leftS, mult: bankClockMult(g.bankTimer), banked: g.bankTimer.banked };
  g.modes.ticketsEarned = 2; // restore: the probe's bank test below uses 2 tickets
  g.bankTimer.lastTickets = 2;
  return out;
});
check('live step 19.5s - 1s -> x1', live && live['from19.5'].mult === 1, JSON.stringify(live && live['from19.5']));
check('live step 8.0s - 1s -> x0.5', live && live['from8'].mult === 0.5, JSON.stringify(live && live['from8']));
check('live clock holds at 0s: leftS 0, mult x0.5',
  live && live.hold.leftS === 0 && live.hold.mult === 0.5, JSON.stringify(live && live.hold));
check('live new ticket re-arms to ~49s at x2 and clears the bank',
  live && live.rearm.leftS > 48 && live.rearm.mult === 2 && live.rearm.banked === null,
  JSON.stringify(live && live.rearm));

// 5. Live bank: endBall banks 2 tickets at the live x2 rate, prices the
// ticket leg of the bonus, and logs the bank with its multiplier.
const bank = await page.evaluate(async () => {
  const g = window.__midway;
  const { endBall } = await import('/game/src/gameflow.js');
  g.modes.ticketsEarned = 2;
  g.bankTimer.lastTickets = 2;
  g.bankTimer.leftS = 41;
  g.bankTimer.banked = null;
  g.scoring.score = 100000;
  g.scoring.multiplier = 3; // endBall resets it to x2 first — the bonus pays at x2
  g.modes.missions.forEach((m) => { m.done = false; m.progress = 0; });
  const before = g.scoring.score;
  endBall(g);
  const log = window.__scoreLog.slice(-2);
  return {
    phase: g.phase, banked: g.bankTimer.banked, leftS: g.bankTimer.leftS,
    score: g.scoring.score, before, log,
    bonusTotal: g.bonus.countValue,
  };
});
check('live bank records BANK CLOCK x2 30,000 -> 60,000, clock spent',
  bank && bank.banked && bank.banked.base === 30000 && bank.banked.mult === 2 && bank.banked.paid === 60000 && bank.leftS === 0,
  JSON.stringify(bank && { banked: bank.banked, leftS: bank.leftS }));
check('live bank prices the ticket leg: 2 tickets x 5,000 x 2 = 20,000 of the bonus, total x2 = 40,000',
  bank && bank.bonusTotal === 40000 && bank.score === bank.before + 40000,
  JSON.stringify(bank && { bonusTotal: bank.bonusTotal, score: bank.score, before: bank.before }));
check('live bank logs BANK CLOCK x2 with its share of the bonus (20,000 x 2 = 40,000)',
  bank && bank.log.some((e) => e.cause === 'BANK CLOCK x2' && e.value === 40000),
  JSON.stringify(bank && bank.log));

await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  fails.push('page-errors');
}
if (fails.length) {
  console.error(`\nprobe-bankclock-r41: ${fails.length} FAILURES: ${fails.join(', ')}`);
  process.exit(1);
}
console.log('\nprobe-bankclock-r41: ALL PASS');
