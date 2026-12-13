// Tideledger entry point: canvas, fixed-step loop, test hooks.

import { VIEW } from './config.js';
import { createGame, spot, updateWorld } from './world.js';
import { dayWorth, updateFishing } from './fishing.js';
import { renderScene } from './render-scene.js';
import { renderUi } from './render-ui.js';
import { attachInput } from './input.js';
import { applyShotPreset } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const state = createGame(seed);
state.onBird = () => { if (state.mode !== 'title') sfx.bird(); };
applyShotPreset(state, params.get('shot'));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
attachInput(canvas, state);

const statusEl = document.getElementById('status');
let lastStatus = '';

function step(dt) {
  updateWorld(state, dt);
  updateFishing(state, dt);
}

function render() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  renderScene(ctx, state);
  renderUi(ctx, state);
  const status = `${state.mode}, day ${state.day}, ${state.allCatches} catches, ${state.coins} coins`;
  if (status !== lastStatus) { lastStatus = status; statusEl.textContent = status; }
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame(now) {
  accumulator += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) { step(STEP); accumulator -= STEP; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Deterministic stepping for automated play-tests and screenshots.
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) step(STEP);
  render();
};

window.render_game_to_text = () => JSON.stringify({
  coordinateSystem: 'origin top-left, x right, y down, 1280x720',
  mode: state.mode,
  day: state.day,
  dayT: Math.round(state.dayT * 1000) / 1000,
  spot: spot(state).name,
  coins: state.coins,
  earnedTotal: state.earnedTotal,
  catchesToday: state.log.length,
  catchesTotal: state.allCatches,
  dayWorth: dayWorth(state),
  gear: state.gear,
  charge: Math.round(state.charge * 100) / 100,
  bobber: state.bobber ? { x: Math.round(state.bobber.x), landed: state.bobber.landed } : null,
  fight: state.fight ? {
    species: state.fight.species.name,
    kg: Math.round(state.fight.kg * 100) / 100,
    tension: Math.round(state.fight.tension),
    distance: Math.round(state.fight.distance),
    surge: state.fight.surge,
    surgeWarn: state.fight.surgeWarn,
  } : null,
  lastCatch: state.lastCatch,
  message: state.messageT > 0 ? state.message : '',
  won: state.won,
});
