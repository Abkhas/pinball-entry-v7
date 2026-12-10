// plunger.js — the launch lane and the skill shot. Hold to charge, release to
import { SKILL_SHOT_VALUE, LANE_DIVIDER_X, TABLE_RIGHT } from './constants.js';
import { tierForPower } from './skillshot.js';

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
    skillShotPaid: false, // one tier prize per launch, never farmed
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
  pl.power += pl.powerDir * dt * 1.6;
  if (pl.power >= 1) { pl.power = 1; pl.powerDir = -1; }
  if (pl.power <= 0) { pl.power = 0; pl.powerDir = 1; }
}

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
  pl.power = 0;
  return speed;
}

export function stageBall(pl) {
  pl.ballStaged = true;
  pl.power = 0;
  pl.charging = false;
}

export function trySkillShot(game, b) {
  if (game.launchSpeed <= 0 || b.y >= 330 || b.x <= LANE_DIVIDER_X) return null;
  const pl = game.plunger;
  const power = (game.launchSpeed - LAUNCH_MIN_SPEED) / (LAUNCH_MAX_SPEED - LAUNCH_MIN_SPEED);
  game.launchSpeed = 0;
  if (pl.skillShotPaid) return null;
  const tier = tierForPower(power);
  if (!tier) return null;
  pl.skillShotPaid = true;
  return { tier, prize: tier.value };
}
