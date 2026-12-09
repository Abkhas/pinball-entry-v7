// playtest-r22.mjs — live play smoke test: attract -> start -> launch ->
// flipper snap -> no page errors, plus the CROWN JEWEL rail ride: with the
// crown lit, an aimed up-right shot rides the rail into the vault and banks
// a jewel. Exits non-zero on any failure.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8124/index.html';
const fails = [];
const check = (n, c, e = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${n}${e ? ` — ${e}` : ''}`); if (!c) fails.push(n); };
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(800);
let s = await page.evaluate(() => { const g = window.__midway; return g ? { phase: g.phase } : null; });
check('game boots to attract', s && s.phase === 'attract', JSON.stringify(s));
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
s = await page.evaluate(() => { const g = window.__midway; return g ? { phase: g.phase, ball: g.ballNumber, balls: g.balls.length } : null; });
check('ENTER starts ball 1', s && s.phase === 'playing' && s.ball === 1 && s.balls === 1, JSON.stringify(s));
await page.keyboard.down('Space');
await page.waitForTimeout(900);
await page.keyboard.up('Space');
await page.waitForTimeout(1500);
s = await page.evaluate(() => { const g = window.__midway; return g ? { balls: g.balls.length, y: g.balls[0] ? Math.round(g.balls[0].y) : null, score: g.scoring.score } : null; });
check('plunger launches a live ball', s && s.balls === 1 && s.y < 1100, JSON.stringify(s));
await page.keyboard.down('z');
await page.waitForTimeout(120);
s = await page.evaluate(() => { const g = window.__midway; return g ? { angle: Math.round(g.flippers.left.angle * 100) / 100, up: g.flippers.left.upAngle } : null; });
await page.keyboard.up('z');
check('left flipper snaps up on Z', s && Math.abs(s.angle - s.up) < 0.05, JSON.stringify(s));
// The jewel rail: light the crown, shoot up-right into the rail mouth, and
// the ride must bank a jewel — the rail is a real capture, not a sensor.
await page.evaluate(async () => {
  const g = window.__midway;
  const m = await import('/src/crown.js');
  m.startCrown(g);
  g.ballSave.saveActive = true;
  g.ballSave.saveUntil = performance.now() + 60000;
  const b = g.balls[0];
  b.x = 140; b.y = 550; b.vx = 300; b.vy = -600; b.trail = []; b.rail = null;
});
await page.waitForTimeout(300);
s = await page.evaluate(() => { const g = window.__midway; return g ? { onRail: !!g.balls[0].rail } : null; });
check('aimed up-right shot is captured onto the jewel rail', s && s.onRail, JSON.stringify(s));
await page.waitForTimeout(1800);
s = await page.evaluate(() => { const g = window.__midway; return g ? { jewels: g.grandCrown.jewels, rampHits: g.stats.rampHits } : null; });
check('jewel rail ride banks a jewel (1/3)', s && s.jewels === 1 && s.rampHits >= 1, JSON.stringify(s));
await page.waitForTimeout(2000);
check('no page errors in live play', errors.length === 0, errors.join(' | '));
await browser.close();
if (fails.length) { console.error(`PLAYTEST FAILED: ${fails.join(', ')}`); process.exit(1); }
console.log('playtest-r22: OK');
