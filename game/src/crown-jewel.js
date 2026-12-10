// crown-jewel.js — the CROWN JEWEL rail and the jewel vault.
import { startGrandCrown, GRAND_CROWN_JEWELS_NEEDED } from './grand-crown.js';
import { sfx } from './audio.js';

export const JEWEL_ENTRY = { x0: 110, x1: 170, y0: 500, y1: 600, minVx: 200, minVy: -350 };
export const JEWEL_VAULT = { x: 272, y: 166, w: 96, h: 48 };
export const JEWEL_DROP = { x: 285, y: 228, vx: -100, vy: 120 };

function bezierSamples(p0, p1, p2, p3, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return pts;
}

export const JEWEL_PATH = [
  { x: 138, y: 560 }, { x: 138, y: 320 },
  ...bezierSamples({ x: 138, y: 320 }, { x: 150, y: 205 }, { x: 215, y: 180 }, { x: 272, y: 190 }, 16),
];

export function bankJewel(game) {
  const gc = game.grandCrown;
  if (gc.active) return false;
  if (!game.crown.active) return false;
  if (gc.jewels >= GRAND_CROWN_JEWELS_NEEDED) return false;
  gc.jewels += 1;
  gc.flash = 8;
  sfx.jewel();
  if (gc.jewels >= GRAND_CROWN_JEWELS_NEEDED) startGrandCrown(game);
  return true;
}

function drawDiamond(ctx, x, y, r, fill, glow) {
  ctx.save();
  ctx.fillStyle = fill;
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 14; }
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawJewelRail(ctx, game) {
  const gc = game.grandCrown;
  const crowned = game.crown && game.crown.active;
  const lit = crowned || (gc && gc.active);
  ctx.save();
  ctx.strokeStyle = lit ? '#ffd166' : '#ffb703';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = lit ? 18 : 8;
  ctx.beginPath();
  JEWEL_PATH.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 2;
  for (let i = 2; i < JEWEL_PATH.length - 1; i += 3) {
    const p = JEWEL_PATH[i];
    const q = JEWEL_PATH[i + 1];
    const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 7, p.y + Math.sin(a) * 7);
    ctx.lineTo(p.x - Math.cos(a) * 7, p.y - Math.sin(a) * 7);
    ctx.stroke();
  }
  for (let i = 6; i < JEWEL_PATH.length - 2; i += 6) {
    const p = JEWEL_PATH[i];
    drawDiamond(ctx, p.x, p.y, 6, '#ff6fa5', lit ? '#ff6fa5' : null);
  }
  ctx.restore();
  const v = JEWEL_VAULT;
  const jewels = gc ? gc.jewels : 0;
  ctx.save();
  ctx.fillStyle = '#5f3a17';
  ctx.strokeStyle = lit ? '#ffd166' : '#ffc93c';
  ctx.lineWidth = 3;
  if (lit) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 20; }
  ctx.beginPath();
  ctx.roundRect(v.x, v.y, v.w, v.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CROWN JEWEL', v.x + v.w / 2, v.y + 14);
  for (let i = 0; i < GRAND_CROWN_JEWELS_NEEDED; i++) {
    const sx = v.x + 24 + i * 24;
    const sy = v.y + 32;
    drawDiamond(ctx, sx, sy, 8, i < jewels ? '#ff6fa5' : '#3d2712', i < jewels ? '#ff6fa5' : null);
  }
  ctx.fillStyle = lit ? '#ffd166' : '#ffdf8a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`JEWELS ${jewels}/${GRAND_CROWN_JEWELS_NEEDED}`, v.x + v.w / 2, v.y + v.h + 14);
  ctx.restore();
}

// The vault label for the ramp payout line, with the jewel count.
export function jewelCountText(game) {
  const gc = game.grandCrown;
  return `CROWN JEWEL ${gc ? gc.jewels : 0}/${GRAND_CROWN_JEWELS_NEEDED}`;
}
