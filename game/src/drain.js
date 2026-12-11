// drain.js — the bottom of the table. A ball past the drain line is either
import { inPlungerLane } from './table.js';
import { clearGrandMidway } from './grandmidway.js';
import { clearChampion } from './champion.js';
import { clearGrandCrown } from './grand-crown.js';
import { pauseCrownOnDrain } from './crown.js';
import { addPopup } from './scoring.js';
import { sfx } from './audio.js';

export function checkDrain(game, b) {
  if (b.y < game.table.drainY || inPlungerLane(b)) return false;
  const now = performance.now();
  if (game.ballSave.saveActive && now < game.ballSave.saveUntil) {
    game.stats.ballsSaved += 1;
    game.ballSave.saveActive = false;
    addPopup(game.scoring, 480, 1150, 'ENCORE — BALL SAVED!');
    sfx.ballsave();
    return 'saved';
  }
  return 'drained';
}

// The drain ends the ball only when no ball is left live — a drain in
// multiball just costs that ball, while the last ball's drain ends the
// ball, banks the tickets and posts the next ball. BUY-BACK only ever
// answers the last ball's drain.
export function drainEndsBall(game) {
  return game.balls.length === 1;
}

export function removeBall(game, b) {
  game.balls = game.balls.filter((x) => x !== b);
  sfx.drain();
  if (game.balls.length === 0) {
    if (game.modes.multiball) game.modes.multiball = false;
    if (game.grandMidway) clearGrandMidway(game.grandMidway);
    if (game.champion) clearChampion(game.champion);
    if (game.grandCrown) clearGrandCrown(game);
    if (game.crown) pauseCrownOnDrain(game);
    return true;
  }
  return false;
}
