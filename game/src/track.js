// The Rimba circuit: a closed loop of road segments with curves, hills,
// jungle scenery, item-box rows, boost pads, a dirt shortcut and a
// checkered start/finish straight under a banner arch.

import { ROAD } from './config.js';

const SEG = ROAD.segmentLength;

// Deterministic little RNG so the track (and screenshots) never change.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
const lastY = (segments) => (segments.length ? segments[segments.length - 1].p2.world.y : 0);

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    shortcut: false,
    sprites: [],
    itemBox: null,
    boostPad: false,
    banana: false,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEG }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG }, camera: {}, screen: {} },
    color: Math.floor(n / ROAD.rumbleLength) % 2 ? 'dark' : 'light',
    fog: 0, clip: 0, looped: false,
  });
}

function addRoad(segments, enter, hold, leave, curve, dy) {
  const startY = lastY(segments);
  const endY = startY + dy * SEG;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

const addStraight = (s, n = 25) => addRoad(s, n, n, n, 0, 0);
const addCurve = (s, n, curve, dy = 0) => addRoad(s, n, n, n, curve, dy);
const addHill = (s, n, dy) => addRoad(s, n, n, n, 0, dy);
const addSCurves = (s) => {
  addRoad(s, 25, 25, 25, -2.2, 8);
  addRoad(s, 25, 25, 25, 2.6, -6);
  addRoad(s, 25, 25, 25, -1.8, 12);
  addRoad(s, 25, 25, 25, 1.4, -14);
};

// Roadside jungle: palms, rain trees, ferns, rocks, torches and banners.
function scatterScenery(segments, rng) {
  for (let n = 10; n < segments.length; n += 2) {
    const seg = segments[n];
    const r = rng();
    if (r < 0.62) seg.sprites.push({ kind: rng() < 0.5 ? 'palm' : 'tree', offset: (rng() < 0.5 ? -1 : 1) * (1.5 + rng() * 1.5), scale: 0.9 + rng() * 0.8 });
    if (rng() < 0.34) seg.sprites.push({ kind: rng() < 0.6 ? 'fern' : 'rock', offset: (rng() < 0.5 ? -1 : 1) * (1.28 + rng() * 0.55), scale: 0.55 + rng() * 0.5 });
    if (n % 46 === 0) {
      seg.sprites.push({ kind: 'torch', offset: -1.28, scale: 1 });
      seg.sprites.push({ kind: 'torch', offset: 1.28, scale: 1 });
    }
    if (n % 92 === 40) seg.sprites.push({ kind: 'banner', offset: 0, scale: 1 });
  }
  // Grandstand + start arch on the home straight.
  for (let n = 2; n < 16; n += 3) segments[n].sprites.push({ kind: 'stand', offset: -2.6, scale: 1.15 });
  segments[4].sprites.push({ kind: 'arch', offset: 0, scale: 1 });
}

function placePickups(segments) {
  // Item-box rows across all three lanes, spaced around the lap.
  for (let n = 60; n < segments.length; n += 68) {
    for (const offset of [-0.62, 0, 0.62]) {
      if (segments[n]) segments[n].itemBox = segments[n].itemBox || [];
      if (segments[n]) segments[n].itemBox.push({ offset, taken: false, respawn: 0 });
    }
  }
  // Boost pads on corner exits reward a brave line.
  for (const n of [150, 315, 470, 640, 805]) {
    if (segments[n]) segments[n].boostPad = true;
    if (segments[n + 1]) segments[n + 1].boostPad = true;
  }
}

export function buildTrack() {
  const segments = [];
  addStraight(segments, 30);            // home straight + grid
  addCurve(segments, 35, 2.4, 10);      // sweeping right climb
  addHill(segments, 30, 18);
  addCurve(segments, 40, -3.4, -8);     // hairpin left
  addSCurves(segments);                 // jungle esses
  addCurve(segments, 45, 4.2, 14);      // long banked right
  addHill(segments, 25, -22);           // the drop
  addCurve(segments, 35, -2.6, 0);
  addStraight(segments, 35);            // back straight (shortcut lives here)
  addCurve(segments, 40, 3.0, 10);
  addCurve(segments, 30, -4.6, -12);    // final chicane
  addHill(segments, 20, 6);

  // Close the loop smoothly back to y=0.
  const dy = -lastY(segments) / SEG;
  addRoad(segments, 30, 30, 30, 1.2, dy);

  // The dirt shortcut: packed earth on the right of the back straight.
  // It cuts the corner — no off-road slowdown, but narrow and bumpy.
  let shortcutStart = -1;
  for (let n = 0; n < segments.length; n++) {
    if (n > segments.length * 0.62 && n < segments.length * 0.72) {
      segments[n].shortcut = true;
      if (shortcutStart < 0) shortcutStart = n;
    }
  }
  if (shortcutStart > 0) segments[shortcutStart].sprites.push({ kind: 'sign', offset: 1.45, scale: 1 });

  // Start/finish paint.
  for (let n = 0; n < 6; n++) segments[n].color = n % 2 ? 'startDark' : 'startLight';
  segments[5].finishLine = true;

  scatterScenery(segments, makeRng(20261222));
  placePickups(segments);

  return {
    segments,
    length: segments.length * SEG,
    segmentAt: (z) => segments[Math.floor(z / SEG) % segments.length],
  };
}

export { clamp };
