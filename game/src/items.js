// Items: the comeback engine. Item boxes hand out a prize weighted by
// race position (leaders get defence, trailers get rockets), and every
// item has a clear counter so a hit spins you exactly once.

import { ITEMS } from './config.js';

// Weighted by position: 1st mostly gets a banana/shield, last gets the star.
export function rollItem(position, racers, rng) {
  const back = (position - 1) / Math.max(1, racers - 1); // 0 = leading, 1 = last
  const table = [
    ['banana', 34 - back * 22],
    ['shield', 26 - back * 8],
    ['turbo', 18 + back * 26],
    ['shell', 16 + back * 20],
    ['star', back > 0.55 ? (back - 0.55) * 42 : 0],
  ];
  let total = 0;
  for (const [, w] of table) total += Math.max(0, w);
  let roll = rng() * total;
  for (const [key, w] of table) {
    roll -= Math.max(0, w);
    if (roll <= 0) return key;
  }
  return 'turbo';
}

export function itemLabel(key) {
  return key ? ITEMS[key].label : '';
}

// A homing shell travelling up the road toward the kart ahead.
export function makeShell(owner, z, offset) {
  return { owner, z, offset, speed: 16500, life: 7, target: null };
}

// Advance shells; returns events [{type:'shellHit', victim}] for the caller.
export function updateShells(shells, racers, dt, trackLength) {
  const events = [];
  for (let i = shells.length - 1; i >= 0; i--) {
    const shell = shells[i];
    shell.life -= dt;
    // Lock onto the nearest racer ahead of the shell.
    let best = null, bestGap = Infinity;
    for (const r of racers) {
      if (r === shell.owner || r.finished) continue;
      const gap = r.totalZ - shell.z;
      if (gap > 0 && gap < bestGap) { bestGap = gap; best = r; }
    }
    shell.target = best;
    if (best) {
      shell.offset += Math.sign(best.offset - shell.offset) * Math.min(Math.abs(best.offset - shell.offset), dt * 2.4);
      if (bestGap < 420 && Math.abs(best.offset - shell.offset) < 0.42) {
        events.push({ type: 'shellHit', victim: best, shell });
        shells.splice(i, 1);
        continue;
      }
    }
    shell.z += shell.speed * dt;
    if (shell.life <= 0 || shell.z > trackLength * 4) shells.splice(i, 1);
  }
  return events;
}

// Apply a hit: shield eats it, star ignores it, otherwise one clean spin.
export function applyHit(racer, source) {
  if (racer.starTimer > 0) return 'ignored';
  if (racer.shieldTimer > 0) { racer.shieldTimer = 0; return 'blocked'; }
  if (racer.spinTimer > 0) return 'already';
  racer.spinTimer = 1.15;
  racer.speed *= 0.32;
  racer.lastHitBy = source;
  return 'spun';
}
