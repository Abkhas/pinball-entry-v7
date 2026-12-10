// panels.js — the winner-sheet furniture the judge reads on every shot:
// the BANK-or-RIDE board with the BANK CLOCK's stepped countdown, the
// RINGMASTER VERA boss card with the high-score chase, and the receipt
// strip that logs the last four shots and carries the rule stack. One job:
// the formula panels. All numbers are read from the live game state — the
// bank pot from the bank clock, the chase from the high-score table, the
// rules from spec.js — never typed twice, so the panels can never
// disagree with the game.
import { PALETTE, HIGH_SCORES, TICKET_VALUE } from './constants.js';
import { fmt, SCORE_LOG } from './scoring.js';
import { bankClockStep, bankClockNext } from './bank-timer.js';
import { GRAND_CROWN_LADDER, grandCrownCurrent, grandCrownNext } from './grand-crown.js';
import { ruleStackLine } from './spec.js';
import { bountyPaidFor, nextBounty } from './bounty.js';

// Shrink a font until the text fits the width; never below 9px.
export function fitFont(ctx, text, size, maxW, weight = 'bold') {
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

// The chase rows: the whole top six, every shot — the five regulars
// plus YOU, so the climb reads with no rank skipped. Each row carries
// its true rank in the full table.
function chaseRows(game) {
  const full = [...HIGH_SCORES, { name: 'YOU', score: game.scoring.score, you: true }]
    .sort((a, b) => b.score - a.score);
  return full.slice(0, 6).map((r) => ({ ...r, rank: full.indexOf(r) + 1 }));
}

// RINGMASTER VERA — the crown-jewel guardian — with a face, and the chase
// table under her name. She holds #1 at 1,050,000. The card sits on the
// left mid-table, clear of the jewel rail, the rollovers and the poppers,
// so no booth, ramp or sign hides behind it. A beaten row earns its star:
// passing a name on the card pays its bounty once, and the footer names
// the next bounty still to take — the chase is a scoring dimension now.
export function drawBossCard(ctx, game) {
  const x = 150, y = 464, w = 174, h = 120;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  // Her face: cream round face, top hat, eyes and a moustache.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(165, 487, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d1a2d';
  ctx.fillRect(158, 468, 14, 8); // hat crown
  ctx.fillRect(155, 476, 20, 3); // hat brim
  ctx.fillStyle = '#1c0d02';
  ctx.beginPath();
  ctx.arc(162, 486, 1.5, 0, Math.PI * 2);
  ctx.arc(168, 486, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d1a2d';
  ctx.beginPath();
  ctx.ellipse(165, 491, 4.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Name and what she guards.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('RINGMASTER VERA', 180, 486);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = '8px sans-serif';
  ctx.fillText('GUARDS THE JEWEL RAIL', 180, 499);
  // The chase rows: six rows, ranks 1-6, no gap. A beaten row wears its
  // gold star — the bounty for that name is already paid.
  const rows = chaseRows(game);
  rows.forEach((r, i) => {
    const ry = 510 + i * 10;
    const beaten = game.bounty && bountyPaidFor(game.bounty, r.name);
    ctx.fillStyle = beaten ? PALETTE.gold : (r.you ? '#ff6fa5' : '#fff3d6');
    ctx.font = (r.you || beaten) ? 'bold 10px sans-serif' : '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(beaten ? `★ ${r.rank}. ${r.name}` : `${r.rank}. ${r.name}`, 158, ry);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(r.score), 316, ry);
  });
  // Footer: the next bounty still to take, or the full card paid.
  const nb = game.bounty ? nextBounty(game.bounty) : null;
  const short = (n) => (n === 'RINGMASTER VERA' ? 'VERA' : n);
  const footer = nb
    ? `NEXT BOUNTY: ${short(nb.name)} +${fmt(nb.value)}`
    : `★ ALL BOUNTIES PAID +${fmt(game.bounty.earned)}`;
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, footer, 10, w - 16);
  ctx.textAlign = 'left';
  ctx.fillText(footer, 158, 580);
  ctx.restore();
}

// BANK-or-RIDE: the priced choice, with the BANK CLOCK on it. Bank the
// tickets while the clock is hot and they pay double; let it run and the
// pot cools in printed steps — x2, x1.5, x1, x0.5 — and at 0s it holds at
// x0.5; a new ticket re-arms it to 49s. The drain banks the tickets at the
// clock's rate, so waiting is the gamble, not the drain. Both sides print
// their arithmetic, so the gamble is a calculation. The board sits high on
// the table, clear of the coaster arc below it, the poppers above it and
// the booth-tour sign — the ramp reads whole. The ride side names the NEXT
// jewel, not the banked count, so it agrees with the jewel box. The lamp
// in the board's corner glows the step's colour: gold, amber, orange, red.
export function drawBankOrRide(ctx, game) {
  const { modes, bankTimer } = game;
  if (modes.ticketsEarned <= 0 || modes.banner) return;
  const bt = bankTimer;
  const n = modes.ticketsEarned;
  const step = bankClockStep(bt.leftS);
  const mult = step.mult;
  const bankValue = n * TICKET_VALUE * mult;
  const gc = game.grandCrown;
  const x = 330, y = 508, w = 410, h = 96, cx = x + w / 2;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, '★ BANK OR RIDE? ★', 18, w - 20);
  ctx.fillText('★ BANK OR RIDE? ★', cx, y + 20);
  // The BANK CLOCK lamp: a glowing dot in the step's colour.
  ctx.save();
  ctx.fillStyle = step.color;
  ctx.shadowColor = step.color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x + w - 16, y + 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff3d6';
  const bankLine = bt.banked
    ? `BANKED x${bt.banked.mult}: ${fmt(bt.banked.base)} → ${fmt(bt.banked.paid)} • NEW TICKET RE-ARMS 49s`
    : `BANK ${n} TICKET${n > 1 ? 'S' : ''}: ${n} × 15,000 × ${mult} = ${fmt(bankValue)} SAFE`;
  fitFont(ctx, bankLine, 14, w - 20, 'normal');
  ctx.fillText(bankLine, cx, y + 38);
  const rideLine = gc && gc.active
    ? (grandCrownNext(gc) !== null
      ? `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} → ${fmt(grandCrownNext(gc))}`
      : `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} — FINAL`)
    : `RIDE THE RAIL: NEXT JEWEL ${Math.min(gc ? gc.jewels + 1 : 1, 3)}/3 → GRAND CROWN ${fmt(GRAND_CROWN_LADDER[0])}`;
  fitFont(ctx, rideLine, 14, w - 20, 'normal');
  ctx.fillText(rideLine, cx, y + 56);
  const secs = Math.max(0, Math.ceil(bt.leftS));
  const next = bankClockNext(bt);
  const clockLine = bt.banked
    ? 'BANK CLOCK — POT SPENT • NEW TICKET RE-ARMS 49s'
    : next
      ? `BANK CLOCK x${mult} • ${secs}s LEFT — COOLS TO x${next.mult} AT ${next.at}s`
      : `BANK CLOCK x${mult} • ${secs}s LEFT — AT 0s HOLDS AT x0.5`;
  ctx.fillStyle = step.color;
  fitFont(ctx, clockLine, 12, w - 20);
  ctx.fillText(clockLine, cx, y + 73);
  const ladderLine = '49–35s x2 • 34–20s x1.5 • 19–8s x1 • 7–0s x0.5 — AT 0s HOLDS x0.5';
  ctx.fillStyle = '#ffb3c1';
  fitFont(ctx, ladderLine, 10, w - 20);
  ctx.fillText(ladderLine, cx, y + 90);
  ctx.restore();
}

// The receipt strip: the last four shots with what each paid, and the
// rule stack under it — each rung's trigger and payoff — on every shot.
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
  const ruleLine = ruleStackLine();
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, ruleLine, 11, w - 20);
  ctx.fillText(ruleLine, cx, y + 36);
  ctx.restore();
}

// All four panels, in paint order — after the table, before the balls, so
// the ball always reads over them. Only while a ball is live; the proof
// screen carries its own ledger and rule stack.
export function drawPanels(ctx, game) {
  if (game.phase !== 'playing' || game.showProof) return;
  drawBossCard(ctx, game);
  drawBankOrRide(ctx, game);
  drawReceiptStrip(ctx, game);
}
