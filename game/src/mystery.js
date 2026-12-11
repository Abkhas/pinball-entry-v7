// mystery.js — MYSTERY: a lit target paying a named escalating award.
// Rolling down both IN lanes in one ball lights the ? target, high on the
// right mid-table. A hit on it pays the next award on a fixed seven-step
// ladder, in order — 50,000, 100,000, 150,000, 250,000, EXTRA BALL,
// 500,000, LIGHT GRAND MIDWAY — then the ladder restarts. The lamp above
// the target names the next award, and seven pips under it show the steps
// collected this cycle. HURRY-UP prices HOW FAST; BANK CLOCK prices WHEN;
// MYSTERY prices WHAT you get.
import { fmt, logScore, addPopup, registerAimedHit } from './scoring.js';
import { showBanner } from './modes.js';
import { startGrandMidway } from './grandmidway.js';
import { drawFlash } from './effects.js';
import { sfx } from './audio.js';

export const MYSTERY_X = 770;
export const MYSTERY_Y = 420;
export const MYSTERY_R = 28;

// The IN lanes: the whole channel, from the divider rail to the sling tip,
// just above the slings — a ball rolling down the lane crosses it, a ball
// bouncing off a sling never reaches it.
export const MYSTERY_INLANE_RECTS = [
  { x0: 158, y0: 945, x1: 278, y1: 985 },
  { x0: 682, y0: 945, x1: 802, y1: 985 },
];

export const MYSTERY_PRIZES = [
  { label: '50,000', value: 50000 },
  { label: '100,000', value: 100000 },
  { label: '150,000', value: 150000 },
  { label: '250,000', value: 250000 },
  { label: 'EXTRA BALL', value: 0, extra: true },
  { label: '500,000', value: 500000 },
  { label: 'LIGHT GRAND MIDWAY', value: 0, grand: true },
];

export function makeMystery() {
  return {
    lit: false, // the ? target is lit: a hit pays the next award
    index: 0, // the award the lamp names next, 0..6
    collected: 0, // awards paid this game, for the proof ledger
    earned: 0, // point awards paid so far this game, for the proof ledger
    last: null, // the last award paid {number, label, value}, for receipt and proof
    inlanes: [
      { lit: false, armed: true },
      { lit: false, armed: true },
    ],
    flash: 0, // the ? target's hit flash
    armed: true, // a hit counts only on entry; re-arms once the ball leaves
  };
}

export function nextMysteryPrize(m) {
  if (!m) return MYSTERY_PRIZES[0];
  return MYSTERY_PRIZES[m.index % MYSTERY_PRIZES.length];
}

export function mysteryNumber(m) {
  if (!m) return 1;
  return (m.index % MYSTERY_PRIZES.length) + 1;
}

// A new ball starts the lamps dark; the ladder (index, earned, collected)
// survives the drain, like the candy cart's lamp and the dunk ladder.
export function resetMysteryForBall(m) {
  if (!m) return;
  m.lit = false;
  for (const lane of m.inlanes) {
    lane.lit = false;
    lane.armed = true;
  }
  m.armed = true;
}

// One IN lane: a ball rolling down through the channel lights it. When the
// second lane lights, MYSTERY lights too — unless multiball is live, in
// which case the pair is spent dark and the lamps reset, so a timed single
// target never opens while three balls are on the table.
export function hitInlane(game, side) {
  const m = game.mystery;
  if (!m) return false;
  const lane = m.inlanes[side];
  if (!lane || lane.lit || !lane.armed) return false;
  const r = MYSTERY_INLANE_RECTS[side];
  const inside = game.balls.some((b) => b.x > r.x0 && b.x < r.x1 && b.y > r.y0 && b.y < r.y1 && b.vy > 50);
  if (!inside) return false;
  lane.armed = false;
  lane.lit = true;
  sfx.rollover();
  addPopup(game.scoring, side === 0 ? 210 : 750, 930, side === 0 ? 'LEFT IN LIT' : 'RIGHT IN LIT');
  if (m.inlanes[0].lit && m.inlanes[1].lit) {
    if (game.modes.multiball || (game.grandMidway && game.grandMidway.active)) {
      m.inlanes[0].lit = false;
      m.inlanes[1].lit = false;
      m.inlanes[0].armed = true;
      m.inlanes[1].armed = true;
      return true;
    }
    m.lit = true;
    showBanner(game.modes, 'MYSTERY LIT!', `Hit the ? target — MYSTERY #${mysteryNumber(m)} pays ${nextMysteryPrize(m).label}!`);
    sfx.mysteryLit();
  }
  return true;
}

// The ? target: a hit pays only while it is lit, and only once per entry.
export function hitMysteryTarget(b, m) {
  if (!m || !m.lit || !m.armed) return null;
  const dx = b.x - MYSTERY_X;
  const dy = b.y - MYSTERY_Y;
  if (dx * dx + dy * dy >= (MYSTERY_R + b.r) * (MYSTERY_R + b.r)) return null;
  m.armed = false;
  m.flash = 8;
  return nextMysteryPrize(m);
}

// Pay the award, advance the ladder, and go dark until the lanes light it
// again. Points pay flat into the score and the receipt; the EXTRA BALL
// banks a fourth ball; LIGHT GRAND MIDWAY starts the multiball, or pays
// 500,000 flat if a multiball is somehow already live when it is hit.
export function collectMysteryPrize(game, prize) {
  const m = game.mystery;
  if (!m || !prize) return null;
  const n = mysteryNumber(m);
  registerAimedHit(game.scoring);
  let paid = 0;
  if (prize.extra) {
    game.extraBalls += 1;
    showBanner(game.modes, 'EXTRA BALL!', 'MYSTERY pays the top prize — one more ball!');
    addPopup(game.scoring, MYSTERY_X, MYSTERY_Y - 44, '★ EXTRA BALL ★');
    sfx.mysteryExtra();
  } else if (prize.grand) {
    if (!game.modes.multiball && !(game.grandMidway && game.grandMidway.active)) {
      startGrandMidway(game);
      addPopup(game.scoring, MYSTERY_X, MYSTERY_Y - 44, '★ MYSTERY #7 — GRAND MIDWAY LIT ★');
    } else {
      paid = 500000;
      m.earned += paid;
      game.scoring.score += paid;
      logScore('MYSTERY #7', paid, game.scoring.score);
      addPopup(game.scoring, MYSTERY_X, MYSTERY_Y - 44, 'MYSTERY #7 +500,000 — MIDWAY BUSY');
      sfx.mystery();
    }
  } else {
    paid = prize.value;
    m.earned += paid;
    game.scoring.score += paid;
    logScore(`MYSTERY #${n}`, paid, game.scoring.score);
    addPopup(game.scoring, MYSTERY_X, MYSTERY_Y - 44, `MYSTERY #${n} +${fmt(paid)}`);
    sfx.mystery();
  }
  m.last = { number: n, label: prize.label, value: paid };
  m.collected += 1;
  m.index = (m.index + 1) % MYSTERY_PRIZES.length;
  m.lit = false;
  m.armed = true; // the target is ready for the next lighting; the ball still
  // on it cannot collect again while the target is dark, and re-lighting
  // needs both IN lanes, which the ball has left by then.
  for (const lane of m.inlanes) {
    lane.lit = false;
    lane.armed = true;
  }
  return prize;
}

// Per-tick: re-arm the target once no ball is inside it, decay the flash.
export function tickMystery(game) {
  const m = game.mystery;
  if (!m) return;
  if (m.flash > 0) m.flash--;
  if (m.armed) return;
  const inside = (game.balls || []).some((b) => {
    const dx = b.x - MYSTERY_X;
    const dy = b.y - MYSTERY_Y;
    return dx * dx + dy * dy < (MYSTERY_R + b.r + 10) * (MYSTERY_R + b.r + 10);
  });
  if (!inside) m.armed = true;
}

// The HUD pill segment while the target is lit: the next award, naming
// the shot. Null when the target is dark.
export function mysteryPill(m) {
  if (!m) return null;
  const p = nextMysteryPrize(m);
  if (m.lit) return `❓ MYSTERY #${mysteryNumber(m)} — ${p.label} — HIT THE ? TARGET`;
  // Once the ladder has started, the HUD keeps naming the next award even
  // while the target is dark — the player always sees what the next light pays.
  if (m.collected > 0) return `❓ MYSTERY #${mysteryNumber(m)} — ${p.label}`;
  return null;
}

// The draw: the prize pill above the target, naming the next award; the ?
// target itself, pulsing gold while lit; and seven pips under it — filled
// for the steps collected this cycle, the next one bright while lit.
export function drawMystery(ctx, game) {
  const m = game.mystery;
  if (!m) return;
  const p = nextMysteryPrize(m);
  const n = mysteryNumber(m);
  ctx.save();
  const text = `MYSTERY #${n} — ${p.label}`;
  ctx.font = 'bold 12px sans-serif';
  const w = Math.max(120, ctx.measureText(text).width + 20);
  const x = MYSTERY_X - w / 2;
  const y = 366; // clear of the TRADE card above it and the ? target below
  const h = 22;
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = m.lit ? '#fff3d6' : '#ffc93c';
  ctx.lineWidth = 2;
  if (m.lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = m.lit ? '#fff3d6' : '#ffd166';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, MYSTERY_X, y + h / 2 + 1);
  const pulse = m.lit ? 0.6 + 0.4 * Math.sin(game.time * 6) : 1;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = m.lit ? '#ffd166' : '#3d2712';
  ctx.strokeStyle = m.lit ? '#fff3d6' : '#8a6a3a';
  ctx.lineWidth = 3;
  if (m.lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 22;
  }
  ctx.beginPath();
  ctx.arc(MYSTERY_X, MYSTERY_Y, MYSTERY_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = m.lit ? '#6d1a2d' : '#8a6a3a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('?', MYSTERY_X, MYSTERY_Y + 1);
  ctx.globalAlpha = 1;
  for (let i = 0; i < MYSTERY_PRIZES.length; i++) {
    const px = MYSTERY_X - 42 + i * 14;
    ctx.fillStyle = i < m.index ? '#ffd166' : (i === m.index && m.lit ? '#fff3d6' : '#241420');
    ctx.beginPath();
    ctx.arc(px, 462, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  drawFlash(ctx, MYSTERY_X, MYSTERY_Y, MYSTERY_R, m.flash, '#ffd166');
}
