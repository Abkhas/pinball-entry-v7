// gameflow.js — the life of a ball: serve it, start the game, end the ball
import { BALLS_PER_GAME, LANE_DIVIDER_X, TICKET_VALUE } from './constants.js';
import { makeBall, stepBall, pushTrail } from './physics.js';
import { collideBall } from './collisions.js';
import { tryCaptureRail, updateRail, tryLaneExit } from './rails.js';
import { checkDrain, removeBall } from './drain.js';
import { trySkillShot } from './plunger.js';
import { makeGame } from './state.js';
import { armBallSave } from './ballsave.js';
import { resetMultiplier, registerAimedHit, registerWhiff, fmt, logScore, addPopup } from './scoring.js';
import { computeBonus, startBonusCount, rankOnTable, BONUS_PER_TICKET } from './bonus.js';
import { bankClockMult } from './bank-timer.js';
import { resetBank, resetRollovers, resetStars } from './targets.js';
import { resetBooths, lightNextBooth, completeTour } from './booths.js';
import { clearCrown, resumeCrown } from './crown.js';
import { resetGrandCrown } from './grand-crown.js';
import { makeCandyCart } from './candy.js';
import { makeDunkTank } from './dunk.js';
import { makeHurryUp } from './hurryup.js';
import { makeMystery, resetMysteryForBall } from './mystery.js';
import { makeRival, postRival } from './rival.js';
import { makeTrade } from './trade.js';
import { makeEncore } from './encore.js';
import { makeBuyBack, canArmBuyBack, armBuyBack } from './buyback.js';
import { resetSkillTiers } from './skillshot.js';
import { inPlungerLane } from './table.js';
import { stageBall, PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';
import { sfx } from './audio.js';

export const BALL_COUNT = BALLS_PER_GAME;
export const STILL_LIMIT_S = 1.2;
export const STILL_SPEED = 40;
export const SEARCH_KICK_X = 380;
export const SEARCH_KICK_Y = 260;
export const WEDGE_KICK_X = 320;
export const WEDGE_KICK_Y = -420;

export function serveBall(game, announce) {
  const b = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  game.balls = [b];
  stageBall(game.plunger);
  armBallSave(game.ballSave, performance.now());
  resumeCrown(game);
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
  game.tour.toursCompleted = 0;
  game.tour.tourBonusEarned = 0;
  resetBooths(game.tour);
  game.candy = makeCandyCart(); // a new game restarts the prize lamp at 10,000
  game.dunk = makeDunkTank(); // a new game seats the clown dry, the ladder at 25,000
  game.hurryup = makeHurryUp(); // a new game closes any HURRY-UP window
  game.mystery = makeMystery(); // a new game restarts the ? target's ladder at 50,000
  game.rival = makeRival(); // a new game posts the opening rival at 600,000
  game.trade = makeTrade(); // a new game restarts the TRADE rate at x2
  game.encore = makeEncore(); // a new game starts the ENCORE ladder dark
  game.buyback = makeBuyBack(); // a new game starts the BUY-BACK count dark
  game.scoring.tradeMult = 1; // a new game clears any locked TRADE rate
  game.scoring.tradeEarned = 0; // and its earnings
  game.extraBalls = 0;
  game.skill.earned = 0;
  resetSkillTiers(game.skill);
  clearCrown(game.crown);
  resetGrandCrown(game.grandCrown);
  serveBall(game, announce);
}

// The ball is gone: reset the multiplier, count the bonus down on screen,
// and let the bonus module hand back to the next ball when it finishes.
// The drain banks the unbanked tickets at the BANK CLOCK's live rate, so
// the ticket leg of the bonus pays the clock's multiplier, logged as its
// own receipt event with the multiplier in the name.
export function endBall(game) {
  resetMultiplier(game.scoring);
  const bt = game.bankTimer;
  const n = game.modes.ticketsEarned;
  const mult = n > 0 ? bankClockMult(bt) : 1;
  if (n > 0) {
    bt.banked = { base: n * TICKET_VALUE, mult, paid: n * TICKET_VALUE * mult };
    bt.leftS = 0; // the pot is spent — it holds at the floor until a new ticket re-arms it
  }
  const bonus = computeBonus(game.scoring, game.modes, mult);
  game.phase = 'bonus';
  startBonusCount(game.bonus, bonus.total);
  game.scoring.score += bonus.total;
  if (n > 0) logScore(`BANK CLOCK x${mult}`, bonus.tickets * game.scoring.multiplier, game.scoring.score);
  logScore('bonus', bonus.total, game.scoring.score);
  game.bonus.pendingNext = true;
}

// After the bonus countdown: the next ball, or game over. An EXTRA BALL
// banked from the CANDY CART plays after ball 3.
export function nextBallOrGameOver(game, announce) {
  if (game.ballNumber >= BALL_COUNT + game.extraBalls) {
    game.phase = 'gameover';
    game.bonus.finalRank = rankOnTable(game.scoring.score);
    game.bonus.newHigh = game.bonus.finalRank > 0 && game.bonus.finalRank <= 3;
    if (announce) announce(`Game over — final score ${fmt(game.scoring.score)}`);
    return;
  }
  game.ballNumber += 1;
  game.phase = 'playing';
  resetBank(game.bank);
  game.bank.completions = 0; // a new ball starts the bank count dark
  game.buyback.armed = false; // a new ball carries a fresh rescue, once per ball
  game.buyback.leftS = 0;
  game.buyback.pendingDrain = false;
  game.buyback.usedThisBall = false;
  postRival(game); // a new ball posts a fresh rival, at your score + 300,000 or the roster base
  resetRollovers(game.table.rollovers);
  resetStars(game.stars);
  resetMysteryForBall(game.mystery); // a new ball starts the IN lamps dark
  resetBooths(game.tour);
  resetSkillTiers(game.skill);
  game.coasterRamp = 5000; // a new ball starts the ramp climb at the bottom
  serveBall(game, announce);
}

// Reset the whole table for a fresh game after game over: the conductor
// replaces the live game's fields with a fresh state.
export function freshGameInto(game) {
  const fresh = makeGame();
  Object.assign(game, fresh);
}

// Ball recovery, run once per ball per tick: a still ball gets a nudge
// toward the nearest flipper tip (ball search), and a failed launch
// re-stages on the plunger so the player can launch again.
export function tickBallRecovery(game, b, dt) {
  if (b.rail) return;
  // The pivot wedge: a ball at rest BESIDE a flipper pivot, on the inlane
  // guide, is not a cradle (a cradled ball sits on top of the flipper).
  // Flipper taps keep batting a wedged ball back and forth, so this timer
  // counts time spent in the wedge zone and fires after a few seconds.
  const inWedge = (b.x < game.flippers.left.px - 8 || b.x > game.flippers.right.px + 8)
    && b.y > 1080 && Math.hypot(b.vx, b.vy) < 200 && !inPlungerLane(b);
  if (inWedge) {
    b.wedgeTime = (b.wedgeTime || 0) + dt;
    if (b.wedgeTime > 2.5) {
      b.wedgeTime = 0;
      b.stillTime = 0;
      // Up and toward the middle, over the flipper — a down-right kick
      // lands the ball back on the flipper and it wedges again.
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
    // Brief motion — a flipper tap clipping a wedged ball — only shaves the
    // timer down instead of resetting it, so the search still fires.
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

// Pay out a skill-shot tier: light its lane lamp, count the aimed hit,
// and on the top tier light the next booth on the tour.
function applySkillTier(game, b, { tier, prize }) {
  const sk = game.skill;
  sk.tiersLit[tier.id] = true;
  sk.earned += prize;
  game.scoring.score += prize;
  logScore(`SKILL_${tier.id.toUpperCase()}`, prize, game.scoring.score);
  addPopup(game.scoring, b.x, b.y - 30, `${tier.name} SKILL SHOT +${fmt(prize)}`);
  registerAimedHit(game.scoring);
  sfx.skillshot();
  if (tier.booth) {
    const res = lightNextBooth(game.tour);
    if (res) {
      addPopup(game.scoring, res.booth.x + 23, res.booth.y - 10, `${res.booth.name} LIT!`);
      if (res.tourComplete) completeTour(game, res.bonus);
    }
  }
}

// One tick for one live ball: ride a captured rail, or step the physics
// with the collision tests, catch a ramp, pay a skill shot, leave the lane,
// and handle the drain. Returns true when the ball ended the ball.
export function tickBall(game, b, dt, announce) {
  if (b.rail) {
    updateRail(game, b, dt);
    return false;
  }
  const prevY = b.y;
  stepBall(b, dt, (ball) => collideBall(game, ball));
  // Whiff: the ball came back down to the flippers from up-table without
  // hitting anything since it last left them. The streak breaks and the
  // ladder steps down one rung.
  if (b.y < 950) b.upHigh = true;
  if (prevY <= 1040 && b.y > 1040 && b.upHigh && !inPlungerLane(b)
    && game.scoring.hitsSinceFlipper === 0) {
    b.upHigh = false;
    if (registerWhiff(game.scoring)) {
      addPopup(game.scoring, b.x, b.y - 30, `WHIFF — MULTIPLIER x${game.scoring.multiplier}`);
    }
  }
  if (prevY >= 1040 && b.y < 1040) {
    // The ball left the flipper zone upward: the aimed-hit count restarts.
    game.scoring.hitsSinceFlipper = 0;
  }
  tryCaptureRail(game, b);
  const skillRes = trySkillShot(game, b);
  if (skillRes) applySkillTier(game, b, skillRes);
  tryLaneExit(game, b);
  const drain = checkDrain(game, b);
  if (drain === 'saved') {
    // ENCORE re-serves a fresh ball; the saved ball is replaced.
    serveBall(game, announce);
    return false;
  }
  if (drain === 'drained') {
    // BUY-BACK: the last ball's drain opens the rescue window instead of
    // ending the ball — the ball is held, the 3 seconds run, and B brings
    // the same ball back with the stake still standing. A drain the rescue
    // cannot answer ends the ball the old way.
    if (canArmBuyBack(game)) {
      armBuyBack(game, b);
      return false;
    }
    if (removeBall(game, b)) {
      endBall(game);
      return true;
    }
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
