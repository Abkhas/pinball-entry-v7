// palette.js — the one warm palette and the light levels every lit thing
export const WARM_LIGHTS = ['#ffc93c', '#ff9f1c', '#ffd166', '#ffb703', '#ffdf8a'];

export const LIGHT_LEVELS = [
  { fill: '#3a2412', glow: null, glowBlur: 0, text: '#8a6a3a' },
  { fill: '#ffc93c', glow: '#ffc93c', glowBlur: 12, text: '#6d1a2d' },
  { fill: '#fff3d6', glow: '#ffd166', glowBlur: 22, text: '#6d1a2d' },
  { fill: '#ffffff', glow: '#ffd166', glowBlur: 30, text: '#6d1a2d' },
];

export function lightFor(state) {
  const i = Math.max(0, Math.min(3, state | 0));
  return LIGHT_LEVELS[i];
}
