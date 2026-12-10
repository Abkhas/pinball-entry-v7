// pieces.js — the moving pieces: the two flippers and the floating score
import { PALETTE } from './constants.js';
import { drawFlash } from './effects.js';

export function drawFlippers(ctx, flippers) {
  for (const fl of [flippers.left, flippers.right]) {
    const tip = fl.tip();
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3a0d18';
    ctx.lineWidth = fl.radius * 2 + 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py + 3);
    ctx.lineTo(tip.x, tip.y + 3);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = fl.radius * 2;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py - 6);
    ctx.lineTo(tip.x, tip.y - 6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(fl.px, fl.py, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.maroon;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (fl.snapFlash > 0) drawFlash(ctx, tip.x, tip.y, 10, fl.snapFlash, PALETTE.gold);
    ctx.restore();
  }
}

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
