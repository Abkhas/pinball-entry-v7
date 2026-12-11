// main.js — the conductor. Boot, the fixed-timestep loop, and the wiring:
import { GAME_W, GAME_H, FIXED_DT } from './constants.js';
import { makeGame } from './state.js';
import { tickCollisionFx } from './collisions.js';
import { nextBallOrGameOver, tickBall, tickBallClock } from './gameflow.js';
import { tickModes, maybeSpawnMultiball } from './modes.js';
import { tickGrandMidway, maybeSpawnGrandMidway } from './grandmidway.js';
import { tickChampion } from './champion.js';
import { tickCrown } from './crown.js';
import { tickGrandCrown } from './grand-crown.js';
import { tickBallSave } from './ballsave.js';
import { tickBonus } from './bonus.js';
import { tickBank, tickRollovers, tickStars } from './targets.js';
import { tickScoring, SCORE_LOG } from './scoring.js';
import { tickSpinnerPaid } from './spinner.js';
import { tickPlunger } from './plunger.js';
import { makeInput, bindInput } from './input.js';
import { bindControls } from './controls.js';
import { drawTable } from './table-art.js';
import { drawBall } from './ball.js';
import { drawFlippers, drawPopups, drawAimGuide } from './pieces.js';
import { drawHud, drawBanner, drawWobble, drawProofScreen, drawGameOver, drawBonusLine, drawAttract } from './hud.js';
import { tickBankTimer } from './bank-timer.js';
import { tickHurryUp, drawHurryUp } from './hurryup.js';
import { drawMystery } from './mystery.js';
import { tickRival, checkRival } from './rival.js';
import { tickTrade } from './trade.js';
import { tickEncore } from './encore.js';
import { checkBounties } from './bounty.js';
import { drawPanels } from './panels.js';
import { tickBuyBack, drawBuyBackLamp, drawBuyBackPrompt } from './buyback.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = GAME_W;
canvas.height = GAME_H;

const game = makeGame();
window.__midway = game; // playtest/debug handle: score, balls, phase, flippers
window.__scoreLog = SCORE_LOG;
const input = makeInput();
bindInput(input, canvas);

const statusEl = document.getElementById('status');
function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}
bindControls(game, input, announce);

// ---- update: one fixed step, each module doing its own job ------------------
function update(dt) {
  game.time += dt;
  const g = game;
  // Flippers follow the input; a fresh press snaps with a sound.
  g.flippers.left.held = input.leftDown;
  g.flippers.right.held = input.rightDown;
  g.flippers.left.update(dt);
  g.flippers.right.update(dt);
  if (input.leftDown && !g.flippers.left.wasDown) sfx.flipper();
  if (input.rightDown && !g.flippers.right.wasDown) sfx.flipper();
  g.flippers.left.wasDown = input.leftDown;
  g.flippers.right.wasDown = input.rightDown;

  tickPlunger(g.plunger, dt);
  tickModes(g.modes, dt);
  tickScoring(g.scoring, dt);
  checkRival(g); // the rival's purse can push the score over a bounty row
  checkBounties(g); // VERA'S BOUNTY: a crossed high-score row pays once, on play score only
  tickCollisionFx(g, dt);
  tickBank(g.bank);
  tickStars(g.stars);
  tickGrandMidway(g.grandMidway);
  tickChampion(g, dt);
  tickEncore(g, dt);
  tickCrown(g, dt);
  tickGrandCrown(g, dt);
  tickRollovers(g.table.rollovers);
  tickBallSave(g.ballSave, performance.now());
  tickSpinnerPaid(g, dt);
  if (g.scoring.combo > g.stats.bestCombo) g.stats.bestCombo = g.scoring.combo;

  if (g.phase === 'bonus') {
    // The bonus countdown line rides the apron while the bonus counts down.
    g.bonusLine = { value: g.bonus.countValue, mult: g.scoring.multiplier };
    tickBonus(g.bonus, dt, () => nextBallOrGameOver(g, announce));
    return;
  }
  g.bonusLine = null;
  if (g.phase !== 'playing') return;

  // The bank pot only cools while a ball is live.
  tickBankTimer(g, dt);
  tickHurryUp(g, dt); // the HURRY-UP window cools while a ball is live
  tickRival(g, dt); // the RIVAL target grows while a ball is live
  tickTrade(g, dt); // the TRADE rate ticks, and a locked window counts down
  // The aim line shows while the plunger charges, from the staged ball
  // toward the skill lanes.
  g.aimGuide = g.plunger.charging && g.balls.length > 0
    ? { x0: g.balls[0].x, y0: g.balls[0].y, x1: 630, y1: 740 }
    : null;
  maybeSpawnMultiball(g);
  maybeSpawnGrandMidway(g);
  for (const b of [...g.balls]) {
    if (tickBall(g, b, dt, announce)) return;
  }
  tickBallClock(g);
  // A spent BUY-BACK window ends the ball the drain was holding.
  tickBuyBack(g, dt);
}

// ---- render: the draw modules, in paint order -------------------------------
function render() {
  ctx.clearRect(0, 0, GAME_W, GAME_H);
  const t = game.frozen ? game.frozenT : game.time;
  drawTable(ctx, game, t);
  drawPanels(ctx, game);
  drawAimGuide(ctx, game.aimGuide);
  drawFlippers(ctx, game.flippers);
  // Each ball trails its own shape, so two balls in multiball read apart.
  game.balls.forEach((b, i) => drawBall(ctx, b, i));
  drawPopups(ctx, game.scoring.popups);
  drawHud(ctx, game);
  drawHurryUp(ctx, game); // the countdown bar and the lit spinner lamp
  drawMystery(ctx, game); // the prize pill, the lit ? target and its ladder pips
  drawBanner(ctx, game);
  drawWobble(ctx, game);
  drawBonusLine(ctx, game);
  drawBuyBackLamp(ctx, game); // the apron lamp, naming the rescue price
  drawBuyBackPrompt(ctx, game); // the drain prompt, while the window is open
  if (game.showProof) drawProofScreen(ctx, game);
  if (game.phase === 'attract' && !game.frozen) drawAttract(ctx, game);
  if (game.phase === 'gameover' && !game.frozen) drawGameOver(ctx, game);
}

// ---- loop: fixed timestep, capped catch-up ----------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    acc += dt;
    let steps = 0;
    while (acc >= FIXED_DT && steps < 8) {
      update(FIXED_DT);
      acc -= FIXED_DT;
      steps++;
    }
    if (steps === 8) acc = 0;
  }
  render();
  requestAnimationFrame(frame);
}
announce('MIDWAY — The Carnival Table. Press ENTER to play.');
requestAnimationFrame(frame);
