// Player kart physics: acceleration, steering that bites harder with
// speed, centrifugal push in curves, off-road drag, the dirt shortcut,
// and drift — hold drift while steering to charge a mini-turbo, release
// to fire it. Boosts stack from items, pads and drift charges.

import { KART, ROAD } from './config.js';
import { loopZ, collectPickups } from './rivals.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function updatePlayer(p, state, input, dt) {
  const track = state.track;
  const seg = track.segmentAt(loopZ(p, track.length));
  const speedPct = p.speed / KART.maxSpeed;
  const boosting = p.boostTimer > 0 || p.starTimer > 0;

  p.boostTimer = Math.max(0, p.boostTimer - dt);
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  p.starTimer = Math.max(0, p.starTimer - dt);
  p.spinTimer = Math.max(0, p.spinTimer - dt);

  // Steering: full lock only once rolling; drift widens the arc.
  const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const wantDrift = input.drift && steerInput !== 0 && p.speed > KART.maxSpeed * 0.42 && p.spinTimer <= 0;
  if (wantDrift && !p.drifting) { p.drifting = true; p.driftDir = steerInput; p.driftCharge = 0; }
  if (p.drifting) {
    if (!input.drift || p.speed < KART.maxSpeed * 0.3) {
      // Release: charge tiers pay out as boost.
      if (p.driftCharge > 1.5) { p.boostTimer = Math.max(p.boostTimer, 1.5); state.events.push({ type: 'driftBoost', tier: 2 }); }
      else if (p.driftCharge > 0.65) { p.boostTimer = Math.max(p.boostTimer, 0.8); state.events.push({ type: 'driftBoost', tier: 1 }); }
      p.drifting = false; p.driftCharge = 0;
    } else {
      p.driftCharge += dt * (steerInput === p.driftDir ? 1.25 : 0.55);
    }
  }
  const steerPower = KART.steerRate * (0.35 + 0.65 * Math.min(1, speedPct)) * (p.drifting ? KART.driftSteerBonus : 1);
  if (p.spinTimer <= 0) p.offset += steerInput * steerPower * dt;
  p.offset -= seg.curve * ROAD.centrifugal * speedPct * dt * (p.drifting ? 0.45 : 1);
  p.offset = clamp(p.offset, -2.3, 2.3);
  p.steerVisual = steerInput;
  p.driftVisual = p.drifting ? p.driftDir : 0;

  // Surface: asphalt, packed-dirt shortcut, or jungle grass.
  const onShortcut = seg.shortcut && p.offset > 1.02 && p.offset < 1.95;
  const offRoad = Math.abs(p.offset) > 1.04 && !onShortcut;
  state.playerSurface = onShortcut ? 'shortcut' : offRoad ? 'grass' : 'road';
  if (onShortcut && !state.shortcutFound) {
    state.shortcutFound = true;
    state.events.push({ type: 'shortcut' });
  }

  // Longitudinal speed.
  const topSpeed = boosting ? KART.boostSpeed : KART.maxSpeed;
  if (p.spinTimer > 0) {
    p.speed += KART.braking * 0.55 * dt;
  } else if (input.up || boosting) {
    p.speed += KART.accel * (boosting ? 1.7 : 1) * dt;
  } else if (input.down) {
    p.speed += KART.braking * dt;
  } else {
    p.speed += KART.decel * dt;
  }
  if (p.drifting) p.speed -= 260 * dt; // scrub a little speed for the angle
  if (offRoad && p.speed > KART.offRoadLimit) p.speed += KART.offRoadDecel * dt;
  p.speed = clamp(p.speed, 0, topSpeed);
  if (!boosting && p.speed > KART.maxSpeed) p.speed = Math.max(KART.maxSpeed, p.speed - 5200 * dt);

  p.totalZ += p.speed * dt;
  p.wheelSpin += (p.speed / 900) * dt;

  collectPickups(p, state);
  if (seg.boostPad && Math.abs(p.offset) < 0.75 && p.boostTimer < 0.4) {
    p.boostTimer = 1.0;
    state.events.push({ type: 'padBoost' });
  }
  return seg;
}

// Lap + position bookkeeping for the whole field.
export function updateStandings(state) {
  const sorted = [...state.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalZ - a.totalZ;
  });
  sorted.forEach((r, i) => { r.position = i + 1; });
  state.standings = sorted;
  return sorted;
}
