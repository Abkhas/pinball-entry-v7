// controls.js — what the player's hands do. Keyboard and pointer input,
// translated into game actions: start, flipper keys are read live by the
// conductor, but the discrete actions live here — start the game, toggle the
// ticket-stub proof screen, nudge the table, charge and release the plunger,
// click to start. One job: input events in, game actions out.
import { HUD_H } from './constants.js';
import { startGame, freshGameInto } from './gameflow.js';
import { nudge, clearTilt } from './ballsave.js';
import { showBanner } from './modes.js';
import { addPopup } from './scoring.js';
import { startCharge, releasePlunger } from './plunger.js';
import { KEY_PLUNGER, KEY_NUDGE, KEY_PROOF, KEY_START } from './input.js';
import { sfx, unlockAudio } from './audio.js';

// Wire the input object's callbacks to the game. `announce` writes the
// screen-reader status line. The conductor keeps reading the held flipper
// keys itself every tick.
export function bindControls(game, input, announce) {
  input.onKey = (code, down) => {
    unlockAudio();
    if (code === KEY_START && down && (game.phase === 'attract' || game.phase === 'gameover')) {
      if (game.phase === 'gameover') freshGameInto(game);
      startGame(game, announce);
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
        sfx.tilt();
        setTimeout(() => { clearTilt(game.ballSave); }, 4000);
      } else if (res === 'warning') {
        addPopup(game.scoring, 480, 1150, 'WOBBLE WARNING!');
        sfx.nudge();
      } else if (res === 'ok') {
        sfx.nudge();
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
    if (game.phase === 'attract') { startGame(game, announce); return; }
    if (game.phase === 'gameover') { startGame(game, announce); return; }
    // Ticket-stub button: top-right of the HUD.
    if (x > 860 && y < HUD_H) { game.showProof = !game.showProof; }
  };
}
