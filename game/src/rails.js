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
import { collectGrandCrownJackpot } from './grand-crown.js';
import { JEWEL_ENTRY, JEWEL_DROP, bankJewel } from './crown-jewel.js';
import { sfx } from './audio.js';

export const FERRIS_EXIT_SPEED = 950;
export const COASTER_EXIT_SPEED = 850;
export const RAIL_LIFT_PX = 14;

// A fast ball at a ramp mouth is captured onto the path. The orbit takes a
// low-left ball moving up fast; the coaster takes a left-entry ball moving
// right and up. The jewel rail takes a low-left ball moving up AND to the
// right fast — the rightward speed is what tells it apart from a ball
// hugging the left wall up into the FERRIS WHEEL orbit — so it is checked
// first: an aimed up-right shot rides the jewel rail, a straight wall shot
// rides the orbit.
export function tryCaptureRail(game, b) {
  if (b.rail) return;
  if (b.x > JEWEL_ENTRY.x0 && b.x < JEWEL_ENTRY.x1 && b.y > JEWEL_ENTRY.y0 && b.y < JEWEL_ENTRY.y1
    && b.vx > JEWEL_ENTRY.minVx && b.vy < JEWEL_ENTRY.minVy) {
    b.rail = { path: game.table.jewelPath, t: 0, speed: Math.hypot(b.vx, b.vy) };
    b.railT = 0;
    return;
  }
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
// tangent's speed plus a downward kick, and the ramp pays out. The jewel
// rail ends at the vault instead: the ball drops out of the vault's chute
// back onto the table.
export function updateRail(game, b, dt) {
  const rail = b.rail;
  const len = pathLength(rail.path);
  rail.t += (rail.speed * dt) / len;
  if (rail.t >= 1) {
    if (rail.path === game.table.jewelPath) {
      b.rail = null;
      b.shadowLift = 0;
      onRampComplete(game, 'jewel', b);
      b.x = JEWEL_DROP.x;
      b.y = JEWEL_DROP.y;
      b.vx = JEWEL_DROP.vx;
      b.vy = JEWEL_DROP.vy;
      return;
    }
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

// The payout at the end of a ramp. The ferris ramp pays 5,000 and the
// coaster ramp pays its climbing value; both feed the carousel mission and
// the ticket meter. The ferris ramp also pays a lit jackpot;
// the coaster ramp also raises the multiplier.
export function onRampComplete(game, which, b) {
  const sc = game.scoring;
  game.stats.rampHits += 1;
  if (which === 'ferris') {
    game.stats.ferrisHits += 1;
    award(sc, b.x, b.y, 5000, 'FERRIS WHEEL');
    progressMission(game.modes, 'carousel', 1);
    // The jackpot lives on the FERRIS WHEEL ramp: a lit jackpot pays 5x here.
    // While GRAND CROWN is live the ramp pays the grand ladder instead — the
    // biggest window on the table pays first. While MIDWAY CROWN is live the
    // ramp pays the crown jackpot instead: 750,000, once per crown, and the
    // window stays open after it is paid. While CHAMPION is live the ramp
    // pays the wizard ladder instead — the GRAND PRIZE jackpot stays lit
    // underneath for after the window closes.
    if (game.grandCrown.active) {
      const jp = collectGrandCrownJackpot(game);
      if (jp > 0) {
        sc.score += jp;
        logScore('GRAND_CROWN_JACKPOT', jp, sc.score);
        addPopup(sc, b.x, b.y - 30, `GRAND CROWN JACKPOT +${fmt(jp)}`);
      }
    } else if (game.crown.active) {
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
  } else if (which === 'jewel') {
    // The CROWN JEWEL rail: the ride pays like a ramp and feeds the
    // carousel mission and the ticket meter. While GRAND CROWN is live the
    // ride pays the grand ladder instead of a jewel. While MIDWAY CROWN is
    // lit the ride banks a jewel toward GRAND CROWN.
    game.stats.rampHits += 1;
    award(sc, b.x, b.y, 5000, 'CROWN JEWEL');
    progressMission(game.modes, 'carousel', 1);
    if (game.grandCrown.active) {
      const jp = collectGrandCrownJackpot(game);
      if (jp > 0) {
        sc.score += jp;
        logScore('GRAND_CROWN_JACKPOT', jp, sc.score);
        addPopup(sc, b.x, b.y - 30, `GRAND CROWN JACKPOT +${fmt(jp)}`);
      }
    } else if (bankJewel(game)) {
      addPopup(sc, b.x, b.y - 30, `CROWN JEWEL ${game.grandCrown.jewels}/3!`);
    }
    if (feedTicketMeter(sc)) {
      earnTicket(game.modes);
      addPopup(sc, b.x, b.y - 60, 'TICKET EARNED!');
      sfx.ticket();
    }
    sfx.ramp();
  } else {
    game.stats.coasterHits += 1;
    // The coaster is the table's climbing ramp: each ride pays the ramp's
    // current value and raises it 5,000, to a 50,000 cap — a ride that pays
    // late pays more than one that pays early, and a drain resets the climb.
    const ramp = game.coasterRamp || 5000;
    award(sc, b.x, b.y, ramp, 'ROLLER COASTER');
    game.coasterRamp = Math.min(ramp + 5000, 50000);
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
