// buyback.js — BUY-BACK: the drain rescue. When the last ball drains,
// a 3-second window opens: press B to spend 1 BANKED ticket and re-serve
// the SAME ball — the ball count never changes, once per ball. The spent
// ticket is the same ticket BANK, TRADE and STAKES fight over, so the
// rescue is a fourth claim on one ticket: bank it safe, trade it hot,
// stake it doubled, or spend it to keep the ball alive. A buy-back
// rescues a staked ticket too — the ball never drains, so the STAKES
// stake survives the drain that would have lost it. The rescue pays a
// flat 5,000: the ball is back, and the ledger can see it.
import { fmt, logScore, addPopup } from './scoring.js';
import { showBanner } from './modes.js';
import { serveBall, endBall } from './gameflow.js';
import { drainEndsBall } from './drain.js';
import { sfx } from './audio.js';

export const BUYBACK_WINDOW_S = 3; // seconds the rescue window stays open
export const BUYBACK_COST_TICKETS = 1; // the price, in banked tickets
export const BUYBACK_RESCUE_BONUS = 5000; // flat pay for a rescued ball

export function makeBuyBack() {
  return {
    armed: false, // the window is open right now
    leftS: 0, // seconds left on the window
    pendingDrain: false, // a ball is held past the drain line, awaiting B
    usedThisBall: false, // the once-per-ball guard
    rescues: 0, // balls rescued this game, for the proof ledger
    spent: 0, // tickets spent on rescues this game
    earned: 0, // rescue bonuses paid this game, for the proof ledger
  };
}

// Can this drain open a window? Only the last ball, only with a banked
// ticket to spend, only once per ball — never on a tilt, never while a
// window is already open.
export function canArmBuyBack(game) {
  const bb = game.buyback;
  if (!bb || bb.armed || bb.usedThisBall) return false;
  if (game.ballSave.tilted) return false;
  if (!drainEndsBall(game)) return false;
  if (game.modes.ticketsEarned < BUYBACK_COST_TICKETS) return false;
  return true;
}

// Open the window: hold the draining ball off the table (it is gone from
// the ball list, but the ball is not ended — no bonus, no next ball, no
// rival re-post), and start the 3-second countdown.
export function armBuyBack(game, b) {
  const bb = game.buyback;
  game.balls = game.balls.filter((x) => x !== b);
  bb.armed = true;
  bb.leftS = BUYBACK_WINDOW_S;
  bb.pendingDrain = true;
  sfx.drain();
  return true;
}

// Spend the ticket and bring the ball back: the same ball number, served
// fresh from the plunger, the stake untouched, the multiplier unbroken —
// the drain never happened. Returns false when no window is open.
export function useBuyBack(game, announce) {
  const bb = game.buyback;
  if (!bb || !bb.armed) return false;
  if (game.modes.ticketsEarned < BUYBACK_COST_TICKETS) return false;
  game.modes.ticketsEarned -= BUYBACK_COST_TICKETS;
  game.modes.locks = Math.min(3, game.modes.ticketsEarned);
  bb.armed = false;
  bb.leftS = 0;
  bb.pendingDrain = false;
  bb.usedThisBall = true;
  bb.rescues += 1;
  bb.spent += BUYBACK_COST_TICKETS;
  bb.earned += BUYBACK_RESCUE_BONUS;
  game.scoring.score += BUYBACK_RESCUE_BONUS;
  logScore('BUY-BACK', BUYBACK_RESCUE_BONUS, game.scoring.score);
  addPopup(game.scoring, 480, 1080, `BUY-BACK! BALL RESCUED +${fmt(BUYBACK_RESCUE_BONUS)}`);
  showBanner(
    game.modes,
    'BUY-BACK!',
    game.rival && game.rival.staked
      ? 'Same ball, back on the plunger — and your stake survives!'
      : 'Same ball, back on the plunger — 1 ticket spent!',
  );
  sfx.buyback();
  serveBall(game, announce);
  return true;
}

// One tick while a window is open: count it down. At zero the rescue
// lapses and the held drain completes — the bonus counts, the next ball
// serves. Returns true only on the tick the window expires.
export function tickBuyBack(game, dt) {
  const bb = game.buyback;
  if (!bb || !bb.armed) return false;
  bb.leftS -= dt;
  if (bb.leftS > 0) return false;
  bb.armed = false;
  bb.leftS = 0;
  bb.pendingDrain = false;
  endBall(game);
  return true;
}

// The HUD pill segment: the live window names the key and the seconds
// left; a rescued ball names the rescue instead. Null when neither.
export function buyBackPill(game) {
  const bb = game.buyback;
  if (!bb) return null;
  if (bb.armed) {
    return `◉ BUY-BACK — PRESS B • ${Math.max(0, bb.leftS).toFixed(1)}s`;
  }
  if (bb.usedThisBall && bb.rescues > 0) {
    return '◉ BUY-BACK — BALL RESCUED';
  }
  return null;
}

// The apron lamp: a small pill under the front rail, always on the table,
// naming the price. The dot is the state — gold when a ticket can buy
// the rescue, green and pulsing while the window is open, dim once the
// ball's rescue is spent, dark when no ticket can pay.
export function drawBuyBackLamp(ctx, game) {
  if (game.phase !== 'playing' || game.showProof) return;
  const bb = game.buyback;
  if (!bb) return;
  const x = 365, y = 1198, w = 230, h = 26, cx = x + w / 2, cy = y + h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(22, 11, 51, 0.95)';
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  const afford = game.modes.ticketsEarned >= BUYBACK_COST_TICKETS && !bb.usedThisBall;
  const dot = bb.armed ? '#80ed99' : bb.usedThisBall ? '#5a4a5a' : afford ? '#ffc93c' : '#241420';
  ctx.fillStyle = dot;
  if (bb.armed || afford) {
    ctx.shadowColor = dot;
    ctx.shadowBlur = bb.armed ? 16 : 10;
  }
  ctx.beginPath();
  ctx.arc(x + 17, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = bb.usedThisBall ? '#8a7a8a' : '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(bb.usedThisBall ? 'BUY-BACK — USED' : 'BUY-BACK — 1 TICKET', x + 30, cy + 1);
  ctx.restore();
}

// The drain prompt: a band across the apron's middle, between the ticket
// booth and the controls text, while the window is open — the price, the
// key, the seconds left on a shrinking bar, and the stake warning when
// one is standing. It never covers a booth, a sign or a number.
export function drawBuyBackPrompt(ctx, game) {
  const bb = game.buyback;
  if (!bb || !bb.armed) return;
  if (game.phase !== 'playing' || game.showProof) return;
  const x = 290, y = 1188, w = 380, h = 48;
  ctx.save();
  ctx.fillStyle = 'rgba(22, 11, 51, 0.97)';
  ctx.strokeStyle = '#80ed99';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  const staked = game.rival && game.rival.staked;
  const title = staked
    ? 'BUY-BACK — 1 TICKET — PRESS B • SAVES STAKE'
    : 'BUY-BACK — 1 TICKET — PRESS B';
  ctx.fillStyle = '#80ed99';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let size = 16;
  ctx.font = `bold ${size}px sans-serif`;
  while (size > 12 && ctx.measureText(title).width > w - 20) {
    size -= 1;
    ctx.font = `bold ${size}px sans-serif`;
  }
  ctx.fillText(title, 480, y + 22);
  const frac = Math.max(0, bb.leftS / BUYBACK_WINDOW_S);
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  ctx.fillRect(320, y + 32, 260, 7);
  ctx.fillStyle = frac > 0.5 ? '#80ed99' : frac > 0.25 ? '#ffc93c' : '#ff4d4d';
  ctx.fillRect(320, y + 32, 260 * frac, 7);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.max(0, bb.leftS).toFixed(1)}s`, 588, y + 40);
  ctx.restore();
}
