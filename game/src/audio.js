// audio.js — original synthesised sounds only (WebAudio, no samples, no music
// from anywhere else). A flipper snap, a bumper pop, a ramp chime, a jackpot fanfare.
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

export const sfx = {
  flipper() { tone(220, 0.07, 'square', 0.08, 440); },
  bumper() { tone(520, 0.09, 'sine', 0.14, 780); },
  target() { tone(660, 0.08, 'triangle', 0.12, 990); },
  rollover() { tone(880, 0.1, 'sine', 0.1, 1320); },
  ramp() { tone(392, 0.16, 'triangle', 0.12, 784); },
  spinner() { tone(740, 0.05, 'sine', 0.06, 740); },
  sling() { tone(180, 0.08, 'square', 0.1, 300); },
  ticket() { tone(1046, 0.12, 'sine', 0.12, 1568); },
  jackpot() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 90);
    });
  },
  drain() { tone(320, 0.3, 'sawtooth', 0.08, 90); },
  launch() { tone(160, 0.25, 'sine', 0.1, 640); },
};
