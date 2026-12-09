// modes.js — the six carnival-game missions, the ticket locks and GRAND PRIZE
// multiball. Systems feed each other: ramp completions earn tickets, tickets
// light prizes, prizes raise the multiplier, the multiplier raises bumper pay,
// bumper hits feed the ticket meter, tickets lock GRAND PRIZE.
import { MISSIONS, TICKETS_NEEDED, GRAND_PRIZE, MULTIBALL_BALLS } from './constants.js';
import { makeBall } from './physics.js';
import { PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';
import { sfx } from './audio.js';

export const GRAND_PRIZE_JACKPOT = GRAND_PRIZE;
export const LOCKS_NEEDED = TICKETS_NEEDED;
export const MULTIBALL_BALL_COUNT = MULTIBALL_BALLS;

export function makeModes() {
  return {
    missions: MISSIONS.map((m) => ({ ...m, progress: 0, done: false })),
    ticketsEarned: 0, // tickets toward the GRAND PRIZE lock
    locks: 0, // 0..3, shown as TICKET n/3
    multiball: false,
    jackpotLit: false,
    jackpotValue: GRAND_PRIZE,
    jackpotsCollected: 0,
    banner: null, // {text, sub, life}
    bannerLife: 0,
  };
}

export function missionById(modes, id) {
  return modes.missions.find((m) => m.id === id);
}

export function missionsDoneCount(modes) {
  return modes.missions.filter((m) => m.done).length;
}

// Advance a mission by n; completing it earns a ticket toward the lock.
export function progressMission(modes, id, n, onTicket) {
  const m = missionById(modes, id);
  if (!m || m.done) return false;
  m.progress = Math.min(m.goal, m.progress + n);
  if (m.progress >= m.goal) {
    m.done = true;
    showBanner(modes, `${m.name} COMPLETE!`, 'Ticket earned — one step closer to the GRAND PRIZE');
    earnTicket(modes, onTicket);
    return true;
  }
  return false;
}

export function showBanner(modes, text, sub) {
  modes.banner = { text, sub: sub || '' };
  modes.bannerLife = 2.6;
}

export function tickModes(modes, dt) {
  if (modes.bannerLife > 0) {
    modes.bannerLife -= dt;
    if (modes.bannerLife <= 0) modes.banner = null;
  }
}

// A ticket lights one lock. Three locks open GRAND PRIZE multiball.
export function earnTicket(modes, onMultiball) {
  modes.ticketsEarned += 1;
  if (modes.ticketsEarned >= LOCKS_NEEDED && !modes.multiball) {
    modes.locks = LOCKS_NEEDED;
    startGrandPrize(modes, onMultiball);
  } else {
    modes.locks = Math.min(LOCKS_NEEDED, modes.ticketsEarned);
  }
}

export function startGrandPrize(modes, onMultiball) {
  modes.multiball = true;
  modes.jackpotLit = true;
  showBanner(modes, 'GRAND PRIZE — MULTIBALL!', 'Jackpot lit on the FERRIS WHEEL ramp — 5x!');
  sfx.multiball();
  if (onMultiball) onMultiball();
}

// Collecting the jackpot on the lit FERRIS WHEEL ramp pays 5x the base value.
export function collectJackpot(modes) {
  if (!modes.jackpotLit) return 0;
  modes.jackpotsCollected += 1;
  modes.jackpotLit = false;
  modes.multiball = false;
  modes.ticketsEarned = 0;
  modes.locks = 0;
  showBanner(modes, 'GRAND PRIZE WON!', `Jackpot ${modes.jackpotValue.toLocaleString('en-US')} — the midway roars!`);
  return modes.jackpotValue;
}

export function resetModesForBall(modes) {
  // Locks and mission progress persist across balls; only the banner clears.
  modes.banner = null;
  modes.bannerLife = 0;
}

// GRAND PRIZE multiball: once the locks open it, three balls go live. The
// second ball launches from the plunger, the third drops in mid-table.
// Called once per tick from the conductor while multiball is lit.
export function maybeSpawnMultiball(game) {
  const g = game;
  if (!g.modes.multiball || g.balls.length !== 1 || g.balls[0].y >= 1100) return;
  const b2 = makeBall(PLUNGER_X, PLUNGER_REST_Y - 40);
  b2.vy = -1400;
  const b3 = makeBall(420, 500);
  g.balls.push(b2, b3);
  showBanner(g.modes, 'GRAND PRIZE — MULTIBALL!', 'Three balls live — jackpot on the FERRIS WHEEL ramp!');
}
