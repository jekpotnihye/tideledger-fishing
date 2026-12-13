// Keyboard and mouse: aim, charge, strike, reel, spots, shop, mute, fullscreen.

import { VIEW } from './config.js';
import { clamp } from './random.js';
import {
  beginCharge, buyGear, nextDay, releaseCast, resetToAim, startRun, strike,
} from './fishing.js';
import { ensureAudio, toggleMute } from './audio.js';

export function attachInput(canvas, state) {
  const toWorld = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.w,
      y: (event.clientY - rect.top) / rect.height * VIEW.h,
    };
  };
  const buttonAt = (x, y) => [...state.buttons].reverse()
    .find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  function pressButton(id) {
    if (id === 'mute') { toggleMute(); return true; }
    if (id === 'fullscreen') { toggleFullscreen(); return true; }
    if (id === 'start' || id === 'restart') { startRun(state); return true; }
    if (id === 'continue') { resetToAim(state); return true; }
    if (id === 'next-day') { nextDay(state); return true; }
    if (id.startsWith('buy-')) { buyGear(state, id.slice(4)); return true; }
    if (id.startsWith('spot-')) { state.spotIndex = Number(id.slice(5)); return true; }
    return false;
  }

  function pressDown() {
    ensureAudio();
    switch (state.mode) {
      case 'aim': beginCharge(state); break;
      case 'waiting': case 'bite': strike(state); break;
      case 'fight': state.reelHeld = true; break;
      case 'caught': resetToAim(state); break;
      default: break;
    }
  }
  function pressUp() {
    if (state.mode === 'charging') releaseCast(state);
    state.reelHeld = false;
  }

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toWorld(event);
    const hit = buttonAt(x, y);
    state.hoverButton = hit && !hit.disabled ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    if (state.mode === 'aim' || state.mode === 'charging') {
      // Aim follows the mouse height: higher mouse, higher arc.
      state.aimAngle = clamp(-1.25 + (y / VIEW.h) * 1.15, -1.2, -0.28);
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toWorld(event);
    const hit = buttonAt(x, y);
    if (hit && !hit.disabled && pressButton(hit.id)) return;
    if (hit) return;
    pressDown();
  });
  window.addEventListener('pointerup', pressUp);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'm') { ensureAudio(); toggleMute(); return; }
    if (key === 'f') { toggleFullscreen(); return; }
    if (key === '1' || key === '2' || key === '3') {
      if (state.mode === 'aim') state.spotIndex = Number(key) - 1;
      return;
    }
    if (key === 'arrowleft' || key === 'a') {
      if (state.mode === 'aim') state.spotIndex = Math.max(0, state.spotIndex - 1);
      return;
    }
    if (key === 'arrowright' || key === 'd') {
      if (state.mode === 'aim') state.spotIndex = Math.min(2, state.spotIndex + 1);
      return;
    }
    if (key === 'arrowup' || key === 'w') { state.aimAngle = clamp(state.aimAngle - 0.06, -1.2, -0.28); return; }
    if (key === 'arrowdown' || key === 's') { state.aimAngle = clamp(state.aimAngle + 0.06, -1.2, -0.28); return; }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (state.mode === 'title' || state.mode === 'over') { ensureAudio(); startRun(state); return; }
      if (state.mode === 'shop') { nextDay(state); return; }
      pressDown();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') pressUp();
  });
}

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}
