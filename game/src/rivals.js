// Rival AI: seven jungle racers who hold a racing line through curves,
// jostle for position, grab item boxes, drop bananas, fire shells and
// rubber-band just enough to keep the pack honest — never enough to cheat.

import { KART, ROAD } from './config.js';
import { rollItem, makeShell, applyHit } from './items.js';

export function makeRacer(def, gridSlot, isPlayer) {
  return {
    def, name: def.name, isPlayer,
    totalZ: -gridSlot * ROAD.segmentLength * 3.4, // grid slots behind the line
    offset: (gridSlot % 2 === 0 ? -0.45 : 0.45),
    speed: 0,
    steerVisual: 0, driftVisual: 0, wheelSpin: 0,
    lap: 1, finished: false, finishTime: 0,
    item: null, itemTimer: 0,
    boostTimer: 0, shieldTimer: 0, starTimer: 0, spinTimer: 0,
    driftCharge: 0, drifting: false,
    laneTarget: (gridSlot % 2 === 0 ? -0.45 : 0.45),
    laneTimer: 0, lastHitBy: null, bestLap: Infinity, lapStart: 0,
  };
}

// Where a racer sits on the closed loop right now.
export const loopZ = (racer, trackLength) => ((racer.totalZ % trackLength) + trackLength) % trackLength;

export function updateRival(r, state, dt) {
  const { track } = state;
  const seg = track.segmentAt(loopZ(r, track.length));
  const ahead = track.segmentAt(loopZ(r, track.length) + ROAD.segmentLength * 14);

  r.boostTimer = Math.max(0, r.boostTimer - dt);
  r.shieldTimer = Math.max(0, r.shieldTimer - dt);
  r.starTimer = Math.max(0, r.starTimer - dt);
  r.spinTimer = Math.max(0, r.spinTimer - dt);

  // Target speed: skill, curve caution, item boosts, gentle rubber-band.
  let target = KART.maxSpeed * r.def.skill;
  const curveAhead = Math.abs(ahead.curve);
  if (curveAhead > 2.6) target *= 0.86;
  else if (curveAhead > 1.6) target *= 0.93;
  if (r.boostTimer > 0 || r.starTimer > 0) target = KART.boostSpeed * (0.94 + r.def.skill * 0.06);
  const gapToPlayer = state.player.totalZ - r.totalZ;
  if (gapToPlayer > track.length * 0.16) target *= 1.045;       // catch up a little
  else if (gapToPlayer < -track.length * 0.16) target *= 0.965; // ease off a little
  if (r.spinTimer > 0) target = KART.maxSpeed * 0.18;
  if (Math.abs(r.offset) > 1.05 && !seg.shortcut) target = Math.min(target, KART.offRoadLimit);

  const rate = r.speed < target ? KART.accel * 0.92 : KART.braking * 0.7;
  r.speed += Math.sign(target - r.speed) * Math.min(Math.abs(target - r.speed), Math.abs(rate) * dt);
  r.totalZ += r.speed * dt;
  r.wheelSpin += (r.speed / 900) * dt;

  // Racing line: apex the curve, wander lanes, dodge bananas, avoid karts.
  r.laneTimer -= dt;
  if (r.laneTimer <= 0) {
    r.laneTimer = 1.6 + state.rng() * 2.4;
    r.laneTarget = -Math.sign(ahead.curve) * 0.55 + (state.rng() - 0.5) * 0.7;
  }
  let want = r.laneTarget;
  const nearSeg = track.segmentAt(loopZ(r, track.length) + ROAD.segmentLength * 5);
  if (nearSeg.banana) want = r.offset > 0 ? -0.65 : 0.65;
  for (const other of state.racers) {
    if (other === r) continue;
    const dz = other.totalZ - r.totalZ;
    if (dz > 0 && dz < 900 && Math.abs(other.offset - r.offset) < 0.4) {
      want = r.offset + (r.offset <= other.offset ? -0.55 : 0.55);
    }
  }
  const steer = Math.max(-1, Math.min(1, (want - r.offset) * 1.7));
  r.offset += steer * dt * 1.15 * Math.min(1, r.speed / KART.maxSpeed + 0.25);
  r.offset -= seg.curve * ROAD.centrifugal * (r.speed / KART.maxSpeed) * dt * 0.55;
  r.offset = Math.max(-1.7, Math.min(1.7, r.offset));
  r.steerVisual = steer;
  r.driftVisual = Math.abs(ahead.curve) > 2.4 && r.speed > KART.maxSpeed * 0.7 ? Math.sign(ahead.curve) * 0.7 : 0;
  if (r.driftVisual && state.rng() < dt * 0.25) r.boostTimer = Math.max(r.boostTimer, 0.55); // drift mini-turbo

  // Item boxes and boost pads.
  collectPickups(r, state);
  if (seg.boostPad && Math.abs(r.offset) < 0.75) r.boostTimer = Math.max(r.boostTimer, 0.9);

  // Use a held item after a believable pause.
  if (r.item) {
    r.itemTimer -= dt;
    if (r.itemTimer <= 0) useItem(r, state);
  }
}

export function collectPickups(r, state) {
  const seg = state.track.segmentAt(loopZ(r, state.track.length));
  if (!seg.itemBox || r.item) return;
  for (const box of seg.itemBox) {
    if (!box.taken && Math.abs(box.offset - r.offset) < 0.34) {
      box.taken = true; box.respawn = 6;
      r.item = rollItem(r.position || 4, state.racers.length, state.rng);
      r.itemTimer = r.isPlayer ? Infinity : 1.2 + state.rng() * 2.6;
      if (r.isPlayer) state.events.push({ type: 'gotItem', item: r.item });
      break;
    }
  }
}

export function useItem(r, state) {
  const item = r.item;
  if (!item) return null;
  r.item = null;
  if (item === 'turbo') r.boostTimer = Math.max(r.boostTimer, 1.7);
  else if (item === 'star') { r.starTimer = 6; r.boostTimer = Math.max(r.boostTimer, 6); }
  else if (item === 'shield') r.shieldTimer = 9;
  else if (item === 'banana') {
    const seg = state.track.segmentAt(loopZ(r, state.track.length) - ROAD.segmentLength * 2);
    seg.banana = true; seg.bananaOwner = r; seg.bananaOffset = r.offset;
  } else if (item === 'shell') {
    state.shells.push(makeShell(r, r.totalZ + 600, r.offset));
  }
  if (r.isPlayer) state.events.push({ type: 'usedItem', item });
  return item;
}

// Banana peels and kart-to-kart bumps, checked for every racer.
export function checkHazards(state) {
  for (const r of state.racers) {
    const seg = state.track.segmentAt(loopZ(r, state.track.length));
    if (seg.banana && seg.bananaOwner !== r && Math.abs(r.offset) < 2) {
      // Peel sits where it was dropped: centre-ish lane stored on segment.
      const peelOffset = seg.bananaOffset ?? 0;
      if (Math.abs(r.offset - peelOffset) < 0.34 && r.speed > 2000) {
        seg.banana = false;
        const result = applyHit(r, 'banana');
        if (r.isPlayer) state.events.push({ type: 'hit', by: 'banana', result });
      }
    }
  }
  // Star-powered kart ploughs through rivals; ordinary bumps just nudge.
  const p = state.player;
  for (const r of state.racers) {
    if (r === p) continue;
    const dz = Math.abs(r.totalZ - p.totalZ);
    if (dz < 380 && Math.abs(r.offset - p.offset) < 0.38) {
      if (p.starTimer > 0) applyHit(r, 'star');
      else if (r.starTimer > 0) applyHit(p, 'star');
      else {
        const push = p.offset <= r.offset ? -1 : 1;
        p.offset += push * 0.012;
        r.offset -= push * 0.012;
        if (p.speed > r.speed) p.speed = Math.max(r.speed * 0.97, p.speed * 0.985);
      }
    }
  }
}
