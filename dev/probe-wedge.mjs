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
    wedge: b.wedgeTime ? +b.wedgeTime.toFixed(2) : 0, still: b.stillTime ? +b.stillTime.toFixed(2) : 0,
    score: g.scoring.score, ball: g.ballNumber, staged: g.plunger.ballStaged, phase: g.phase,
    popups: g.scoring.popups.map((p) => p.text) } : { balls: 0, phase: g.phase };
});
for (let i = 0; i < 130; i++) {
  const s = await snap();
  if (s.phase === 'gameover') { console.log('GAMEOVER', JSON.stringify(s)); break; }
  if (s.staged) {
    await page.keyboard.down('Space');
    await page.waitForTimeout(700);
    await page.keyboard.up('Space');
  } else {
    const key = i % 2 === 0 ? 'KeyZ' : 'Slash';
    await page.keyboard.down(key);
    await page.waitForTimeout(130);
    await page.keyboard.up(key);
  }
  await page.waitForTimeout(870);
  const s2 = await snap();
  console.log(`t+${i + 1}s:`, JSON.stringify(s2));
  if (s2.ball > 1 || s2.phase === 'gameover') { console.log('BALL ADVANCED'); break; }
}
await browser.close();
