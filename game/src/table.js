// table.js — the playfield layout: walls, lanes, the two named ramps, rollovers,
// slingshots, outlanes and the drain. The FERRIS WHEEL ramp coils across the top
// dome like the wheel's rim; the ROLLER COASTER ramp dives across the mid-table.
// Both ramps are DRAWN paths with lit lane arrows, not labels alone.
import { TABLE_LEFT, TABLE_RIGHT, TABLE_TOP, LANE_DIVIDER_X, DRAIN_Y } from './constants.js';
import { JEWEL_PATH } from './crown-jewel.js';

export const FERRIS_WHEEL_CX = 480;
export const FERRIS_WHEEL_CY = 240;
export const FERRIS_WHEEL_R = 100;
export const ORBIT_ENTRY_SPEED = 620;
export const COASTER_ENTRY_SPEED = 520;
export const ROLLOVER_Y = 440;

// Sample an arc into path points.
function arcSamples(cx, cy, r, a0, a1, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

function bezierPath(p0, p1, p2, p3, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return pts;
}

// FERRIS WHEEL ramp: the orbit lane hugging the dome. Entry low-left moving up,
// around the top corners, exit low-right moving down. The wheel hub at (480, 240)
// is the jackpot light.
export const FERRIS_PATH = [
  { x: 96, y: 560 }, { x: 96, y: 280 },
  ...arcSamples(228, 280, 132, Math.PI, Math.PI * 1.5, 10),
  { x: 732, y: 148 },
  ...arcSamples(732, 280, 132, Math.PI * 1.5, Math.PI * 2, 10),
  { x: 864, y: 280 }, { x: 864, y: 560 },
];

// ROLLER COASTER ramp: entry left, a hump over the middle, exit right.
export const COASTER_PATH = bezierPath(
  { x: 132, y: 712 }, { x: 300, y: 556 }, { x: 660, y: 556 }, { x: 828, y: 712 }, 40,
);

// Wall segments: [x1, y1, x2, y2]. The ball bounces off every one of these.
export function buildWalls() {
  const walls = [];
  const seg = (x1, y1, x2, y2) => walls.push([x1, y1, x2, y2]);
  // Top wall with rounded corners: left arc centre (228, 280) r 180, top y 100.
  const arc = (cx, cy, r, a0, a1, n) => {
    for (let i = 0; i < n; i++) {
      const b0 = a0 + ((a1 - a0) * i) / n;
      const b1 = a0 + ((a1 - a0) * (i + 1)) / n;
      seg(cx + Math.cos(b0) * r, cy + Math.sin(b0) * r, cx + Math.cos(b1) * r, cy + Math.sin(b1) * r);
    }
  };
  arc(228, 280, 180, Math.PI, Math.PI * 1.5, 8);
  seg(228, 100, 732, 100);
  arc(732, 280, 180, Math.PI * 1.5, Math.PI * 2, 8);
  // Left wall down to the outlane, right divider down to the slingshot.
  seg(TABLE_LEFT, 280, TABLE_LEFT, 1010);
  seg(LANE_DIVIDER_X, 280, LANE_DIVIDER_X, 1010);
  // Plunger lane outer wall and the apron floor.
  seg(TABLE_RIGHT, 280, TABLE_RIGHT, 1180);
  seg(TABLE_LEFT, 1180, 96, 1180);
  seg(864, 1180, TABLE_RIGHT, 1180);
  // Outlane dividers: left channel (48..150) and right channel (810..848).
  seg(150, 940, 150, 1140);
  seg(810, 940, 810, 1140);
  // Inlane return guides: roll the ball down onto each flipper at mid-length
  // (t ~ 0.5), never into the pocket beside the pivot where a cradled ball
  // could sit where the flipper has no leverage.
  seg(150, 1100, 380, 1155);
  seg(810, 1100, 580, 1155);
  // Slingshot triangles (two segments each, apex up-out).
  seg(186, 992, 282, 1052);
  seg(282, 1052, 186, 1082);
  seg(774, 992, 678, 1052);
  seg(678, 1052, 774, 1082);
  return walls;
}

// Posts the ball can bounce off: {x, y, r, id}.
export function buildPosts() {
  return [
    { x: 150, y: 940, r: 8, id: 'lane-post-l' },
    { x: 810, y: 940, r: 8, id: 'lane-post-r' },
    { x: 282, y: 1052, r: 9, id: 'sling-tip-l' },
    { x: 678, y: 1052, r: 9, id: 'sling-tip-r' },
    { x: 240, y: 620, r: 7, id: 'coaster-post-l' },
    { x: 720, y: 620, r: 7, id: 'coaster-post-r' },
  ];
}

// Rollover lanes under the bumpers: three duck buttons in a row.
export function buildRollovers() {
  return [
    { x: 300, y: ROLLOVER_Y, r: 17, letter: 'D', lit: false, flash: 0 },
    { x: 480, y: ROLLOVER_Y, r: 17, letter: 'U', lit: false, flash: 0 },
    { x: 660, y: ROLLOVER_Y, r: 17, letter: 'C', lit: false, flash: 0 },
  ];
}

// Slingshot hit zones (triangle centroids + radius for the kick test).
export function buildSlings() {
  return [
    { cx: 216, cy: 1038, r: 52, side: 'left', flash: 0, cooldown: 0 },
    { cx: 744, cy: 1038, r: 52, side: 'right', flash: 0, cooldown: 0 },
  ];
}

export function buildTable() {
  return {
    walls: buildWalls(),
    posts: buildPosts(),
    rollovers: buildRollovers(),
    slings: buildSlings(),
    ferrisPath: FERRIS_PATH,
    coasterPath: COASTER_PATH,
    jewelPath: JEWEL_PATH,
    drainY: DRAIN_Y,
    laneDividerX: LANE_DIVIDER_X,
  };
}

// Is the ball in the plunger lane (never drains there)?
export function inPlungerLane(b) {
  return b.x > LANE_DIVIDER_X + 6 && b.y > TABLE_TOP;
}

// Rail helpers: find the closest path sample and the tangent at that sample.
export function pathPointAt(path, t) {
  const f = t * (path.length - 1);
  const i = Math.min(Math.floor(f), path.length - 2);
  const u = f - i;
  const a = path[i];
  const b = path[i + 1];
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

export function pathTangentAt(path, t) {
  const f = t * (path.length - 1);
  const i = Math.min(Math.floor(f), path.length - 2);
  const a = path[i];
  const b = path[i + 1];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}
