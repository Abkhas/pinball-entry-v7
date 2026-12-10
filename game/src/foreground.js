// foreground.js — the front layer of the table: the crowd watching from the
// margins, the dark wood front rail along the bottom, and the warm light
// spill where the midway lamps hit the lowest sawdust. One job: depth in
// front. This paints AFTER the features and the lanes, so the crowd and the
// rail sit clearly IN FRONT of the lowest playfield elements — the third
// depth layer after the skyline behind and the booth facades in the middle.
// Nothing here ever covers a target, a lane label or a flipper. The crowd
// is also the table's FULL HOUSE ENCORE: the headcount climbs 12 to 48 as
// the run climbs, and a full house pays a flat 25,000 the moment it fills
// (see startGrandCrown) — the meter line names the payoff on every shot,
// so the encore reads before it fires and after.
import { TABLE_LEFT, TABLE_RIGHT, FULL_HOUSE_ENCORE_VALUE } from './constants.js';
import { fmt } from './scoring.js';

// The crowd rank, 0..2: how far the room has filled toward a full house.
// The rank follows the jewels banked toward the crown — each jewel past the
// first fills the room a rank — so live play climbs the same ranks the staged
// shots show; the staged crowdExtra and the jewel count always agree, and
// the higher of the two wins.
export function crowdRank(game) {
  const staged = (game && game.crowdExtra) || 0;
  const jewels = game && game.grandCrown ? game.grandCrown.jewels : 0;
  return Math.max(staged, Math.min(Math.max(jewels - 1, 0), 2));
}

// The headcount: 12 to start, +12 per crowd rank, +12 while GRAND CROWN
// is live — 48/48, a full house, exactly when the third jewel opens the
// super-wizard window.
export function crowdCount(game) {
  const crown = game && game.grandCrown && game.grandCrown.active;
  return 12 + crowdRank(game) * 12 + (crown ? 12 : 0);
}

// The crowd at the margins: dark head-and-shoulder silhouettes watching
// from the sides of the midway, every other one in a party hat. In front
// of the outlane walls, so they read as people standing at the table's edge.
// `extra` grows the crowd down the outlane as the run climbs — the midway
// fills up shot to shot, and the late game plays to a full house. At a full
// house the room erupts: every figure wears a hat and gold confetti hangs
// over the crowd, so the 48/48 state reads as a change, not just a number.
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
    // Confetti over the crowd: gold and pink flecks, the room celebrating.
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
// figures plus the crown), never typed per shot. The line always names the
// FULL HOUSE ENCORE and its price, so the payoff reads before the house
// fills; at 48/48 the line says the encore paid, the bar is full and
// glowing, and the crowd wears its hats — the room's peak reads without
// covering the drain label above it.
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
