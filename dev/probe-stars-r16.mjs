// probe-stars-r16.mjs — verify the r16 TICKET STARS in live play: a ball
// dropped on a star lights it, pays, and feeds the ticket meter; and a ball
// falling straight onto a star does NOT pogo there forever (no trap).
import { chromium } from 'playwright-core';

const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(700);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);

// Drop the live ball straight onto the left star from above.
const drop = await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 290; b.y = 860; b.vx = 0; b.vy = 0;
  const before = { score: g.scoring.score, tickets: g.scoring.tickets, lit: g.stars[0].lit };
  return before;
});
console.log('before drop:', JSON.stringify(drop));
await page.waitForTimeout(1500);
const after = await page.evaluate(() => {
  const g = window.__midway;
  return {
    score: g.scoring.score, tickets: g.scoring.tickets,
    lit: g.stars.map((s) => s.lit), starHits: (window.__scoreLog || []).filter((e) => e.cause === 'TICKET STAR').length,
    ball: g.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y) })),
    log: (window.__scoreLog || []).slice(-6),
  };
});
console.log('after drop:', JSON.stringify(after));

// Trap check: park a fresh ball dead-centre above the star, no flippers,
// watch 12s — a pogo trap would keep the score climbing on the star alone.
await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 290; b.y = 870; b.vx = 0; b.vy = 0;
  window.__trapStart = g.scoring.score;
  window.__trapStarHits = (window.__scoreLog || []).filter((e) => e.cause === 'TICKET STAR').length;
});
await page.waitForTimeout(12000);
const trap = await page.evaluate(() => {
  const g = window.__midway;
  return {
    scoreGain: g.scoring.score - window.__trapStart,
    starHits: (window.__scoreLog || []).filter((e) => e.cause === 'TICKET STAR').length - window.__trapStarHits,
    ball: g.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), v: Math.round(Math.hypot(b.vx, b.vy)) })),
    phase: g.phase, ballNumber: g.ballNumber,
  };
});
console.log('trap check (12s, no flippers):', JSON.stringify(trap));
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
const starPaid = after.starHits > 0 && after.lit[0] === true;
const escaped = trap.ball.length === 0 || trap.ball[0].y > 1000 || trap.phase !== 'playing' || trap.starHits < 12;
console.log(starPaid ? 'STAR HIT: PASS' : 'STAR HIT: FAIL');
console.log(escaped ? 'NO POGO TRAP: PASS' : 'NO POGO TRAP: FAIL (ball pogoing on the star)');
if (!starPaid || !escaped) process.exit(1);
console.log('probe-stars-r16: OK');
