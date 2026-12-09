// features.js — the things the ball hits: duck rollovers, popcorn poppers,
// the R-I-N-G-S ring-toss bank, the CAROUSEL spinner and the slingshots.
// One job: draw the playfield features and their lit states. The hit tests
// live in collisions.js, targets.js, bumpers.js and spinner.js.
import { PALETTE } from './constants.js';
import { drawFlash } from './effects.js';
import { drawBooths } from './booths.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Duck rollovers: lit ducks glow gold with a dark-red letter; unlit ducks
// are dark wood with a dim letter. Lit vs unlit differ in colour AND light.
function drawRollovers(ctx, rollovers) {
  for (const r of rollovers) {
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
}

// POPCORN POPPERS: fat bumpers with lit rims. A fresh hit flashes pink.
function drawPoppers(ctx, poppers) {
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
}

// R-I-N-G-S ring-toss bank on a wooden shelf. A hit target drops and dims;
// a standing target is bright cream with a red letter.
function drawBank(ctx, bank) {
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
}

// CAROUSEL spinner: a carousel horse bar on its pivot, turning with the spin.
function drawSpinner(ctx, spinner) {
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
}

// Slingshots: striped wedges above the flippers, flashing gold on a kick.
function drawSlings(ctx, slings) {
  for (const s of slings) {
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
}

// Paint every feature, in table order top to bottom.
export function drawFeatures(ctx, game) {
  drawRollovers(ctx, game.table.rollovers);
  drawPoppers(ctx, game.poppers);
  drawBooths(ctx, game.tour);
  drawBank(ctx, game.bank);
  drawSpinner(ctx, game.spinner);
  drawSlings(ctx, game.table.slings);
}
