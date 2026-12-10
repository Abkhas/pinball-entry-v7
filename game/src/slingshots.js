// slingshots.js — the two slingshots above the flippers, rebuilt as shaped,
import { PALETTE } from './constants.js';
import { drawFlash } from './effects.js';

function slingPoints(side) {
  return side === 'left'
    ? [[186, 992], [282, 1052], [186, 1082]]
    : [[774, 992], [678, 1052], [774, 1082]];
}

function roundedTriangle(ctx, pts, r) {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p = pts[i];
    const prev = pts[(i + 2) % 3];
    const next = pts[(i + 1) % 3];
    const v1x = prev[0] - p[0];
    const v1y = prev[1] - p[1];
    const v2x = next[0] - p[0];
    const v2y = next[1] - p[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const a1x = p[0] + (v1x / l1) * r;
    const a1y = p[1] + (v1y / l1) * r;
    const a2x = p[0] + (v2x / l2) * r;
    const a2y = p[1] + (v2y / l2) * r;
    if (i === 0) ctx.moveTo(a1x, a1y);
    else ctx.lineTo(a1x, a1y);
    ctx.quadraticCurveTo(p[0], p[1], a2x, a2y);
  }
  ctx.closePath();
}

function drawSling(ctx, s) {
  const pts = slingPoints(s.side);
  const lit = s.flash > 0;
  ctx.save();
  ctx.save();
  ctx.translate(4, 5);
  ctx.fillStyle = 'rgba(28, 13, 2, 0.4)';
  roundedTriangle(ctx, pts, 10);
  ctx.fill();
  ctx.restore();
  if (lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = '#7a1f2b';
  roundedTriangle(ctx, pts, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#ffd166' : '#fff3d6';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[2][0] + 4, pts[2][1] - 4);
  ctx.lineTo(pts[0][0] + 4, pts[0][1] + 4);
  ctx.stroke();
  const face = [pts[0], pts[1]];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = lit ? '#ffd166' : '#ffb703';
  ctx.lineWidth = lit ? 10 : 7;
  if (lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 14;
  }
  ctx.beginPath();
  ctx.moveTo(face[0][0], face[0][1]);
  ctx.lineTo(face[1][0], face[1][1]);
  ctx.stroke();
  ctx.restore();
  const tip = pts[1];
  ctx.fillStyle = lit ? '#fff3d6' : '#ffc93c';
  if (lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16;
  }
  ctx.beginPath();
  ctx.arc(tip[0], tip[1], lit ? 8 : 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawFlash(ctx, s.cx, s.cy, s.r * 0.5, s.flash, '#ffd166');
}

export function drawSlings(ctx, slings) {
  for (const s of slings) drawSling(ctx, s);
}
