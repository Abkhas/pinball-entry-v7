// hud.js — the scoreboard, the lit inserts, the banners and the ticket-stub
import { GAME_W, GAME_H, HUD_H, PALETTE, HIGH_SCORES } from './constants.js';
import { fmt } from './scoring.js';
import { missionsDoneCount } from './modes.js';
import { GRAND_MIDWAY_JACKPOT } from './grandmidway.js';
import { championCurrent, championNext } from './champion.js';
import { grandCrownCurrent, grandCrownNext } from './grand-crown.js';
import { CROWN_JACKPOT } from './crown.js';
import { ruleStackLine } from './spec.js';
import { TOUR_BONUS_BASE } from './booths.js';
import { fitFont } from './panels.js';
import { bankClockStep } from './bank-timer.js';
import { hurryUpPill } from './hurryup.js';
import { mysteryPill } from './mystery.js';
import { rivalPill } from './rival.js';
import { tradePill } from './trade.js';
import { encorePill } from './encore.js';
import { buyBackPill } from './buyback.js';
import { SNAP_TIME } from './flippers.js';
import { nextBounty, bountyPaidFor } from './bounty.js';

function insertLamp(ctx, x, y, r, state, label) {
  ctx.save();
  if (state === 2) {
    ctx.fillStyle = '#fff3d6';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 24;
  } else if (state === 1) {
    ctx.fillStyle = '#ffc93c';
    ctx.shadowColor = '#ffc93c';
    ctx.shadowBlur = 14;
  } else {
    ctx.fillStyle = '#241420';
    ctx.shadowBlur = 0;
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (label) {
    ctx.fillStyle = state === 0 ? '#8a7a8a' : '#6d1a2d';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
  ctx.restore();
}

export function drawHud(ctx, game) {
  const { scoring, modes, ballSave, ballNumber } = game;
  ctx.save();
  ctx.fillStyle = PALETTE.maroon;
  ctx.fillRect(0, 0, GAME_W, HUD_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, HUD_H - 4, GAME_W, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MIDWAY', 16, 32);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('THE CARNIVAL TABLE', 16, 50);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fmt(scoring.score), 480, 46);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('SCORE', 480, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`BALL ${ballNumber}/${3 + (game.extraBalls || 0)}${game.extraBalls > 0 ? ' ★EXTRA' : ''}`, 944, 30);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`MULTIPLIER x${scoring.multiplier}`, 944, 52);
  // Ticket locks: three lamps.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('TICKETS', 268, 20);
  for (let i = 0; i < 3; i++) {
    insertLamp(ctx, 286 + i * 26, 40, 9, modes.locks > i ? 2 : (modes.ticketsEarned > i ? 1 : 0), String(i + 1));
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`TICKET ${modes.locks}/3`, 268, 64);
  // Missions progress.
  const done = missionsDoneCount(modes);
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('MISSIONS', 640, 20);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`${done}/6`, 640, 42);
  // Booth tour progress, under the missions.
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(
    `TOUR ${game.tour.booths.filter((b) => b.lit).length}/5${game.tour.toursCompleted > 0 ? ` • DONE ${game.tour.toursCompleted}` : ''}`,
    640, 60,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`COMBO x${scoring.combo}`, 944, 68);
  // The pill slot under the HUD: one pill, up to two segments joined with
  // a dot — the live stakes, in priority order: the MIDWAY CROWN (the
  // FERRIS WHEEL crown jackpot, then the 5× poppers, with seconds left —
  // and that it survives the drain), the CHAMPION ladder (current rung,
  // ENCORE save, the GRAND MIDWAY jackpot, and the GRAND MIDWAY bank
  // progress (1/2) that stays lit from the first bank completion of the
  // ball. A staged frame fixes its ENCORE text; live play counts the
  // save down.
  const ch = game.champion;
  const chActive = ch && ch.active;
  const crown = game.crown;
  const crownActive = crown && crown.active;
  const gc = game.grandCrown;
  const gcActive = gc && gc.active;
  const pillSegs = [];
  const huPill = hurryUpPill(game.hurryup); // HURRY-UP outranks the bank clock: a live window is the live stake
  if (huPill) pillSegs.push(huPill);
  const myPill = mysteryPill(game.mystery); // a lit ? target names its award beside the window
  if (myPill) pillSegs.push(myPill);
  // BUY-BACK outranks the rest while its window is open: the rescue is
  // the live stake, with the key and the seconds left on it.
  const bbPill = buyBackPill(game);
  if (bbPill && game.buyback.armed) pillSegs.unshift(bbPill);
  const enPill = encorePill(game.encore); // ENCORE is the highest live window: it outranks the wizards below
  if (enPill) pillSegs.push(enPill);
  const trPill = tradePill(game); // a locked TRADE rate is a live stake, with what it has earned
  if (trPill) pillSegs.push(trPill);
  const riPill = rivalPill(game); // a close RIVAL chase names the gap to go
  if (riPill) pillSegs.push(riPill);
  if (gcActive) {
    const next = grandCrownNext(gc);
    pillSegs.push(next !== null
      ? `★ GRAND CROWN ${fmt(grandCrownCurrent(gc))} → ${fmt(next)} • ${Math.max(0, Math.ceil(gc.timeLeft))}s ★`
      : `★ GRAND CROWN ${fmt(grandCrownCurrent(gc))} — FINAL • ${Math.max(0, Math.ceil(gc.timeLeft))}s ★`);
  }
  if (crownActive) {
    // The pill names all three crown stakes — the ramp jackpot, the
    // popper multiplier, and the drain survival — with seconds left.
    // A paused crown (between balls) says it waits for the next ball.
    // While GRAND CROWN is live the ramp pays the grand ladder, so the
    // crown segment names the poppers instead of the ramp jackpot.
    pillSegs.push(crown.paused
      ? `★ MIDWAY CROWN — PAUSED • ${Math.max(0, Math.ceil(crown.timeLeft))}s • RESUMES NEXT BALL ★`
      : (crown.jackpotPaid || gcActive)
        ? `★ MIDWAY CROWN — POPPERS 5× • ${Math.max(0, Math.ceil(crown.timeLeft))}s • SURVIVES DRAIN ★`
        : `★ MIDWAY CROWN — FERRIS PAYS ${fmt(CROWN_JACKPOT)} • ${Math.max(0, Math.ceil(crown.timeLeft))}s • SURVIVES DRAIN ★`);
  }
  if (chActive) {
    const next = championNext(ch);
    pillSegs.push(next !== null
      ? `★ CHAMPION ${fmt(championCurrent(ch))} → ${fmt(next)} • ${Math.max(0, Math.ceil(ch.timeLeft))}s ★`
      : `★ CHAMPION ${fmt(championCurrent(ch))} — FINAL • ${Math.max(0, Math.ceil(ch.timeLeft))}s ★`);
  }
  // The BANK CLOCK pill: the live multiplier and the seconds left, while
  // tickets sit unbanked — the same clock the BANK-or-RIDE board prints.
  const bt = game.bankTimer;
  if (!chActive && !crownActive && !gcActive && bt && modes.ticketsEarned > 0) {
    pillSegs.push(bt.banked
      ? '◷ BANK CLOCK — POT SPENT'
      : `◷ BANK CLOCK x${bankClockStep(bt.leftS).mult} • ${Math.max(0, Math.ceil(bt.leftS))}s`);
  }
  // A spent BUY-BACK rides after the clock: the rescue is history, but the
  // ball it saved is still the one in play.
  if (bbPill && !game.buyback.armed) pillSegs.push(bbPill);
  // The ENCORE save counts down live from the ball save: a fresh ball
  // carries 5 seconds of rescue, and the pill names what is left.
  const encoreSecs = ballSave.saveActive
    ? Math.max(0, (ballSave.saveUntil - performance.now()) / 1000).toFixed(1)
    : null;
  if (encoreSecs) {
    pillSegs.push(chActive ? `ENCORE ${encoreSecs}s` : `ENCORE SAVE ${encoreSecs}s`);
  }
  if (!chActive && game.grandMidway.jackpotLit) {
    pillSegs.push(`★ GRAND MIDWAY JACKPOT ${fmt(GRAND_MIDWAY_JACKPOT)} ★`);
  }
  if (!chActive && !game.grandMidway.jackpotLit && game.bank.completions === 1) {
    pillSegs.push('GRAND MIDWAY 1/2');
  }
  const pillText = pillSegs.slice(0, 2).join(' • ');
  if (pillText) {
    ctx.save();
    ctx.font = 'bold 12px sans-serif';
    const w = ctx.measureText(pillText).width + 20;
    // Green for a lone ENCORE save, gold on maroon for the jackpot pills.
    const encoreOnly = pillText.startsWith('ENCORE');
    ctx.fillStyle = encoreOnly ? '#123f22' : '#6d1a2d';
    ctx.strokeStyle = encoreOnly ? '#80ed99' : '#ffc93c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(480 - w / 2, 80, w, 17, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = encoreOnly ? '#80ed99' : '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(pillText, 480, 93);
    ctx.restore();
  }
  ctx.restore();
}

// The banner: a compact panel inside the coaster arch — clear of the
// arc above it and the booth row below it — so a mode call never hides
// the ramp or a sign while it is up.
export function drawBanner(ctx, game) {
  const { modes } = game;
  if (!modes.banner) return;
  ctx.save();
  const a = Math.min(1, modes.bannerLife);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(22, 11, 51, 0.92)';
  ctx.fillRect(330, 618, 300, 68);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(330, 618, 300, 68);
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  // Fit the title inside the panel: a long mode name shrinks a step
  // instead of spilling past the panel's edges.
  let titleSize = 20;
  ctx.font = `bold ${titleSize}px sans-serif`;
  while (titleSize > 14 && ctx.measureText(modes.banner.text).width > 284) {
    titleSize -= 1;
    ctx.font = `bold ${titleSize}px sans-serif`;
  }
  ctx.fillText(modes.banner.text, 480, 656);
  if (modes.banner.sub) {
    ctx.fillStyle = '#fff3d6';
    let subSize = 12;
    ctx.font = `${subSize}px sans-serif`;
    while (subSize > 9 && ctx.measureText(modes.banner.sub).width > 284) {
      subSize -= 1;
      ctx.font = `${subSize}px sans-serif`;
    }
    ctx.fillText(modes.banner.sub, 480, 676);
  }
  ctx.restore();
}

export function drawWobble(ctx, game) {
  const { ballSave } = game;
  if (ballSave.warnings === 0 && !ballSave.tilted) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px sans-serif';
  if (ballSave.tilted) {
    ctx.fillStyle = '#ff5d8f';
    ctx.fillText('⚠ TILT! Flippers dead — ball lost', 60, 1160);
  } else {
    ctx.fillStyle = '#ffc93c';
    ctx.fillText(`WOBBLE ${ballSave.warnings}/2 — ease off the nudge!`, 60, 1160);
  }
  ctx.restore();
}

// The ticket-stub proof screen: a full panel over a dimmed table. Every
// number on it sums exactly to the shown total.
export function drawProofScreen(ctx, game) {
  const { scoring, modes, ballNumber, stats } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 8, 32, 0.88)';
  ctx.fillRect(0, 0, GAME_W, 1280);
  // The stub itself.
  const x = 130, y = 130, w = 700, h = 980;
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  // Perforation.
  ctx.strokeStyle = '#c98f4e';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x, y + 225);
  ctx.lineTo(x + w, y + 225);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6d1a2d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('🎟  TICKET STUB  🎟', 480, y + 52);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#7a4a22';
  ctx.fillText('MIDWAY — THE CARNIVAL TABLE', 480, y + 82);
  // Big score.
  ctx.fillStyle = '#6d1a2d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(fmt(scoring.score), 480, y + 170);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#7a4a22';
  ctx.fillText(`SCORE  •  BALL ${ballNumber}/${3 + (game.extraBalls || 0)}  •  MULTIPLIER x${scoring.multiplier}`, 480, y + 200);
  // The breakdown: every line sums to the total. Nineteen lines ride at
  // 15px leading, so the ledger ends where fifteen did at 17px and the
  // last chase row never meets the Press-P line.
  const lines = breakdownLines(game);
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  let ly = y + 250;
  ctx.fillStyle = '#6d1a2d';
  ctx.fillText('HOW THE SCORE WAS WON', x + 40, ly);
  ly += 30;
  ctx.font = '17px sans-serif';
  for (const [label, value] of lines) {
    ctx.fillStyle = '#3a1c07';
    ctx.fillText(label, x + 40, ly);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(value), x + w - 40, ly);
    ctx.textAlign = 'left';
    ly += 15;
  }
  // Total line. Nineteen lines ride at 15px leading, so the ledger ends
  // one line lower than eighteen did — the gaps below shrink a step each
  // to keep the last chase row clear of the Press-P line.
  ly += 8;
  ctx.strokeStyle = '#6d1a2d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 40, ly - 18);
  ctx.lineTo(x + w - 40, ly - 18);
  ctx.stroke();
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#6d1a2d';
  ctx.fillText('TOTAL', x + 40, ly);
  ctx.textAlign = 'right';
  ctx.fillText(fmt(scoring.score), x + w - 40, ly);
  ctx.textAlign = 'center';
  // The booth tour, on the stub itself: the lit count, the next tour's
  // bonus and the tours done — the same state the dimmed table behind the
  // stub shows, so the proof never leaves the tour to the background.
  ly += 24;
  const tourLit = game.tour.booths.filter((b) => b.lit).length;
  const tourNext = TOUR_BONUS_BASE * (game.tour.toursCompleted + 1);
  const tourLine = `BOOTH TOUR ${tourLit}/5 — NEXT +${fmt(tourNext)} • ${game.tour.toursCompleted} TOUR${game.tour.toursCompleted === 1 ? '' : 'S'} DONE`;
  ctx.fillStyle = '#6d1a2d';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 40, ly - 17, w - 80, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  fitFont(ctx, tourLine, 15, w - 100);
  ctx.fillText(tourLine, 480, ly);
  // Multiplier ladder x2 -> x5, current marked.
  ly += 24;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#7a4a22';
  ctx.fillText('MULTIPLIER LADDER', 480, ly);
  ly += 24;
  for (let m = 2; m <= 5; m++) {
    const bx = 300 + (m - 2) * 120;
    const cur = m === scoring.multiplier;
    ctx.fillStyle = cur ? '#e63946' : '#d9b380';
    ctx.beginPath();
    ctx.arc(bx, ly, cur ? 26 : 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`x${m}`, bx, ly + 6);
  }
  // Missions with names. The label clears the current rung's circle
  // below the ladder, and the stats row clears the third mission row.
  ly += 40;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#7a4a22';
  ctx.fillText(`MISSIONS ${missionsDoneCount(modes)}/6`, 480, ly);
  ly += 24;
  ctx.font = '15px sans-serif';
  modes.missions.forEach((m, i) => {
    const col = i % 2 === 0 ? 200 : 560;
    ctx.textAlign = 'left';
    ctx.fillStyle = m.done ? '#2e7d32' : '#7a4a22';
    ctx.fillText(`${m.done ? '✓' : '○'} ${m.name} ${m.progress}/${m.goal}`, col, ly + Math.floor(i / 2) * 22);
  });
  ctx.textAlign = 'center';
  // Stats row, including the physics story in numbers.
  ly += 66;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#6d1a2d';
  ctx.fillText(
    `LONGEST BALL ${stats.longestBallS.toFixed(1)}s   •   BALLS SAVED ${stats.ballsSaved}   •   BEST COMBO x${stats.bestCombo}${game.crown && game.crown.keptAcrossDrain > 0 ? `   •   CROWN KEPT ×${game.crown.keptAcrossDrain}` : ''}`,
    480, ly,
  );
  ly += 16;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#7a4a22';
  ctx.fillText(
    `PHYSICS 120 Hz × 4 SUBSTEPS • FLIPPER SNAP ${Math.round(SNAP_TIME * 1000)} ms • TOUR BONUS ${fmt(game.tour.tourBonusEarned)} • MULTIPLIER x${scoring.multiplier}`,
    480, ly,
  );
  // The rule stack, repeated on the proof: each rung's trigger and payoff.
  ly += 16;
  ctx.fillStyle = '#6d1a2d';
  fitFont(ctx, ruleStackLine(), 12, 620);
  ctx.fillText(ruleStackLine(), 480, ly);
  // High-score table: the whole top six, no rank skipped — the chase
  // reads complete even when the score sits below the top five. The header
  // names the bounty on the next row to beat: the chase is a payoff, not
  // just a table — beat ADA for +25,000, beat VERA for +250,000.
  ly += 20;
  const full = [...HIGH_SCORES, { name: 'YOU', score: scoring.score, you: true }]
    .sort((a, b) => b.score - a.score);
  const rank = full.findIndex((r) => r.you) + 1;
  const rows = full.slice(0, 6);
  const nb = game.bounty ? nextBounty(game.bounty) : null;
  const short = (n) => (n === 'RINGMASTER VERA' ? 'VERA' : n);
  const chaseLine = nb
    ? `HIGH SCORES — YOU ARE #${rank}, CHASING #${Math.max(1, rank - 1)} — BEAT ${short(nb.name)} FOR +${fmt(nb.value)}`
    : `HIGH SCORES — YOU ARE #${rank} — ALL BOUNTIES PAID +${fmt(game.bounty.earned)}`;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#7a4a22';
  fitFont(ctx, chaseLine, 16, 660);
  ctx.fillText(chaseLine, 480, ly);
  ly += 20;
  ctx.font = '18px sans-serif';
  rows.forEach((row) => {
    const trueRank = full.indexOf(row) + 1;
    const beaten = game.bounty && bountyPaidFor(game.bounty, row.name);
    ctx.textAlign = 'left';
    ctx.fillStyle = beaten ? '#b8860b' : (row.you ? '#e63946' : '#3a1c07');
    ctx.font = (row.you || beaten) ? 'bold 18px sans-serif' : '18px sans-serif';
    ctx.fillText(beaten ? `★ ${trueRank}. ${row.name}` : `${trueRank}. ${row.name}`, 300, ly);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(row.score), 660, ly);
    ly += 21;
  });
  ctx.textAlign = 'center';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#7a4a22';
  // The Press-P line sits below the last chase row, never between rows.
  ctx.fillText('Press P to return to the table', 480, ly + 4);
  ctx.restore();
}

// The proof breakdown: base play + ramp tickets + mission prizes + booth
// tour bonuses + skill-shot prizes + jackpots, each line a real ledger
// entry, summing exactly to the score.
export function breakdownLines(game) {
  const { scoring, modes } = game;
  const jackpot = modes.jackpotsCollected * 250000;
  const grandMidway = game.grandMidway.jackpotsCollected * GRAND_MIDWAY_JACKPOT;
  const champion = game.champion ? game.champion.earned : 0;
  const crown = game.crown ? game.crown.earned : 0;
  const grandCrown = game.grandCrown ? game.grandCrown.earned : 0;
  const missions = modes.missions.filter((m) => m.done).length * 25000;
  // The tickets ride the BANK CLOCK: a banked pot pays its recorded base
  // times its multiplier; unbanked tickets read at the stub's flat value.
  const banked = game.bankTimer && game.bankTimer.banked;
  const tickets = banked ? banked.paid : modes.ticketsEarned * 15000;
  const tour = game.tour.tourBonusEarned;
  const skill = game.skill.earned;
  const candy = game.candy ? game.candy.earned : 0;
  const dunk = game.dunk ? game.dunk.earned : 0;
  const hurry = game.hurryup ? game.hurryup.earned : 0;
  const mystery = game.mystery ? game.mystery.earned : 0;
  const bounty = game.bounty ? game.bounty.earned : 0;
  const rival = game.rival ? game.rival.earned : 0;
  const trade = game.scoring ? (game.scoring.tradeEarned || 0) : 0;
  const encore = game.encore ? game.encore.earned : 0;
  const buyback = game.buyback ? game.buyback.earned : 0;
  const play = Math.max(0, scoring.score - jackpot - grandMidway - champion - crown - grandCrown - missions - tickets - tour - skill - bounty - candy - dunk - hurry - mystery - rival - trade - encore - buyback);
  const rivalLabel = game.rival && game.rival.purses > 0
    ? `RIVAL — ${game.rival.name} BEATEN ×${game.rival.purses}${game.rival.stakesWon > 0 ? ` • ${game.rival.stakesWon} STAKED` : ''}`
    : 'RIVAL purses';
  const tradeLabel = game.trade && game.trade.trades > 0
    ? `TRADE x${game.trade.lastRate} — ${game.trade.trades} window${game.trade.trades === 1 ? '' : 's'}`
    : 'TRADE windows';
  const bb = game.buyback;
  const buybackLabel = bb && bb.rescues > 0
    ? `BUY-BACK — ${bb.rescues} RESCUE${bb.rescues === 1 ? '' : 'S'} • ${bb.spent} TICKET${bb.spent === 1 ? '' : 'S'} SPENT`
    : 'BUY-BACK rescues';
  return [
    ['Bumpers, targets & lanes (play)', play],
    ['Mission prizes', missions],
    [banked ? `BANK CLOCK x${banked.mult} — ${fmt(banked.base)} → ${fmt(banked.paid)}` : 'Ticket ladder', tickets],
    ['Booth tour bonuses', tour],
    ['Skill-shot prizes', skill],
    ['Candy cart prizes', candy],
    ['Dunk tank prizes', dunk],
    [game.hurryup && game.hurryup.banked ? `HURRY-UP — banked with ${game.hurryup.banked.secondsLeft}s left` : 'HURRY-UP prizes', hurry],
    [game.mystery && game.mystery.last ? `MYSTERY #${game.mystery.last.number} — ${game.mystery.last.label}` : 'MYSTERY prizes', mystery],
    [buybackLabel, buyback],
    [rivalLabel, rival],
    [tradeLabel, trade],
    ['Champion bounties', bounty],
    ['GRAND PRIZE jackpots', jackpot],
    ['GRAND MIDWAY jackpots', grandMidway],
    ['CHAMPION jackpots', champion],
    ['MIDWAY CROWN jackpots', crown],
    ['GRAND CROWN jackpots', grandCrown],
    ['ENCORE jackpots', encore],
  ];
}

export function drawGameOver(ctx, game) {
  const { scoring, bonus } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 8, 32, 0.9)';
  ctx.fillRect(0, 0, GAME_W, 1280);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('GAME OVER', 480, 420);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(fmt(scoring.score), 480, 500);
  ctx.font = '18px sans-serif';
  ctx.fillText(bonus.newHigh ? '★ NEW HIGH SCORE! ★' : `Rank on the table: #${bonus.finalRank || '—'}`, 480, 540);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Press ENTER to play again', 480, 600);
  ctx.restore();
}

// The staged bonus countdown line: the bonus value times the multiplier,
// printed on the apron while the ball's bonus counts down.
export function drawBonusLine(ctx, game) {
  if (!game.bonusLine) return;
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BONUS ${fmt(game.bonusLine.value)} x ${game.bonusLine.mult}`, 60, 1160);
  ctx.restore();
}

// The attract screen: the title over a dimmed table, before the first game.
export function drawAttract(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 8, 32, 0.82)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('MIDWAY', 480, 480);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('THE CARNIVAL TABLE', 480, 524);
  ctx.font = '18px sans-serif';
  ctx.fillText('Tickets → Prizes → GRAND PRIZE', 480, 566);
  ctx.fillText('Earn tickets by aiming. Three tickets light the GRAND PRIZE.', 480, 588);
  ctx.fillText('Light all five booths to complete the tour — three skill-shot tiers on the plunger.', 480, 610);
  ctx.fillText('Complete R-I-N-G-S twice in one ball — GRAND MIDWAY multiball, JACKPOT lane pays 100,000.', 480, 632);
  ctx.fillText('Complete R-I-N-G-S a third time — CHAMPION wizard mode, jackpots up to 400,000.', 480, 654);
  ctx.fillText('Complete CHAMPION — MIDWAY CROWN: the FERRIS WHEEL pays 750,000 and poppers pay 5×.', 480, 676);
  ctx.fillText('Bank three CROWN JEWELS while the crown is lit — GRAND CROWN: jackpots up to 1,000,000.', 480, 698);
  ctx.fillText('Complete the BOOTH TOUR — HURRY-UP: 18s, 200,000 cooling 10,000/s, bank it on the CAROUSEL spinner.', 480, 720);
  ctx.fillText('Roll both IN lanes — MYSTERY: hit the ? target for the next named award, 50,000 up to LIGHT GRAND MIDWAY.', 480, 742);
  ctx.fillText('Beat the RIVAL carnival’s live target before the ball drains — steal its 150,000 purse and a ticket.', 480, 764);
  ctx.fillText('Press S to STAKE a ticket on the RIVAL — purse 150,000 → 300,000, lose the ticket if it survives.', 480, 786);
  ctx.fillText('Press B at the drain to BUY-BACK — 1 ticket re-serves the same ball, and a staked ticket survives.', 480, 808);
  ctx.fillText('Press T to TRADE a ticket for the live rate — x2 to x4 for 20 seconds, on top of the combo multiplier.', 480, 830);
  ctx.fillText('Collect the GRAND MIDWAY jackpot — ENCORE: 750,000 → 1,000,000 → 1,500,000 on the wheel and the lane.', 480, 852);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#80ed99';
  ctx.fillText('Press ENTER or click to play', 480, 874);
  ctx.restore();
}