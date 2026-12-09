// backdrop.js — the world the table sits in: night sky, sawdust playfield,
// speckles, the vignette that deepens toward the bottom, warm pools of light
// where the midway lamps spill, striped awnings over the top corners, and the
// string lights around the dome. One job: the background. The ramps, the
// features, the lanes and the set dressing paint over it.
import { GAME_W, GAME_H, HUD_H, PALETTE, TABLE_LEFT, TABLE_RIGHT } from './constants.js';
import { drawSkyline } from './skyline.js';

const LIGHT_COLORS = ['#ff5d8f', '#ffc93c', '#2ec4b6', '#4cc9f0', '#80ed99', '#ff9f1c'];

// Deterministic speckle field for the sawdust (same every run).
function seededSpeckles(n, seed) {
  let s = seed;
  const out = [];
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    out.push({ x: 60 + (s % 840), y: 90 + ((s >> 7) % 1080), r: 1 + (s % 3) });
  }
  return out;
}
const SPECKLES = seededSpeckles(260, 1234567);

// Warm pools of light spilling onto the sawdust where the midway lamps hang.
function drawLightPools(ctx) {
  ctx.save();
  const pools = [
    [200, 660, 150], [760, 660, 150], [480, 740, 170], [480, 300, 190],
  ];
  for (const [x, y, r] of pools) {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, 'rgba(255, 201, 60, 0.16)');
    g.addColorStop(1, 'rgba(255, 201, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAwning(ctx, x, y, w, h, c1, c2) {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(x + (w / 6) * i, y, w / 6, h);
  }
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

// String lights along the top dome, alternating colours, gently pulsing.
function drawStringLights(ctx, t) {
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24;
    const x = 480 + Math.cos(a) * 424;
    const y = 316 + Math.sin(a) * 424;
    if (y < HUD_H + 4) continue;
    const c = LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.save();
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3 + i);
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Paint the whole background: sky, sawdust, speckles, vignette, light pools,
// corner awnings and dome lights. Everything else paints over this.
export function drawBackdrop(ctx, t) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.fillStyle = PALETTE.sawdust;
  ctx.fillRect(TABLE_LEFT, 100, TABLE_RIGHT - TABLE_LEFT, 1080);
  // The midway skyline behind everything: tent peaks, a distant wheel,
  // bokeh and corner light spill — the depth layer.
  drawSkyline(ctx, t);
  ctx.fillStyle = 'rgba(90, 50, 10, 0.25)';
  for (const s of SPECKLES) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Darker sawdust vignette toward the bottom.
  const vg = ctx.createLinearGradient(0, 100, 0, 1180);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(60,20,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(TABLE_LEFT, 100, TABLE_RIGHT - TABLE_LEFT, 1080);
  drawLightPools(ctx);
  drawAwning(ctx, 60, 108, 150, 34, '#e63946', '#fff3d6');
  drawAwning(ctx, 750, 108, 150, 34, '#2ec4b6', '#fff3d6');
  drawStringLights(ctx, t);
}
