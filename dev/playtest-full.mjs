// playtest-full.mjs — play the live game to game over: launch every staged
// ball, flip on a rhythm, nudge occasionally, and report the score log and
// final state. Exits non-zero on page errors or if the game never ends.
import { chromium } from 'playwright-core';

const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/game/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const state = () => page.evaluate(() => {
  const g = window.__midway;
  if (!g) return null;
  return {
    phase: g.phase, score: g.scoring.score, ball: g.ballNumber,
    staged: g.plunger.ballStaged, balls: g.balls.length,
    mult: g.scoring.multiplier, locks: g.modes.locks, tickets: g.modes.ticketsEarned,
    missions: g.modes.missions.map((m) => `${m.id}:${m.progress}/${m.goal}${m.done ? '!' : ''}`),
    multiball: g.modes.multiball, jackpotLit: g.modes.jackpotLit,
    log: (window.__scoreLog || []).slice(-12),
  };
});

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(700);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);

let lastScore = 0;
let stuckTicks = 0;
for (let tick = 0; tick < 150; tick++) {
  const s = await state();
  if (!s) throw new Error('no game state');
  if (s.phase === 'gameover') {
    console.log(`gameover at tick ${tick}:`, JSON.stringify(s));
    break;
  }
  if (s.phase === 'attract') {
    await page.keyboard.press('Enter');
  } else if (s.phase === 'playing' && s.staged && s.balls > 0) {
    // Launch: hold Space ~0.7s for a skill-window launch.
    await page.keyboard.down('Space');
    await page.waitForTimeout(700);
    await page.keyboard.up('Space');
  } else if (s.phase === 'playing') {
    // Flip on a rhythm so the ball stays up; nudge once in a while.
    const key = tick % 2 === 0 ? 'KeyZ' : 'Slash';
    await page.keyboard.down(key);
    await page.waitForTimeout(130);
    await page.keyboard.up(key);
    if (tick % 25 === 24) await page.keyboard.press('KeyN');
  }
  await page.waitForTimeout(900);
  const s2 = await state();
  if (s2 && s2.score === lastScore && s2.phase === 'playing' && !s2.staged) stuckTicks++;
  else stuckTicks = 0;
  if (s2) lastScore = s2.score;
  if (tick % 10 === 9) console.log(`tick ${tick}:`, JSON.stringify(s2));
  if (stuckTicks > 40) { console.log('STUCK: score frozen 40 ticks with a live ball'); break; }
}
const final = await state();
console.log('final:', JSON.stringify(final));
await page.screenshot({ path: 'dev/playtest-full-final.jpg', type: 'jpeg', quality: 85 });
await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
if (!final || final.phase !== 'gameover') {
  console.error('playtest-full: game did not reach game over');
  process.exit(1);
}
console.log('playtest-full: OK, reached game over, no page errors');
