// midway-dressing.js — the carnival set dressing that fills the mid-table:
// string-light swags, pennant strings, a popcorn cart, a candy cart and a
// dunk tank, and sawdust the crowd has walked on. One job: make the middle
// of the table as dense as the edges, painted behind the ramps so nothing
// here ever covers a target, a lane or a label. Every light is warm
// gold/amber — the one palette.
// The candy cart carries its own prize lamp above it: the pill names the
// NEXT prize the cart lane pays, so the gamble reads from the top of the
// table. The dunk tank carries its pill below it — the VERA card sits
// above the tank — naming the NEXT dunk prize, with three hit lamps on
// the tank's base showing the hits toward it.
import { WARM_LIGHTS } from './palette.js';
import { fmt } from './scoring.js';
import { fitFont } from './panels.js';
import { nextCandyPrize } from './candy.js';
import { nextDunkPrize, DUNK_HITS_TO_DUNK } from './dunk.js';

const LIGHT_COLORS = WARM_LIGHTS;

// A swag of midway string lights: a sagging wire with coloured bulbs;
// `jackpotLit` turns them gold with double glow.
function drawSwag(ctx, x0, y0, x1, y1, sag, t, jackpotLit) {
  ctx.save();
  ctx.strokeStyle = '#2e1a08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  ctx.stroke();
  const bulbs = 9;
  for (let i = 0; i < bulbs; i++) {
    const u = i / (bulbs - 1);
    const bx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1;
    const by = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + sag) + u * u * y1;
    const c = jackpotLit ? '#ffd166' : LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.save();
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3 + i * 1.7);
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = jackpotLit ? 16 : 8;
    ctx.beginPath();
    ctx.arc(bx, by + 6, jackpotLit ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// A popcorn cart: striped awning and body, popcorn over the rim, a sign.
function drawPopcornCart(ctx, x, y) {
  ctx.save();
  const w = 86;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#fff3d6';
    ctx.fillRect(x + i * (w / 5), y + 22, w / 5, 34);
  }
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y + 22, w, 34);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#fff3d6';
    ctx.fillRect(x - 4 + i * ((w + 8) / 5), y, (w + 8) / 5, 16);
  }
  ctx.strokeRect(x - 4, y, w + 8, 16);
  ctx.fillStyle = '#fff3d6';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + 10 + i * 17, y + 20, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a1c07';
  ctx.beginPath();
  ctx.arc(x + 14, y + 62, 6, 0, Math.PI * 2);
  ctx.arc(x + w - 14, y + 62, 6, 0, Math.PI * 2);
  ctx.fill();
  // Sign band across the body.
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(x, y + 34, w, 18);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POPCORN', x + w / 2, y + 47);
  ctx.restore();
}

// A candy-floss cart: warm amber and cream, pink floss puffs on sticks.
function drawCandyCart(ctx, x, y) {
  ctx.save();
  const w = 86;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ff9f1c' : '#fff3d6';
    ctx.fillRect(x + i * (w / 5), y + 22, w / 5, 34);
  }
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y + 22, w, 34);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ff9f1c' : '#fff3d6';
    ctx.fillRect(x - 4 + i * ((w + 8) / 5), y, (w + 8) / 5, 16);
  }
  ctx.strokeRect(x - 4, y, w + 8, 16);
  for (let i = 0; i < 3; i++) {
    const px = x + 16 + i * 27;
    ctx.strokeStyle = '#7a4a22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, y + 22);
    ctx.lineTo(px, y + 2);
    ctx.stroke();
    ctx.fillStyle = '#ff8fb3';
    ctx.beginPath();
    ctx.arc(px, y - 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a1c07';
  ctx.beginPath();
  ctx.arc(x + 14, y + 62, 6, 0, Math.PI * 2);
  ctx.arc(x + w - 14, y + 62, 6, 0, Math.PI * 2);
  ctx.fill();
  // Sign band across the body.
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(x, y + 34, w, 18);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CANDY', x + w / 2, y + 47);
  ctx.restore();
}

// A string of triangular pennants hanging from a short diagonal line.
function drawPennants(ctx, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = '#2e1a08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  const n = 5;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const px = x0 + (x1 - x0) * u;
    const py = y0 + (y1 - y0) * u;
    ctx.fillStyle = LIGHT_COLORS[(i + 2) % LIGHT_COLORS.length];
    ctx.beginPath();
    ctx.moveTo(px - 8, py + 2);
    ctx.lineTo(px + 8, py + 2);
    ctx.lineTo(px, py + 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3a1c07';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

// The CANDY CART's prize lamp: a pill above the cart naming the NEXT prize
// the lane pays — 10,000, then 25,000, then 50,000, then the EXTRA BALL.
// It sits where the top-right pennant string hung: the prize is the sign
// now, clear of the BANK board to its left, the orbit lane to its right and
// the swag below it. Gold-bordered, glowing when the top prize is lit or
// a prize has just been collected.
function drawCandyPrizePill(ctx, game) {
  const cart = game.candy;
  if (!cart) return;
  const prize = nextCandyPrize(cart);
  const text = prize.extra ? 'CANDY • ★ EXTRA BALL' : `CANDY • ${fmt(prize.value)}`;
  const x = 743, y = 492, w = 102, h = 22;
  ctx.save();
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = prize.extra ? '#fff3d6' : '#ffc93c';
  ctx.lineWidth = 2;
  if (cart.flash > 0 || prize.extra) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = prize.extra ? '#fff3d6' : '#ffd166';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, text, 12, w - 10);
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// The DUNK TANK's prize pill: below the tank, naming the NEXT dunk prize
// — 25,000, then 50,000, then 100,000, then the 250,000 top rung. It sits
// between the coaster arc above it and the booth-tour tracker below it,
// clear of the popcorn cart to its left and the coaster trestle to its
// right. Gold-bordered, glowing when the top rung is lit or a dunk has
// just landed.
function drawDunkPrizePill(ctx, game) {
  const tank = game.dunk;
  if (!tank) return;
  const prize = nextDunkPrize(tank);
  const top = prize.value === 250000;
  const text = `DUNK • ${fmt(prize.value)}`;
  const x = 152, y = 658, w = 102, h = 22;
  ctx.save();
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = top ? '#fff3d6' : '#ffc93c';
  ctx.lineWidth = 2;
  if (tank.flash > 0 || tank.dunkFlash > 0 || top) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = top ? '#fff3d6' : '#ffd166';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, text, 12, w - 10);
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// A dunk tank: a glass tank of teal water in a wooden frame, a clown on a
// hinged seat above the water, a red target button on the glass, and three
// hit lamps on the base. The clown leans further toward the water with
// every hit — the seat holds until the third — and a dunk drops him in,
// seat down, splash rings and all.
function drawDunkTank(ctx, game) {
  const tank = game.dunk;
  const x = 160, y = 592, w = 86, h = 62;
  ctx.save();
  // Glass.
  ctx.fillStyle = 'rgba(76, 201, 240, 0.25)';
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  // Water: teal, the lower two-thirds, with a wave line on top.
  ctx.fillStyle = 'rgba(46, 196, 182, 0.55)';
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 28);
  ctx.quadraticCurveTo(x + w / 2, y + 22, x + w - 3, y + 28);
  ctx.lineTo(x + w - 3, y + h - 3);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.closePath();
  ctx.fill();
  // Wooden top frame with the name, right-aligned — the clown sits on the
  // left of the frame, so a centred name would hide behind his head.
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(x - 2, y - 6, w + 4, 10);
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 6, w + 4, 10);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('DUNK', x + w - 4, y + 2);
  // Target button on the glass, above the water: red with a white ring,
  // glowing on a hit.
  const bx = x + 12, by = y + 22;
  if (tank && tank.flash > 0) {
    ctx.shadowColor = '#ff5d8f';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = tank && tank.flash > 0 ? '#ff5d8f' : '#e63946';
  ctx.beginPath();
  ctx.arc(bx, by, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // The hinged seat: level while the clown sits, dropped once he is dunked.
  const dunked = tank && tank.dunkFlash > 0;
  const px = x + 8, py = y + 20;
  const ex = dunked ? px + 28 : px + 32;
  const ey = dunked ? py + 14 : py;
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  // The clown: cream face, red afro puffs, striped shirt, leaning toward
  // the water with every hit — or in the water, splash rings and all.
  if (tank) {
    const lean = dunked ? 0 : (tank.hits || 0) * 3;
    const cx = dunked ? x + w / 2 : x + 28 + lean;
    const cy = dunked ? y + 42 : y + 2;
    if (dunked) {
      ctx.strokeStyle = 'rgba(255, 243, 214, 0.8)';
      ctx.lineWidth = 2;
      const prog = 1 - tank.dunkFlash / 180;
      for (const [r0, a0] of [[10, 0.7], [16, 0.45]]) {
        ctx.globalAlpha = Math.max(0, a0 - prog * 0.5);
        ctx.beginPath();
        ctx.arc(cx, cy + 4, r0 + prog * 8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // Afro puffs.
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 3, 4, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    // Face.
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    // Nose.
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 2, 0, Math.PI * 2);
    ctx.fill();
    // Striped shirt.
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(cx, cy + 11, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(cx - 6, cy + 9, 12, 2);
  }
  // Wooden base bar with the three hit lamps: gold for a hit landed, dark
  // for one still to come. The lamps ride the left of the bar — the coaster
  // arc crosses the bar's right end, so lamps there would hide behind it.
  ctx.fillStyle = '#5f3a17';
  ctx.fillRect(x - 2, y + h - 6, w + 4, 6);
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 2, y + h - 6, w + 4, 6);
  if (tank) {
    for (let i = 0; i < DUNK_HITS_TO_DUNK; i++) {
      const lx = x + 12 + i * 16, ly2 = y + h - 3;
      ctx.fillStyle = i < tank.hits ? '#ffc93c' : '#241420';
      if (i < tank.hits) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(lx, ly2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Paint all the mid-table dressing, in one call, behind the ramps. The
// candy cart sits at y 556, above the coaster ramp's crossing, so its CANDY
// sign reads whole; the middle swag rides at 688, clear of the BOOTH TOUR
// title at 704; every swag stops short of the TICKET STARS, so no bulb
// ever covers a star or its TICKET band.
export function drawMidwayDressing(ctx, game, t) {
  const jackpotLit = game.modes.jackpotLit;
  drawSwag(ctx, 120, 600, 300, 640, 34, t, jackpotLit);
  drawSwag(ctx, 748, 542, 844, 528, 26, t, jackpotLit);
  drawSwag(ctx, 280, 688, 680, 688, 36, t, jackpotLit);
  drawSwag(ctx, 120, 868, 258, 890, 24, t, jackpotLit);
  drawSwag(ctx, 702, 890, 840, 868, 24, t, jackpotLit);
  drawPennants(ctx, 250, 662, 320, 702);
  drawCandyPrizePill(ctx, game);
  drawPennants(ctx, 120, 700, 240, 760);
  drawPennants(ctx, 720, 760, 840, 700);
  drawPennants(ctx, 300, 862, 420, 880);
  drawPennants(ctx, 540, 880, 660, 862);
  // The right inlane gets the same low dressing the left inlane got from
  // its JACKPOT insert — a pennant string low in the channel. No lamp, no
  // label: the JACKPOT lane is the left lane only.
  drawPennants(ctx, 700, 1000, 800, 955);
  drawSawdustClumps(ctx);
  drawLightBeams(ctx, t);
  drawPopcornCart(ctx, 58, 628);
  drawCandyCart(ctx, 748, 556);
  // The dunk tank sits low on the left mid-table, under the VERA card and
  // above the coaster crossing, its pill below it between the coaster arc
  // and the booth-tour tracker — the tank, the seat and the clown all read
  // whole, clear of the card, the cart and the trestle.
  drawDunkTank(ctx, game);
  drawDunkPrizePill(ctx, game);
}

// Sawdust clumps: darker and lighter patches trampled into the mid-table,
// so the sawdust reads as a floor the crowd has walked on, not a flat fill.
function drawSawdustClumps(ctx) {
  ctx.save();
  const clumps = [
    [220, 880, 46, 14, 'rgba(90, 50, 10, 0.20)'],
    [700, 900, 58, 16, 'rgba(90, 50, 10, 0.20)'],
    [360, 980, 40, 12, 'rgba(224, 170, 106, 0.18)'],
    [620, 990, 44, 13, 'rgba(224, 170, 106, 0.18)'],
    [480, 1060, 60, 15, 'rgba(90, 50, 10, 0.16)'],
    [740, 1030, 42, 12, 'rgba(90, 50, 10, 0.16)'],
    [180, 1040, 36, 11, 'rgba(90, 50, 10, 0.18)'],
    [780, 1060, 38, 12, 'rgba(90, 50, 10, 0.18)'],
    [480, 600, 52, 13, 'rgba(224, 170, 106, 0.14)'],
    [240, 980, 44, 13, 'rgba(224, 170, 106, 0.16)'],
    [720, 980, 44, 13, 'rgba(224, 170, 106, 0.16)'],
    [340, 1010, 36, 11, 'rgba(90, 50, 10, 0.16)'],
    [620, 1010, 36, 11, 'rgba(90, 50, 10, 0.16)'],
  ];
  for (const [x, y, rx, ry, c] of clumps) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Warm light beams spilling down from the midway lamps at the top corners,
// over the dressing and under the features — the light the sawdust sits in.
function drawLightBeams(ctx, t) {
  ctx.save();
  for (const [x0, x1] of [[120, 300], [840, 660]]) {
    const g = ctx.createLinearGradient(x0, 560, x1, 1060);
    g.addColorStop(0, 'rgba(255, 201, 60, 0.08)');
    g.addColorStop(1, 'rgba(255, 201, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - 30, 560);
    ctx.lineTo(x0 + 30, 560);
    ctx.lineTo(x1 + 70, 1060);
    ctx.lineTo(x1 - 70, 1060);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
