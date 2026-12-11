// encore.js — the sixth rung, above LIGHT GRAND MIDWAY: ENCORE. The
// MYSTERY ladder's top award lights GRAND MIDWAY; collecting the GRAND
// MIDWAY jackpot — winning the grand — starts ENCORE, a 30-second second
// peak where the FERRIS WHEEL ramp and the JACKPOT lane pay an escalating
// ladder of 750,000, then 1,000,000, then 1,500,000. It outranks CHAMPION
// on the lane while live (the freshest, highest window pays first) but
// never blocks the MIDWAY CROWN's one-shot jackpot on the ramp. One rung
// per pass, re-arming only after every ball leaves the lane, like the
// other wizard ladders. The window counts down while a ball is live and
// freezes while the bonus counts down, like CHAMPION; completing the
// ladder ends it with a bow, and an un-won ladder simply closes.
import { showBanner } from './modes.js';
import { JACKPOT_LANE } from './grandmidway.js';
import { fmt } from './scoring.js';
import { sfx } from './audio.js';

export const ENCORE_LADDER = [750000, 1000000, 1500000];
export const ENCORE_DURATION_S = 30;
export const ENCORE_TOTAL = ENCORE_LADDER[0] + ENCORE_LADDER[1] + ENCORE_LADDER[2];
export const ENCORE_LANE_REARM_R = 80;

export function makeEncore() {
  return {
    active: false,
    rung: 0, // 0..2, the next ladder value to pay
    timeLeft: 0, // seconds left in the encore window
    collected: 0, // ladder jackpots paid this game
    earned: 0, // total value paid by the ladder
    laneArmed: true, // the lane pays one rung per pass
    flash: 0,
  };
}

export function encoreCurrent(e) {
  return ENCORE_LADDER[Math.min(e.rung, ENCORE_LADDER.length - 1)];
}

export function encoreNext(e) {
  return e.rung + 1 < ENCORE_LADDER.length ? ENCORE_LADDER[e.rung + 1] : null;
}

// Winning the GRAND MIDWAY jackpot starts the encore: the crowd wants
// one more number, at higher stakes than the grand itself.
export function startEncore(game) {
  const e = game.encore;
  if (!e || e.active) return;
  e.active = true;
  e.rung = 0;
  e.timeLeft = ENCORE_DURATION_S;
  e.laneArmed = true;
  showBanner(game.modes, 'ENCORE — THE CROWD WANTS MORE!', 'Three encore jackpots: 750,000 → 1,000,000 → 1,500,000 — FERRIS WHEEL and JACKPOT lane pay!');
  sfx.encore();
}

export function collectEncoreJackpot(game) {
  const e = game.encore;
  if (!e || !e.active) return 0;
  const value = encoreCurrent(e);
  e.collected += 1;
  e.earned += value;
  e.rung += 1;
  e.flash = 8;
  if (e.rung >= ENCORE_LADDER.length) {
    e.active = false;
    e.timeLeft = 0;
    showBanner(game.modes, 'ENCORE COMPLETE!', `All three encore jackpots — ${fmt(ENCORE_TOTAL)} — the midway bows to its grand champion!`);
  }
  sfx.encoreJackpot();
  return value;
}

export function tickEncore(game, dt) {
  const e = game.encore;
  if (!e) return;
  if (e.flash > 0) e.flash--;
  if (!e.laneArmed) {
    const inLane = game.balls.some((b) => {
      const dx = b.x - JACKPOT_LANE.x;
      const dy = b.y - JACKPOT_LANE.y;
      return dx * dx + dy * dy < ENCORE_LANE_REARM_R * ENCORE_LANE_REARM_R;
    });
    if (!inLane) e.laneArmed = true;
  }
  if (!e.active) return;
  e.timeLeft -= dt;
  if (e.timeLeft <= 0) {
    e.active = false;
    e.timeLeft = 0;
    showBanner(game.modes, 'ENCORE OVER', 'The encore window closed — win the GRAND MIDWAY jackpot again to re-light it.');
  }
}

// The HUD pill segment while the window is live: the current and next
// rung, with the seconds left.
export function encorePill(e) {
  if (!e || !e.active) return null;
  const next = encoreNext(e);
  return next !== null
    ? `★ ENCORE ${fmt(encoreCurrent(e))} → ${fmt(next)} • ${Math.max(0, Math.ceil(e.timeLeft))}s ★`
    : `★ ENCORE ${fmt(encoreCurrent(e))} — FINAL • ${Math.max(0, Math.ceil(e.timeLeft))}s ★`;
}

// The encore strip under the MYSTERY pips: locked, it names the ladder
// and what lights it; live, it names the current and next rung with the
// seconds left. One line, always on the table while a ball is live.
export function drawEncoreStrip(ctx, game) {
  const e = game.encore;
  if (!e) return;
  const x = 640, y = 468, w = 208, h = 18;
  ctx.save();
  ctx.fillStyle = 'rgba(22, 11, 51, 0.95)';
  ctx.strokeStyle = e.active ? '#fff3d6' : '#ffc93c';
  ctx.lineWidth = e.active ? 2 : 1;
  if (e.active) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 14;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = e.active
    ? (encoreNext(e) !== null
      ? `★ ENCORE ${fmt(encoreCurrent(e))} → ${fmt(encoreNext(e))} • ${Math.max(0, Math.ceil(e.timeLeft))}s ★`
      : `★ ENCORE ${fmt(encoreCurrent(e))} — FINAL • ${Math.max(0, Math.ceil(e.timeLeft))}s ★`)
    : '★ ENCORE 750k → 1M → 1.5M • WIN THE GRAND JACKPOT ★';
  let size = 10;
  ctx.font = `bold ${size}px sans-serif`;
  while (size > 7 && ctx.measureText(text).width > w - 12) {
    size -= 1;
    ctx.font = `bold ${size}px sans-serif`;
  }
  ctx.fillStyle = e.active ? '#fff3d6' : '#ffd166';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}
