import { chromium } from 'playwright-core';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto('http://localhost:8123/game/index.html', { waitUntil: 'load' });
await page.waitForTimeout(600);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const snap = () => page.evaluate(() => {
  const g = window.__midway;
  const b = g.balls[0];
  return b ? { x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy),
    still: b.stillTime ? b.stillTime.toFixed(2) : 0, score: g.scoring.score, ball: g.ballNumber,
    staged: g.plunger.ballStaged, lHeld: g.flippers.left.held, rHeld: g.flippers.right.held,
    lAng: g.flippers.left.angle.toFixed(2), rAng: g.flippers.right.angle.toFixed(2) } : { balls: 0, score: g.scoring.score };
});
// Launch ball 1 with a skill launch, then flip rhythmically and track the ball.
await page.keyboard.down('Space');
await page.waitForTimeout(700);
await page.keyboard.up('Space');
let lastPos = '';
for (let i = 0; i < 60; i++) {
  const key = i % 2 === 0 ? 'KeyZ' : 'Slash';
  await page.keyboard.down(key);
  await page.waitForTimeout(120);
  await page.keyboard.up(key);
  await page.waitForTimeout(880);
  const s = await snap();
  const pos = `${s.x},${s.y}`;
  console.log(`t+${i + 1}s:`, JSON.stringify(s), pos === lastPos ? 'SAME-SPOT' : '');
  lastPos = pos;
  if (s.ball > 1) { console.log('ball 1 drained, ball 2 served'); break; }
}
await browser.close();
