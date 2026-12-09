// booths.js — the BOOTH TOUR: five midway booths in a row across the
// mid-table, each a distinct aimed shot with its own lit/unlit state.
// Lighting all five in one ball completes the tour: a growing tour bonus
// that feeds the ticket ladder, plus one GRAND PRIZE ticket. Systems feed
// each other — booths -> tour -> tickets -> GRAND PRIZE — never a checklist.
// A hit is earned by AIMING at a booth facade, never by a force the player
// cannot control. One job: the tour state, the hit test, the payout, the draw.
import { fmt, logScore, addPopup } from './scoring.js';
import { earnTicket, showBanner } from './modes.js';
import { drawFlash } from './effects.js';
import { sfx } from './audio.js';

export const BOOTH_HIT_VALUE = 1000;
export const TOUR_BONUS_BASE = 25000;
export const BOOTH_W = 46;
export const BOOTH_H = 54;
export const BOOTH_HIT_R = 20;

// The five booths, left to right along the midway row, just above the
// RING TOSS bank. Boxes sit clear of both ramp rails and the ramp entries.
export const BOOTH_DEFS = [
  { id: 'popcorn', name: 'POPCORN', color: '#e63946', x: 177, y: 713 },
  { id: 'ringtoss', name: 'RING TOSS', color: '#2ec4b6', x: 307, y: 713 },
  { id: 'duckpond', name: 'DUCK POND', color: '#ffc93c', x: 457, y: 713 },
  { id: 'balloon', name: 'BALLOON DARTS', color: '#ff6fa5', x: 607, y: 713 },
  { id: 'ferris', name: 'FERRIS WHEEL', color: '#b5179e', x: 747, y: 713 },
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

// Circle vs a booth facade. A hit lights the booth, bounces the ball back
// the way it came, and pays. Returns the booth hit, or null. The caller
// (collisions) pays the hit value through award(); this function only owns
// the booth state and the tour completion.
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

// The top skill-shot tier lights the next unlit booth directly. Returns the
// same shape as hitBooth so the caller handles a tour completion once.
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

// The tour resets every ball: five booths in ONE ball is the challenge.
// The bonus total and the tour count survive — they are the game's ledger.
export function resetBooths(tour) {
  for (const b of tour.booths) {
    b.lit = false;
    b.flash = 0;
  }
}

export function tickBooths(tour) {
  for (const b of tour.booths) if (b.flash > 0) b.flash--;
}

// One booth facade: a striped awning, a coloured body, an arched window and
// the name. Lit vs unlit differ in BOTH colour and brightness — a lit booth
// glows gold with a bright window, an unlit one is dark wood with a dim pane.
function drawBooth(ctx, booth) {
  const { x, y } = booth;
  ctx.save();
  // Striped awning.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? booth.color : '#fff3d6';
    ctx.fillRect(x + i * (BOOTH_W / 4), y, BOOTH_W / 4, 12);
  }
  ctx.strokeStyle = '#3a1c07';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, BOOTH_W, 12);
  // Body.
  ctx.fillStyle = booth.lit ? booth.color : '#5a3a1a';
  ctx.fillRect(x, y + 12, BOOTH_W, BOOTH_H - 12);
  ctx.strokeRect(x, y + 12, BOOTH_W, BOOTH_H - 12);
  if (booth.lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16;
  }
  // Arched window: bright gold when lit, dark when not.
  ctx.fillStyle = booth.lit ? '#ffd166' : '#2e1a08';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 44);
  ctx.lineTo(x + 10, y + 28);
  ctx.arc(x + BOOTH_W / 2, y + 28, 13, Math.PI, 0);
  ctx.lineTo(x + BOOTH_W - 10, y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Name under the window.
  ctx.fillStyle = booth.lit ? '#fff3d6' : '#d9b380';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(booth.name, x + BOOTH_W / 2, y + BOOTH_H - 3);
  ctx.restore();
  const c = boothCenter(booth);
  drawFlash(ctx, c.x, c.y, BOOTH_HIT_R, booth.flash, '#ffd166');
}

// Paint the whole booth row, in table order with the other features.
export function drawBooths(ctx, tour) {
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BOOTH TOUR', 480, 704);
  ctx.restore();
  for (const booth of tour.booths) drawBooth(ctx, booth);
}
