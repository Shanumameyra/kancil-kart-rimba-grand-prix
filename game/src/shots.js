// Deterministic screenshot staging (?shot=start|play|items|finish).
// Each shot freezes a real moment of the game — grid, mid-race pack with
// items flying, an item-box row, and the finish — so the cover images
// show exactly what a player sees, never a mock-up.

import { KART, ROAD } from './config.js';
import { updateStandings } from './physics.js';

function place(state, racer, totalZ, offset, speed) {
  racer.totalZ = totalZ;
  racer.offset = offset;
  racer.speed = speed;
  racer.lap = Math.floor(totalZ / state.track.length) + 1;
}

export function stageShot(state, shot) {
  const L = state.track.length;
  const p = state.player;
  state.mode = 'race';
  state.raceTime = 74.2;
  p.bestLap = 38.4;

  if (shot === 'start') {
    // On the grid under the arch, rivals ahead, lights about to drop.
    state.mode = 'countdown';
    state.countdown = 2.2;
    state.raceTime = 0;
    state.racers.forEach((r, i) => {
      const slot = i === 0 ? 5 : i - 1; // player starts 6th on the grid
      place(state, r, -slot * ROAD.segmentLength * 3.4 + ROAD.segmentLength * 10,
        slot % 2 === 0 ? -0.45 : 0.45, 0);
      r.lap = 1;
    });
    p.offset = 0.1;
  } else if (shot === 'play') {
    // Mid-race: drifting through the esses in a pack, boost lit, shell away.
    const base = L * 1.42;
    place(state, p, base, -0.25, KART.boostSpeed * 0.96);
    p.drifting = true; p.driftDir = -1; p.driftCharge = 1.7; p.driftVisual = -1;
    p.boostTimer = 1.2; p.item = 'shell'; p.steerVisual = -1;
    const offsets = [0.5, -0.62, 0.15, -0.4, 0.68, -0.1, 0.35];
    state.racers.slice(1).forEach((r, i) => {
      place(state, r, base + (i - 2) * 2300 + (i % 3) * 520, offsets[i], KART.maxSpeed * (0.9 + i * 0.012));
      r.steerVisual = i % 2 ? 0.6 : -0.6;
      if (i === 1) r.shieldTimer = 5;
      if (i === 4) r.boostTimer = 1;
    });
    state.shells.push({ owner: state.racers[3], z: base + 2600, offset: 0.1, speed: 16500, life: 5, target: null });
    state.message = 'LAP 2';
    state.subMessage = 'Drift boost charged!';
    state.messageTimer = 2.4;
  } else if (shot === 'items') {
    // Approaching an item-box row with a star in hand, banana on the road.
    // Item rows sit every 68 segments from segment 60; aim just before one.
    const rowSeg = 60 + 68 * 3;
    const base = L + rowSeg * ROAD.segmentLength - ROAD.segmentLength * 16;
    place(state, p, base, 0, KART.maxSpeed * 0.94);
    p.item = 'star'; p.shieldTimer = 6;
    const offsets = [-0.6, 0.55, -0.2, 0.7, -0.75, 0.25, -0.45];
    state.racers.slice(1).forEach((r, i) => {
      place(state, r, base + (i - 3) * 2100, offsets[i], KART.maxSpeed * 0.92);
    });
    const bananaSeg = state.track.segmentAt(base + ROAD.segmentLength * 9);
    bananaSeg.banana = true; bananaSeg.bananaOffset = -0.55; bananaSeg.bananaOwner = state.racers[1];
    state.message = 'ITEM BOXES AHEAD';
    state.subMessage = 'Bintang Rimba ready — press E!';
    state.messageTimer = 2.4;
  } else if (shot === 'finish') {
    // Crossing the checkered line first on the final lap, confetti moment.
    const base = L * 3 - ROAD.segmentLength * 15;
    place(state, p, base, 0.05, KART.boostSpeed * 0.94);
    p.boostTimer = 1.4; p.lap = 3; p.item = 'turbo';
    const offsets = [-0.55, 0.6, -0.25, 0.4, -0.7, 0.15, -0.4];
    state.racers.slice(1).forEach((r, i) => {
      place(state, r, base - 2600 - i * 1900, offsets[i], KART.maxSpeed * 0.95);
      r.lap = 3;
    });
    state.message = 'FINAL LAP!';
    state.subMessage = 'Cross the line first!';
    state.messageTimer = 2.4;
    state.confetti = makeConfetti();
  }
  updateStandings(state);
  return state;
}

export function makeConfetti() {
  const pieces = [];
  const cols = ['#f59e0b', '#16a34a', '#0ea5e9', '#dc2626', '#a855f7', '#fde047'];
  for (let i = 0; i < 130; i++) {
    pieces.push({
      x: Math.random() * 1280, y: -Math.random() * 500,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      size: 6 + Math.random() * 8, rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 7, color: cols[i % cols.length],
    });
  }
  return pieces;
}

export function updateConfetti(ctx, pieces, dt) {
  for (const c of pieces) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    if (c.y > 740) { c.y = -20; c.x = Math.random() * 1280; }
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}
