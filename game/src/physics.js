// physics.js — ball physics: fixed-timestep, sub-stepped, circles vs segments,
// circles vs circles, and swept rotating flipper capsules. A ball with real weight.
import { GRAVITY, RESTITUTION, BALL_RADIUS, SUBSTEPS, FIXED_DT, MAX_BALL_SPEED, AIR_DRAG } from './constants.js';

export const GRAVITY_PX = GRAVITY;
export const RESTITUTION_COEF = RESTITUTION;
export const SUBSTEP_COUNT = SUBSTEPS;
export const FIXED_TIMESTEP = FIXED_DT;

// A ball: position, velocity, radius, trail history, and which rail (ramp) it rides.
export function makeBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL_RADIUS,
    trail: [], // {x, y, a} ghost positions for the motion trail
    rail: null, // {path, t, speed} while riding a ramp rail
    railT: 0,
    alive: true,
    shadowLift: 0, // extra shadow offset while on a ramp
    id: Math.random().toString(36).slice(2, 8),
  };
}

export function clampSpeed(b) {
  const s = Math.hypot(b.vx, b.vy);
  if (s > MAX_BALL_SPEED) {
    b.vx = (b.vx / s) * MAX_BALL_SPEED;
    b.vy = (b.vy / s) * MAX_BALL_SPEED;
  }
}

// Circle vs line segment. Pushes the ball out and reflects velocity with restitution.
// Returns true when a collision happened.
export function collideSegment(b, ax, ay, bx, by, rest = RESTITUTION) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((b.x - ax) * dx + (b.y - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  let nx = b.x - cx;
  let ny = b.y - cy;
  let dist = Math.hypot(nx, ny);
  if (dist >= b.r || dist === 0) return false;
  nx /= dist;
  ny /= dist;
  b.x = cx + nx * b.r;
  b.y = cy + ny * b.r;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    b.vx -= (1 + rest) * vn * nx;
    b.vy -= (1 + rest) * vn * ny;
  }
  return true;
}

// Circle vs circle (posts, bumper cores, rollover buttons).
export function collideCircle(b, cx, cy, cr, rest = RESTITUTION) {
  let nx = b.x - cx;
  let ny = b.y - cy;
  const dist = Math.hypot(nx, ny);
  const min = b.r + cr;
  if (dist >= min || dist === 0) return false;
  nx /= dist;
  ny /= dist;
  b.x = cx + nx * min;
  b.y = cy + ny * min;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    b.vx -= (1 + rest) * vn * nx;
    b.vy -= (1 + rest) * vn * ny;
  }
  return true;
}

// Flipper capsule: a rotating segment with a radius. The tip moves fast, so the
// ball is pushed by the capsule's angular velocity — the flipper PUSHES the ball,
// it never teleports it. `fl` has pivot (px,py), length, angle, angularVel.
export function collideFlipper(b, fl) {
  const tipX = fl.px + Math.cos(fl.angle) * fl.length;
  const tipY = fl.py + Math.sin(fl.angle) * fl.length;
  const dx = tipX - fl.px;
  const dy = tipY - fl.py;
  const len2 = dx * dx + dy * dy;
  let t = ((b.x - fl.px) * dx + (b.y - fl.py) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = fl.px + dx * t;
  const cy = fl.py + dy * t;
  let nx = b.x - cx;
  let ny = b.y - cy;
  const dist = Math.hypot(nx, ny);
  const min = b.r + fl.radius;
  if (dist >= min || dist === 0) return false;
  nx /= dist;
  ny /= dist;
  b.x = cx + nx * min;
  b.y = cy + ny * min;
  // Surface velocity of the capsule at the contact point (rotation only).
  const rx = cx - fl.px;
  const ry = cy - fl.py;
  const svx = -fl.angularVel * ry;
  const svy = fl.angularVel * rx;
  const rvx = b.vx - svx;
  const rvy = b.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    b.vx -= (1 + RESTITUTION) * vn * nx;
    b.vy -= (1 + RESTITUTION) * vn * ny;
    // Add a share of the flipper's own motion so a snap really launches the ball.
    b.vx += svx * 0.35;
    b.vy += svy * 0.35;
  }
  return true;
}

// One fixed physics step, sub-stepped so a fast ball never tunnels a flipper.
export function stepBall(b, dt, collide) {
  if (b.rail) return; // rails move the ball themselves
  const sub = dt / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i++) {
    b.vy += GRAVITY * sub;
    const drag = 1 - AIR_DRAG * sub;
    b.vx *= drag;
    b.vy *= drag;
    clampSpeed(b);
    b.x += b.vx * sub;
    b.y += b.vy * sub;
    collide(b);
  }
}

// Record a trail point each frame; the renderer fades the last three.
export function pushTrail(b) {
  b.trail.unshift({ x: b.x, y: b.y });
  if (b.trail.length > 9) b.trail.pop();
}
