// gameflow.js — the life of a ball: serve it, start the game, end the ball
// with its bonus countdown, and move to the next ball or game over. One job:
// the ball lifecycle. The conductor calls these at the right moments; the
// drain module reports the drain, the bonus module counts the bonus down.
import { BALLS_PER_GAME, LANE_DIVIDER_X } from './constants.js';
import { makeBall, stepBall, pushTrail } from './physics.js';
import { collideBall } from './collisions.js';
import { tryCaptureRail, updateRail, tryLaneExit } from './rails.js';
import { checkDrain, removeBall } from './drain.js';
import { trySkillShot } from './plunger.js';
import { makeGame } from './state.js';
import { armBallSave } from './ballsave.js';
import { resetMultiplier, fmt, logScore, addPopup } from './scoring.js';
import { computeBonus, startBonusCount, rankOnTable } from './bonus.js';
import { resetBank, resetRollovers } from './targets.js';
import { inPlungerLane } from './table.js';
import { stageBall, PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';

export const BALL_COUNT = BALLS_PER_GAME;
export const STILL_LIMIT_S = 1.2;
export const STILL_SPEED = 40;
export const SEARCH_KICK_X = 380;
export const SEARCH_KICK_Y = 260;
export const WEDGE_KICK_X = 320;
export const WEDGE_KICK_Y = -420;

// Put a fresh ball on the plunger and arm the ENCORE save.
export function serveBall(game, announce) {
  const b = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  game.balls = [b];
  stageBall(game.plunger);
  armBallSave(game.ballSave, performance.now());
  game.stats.ballStartT = game.time;
  if (announce) announce(`Ball ${game.ballNumber} of 3 — hold SPACE to launch`);
}

// A new game from the attract screen or after game over.
export function startGame(game, announce) {
  game.phase = 'playing';
  game.ballNumber = 1;
  game.scoring.score = 0;
  game.scoring.multiplier = 2;
  game.stats = { longestBallS: 0, ballsSaved: 0, bestCombo: 0, ballStartT: 0, ferrisHits: 0, coasterHits: 0, rampHits: 0, shotsFired: 0 };
  serveBall(game, announce);
}

// The ball is gone: reset the multiplier, count the bonus down on screen,
// and let the bonus module hand back to the next ball when it finishes.
export function endBall(game) {
  resetMultiplier(game.scoring);
  const bonus = computeBonus(game.scoring, game.modes);
  game.phase = 'bonus';
  startBonusCount(game.bonus, bonus.total);
  game.scoring.score += bonus.total;
  logScore('bonus', bonus.total, game.scoring.score);
  game.bonus.pendingNext = true;
}

// After the bonus countdown: the next ball, or game over with a rank.
export function nextBallOrGameOver(game, announce) {
  if (game.ballNumber >= BALL_COUNT) {
    game.phase = 'gameover';
    game.bonus.finalRank = rankOnTable(game.scoring.score);
    game.bonus.newHigh = game.bonus.finalRank > 0 && game.bonus.finalRank <= 3;
    if (announce) announce(`Game over — final score ${fmt(game.scoring.score)}`);
    return;
  }
  game.ballNumber += 1;
  game.phase = 'playing';
  resetBank(game.bank);
  resetRollovers(game.table.rollovers);
  serveBall(game, announce);
}

// Reset the whole table for a fresh game after game over. The conductor
// replaces the live game's fields with a fresh state, keeping the same object
// the renderer and input already hold.
export function freshGameInto(game) {
  const fresh = makeGame();
  Object.assign(game, fresh);
}

// Ball recovery, run once per ball per tick:
//  - Ball search: a ball that sits still in play — not on the plunger, not
//    cradled mid-flipper on a held flipper — gets a nudge toward the nearest
//    flipper tip. (A ball beside a pivot is a wedge, never a cradle.)
//  - A failed launch settles back in the lane: re-stage it on the plunger
//    so the player can launch again instead of staring at a dead ball.
export function tickBallRecovery(game, b, dt) {
  if (b.rail) return;
  // The pivot wedge: a ball that comes to rest BESIDE a flipper pivot, on
  // the inlane guide — left of the left pivot, right of the right pivot —
  // is not a cradle (a cradled ball sits on top of the flipper, between
  // pivot and tip). Flipper taps keep batting a wedged ball back and forth,
  // so the plain still-timer never fills; this timer counts time spent in
  // the wedge zone instead and fires after a few seconds of it.
  const inWedge = (b.x < game.flippers.left.px - 8 || b.x > game.flippers.right.px + 8)
    && b.y > 1080 && Math.hypot(b.vx, b.vy) < 200 && !inPlungerLane(b);
  if (inWedge) {
    b.wedgeTime = (b.wedgeTime || 0) + dt;
    if (b.wedgeTime > 2.5) {
      b.wedgeTime = 0;
      b.stillTime = 0;
      // Up and toward the middle, over the flipper — not down onto it:
      // a down-right kick lands the ball back on the flipper and it rolls
      // straight into the wedge again.
      b.vx = (b.x < 480 ? 1 : -1) * WEDGE_KICK_X;
      b.vy = WEDGE_KICK_Y;
      addPopup(game.scoring, b.x, b.y - 20, 'BALL SEARCH');
      return;
    }
  } else {
    b.wedgeTime = Math.max(0, (b.wedgeTime || 0) - dt);
  }
  const speed = Math.hypot(b.vx, b.vy);
  const nearPivot = Math.hypot(b.x - game.flippers.left.px, b.y - game.flippers.left.py) < 34
    || Math.hypot(b.x - game.flippers.right.px, b.y - game.flippers.right.py) < 34;
  const cradled = !nearPivot && ((game.flippers.left.held && game.flippers.left.cradles(b))
    || (game.flippers.right.held && game.flippers.right.cradles(b)));
  if (speed < STILL_SPEED && !inPlungerLane(b) && !cradled) {
    b.stillTime = (b.stillTime || 0) + dt;
    if (b.stillTime > STILL_LIMIT_S) {
      b.stillTime = 0;
      b.vx = (b.x < 480 ? 1 : -1) * SEARCH_KICK_X;
      b.vy = SEARCH_KICK_Y;
      addPopup(game.scoring, b.x, b.y - 20, 'BALL SEARCH');
    }
  } else {
    // Brief motion — a flipper tap clipping a ball wedged beside a pivot —
    // only shaves the timer down instead of resetting it, so the search
    // still fires after a few seconds of tapping on a stuck ball.
    b.stillTime = Math.max(0, (b.stillTime || 0) - dt * 2);
  }
  if (!game.plunger.ballStaged && b.x > LANE_DIVIDER_X && b.y > 1050 && Math.hypot(b.vx, b.vy) < STILL_SPEED) {
    b.x = PLUNGER_X;
    b.y = PLUNGER_REST_Y;
    b.vx = 0;
    b.vy = 0;
    stageBall(game.plunger);
    addPopup(game.scoring, 880, 1080, 'LAUNCH AGAIN');
  }
}

// One tick for one live ball: ride a captured rail, or step the physics
// with the collision tests, catch a ramp, pay a skill shot, leave the lane,
// and handle the drain. Returns true when the ball ended the ball (the
// conductor stops the tick); false when play continues.
export function tickBall(game, b, dt, announce) {
  if (b.rail) {
    updateRail(game, b, dt);
    return false;
  }
  stepBall(b, dt, (ball) => collideBall(game, ball));
  tryCaptureRail(game, b);
  trySkillShot(game, b);
  tryLaneExit(game, b);
  const drain = checkDrain(game, b);
  if (drain === 'saved') {
    // ENCORE re-serves a fresh ball; the saved ball is replaced.
    serveBall(game, announce);
    return false;
  }
  if (drain === 'drained' && removeBall(game, b)) {
    endBall(game);
    return true;
  }
  tickBallRecovery(game, b, dt);
  pushTrail(b);
  return false;
}

// The longest-ball clock: run once per tick from the conductor.
export function tickBallClock(game) {
  const ballTime = game.time - game.stats.ballStartT;
  if (ballTime > game.stats.longestBallS) game.stats.longestBallS = ballTime;
}
