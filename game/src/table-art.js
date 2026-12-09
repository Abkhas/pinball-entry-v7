// table-art.js — the table picture, assembled. The backdrop paints first,
// then the midway dressing, the ramps and wheel, the features, and the lanes
// — each in its own file, named for the job it does. One job here: compose
// the picture in paint order, and own the ticket booth on the apron.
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

// Ticket booth on the apron + the controls printed on the frame.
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
  ctx.restore();
}

export function drawTable(ctx, game, t) {
  drawBackdrop(ctx, t);
  drawMidwayDressing(ctx, game, t);
  drawRamps(ctx, game, t);
  drawFeatures(ctx, game);
  drawLanes(ctx, game);
  // The skill lanes live inside the plunger lane, so they paint after the
  // lane itself — otherwise the lane's dark fill covers the lamps.
  drawSkillLanes(ctx, game.skill);
  // The foreground paints last: crowd, bottom light spill and front rail
  // sit in front of the lowest playfield elements, the third depth layer.
  drawForeground(ctx, game);
  drawTicketBooth(ctx);
}
