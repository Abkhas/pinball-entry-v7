// rails.js — the two ramps as rails. A fast ball at a ramp entry is captured
// onto the ramp's path, rides it to the exit, and leaves with the tangent's
// speed. One job: ramp capture, the ride, and the payout at the end. The
// FERRIS WHEEL ramp is where the jackpot lives; the ROLLER COASTER raises
// the multiplier. The lane-exit kick at the top of the plunger lane also
// lives here: it is the lane's geometry, not a collision.
import { LANE_DIVIDER_X } from './constants.js';
import { pathPointAt, pathTangentAt, ORBIT_ENTRY_SPEED, COASTER_ENTRY_SPEED } from './table.js';
import { award, addPopup, feedTicketMeter, fmt, logScore, raiseMultiplier } from './scoring.js';
import { progressMission, earnTicket, collectJackpot } from './modes.js';
import { collectChampionJackpot } from './champion.js';
import { collectCrownJackpot } from './crown.js';
import { sfx } from './audio.js';

export const FERRIS_EXIT_SPEED = 950;
export const COASTER_EXIT_SPEED = 850;
export const RAIL_LIFT_PX = 14;

// A fast ball at a ramp mouth is captured onto the path. The orbit takes a
// low-left ball moving up fast; the coaster takes a left-entry ball moving
// right and up.
export function tryCaptureRail(game, b) {
  if (b.rail) return;
  if (b.x < 150 && b.y > 480 && b.y < 640 && b.vy < -ORBIT_ENTRY_SPEED * 0.6
    && Math.hypot(b.vx, b.vy) > ORBIT_ENTRY_SPEED * 0.7) {
    b.rail = { path: game.table.ferrisPath, t: 0, speed: Math.hypot(b.vx, b.vy) };
    b.railT = 0;
    return;
  }
  if (b.x > 110 && b.x < 170 && b.y > 660 && b.y < 760 && b.vx > 240 && b.vy < 120) {
    b.rail = { path: game.table.coasterPath, t: 0, speed: Math.hypot(b.vx, b.vy) };
    b.railT = 0;
  }
}

function pathLength(path) {
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return len;
}

// Advance a ball along its captured rail. At the end it leaves with the
// tangent's speed plus a downward kick, and the ramp pays out.
export function updateRail(game, b, dt) {
  const rail = b.rail;
  const len = pathLength(rail.path);
  rail.t += (rail.speed * dt) / len;
  if (rail.t >= 1) {
    const tan = pathTangentAt(rail.path, 0.999);
    const out = rail.path === game.table.ferrisPath ? FERRIS_EXIT_SPEED : COASTER_EXIT_SPEED;
    b.vx = tan.x * out;
    b.vy = tan.y * out + 120;
    b.rail = null;
    b.shadowLift = 0;
    onRampComplete(game, rail.path === game.table.ferrisPath ? 'ferris' : 'coaster', b);
    return;
  }
  const p = pathPointAt(rail.path, rail.t);
  b.x = p.x;
  b.y = p.y;
  b.shadowLift = RAIL_LIFT_PX;
}

// The payout at the end of a ramp. Both ramps pay 5,000, feed the carousel
// mission and the ticket meter. The ferris ramp also pays a lit jackpot;
// the coaster ramp also raises the multiplier.
export function onRampComplete(game, which, b) {
  const sc = game.scoring;
  game.stats.rampHits += 1;
  if (which === 'ferris') {
    game.stats.ferrisHits += 1;
    award(sc, b.x, b.y, 5000, 'FERRIS WHEEL');
    progressMission(game.modes, 'carousel', 1);
    // The jackpot lives on the FERRIS WHEEL ramp: a lit jackpot pays 5x here.
    // While CHAMPION is live the ramp pays the wizard ladder instead — the
    // GRAND PRIZE jackpot stays lit underneath for after the window closes.
    // While MIDWAY CROWN is live the ramp pays the crown jackpot instead:
    // 750,000, once per crown, and the window stays open after it is paid.
    if (game.crown.active) {
      const jp = collectCrownJackpot(game);
      if (jp > 0) {
        sc.score += jp;
        logScore('CROWN_JACKPOT', jp, sc.score);
        addPopup(sc, b.x, b.y - 30, `CROWN JACKPOT +${fmt(jp)}`);
      }
    } else if (game.champion.active) {
      const jp = collectChampionJackpot(game);
      if (jp > 0) {
        sc.score += jp;
        logScore('CHAMPION_JACKPOT', jp, sc.score);
        addPopup(sc, b.x, b.y - 30, `CHAMPION JACKPOT +${fmt(jp)}`);
      }
    } else if (game.modes.jackpotLit) {
      const jp = collectJackpot(game.modes);
      if (jp > 0) {
        sc.score += jp;
        logScore('JACKPOT', jp, sc.score);
        addPopup(sc, b.x, b.y - 30, `JACKPOT +${fmt(jp)}`);
        sfx.jackpot();
      }
    }
    if (feedTicketMeter(sc)) {
      earnTicket(game.modes);
      addPopup(sc, b.x, b.y - 60, 'TICKET EARNED!');
      sfx.ticket();
    }
    sfx.ramp();
  } else {
    game.stats.coasterHits += 1;
    award(sc, b.x, b.y, 5000, 'ROLLER COASTER');
    progressMission(game.modes, 'carousel', 1);
    if (raiseMultiplier(sc)) {
      addPopup(sc, b.x, b.y - 30, `MULTIPLIER x${sc.multiplier}!`);
    }
    if (feedTicketMeter(sc)) {
      earnTicket(game.modes);
      addPopup(sc, b.x, b.y - 60, 'TICKET EARNED!');
      sfx.ticket();
    }
    sfx.ramp();
  }
}

// The launched ball leaves the lane over the top arc: the lane's curve kicks
// it left, over the divider and into the top of the table.
export function tryLaneExit(game, b) {
  if (b.x > LANE_DIVIDER_X && b.y < 360 && b.vy < 0) {
    b.vx = -Math.max(260, Math.abs(b.vy) * 0.25);
  }
}
