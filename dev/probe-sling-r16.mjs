// probe-sling-r16.mjs — is the left-sling loop reachable WITHOUT the star?
// Drop a ball down the left side, missing the star, no input, watch 15s.
import { chromium } from 'playwright-core';
const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(700);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  b.x = 200; b.y = 900; b.vx = 0; b.vy = 300;
  window.__mark = (window.__scoreLog || []).length;
});
for (let i = 0; i < 3; i++) {
  await page.waitForTimeout(5000);
  const s = await page.evaluate(() => {
    const g = window.__midway;
    const log = (window.__scoreLog || []).slice(window.__mark);
    const causes = {};
    for (const e of log) causes[e.cause] = (causes[e.cause] || 0) + 1;
    return { score: g.scoring.score, phase: g.phase, ball: g.ballNumber,
      balls: g.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), v: Math.round(Math.hypot(b.vx, b.vy)) })), causes };
  });
  console.log(`t+${(i + 1) * 5}s:`, JSON.stringify(s));
  if (s.phase !== 'playing') break;
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('probe-sling-r16: done');
