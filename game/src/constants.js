// MIDWAY — The Carnival Table. Shared constants for every module.
// One coherent place: a travelling carnival midway at night, string lights over
// everything. The ball is a prize ball; every aimed shot earns tickets, tickets
// buy prizes, prizes light the GRAND PRIZE jackpot.
export const GAME_W = 960;
export const GAME_H = 1280;
export const HUD_H = 76;

// Table geometry (logical pixels, y down).
export const TABLE_LEFT = 48;
export const TABLE_RIGHT = 912;
export const TABLE_TOP = 84;
export const LANE_DIVIDER_X = 848; // plunger lane starts here
export const DRAIN_Y = 1204;
export const APRON_Y = 1184;

// Physics.
export const GRAVITY = 1500;
export const RESTITUTION = 0.42;
export const BALL_RADIUS = 11;
export const SUBSTEPS = 4;
export const FIXED_DT = 1 / 120;
export const MAX_BALL_SPEED = 2100;
export const AIR_DRAG = 0.12;

// Scoring and the ticket ladder.
export const GRAND_PRIZE = 250000;
export const JACKPOT_BASE = 250000;
export const TICKETS_NEEDED = 3;
export const BALL_SAVE_MS = 5000;
export const POP_BUMPER_HITS = 150;
export const POP_BUMPER_VALUE = 250;
export const RAMP_VALUE = 5000;
export const TARGET_VALUE = 1000;
export const ROLLOVER_VALUE = 500;
export const SPINNER_VALUE = 100;
export const SLING_VALUE = 100;
export const SKILL_SHOT_VALUE = 25000;
export const TICKET_VALUE = 15000; // what one banked ticket is worth on the stub
export const FULL_HOUSE_ENCORE_VALUE = 25000; // what the room pays when the crowd fills to 48/48
export const MULTIPLIER_MAX = 5;
export const BALLS_PER_GAME = 3;
export const MULTIBALL_BALLS = 3;

// Missions: the six carnival games.
export const MISSIONS = [
  { id: 'ringtoss', name: 'RING TOSS', goal: 6, hint: 'Drop all six R-I-N-G-S targets' },
  { id: 'duckpond', name: 'DUCK POND', goal: 3, hint: 'Light all three duck rollovers' },
  { id: 'balloonpop', name: 'BALLOON POP', goal: 10, hint: 'Pop the popcorn bumpers 10 times' },
  { id: 'strength', name: 'STRENGTH TEST', goal: 8, hint: 'Spin the carousel 8 turns' },
  { id: 'whackamole', name: 'WHACK-A-MOLE', goal: 6, hint: 'Whack both slingshots 6 times' },
  { id: 'carousel', name: 'CAROUSEL', goal: 4, hint: 'Ride both ramps 4 times' },
];

// High-score table: the midway regulars. The shown score is still chasing
// the top entry — RINGMASTER VERA, the crown-jewel guardian, holds #1.
export const HIGH_SCORES = [
  { name: 'RINGMASTER VERA', score: 1050000 },
  { name: 'ZOE', score: 940000 },
  { name: 'MAX', score: 880000 },
  { name: 'PIP', score: 820000 },
  { name: 'ADA', score: 640000 },
];

// Palette: ONE warm carnival light on a dark ground — amber/gold light,
// deep teal-blue dark ground. Every hue on the table is pushed toward this
// warm family so the table reads as one place with one light; the ball is
// the brightest object on it. Reads at thumbnail.
export const PALETTE = {
  sky: '#0d1b2a',
  sawdust: '#8a5a26',
  sawdustDark: '#6b4218',
  wood: '#5f3a17',
  woodLight: '#7d5230',
  cream: '#fff3d6',
  gold: '#ffc93c',
  red: '#e63946',
  maroon: '#6d1a2d',
  pink: '#ff6fa5',
  teal: '#2ec4b6',
  blue: '#4cc9f0',
  green: '#80ed99',
  purple: '#b5179e',
  ball: '#fff8e7',
  bumper: '#ff5d8f',
};
