// collisions.js — every hit test for one ball, in one place. Walls, posts,
// flippers, the carousel spinner, popcorn poppers, the ring-toss bank, duck
// rollovers and the slingshots. One job: decide what the ball touched and
// pay out for it. The conductor calls collideBall once per physics sub-step
// (via stepBall); the ramp rails live in rails.js, the drain in drain.js.
import { collideSegment, collideCircle, collideFlipper } from './physics.js';
import { hitPopper, tickPoppers, totalPopperHits } from './bumpers.js';
import { hitDropTarget, bankComplete, resetBank, hitRollover, rolloversLitCount, resetRollovers, BANK_BONUS } from './targets.js';
import { hitStarTarget } from './targets.js';
import { hitJackpotLane, startGrandMidway, relightGrandJackpot, collectGrandJackpot, GRAND_MIDWAY_JACKPOT, JACKPOT_LANE } from './grandmidway.js';
import { startChampion, collectChampionJackpot } from './champion.js';
import { collectGrandCrownJackpot } from './grand-crown.js';
import { bankJewel } from './crown-jewel.js';
import { CROWN_POPPER_MULT } from './crown.js';
import { hitBooth, completeTour, tickBooths } from './booths.js';
import { hitCandyCart, collectCandyPrize, tickCandyCart } from './candy.js';
import { hitDunkTank, collectDunkHit, collectDunkPrize, tickDunkTank } from './dunk.js';
import { collideSpinner } from './spinner.js';
import { award, addPopup, feedTicketMeter, fmt, logScore } from './scoring.js';
import { progressMission, earnTicket } from './modes.js';
import { sfx } from './audio.js';

export const SLING_KICK_X = 620;
export const SLING_KICK_Y = 420;
export const SLING_COOLDOWN_S = 0.3;

// One ball against everything on the table. The callbacks inside pay out
// score, advance missions and play sounds — a hit is cause and effect in the
// same frame, never a silent bounce.
export function collideBall(game, b) {
  const g = game;
  for (const w of g.table.walls) collideSegment(b, w[0], w[1], w[2], w[3]);
  for (const p of g.table.posts) collideCircle(b, p.x, p.y, p.r);
  collideFlipper(b, g.flippers.left);
  collideFlipper(b, g.flippers.right);
  collideSpinner(b, g.spinner);

  // Popcorn poppers: a hit flashes the ring and feeds the balloon mission.
  // While MIDWAY CROWN is live every popper pays 5x its base value.
  hitPopper(b, g.poppers, (p, value) => {
    const crowned = g.crown.active;
    award(g.scoring, p.x, p.y - 40, crowned ? value * CROWN_POPPER_MULT : value, crowned ? 'CROWN ×5' : '');
    progressMission(g.modes, 'balloonpop', 1);
    if (totalPopperHits(g.poppers) % 10 === 0) feedTicketMeter(g.scoring);
    sfx.bumper();
  });

  // Drop targets: a hit drops the letter and feeds the ring-toss mission.
  // All six down lights the bank and pays the bank bonus.
  hitDropTarget(b, g.bank, (t, value) => {
    award(g.scoring, t.x + 31, t.y - 10, value, t.letter);
    progressMission(g.modes, 'ringtoss', 1);
    if (bankComplete(g.bank)) {
      g.bank.bankLit = true;
      g.bank.bankFlash = 10;
      g.bank.completions += 1;
      g.scoring.score += BANK_BONUS;
      logScore('BANK_BONUS', BANK_BONUS, g.scoring.score);
      // The first completion teaches the second rung: once more in this
      // ball starts GRAND MIDWAY. The popup is the teaching, the banner
      // is the payoff when the second completion lands. A third completion
      // in the same ball lights CHAMPION, the wizard mode above it.
      addPopup(g.scoring, 480, 760, g.bank.completions === 1
        ? `BANK BONUS +${fmt(BANK_BONUS)} — ONCE MORE FOR GRAND MIDWAY!`
        : g.bank.completions === 3
          ? `BANK BONUS +${fmt(BANK_BONUS)} — CHAMPION MODE LIT!`
          : `BANK BONUS +${fmt(BANK_BONUS)}`);
      sfx.ticket();
      // Third rung: completing R-I-N-G-S a third time in one ball starts
      // CHAMPION wizard mode. Second rung: completing it twice starts
      // GRAND MIDWAY multiball; completing it again while the mode is live
      // re-lights a spent JACKPOT lane.
      if (g.bank.completions === 3) {
        startChampion(g);
      } else if (g.bank.completions >= 2) {
        if (!g.grandMidway.active) startGrandMidway(g);
        else if (!g.grandMidway.jackpotLit) relightGrandJackpot(g);
      }
      // Fourth rung feeder: completing R-I-N-G-S a fourth time in one ball
      // while MIDWAY CROWN is lit banks a CROWN JEWEL toward GRAND CROWN —
      // the bank is the rail's second feeder for the fifth rung.
      if (g.bank.completions === 4 && g.crown.active && bankJewel(g)) {
        addPopup(g.scoring, 480, 720, `CROWN JEWEL ${g.grandCrown.jewels}/3!`);
      }
      setTimeout(() => resetBank(g.bank), 1200);
    }
    sfx.target();
  });

  // Rollover ducks: light all three and the pond pays.
  hitRollover(b, g.table.rollovers, (r, value) => {
    award(g.scoring, r.x, r.y - 26, value, r.letter);
    progressMission(g.modes, 'duckpond', 1);
    if (rolloversLitCount(g.table.rollovers) === 3) {
      g.scoring.score += 5000;
      logScore('DUCK_POND', 5000, g.scoring.score);
      addPopup(g.scoring, 480, 150, 'DUCK POND +5,000');
      setTimeout(() => resetRollovers(g.table.rollovers), 1200);
    }
    sfx.rollover();
  });

  // Booth tour: a hit lights one midway booth. All five lit in one ball
  // completes the tour — a growing bonus plus a GRAND PRIZE ticket.
  const boothRes = hitBooth(b, g.tour, (booth, value) => {
    award(g.scoring, booth.x + 23, booth.y - 10, value, booth.name);
    sfx.booth();
  });
  if (boothRes && boothRes.tourComplete) completeTour(g, boothRes.bonus);

  // TICKET STARS: a hit lights the star, pays, and feeds the ticket
  // meter — three star hits earn a ticket toward the GRAND PRIZE lock,
  // the same meter the ramps feed. The lowest targets feed the top prize.
  hitStarTarget(b, g.stars, (s, value) => {
    award(g.scoring, s.x, s.y - 34, value, 'TICKET STAR');
    if (feedTicketMeter(g.scoring)) {
      earnTicket(g.modes);
      addPopup(g.scoring, s.x, s.y - 60, 'TICKET EARNED!');
      sfx.ticket();
    }
    sfx.star();
  });

  // CANDY CART: a pass through the cart lane collects the lit prize and
  // advances the lamp — 10,000, then 25,000, then 50,000, then the EXTRA
  // BALL, once per game. The lamp always names the next prize.
  const candyPrize = hitCandyCart(b, g.candy);
  if (candyPrize) collectCandyPrize(g, candyPrize);

  // DUNK TANK: a hit on the button wobbles the clown's seat — three hits
  // dunk the clown and pay the next ladder rung: 25,000, then 50,000,
  // then 100,000, then 250,000, then the ladder restarts. The pill under
  // the tank always names the next dunk prize.
  const dunkRes = hitDunkTank(b, g.dunk);
  if (dunkRes) {
    if (dunkRes.dunk) collectDunkPrize(g, dunkRes.prize);
    else collectDunkHit(g, dunkRes);
  }

  // GRAND MIDWAY JACKPOT lane: a ball rolling through the lit left inlane
  // pays the jackpot and ends the mode — the balls already live keep
  // playing. The lane only pays while it is lit, so a dead lane is just
  // a lane, never a farm. While GRAND CROWN is live the same lane pays the
  // grand ladder instead, rung by rung, and the GRAND MIDWAY jackpot stays
  // lit underneath for after the window closes. While CHAMPION is live the
  // lane pays the wizard ladder instead.
  if (hitJackpotLane(b, g.grandMidway, g.champion.active || g.grandCrown.active)) {
    if (g.grandCrown.active) {
      // One rung per pass through the lane: a ball parked in the trigger
      // pays once, then the lane re-arms only after every ball leaves it.
      if (g.grandCrown.laneArmed) {
        g.grandCrown.laneArmed = false;
        const jp = collectGrandCrownJackpot(g);
        if (jp > 0) {
          g.scoring.score += jp;
          logScore('GRAND_CROWN_JACKPOT', jp, g.scoring.score);
          addPopup(g.scoring, JACKPOT_LANE.x, JACKPOT_LANE.y - 40, `GRAND CROWN JACKPOT +${fmt(jp)}`);
        }
      }
    } else if (g.champion.active) {
      // One rung per pass through the lane: a ball parked in the trigger
      // pays once, then the lane re-arms only after every ball leaves it.
      if (g.champion.laneArmed) {
        g.champion.laneArmed = false;
        const jp = collectChampionJackpot(g);
        if (jp > 0) {
          g.scoring.score += jp;
          logScore('CHAMPION_JACKPOT', jp, g.scoring.score);
          addPopup(g.scoring, JACKPOT_LANE.x, JACKPOT_LANE.y - 40, `CHAMPION JACKPOT +${fmt(jp)}`);
        }
      }
    } else {
      const jp = collectGrandJackpot(g);
      if (jp > 0) {
        g.scoring.score += jp;
        logScore('GRAND_MIDWAY_JACKPOT', jp, g.scoring.score);
        addPopup(g.scoring, JACKPOT_LANE.x, JACKPOT_LANE.y - 40, `GRAND MIDWAY JACKPOT +${fmt(jp)}`);
        sfx.grandJackpot();
      }
    }
  }

  // Slingshots kick the ball away — down-and-in toward the flipper, hard
  // enough to clear the sling zone in one kick (a weak kick lets the ball
  // bounce in place and farm the sling). A short cooldown stops one pass
  // double-firing.
  for (const s of g.table.slings) {
    if (s.cooldown > 0) continue;
    const dx = b.x - s.cx;
    const dy = b.y - s.cy;
    if (dx * dx + dy * dy < (s.r + b.r) * (s.r + b.r)) {
      const dir = s.side === 'left' ? 1 : -1;
      b.vx = dir * SLING_KICK_X + b.vx * 0.2;
      b.vy = Math.abs(b.vy) * 0.3 + SLING_KICK_Y;
      s.flash = 6;
      s.cooldown = SLING_COOLDOWN_S;
      award(g.scoring, s.cx, s.cy - 30, 100, '');
      progressMission(g.modes, 'whackamole', 1);
      sfx.sling();
    }
  }
}

// Per-frame decay for the features collisions.js owns. Called once per tick
// from the conductor, never from inside a hit test.
export function tickCollisionFx(game, dt) {
  tickPoppers(game.poppers);
  tickBooths(game.tour);
  tickCandyCart(game);
  tickDunkTank(game);
  for (const s of game.table.slings) {
    if (s.flash > 0) s.flash--;
    if (s.cooldown > 0) s.cooldown -= dt;
  }
}
