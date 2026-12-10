// effects.js — the feel layer: ball shadow, motion trail and hit flashes.
import { PALETTE } from './constants.js';

export const TRAIL_SEGMENTS = 5;

export function drawTrail(ctx, ball, variant = 0) {
  if (ball.trail.length < 2) return;
  const count = Math.min(TRAIL_SEGMENTS, ball.trail.length - 1);
  for (let i = count; i >= 1; i--) {
    const p = ball.trail[i];
    const a = 0.6 - i * 0.1;
    ctx.save();
    ctx.globalAlpha = a;
    const r = Math.max(4, 13 - i * 2) * (ball.hero ? 1.5 : 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (variant === 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 183, 3, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 243, 214, 0.5)';
      ctx.fill();
    }
    ctx.restore();
  }
}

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
