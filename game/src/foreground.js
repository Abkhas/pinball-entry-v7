// foreground.js — the front layer of the table: the crowd watching from the
import { TABLE_LEFT, TABLE_RIGHT, FULL_HOUSE_ENCORE_VALUE } from './constants.js';
import { fmt } from './scoring.js';

export function crowdRank(game) {
  const staged = (game && game.crowdExtra) || 0;
  const jewels = game && game.grandCrown ? game.grandCrown.jewels : 0;
  return Math.max(staged, Math.min(Math.max(jewels - 1, 0), 2));
}

export function crowdCount(game) {
  const crown = game && game.grandCrown && game.grandCrown.active;
  return 12 + crowdRank(game) * 12 + (crown ? 12 : 0);
}

function drawCrowd(ctx, side, extra = 0, full = false) {
  ctx.save();
  const xs = side === 'left' ? [70, 92, 68, 90] : [812, 834, 810, 832];
  const ys = [768, 812, 858, 904];
  const extraXs = side === 'left' ? [130, 70] : [812, 836];
  const extraYs = [985, 1000];
  const count = 4 + Math.min(extra, 2);
  for (let i = 0; i < count; i++) {
    const x = i < 4 ? xs[i] : extraXs[i - 4];
    const y = i < 4 ? ys[i] : extraYs[i - 4];
    ctx.fillStyle = '#160b1e';
    ctx.beginPath();
    ctx.arc(x, y + 22, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 15, y + 22, 30, 10);
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    if (full || i % 2 === 0) {
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 7);
      ctx.lineTo(x + 7, y - 7);
      ctx.lineTo(x, y - 20);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (full) {
    const dots = side === 'left'
      ? [[58, 740, '#ffc93c'], [104, 752, '#ff6fa5'], [82, 730, '#ffd166'], [122, 790, '#ffc93c']]
      : [[800, 736, '#ff6fa5'], [846, 748, '#ffc93c'], [824, 726, '#ffd166'], [858, 786, '#ff6fa5']];
    for (const [x, y, c] of dots) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.restore();
}

function drawFrontRail(ctx) {
  ctx.save();
  ctx.fillStyle = '#3d2712';
  ctx.fillRect(TABLE_LEFT, 1170, TABLE_RIGHT - TABLE_LEFT, 14);
  ctx.fillStyle = '#ffc93c';
  ctx.fillRect(TABLE_LEFT, 1170, TABLE_RIGHT - TABLE_LEFT, 3);
  ctx.fillStyle = 'rgba(255, 201, 60, 0.10)';
  ctx.fillRect(TABLE_LEFT, 1173, TABLE_RIGHT - TABLE_LEFT, 4);
  ctx.restore();
}

function drawBottomSpill(ctx) {
  ctx.save();
  const g = ctx.createRadialGradient(480, 1120, 20, 480, 1120, 420);
  g.addColorStop(0, 'rgba(255, 201, 60, 0.10)');
  g.addColorStop(1, 'rgba(255, 201, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(TABLE_LEFT, 1020, TABLE_RIGHT - TABLE_LEFT, 164);
  ctx.restore();
}

function drawCrowdMeter(ctx, game) {
  const n = crowdCount(game);
  const mood = n >= 48 ? 'ON THEIR FEET!' : n >= 36 ? 'ROARING' : n >= 24 ? 'CHEERING' : 'GATHERING';
  const full = n >= 48;
  const line = full
    ? `CROWD ${n}/48 — ${mood} ★ FULL HOUSE ★ ENCORE +${fmt(FULL_HOUSE_ENCORE_VALUE)}`
    : `CROWD ${n}/48 — ${mood} • FULL HOUSE ENCORE +${fmt(FULL_HOUSE_ENCORE_VALUE)}`;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  // Shrink only if the line would run into the ticket booth (left, ends
  // x 280) or the controls text (right, starts x 660): the apron fits
  // about 350px of centred text, so the full-house line steps down to
  // 10px rather than touching either neighbour.
  let size = 13;
  ctx.font = `bold ${size}px sans-serif`;
  while (size > 10 && ctx.measureText(line).width > 350) {
    size -= 1;
    ctx.font = `bold ${size}px sans-serif`;
  }
  ctx.fillText(line, 480, 1252);
  ctx.fillStyle = 'rgba(255, 201, 60, 0.25)';
  ctx.fillRect(380, 1258, 200, 5);
  if (full) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10; }
  ctx.fillStyle = '#ffc93c';
  ctx.fillRect(380, 1258, (200 * n) / 48, 5);
  ctx.restore();
}

// Paint the whole foreground layer, in one call, after the lanes.
export function drawForeground(ctx, game) {
  drawBottomSpill(ctx);
  const extra = crowdRank(game);
  const full = crowdCount(game) >= 48;
  drawCrowd(ctx, 'left', extra, full);
  drawCrowd(ctx, 'right', extra, full);
  drawFrontRail(ctx);
  drawCrowdMeter(ctx, game);
}
