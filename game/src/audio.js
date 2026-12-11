// audio.js — original synthesised sounds only (WebAudio, no samples, no music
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
  booth() {
    tone(784, 0.09, 'triangle', 0.12);
    setTimeout(() => tone(1175, 0.14, 'triangle', 0.12), 80);
  },
  skillshot() { arp([659, 880, 1318], 70, 0.14, 'triangle', 0.13); },
  multiball() { arp([392, 523, 659, 784, 1046, 1318], 60, 0.16, 'square', 0.09); },
  grandMidway() {
    tone(262, 0.5, 'sine', 0.1);
    arp([523, 659, 784, 1046, 784, 1046, 1318], 70, 0.15, 'triangle', 0.12);
  },
  ballsave() {
    tone(523, 0.14, 'sine', 0.13);
    setTimeout(() => tone(1046, 0.2, 'sine', 0.13), 110);
  },
  nudge() { tone(140, 0.09, 'sine', 0.14, 70); },
  tilt() { tone(220, 0.5, 'sawtooth', 0.1, 55); },
  star() { tone(1318, 0.12, 'sine', 0.12, 1760); },
  bounty() { arp([880, 1175, 1568], 70, 0.16, 'triangle', 0.13); },
  candy() {
    tone(1046, 0.1, 'sine', 0.12);
    setTimeout(() => tone(1568, 0.16, 'sine', 0.12), 90);
  },
  candyExtra() { arp([1046, 1318, 1568, 2093], 70, 0.18, 'triangle', 0.14); },
  dunkHit() { tone(160, 0.09, 'square', 0.12, 90); },
  dunk() {
    tone(600, 0.3, 'sine', 0.12, 120);
    setTimeout(() => arp([880, 1175, 1568], 70, 0.16, 'triangle', 0.13), 220);
  },
  jackpot() {
    arp([523, 659, 784, 1046], 90, 0.22, 'triangle', 0.14);
  },
  mystery() { arp([880, 1175, 1568], 70, 0.16, 'triangle', 0.13); },
  mysteryLit() {
    tone(784, 0.09, 'triangle', 0.12);
    setTimeout(() => tone(1568, 0.16, 'triangle', 0.12), 80);
  },
  mysteryExtra() { arp([1046, 1318, 1568, 2093], 70, 0.18, 'triangle', 0.14); },
  grandJackpot() {
    tone(262, 0.6, 'sine', 0.1);
    arp([659, 784, 1046, 1318, 1568], 80, 0.22, 'triangle', 0.14);
  },
  champion() {
    tone(262, 0.5, 'sine', 0.1);
    arp([659, 784, 1046, 1318, 1568, 1318, 1568, 2093], 60, 0.14, 'triangle', 0.12);
  },
  championJackpot() {
    arp([1046, 1318, 1568], 70, 0.18, 'triangle', 0.14);
  },
  crown() {
    tone(262, 0.7, 'sine', 0.1);
    arp([784, 1046, 1318, 1568, 2093, 1568, 2093, 2637, 2093, 2637], 55, 0.14, 'triangle', 0.12);
  },
  crownJackpot() {
    arp([1318, 1568, 2093, 2637, 3136], 70, 0.2, 'triangle', 0.14);
  },
  jewel() {
    tone(1568, 0.1, 'sine', 0.13);
    setTimeout(() => tone(2093, 0.18, 'sine', 0.13), 90);
  },
  grandCrown() {
    tone(262, 0.8, 'sine', 0.1);
    arp([1046, 1318, 1568, 2093, 2637, 3136, 2637, 3136, 3520, 3136, 3520, 4186], 55, 0.14, 'triangle', 0.12);
  },
  grandCrownJackpot() {
    arp([1568, 2093, 2637, 3520], 70, 0.2, 'triangle', 0.14);
  },
  rival() {
    tone(262, 0.5, 'sine', 0.1);
    arp([784, 1046, 1318, 1568, 2093], 70, 0.16, 'triangle', 0.13);
  },
  stake() {
    tone(523, 0.1, 'triangle', 0.12);
    setTimeout(() => tone(784, 0.14, 'triangle', 0.12), 90);
    setTimeout(() => tone(1046, 0.18, 'triangle', 0.12), 180);
  },
  trade() {
    tone(1046, 0.1, 'sine', 0.12);
    setTimeout(() => tone(1568, 0.16, 'sine', 0.12), 90);
  },
  encore() {
    tone(262, 0.8, 'sine', 0.1);
    arp([1046, 1318, 1568, 2093, 2637, 3136, 3520, 3136, 3520, 4186, 3520, 4186], 55, 0.14, 'triangle', 0.12);
  },
  encoreJackpot() {
    arp([1568, 2093, 2637, 3520, 4186], 70, 0.2, 'triangle', 0.14);
  },
  drain() { tone(320, 0.3, 'sawtooth', 0.08, 90); },
  buyback() {
    tone(523, 0.14, 'sine', 0.13);
    setTimeout(() => arp([784, 1046, 1318], 70, 0.16, 'triangle', 0.13), 110);
  },
  launch() { tone(160, 0.25, 'sine', 0.1, 640); },
};
