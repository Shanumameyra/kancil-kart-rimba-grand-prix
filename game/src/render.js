// Pseudo-3D renderer: projects the segment loop into a jungle road with
// hills and curves, paints sky, layered mountains, roadside scenery,
// item boxes, boost pads, banana peels, shells and every kart in view.

import { COLORS, ROAD, VIEW } from './config.js';
import { drawKart, roundRect } from './kartArt.js';
import { loopZ } from './rivals.js';

const W = VIEW.width, H = VIEW.height;
const SEG = ROAD.segmentLength;

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ, width, height) {
  const dz = Math.max(1, p.world.z - cameraZ);
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = dz;
  p.screen.scale = ROAD.cameraDepth / dz;
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD.roadWidth * width) / 2);
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(0.55, COLORS.skyMid);
  grad.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun with a warm halo.
  const sunX = W * 0.8 - state.skyOffset * 0.12, sunY = H * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(254,240,138,0.95)');
  halo.addColorStop(0.35, 'rgba(253,224,71,0.45)');
  halo.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();

  // Clouds drifting with the curves.
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + 90 - state.skyOffset * (0.25 + i * 0.05)) % (W + 320) + W + 320) % (W + 320) - 160;
    const cy = 46 + (i % 3) * 52;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6 * s, 52 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8 * s, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two mountain ridges, parallax against the road's curves.
  ridge(ctx, H * 0.52, 130, COLORS.mountainFar, state.skyOffset * 0.55, 3.1);
  ridge(ctx, H * 0.58, 86, COLORS.mountainNear, state.skyOffset * 1.1, 5.7);

  // Distant jungle canopy along the horizon.
  ctx.fillStyle = '#14532d';
  for (let i = 0; i < 34; i++) {
    const cx = ((i * 97 + 30 - state.skyOffset * 1.7) % (W + 160) + W + 160) % (W + 160) - 80;
    const r = 30 + ((i * 37) % 26);
    ctx.beginPath(); ctx.arc(cx, H * 0.585, r, Math.PI, 0); ctx.fill();
  }
  ctx.fillRect(0, H * 0.585, W, H * 0.03);
}

function ridge(ctx, baseY, amp, color, offset, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    const t = (x + offset) / W;
    const y = baseY - Math.abs(Math.sin(t * Math.PI * seed) * amp) - Math.sin(t * Math.PI * seed * 2.7) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, seg, shortcut) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const light = seg.color === 'light';
  const grass = light ? COLORS.grassLight : COLORS.grassDark;
  ctx.fillStyle = grass;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);

  const r1 = p1.w / 7.5, r2 = p2.w / 7.5;
  const l1 = p1.w / 42, l2 = p2.w / 42;
  const rumble = light ? COLORS.rumbleLight : COLORS.rumbleDark;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);

  // Dirt shortcut shoulder on the right.
  if (shortcut) {
    polygon(ctx, p1.x + p1.w, p1.y, p1.x + p1.w * 1.95, p1.y, p2.x + p2.w * 1.95, p2.y, p2.x + p2.w, p2.y,
      light ? COLORS.dirtLight : COLORS.dirtDark);
  }

  let road = light ? COLORS.roadLight : COLORS.roadDark;
  if (seg.color === 'startLight') road = '#e5e7eb';
  if (seg.color === 'startDark') road = '#1f2937';
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);

  if (seg.finishLine) {
    // Checkered finish band across the asphalt.
    const rows = 2, cols = 10;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2) continue;
        const t0 = c / cols, t1 = (c + 1) / cols;
        const yTop = p2.y + (p1.y - p2.y) * (r / rows);
        const yBot = p2.y + (p1.y - p2.y) * ((r + 1) / rows);
        const xL0 = p2.x - p2.w + 2 * p2.w * t0, xR0 = p2.x - p2.w + 2 * p2.w * t1;
        const xL1 = p1.x - p1.w + 2 * p1.w * t0, xR1 = p1.x - p1.w + 2 * p1.w * t1;
        polygon(ctx, xL1, yBot, xR1, yBot, xR0, yTop, xL0, yTop, '#111827');
      }
    }
  } else if (light) {
    // Lane dashes.
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        p1.x + laneX * p1.w - l1 / 2, p1.y, p1.x + laneX * p1.w + l1 / 2, p1.y,
        p2.x + laneX * p2.w + l2 / 2, p2.y, p2.x + laneX * p2.w - l2 / 2, p2.y, COLORS.lane);
    }
  }

  if (seg.boostPad) {
    // Glowing chevron boost pad.
    const t = performance.now() / 180;
    ctx.fillStyle = `rgba(249,115,22,${0.55 + 0.3 * Math.sin(t)})`;
    polygon(ctx, p1.x - p1.w * 0.72, p1.y, p1.x + p1.w * 0.72, p1.y, p2.x + p2.w * 0.72, p2.y, p2.x - p2.w * 0.72, p2.y, ctx.fillStyle);
    ctx.fillStyle = 'rgba(254,240,138,0.9)';
    const midY = (p1.y + p2.y) / 2, midX = (p1.x + p2.x) / 2, mw = (p1.w + p2.w) / 2;
    polygon(ctx, midX - mw * 0.4, midY + (p1.y - p2.y) * 0.22, midX, midY - (p1.y - p2.y) * 0.28,
      midX + mw * 0.4, midY + (p1.y - p2.y) * 0.22, midX, midY + (p1.y - p2.y) * 0.02, ctx.fillStyle);
  }

  if (seg.fog > 0.02) {
    ctx.globalAlpha = Math.min(0.92, seg.fog);
    ctx.fillStyle = COLORS.fog;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
}

// --- Roadside scenery, each kind drawn as flat vector shapes ---------------

function drawTree(ctx, x, y, s, palm) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.5, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  if (palm) {
    ctx.strokeStyle = '#92600f'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.8, x + s * 0.3, y - s * 1.45); ctx.stroke();
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = s * 0.07;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 1.5 - Math.PI * 0.15;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.3, y - s * 1.45);
      ctx.quadraticCurveTo(x + s * 0.3 + Math.cos(a) * s * 0.55, y - s * 1.45 + Math.sin(a) * s * 0.3 - s * 0.22,
        x + s * 0.3 + Math.cos(a) * s * 0.85, y - s * 1.45 + Math.sin(a) * s * 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#a16207';
    ctx.beginPath(); ctx.arc(x + s * 0.24, y - s * 1.38, s * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * 0.38, y - s * 1.36, s * 0.08, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#7c4a16';
    ctx.fillRect(x - s * 0.07, y - s * 0.85, s * 0.14, s * 0.85);
    for (const [dx, dy, r, c] of [[0, -1.35, 0.62, '#166534'], [-0.42, -1.05, 0.44, '#15803d'], [0.42, -1.08, 0.46, '#16a34a'], [0, -1.0, 0.5, '#22c55e']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(254,240,138,0.85)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 2.4) * s * 0.45, y - s * (0.95 + (i % 3) * 0.28), s * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSprite(ctx, sprite, seg) {
  const scale = seg.p1.screen.scale;
  const destX = seg.p1.screen.x + (scale * sprite.offset * ROAD.roadWidth * W) / 2;
  const destY = seg.p1.screen.y;
  const s = seg.p1.screen.w * 0.42 * (sprite.scale || 1);
  if (s < 3) return;

  if (sprite.kind === 'palm' || sprite.kind === 'tree') drawTree(ctx, destX, destY, s, sprite.kind === 'palm');
  else if (sprite.kind === 'fern') {
    ctx.strokeStyle = '#16a34a'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(destX, destY);
      ctx.quadraticCurveTo(destX + i * s * 0.16, destY - s * 0.5, destX + i * s * 0.3, destY - s * 0.34);
      ctx.stroke();
    }
  } else if (sprite.kind === 'rock') {
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.moveTo(destX - s * 0.4, destY); ctx.lineTo(destX - s * 0.18, destY - s * 0.42);
    ctx.lineTo(destX + s * 0.22, destY - s * 0.5); ctx.lineTo(destX + s * 0.44, destY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath(); ctx.moveTo(destX - s * 0.18, destY - s * 0.42); ctx.lineTo(destX + s * 0.22, destY - s * 0.5);
    ctx.lineTo(destX + s * 0.1, destY - s * 0.18); ctx.lineTo(destX - s * 0.24, destY - s * 0.14); ctx.closePath(); ctx.fill();
  } else if (sprite.kind === 'torch') {
    ctx.fillStyle = '#7c4a16';
    ctx.fillRect(destX - s * 0.03, destY - s * 0.75, s * 0.06, s * 0.75);
    const flicker = 1 + Math.sin(performance.now() / 90 + destX) * 0.16;
    const fg = ctx.createRadialGradient(destX, destY - s * 0.86, 1, destX, destY - s * 0.86, s * 0.3 * flicker);
    fg.addColorStop(0, 'rgba(254,240,138,0.95)'); fg.addColorStop(0.5, 'rgba(249,115,22,0.75)'); fg.addColorStop(1, 'rgba(220,38,38,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(destX, destY - s * 0.86, s * 0.17 * flicker, s * 0.3 * flicker, 0, 0, Math.PI * 2); ctx.fill();
  } else if (sprite.kind === 'banner' || sprite.kind === 'arch') {
    const roadW = seg.p1.screen.w;
    const top = destY - s * 1.55;
    ctx.fillStyle = '#7c4a16';
    ctx.fillRect(destX - roadW - s * 0.08, top, s * 0.09, destY - top);
    ctx.fillRect(destX + roadW, top, s * 0.09, destY - top);
    const cols = ['#dc2626', '#f59e0b', '#16a34a', '#0ea5e9', '#a855f7'];
    if (sprite.kind === 'arch') {
      ctx.fillStyle = '#14532d';
      roundRect(ctx, destX - roadW - s * 0.16, top - s * 0.34, (roadW + s * 0.16) * 2, s * 0.4, s * 0.08); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = `bold ${Math.max(8, s * 0.24)}px Trebuchet MS, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('RIMBA GRAND PRIX', destX, top - s * 0.13);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = cols[i % cols.length];
        const fx = destX - roadW + (i / 13) * roadW * 2;
        ctx.beginPath(); ctx.moveTo(fx - s * 0.09, top + s * 0.06); ctx.lineTo(fx + s * 0.09, top + s * 0.06);
        ctx.lineTo(fx, top + s * 0.3); ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(60,40,10,0.8)'; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath(); ctx.moveTo(destX - roadW, top); ctx.quadraticCurveTo(destX, top + s * 0.24, destX + roadW, top); ctx.stroke();
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const fx = destX - roadW + t * roadW * 2;
        const fy = top + Math.sin(t * Math.PI) * s * 0.2;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.moveTo(fx - s * 0.1, fy); ctx.lineTo(fx + s * 0.1, fy); ctx.lineTo(fx, fy + s * 0.3); ctx.closePath(); ctx.fill();
      }
    }
  } else if (sprite.kind === 'stand') {
    // Grandstand with a crowd of coloured dots.
    const w = s * 2.3, h = s * 1.15;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(destX - w / 2, destY - h, w, h);
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.moveTo(destX - w / 2 - s * 0.16, destY - h); ctx.lineTo(destX, destY - h - s * 0.42);
    ctx.lineTo(destX + w / 2 + s * 0.16, destY - h); ctx.closePath(); ctx.fill();
    const cols = ['#f8fafc', '#fbbf24', '#38bdf8', '#f87171', '#4ade80', '#e879f9'];
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = cols[(i * 7 + row * 3) % cols.length];
        ctx.beginPath();
        ctx.arc(destX - w / 2 + (i + 0.5) * (w / 16), destY - h + (row + 0.7) * (h / 4.6), Math.max(1.4, s * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (sprite.kind === 'sign') {
    ctx.fillStyle = '#7c4a16';
    ctx.fillRect(destX - s * 0.035, destY - s * 0.8, s * 0.07, s * 0.8);
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, destX - s * 0.52, destY - s * 1.24, s * 1.04, s * 0.48, s * 0.08); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = Math.max(1, s * 0.04); ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.font = `bold ${Math.max(7, s * 0.21)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SHORTCUT →', destX, destY - s * 1.0);
  }
}

function drawItemBox(ctx, x, y, s, time) {
  const bob = Math.sin(time / 260 + x * 0.01) * s * 0.08;
  const spin = Math.abs(Math.sin(time / 420 + x * 0.005));
  const w = s * (0.55 + spin * 0.45);
  ctx.save();
  ctx.translate(x, y - s * 0.55 + bob);
  const grad = ctx.createLinearGradient(-w / 2, -s / 2, w / 2, s / 2);
  grad.addColorStop(0, 'rgba(125,211,252,0.92)');
  grad.addColorStop(0.5, 'rgba(56,189,248,0.75)');
  grad.addColorStop(1, 'rgba(168,85,247,0.85)');
  ctx.fillStyle = grad;
  roundRect(ctx, -w / 2, -s / 2, w, s, s * 0.16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${s * 0.72}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.4, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBanana(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eab308'; ctx.lineWidth = s * 0.17; ctx.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.3, 0.9]) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.1);
    ctx.quadraticCurveTo(Math.sin(a) * s * 0.4, -s * 0.34, Math.sin(a) * s * 0.52, -s * 0.05);
    ctx.stroke();
  }
  ctx.fillStyle = '#a16207';
  ctx.fillRect(-s * 0.05, -s * 0.3, s * 0.1, s * 0.2);
  ctx.restore();
}

function drawShell(ctx, x, y, s, time) {
  ctx.save(); ctx.translate(x, y - s * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.32, s * 0.4, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time / 60) * 0.2);
  ctx.fillStyle = '#16a34a';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.44, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bbf7d0';
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.3, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath(); ctx.ellipse(0, -s * 0.02, s * 0.2, s * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Main scene render. Camera sits behind the player kart.
export function renderScene(ctx, state) {
  const track = state.track;
  const player = state.player;
  const playerZ = ROAD.cameraHeight * ROAD.cameraDepth;
  const position = loopZ(player, track.length);
  const baseSegment = track.segmentAt(position);
  const basePct = (position % SEG) / SEG;
  const playerSegment = track.segmentAt(position + playerZ);
  const playerPct = ((position + playerZ) % SEG) / SEG;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;
  const maxY = H;

  state.skyOffset += baseSegment.curve * (player.speed / 12000) * 2.2;
  drawSky(ctx, state);

  let x = 0, dx = -(baseSegment.curve * basePct);
  const drawn = [];
  for (let n = 0; n < ROAD.drawDistance; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / ROAD.drawDistance, 2) * (ROAD.fogDensity / 5);
    seg.clip = maxY;
    const camZ = position - (seg.looped ? track.length : 0);
    project(seg.p1, player.offset * ROAD.roadWidth - x, playerY + ROAD.cameraHeight, camZ, W, H);
    project(seg.p2, player.offset * ROAD.roadWidth - x - dx, playerY + ROAD.cameraHeight, camZ, W, H);
    x += dx; dx += seg.curve;
    seg.clip = drawn.length && seg.p1.screen.y >= drawn[drawn.length - 1].p1.screen.y ? seg.p1.screen.y : seg.clip;
    if (seg.p1.camera.z <= ROAD.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    drawn.push(seg);
  }

  // Painter's algorithm: far to near.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    drawSegment(ctx, seg, seg.shortcut);
  }
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    for (const sprite of seg.sprites) drawSprite(ctx, sprite, seg);
    if (seg.itemBox) {
      for (const box of seg.itemBox) {
        if (box.taken) continue;
        const scale = seg.p1.screen.scale;
        const bx = seg.p1.screen.x + (scale * box.offset * ROAD.roadWidth * W) / 2;
        const bs = seg.p1.screen.w * 0.17;
        if (bs > 4) drawItemBox(ctx, bx, seg.p1.screen.y, bs, performance.now());
      }
    }
    if (seg.banana) {
      const scale = seg.p1.screen.scale;
      const bx = seg.p1.screen.x + (scale * (seg.bananaOffset ?? 0) * ROAD.roadWidth * W) / 2;
      const bs = seg.p1.screen.w * 0.15;
      if (bs > 4) drawBanana(ctx, bx, seg.p1.screen.y, bs);
    }
    // Rival karts standing on this segment.
    for (const r of state.racers) {
      if (r.isPlayer) continue;
      const rz = loopZ(r, track.length);
      if (track.segmentAt(rz) !== seg) continue;
      const pct = (rz % SEG) / SEG;
      const scale = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * pct;
      const kx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct + (scale * r.offset * ROAD.roadWidth * W) / 2;
      const ky = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      const ks = (seg.p1.screen.w + (seg.p2.screen.w - seg.p1.screen.w) * pct) * 0.21;
      if (ks > 8 && ky < H + 80) {
        drawKart(ctx, kx, ky, ks, r.def, {
          steer: r.steerVisual, drift: r.driftVisual, wheelSpin: r.wheelSpin,
          boost: r.boostTimer > 0 || r.starTimer > 0,
          spin: r.spinTimer > 0 ? r.spinTimer : 0,
          shield: r.shieldTimer > 0, star: r.starTimer > 0,
          label: ks > 60 ? `${r.position || ''} ${r.name}` : null,
        });
      }
    }
    // Shells in flight on this segment.
    for (const shell of state.shells) {
      const sz = ((shell.z % track.length) + track.length) % track.length;
      if (track.segmentAt(sz) !== seg) continue;
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + (scale * shell.offset * ROAD.roadWidth * W) / 2;
      const ss = seg.p1.screen.w * 0.15;
      if (ss > 4) drawShell(ctx, sx, seg.p1.screen.y, ss, performance.now());
    }
  }

  // Player kart, big at the bottom centre, bouncing with speed.
  const bounce = Math.sin(performance.now() / 46) * (player.speed / 12000) * 3;
  const offRoadShake = state.playerSurface === 'grass' && player.speed > 1500 ? (Math.random() - 0.5) * 7 : 0;
  const kartX = W / 2 + player.steerVisual * 14 + offRoadShake;
  const kartY = H - 26 + bounce;
  if (player.drifting) drawDriftSmoke(ctx, kartX, kartY, player);
  drawKart(ctx, kartX, kartY, 232, player.def, {
    steer: player.steerVisual, drift: player.driftVisual, wheelSpin: player.wheelSpin,
    boost: player.boostTimer > 0 || player.starTimer > 0,
    spin: player.spinTimer > 0 ? player.spinTimer : 0,
    shield: player.shieldTimer > 0, star: player.starTimer > 0,
  });

  // Speed lines when boosting.
  if (player.boostTimer > 0 || player.starTimer > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + performance.now() / 900;
      const r1 = 330 + (i % 3) * 60, r2 = r1 + 90;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * 0.62);
      ctx.stroke();
    }
  }
}

function drawDriftSmoke(ctx, x, y, player) {
  const tier = player.driftCharge > 1.5 ? '#f97316' : player.driftCharge > 0.65 ? '#38bdf8' : 'rgba(255,255,255,0.75)';
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const px = x + dir * (128 + Math.random() * 46) - player.driftDir * i * 16;
      const py = y - 6 - Math.random() * 30 + i * 5;
      ctx.fillStyle = tier;
      ctx.globalAlpha = 0.5 - i * 0.08;
      ctx.beginPath(); ctx.arc(px, py, 13 + i * 6 + Math.random() * 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
