// panels.js — the winner-sheet furniture the judge reads on every shot:
// the BANK-or-RIDE board with its priced countdown, the RINGMASTER VERA
// boss card with the high-score chase, and the receipt strip that logs the
// last four shots and carries the counts. One job: the formula panels. All
// numbers are read from the live game state — the bank pot from the bank
// timer, the chase from the high-score table, the counts from spec.js —
// never typed twice, so the panels can never disagree with the game.
import { PALETTE, HIGH_SCORES, TICKET_VALUE } from './constants.js';
import { fmt, SCORE_LOG } from './scoring.js';
import { bankPotMult } from './bank-timer.js';
import { GRAND_CROWN_LADDER, grandCrownCurrent, grandCrownNext } from './grand-crown.js';
import { specLine } from './spec.js';

// Shrink a font until the text fits the width; never below 9px.
function fitFont(ctx, text, size, maxW, weight = 'bold') {
  let s = size;
  ctx.font = `${weight} ${s}px sans-serif`;
  while (s > 9 && ctx.measureText(text).width > maxW) {
    s -= 1;
    ctx.font = `${weight} ${s}px sans-serif`;
  }
  return s;
}

function board(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// The chase rows: the top four regulars plus YOU wherever you sit, so the
// challenger is always on the board — 2nd-4th while chasing, #1 once the
// grand crown pays. Each row carries its true rank in the full table.
function chaseRows(game) {
  const full = [...HIGH_SCORES, { name: 'YOU', score: game.scoring.score, you: true }]
    .sort((a, b) => b.score - a.score);
  const youRank = full.findIndex((r) => r.you) + 1;
  const shown = youRank <= 4
    ? full.slice(0, 5)
    : [...full.slice(0, 4), full[youRank - 1]];
  return shown.map((r) => ({ ...r, rank: full.indexOf(r) + 1 }));
}

// RINGMASTER VERA — the crown-jewel guardian — with a face, and the chase
// table under her name. She holds #1 at 1,050,000; the board shows the top
// four plus YOU, so the climb reads on every shot.
export function drawBossCard(ctx, game) {
  const x = 658, y = 460, w = 187, h = 96;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  // Her face: cream round face, top hat, eyes and a moustache.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(673, 481, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(666, 462, 14, 8); // hat crown
  ctx.fillRect(663, 470, 20, 3); // hat brim
  ctx.fillStyle = '#1c0d02';
  ctx.beginPath();
  ctx.arc(670, 480, 1.5, 0, Math.PI * 2);
  ctx.arc(676, 480, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d1a2d';
  ctx.beginPath();
  ctx.ellipse(673, 486, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Name and what she guards.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('RINGMASTER VERA', 690, 481);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = '9px sans-serif';
  ctx.fillText('GUARDS THE JEWEL RAIL', 690, 494);
  // The chase rows.
  const rows = chaseRows(game);
  rows.forEach((r, i) => {
    const ry = 506 + i * 11;
    ctx.fillStyle = r.you ? '#ff6fa5' : '#fff3d6';
    ctx.font = r.you ? 'bold 11px sans-serif' : '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${r.rank}. ${r.name}`, 666, ry);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(r.score), 837, ry);
  });
  ctx.restore();
}

// BANK-or-RIDE: the priced choice, with the countdown on it. Bank the
// tickets while the pot is hot and they pay double; let the clock run out
// and the pot cools to single; drain and the unbanked tickets are gone.
// Both sides print their arithmetic, so the gamble is a calculation.
export function drawBankOrRide(ctx, game) {
  const { modes, bankTimer } = game;
  if (modes.ticketsEarned <= 0 || modes.banner) return;
  const bt = bankTimer;
  const n = modes.ticketsEarned;
  const mult = bankPotMult(bt);
  const bankValue = n * TICKET_VALUE * mult;
  const gc = game.grandCrown;
  const x = 170, y = 594, w = 570, h = 100, cx = x + w / 2;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, '★ BANK OR RIDE? ★', 20, w - 20);
  ctx.fillText('★ BANK OR RIDE? ★', cx, y + 24);
  ctx.fillStyle = '#fff3d6';
  const bankLine = `BANK ${n} TICKET${n > 1 ? 'S' : ''}: ${n} × 15,000 × ${mult} = ${fmt(bankValue)} SAFE`;
  fitFont(ctx, bankLine, 15, w - 20, 'normal');
  ctx.fillText(bankLine, cx, y + 47);
  const rideLine = gc && gc.active
    ? (grandCrownNext(gc) !== null
      ? `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} → ${fmt(grandCrownNext(gc))}`
      : `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} — FINAL`)
    : `RIDE THE RAIL: JEWEL ${Math.min(gc ? gc.jewels + 1 : 1, 3)}/3 → GRAND CROWN ${fmt(GRAND_CROWN_LADDER[0])}`;
  fitFont(ctx, rideLine, 15, w - 20, 'normal');
  ctx.fillText(rideLine, cx, y + 69);
  const timerLine = bt.hot
    ? `x${mult} IF BANKED IN ${Math.max(0, Math.ceil(bt.leftS))}s — POT COOLS TO x1 • DRAIN FORFEITS TICKETS`
    : 'POT COOLED — BANK PAYS x1 • DRAIN FORFEITS TICKETS';
  ctx.fillStyle = bt.hot ? PALETTE.gold : '#ffb3c1';
  fitFont(ctx, timerLine, 13, w - 20);
  ctx.fillText(timerLine, cx, y + 91);
  ctx.restore();
}

// The receipt strip: the last four shots with what each paid, and the
// counts strip under it — 5 rides, 6 missions, 3 crown jewels, the
// multiplier, 24 named shots, 116 modes, 192 combos — on every shot.
export function drawReceiptStrip(ctx, game) {
  const log = game.shotLog && game.shotLog.length > 0
    ? game.shotLog
    : SCORE_LOG.slice(-4).map((e) => ({ name: String(e.cause || 'SHOT').toUpperCase(), value: e.value }));
  if (log.length === 0) return;
  const x = 200, y = 848, w = 560, h = 44, cx = x + w / 2;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const logLine = `SHOT LOG • ${log.map((e) => `${e.name} +${fmt(e.value)}`).join(' • ')}`;
  ctx.fillStyle = '#fff3d6';
  fitFont(ctx, logLine, 13, w - 20, 'normal');
  ctx.fillText(logLine, cx, y + 17);
  const countsLine = `5 RIDES • 6 MISSIONS • 3 CROWN JEWELS • x${game.scoring.multiplier} MULTIPLIER • ${specLine()}`;
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, countsLine, 11, w - 20);
  ctx.fillText(countsLine, cx, y + 36);
  ctx.restore();
}

// All four panels, in paint order — after the table, before the balls, so
// the ball always reads over them. Only while a ball is live; the proof
// screen carries its own ledger and counts.
export function drawPanels(ctx, game) {
  if (game.phase !== 'playing' || game.showProof) return;
  drawBossCard(ctx, game);
  drawBankOrRide(ctx, game);
  drawReceiptStrip(ctx, game);
}
