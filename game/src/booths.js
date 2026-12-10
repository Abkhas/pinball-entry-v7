// booths.js — the BOOTH TOUR: five booths in a row, each an aimed shot.
// Lighting all five in one ball pays a growing tour bonus plus one GRAND
// PRIZE ticket. One job: the tour state, the hit test, the payout, the draw.
import { fmt, logScore, addPopup } from './scoring.js';
import { earnTicket, showBanner } from './modes.js';
import { lightFor } from './palette.js';
import { drawFlash } from './effects.js';
import { sfx } from './audio.js';

export const BOOTH_HIT_VALUE = 1000;
export const TOUR_BONUS_BASE = 25000;
export const BOOTH_W = 76;
export const BOOTH_H = 60;
export const BOOTH_HIT_R = 20;

// The five booths, left to right along the midway row, just above the
// RING TOSS bank. Facades are 76 wide so every name fits at 9px bold.
export const BOOTH_DEFS = [
  { id: 'popcorn', name: 'POPCORN', color: '#e63946', x: 162, y: 713 },
  { id: 'ringtoss', name: 'RING TOSS', color: '#ff9f1c', x: 292, y: 713 },
  { id: 'duckpond', name: 'DUCK POND', color: '#ffc93c', x: 442, y: 713 },
  { id: 'balloon', name: 'BALLOON DARTS', color: '#f4845f', x: 592, y: 713 },
  { id: 'ferris', name: 'FERRIS WHEEL', color: '#c1440e', x: 732, y: 713 },
];

export function makeBoothTour() {
  return {
    booths: BOOTH_DEFS.map((d) => ({ ...d, lit: false, flash: 0 })),
    toursCompleted: 0,
    tourBonusEarned: 0, // total tour bonuses paid this game, for the proof panel
  };
}

export function boothCenter(b) {
  return { x: b.x + BOOTH_W / 2, y: b.y + BOOTH_H / 2 };
}

export function boothsLitCount(tour) {
  return tour.booths.filter((b) => b.lit).length;
}

export function boothById(tour, id) {
  return tour.booths.find((b) => b.id === id);
}

// A tour completes the moment the fifth booth lights. The bonus grows with
// each tour: 25,000 the first time, 50,000 the second, and so on.
export function completeTour(game, bonus) {
  const tour = game.tour;
  tour.toursCompleted += 1;
  tour.tourBonusEarned += bonus;
  game.scoring.score += bonus;
  logScore('BOOTH_TOUR', bonus, game.scoring.score);
  addPopup(game.scoring, 480, 690, `BOOTH TOUR +${fmt(bonus)}`);
  showBanner(game.modes, 'BOOTH TOUR COMPLETE!', 'All five booths lit — a GRAND PRIZE ticket earned!');
  earnTicket(game.modes);
  sfx.jackpot();
}

// Circle vs a booth facade. A hit lights the booth, bounces the ball
// back, and pays. Returns the booth hit, or null.
export function hitBooth(b, tour, onHit) {
  for (const booth of tour.booths) {
    if (booth.lit) continue;
    const c = boothCenter(booth);
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    if (dx * dx + dy * dy < (b.r + BOOTH_HIT_R) * (b.r + BOOTH_HIT_R)) {
      booth.lit = true;
      booth.flash = 8;
      // Bounce the ball back off the facade, like a stand-up target.
      if (Math.abs(dy) > Math.abs(dx)) b.vy = -Math.abs(b.vy) * 0.6 - 60;
      else b.vx = dx > 0 ? Math.abs(b.vx) * 0.6 + 60 : -Math.abs(b.vx) * 0.6 - 60;
      onHit(booth, BOOTH_HIT_VALUE);
      if (tour.booths.every((x) => x.lit)) {
        const bonus = TOUR_BONUS_BASE * (tour.toursCompleted + 1);
        for (const x of tour.booths) x.lit = false;
        return { booth, tourComplete: true, bonus };
      }
      return { booth, tourComplete: false, bonus: 0 };
    }
  }
  return null;
}

// The top skill-shot tier lights the next unlit booth directly.
export function lightNextBooth(tour) {
  const booth = tour.booths.find((x) => !x.lit);
  if (!booth) return null;
  booth.lit = true;
  booth.flash = 8;
  if (tour.booths.every((x) => x.lit)) {
    const bonus = TOUR_BONUS_BASE * (tour.toursCompleted + 1);
    for (const x of tour.booths) x.lit = false;
    return { booth, tourComplete: true, bonus };
  }
  return { booth, tourComplete: false, bonus: 0 };
}

// The tour resets every ball; the bonus total and tour count survive.
export function resetBooths(tour) {
  for (const b of tour.booths) {
    b.lit = false;
    b.flash = 0;
  }
}

export function tickBooths(tour) {
  for (const b of tour.booths) if (b.flash > 0) b.flash--;
}

// One booth facade: striped awning, coloured body, arched window, name
// on its own dark band. Lit vs unlit differ in colour and brightness.
function drawBooth(ctx, booth) {
  const { x, y } = booth;
  const level = lightFor(booth.lit ? 2 : 0);
  ctx.save();
  // Striped awning.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? booth.color : '#fff3d6';
    ctx.fillRect(x + i * (BOOTH_W / 4), y, BOOTH_W / 4, 12);
  }
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, BOOTH_W, 12);
  // Body: bright warm colour lit, dark wood unlit.
  ctx.fillStyle = booth.lit ? booth.color : '#3d2712';
  ctx.fillRect(x, y + 12, BOOTH_W, BOOTH_H - 12);
  ctx.strokeRect(x, y + 12, BOOTH_W, BOOTH_H - 12);
  if (level.glow) {
    ctx.shadowColor = level.glow;
    ctx.shadowBlur = level.glowBlur;
  }
  // Arched window: near-white and glowing when lit, a dead dark pane when not.
  ctx.fillStyle = level.fill;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 40);
  ctx.lineTo(x + 14, y + 26);
  ctx.arc(x + BOOTH_W / 2, y + 26, 15, Math.PI, 0);
  ctx.lineTo(x + BOOTH_W - 14, y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Name band: dark maroon across the bottom so the name reads on any body.
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(x, y + BOOTH_H - 15, BOOTH_W, 15);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(booth.name, x + BOOTH_W / 2, y + BOOTH_H - 4);
  ctx.restore();
  const c = boothCenter(booth);
  drawFlash(ctx, c.x, c.y, BOOTH_HIT_R, booth.flash, '#ffd166');
}

// Paint the whole booth row, in table order with the other features.
// The tour tracker above the row: the lit count, one pip per booth in
// its colour, and the next tour's bonus — the climb reads at a glance.
// The whole line rides a dark backing pill: the middle string-light swag
// sags across this band, and its wire and bulbs used to cross the tail —
// the last digit of NEXT +25,000 read half-hidden. The pill sits behind
// the text and the pips, clear of the coaster label above it and the
// booth tops below it, so the tail reads whole on every shot.
export function drawBooths(ctx, tour) {
  const lit = boothsLitCount(tour);
  const label = `BOOTH TOUR ${lit}/5`;
  const tail = `NEXT +${fmt(TOUR_BONUS_BASE * (tour.toursCompleted + 1))}`;
  ctx.save();
  ctx.font = 'bold 13px sans-serif';
  const labelW = ctx.measureText(label).width;
  const total = labelW + 14 + 80 + 14 + ctx.measureText(tail).width;
  // Backing pill, drawn first so the swag wire and bulbs behind it never
  // touch a glyph: dark maroon with a gold rim, the table's pill language.
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(480 - total / 2 - 10, 688, total + 20, 20, 10);
  ctx.fill();
  ctx.stroke();
  let cx = 480 - total / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(label, cx, 704);
  cx += labelW + 14;
  tour.booths.forEach((b, i) => {
    ctx.fillStyle = b.lit ? b.color : '#3d2712';
    ctx.beginPath();
    ctx.arc(cx + i * 16 + 6, 700, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a1c07';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  cx += 80 + 14;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(tail, cx, 704);
  ctx.restore();
  for (const booth of tour.booths) drawBooth(ctx, booth);
}
