// ramps.js — the two named ramps and the ferris wheel that anchors the dome.
// The FERRIS WHEEL orbit coils around the top dome with lit chevrons; the
// ROLLER COASTER track dives across the mid-table on trestles. One job: the
// ramps and the wheel. The rail physics lives in rails.js.
import { FERRIS_WHEEL_CX, FERRIS_WHEEL_CY, FERRIS_WHEEL_R } from './table.js';
import { WARM_LIGHTS } from './palette.js';
import { championCurrent, championNext } from './champion.js';
import { grandCrownCurrent, grandCrownNext } from './grand-crown.js';
import { drawJewelRail } from './crown-jewel.js';
import { fmt } from './scoring.js';

const LIGHT_COLORS = WARM_LIGHTS;

// The ferris wheel: night-sky disc, glowing rim, turning spokes and cabins,
// and the jackpot light in the hub. Gold when the jackpot is lit, red when not.
function drawFerrisWheel(ctx, t, jackpotLit) {
  const cx = FERRIS_WHEEL_CX;
  const cy = FERRIS_WHEEL_CY;
  const r = FERRIS_WHEEL_R;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r + 26);
  g.addColorStop(0, '#2b1a5e');
  g.addColorStop(1, '#160b33');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = jackpotLit ? '#ffd166' : '#e63946';
  ctx.lineWidth = 7;
  ctx.shadowColor = jackpotLit ? '#ffd166' : '#e63946';
  ctx.shadowBlur = jackpotLit ? 26 : 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Spokes and cabins: the wheel turns as you score.
  const cabins = 8;
  for (let i = 0; i < cabins; i++) {
    const a = (t * 0.12) + (i * Math.PI * 2) / cabins;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.shadowColor = LIGHT_COLORS[i % LIGHT_COLORS.length];
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Hub: the jackpot light.
  ctx.fillStyle = jackpotLit ? '#fff3d6' : '#6d1a2d';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (jackpotLit) {
    ctx.fillStyle = '#6d1a2d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy + 1);
  }
  ctx.restore();
}

// Paint the wheel and both ramps, with their lit labels and values.
export function drawRamps(ctx, game, t) {
  const { table, modes } = game;
  // The hub lights for a lit jackpot — the GRAND PRIZE one, or the
  // CHAMPION ladder while the wizard window is live.
  drawFerrisWheel(ctx, t, modes.jackpotLit || (game.champion && game.champion.active));

  // Orbit lane: the FERRIS WHEEL ramp, a lit rail with chevrons.
  ctx.save();
  ctx.strokeStyle = modes.jackpotLit ? '#ffd166' : '#ffb703';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = modes.jackpotLit ? 18 : 8;
  ctx.beginPath();
  table.ferrisPath.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d6';
  for (let i = 3; i < table.ferrisPath.length - 3; i += 6) {
    const p = table.ferrisPath[i];
    const q = table.ferrisPath[i + 1];
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillText('FERRIS WHEEL', 480, 122);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = modes.jackpotLit ? '#ffd166' : '#ffdf8a';
  // While GRAND CROWN is live the ramp pays the grand ladder, so its label
  // names the current rung and the next one — the ladder on the table. While
  // CHAMPION is live it pays the wizard ladder instead.
  const gc = game.grandCrown;
  const gcLabel = gc && gc.active
    ? (grandCrownNext(gc) !== null
      ? `★ GRAND CROWN — ${fmt(grandCrownCurrent(gc))} → ${fmt(grandCrownNext(gc))} ★`
      : `★ GRAND CROWN — FINAL ${fmt(grandCrownCurrent(gc))} ★`)
    : null;
  const ch = game.champion;
  const champLabel = ch && ch.active
    ? (championNext(ch) !== null
      ? `★ CHAMPION — ${fmt(championCurrent(ch))} → ${fmt(championNext(ch))} ★`
      : `★ CHAMPION — FINAL ${fmt(championCurrent(ch))} ★`)
    : null;
  ctx.fillText(gcLabel || champLabel || (modes.jackpotLit ? '★ GRAND PRIZE LIT — 250,000 ★' : 'RAMP — 5,000  •  JACKPOT 250,000'), 480, 140);
  ctx.restore();

  // CROWN JEWEL rail and vault: the raised rail up the left wall, arcing
  // over the upper-left into the vault under the dome.
  drawJewelRail(ctx, game);

  // ROLLER COASTER ramp: a coaster track diving across the mid-table.
  // Warm gold, one palette with the ferris orbit — never a competing cyan.
  ctx.save();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  table.coasterPath.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Trestle supports, standing on the track: two posts clear of the
  // booth-tour tracker below, their tops on the arc itself (y 634).
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 4;
  for (const x of [260, 700]) {
    ctx.beginPath();
    ctx.moveTo(x, 634);
    ctx.lineTo(x, 700);
    ctx.stroke();
  }
  // The ramp's name and value ride one line under the arch, clear of the
  // BANK board above and the booth-tour tracker below it. The coaster is
  // the table's climbing ramp: the line prints the next ride's pay beside
  // the one after it, so the value reads as a climb shot to shot, and at
  // the 50,000 cap it names the cap instead of a next step. A mode banner
  // covers this line while it is up, so the label hides rather than
  // peeking out from behind the banner's edges.
  if (!game.modes.banner) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    const cur = game.coasterRamp || 5000;
    const nxt = Math.min(cur + 5000, 50000);
    ctx.fillText(
      cur >= 50000
        ? 'ROLLER COASTER — JACKPOT RAMP 50,000 • MAX'
        : `ROLLER COASTER — JACKPOT RAMP ${fmt(cur)} → NEXT ${fmt(nxt)}`,
      480, 684,
    );
  }
  ctx.restore();
}
