// probe: launch, watch the ball, force a drain, watch the window.
import { chromium } from 'playwright-core';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BASE = 'http://localhost:8123/game/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(BASE, { waitUntil: 'load' });
await sleep(500);
await page.keyboard.press('Enter');
await sleep(300);
await page.evaluate(() => {
  const m = window.__midway;
  m.modes.ticketsEarned = 2;
  m.modes.locks = 2;
  m.bankTimer.leftS = 40;
});
await page.keyboard.down('Space');
await sleep(900);
await page.keyboard.up('Space');
for (let i = 0; i < 5; i++) {
  await sleep(400);
  console.log('t+', (i + 1) * 400, 'ms:', JSON.stringify(await page.evaluate(() => {
    const m = window.__midway;
    const b = m.balls[0];
    return {
      phase: m.phase, ball: m.ballNumber, balls: m.balls.length,
      staged: m.plunger.ballStaged, save: m.ballSave.saveActive,
      b: b ? { x: Math.round(b.x), y: Math.round(b.y) } : null,
      armed: m.buyback.armed,
    };
  })));
}
await page.evaluate(() => {
  const m = window.__midway;
  m.ballSave.saveActive = false;
  const b = m.balls[0];
  if (b) { b.rail = null; b.x = 480; b.y = 1210; b.vx = 0; b.vy = 300; }
});
for (let i = 0; i < 6; i++) {
  await sleep(300);
  console.log('drain+', (i + 1) * 300, 'ms:', JSON.stringify(await page.evaluate(() => {
    const m = window.__midway;
    return {
      phase: m.phase, ball: m.ballNumber, balls: m.balls.length,
      armed: m.buyback.armed, leftS: m.buyback.leftS.toFixed(2),
      tickets: m.modes.ticketsEarned,
    };
  })));
}
await browser.close();
