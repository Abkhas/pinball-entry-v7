// crown-jewel.js — the CROWN JEWEL rail and the jewel vault.
// A raised rail around the table's upper arc: the ball enters low-left,
// moving up and to the right, rides up the left wall inside the FERRIS
// WHEEL orbit, arcs over the upper-left toward the jewel vault tucked
// under the dome, and drops out of the vault's chute back onto the table.
// The ball's position follows the rail samples the whole way — it is a
// real rail-riding capture, never a sensor line. The rail is always
// rideable and pays like a ramp; while MIDWAY CROWN is lit each ride banks
// a CROWN JEWEL, and three jewels open GRAND CROWN above it (see
// grand-crown.js). Completing the R-I-N-G-S bank a fourth time in one ball
// while the crown is lit banks a jewel the same way. One job: the jewel
// rail path, the vault, the jewel banking and the draw. The rail physics
// lives in rails.js; the bank completion in collisions.js.
import { startGrandCrown, GRAND_CROWN_JEWELS_NEEDED } from './grand-crown.js';
import { sfx } from './audio.js';

// The rail entry: a ball here, moving up and to the right fast, is
// captured onto the rail. The rightward speed is what tells it apart from
// a ball hugging the left wall up into the FERRIS WHEEL orbit.
export const JEWEL_ENTRY = { x0: 110, x1: 170, y0: 500, y1: 600, minVx: 200, minVy: -350 };
// The vault: a gold box under the dome's top-left, its mouth at the rail's
// end, three diamond sockets across its face.
export const JEWEL_VAULT = { x: 272, y: 166, w: 96, h: 48 };
// The vault's chute: where the ball drops back onto the table after a ride.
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

// The jewel rail: up the left wall, then an arc over the upper-left under
// the FERRIS WHEEL orbit's corner, ending at the vault's mouth. The arc
// stays inside the orbit's corner all the way — it never crosses the
// ferris rail — and clears the wheel hub by a wide margin.
export const JEWEL_PATH = [
  { x: 138, y: 560 }, { x: 138, y: 320 },
  ...bezierSamples({ x: 138, y: 320 }, { x: 150, y: 205 }, { x: 215, y: 180 }, { x: 272, y: 190 }, 16),
];

// Bank one CROWN JEWEL toward GRAND CROWN. Only while MIDWAY CROWN is lit
// and the window is not already open: a ride or a fourth bank completion
// while the window is live pays the ladder instead, never a fourth jewel.
// The third jewel opens the window at once. Returns true when a jewel
// was banked.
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

// Paint the rail and the vault. The rail is gold with cross-ties, so it
// reads as a raised track; jewel diamonds ride along its arc. The vault
// is a gold box with three diamond sockets — banked jewels glow pink,
// empty sockets stay dark — and a count line under it, so the climb toward
// GRAND CROWN reads at a glance. While the crown is lit the rail glows
// brighter: the feeder is live.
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
  // The raised rail: a gold line with cross-ties along its length.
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
  // Jewel diamonds set into the arc: the rail is the jewel road.
  for (let i = 6; i < JEWEL_PATH.length - 2; i += 6) {
    const p = JEWEL_PATH[i];
    drawDiamond(ctx, p.x, p.y, 6, '#ff6fa5', lit ? '#ff6fa5' : null);
  }
  ctx.restore();
  // The vault: gold box, three sockets, a label and the count.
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
