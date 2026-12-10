// features.js — the things the ball hits: duck rollovers, popcorn poppers,
// the R-I-N-G-S ring-toss bank and the CAROUSEL spinner. One job: draw the
// playfield features and their lit states. The hit tests live in
// collisions.js, targets.js, bumpers.js and spinner.js; the slingshots live
// in slingshots.js, the booth tour in booths.js.
import { PALETTE } from './constants.js';
import { lightFor } from './palette.js';
import { drawFlash } from './effects.js';
import { drawBooths } from './booths.js';
import { drawSlings } from './slingshots.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Duck rollovers: lit ducks glow near-white with a gold halo; unlit ducks
// are dark desaturated wood with a dim letter. Lit vs unlit differ in BOTH
// colour and brightness, and the step is big enough to read at thumbnail.
// The payoff pill hung under the lamps, between the two lower poppers,
// names the pond, lights each letter in turn and prints the price of all
// three — so the D lamp beside the VERA card reads as a progression with
// a payoff, not a lone lamp: D·U·C all lit pays the pond 5,000.
function drawRollovers(ctx, rollovers) {
  for (const r of rollovers) {
    const level = lightFor(r.lit ? 2 : 0);
    ctx.save();
    ctx.fillStyle = level.fill;
    ctx.strokeStyle = r.lit ? '#fff3d6' : '#2e1a08';
    ctx.lineWidth = 3;
    if (level.glow) { ctx.shadowColor = level.glow; ctx.shadowBlur = level.glowBlur; }
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = level.text;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.letter, r.x, r.y + 1);
    ctx.restore();
    drawFlash(ctx, r.x, r.y, r.r, r.flash, '#ffd166');
  }
  drawDuckPondPill(ctx, rollovers);
}

function drawDuckPondPill(ctx, rollovers) {
  const x = 410, y = 486, w = 160, h = 18;
  ctx.save();
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  // Name, the three letters each in its own lit state, then the payoff.
  const segs = [
    { text: 'DUCK POND ', color: '#fff3d6' },
    ...rollovers.map((r, i) => ({
      text: r.letter + (i < 2 ? '·' : ' '),
      color: r.lit ? '#ffd166' : '#8a7a8a',
    })),
    { text: '= +5,000', color: '#ffd166' },
  ];
  let size = 12;
  ctx.font = `bold ${size}px sans-serif`;
  let total = segs.reduce((s, g) => s + ctx.measureText(g.text).width, 0);
  while (size > 10 && total > w - 8) {
    size -= 1;
    ctx.font = `bold ${size}px sans-serif`;
    total = segs.reduce((s, g) => s + ctx.measureText(g.text).width, 0);
  }
  let cx = 480 - total / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const g of segs) {
    ctx.fillStyle = g.color;
    ctx.fillText(g.text, cx, y + h / 2 + 1);
    cx += ctx.measureText(g.text).width;
  }
  ctx.restore();
}

// POPCORN POPPERS: fat bumpers with lit rims. A fresh hit flashes pink.
// Idle they sit a deeper red with a smaller white cap, so the near-white
// ball never reads as a fourth popper. The white cap is half the bumper
// wide and the label is 12px bold, so even the four-letter CORN reads
// whole on the cap — dark on white, never clipped by the red body.
// While MIDWAY CROWN is live the poppers turn gold: they pay 5×, and the
// table shows it.
function drawPoppers(ctx, poppers, crowned) {
  for (const p of poppers) {
    ctx.save();
    const lit = p.flash > 0;
    ctx.fillStyle = crowned ? '#ffd166' : (lit ? '#ff8fb3' : '#b02a35');
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    if (crowned) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 24; }
    else if (lit) { ctx.shadowColor = '#ff5d8f'; ctx.shadowBlur = 24; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crowned ? '#6d1a2d' : '#b02a35';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, p.x, p.y + 1);
    ctx.restore();
    drawFlash(ctx, p.x, p.y, p.r, p.flash, '#ff5d8f');
  }
}

// TICKET STARS: gold star targets flanking the CAROUSEL. Lit vs unlit
// differ in BOTH colour and brightness, and the step is big: an unlit
// star is dark desaturated wood with a dim star, a lit one is near-white
// gold with a halo. The TICKET band under each star says what the star
// pays, on its own dark band, so the label reads as table art.
function drawStarTargets(ctx, stars) {
  for (const s of stars) {
    ctx.save();
    const level = lightFor(s.lit ? 2 : 0);
    ctx.fillStyle = level.fill;
    ctx.strokeStyle = s.lit ? '#fff3d6' : '#2e1a08';
    ctx.lineWidth = 3;
    if (level.glow) { ctx.shadowColor = level.glow; ctx.shadowBlur = level.glowBlur; }
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = level.text;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.letter, s.x, s.y + 1);
    // Name band under the star: dark maroon, cream letters, always legible.
    ctx.fillStyle = '#6d1a2d';
    ctx.fillRect(s.x - 26, s.y + s.r + 4, 52, 14);
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = 1;
    ctx.strokeRect(s.x - 26, s.y + s.r + 4, 52, 14);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('TICKET', s.x, s.y + s.r + 14);
    ctx.restore();
    drawFlash(ctx, s.x, s.y, s.r, s.flash, '#ffd166');
  }
}

// R-I-N-G-S ring-toss bank on a wooden shelf. A hit target drops and dims;
// a standing target is bright cream with a red letter. The shelf carries a
// bank badge at its right end: ×1 after the first completion this ball,
// ×2 once the second completion has started GRAND MIDWAY — the badge is the
// player's progress toward the second rung, next to the letters it counts.
// While MIDWAY CROWN is live the whole bank re-stands in gold with a halo:
// the crown is the table's top state, and the letters say so at a glance.
function drawBank(ctx, bank, crown) {
  const crowned = crown && crown.active;
  ctx.save();
  ctx.fillStyle = PALETTE.wood;
  roundRect(ctx, 224, 786, 512, 58, 10);
  ctx.fill();
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 3;
  ctx.stroke();
  // No shelf label: the R-I-N-G-S letters are the label, and a label above
  // the shelf collides with the booth row's name bands.
  for (const tgt of bank.targets) {
    const dropY = crowned ? tgt.y : tgt.y + tgt.fall * 22;
    ctx.save();
    ctx.fillStyle = crowned ? '#fff3d6' : (tgt.down ? '#3d2712' : (tgt.flash > 0 ? '#fff3d6' : '#ffe9a8'));
    ctx.strokeStyle = '#3a1c07';
    ctx.lineWidth = 2;
    if (crowned) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 24; }
    else if (tgt.flash > 0) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 20; }
    roundRect(ctx, tgt.x, dropY, tgt.w, tgt.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = crowned ? '#6d1a2d' : (tgt.down ? '#8a6a3a' : '#6d1a2d');
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tgt.letter, tgt.x + tgt.w / 2, dropY + tgt.h / 2 + 1);
    ctx.restore();
  }
  // Bank badge: completions this ball, on the shelf's free right end.
  if (bank.completions > 0) {
    const second = bank.completions >= 2;
    ctx.save();
    ctx.fillStyle = second ? '#fff3d6' : '#ffc93c';
    if (second) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16; }
    roundRect(ctx, 692, 798, 38, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#6d1a2d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`×${bank.completions}`, 711, 810);
    ctx.restore();
  }
  ctx.restore();
}

// CAROUSEL spinner: a carousel horse bar on its pivot, turning with the
// spin — anchored to the table on a round mount plate with a ground shadow,
// so it reads as a physical object, never a floating capsule. The bar is
// warm red now, part of the one palette; the hub stays gold.
function drawSpinner(ctx, spinner) {
  // Mount plate + ground shadow: the carousel's base, under the bar.
  ctx.save();
  ctx.fillStyle = 'rgba(28, 13, 2, 0.45)';
  ctx.beginPath();
  ctx.ellipse(spinner.x, spinner.y + 8, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5f3a17';
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(spinner.x, spinner.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Bolt ring on the plate.
  ctx.fillStyle = '#ffc93c';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.arc(spinner.x + Math.cos(a) * 19, spinner.y + Math.sin(a) * 19, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(spinner.x, spinner.y);
  ctx.rotate(spinner.angle);
  ctx.fillStyle = '#e63946';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  if (spinner.flash > 0) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18; }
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

// Paint every feature, in table order top to bottom.
export function drawFeatures(ctx, game) {
  drawRollovers(ctx, game.table.rollovers);
  drawPoppers(ctx, game.poppers, game.crown && game.crown.active);
  drawBooths(ctx, game.tour);
  drawBank(ctx, game.bank, game.crown);
  drawStarTargets(ctx, game.stars);
  drawSpinner(ctx, game.spinner);
  drawSlings(ctx, game.table.slings);
}
