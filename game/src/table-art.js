// table-art.js — the table picture, assembled. The backdrop paints first,
import { PALETTE } from './constants.js';
import { drawBackdrop } from './backdrop.js';
import { drawMidwayDressing } from './midway-dressing.js';
import { drawRamps } from './ramps.js';
import { drawFeatures } from './features.js';
import { drawLanes } from './lanes.js';
import { drawForeground } from './foreground.js';
import { drawSkillLanes } from './skillshot.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTicketBooth(ctx) {
  ctx.save();
  ctx.fillStyle = PALETTE.maroon;
  roundRect(ctx, 60, 1196, 220, 66, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎟 TICKET BOOTH', 170, 1222);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '12px sans-serif';
  ctx.fillText('TICKETS → PRIZES → GRAND PRIZE', 170, 1244);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Z / ← LEFT FLIPPER', 900, 1212);
  ctx.fillText('/ / → RIGHT FLIPPER', 900, 1230);
  ctx.fillText('SPACE PLUNGER • N NUDGE • P TICKETS', 900, 1248);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('T TRADE • S STAKES — 1 TICKET → MULTIPLIER / PURSE ×2', 900, 1266);
  ctx.restore();
}

export function drawTable(ctx, game, t) {
  drawBackdrop(ctx, t);
  drawMidwayDressing(ctx, game, t);
  drawRamps(ctx, game, t);
  drawFeatures(ctx, game);
  drawLanes(ctx, game);
  drawSkillLanes(ctx, game.skill);
  drawForeground(ctx, game);
  drawTicketBooth(ctx);
}
