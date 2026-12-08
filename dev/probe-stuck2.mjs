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
    still: b.stillTime ? +b.stillTime.toFixed(2) : 0, rail: !!b.rail, score: g.scoring.score,
    ball: g.ballNumber, staged: g.plunger.ballStaged, phase: g.phase } : { balls: 0, score: g.scoring.score, phase: g.phase };
});
let lastScore = -1, frozen = 0;
for (let i = 0; i < 120; i++) {
  const s = await snap();
  if (s.phase === 'gameover') { console.log('GAMEOVER', JSON.stringify(s)); break; }
  if (s.staged) {
    await page.keyboard.down('Space');
    await page.waitForTimeout(700);
    await page.keyboard.up('Space');
    console.log(`t+${i + 1}s LAUNCH ball ${s.ball}`);
  } else {
    const key = i % 2 === 0 ? 'KeyZ' : 'Slash';
    await page.keyboard.down(key);
    await page.waitForTimeout(130);
    await page.keyboard.up(key);
  }
  await page.waitForTimeout(870);
  const s2 = await snap();
  if (s2.score === lastScore) frozen++; else frozen = 0;
  lastScore = s2.score;
  if (i % 5 === 4 || frozen > 10) console.log(`t+${i + 1}s:`, JSON.stringify(s2), `frozen=${frozen}`);
  if (frozen > 25) { console.log('FROZEN BALL CONFIRMED at', JSON.stringify(s2)); await page.screenshot({ path: 'dev/stuck-ball.jpg', type: 'jpeg', quality: 85 }); break; }
}
await browser.close();
