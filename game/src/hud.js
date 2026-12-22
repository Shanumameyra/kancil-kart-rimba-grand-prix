// HUD and screens: lap counter, position, speedometer, item slot, race
// progress rail, minimap, countdown, title, pause and results. Everything
// a screenshot needs to prove this is a complete kart racer at a glance.

import { ITEMS, RACE, VIEW } from './config.js';
import { roundRect } from './kartArt.js';

const W = VIEW.width, H = VIEW.height;
const FONT = 'Trebuchet MS, Segoe UI, sans-serif';

export function formatTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(6,32,21,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
}

function itemIcon(ctx, key, cx, cy, s) {
  const item = ITEMS[key];
  ctx.save(); ctx.translate(cx, cy);
  if (item.icon === 'flame') {
    const g = ctx.createLinearGradient(0, s * 0.5, 0, -s * 0.55);
    g.addColorStop(0, '#dc2626'); g.addColorStop(0.55, '#f97316'); g.addColorStop(1, '#fef08a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.05, s * 0.3, s * 0.32);
    ctx.quadraticCurveTo(s * 0.16, s * 0.55, 0, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.34, s * 0.5, -s * 0.32, s * 0.1);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, 0, -s * 0.55);
    ctx.fill();
  } else if (item.icon === 'banana') {
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round';
    for (const a of [-0.8, 0, 0.8]) {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.28);
      ctx.quadraticCurveTo(Math.sin(a) * s * 0.42, -s * 0.5, Math.sin(a) * s * 0.55, s * 0.18);
      ctx.stroke();
    }
    ctx.fillStyle = '#a16207'; ctx.fillRect(-s * 0.06, -s * 0.52, s * 0.12, s * 0.26);
  } else if (item.icon === 'shell') {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.48, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bbf7d0';
    ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.32, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = s * 0.06;
    ctx.beginPath(); ctx.ellipse(0, -s * 0.04, s * 0.22, s * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (item.icon === 'leaf') {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.4, s * 0.42, -s * 0.46);
    ctx.quadraticCurveTo(s * 0.45, s * 0.4, -s * 0.4, s * 0.42);
    ctx.fill();
    ctx.strokeStyle = '#166534'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(-s * 0.38, s * 0.4); ctx.quadraticCurveTo(0, 0, s * 0.38, -s * 0.42); ctx.stroke();
  } else if (item.icon === 'star') {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.26 : s * 0.55;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#713f12';
    ctx.beginPath(); ctx.arc(-s * 0.13, -s * 0.05, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.13, -s * 0.05, s * 0.055, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, state) {
  const p = state.player;
  ctx.textBaseline = 'alphabetic';

  // Lap + race clock, top-left.
  panel(ctx, 22, 20, 252, 96);
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 40px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(p.lap, RACE.laps)}/${RACE.laps}`, 40, 66);
  ctx.font = `bold 21px ${FONT}`; ctx.fillStyle = '#d1fae5';
  ctx.fillText(`TIME ${formatTime(state.raceTime)}`, 40, 98);
  if (p.bestLap < Infinity) {
    ctx.font = `17px ${FONT}`; ctx.fillStyle = '#a7f3d0';
    ctx.textAlign = 'right'; ctx.fillText(`BEST ${formatTime(p.bestLap)}`, 258, 98); ctx.textAlign = 'left';
  }

  // Position, top-right, huge.
  panel(ctx, W - 232, 20, 210, 108);
  const suffix = ['st', 'nd', 'rd'][p.position - 1] || 'th';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.position === 1 ? '#fde047' : '#ffffff';
  ctx.font = `bold 68px ${FONT}`;
  ctx.fillText(`${p.position}${suffix}`, W - 127, 92);
  ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#d1fae5';
  ctx.fillText(`of ${state.racers.length} racers`, W - 127, 116);

  // Item slot, bottom-left.
  panel(ctx, 22, H - 138, 116, 116, 0.7);
  if (p.item) {
    itemIcon(ctx, p.item, 80, H - 88, 74);
    ctx.fillStyle = '#fef3c7'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(ITEMS[p.item].label, 80, H - 30);
    ctx.fillStyle = '#a7f3d0'; ctx.font = `13px ${FONT}`;
    ctx.fillText('E / CLICK', 80, H - 14);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = `bold 44px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('?', 80, H - 66);
    ctx.font = `14px ${FONT}`;
    ctx.fillText('grab a box', 80, H - 34);
  }
  // Active effect timers beside the slot.
  const effects = [];
  if (p.starTimer > 0) effects.push(['BINTANG!', '#fde047']);
  if (p.shieldTimer > 0) effects.push(['SHIELD', '#4ade80']);
  if (p.boostTimer > 0) effects.push(['BOOST!', '#fb923c']);
  effects.forEach(([label, color], i) => {
    ctx.fillStyle = color; ctx.font = `bold 19px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(label, 150, H - 104 + i * 26);
  });

  // Speedometer, bottom-right.
  const kmh = Math.round((p.speed / 12000) * 168);
  panel(ctx, W - 232, H - 126, 210, 104, 0.7);
  ctx.textAlign = 'center';
  ctx.fillStyle = kmh > 168 ? '#fb923c' : '#ffffff';
  ctx.font = `bold 58px ${FONT}`;
  ctx.fillText(String(kmh), W - 150, H - 62);
  ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = '#d1fae5';
  ctx.fillText('km/h', W - 66, H - 62);
  // Speed bar
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, W - 212, H - 44, 170, 12, 6); ctx.fill();
  ctx.fillStyle = kmh > 168 ? '#f97316' : '#4ade80';
  roundRect(ctx, W - 212, H - 44, Math.min(170, (kmh / 225) * 170), 12, 6); ctx.fill();

  // Drift charge meter under the kart.
  if (p.drifting || p.driftCharge > 0) {
    const tier = p.driftCharge > 1.5 ? '#f97316' : p.driftCharge > 0.65 ? '#38bdf8' : '#e5e7eb';
    ctx.fillStyle = 'rgba(6,32,21,0.65)';
    roundRect(ctx, W / 2 - 110, H - 52, 220, 16, 8); ctx.fill();
    ctx.fillStyle = tier;
    roundRect(ctx, W / 2 - 106, H - 48, Math.min(212, (p.driftCharge / 1.9) * 212), 8, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(p.driftCharge > 1.5 ? 'DRIFT BOOST x2 — RELEASE!' : p.driftCharge > 0.65 ? 'DRIFT BOOST READY' : 'DRIFTING…', W / 2, H - 60);
  }

  drawProgressRail(ctx, state);
  drawMinimap(ctx, state);

  // Centre announcements (lap, item, shortcut, final lap…).
  if (state.message && state.messageTimer > 0) {
    const a = Math.min(1, state.messageTimer / 0.4);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = `bold 54px ${FONT}`;
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(6,32,21,0.85)';
    ctx.strokeText(state.message, W / 2, 178);
    ctx.fillStyle = state.messageColor || '#fef3c7';
    ctx.fillText(state.message, W / 2, 178);
    if (state.subMessage) {
      ctx.font = `bold 24px ${FONT}`;
      ctx.lineWidth = 7;
      ctx.strokeText(state.subMessage, W / 2, 216);
      ctx.fillStyle = '#d1fae5';
      ctx.fillText(state.subMessage, W / 2, 216);
    }
    ctx.globalAlpha = 1;
  }
}

// Vertical rail: every racer as a coloured dot climbing to the finish.
function drawProgressRail(ctx, state) {
  const x = W - 52, top = 170, bottom = H - 190;
  const total = state.track.length * RACE.laps;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  // Checkered cap at the finish end.
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111827' : '#f8fafc';
    ctx.fillRect(x - 12 + c * 8, top - 22 + r * 8, 8, 8);
  }
  for (const r of state.racers) {
    const t = Math.max(0, Math.min(1, r.totalZ / total));
    const y = bottom - t * (bottom - top);
    ctx.fillStyle = r.def.body;
    ctx.strokeStyle = r.isPlayer ? '#ffffff' : 'rgba(6,32,21,0.8)';
    ctx.lineWidth = r.isPlayer ? 3.5 : 2;
    ctx.beginPath(); ctx.arc(x, y, r.isPlayer ? 11 : 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (r.isPlayer) {
      ctx.fillStyle = '#fff'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('YOU', x, y - 16);
    }
  }
}

// Stylised loop minimap with live dots (shape echoes the circuit's curves).
const MAP_POINTS = (() => {
  const pts = [];
  for (let i = 0; i < 90; i++) {
    const t = (i / 90) * Math.PI * 2;
    const r = 62 + Math.sin(t * 3 + 0.6) * 17 + Math.cos(t * 2) * 10;
    pts.push([Math.cos(t) * r * 1.18, Math.sin(t) * r * 0.82]);
  }
  return pts;
})();

function drawMinimap(ctx, state) {
  const cx = 128, cy = 238;
  panel(ctx, 22, 130, 212, 216, 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 11; ctx.lineJoin = 'round';
  ctx.beginPath();
  MAP_POINTS.forEach(([px, py], i) => (i ? ctx.lineTo(cx + px, cy + py) : ctx.moveTo(cx + px, cy + py)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = 5;
  ctx.stroke();
  // Finish tick at the top of the loop.
  const [fx, fy] = MAP_POINTS[0];
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx + fx - 7, cy + fy - 7, 14, 14);
  ctx.fillStyle = '#111827'; ctx.fillRect(cx + fx - 7, cy + fy - 7, 7, 7); ctx.fillRect(cx + fx, cy + fy, 7, 7);
  for (const r of state.racers) {
    const t = ((r.totalZ / state.track.length) % 1 + 1) % 1;
    const idx = Math.floor(t * MAP_POINTS.length) % MAP_POINTS.length;
    const [px, py] = MAP_POINTS[idx];
    ctx.fillStyle = r.def.body;
    ctx.strokeStyle = r.isPlayer ? '#fff' : 'rgba(6,32,21,0.85)';
    ctx.lineWidth = r.isPlayer ? 3 : 1.6;
    ctx.beginPath(); ctx.arc(cx + px, cy + py, r.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#d1fae5'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('RIMBA CIRCUIT', cx, 152);
}

export function drawCountdown(ctx, state) {
  const t = state.countdown;
  const label = t > 0.6 ? String(Math.ceil(t - 0.6)) : 'GO!';
  const frac = t > 0.6 ? 1 - ((t - 0.6) % 1) : 1 - t / 0.6;
  const scale = 1 + frac * 0.35;
  ctx.save();
  ctx.translate(W / 2, H * 0.36);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = `bold 150px ${FONT}`;
  ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(6,32,21,0.9)';
  ctx.strokeText(label, 0, 50);
  ctx.fillStyle = label === 'GO!' ? '#4ade80' : '#fde047';
  ctx.fillText(label, 0, 50);
  ctx.restore();
  // Start lights.
  const lit = t > 2.6 ? 1 : t > 1.6 ? 2 : t > 0.6 ? 3 : 0;
  panel(ctx, W / 2 - 96, 56, 192, 64, 0.75);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = label === 'GO!' ? '#22c55e' : i < lit ? '#ef4444' : '#374151';
    ctx.beginPath(); ctx.arc(W / 2 - 56 + i * 56, 88, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(W / 2 - 63 + i * 56, 80, 7, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,32,21,0.38)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `bold 96px ${FONT}`;
  ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(6,32,21,0.92)';
  ctx.strokeText('KANCIL KART', W / 2, 168);
  const g = ctx.createLinearGradient(0, 84, 0, 176);
  g.addColorStop(0, '#fef08a'); g.addColorStop(0.55, '#f59e0b'); g.addColorStop(1, '#ea580c');
  ctx.fillStyle = g;
  ctx.fillText('KANCIL KART', W / 2, 168);
  ctx.font = `bold 42px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeText('RIMBA GRAND PRIX', W / 2, 224);
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText('RIMBA GRAND PRIX', W / 2, 224);
  ctx.font = `23px ${FONT}`; ctx.fillStyle = '#ecfdf5';
  ctx.fillText('8 jungle racers · 3 laps · items, drift boosts and a dirt shortcut', W / 2, 268);

  panel(ctx, W / 2 - 330, 470, 660, 196, 0.78);
  ctx.fillStyle = '#fef3c7'; ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('HOW TO RACE', W / 2, 508);
  ctx.fillStyle = '#ecfdf5'; ctx.font = `21px ${FONT}`;
  const lines = [
    '↑ / W accelerate    ↓ / S brake    ← → / A D steer',
    'Hold SHIFT or SPACE while steering to DRIFT — release for boost',
    'E or CLICK uses your item · M music · P pause · R restart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 544 + i * 34));

  const pulse = 1 + Math.sin(performance.now() / 280) * 0.045;
  ctx.save(); ctx.translate(W / 2, 424); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#16a34a';
  roundRect(ctx, -190, -34, 380, 68, 34); ctx.fill();
  ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold 32px ${FONT}`;
  ctx.fillText('▶  START RACE', 0, 11);
  ctx.restore();
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(6,32,21,0.55)';
  ctx.fillRect(0, 0, W, H);
  const p = state.player;
  const won = p.position === 1;
  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${FONT}`;
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(6,32,21,0.92)';
  const headline = won ? '🏆 YOU WIN!' : `FINISHED ${p.position}${['st', 'nd', 'rd'][p.position - 1] || 'th'}`;
  ctx.strokeText(headline, W / 2, 138);
  ctx.fillStyle = won ? '#fde047' : '#fef3c7';
  ctx.fillText(headline, W / 2, 138);
  ctx.font = `24px ${FONT}`; ctx.fillStyle = '#d1fae5';
  ctx.fillText(`Race time ${formatTime(p.finishTime)} · Best lap ${formatTime(p.bestLap)}${state.shortcutFound ? ' · Shortcut found!' : ''}`, W / 2, 180);

  panel(ctx, W / 2 - 300, 212, 600, 8 * 46 + 26, 0.82);
  state.standings.forEach((r, i) => {
    const y = 258 + i * 46;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(245,158,11,0.32)';
      roundRect(ctx, W / 2 - 282, y - 30, 564, 42, 10); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = i === 0 ? '#fde047' : '#ffffff';
    ctx.font = `bold 27px ${FONT}`;
    ctx.fillText(`${i + 1}.`, W / 2 - 258, y);
    ctx.fillStyle = r.def.body;
    ctx.beginPath(); ctx.arc(W / 2 - 196, y - 9, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(r.isPlayer ? `${r.name} (you)` : r.name, W / 2 - 168, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a7f3d0'; ctx.font = `21px ${FONT}`;
    ctx.fillText(r.finished ? formatTime(r.finishTime) : `lap ${Math.min(r.lap, RACE.laps)}`, W / 2 + 258, y);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7'; ctx.font = `bold 27px ${FONT}`;
  ctx.fillText('Press ENTER or CLICK to race again', W / 2, 662);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,32,21,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7'; ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.fillStyle = '#d1fae5'; ctx.font = `24px ${FONT}`;
  ctx.fillText('P or ESC to resume · R to restart', W / 2, H / 2 + 44);
}
