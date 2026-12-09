// palette.js — the one warm palette and the light levels every lit thing
// on the table shares. One job: decide what "lit" looks like, so a lamp, a
// booth, a rollover and a target all read the same way at thumbnail size.
// Warm carnival light on a dark ground: amber/gold light, deep teal-blue
// dark. No scattered saturated hue anywhere — pink, teal, blue and green
// only ever appear as a dim accent, never as a competing light.
// Light levels: 0 off (dark, desaturated), 1 armed-ready (warm, bright),
// 2 locked-complete (near-white, glowing), 3 jackpot (a class of its own).
export const WARM_LIGHTS = ['#ffc93c', '#ff9f1c', '#ffd166', '#ffb703', '#ffdf8a'];

export const LIGHT_LEVELS = [
  { fill: '#3a2412', glow: null, glowBlur: 0, text: '#8a6a3a' },
  { fill: '#ffc93c', glow: '#ffc93c', glowBlur: 12, text: '#6d1a2d' },
  { fill: '#fff3d6', glow: '#ffd166', glowBlur: 22, text: '#6d1a2d' },
  { fill: '#ffffff', glow: '#ffd166', glowBlur: 30, text: '#6d1a2d' },
];

// The light level for a state number: 0 off, 1 armed, 2 locked, 3 jackpot.
// Anything above 3 clamps to jackpot — there is nothing brighter.
export function lightFor(state) {
  const i = Math.max(0, Math.min(3, state | 0));
  return LIGHT_LEVELS[i];
}
