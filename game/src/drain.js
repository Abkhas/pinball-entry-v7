// drain.js — the bottom of the table. A ball past the drain line is either
// rescued by the ENCORE ball save or lost for real. One job: decide a drain
// and take the ball off the table. The conductor owns what happens next
// (re-serve on a save, end-of-ball on a real drain); this module only reports.
import { inPlungerLane } from './table.js';
import { clearGrandMidway } from './grandmidway.js';
import { clearChampion } from './champion.js';
import { clearGrandCrown } from './grand-crown.js';
import { pauseCrownOnDrain } from './crown.js';
import { addPopup } from './scoring.js';
import { sfx } from './audio.js';

// Returns 'saved' when ENCORE rescued the ball, 'drained' when it is lost,
// false when the ball is not past the drain line (or is safe in the lane).
export function checkDrain(game, b) {
  if (b.y < game.table.drainY || inPlungerLane(b)) return false;
  const now = performance.now();
  if (game.ballSave.saveActive && now < game.ballSave.saveUntil) {
    // ENCORE: the ticket booth re-serves the ball.
    game.stats.ballsSaved += 1;
    game.ballSave.saveActive = false;
    addPopup(game.scoring, 480, 1150, 'ENCORE — BALL SAVED!');
    sfx.ballsave();
    return 'saved';
  }
  return 'drained';
}

// Take a ball off the table. Returns true when no ball is left live — the
// conductor then ends the ball.
export function removeBall(game, b) {
  game.balls = game.balls.filter((x) => x !== b);
  sfx.drain();
  if (game.balls.length === 0) {
    if (game.modes.multiball) game.modes.multiball = false;
    if (game.grandMidway) clearGrandMidway(game.grandMidway);
    if (game.champion) clearChampion(game.champion);
    // The grand window belongs to the ball: the drain ends it, and the
    // jewels reset so the climb starts again. The crown's progress below
    // it survives — the crown itself only pauses.
    if (game.grandCrown) clearGrandCrown(game);
    // The crown is the one mode the drain cannot take: it pauses with
    // its seconds left and resumes on the next ball's serve.
    if (game.crown) pauseCrownOnDrain(game);
    return true;
  }
  return false;
}
