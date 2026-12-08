import { chromium } from 'playwright-core';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto('http://localhost:8123/game/index.html', { waitUntil: 'load' });
await page.waitForTimeout(600);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
// Weak launch: short hold so the ball falls back into the lane.
await page.keyboard.down('Space');
await page.waitForTimeout(120);
await page.keyboard.up('Space');
for (let i = 0; i < 10; i++) {
  await page.waitForTimeout(1000);
  const s = await page.evaluate(() => {
    const g = window.__midway;
    const b = g.balls[0];
    return { phase: g.phase, ball: g.ballNumber, staged: g.plunger.ballStaged,
      charging: g.plunger.charging, x: b ? Math.round(b.x) : null, y: b ? Math.round(b.y) : null,
      v: b ? Math.round(Math.hypot(b.vx, b.vy)) : null,
      popups: g.scoring.popups.map((p) => p.text) };
  });
  console.log(`t+${i + 1}s:`, JSON.stringify(s));
  if (s.staged && s.x === 880) { console.log('RESTAGED OK'); break; }
}
await browser.close();
