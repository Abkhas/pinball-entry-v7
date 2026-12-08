// flippers.js — the two main flippers. A snap is a fast up-stroke with a slower
// return, and the ball is struck by a swept capsule, never teleported.
import { BALL_RADIUS } from './constants.js';

export const FLIPPER_LENGTH = 96;
export const FLIPPER_RADIUS = 13;
export const SNAP_TIME = 0.055; // seconds up: the snap
export const RETURN_TIME = 0.16; // seconds down: the lazy return
export const REST_ANGLE_DEG = 32; // down toward the drain
export const UP_ANGLE_DEG = 27; // up from horizontal

const D2R = Math.PI / 180;

export class Flipper {
  constructor(side) {
    // side: 'left' pivot on the left, tip pointing right; 'right' mirrored.
    this.side = side;
    this.px = side === 'left' ? 336 : 624;
    this.py = 1128;
    this.length = FLIPPER_LENGTH;
    this.radius = FLIPPER_RADIUS;
    this.restAngle = (side === 'left' ? REST_ANGLE_DEG : 180 - REST_ANGLE_DEG) * D2R;
    this.upAngle = (side === 'left' ? -UP_ANGLE_DEG : 180 + UP_ANGLE_DEG) * D2R;
    this.angle = this.restAngle;
    this.angularVel = 0;
    this.held = false;
    this.snapFlash = 0; // frames of impact glow after a snap
  }

  tip() {
    return {
      x: this.px + Math.cos(this.angle) * this.length,
      y: this.py + Math.sin(this.angle) * this.length,
    };
  }

  // snap(): start the fast up-stroke. Called on key/click down.
  snap() {
    this.held = true;
    this.snapFlash = 6;
  }

  release() {
    this.held = false;
  }

  update(dt) {
    const target = this.held ? this.upAngle : this.restAngle;
    const span = Math.abs(this.upAngle - this.restAngle);
    const speed = span / (this.held ? SNAP_TIME : RETURN_TIME);
    const prev = this.angle;
    if (Math.abs(target - this.angle) <= speed * dt) {
      this.angle = target;
    } else {
      this.angle += Math.sign(target - this.angle) * speed * dt;
    }
    this.angularVel = (this.angle - prev) / Math.max(dt, 1e-6);
    if (this.snapFlash > 0) this.snapFlash--;
  }

  // Is the ball cradled on this flipper (resting near the base, slow)?
  cradles(ball) {
    if (!this.held) return false;
    const d = Math.hypot(ball.x - this.px, ball.y - this.py);
    return d < this.length * 0.75 && Math.hypot(ball.vx, ball.vy) < 260;
  }
}

export function makeFlippers() {
  return { left: new Flipper('left'), right: new Flipper('right') };
}
