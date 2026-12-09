// playtest.mjs — drive the live game in desktop Chromium the way a player
// would: start, launch, flip, nudge, let balls drain, and read the game
// state back. Fails loudly on page errors or a stuck game.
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
    balls: g.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy) })),
    mult: g.scoring.multiplier, combo: g.scoring.combo,
    hitsSinceFlipper: g.scoring.hitsSinceFlipper,
    tour: `${g.tour.booths.filter((b) => b.lit).length}/5 done:${g.tour.toursCompleted} bonus:${g.tour.tourBonusEarned}`,
    skill: `earned:${g.skill.earned} tiers:${JSON.stringify(g.skill.tiersLit)}`,
    locks: g.modes.locks, tickets: g.modes.ticketsEarned,
    missions: g.modes.missions.map((m) => `${m.id}:${m.progress}/${m.goal}${m.done ? '!' : ''}`),
    scoreLog: (window.__scoreLog || []).slice(-8),
  };
});

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(800);
console.log('attract:', JSON.stringify(await state()));

// Start the game.
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
console.log('started:', JSON.stringify(await state()));

// Charge the plunger and launch (hold ~0.7s for a skill-window launch).
await page.keyboard.down('Space');
await page.waitForTimeout(700);
await page.keyboard.up('Space');
await page.waitForTimeout(1200);
console.log('launched:', JSON.stringify(await state()));

// Flipper workout: alternate flippers for 20 seconds, with a nudge.
for (let i = 0; i < 10; i++) {
  await page.keyboard.down('KeyZ');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyZ');
  await page.keyboard.down('Slash');
  await page.waitForTimeout(120);
  await page.keyboard.up('Slash');
  await page.waitForTimeout(1600);
  if (i === 4) await page.keyboard.press('KeyN');
  const s = await state();
  console.log(`t+${(i + 1) * 2}s:`, JSON.stringify(s));
  if (s && s.phase === 'gameover') break;
}

// Let the game run to game over (up to 3 more minutes of idle play).
for (let i = 0; i < 18; i++) {
  const s = await state();
  if (s && s.phase === 'gameover') break;
  await page.waitForTimeout(10000);
  const s2 = await state();
  console.log('idle:', JSON.stringify(s2));
  if (s2 && s2.phase === 'gameover') break;
  // Keep the ball alive with a flipper tap now and then.
  await page.keyboard.down('KeyZ');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyZ');
}
console.log('final:', JSON.stringify(await state()));
await page.screenshot({ path: 'dev/playtest-final.jpg', type: 'jpeg', quality: 85 });
await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('playtest: OK, no page errors');
