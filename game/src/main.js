// main.js — game state, main loop and wiring: input, flight, render, HUD, audio.
import { newFlight, updateFlight } from './flight.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261221;
const shot = params.get('shot');

let state = newFlight(seed);
const audio = createAudio();
let view = { w: 1280, h: 720, dpr: 1 };

function resize() {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);
}
window.addEventListener('resize', resize);
resize();

function startSortie() {
  const camera = state.camera;
  state = newFlight(seed);
  state.camera = camera;
  state.mode = 'play';
  audio.start();
  status.textContent = 'Sortie started. Fly through the gold ring.';
}

const input = createInput(canvas, {
  onConfirm() {
    if (shot) return;
    if (state.mode === 'title' || state.mode === 'win' || state.mode === 'loss') startSortie();
  },
  onRestart() { if (!shot) startSortie(); },
  onPause() { if (state.mode === 'play') state.paused = !state.paused; },
  onMute() { status.textContent = audio.toggleMute() ? 'Sound off.' : 'Sound on.'; },
  onCamera() {
    state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
    status.textContent = state.camera === 'cockpit' ? 'Cockpit view.' : 'Chase view.';
  },
});

if (shot) applyShot(state, shot);

// Exposed for automated playtesting and screenshot verification.
window.AURORA = {
  get state() { return state; },
  start: startSortie,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!shot) {
    input.update(state);
    updateFlight(state, input, dt);
    for (const event of state.events) {
      if (event.type === 'ring') audio.ring(event.perfect, event.combo);
      if (event.type === 'miss') audio.miss();
      if (event.type === 'scrape') audio.scrape();
      if (event.type === 'land') {
        audio.land(event.good);
        status.textContent = state.endReason;
      }
    }
    audio.engine(state.speed, state.throttle, state.mode === 'play' && !state.paused);
  }
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawScene(ctx, view, state, now);
  drawHud(ctx, view, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
