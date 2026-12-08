// main.js — boot, the game loop, and the wiring: collisions, rails, drains,
// missions, multiball, bonus and game over. Fixed-timestep, sub-stepped physics.
// The game is MIDWAY — The Carnival Table.
import { GAME_W, GAME_H, FIXED_DT, BALL_RADIUS, SKILL_SHOT_VALUE, TICKETS_NEEDED, LANE_DIVIDER_X } from './constants.js';
import { makeGame, applyStagedState } from './state.js';
import { stepBall, collideSegment, collideCircle, collideFlipper, pushTrail, makeBall } from './physics.js';
import { hitPopper, tickPoppers, totalPopperHits } from './bumpers.js';
import { hitDropTarget, bankComplete, bankDownCount, resetBank, tickBank, hitRollover, rolloversLitCount, resetRollovers, tickRollovers, BANK_BONUS } from './targets.js';
import { makeSpinner, collideSpinner, tickSpinner } from './spinner.js';
import { award, addPopup, tickScoring, raiseMultiplier, resetMultiplier, feedTicketMeter, fmt, logScore, SCORE_LOG } from './scoring.js';
import { progressMission, earnTicket, collectJackpot, showBanner, tickModes, missionsDoneCount } from './modes.js';
import { armBallSave, tickBallSave, nudge, clearTilt, saveRemainingS } from './ballsave.js';
import { computeBonus, startBonusCount, tickBonus, rankOnTable } from './bonus.js';
import { makeInput, bindInput, KEY_PLUNGER, KEY_NUDGE, KEY_PROOF, KEY_START } from './input.js';
import { startCharge, tickPlunger, releasePlunger, checkSkillShot, stageBall, PLUNGER_X, PLUNGER_REST_Y } from './plunger.js';
import { drawTable, drawFlippers, drawBall, drawPopups } from './render.js';
import { drawHud, drawBanner, drawWobble, drawProofScreen, drawGameOver } from './hud.js';
import { sfx, unlockAudio } from './audio.js';
import { inPlungerLane, pathPointAt, pathTangentAt, ORBIT_ENTRY_SPEED, COASTER_ENTRY_SPEED } from './table.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = GAME_W;
canvas.height = GAME_H;

const game = makeGame();
window.__midway = game; // playtest/debug handle: score, balls, phase, flippers
window.__scoreLog = SCORE_LOG;
const input = makeInput();
bindInput(input, canvas);

// ---- shot staging: ?shot=cover|aim|proof|grandprize&seed=1 -----------------
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  applyStagedState(game, shotName);
  document.title = `MIDWAY — ${shotName}`;
}
const statusEl = document.getElementById('status');
function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

// ---- serving ----------------------------------------------------------------
function serveBall() {
  const b = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  game.balls = [b];
  stageBall(game.plunger);
  armBallSave(game.ballSave, performance.now());
  game.stats.ballStartT = game.time;
  announce(`Ball ${game.ballNumber} of 3 — hold SPACE to launch`);
}

function startGame() {
  game.phase = 'playing';
  game.ballNumber = 1;
  game.scoring.score = 0;
  game.scoring.multiplier = 2;
  game.stats = { longestBallS: 0, ballsSaved: 0, bestCombo: 0, ballStartT: 0, ferrisHits: 0, coasterHits: 0, rampHits: 0, shotsFired: 0 };
  serveBall();
}

function endBall() {
  // Bonus countdown, then the next ball or game over.
  resetMultiplier(game.scoring);
  const bonus = computeBonus(game.scoring, game.modes);
  game.phase = 'bonus';
  startBonusCount(game.bonus, bonus.total);
  game.scoring.score += bonus.total;
  logScore('bonus', bonus.total, game.scoring.score);
  game.bonus.pendingNext = true;
}

function nextBallOrGameOver() {
  if (game.ballNumber >= 3) {
    game.phase = 'gameover';
    game.bonus.finalRank = rankOnTable(game.scoring.score);
    game.bonus.newHigh = game.bonus.finalRank > 0 && game.bonus.finalRank <= 3;
    announce(`Game over — final score ${fmt(game.scoring.score)}`);
    return;
  }
  game.ballNumber += 1;
  game.phase = 'playing';
  resetBank(game.bank);
  resetRollovers(game.table.rollovers);
  serveBall();
}

// ---- rails (ramps) ----------------------------------------------------------
function tryCaptureRail(b) {
  if (b.rail) return;
  // FERRIS WHEEL orbit: low-left, moving up fast.
  if (b.x < 150 && b.y > 480 && b.y < 640 && b.vy < -ORBIT_ENTRY_SPEED * 0.6 && Math.hypot(b.vx, b.vy) > ORBIT_ENTRY_SPEED * 0.7) {
    b.rail = { path: game.table.ferrisPath, t: 0, speed: Math.hypot(b.vx, b.vy) };
    b.railT = 0;
    return;
  }
  // ROLLER COASTER: left entry, moving right and up.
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

function updateRail(b, dt) {
  const rail = b.rail;
  const len = pathLength(rail.path);
  rail.t += (rail.speed * dt) / len;
  if (rail.t >= 1) {
    // Exit the ramp with the tangent's speed.
    const tan = pathTangentAt(rail.path, 0.999);
    const out = rail.path === game.table.ferrisPath ? 950 : 850;
    b.vx = tan.x * out;
    b.vy = tan.y * out + 120;
    b.rail = null;
    b.shadowLift = 0;
    onRampComplete(rail.path === game.table.ferrisPath ? 'ferris' : 'coaster', b);
    return;
  }
  const p = pathPointAt(rail.path, rail.t);
  b.x = p.x;
  b.y = p.y;
  b.shadowLift = 14;
}

function onRampComplete(which, b) {
  const sc = game.scoring;
  game.stats.rampHits += 1;
  if (which === 'ferris') {
    game.stats.ferrisHits += 1;
    award(sc, b.x, b.y, 5000, 'FERRIS WHEEL');
    progressMission(game.modes, 'carousel', 1);
    // The jackpot lives on the FERRIS WHEEL ramp: a lit jackpot pays 5x here.
    if (game.modes.jackpotLit) {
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

// ---- collisions -------------------------------------------------------------
function collideBall(b) {
  const g = game;
  for (const w of g.table.walls) collideSegment(b, w[0], w[1], w[2], w[3]);
  for (const p of g.table.posts) collideCircle(b, p.x, p.y, p.r);
  collideFlipper(b, g.flippers.left);
  collideFlipper(b, g.flippers.right);
  collideSpinner(b, g.spinner);
  // Popcorn poppers.
  hitPopper(b, g.poppers, (p, value) => {
    award(g.scoring, p.x, p.y - 40, value, '');
    progressMission(g.modes, 'balloonpop', 1);
    if (totalPopperHits(g.poppers) % 10 === 0) feedTicketMeter(g.scoring);
    sfx.bumper();
  });
  // Drop targets.
  hitDropTarget(b, g.bank, (t, value) => {
    award(g.scoring, t.x + 31, t.y - 10, value, t.letter);
    progressMission(g.modes, 'ringtoss', 1);
    if (bankComplete(g.bank)) {
      g.bank.bankLit = true;
      g.bank.bankFlash = 10;
      g.scoring.score += BANK_BONUS;
      logScore('BANK_BONUS', BANK_BONUS, g.scoring.score);
      addPopup(g.scoring, 480, 760, `BANK BONUS +${fmt(BANK_BONUS)}`);
      sfx.ticket();
      setTimeout(() => resetBank(g.bank), 1200);
    }
    sfx.target();
  });
  // Rollover ducks.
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
  // Slingshots kick the ball away — down-and-in toward the flipper, hard enough
  // to clear the sling zone in one kick (a weak kick lets the ball bounce in
  // place and farm the sling). A short cooldown stops one pass double-firing.
  for (const s of g.table.slings) {
    if (s.cooldown > 0) continue;
    const dx = b.x - s.cx;
    const dy = b.y - s.cy;
    if (dx * dx + dy * dy < (s.r + b.r) * (s.r + b.r)) {
      const dir = s.side === 'left' ? 1 : -1;
      b.vx = dir * 620 + b.vx * 0.2;
      b.vy = Math.abs(b.vy) * 0.3 + 420;
      s.flash = 6;
      s.cooldown = 0.3;
      award(g.scoring, s.cx, s.cy - 30, 100, '');
      progressMission(g.modes, 'whackamole', 1);
      sfx.sling();
    }
  }
  // Spinner turns pay per turn (handled in tickSpinner).
}

// ---- drain / ball save ------------------------------------------------------
function checkDrain(b) {
  if (b.y < game.table.drainY || inPlungerLane(b)) return false;
  const now = performance.now();
  if (game.ballSave.saveActive && now < game.ballSave.saveUntil) {
    // ENCORE: the ticket booth re-serves the ball.
    game.stats.ballsSaved += 1;
    game.ballSave.saveActive = false;
    addPopup(game.scoring, 480, 1150, 'ENCORE — BALL SAVED!');
    serveBall();
    sfx.ticket();
    return true;
  }
  return true; // drained for real
}

function removeBall(b) {
  game.balls = game.balls.filter((x) => x !== b);
  sfx.drain();
  if (game.balls.length === 0) {
    if (game.modes.multiball) game.modes.multiball = false;
    endBall();
  }
}

// ---- input ------------------------------------------------------------------
input.onKey = (code, down) => {
  unlockAudio();
  if (code === KEY_START && down && (game.phase === 'attract' || game.phase === 'gameover')) {
    if (game.phase === 'gameover') {
      // Fresh game: reset the table state.
      const fresh = makeGame();
      Object.assign(game, fresh);
    }
    startGame();
    return;
  }
  if (code === KEY_PROOF && down && game.phase === 'playing') {
    game.showProof = !game.showProof;
    return;
  }
  if (code === KEY_NUDGE && down && game.phase === 'playing' && !game.frozen) {
    const res = nudge(game.ballSave, game.balls, game.stats.shotsFired % 2 === 0 ? -1 : 1, -1, performance.now());
    if (res === 'tilt') {
      showBanner(game.modes, 'TILT!', 'Flippers dead — this ball is lost');
      setTimeout(() => { clearTilt(game.ballSave); }, 4000);
    } else if (res === 'warning') {
      addPopup(game.scoring, 480, 1150, 'WOBBLE WARNING!');
    }
    return;
  }
  if (code === KEY_PLUNGER) {
    if (down) startCharge(game.plunger);
    else if (game.plunger.charging && game.plunger.ballStaged && game.balls.length > 0) {
      const speed = releasePlunger(game.plunger, game.balls[0]);
      game.launchSpeed = speed;
      game.stats.shotsFired += 1;
      sfx.launch();
    }
  }
};

input.onClick = (x, y) => {
  unlockAudio();
  if (game.phase === 'attract') { startGame(); return; }
  if (game.phase === 'gameover') { startGame(); return; }
  // Ticket-stub button: top-right of the HUD.
  if (x > 860 && y < HUD_H) { game.showProof = !game.showProof; }
};

// ---- update -----------------------------------------------------------------
function update(dt) {
  game.time += dt;
  const g = game;
  // Flippers follow the input.
  g.flippers.left.held = input.leftDown;
  g.flippers.right.held = input.rightDown;
  g.flippers.left.update(dt);
  g.flippers.right.update(dt);
  if (input.leftDown && !g.flippers.left.wasDown) sfx.flipper();
  if (input.rightDown && !g.flippers.right.wasDown) sfx.flipper();
  g.flippers.left.wasDown = input.leftDown;
  g.flippers.right.wasDown = input.rightDown;

  tickPlunger(g.plunger, dt);
  tickModes(g.modes, dt);
  tickScoring(g.scoring, dt);
  tickPoppers(g.poppers);
  tickBank(g.bank);
  tickRollovers(g.table.rollovers);
  tickBallSave(g.ballSave, performance.now());
  tickSpinner(g.spinner, dt, (turns) => {
    g.scoring.score += turns * 100 * g.scoring.multiplier;
    logScore('SPINNER', turns * 100 * g.scoring.multiplier, g.scoring.score);
    progressMission(g.modes, 'strength', turns);
    addPopup(g.scoring, g.spinner.x, g.spinner.y - 60, `SPIN +${fmt(turns * 100 * g.scoring.multiplier)}`);
    sfx.spinner();
  });
  for (const s of g.table.slings) if (s.flash > 0) s.flash--;
  for (const s of g.table.slings) if (s.cooldown > 0) s.cooldown -= dt;
  if (g.scoring.combo > g.stats.bestCombo) g.stats.bestCombo = g.scoring.combo;

  if (g.phase === 'bonus') {
    tickBonus(g.bonus, dt, () => nextBallOrGameOver());
    return;
  }
  if (g.phase !== 'playing') return;

  // Multiball: three balls when the GRAND PRIZE locks.
  if (g.modes.multiball && g.balls.length === 1 && g.balls[0].y < 1100) {
    const b2 = makeBall(PLUNGER_X, PLUNGER_REST_Y - 40);
    b2.vy = -1400;
    const b3 = makeBall(420, 500, 300, -500);
    g.balls.push(b2, b3);
    showBanner(g.modes, 'GRAND PRIZE — MULTIBALL!', 'Three balls live — jackpot on the FERRIS WHEEL ramp!');
  }

  for (const b of [...g.balls]) {
    if (b.rail) {
      updateRail(b, dt);
      continue;
    }
    stepBall(b, dt, collideBall);
    tryCaptureRail(b);
    // Skill shot: the launched ball reaching the top of the lane.
    if (g.launchSpeed > 0 && b.y < 330 && b.x > LANE_DIVIDER_X) {
      const prize = checkSkillShot(g.plunger, g.launchSpeed);
      g.launchSpeed = 0;
      if (prize > 0) {
        g.scoring.score += prize;
        logScore('SKILL_SHOT', prize, g.scoring.score);
        addPopup(g.scoring, b.x, b.y - 30, `SKILL SHOT +${fmt(prize)}`);
        sfx.ticket();
      }
    }
    // The launched ball leaves the lane over the top arc: the lane's curve
    // kicks it left, over the divider and into the top of the table.
    if (b.x > LANE_DIVIDER_X && b.y < 360 && b.vy < 0) {
      b.vx = -Math.max(260, Math.abs(b.vy) * 0.25);
    }
    if (checkDrain(b)) removeBall(b);
    // Ball search: a ball that sits still in play — not on the plunger, not
    // cradled mid-flipper on a held flipper — gets a nudge toward the nearest
    // flipper tip. (A ball beside a pivot is a wedge, never a cradle.)
    if (!b.rail) {
      const speed = Math.hypot(b.vx, b.vy);
      const nearPivot = Math.hypot(b.x - g.flippers.left.px, b.y - g.flippers.left.py) < 34
        || Math.hypot(b.x - g.flippers.right.px, b.y - g.flippers.right.py) < 34;
      const cradled = !nearPivot && ((g.flippers.left.held && g.flippers.left.cradles(b))
        || (g.flippers.right.held && g.flippers.right.cradles(b)));
      if (speed < 40 && !inPlungerLane(b) && !cradled) {
        b.stillTime = (b.stillTime || 0) + dt;
        if (b.stillTime > 1.2) {
          b.stillTime = 0;
          b.vx = (b.x < 480 ? 1 : -1) * 380;
          b.vy = 260;
          addPopup(g.scoring, b.x, b.y - 20, 'BALL SEARCH');
        }
      } else {
        b.stillTime = 0;
      }
    }
    // A failed launch settles back in the lane: re-stage it on the plunger
    // so the player can launch again instead of staring at a dead ball.
    if (!g.plunger.ballStaged && b.x > LANE_DIVIDER_X && b.y > 1050 && Math.hypot(b.vx, b.vy) < 40) {
      b.x = PLUNGER_X;
      b.y = PLUNGER_REST_Y;
      b.vx = 0;
      b.vy = 0;
      stageBall(g.plunger);
      addPopup(g.scoring, 880, 1080, 'LAUNCH AGAIN');
    }
    pushTrail(b);
  }
  // Longest ball time.
  const ballTime = g.time - g.stats.ballStartT;
  if (ballTime > g.stats.longestBallS) g.stats.longestBallS = ballTime;
}

// ---- render -----------------------------------------------------------------
function render() {
  ctx.clearRect(0, 0, GAME_W, GAME_H);
  const t = game.frozen ? game.frozenT : game.time;
  drawTable(ctx, game, t);
  drawFlippers(ctx, game.flippers);
  for (const b of game.balls) drawBall(ctx, b);
  drawPopups(ctx, game.scoring.popups);
  drawHud(ctx, game);
  drawBanner(ctx, game);
  drawWobble(ctx, game);
  if (game.bonusLine) {
    ctx.save();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`BONUS ${fmt(game.bonusLine.value)} x ${game.bonusLine.mult}`, 60, 1160);
    ctx.restore();
  }
  if (game.showProof) drawProofScreen(ctx, game);
  if (game.phase === 'attract' && !game.frozen) {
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
    ctx.fillText('Earn tickets by aiming. Three tickets light the GRAND PRIZE.', 480, 596);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#80ed99';
    ctx.fillText('Press ENTER or click to play', 480, 660);
    ctx.restore();
  }
  if (game.phase === 'gameover' && !game.frozen) drawGameOver(ctx, game);
}

// ---- loop -------------------------------------------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    acc += dt;
    let steps = 0;
    while (acc >= FIXED_DT && steps < 8) {
      update(FIXED_DT);
      acc -= FIXED_DT;
      steps++;
    }
    if (steps === 8) acc = 0;
  }
  render();
  requestAnimationFrame(frame);
}
announce('MIDWAY — The Carnival Table. Press ENTER to play.');
requestAnimationFrame(frame);
