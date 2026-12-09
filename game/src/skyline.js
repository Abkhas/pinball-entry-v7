// skyline.js — the background depth layer: the midway skyline behind the
// playfield art. A row of tent peaks and a distant ferris-wheel silhouette
// along the top of the table, warm string-light bokeh drifting over the
// sawdust, and light spilling in from the top corners. One job: depth.
// Everything here paints behind the dressing, the ramps and the features,
// so no silhouette ever covers a target, a lane or a label. Bokeh stays
// inside the one warm palette — gold and amber only, never a competing hue.
import { WARM_LIGHTS } from './palette.js';

const BOKEH_COLORS = WARM_LIGHTS;

// Deterministic bokeh field (same every run): soft glowing dots over the table.
function seededBokeh(n, seed) {
  let s = seed;
  const out = [];
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    out.push({
      x: 70 + (s % 820),
      y: 110 + ((s >> 7) % 1020),
      r: 5 + (s % 12),
      c: BOKEH_COLORS[s % BOKEH_COLORS.length],
      a: 0.05 + ((s >> 3) % 8) / 100,
    });
  }
  return out;
}
const BOKEH = seededBokeh(26, 987654);

// Tent peaks: dark midway tents in a row along the top of the table,
// their striped flags catching the light. Painted faint, behind the dome —
// deep teal silhouettes, the dark ground showing through.
function drawTentPeaks(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 27, 42, 0.75)';
  const peaks = [
    [70, 60, 170], [210, 84, 175], [330, 70, 160],
    [630, 70, 160], [750, 84, 175], [890, 60, 170],
  ];
  for (const [x, w, y] of peaks) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - 58);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
    // Flag on the peak.
    ctx.fillStyle = '#ffc93c';
    ctx.fillRect(x - 1, y - 74, 2, 16);
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 74);
    ctx.lineTo(x + 16, y - 70);
    ctx.lineTo(x + 1, y - 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(13, 27, 42, 0.75)';
  }
  ctx.restore();
}

// A distant ferris wheel silhouette in the top-right corner of the sky,
// smaller and dimmer than the table's own wheel — the midway goes on past
// this table.
function drawDistantWheel(ctx, t) {
  ctx.save();
  const cx = 836;
  const cy = 152;
  const r = 40;
  ctx.strokeStyle = 'rgba(255, 201, 60, 0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = t * 0.05 + (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 201, 60, 0.4)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Warm light spilling in from the top corners, over the skyline and under
// everything else — the midway lamps outside the frame.
function drawLightSpill(ctx) {
  ctx.save();
  for (const [x0, x1] of [[48, 260], [912, 700]]) {
    const g = ctx.createLinearGradient(x0, 100, x1, 700);
    g.addColorStop(0, 'rgba(255, 201, 60, 0.10)');
    g.addColorStop(1, 'rgba(255, 201, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, 100);
    ctx.lineTo(x0 < 480 ? x0 + 120 : x0 - 120, 100);
    ctx.lineTo(x1, 700);
    ctx.lineTo(x1 - (x0 < 480 ? 260 : -260), 700);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Paint the whole background depth layer: tents, the distant wheel, the
// bokeh over the sawdust, and the corner light spill.
export function drawSkyline(ctx, t) {
  drawTentPeaks(ctx);
  drawDistantWheel(ctx, t);
  ctx.save();
  for (const b of BOKEH) {
    ctx.globalAlpha = b.a;
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawLightSpill(ctx);
}
