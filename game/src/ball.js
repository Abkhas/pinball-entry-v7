// ball.js — the prize ball, rebuilt as a luminous pearl. One job: make the
// ball the brightest, highest-contrast object on the table in every shot —
// against the poppers, the booth row, the mid-lower playfield and multiball.
// A near-white core, a warm glow halo that falls off smoothly, a specular
// highlight, and a motion trail that reads as speed. The ball's physics
// radius never changes; only the picture is bigger than the physics.
// Two balls in multiball read individually: ball 0 trails filled gold
// ghosts, ball 1 trails gold rings — different trail shapes, both luminous.
import { PALETTE } from './constants.js';
import { drawTrail } from './effects.js';

// The ball's soft shadow, displaced 3-4 px down-right, kept subtle so it
// never competes with the ball itself. `lift` grows on a ramp rail.
export function drawBallShadow(ctx, x, y, lift) {
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#1c0d02';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4 + lift, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Draw one ball. `variant` is the ball's index in a multiball: 0 trails
// filled ghosts, any other trails rings, so two balls never merge visually.
export function drawBall(ctx, b, variant = 0) {
  drawBallShadow(ctx, b.x, b.y, b.rail ? 14 : 0);
  drawTrail(ctx, b, variant);
  ctx.save();
  // Warm halo: the ball glows against whatever sits behind it, so it reads
  // even on the brightest patch of table. Falls off smoothly to nothing.
  // The picture is bigger than the physics radius on purpose — the ball is
  // the brightest, biggest thing on the table, never a plain small circle.
  const halo = ctx.createRadialGradient(b.x, b.y, b.r * 0.5, b.x, b.y, b.r + 30);
  halo.addColorStop(0, 'rgba(255, 236, 170, 0.55)');
  halo.addColorStop(0.45, 'rgba(255, 201, 60, 0.22)');
  halo.addColorStop(1, 'rgba(255, 201, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r + 30, 0, Math.PI * 2);
  ctx.fill();
  // The pearl itself: near-white core, warm gold rim, no dull red wash.
  if (b.rail) {
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 22;
  }
  const g = ctx.createRadialGradient(b.x - 4, b.y - 5, 1, b.x, b.y, b.r + 4);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#fff6d8');
  g.addColorStop(0.85, '#ffd166');
  g.addColorStop(1, '#ffb703');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // A thin warm outline, so the pearl holds its edge on the brightest gold.
  ctx.strokeStyle = 'rgba(122, 74, 10, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Specular highlight: a small hard white dot, upper left.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.arc(b.x - 4.5, b.y - 5.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // The prize star, small and deep gold — the ball's mark, never its colour.
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', b.x, b.y + 2);
  ctx.restore();
}
