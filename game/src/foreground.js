// foreground.js — the front layer of the table: the crowd watching from the
// margins, the dark wood front rail along the bottom, and the warm light
// spill where the midway lamps hit the lowest sawdust. One job: depth in
// front. This paints AFTER the features and the lanes, so the crowd and the
// rail sit clearly IN FRONT of the lowest playfield elements — the third
// depth layer after the skyline behind and the booth facades in the middle.
// Nothing here ever covers a target, a lane label or a flipper.
import { TABLE_LEFT, TABLE_RIGHT } from './constants.js';

// The crowd at the margins: dark head-and-shoulder silhouettes watching
// from the sides of the midway, every other one in a party hat. In front
// of the outlane walls, so they read as people standing at the table's edge.
// `extra` grows the crowd down the outlane as the run climbs — the midway
// fills up shot to shot, and the late game plays to a full house.
function drawCrowd(ctx, side, extra = 0) {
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
    if (i % 2 === 0) {
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 7);
      ctx.lineTo(x + 7, y - 7);
      ctx.lineTo(x, y - 20);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// The front rail: a dark wood edge along the bottom of the playfield with a
// gold top line, so the table ends in something solid instead of fading out.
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

// Warm light spill across the lowest sawdust, under the flippers — the
// midway lamps hitting the floor where the crowd stands.
function drawBottomSpill(ctx) {
  ctx.save();
  const g = ctx.createRadialGradient(480, 1120, 20, 480, 1120, 420);
  g.addColorStop(0, 'rgba(255, 201, 60, 0.10)');
  g.addColorStop(1, 'rgba(255, 201, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(TABLE_LEFT, 1020, TABLE_RIGHT - TABLE_LEFT, 164);
  ctx.restore();
}

// The crowd meter on the apron, under the drain: the headcount grows as
// the run climbs — 12 on the cover, 48 under the crown, a full house when
// GRAND CROWN is live — with the room's mood beside it and a bar filling
// to the full house. The count is read from the run itself (the crowd
// figures plus the crown), never typed per shot. A full house is a named
// payoff state on the meter line itself — FULL HOUSE beside the 48/48,
// with the bar full and glowing — so the room's peak reads without
// covering the drain label above it.
function drawCrowdMeter(ctx, game) {
  const extra = (game && game.crowdExtra) || 0;
  const crown = game && game.grandCrown && game.grandCrown.active;
  const n = 12 + extra * 12 + (crown ? 12 : 0);
  const mood = n >= 48 ? 'ON THEIR FEET!' : n >= 36 ? 'ROARING' : n >= 24 ? 'CHEERING' : 'GATHERING';
  const full = n >= 48;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(full ? `CROWD ${n}/48 — ${mood} ★ FULL HOUSE ★` : `CROWD ${n}/48 — ${mood}`, 480, 1252);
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
  const extra = (game && game.crowdExtra) || 0;
  drawCrowd(ctx, 'left', extra);
  drawCrowd(ctx, 'right', extra);
  drawFrontRail(ctx);
  drawCrowdMeter(ctx, game);
}
