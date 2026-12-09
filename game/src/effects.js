// effects.js — the feel layer: ball shadow, motion trail and hit flashes.
// One job: the transient visual feedback that makes a still frame read as
// motion. Table art lives in table-art.js, the pieces in pieces.js.
import { PALETTE } from './constants.js';

export const TRAIL_SEGMENTS = 3;
export const SHADOW_ALPHA = 0.35;
export const SHADOW_DX = 3;
export const SHADOW_DY = 4;

// The ball's soft shadow, displaced down-right so the ball has volume even
// in a still frame. `lift` grows while the ball rides a ramp rail.
export function drawShadow(ctx, x, y, lift) {
  ctx.save();
  ctx.globalAlpha = SHADOW_ALPHA;
  ctx.fillStyle = '#3a1c07';
  ctx.beginPath();
  ctx.ellipse(x + SHADOW_DX, y + SHADOW_DY + lift, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The motion trail: three ghost circles fading along the ball's curved path,
// newest first. The ball's trail history is recorded once per frame. The
// ghosts are bright enough to read as speed in a still frame — wider gaps
// between them mean a faster ball.
export function drawTrail(ctx, ball) {
  if (ball.trail.length < 2) return;
  const count = Math.min(TRAIL_SEGMENTS, ball.trail.length - 1);
  for (let i = count; i >= 1; i--) {
    const p = ball.trail[i];
    const a = 0.55 - i * 0.13;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12 - i * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6d1a2d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

// A flash ring expanding off a bumper or target that was just hit. `life`
// counts down from 8; nothing draws once it reaches 0.
export function drawFlash(ctx, x, y, r, life, color) {
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, life / 4);
  ctx.strokeStyle = color || PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r + (8 - life) * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
