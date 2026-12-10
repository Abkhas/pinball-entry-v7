// lanes.js — the bottom of the table: the outlane dividers and inlane return
import { PALETTE, TABLE_RIGHT, LANE_DIVIDER_X } from './constants.js';
import { SKILL_TIERS, tierForPower } from './skillshot.js';
import { JACKPOT_LANE } from './grandmidway.js';
import { drawFlash } from './effects.js';

function drawRails(ctx) {
  ctx.save();
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 940); ctx.lineTo(150, 1140);
  ctx.moveTo(810, 940); ctx.lineTo(810, 1140);
  ctx.moveTo(150, 1100); ctx.lineTo(380, 1155);
  ctx.moveTo(810, 1100); ctx.lineTo(580, 1155);
  ctx.stroke();
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(150, 940); ctx.lineTo(150, 1140);
  ctx.moveTo(810, 940); ctx.lineTo(810, 1140);
  ctx.moveTo(150, 1100); ctx.lineTo(380, 1155);
  ctx.moveTo(810, 1100); ctx.lineTo(580, 1155);
  ctx.stroke();
  for (const [px, py] of [[150, 940], [810, 940], [380, 1155], [580, 1155]]) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a1c07';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDrain(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OUT', 99, 960);
  ctx.fillText('OUT', 861, 960);
  // The IN lanes light gold with a glow when a ball has rolled down them —
  // both lit lights the MYSTERY target, so the lamps read as a progression.
  const inL = game && game.mystery ? game.mystery.inlanes[0].lit : false;
  const inR = game && game.mystery ? game.mystery.inlanes[1].lit : false;
  ctx.fillStyle = inL ? '#ffd166' : '#fff3d6';
  if (inL) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12; }
  ctx.fillText('IN', 210, 960);
  ctx.shadowBlur = 0;
  ctx.fillStyle = inR ? '#ffd166' : '#fff3d6';
  if (inR) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12; }
  ctx.fillText('IN', 750, 960);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#160b33';
  ctx.beginPath();
  ctx.moveTo(420, 1184);
  ctx.lineTo(540, 1184);
  ctx.lineTo(520, 1230);
  ctx.lineTo(440, 1230);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('▼ DRAIN ▼', 480, 1216);
  ctx.restore();
}

function drawPlungerLane(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#3a1c07';
  ctx.fillRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 880);
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 3;
  ctx.strokeRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 880);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 26);
  ctx.fillStyle = '#6d1a2d';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKILL SHOT', 880, 317);
  const pl = game.plunger;
  const comp = pl.power * 46;
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const y = 1180 - comp - i * 7;
    const x = 880 + (i % 2 === 0 ? -12 : 12);
    if (i === 0) ctx.moveTo(880, 1180 - comp);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (pl.charging) {
    ctx.fillStyle = '#2e1a08';
    ctx.fillRect(856, 1000, 48, 130);
    for (const t of SKILL_TIERS) {
      ctx.fillStyle = t.color;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(856, 1130 - 130 * t.max, 8, 130 * (t.max - t.min));
      ctx.globalAlpha = 1;
    }
    const tier = tierForPower(pl.power);
    ctx.fillStyle = tier ? tier.color : '#ffc93c';
    const h = 130 * pl.power;
    ctx.fillRect(864, 1130 - h, 40, h);
    ctx.strokeStyle = '#fff3d6';
    ctx.strokeRect(856, 1000, 48, 130);
    if (tier) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tier.name, 880, 992);
    }
  }
  ctx.restore();
}

function drawJackpotLane(ctx, game) {
  const gm = game.grandMidway;
  const championLive = game.champion && game.champion.active;
  const lit = gm.jackpotLit || championLive;
  const { x, y } = JACKPOT_LANE;
  ctx.save();
  ctx.fillStyle = lit ? '#fff3d6' : '#3d2712';
  ctx.strokeStyle = lit ? '#ffd166' : '#8a6a3a';
  ctx.lineWidth = 3;
  if (lit) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 22; }
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? '#6d1a2d' : '#8a6a3a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', x, y + 1);
  ctx.fillStyle = lit ? '#6d1a2d' : '#2e1a08';
  ctx.fillRect(x - 34, y + 24, 68, 14);
  ctx.strokeStyle = lit ? '#ffc93c' : '#8a6a3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 34, y + 24, 68, 14);
  ctx.fillStyle = lit ? '#fff3d6' : '#8a6a3a';
  ctx.font = 'bold 9px sans-serif';
  ctx.fillText(championLive ? 'CHAMPION' : 'JACKPOT', x, y + 34);
  ctx.restore();
  drawFlash(ctx, x, y, 18, gm.flash, '#ffd166');
}

export function drawLanes(ctx, game) {
  drawRails(ctx);
  drawDrain(ctx, game);
  drawPlungerLane(ctx, game);
  drawJackpotLane(ctx, game);
}
