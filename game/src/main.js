// Kancil Kart: Rimba Grand Prix — game loop and race state machine.
// Title → countdown on the grid → 3 laps against seven jungle rivals →
// results. Fixed-timestep simulation, so handling feels identical on
// every display; rendering reads the state the simulation produced.

import { KART, RACERS, RACE, VIEW } from './config.js';
import { buildTrack, makeRng } from './track.js';
import { makeRacer, updateRival, useItem, checkHazards } from './rivals.js';
import { updatePlayer, updateStandings } from './physics.js';
import { updateShells, applyHit } from './items.js';
import { renderScene } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults, drawPause } from './hud.js';
import { GameAudio } from './audio.js';
import { createInput } from './input.js';
import { stageShot, makeConfetti, updateConfetti } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new GameAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function newRace() {
  const track = buildTrack();
  const racers = RACERS.map((def, i) => makeRacer(def, i === 0 ? 5 : i - 1, i === 0));
  return {
    track, racers, player: racers[0],
    mode: 'title', countdown: RACE.countdownSeconds,
    raceTime: 0, skyOffset: 0, shells: [], events: [],
    message: '', subMessage: '', messageTimer: 0, messageColor: '#fef3c7',
    shortcutFound: false, confetti: null, playerSurface: 'road',
    rng: makeRng(987654321), standings: racers, lastCountdownBeep: 4,
  };
}

let state = newRace();
if (shot) stageShot(state, shot);
else {
  // Title backdrop: the grid waiting under the arch.
  stageShot(state, 'start');
  state.mode = 'title';
}

function announce(message, subMessage = '', color = '#fef3c7', seconds = 2.4) {
  state.message = message;
  state.subMessage = subMessage;
  state.messageColor = color;
  state.messageTimer = seconds;
}

function startCountdown() {
  const keepShot = shot;
  state = newRace();
  state.mode = 'countdown';
  if (keepShot) stageShot(state, keepShot);
}

const input = createInput(canvas, {
  onAnyInput: () => audio.ensure(),
  onItem: () => { if (state.mode === 'race') useItem(state.player, state); },
  onConfirm: () => {
    if (state.mode === 'title' || state.mode === 'results') startCountdown();
  },
  onItemOrConfirm: () => {
    if (state.mode === 'title' || state.mode === 'results') startCountdown();
    else if (state.mode === 'race') useItem(state.player, state);
  },
  onPause: () => {
    if (state.mode === 'race') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'race';
  },
  onRestart: () => { if (!shot) startCountdown(); },
  onMute: () => {
    const muted = audio.toggleMute();
    announce(muted ? 'SOUND OFF' : 'SOUND ON', '', '#d1fae5', 1.2);
  },
});

function handleEvents() {
  for (const ev of state.events.splice(0)) {
    if (ev.type === 'gotItem') { audio.pickup(); announce('ITEM!', 'Press E or CLICK to use it', '#7dd3fc', 1.5); }
    else if (ev.type === 'usedItem') {
      if (ev.item === 'turbo') audio.boost();
      else if (ev.item === 'shell') audio.shellFire();
      else if (ev.item === 'banana') audio.bananaDrop();
      else if (ev.item === 'shield') audio.shieldUp();
      else if (ev.item === 'star') { audio.star(); announce('BINTANG RIMBA!', 'Invincible — plough through!', '#fde047', 1.8); }
    } else if (ev.type === 'driftBoost') { audio.driftBoost(ev.tier); announce(ev.tier > 1 ? 'DRIFT BOOST x2!' : 'DRIFT BOOST!', '', '#fb923c', 1.1); }
    else if (ev.type === 'padBoost') audio.boost();
    else if (ev.type === 'shortcut') announce('SHORTCUT!', 'Packed dirt — no slowdown', '#fbbf24', 2.2);
    else if (ev.type === 'hit') {
      if (ev.result === 'spun') { audio.spin(); announce('SPUN OUT!', ev.by === 'banana' ? 'That peel was slippery…' : 'Hit!', '#f87171', 1.6); }
      else if (ev.result === 'blocked') { audio.blocked(); announce('SHIELD BLOCKED IT!', '', '#4ade80', 1.5); }
    }
  }
}

function updateRace(dt) {
  state.raceTime += dt;
  const keys = input.read();
  updatePlayer(state.player, state, keys, dt);
  for (const r of state.racers) if (!r.isPlayer) updateRival(r, state, dt);

  for (const ev of updateShells(state.shells, state.racers, dt, state.track.length)) {
    const result = applyHit(ev.victim, 'shell');
    if (ev.victim.isPlayer) state.events.push({ type: 'hit', by: 'shell', result });
    else if (result === 'spun') announce(`${ev.victim.name.toUpperCase()} SPUN!`, 'Your shell found its mark', '#4ade80', 1.5);
  }
  checkHazards(state);

  // Item boxes respawn.
  for (const seg of state.track.segments) {
    if (!seg.itemBox) continue;
    for (const box of seg.itemBox) {
      if (box.taken) { box.respawn -= dt; if (box.respawn <= 0) box.taken = false; }
    }
  }

  // Laps and finishes.
  for (const r of state.racers) {
    const lapNow = Math.floor(r.totalZ / state.track.length) + 1;
    if (lapNow > r.lap && !r.finished) {
      const lapTime = state.raceTime - r.lapStart;
      if (r.lap >= 1 && lapTime > 5) r.bestLap = Math.min(r.bestLap, lapTime);
      r.lapStart = state.raceTime;
      r.lap = lapNow;
      if (r.isPlayer) {
        if (lapNow === RACE.laps) { announce('FINAL LAP!', 'One more — bring it home', '#fde047', 2.6); audio.lap(true); }
        else if (lapNow < RACE.laps) { announce(`LAP ${lapNow}`, '', '#fef3c7', 2); audio.lap(false); }
      }
    }
    if (!r.finished && r.totalZ >= state.track.length * RACE.laps) {
      r.finished = true;
      r.finishTime = state.raceTime;
      if (r.isPlayer) {
        updateStandings(state);
        state.mode = 'results';
        state.confetti = makeConfetti();
        audio.fanfare(state.player.position === 1);
      }
    }
  }
  updateStandings(state);
  handleEvents();
}

function update(dt) {
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  if (state.mode === 'countdown') {
    state.countdown -= dt;
    const beep = Math.ceil(state.countdown - 0.6);
    if (beep !== state.lastCountdownBeep && beep >= 0) {
      state.lastCountdownBeep = beep;
      audio.countdown(beep === 0);
    }
    // Revving on the grid: holding accelerate charges a start boost,
    // holding it too early spins the wheels.
    const keys = input.read();
    if (keys.up) state.player.speed = Math.min(KART.maxSpeed * 0.2, state.player.speed + 9000 * dt);
    if (state.countdown <= 0) {
      state.mode = 'race';
      state.raceTime = 0;
      for (const r of state.racers) r.lapStart = 0;
      if (state.player.speed > KART.maxSpeed * 0.12) {
        state.player.boostTimer = 1.1;
        announce('PERFECT START!', '', '#4ade80', 1.8);
      } else announce('GO!', '', '#4ade80', 1.2);
    }
  } else if (state.mode === 'race') {
    if (!shot) updateRace(dt);
    else { state.skyOffset += dt * 6; }
  } else if (state.mode === 'title') {
    state.skyOffset += dt * 4;
  }
  const p = state.player;
  audio.setEngine(p.speed / KART.maxSpeed, p.boostTimer > 0, state.mode === 'race' || state.mode === 'countdown');
  audio.updateMusic(dt, state.mode === 'race');
}

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  renderScene(ctx, state);
  if (state.mode !== 'title') drawHud(ctx, state);
  if (state.mode === 'countdown') drawCountdown(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.confetti && (state.mode === 'results' || shot === 'finish')) {
    updateConfetti(ctx, state.confetti, 1 / 60);
  }
  if (state.mode === 'results') drawResults(ctx, state);
  if (state.mode === 'paused') drawPause(ctx);
}

// Fixed-timestep loop (120 Hz simulation, render each animation frame).
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;
function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    if (state.mode !== 'paused') update(STEP);
    accumulator -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Tiny test hooks (also handy for automated playtests).
window.__kancilKart = {
  get state() { return state; },
  start: startCountdown,
  summary() {
    const p = state.player;
    return {
      mode: state.mode, lap: p.lap, position: p.position,
      speedKmh: Math.round((p.speed / KART.maxSpeed) * 168),
      item: p.item, raceTime: +state.raceTime.toFixed(2),
      racers: state.racers.length, segments: state.track.segments.length,
    };
  },
};
