// pieces.js — the moving pieces: the two flippers, the prize ball and the
// floating score popups. One job: draw the things that move. Table art lives
// in table-art.js, the feel layer (shadow, trail, flash) in effects.js.
import { PALETTE } from './constants.js';
import { drawShadow, drawTrail, drawFlash } from './effects.js';

// The two flippers: red capsules with a white top edge and a darker
// under-face, drawn at their live angles — one snapped up, the other at rest.
export function drawFlippers(ctx, flippers) {
  for (const fl of [flippers.left, flippers.right]) {
    const tip = fl.tip();
    ctx.save();
    ctx.lineCap = 'round';
    // Under-edge shadow, a few pixels below the body.
    ctx.strokeStyle = '#3a0d18';
    ctx.lineWidth = fl.radius * 2 + 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py + 3);
    ctx.lineTo(tip.x, tip.y + 3);
    ctx.stroke();
    // Body.
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = fl.radius * 2;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    // White top edge, so the flipper reads against the sawdust.
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py - 6);
    ctx.lineTo(tip.x, tip.y - 6);
    ctx.stroke();
    // Pivot cap.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(fl.px, fl.py, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.maroon;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Snap flash at the tip, fading over a few frames.
    if (fl.snapFlash > 0) drawFlash(ctx, tip.x, tip.y, 10, fl.snapFlash, PALETTE.gold);
    ctx.restore();
  }
}

// Draw one ball: shadow, trail, the prize ball itself, and a rail glow while
// it rides a ramp. The ball carries a star — it is a prize ball, not a bearing.
export function drawBall(ctx, b) {
  drawShadow(ctx, b.x, b.y, b.rail ? 14 : 0);
  drawTrail(ctx, b);
  ctx.save();
  if (b.rail) {
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 16;
  }
  const g = ctx.createRadialGradient(b.x - 4, b.y - 5, 2, b.x, b.y, b.r + 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#ffe9a8');
  g.addColorStop(1, PALETTE.red);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.maroon;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', b.x, b.y + 1);
  ctx.restore();
}

// The faint aim guide: a dashed sight-line from a cradled ball to the
// target it is lined up on. Staged shots only — live play never shows it,
// the player aims by feel. Drawn under the flippers and the ball.
export function drawAimGuide(ctx, guide) {
  if (!guide) return;
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(guide.x0, guide.y0);
  ctx.lineTo(guide.x1, guide.y1);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(guide.y1 - guide.y0, guide.x1 - guide.x0);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(guide.x1, guide.y1);
  ctx.lineTo(guide.x1 - Math.cos(a - 0.4) * 12, guide.y1 - Math.sin(a - 0.4) * 12);
  ctx.lineTo(guide.x1 - Math.cos(a + 0.4) * 12, guide.y1 - Math.sin(a + 0.4) * 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Floating score popups, rising and fading over about a second.
export function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  for (const p of popups) {
    const a = Math.min(1, (p.life / p.maxLife) * 1.6);
    const rise = (1 - p.life / p.maxLife) * -34;
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(p.text, p.x, p.y + rise);
  }
  ctx.restore();
}
