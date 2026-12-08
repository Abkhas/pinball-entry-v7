// plunger.js — the launch lane and the skill shot. Hold to charge, release to
// launch; a precise launch lands the ball in the lit skill-shot band at the top
// and pays SKILL SHOT 25,000. Launch is control, never random.
import { SKILL_SHOT_VALUE, LANE_DIVIDER_X, TABLE_RIGHT } from './constants.js';
import { addPopup, fmt, logScore } from './scoring.js';
import { sfx } from './audio.js';

export const SKILL_SHOT_PRIZE = SKILL_SHOT_VALUE;
export const PLUNGER_X = (LANE_DIVIDER_X + TABLE_RIGHT) / 2;
export const PLUNGER_REST_Y = 1120;
export const LAUNCH_MIN_SPEED = 700;
export const LAUNCH_MAX_SPEED = 2150;

export function makePlunger() {
  return {
    charging: false,
    power: 0, // 0..1
    powerDir: 1,
    ballStaged: true, // a ball sits on the plunger, ready to launch
    skillBandLit: true,
    skillShotPaid: false,
  };
}

export function startCharge(pl) {
  if (!pl.ballStaged) return;
  pl.charging = true;
  pl.power = 0;
  pl.powerDir = 1;
}

export function tickPlunger(pl, dt) {
  if (!pl.charging) return;
  // The power meter oscillates: timing the release is the skill.
  pl.power += pl.powerDir * dt * 1.6;
  if (pl.power >= 1) { pl.power = 1; pl.powerDir = -1; }
  if (pl.power <= 0) { pl.power = 0; pl.powerDir = 1; }
}

// Release the plunger: launch the ball up the lane. Returns the launch speed.
export function releasePlunger(pl, ball) {
  if (!pl.ballStaged || !pl.charging) return 0;
  pl.charging = false;
  const speed = LAUNCH_MIN_SPEED + (LAUNCH_MAX_SPEED - LAUNCH_MIN_SPEED) * pl.power;
  ball.x = PLUNGER_X;
  ball.y = PLUNGER_REST_Y;
  ball.vx = 0;
  ball.vy = -speed;
  pl.ballStaged = false;
  pl.skillShotPaid = false;
  return speed;
}

// The skill-shot band: a launch in the goldilocks window (power 0.62..0.78)
// sends the ball around the top and into the lit duck lane. Called when the ball
// first reaches the top of the lane.
export function checkSkillShot(pl, launchSpeed) {
  const power = (launchSpeed - LAUNCH_MIN_SPEED) / (LAUNCH_MAX_SPEED - LAUNCH_MIN_SPEED);
  if (pl.skillBandLit && !pl.skillShotPaid && power >= 0.62 && power <= 0.78) {
    pl.skillShotPaid = true;
    return SKILL_SHOT_PRIZE;
  }
  return 0;
}

export function stageBall(pl) {
  pl.ballStaged = true;
  pl.power = 0;
  pl.charging = false;
}

// The skill-shot check, run once per ball per tick from the conductor: the
// launched ball reaching the top of the lane pays if the launch was in the
// goldilocks window. The launch speed is spent after one check.
export function trySkillShot(game, b) {
  if (game.launchSpeed <= 0 || b.y >= 330 || b.x <= LANE_DIVIDER_X) return;
  const prize = checkSkillShot(game.plunger, game.launchSpeed);
  game.launchSpeed = 0;
  if (prize > 0) {
    game.scoring.score += prize;
    logScore('SKILL_SHOT', prize, game.scoring.score);
    addPopup(game.scoring, b.x, b.y - 30, `SKILL SHOT +${fmt(prize)}`);
    sfx.ticket();
  }
}
