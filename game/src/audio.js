// audio.js — original synthesised sounds only (WebAudio, no samples, no music
// from anywhere else). Every scored event has its own voice, so the player
// hears what the ball just did without looking at the score: a flipper snap,
// a bumper pop, a ramp chime, a booth two-note chime, a skill-shot fanfare,
// a multiball roar, a GRAND MIDWAY call, a CHAMPION wizard call, a MIDWAY
// CROWN call and a crown jackpot fanfare, a CROWN JEWEL chime, a GRAND CROWN
// call and a grand jackpot fanfare, an ENCORE save chime, a nudge thud, a
// tilt buzz, a jackpot fanfare and a GRAND MIDWAY jackpot fanfare, a candy
// cart chime and an extra-ball fanfare, a dunk-button thunk and a dunk fanfare.
// Nothing on the table scores in silence.
export const AUDIO_ENABLED = true;

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audioCtx();
}

export function setMuted(m) {
  muted = m;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !AUDIO_ENABLED) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

// A short arpeggio: one tone per step, each starting `step` after the last.
function arp(notes, step, dur, type, gain) {
  notes.forEach((f, i) => {
    setTimeout(() => tone(f, dur, type, gain), i * step);
  });
}

export const sfx = {
  flipper() { tone(220, 0.07, 'square', 0.08, 440); },
  bumper() { tone(520, 0.09, 'sine', 0.14, 780); },
  target() { tone(660, 0.08, 'triangle', 0.12, 990); },
  rollover() { tone(880, 0.1, 'sine', 0.1, 1320); },
  ramp() { tone(392, 0.16, 'triangle', 0.12, 784); },
  spinner() { tone(740, 0.05, 'sine', 0.06, 740); },
  sling() { tone(180, 0.08, 'square', 0.1, 300); },
  ticket() { tone(1046, 0.12, 'sine', 0.12, 1568); },
  // A booth lights: two rising notes, a chime, never the plain target tick.
  booth() {
    tone(784, 0.09, 'triangle', 0.12);
    setTimeout(() => tone(1175, 0.14, 'triangle', 0.12), 80);
  },
  // A skill-shot tier pays: a three-note rising fanfare, higher than a booth.
  skillshot() { arp([659, 880, 1318], 70, 0.14, 'triangle', 0.13); },
  // GRAND PRIZE multiball opens: a fast rising run, the loudest call on the table.
  multiball() { arp([392, 523, 659, 784, 1046, 1318], 60, 0.16, 'square', 0.09); },
  // GRAND MIDWAY opens: a carnival calliope call — triangle, not square,
  // seven notes with a repeated lift, so it never reads as the GRAND
  // PRIZE roar. A low root under it keeps the table warm.
  grandMidway() {
    tone(262, 0.5, 'sine', 0.1);
    arp([523, 659, 784, 1046, 784, 1046, 1318], 70, 0.15, 'triangle', 0.12);
  },
  // ENCORE rescues a drained ball: a warm two-note save chime, low then high.
  ballsave() {
    tone(523, 0.14, 'sine', 0.13);
    setTimeout(() => tone(1046, 0.2, 'sine', 0.13), 110);
  },
  // A nudge shoves the table: a short low thud.
  nudge() { tone(140, 0.09, 'sine', 0.14, 70); },
  // A tilt kills the ball: a low buzzing saw, falling away.
  tilt() { tone(220, 0.5, 'sawtooth', 0.1, 55); },
  // A TICKET STAR lights: a bright ping, one octave above a rollover.
  star() { tone(1318, 0.12, 'sine', 0.12, 1760); },
  // A champion bounty pays: a bright three-note call, higher than a ticket,
  // shorter than a jackpot — beating a name on the card gets its own voice.
  bounty() { arp([880, 1175, 1568], 70, 0.16, 'triangle', 0.13); },
  // A CANDY CART prize pays: a sweet two-note chime, brighter than a
  // rollover, shorter than a bounty — the lane's prize gets its own voice.
  candy() {
    tone(1046, 0.1, 'sine', 0.12);
    setTimeout(() => tone(1568, 0.16, 'sine', 0.12), 90);
  },
  // The CANDY CART pays the EXTRA BALL: a four-note rising fanfare, a
  // step above the cart's own chime — the top prize sounds like the top.
  candyExtra() { arp([1046, 1318, 1568, 2093], 70, 0.18, 'triangle', 0.14); },
  // A DUNK TANK button hit: a dull wooden thunk, lower than a target
  // tick — the seat wobbles, the clown does not fall yet.
  dunkHit() { tone(160, 0.09, 'square', 0.12, 90); },
  // The clown takes the plunge: a falling slide into the water, then a
  // bright three-note fanfare — the dunk pays, and it sounds like a prize.
  dunk() {
    tone(600, 0.3, 'sine', 0.12, 120);
    setTimeout(() => arp([880, 1175, 1568], 70, 0.16, 'triangle', 0.13), 220);
  },
  jackpot() {
    arp([523, 659, 784, 1046], 90, 0.22, 'triangle', 0.14);
  },
  // A GRAND MIDWAY jackpot pays: five notes, higher and longer than the
  // GRAND PRIZE jackpot, with a low root — the biggest single payout on
  // the table gets the biggest fanfare.
  grandJackpot() {
    tone(262, 0.6, 'sine', 0.1);
    arp([659, 784, 1046, 1318, 1568], 80, 0.22, 'triangle', 0.14);
  },
  // CHAMPION wizard mode opens: a bright eight-note calliope run, higher
  // and faster than the GRAND MIDWAY call, with a low root under it.
  champion() {
    tone(262, 0.5, 'sine', 0.1);
    arp([659, 784, 1046, 1318, 1568, 1318, 1568, 2093], 60, 0.14, 'triangle', 0.12);
  },
  // A CHAMPION ladder rung pays: three rising notes, a step above the
  // plain jackpot voice, so each rung sounds like a climb.
  championJackpot() {
    arp([1046, 1318, 1568], 70, 0.18, 'triangle', 0.14);
  },
  // MIDWAY CROWN opens: a ten-note calliope run, the highest and longest
  // call on the table, with a low root under it — the crown is the top
  // of the ladder, so it sounds like the top of the ladder.
  crown() {
    tone(262, 0.7, 'sine', 0.1);
    arp([784, 1046, 1318, 1568, 2093, 1568, 2093, 2637, 2093, 2637], 55, 0.14, 'triangle', 0.12);
  },
  // The CROWN JACKPOT pays: five rising notes, a step above the CHAMPION
  // rung voice — the single biggest payout on the table gets the biggest
  // single fanfare.
  crownJackpot() {
    arp([1318, 1568, 2093, 2637, 3136], 70, 0.2, 'triangle', 0.14);
  },
  // A CROWN JEWEL banks: a bright two-note chime, a jewel dropping into
  // the vault — higher than a ticket, shorter than a jackpot.
  jewel() {
    tone(1568, 0.1, 'sine', 0.13);
    setTimeout(() => tone(2093, 0.18, 'sine', 0.13), 90);
  },
  // GRAND CROWN opens: a twelve-note calliope run, the highest and longest
  // call on the table, with a low root under it — the grand crown is the
  // top of the ladder, so it sounds like the top of the ladder.
  grandCrown() {
    tone(262, 0.8, 'sine', 0.1);
    arp([1046, 1318, 1568, 2093, 2637, 3136, 2637, 3136, 3520, 3136, 3520, 4186], 55, 0.14, 'triangle', 0.12);
  },
  // A GRAND CROWN ladder rung pays: four rising notes, a step above the
  // crown jackpot voice — the grand ladder is the biggest climb on the
  // table, so each rung sounds like a climb above the crown.
  grandCrownJackpot() {
    arp([1568, 2093, 2637, 3520], 70, 0.2, 'triangle', 0.14);
  },
  drain() { tone(320, 0.3, 'sawtooth', 0.08, 90); },
  launch() { tone(160, 0.25, 'sine', 0.1, 640); },
};
