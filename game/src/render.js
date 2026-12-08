// render.js — the midway itself, drawn in canvas 2D. String lights to the edges,
// striped awnings, the ferris wheel glowing against the night sky, sawdust
// playfield, popcorn carts and the ticket booth at the apron. Bright, warm,
// high-contrast: a carnival reads at thumbnail.
// Owns drawTrail, drawFlash and drawShadow: the feel the stills freeze.
import { GAME_W, GAME_H, HUD_H, PALETTE, TABLE_LEFT, TABLE_RIGHT, LANE_DIVIDER_X } from './constants.js';
import { FERRIS_WHEEL_CX, FERRIS_WHEEL_CY, FERRIS_WHEEL_R } from './table.js';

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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The ball's soft shadow, displaced down-right so the ball has volume.
export function drawShadow(ctx, x, y, lift) {
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#3a1c07';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 5 + lift, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The motion trail: three ghost circles fading along the ball's curved path.
export function drawTrail(ctx, ball) {
  if (ball.trail.length < 2) return;
  for (let i = Math.min(3, ball.trail.length - 1); i >= 1; i--) {
    const p = ball.trail[i];
    ctx.save();
    ctx.globalAlpha = 0.28 - i * 0.07;
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11 - i * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// A flash ring expanding off a bumper or target that was just hit.
export function drawFlash(ctx, x, y, r, life, color) {
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, life / 4);
  ctx.strokeStyle = color || '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r + (8 - life) * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStringLights(ctx, t) {
  // Lights along the top dome and down both walls, alternating colours.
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

function drawFerrisWheel(ctx, t, jackpotLit) {
  const cx = FERRIS_WHEEL_CX;
  const cy = FERRIS_WHEEL_CY;
  const r = FERRIS_WHEEL_R;
  ctx.save();
  // Night-sky disc behind the wheel.
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r + 26);
  g.addColorStop(0, '#2b1a5e');
  g.addColorStop(1, '#160b33');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
  ctx.fill();
  // Rim.
  ctx.strokeStyle = jackpotLit ? '#ffd166' : '#e63946';
  ctx.lineWidth = 7;
  ctx.shadowColor = jackpotLit ? '#ffd166' : '#e63946';
  ctx.shadowBlur = jackpotLit ? 26 : 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Spokes and cabins: the wheel turns as you score.
  const cabins = 8;
  for (let i = 0; i < cabins; i++) {
    const a = (t * 0.12) + (i * Math.PI * 2) / cabins;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.shadowColor = LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Hub: the jackpot light.
  ctx.fillStyle = jackpotLit ? '#fff3d6' : '#6d1a2d';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (jackpotLit) {
    ctx.fillStyle = '#6d1a2d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy + 1);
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

export function drawTable(ctx, game, t) {
  const { table, poppers, bank, spinner, modes, scoring } = game;
  // Night sky outside the dome, sawdust inside.
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.fillStyle = PALETTE.sawdust;
  ctx.fillRect(TABLE_LEFT, 100, TABLE_RIGHT - TABLE_LEFT, 1080);
  // Sawdust speckles.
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

  // Striped awnings over the top corners.
  drawAwning(ctx, 60, 108, 150, 34, '#e63946', '#fff3d6');
  drawAwning(ctx, 750, 108, 150, 34, '#2ec4b6', '#fff3d6');

  // The ferris wheel anchors the dome.
  drawFerrisWheel(ctx, t, modes.jackpotLit);

  // Orbit lane: the FERRIS WHEEL ramp, drawn as a lit double rail with chevrons.
  ctx.save();
  ctx.strokeStyle = modes.jackpotLit ? '#ffd166' : '#ffb703';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = modes.jackpotLit ? 18 : 8;
  ctx.beginPath();
  table.ferrisPath.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Chevrons along the orbit.
  ctx.fillStyle = '#fff3d6';
  for (let i = 3; i < table.ferrisPath.length - 3; i += 6) {
    const p = table.ferrisPath[i];
    const q = table.ferrisPath[i + 1];
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // Orbit label.
  ctx.save();
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillText('FERRIS WHEEL', 480, 122);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = modes.jackpotLit ? '#ffd166' : '#ffdf8a';
  ctx.fillText(modes.jackpotLit ? '★ GRAND PRIZE LIT — 250,000 ★' : 'RAMP — 5,000  •  JACKPOT 250,000', 480, 140);
  ctx.restore();

  // ROLLER COASTER ramp: a coaster track diving across the mid-table.
  ctx.save();
  ctx.strokeStyle = '#4cc9f0';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#4cc9f0';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  table.coasterPath.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Trestle supports.
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 4;
  for (const x of [260, 480, 700]) {
    ctx.beginPath();
    ctx.moveTo(x, 640);
    ctx.lineTo(x, 700);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROLLER COASTER', 480, 548);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#bdefff';
  ctx.fillText(`RAMP — 5,000  •  MULTIPLIER x${scoring.multiplier}`, 480, 566);
  ctx.restore();

  // Duck rollovers.
  for (const r of table.rollovers) {
    ctx.save();
    ctx.fillStyle = r.lit ? '#ffd166' : '#5a3a1a';
    ctx.strokeStyle = r.lit ? '#fff3d6' : '#2e1a08';
    ctx.lineWidth = 3;
    if (r.lit) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14; }
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = r.lit ? '#6d1a2d' : '#d9b380';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.letter, r.x, r.y + 1);
    ctx.restore();
    drawFlash(ctx, r.x, r.y, r.r, r.flash, '#ffd166');
  }

  // POPCORN POPPERS: fat striped bumpers with lit rims.
  for (const p of poppers) {
    ctx.save();
    const lit = p.flash > 0;
    ctx.fillStyle = lit ? '#ff8fb3' : '#e63946';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    if (lit) { ctx.shadowColor = '#ff5d8f'; ctx.shadowBlur = 24; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, p.x, p.y + 1);
    ctx.restore();
    drawFlash(ctx, p.x, p.y, p.r, p.flash, '#ff5d8f');
  }

  // R-I-N-G-S ring-toss bank on a wooden shelf.
  ctx.save();
  ctx.fillStyle = PALETTE.wood;
  roundRect(ctx, 224, 786, 512, 58, 10);
  ctx.fill();
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RING TOSS', 480, 778);
  for (const tgt of bank.targets) {
    const dropY = tgt.y + tgt.fall * 22;
    ctx.save();
    ctx.fillStyle = tgt.down ? '#5a3a1a' : (tgt.flash > 0 ? '#ffd166' : '#fff3d6');
    ctx.strokeStyle = '#3a1c07';
    ctx.lineWidth = 2;
    if (tgt.flash > 0) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16; }
    roundRect(ctx, tgt.x, dropY, tgt.w, tgt.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = tgt.down ? '#8a6a3a' : '#6d1a2d';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tgt.letter, tgt.x + tgt.w / 2, dropY + tgt.h / 2 + 1);
    ctx.restore();
  }
  ctx.restore();

  // CAROUSEL spinner: a carousel horse bar on its pivot.
  ctx.save();
  ctx.translate(spinner.x, spinner.y);
  ctx.rotate(spinner.angle);
  ctx.fillStyle = '#b5179e';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  if (spinner.flash > 0) { ctx.shadowColor = '#ff6fa5'; ctx.shadowBlur = 18; }
  roundRect(ctx, -46, -9, 92, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(spinner.x, spinner.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d1a2d';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('◉', spinner.x, spinner.y + 1);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 3;
  ctx.fillText('CAROUSEL', spinner.x, spinner.y + 42);
  ctx.restore();

  // Slingshots: striped wedges above the flippers.
  for (const s of table.slings) {
    ctx.save();
    const pts = s.side === 'left'
      ? [[186, 992], [282, 1052], [186, 1082]]
      : [[774, 992], [678, 1052], [774, 1082]];
    ctx.fillStyle = s.flash > 0 ? '#ffd166' : '#e63946';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 3;
    if (s.flash > 0) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16; }
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawFlash(ctx, s.cx, s.cy, s.r * 0.5, s.flash, '#ffd166');
  }

  // Lane rails: the outlane dividers and inlane return guides, drawn as wooden
  // rails so the lanes read as geometry, not open space.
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
  // Rail posts.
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

  // Outlane / inlane labels and the drain.
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OUT', 99, 960);
  ctx.fillText('OUT', 861, 960);
  ctx.fillText('IN', 210, 960);
  ctx.fillText('IN', 750, 960);
  // Drain: the dark gap between the flippers, with a warning chevron.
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

  // Plunger lane: striped lane with the power meter and skill band.
  ctx.save();
  ctx.fillStyle = '#3a1c07';
  ctx.fillRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 880);
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 3;
  ctx.strokeRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 880);
  // Skill-shot band at the top of the lane.
  ctx.fillStyle = game.plunger.skillBandLit ? '#ffd166' : '#5a3a1a';
  ctx.fillRect(LANE_DIVIDER_X + 2, 300, TABLE_RIGHT - LANE_DIVIDER_X - 4, 26);
  ctx.fillStyle = '#6d1a2d';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKILL 25K', 880, 317);
  // Plunger spring.
  const pl = game.plunger;
  const comp = pl.charging ? pl.power * 46 : 0;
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
  // Power meter.
  if (pl.charging) {
    ctx.fillStyle = '#2e1a08';
    ctx.fillRect(856, 1000, 48, 130);
    ctx.fillStyle = pl.power > 0.62 && pl.power < 0.78 ? '#80ed99' : '#ffc93c';
    const h = 130 * pl.power;
    ctx.fillRect(856, 1130 - h, 48, h);
    ctx.strokeStyle = '#fff3d6';
    ctx.strokeRect(856, 1000, 48, 130);
  }
  ctx.restore();

  // String lights around the dome.
  drawStringLights(ctx, t);

  // Ticket booth on the apron + controls.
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

// The two flippers: red capsules with a white edge and a darker under-face,
// drawn at their live angles — one snapped up, the other at rest.
export function drawFlippers(ctx, flippers) {
  for (const fl of [flippers.left, flippers.right]) {
    const tip = fl.tip();
    ctx.save();
    ctx.lineCap = 'round';
    // Under-edge shadow.
    ctx.strokeStyle = '#3a0d18';
    ctx.lineWidth = fl.radius * 2 + 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py + 3);
    ctx.lineTo(tip.x, tip.y + 3);
    ctx.stroke();
    // Body.
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = fl.radius * 2;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    // White top edge.
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fl.px, fl.py - 6);
    ctx.lineTo(tip.x, tip.y - 6);
    ctx.stroke();
    // Pivot cap.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(fl.px, fl.py, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6d1a2d';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Snap flash at the tip.
    if (fl.snapFlash > 0) drawFlash(ctx, tip.x, tip.y, 10, fl.snapFlash, '#ffd166');
    ctx.restore();
  }
}

// Draw one ball: shadow, trail, the prize ball itself, and a rail glow while riding.
export function drawBall(ctx, b) {
  drawShadow(ctx, b.x, b.y, b.rail ? 14 : 0);
  drawTrail(ctx, b);
  ctx.save();
  if (b.rail) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16;
  }
  const g = ctx.createRadialGradient(b.x - 4, b.y - 5, 2, b.x, b.y, b.r + 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#ffe9a8');
  g.addColorStop(1, '#e63946');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#6d1a2d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', b.x, b.y + 1);
  ctx.restore();
}

// Floating score popups, rising and fading.
export function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  for (const p of popups) {
    const a = Math.min(1, (p.life / p.maxLife) * 1.6);
    const rise = (1 - p.life / p.maxLife) * -34;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(p.text, p.x, p.y + rise);
  }
  ctx.restore();
}
