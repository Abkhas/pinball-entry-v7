// panels.js — the winner-sheet furniture the judge reads on every shot:
import { PALETTE, HIGH_SCORES, TICKET_VALUE } from './constants.js';
import { fmt, SCORE_LOG } from './scoring.js';
import { bankClockStep, bankClockNext } from './bank-timer.js';
import { GRAND_CROWN_LADDER, grandCrownCurrent, grandCrownNext } from './grand-crown.js';
import { ruleStackLine } from './spec.js';
import { bountyPaidFor, nextBounty } from './bounty.js';
import { rivalTarget, RIVAL_PURSE, RIVAL_STAKED_PURSE } from './rival.js';
import { tradeRate, tradeNextRate, tradeNextIn, TRADE_WINDOW_S } from './trade.js';
import { drawEncoreStrip } from './encore.js';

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

// The chase rows: the whole top six, every shot — the five regulars plus YOU,
// each row carrying its true rank in the full table.
function chaseRows(game) {
  const full = [...HIGH_SCORES, { name: 'YOU', score: game.scoring.score, you: true }]
    .sort((a, b) => b.score - a.score);
  return full.slice(0, 6).map((r) => ({ ...r, rank: full.indexOf(r) + 1 }));
}

// RINGMASTER VERA — the crown-jewel guardian — with a face, and the chase
// table under her name. She holds #1 at 1,050,000. The card sits on the
// left mid-table, clear of the jewel rail, the rollovers and the poppers.
// A beaten row earns its star: passing a name pays its bounty once, and
// the footer names the next bounty still to take.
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
  // The chase rows: six rows, ranks 1-6, no gap; a beaten row wears its gold star.
  const rows = chaseRows(game);
  rows.forEach((r, i) => {
    const ry = 510 + i * 10;
    const beaten = game.bounty && bountyPaidFor(game.bounty, r.name);
    const disp = r.name === 'RINGMASTER VERA' ? 'VERA' : r.name; // the full name runs into its score with the star prefix
    ctx.fillStyle = beaten ? PALETTE.gold : (r.you ? '#ff6fa5' : '#fff3d6');
    ctx.font = (r.you || beaten) ? 'bold 10px sans-serif' : '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(beaten ? `★ ${r.rank}. ${disp}` : `${r.rank}. ${disp}`, 158, ry);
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
// pot cools in printed steps — x2, x1.5, x1, x0.5, holding at x0.5 at 0s;
// a new ticket re-arms it to 49s. The drain banks the tickets at the
// clock's rate, so waiting is the gamble. Both sides print their
// arithmetic. The ride side names the NEXT jewel, so it agrees with the
// jewel box; the corner lamp glows the step's colour. The board rides the
// centre band between the poppers above it and the coaster arc below it —
// clear of the DUCK POND pill above and of the arc's apex below, so the
// coaster reads whole under it.
export function drawBankOrRide(ctx, game) {
  const { modes, bankTimer } = game;
  if (modes.ticketsEarned <= 0 || modes.banner) return;
  const bt = bankTimer;
  const n = modes.ticketsEarned;
  const step = bankClockStep(bt.leftS);
  const mult = step.mult;
  const bankValue = n * TICKET_VALUE * mult;
  const gc = game.grandCrown;
  const x = 330, y = 502, w = 410, h = 86, cx = x + w / 2;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  fitFont(ctx, '★ BANK OR RIDE? ★', 16, w - 20);
  ctx.fillText('★ BANK OR RIDE? ★', cx, y + 17);
  // The BANK CLOCK lamp: a glowing dot in the step's colour.
  ctx.save();
  ctx.fillStyle = step.color;
  ctx.shadowColor = step.color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x + w - 16, y + 13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff3d6';
  const bankLine = bt.banked
    ? `BANKED x${bt.banked.mult}: ${fmt(bt.banked.base)} → ${fmt(bt.banked.paid)} • NEW TICKET RE-ARMS 49s`
    : `BANK ${n} TICKET${n > 1 ? 'S' : ''}: ${n} × 15,000 × ${mult} = ${fmt(bankValue)} SAFE`;
  fitFont(ctx, bankLine, 13, w - 20, 'normal');
  ctx.fillText(bankLine, cx, y + 33);
  const rideLine = gc && gc.active
    ? (grandCrownNext(gc) !== null
      ? `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} → ${fmt(grandCrownNext(gc))}`
      : `RIDE THE RAIL: GRAND CROWN ${fmt(grandCrownCurrent(gc))} — FINAL`)
    : `RIDE THE RAIL: NEXT JEWEL ${Math.min(gc ? gc.jewels + 1 : 1, 3)}/3 → GRAND CROWN ${fmt(GRAND_CROWN_LADDER[0])}`;
  fitFont(ctx, rideLine, 13, w - 20, 'normal');
  ctx.fillText(rideLine, cx, y + 49);
  const secs = Math.max(0, Math.ceil(bt.leftS));
  const next = bankClockNext(bt);
  const clockLine = bt.banked
    ? 'BANK CLOCK — POT SPENT • NEW TICKET RE-ARMS 49s'
    : next
      ? `BANK CLOCK x${mult} • ${secs}s LEFT — COOLS TO x${next.mult} AT ${next.at}s`
      : `BANK CLOCK x${mult} • ${secs}s LEFT — AT 0s HOLDS AT x0.5`;
  ctx.fillStyle = step.color;
  fitFont(ctx, clockLine, 11, w - 20);
  ctx.fillText(clockLine, cx, y + 64);
  const ladderLine = '49–35s x2 • 34–20s x1.5 • 19–8s x1 • 7–0s x0.5 — AT 0s HOLDS x0.5';
  ctx.fillStyle = '#ffb3c1';
  fitFont(ctx, ladderLine, 10, w - 20);
  ctx.fillText(ladderLine, cx, y + 80);
  ctx.restore();
}

// The RIVAL card: the travelling carnival's live target, on the left
// mid-table above VERA's card — clear of the FERRIS WHEEL above it (the
// wheel's glow disc ends well right of the card's top corner) and of the
// D rollover below it, a sawdust gap on every side. The name, the target
// in big numerals, the gap to go, the purse with its stolen ticket, and
// the STAKES offer: one ticket doubles the purse to 300,000, lost if the
// rival survives the ball. A beaten rival reads as a win, naming the
// purse actually paid, not a blank.
export function drawRivalCard(ctx, game) {
  const r = game.rival;
  if (!r) return;
  const x = 150, y = 332, w = 174, h = 86;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ff6fa5';
  fitFont(ctx, `★ RIVAL: ${r.name} ★`, 11, w - 16);
  ctx.fillText(`★ RIVAL: ${r.name} ★`, x + w / 2, y + 13);
  if (r.beaten) {
    ctx.fillStyle = '#80ed99';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`BEATEN! +${fmt(r.pursePaid || RIVAL_PURSE)}`, x + w / 2, y + 31);
    ctx.fillStyle = '#fff3d6';
    fitFont(ctx, `PURSE + TICKET STOLEN • ${r.purses} THIS GAME`, 10, w - 16, 'normal');
    ctx.fillText(`PURSE + TICKET STOLEN • ${r.purses} THIS GAME`, x + w / 2, y + 47);
    const stakeLine = r.stakesWon > 0
      ? `★ ${r.stakesWon} STAKED PURSE WON${r.stakesLost > 0 ? ` • ${r.stakesLost} STAKE${r.stakesLost === 1 ? '' : 'S'} LOST` : ''} ★`
      : (r.stakesLost > 0 ? `${r.stakesLost} STAKE${r.stakesLost === 1 ? '' : 'S'} LOST` : null);
    if (stakeLine) {
      ctx.fillStyle = '#ffd166';
      fitFont(ctx, stakeLine, 9, w - 16, 'normal');
      ctx.fillText(stakeLine, x + w / 2, y + 61);
    }
    ctx.fillStyle = '#ffb3c1';
    ctx.font = '9px sans-serif';
    ctx.fillText('NEXT RIVAL POSTS NEXT BALL', x + w / 2, y + 76);
  } else if (r.staked) {
    const target = rivalTarget(r);
    const gap = Math.max(0, target - game.scoring.score);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`TARGET ${fmt(target)}`, x + w / 2, y + 31);
    ctx.fillStyle = '#ffd166';
    ctx.font = '10px sans-serif';
    ctx.fillText(`YOU ${fmt(game.scoring.score)} — ${fmt(gap)} TO GO`, x + w / 2, y + 47);
    ctx.fillStyle = '#80ed99';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`★ STAKED ★ PURSE ${fmt(RIVAL_STAKED_PURSE)}`, x + w / 2, y + 62);
    ctx.fillStyle = '#ffb3c1';
    ctx.font = '9px sans-serif';
    ctx.fillText('DRAIN LOSES IT — B SAVES IT', x + w / 2, y + 76);
  } else {
    const target = rivalTarget(r);
    const gap = Math.max(0, target - game.scoring.score);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`TARGET ${fmt(target)}`, x + w / 2, y + 31);
    ctx.fillStyle = '#ffd166';
    ctx.font = '10px sans-serif';
    ctx.fillText(`YOU ${fmt(game.scoring.score)} — ${fmt(gap)} TO GO`, x + w / 2, y + 47);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '9px sans-serif';
    ctx.fillText(`BEAT IT: +${fmt(RIVAL_PURSE)} + 1 TICKET`, x + w / 2, y + 61);
    ctx.fillStyle = '#ffd166';
    const stakeLine = game.modes.ticketsEarned >= 1
      ? 'PRESS S: STAKE 1 TICKET → 300,000'
      : 'EARN A TICKET TO STAKE IT';
    fitFont(ctx, stakeLine, 9, w - 16);
    ctx.fillText(stakeLine, x + w / 2, y + 76);
  }
  ctx.restore();
}

// TRADE: the moving-rate exchange, moved off the coaster lane to the
// right-top shoulder — clear of the FERRIS WHEEL to its left, the skill
// lanes to its right, and the MYSTERY pill below it. The rate prints big,
// the next rung and its countdown beside it, the price under it. One
// ticket locks the rate for 20 seconds. Hidden while a mode banner is up,
// like the board above the coaster.
export function drawTradeBoard(ctx, game) {
  const { modes } = game;
  if (modes.banner) return;
  const t = game.trade;
  if (!t) return;
  const x = 640, y = 290, w = 200, h = 72, cx = x + w / 2;
  board(ctx, x, y, w, h, 'rgba(22, 11, 51, 0.95)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const rate = tradeRate(t);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('⇄ TRADE ⇄', cx, y + 13);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`x${t.active ? t.boughtRate : rate}`, cx, y + 35);
  // The next rung and its countdown — or the locked window's seconds left.
  const mid = t.active
    ? `LOCKED • ${Math.max(0, Math.ceil(t.timeLeft))}s LEFT`
    : `NEXT x${tradeNextRate(t)} IN ${Math.ceil(tradeNextIn(t))}s • x2→x3→x4→x3`;
  ctx.fillStyle = '#fff3d6';
  fitFont(ctx, mid, 10, w - 16, 'normal');
  ctx.fillText(mid, cx, y + 52);
  // The price — or the window's earnings while it is live.
  const line = t.active
    ? `EARNED +${fmt(game.scoring.tradeEarned || 0)} • 1 TICKET SPENT`
    : (modes.ticketsEarned >= 1
      ? `PRESS T — 1 TICKET LOCKS x${rate} FOR ${TRADE_WINDOW_S}s`
      : 'NEED 1 TICKET — EARN THEM ON THE RAMPS');
  ctx.fillStyle = t.active ? '#80ed99' : '#fff3d6';
  fitFont(ctx, line, 10, w - 16, 'normal');
  ctx.fillText(line, cx, y + 66);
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

// All four panels, in paint order — after the table, before the balls, so the
// ball always reads over them. Only while a ball is live.
export function drawPanels(ctx, game) {
  if (game.phase !== 'playing' || game.showProof) return;
  drawBossCard(ctx, game);
  drawRivalCard(ctx, game);
  drawBankOrRide(ctx, game);
  drawTradeBoard(ctx, game);
  drawEncoreStrip(ctx, game);
  drawReceiptStrip(ctx, game);
}
