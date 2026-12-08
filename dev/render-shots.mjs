// render-shots.mjs — render the four staged screenshots from the LIVE game
// with Playwright Chromium. Serves the repo over HTTP, loads each ?shot=
// staged state, waits for the frozen frame to paint, and captures the canvas
// as JPEG into screenshots/. Exits non-zero on any page error.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const BASE = process.env.MIDWAY_URL || 'http://localhost:8123/game/index.html';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const SHOTS = [
  ['cover', '01-cover.jpg'],
  ['aim', '02-aim.jpg'],
  ['proof', '03-proof.jpg'],
  ['grandprize', '04-grandprize.jpg'],
];

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1280 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

for (const [shot, file] of SHOTS) {
  await page.goto(`${BASE}?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => {
    const g = window.__midway;
    return g ? { score: g.scoring.score, ball: g.ballNumber, phase: g.phase, balls: g.balls.length } : null;
  });
  console.log(shot, JSON.stringify(state));
  const canvas = page.locator('#game');
  await canvas.screenshot({ path: `screenshots/${file}`, type: 'jpeg', quality: 88 });
  console.log(`wrote screenshots/${file}`);
}
await browser.close();
if (errors.length) {
  console.error('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('render-shots: OK, no page errors');
