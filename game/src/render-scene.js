// The lake at every hour: sky, mountains, water, dock, angler, rod and line.

import { VIEW, speciesById } from './config.js';
import { clamp, lerp } from './random.js';
import { spotBand } from './world.js';
import { drawFish } from './render-fish.js';

// Sky palettes through the day: [dayT, top, mid, horizon, sun, waterTop, waterDeep]
const PALETTES = [
  [0.0, '#2e4370', '#7a6a9e', '#f2a56b', '#ffd9a0', '#3d7d8c', '#173f52'],
  [0.22, '#4a86c4', '#8fc3e2', '#f7d9a8', '#fff0c0', '#3f96a8', '#1b5266'],
  [0.5, '#3d8fd1', '#9fd4ec', '#e8f4e2', '#fff8d8', '#35a3b4', '#17586e'],
  [0.78, '#54649e', '#c98a7a', '#ffb26b', '#ffd9a0', '#3d7d94', '#1a4258'],
  [1.0, '#232c52', '#5d4a78', '#e87a5a', '#ffb98a', '#2c5a70', '#122c3e'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
export function paletteAt(dayT) {
  let i = 0;
  while (i < PALETTES.length - 2 && dayT > PALETTES[i + 1][0]) i++;
  const a = PALETTES[i], b = PALETTES[i + 1];
  const t = clamp((dayT - a[0]) / (b[0] - a[0]), 0, 1);
  return {
    top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), horizon: mix(a[3], b[3], t),
    sun: mix(a[4], b[4], t), waterTop: mix(a[5], b[5], t), waterDeep: mix(a[6], b[6], t),
  };
}

export const ANGLER = { x: 232, feetY: VIEW.dockY, handX: 266, handY: 372, rodLen: 182 };

export function rodTip(state) {
  let angle = state.aimAngle;
  if (state.mode === 'fight' && state.fight) {
    angle = -0.55 - clamp(state.fight.tension / 130, 0, 1) * 0.35;
  } else if (state.mode === 'waiting' || state.mode === 'bite' || state.mode === 'casting') {
    angle = -0.62;
  } else if (state.mode === 'charging') {
    angle = state.aimAngle + Math.sin(state.time * 22) * 0.012 * state.charge;
  }
  return {
    x: ANGLER.handX + Math.cos(angle) * ANGLER.rodLen,
    y: ANGLER.handY + Math.sin(angle) * ANGLER.rodLen,
    angle,
  };
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY);

  // Stars fade as the day brightens, return at dusk.
  const starAlpha = clamp(Math.abs(state.dayT - 0.5) * 2 - 0.55, 0, 0.85);
  if (starAlpha > 0.02) {
    ctx.fillStyle = '#ffffff';
    for (const star of state.stars) {
      ctx.globalAlpha = starAlpha * (0.5 + 0.5 * Math.sin(state.time * 2 + star.tw));
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs from the left hills to the right.
  const sunX = lerp(180, 1100, state.dayT);
  const sunY = VIEW.waterY - 60 - Math.sin(state.dayT * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,214,150,0.45)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();

  // Clouds drift and catch the light.
  for (const cloud of state.clouds) {
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.scale(cloud.s, cloud.s * 0.62);
    ctx.fillStyle = 'rgba(255,248,238,0.82)';
    for (const [cx, cy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,180,150,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 16, 52, 14, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // Birds.
  ctx.strokeStyle = 'rgba(30,42,58,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const bird of state.birds) {
    const flap = Math.sin(bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(bird.x - 11, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 3, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 3, bird.y - 4, bird.x + 11, bird.y + flap);
    ctx.stroke();
  }
}

function mountainLayer(ctx, baseY, amp, color, seedOff) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp
      - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = y - (30 + i * 20) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 26 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 26 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawLand(ctx, state, pal) {
  mountainLayer(ctx, VIEW.waterY - 96, 150, 'rgba(84,102,140,0.55)', 1.7);
  mountainLayer(ctx, VIEW.waterY - 44, 92, 'rgba(52,84,88,0.8)', 4.2);
  // Pine shore on both sides.
  for (let i = 0; i < 9; i++) pine(ctx, 18 + i * 30, VIEW.waterY + 2, 0.8 + (i % 3) * 0.28, '#274b42');
  for (let i = 0; i < 8; i++) pine(ctx, VIEW.w - 16 - i * 34, VIEW.waterY + 2, 0.75 + ((i + 1) % 3) * 0.3, '#22453c');
  // A tiny lighthouse on the right point, lit at dawn and dusk.
  const lx = VIEW.w - 128, ly = VIEW.waterY;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly); ctx.lineTo(lx - 9, ly - 74); ctx.lineTo(lx + 9, ly - 74); ctx.lineTo(lx + 13, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4503f';
  ctx.fillRect(lx - 11, ly - 52, 22, 13);
  ctx.fillRect(lx - 10, ly - 28, 20, 12);
  ctx.fillStyle = '#33404f';
  ctx.fillRect(lx - 10, ly - 88, 20, 15);
  ctx.beginPath(); ctx.moveTo(lx - 13, ly - 88); ctx.lineTo(lx, ly - 104); ctx.lineTo(lx + 13, ly - 88); ctx.closePath(); ctx.fill();
  const lampOn = state.dayT < 0.2 || state.dayT > 0.8;
  ctx.fillStyle = lampOn ? '#ffe9a8' : '#9fb6c4';
  ctx.fillRect(lx - 6, ly - 85, 12, 10);
  if (lampOn) {
    const beam = ctx.createRadialGradient(lx, ly - 80, 4, lx, ly - 80, 130);
    beam.addColorStop(0, 'rgba(255,233,168,0.55)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 140, ly - 220, 280, 280);
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterDeep);
  grad.addColorStop(1, '#0d2c3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun glitter path.
  const sunX = lerp(180, 1100, state.dayT);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 46; i++) {
    const y = VIEW.waterY + 8 + (i * 37) % 150;
    const spread = 26 + (y - VIEW.waterY) * 0.55;
    const x = sunX + Math.sin(i * 12.9898 + Math.floor(state.time * 2.4)) * spread;
    const w = 12 + ((i * 29) % 30);
    ctx.fillStyle = i % 3 ? 'rgba(255,224,160,0.5)' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.restore();

  // Light rays slanting into the depths.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#cfeef2';
  for (let i = 0; i < 6; i++) {
    const x = 240 + i * 175 + Math.sin(state.time * 0.24 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 54, VIEW.waterY);
    ctx.lineTo(x + 150, VIEW.h);
    ctx.lineTo(x + 40, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Lake bed: sand, rocks, weed.
  ctx.fillStyle = 'rgba(214,196,150,0.5)';
  ctx.beginPath();
  ctx.ellipse(300, VIEW.h + 26, 420, 74, 0, Math.PI, 6.29);
  ctx.fill();
  ctx.fillStyle = '#39525c';
  for (const [rx, ry, rw] of [[520, 688, 90], [830, 700, 130], [1120, 684, 100], [150, 700, 80]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, 24, 0, Math.PI, 6.29); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,140,110,0.75)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 90 + i * 47 + Math.sin(i * 7.3) * 12;
    const hgt = 40 + (i * 37) % 66;
    const sway = Math.sin(state.time * 1.1 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.h - hgt * 0.6, x + sway, VIEW.h - hgt);
    ctx.stroke();
  }

  // Ambient fish, nearer ones in colour, far ones silhouettes.
  const sorted = [...state.fish].sort((a, b) => a.depth - b.depth);
  for (const fish of sorted) {
    const species = speciesById(fish.speciesId);
    const near = fish.depth > 0.45;
    drawFish(ctx, species, fish.x, fish.y, fish.size * (0.5 + fish.depth * 0.45),
      fish.dir, fish.phase, near
        ? { alpha: 0.88 }
        : { alpha: 0.5 + fish.depth * 0.4, silhouette: true });
  }

  // Surface line and wavelets.
  ctx.strokeStyle = 'rgba(235,250,252,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = VIEW.waterY + Math.sin(x * 0.045 + state.time * 2.1) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,244,248,0.35)';
  for (let i = 0; i < 22; i++) {
    const x = (i * 173 + state.time * 14) % (VIEW.w + 80) - 40;
    const y = VIEW.waterY + 12 + (i * 41) % 120;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + (i % 4) * 9, y); ctx.stroke();
  }

  // Ripples.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,250,252,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
  }

  // Reeds at the right shallows and left of the dock.
  drawReeds(ctx, state, 1150, 12);
  drawReeds(ctx, state, 392, 7);
}

function drawReeds(ctx, state, baseX, count) {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = baseX + i * 13 + Math.sin(i * 9.1) * 5;
    const hgt = 74 + (i * 43) % 62;
    const sway = Math.sin(state.time * 1.3 + i * 1.3) * 6;
    ctx.strokeStyle = i % 2 ? '#3d7a52' : '#2f6544';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY + 26);
    ctx.quadraticCurveTo(x + sway * 0.3, VIEW.waterY - hgt * 0.5, x + sway, VIEW.waterY - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.ellipse(x + sway, VIEW.waterY - hgt - 8, 5, 15, sway * 0.02, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawDock(ctx, state) {
  const deckY = VIEW.dockY;
  // Posts down into the water.
  ctx.fillStyle = '#4c3826';
  for (const px of [36, 150, 262, 352]) ctx.fillRect(px, deckY, 17, 150);
  ctx.fillStyle = 'rgba(30,20,12,0.35)';
  for (const px of [36, 150, 262, 352]) ctx.fillRect(px, VIEW.waterY + 24, 17, 126);
  // Deck planks with grain and gaps.
  for (let i = 0; i < 7; i++) {
    const x = i * 54;
    ctx.fillStyle = i % 2 ? '#8a6544' : '#966f4b';
    ctx.fillRect(x, deckY, 52, 17);
    ctx.strokeStyle = 'rgba(70,46,26,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 5, deckY + 6 + (i % 3) * 3);
    ctx.quadraticCurveTo(x + 26, deckY + 4 + (i % 3) * 3, x + 47, deckY + 7 + (i % 3) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, deckY + 17, 378, 9);
  // Bucket with a caught tail poking out, tackle box, coiled rope.
  ctx.fillStyle = '#7d8b94';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 34); ctx.lineTo(138, deckY - 34); ctx.lineTo(132, deckY); ctx.lineTo(102, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a72'; ctx.fillRect(94, deckY - 38, 46, 7);
  if (state.log.length > 0) {
    const last = speciesById(state.log[state.log.length - 1].speciesId);
    ctx.save();
    ctx.translate(117, deckY - 40);
    ctx.rotate(-0.7 + Math.sin(state.time * 6) * 0.14);
    ctx.fillStyle = last.fin;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -13); ctx.lineTo(-17, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a8433a';
  ctx.fillRect(150, deckY - 24, 52, 24);
  ctx.fillStyle = '#8c352e'; ctx.fillRect(150, deckY - 24, 52, 8);
  ctx.strokeStyle = '#5d201b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(176, deckY - 24, 11, Math.PI, 6.29); ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(322, deckY - 4 - i * 5, 26 - i * 5, 7, 0, 0, 6.29); ctx.stroke();
  }
  // Dock lantern, brighter as dusk falls (and with the lantern upgrade).
  const glowPower = 0.25 + state.gear.lantern * 0.22 + clamp(state.dayT - 0.6, 0, 0.4);
  const lx = 356, ly = deckY - 96;
  ctx.fillStyle = '#4c3826'; ctx.fillRect(lx - 4, deckY - 92, 8, 92);
  ctx.fillRect(lx - 4, ly - 4, 30, 7);
  const glow = ctx.createRadialGradient(lx + 22, ly + 16, 3, lx + 22, ly + 16, 120);
  glow.addColorStop(0, `rgba(255,214,140,${0.65 * glowPower})`);
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 110, ly - 110, 270, 270);
  ctx.fillStyle = '#33404f'; ctx.fillRect(lx + 12, ly + 2, 20, 28);
  ctx.fillStyle = '#ffd98c'; ctx.fillRect(lx + 16, ly + 7, 12, 18);
  ctx.fillStyle = '#222d3a';
  ctx.beginPath(); ctx.moveTo(lx + 9, ly + 2); ctx.lineTo(lx + 22, ly - 9); ctx.lineTo(lx + 35, ly + 2); ctx.closePath(); ctx.fill();
}

function drawAngler(ctx, state) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const lean = state.mode === 'fight' ? -0.06 - clamp(state.fight.tension / 900, 0, 0.1)
    : state.mode === 'charging' ? 0.05 : 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);
  // Boots and legs.
  ctx.fillStyle = '#3c4a56';
  ctx.fillRect(-15, -58 + bob * 0.3, 13, 58);
  ctx.fillRect(4, -58 + bob * 0.3, 13, 58);
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(-19, -9, 21, 9);
  ctx.fillRect(2, -9, 22, 9);
  // Coat with a warm scarf.
  ctx.fillStyle = '#b85c3a';
  ctx.beginPath();
  ctx.moveTo(-21, -118 + bob);
  ctx.quadraticCurveTo(0, -130 + bob, 21, -118 + bob);
  ctx.lineTo(17, -52 + bob * 0.4);
  ctx.lineTo(-17, -52 + bob * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9c4a2e';
  ctx.fillRect(-17, -66 + bob * 0.5, 34, 7);
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(-15, -124 + bob, 30, 11);
  ctx.fillRect(8, -116 + bob, 9, 24);
  // Head, hair, wide-brim hat.
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(2, -140 + bob, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a3423';
  ctx.beginPath(); ctx.arc(-3, -146 + bob, 14, Math.PI * 0.7, Math.PI * 1.65); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(2, -152 + bob, 27, 7, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -154 + bob, 15, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#8a5a24'; ctx.fillRect(-13, -158 + bob, 30, 6);
  // Eye and a determined little smile.
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(11, -140 + bob, 2.1, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a40'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(10, -132 + bob, 5, 0.3, 1.9); ctx.stroke();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#b85c3a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -108 + bob); ctx.quadraticCurveTo(30, -94, 38, -82); ctx.stroke();
  ctx.strokeStyle = '#a34f31';
  ctx.beginPath(); ctx.moveTo(6, -102 + bob); ctx.quadraticCurveTo(18, -84, 27, -70); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(39, -81, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(28, -69, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawRodAndLine(ctx, state) {
  const tip = rodTip(state);
  const bend = state.mode === 'fight'
    ? clamp(state.fight.tension / 100, 0, 1.3) * 72
    : state.mode === 'charging' ? state.charge * 16 : 6;
  const midX = (ANGLER.handX + tip.x) / 2;
  const midY = (ANGLER.handY + tip.y) / 2 + bend * 0.4;
  const endX = tip.x - bend * 0.35;
  const endY = tip.y + bend * 0.55;

  // Rod blank, guides, reel.
  ctx.strokeStyle = state.gear.rod >= 3 ? '#7a4a8c' : state.gear.rod >= 1 ? '#6e4f33' : '#8a7a4a';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX - 26, ANGLER.handY + 22);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX - 24, ANGLER.handY + 20);
  ctx.quadraticCurveTo(midX, midY - 2, endX, endY - 1);
  ctx.stroke();
  ctx.fillStyle = '#33404f';
  ctx.beginPath(); ctx.arc(ANGLER.handX - 4, ANGLER.handY + 12, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(ANGLER.handX - 4, ANGLER.handY + 12, 4, 0, 6.29); ctx.fill();

  // The line itself: slack curves, taut lines sing straight.
  let target = null;
  let taut = 0.25;
  if (state.mode === 'fight' && state.fight) {
    target = { x: state.fight.fishX - 56, y: Math.min(state.fight.fishY, VIEW.waterY + 6) };
    taut = clamp(state.fight.tension / 85, 0.15, 1);
  } else if (state.bobber) {
    target = { x: state.bobber.x, y: state.bobber.y };
    taut = state.mode === 'casting' ? 0.5 : 0.18;
  } else if (state.mode === 'caught' && state.lastCatch) {
    target = { x: 330, y: 318 };
    taut = 0.7;
  }
  if (target) {
    const sag = (1 - taut) * 90;
    ctx.strokeStyle = taut > 0.75 ? 'rgba(255,236,200,0.95)' : 'rgba(240,248,250,0.8)';
    ctx.lineWidth = taut > 0.75 ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.quadraticCurveTo((endX + target.x) / 2, (endY + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
  }
  return { tipX: endX, tipY: endY };
}

function drawBobberAndBite(ctx, state) {
  const b = state.bobber;
  if (!b || state.mode === 'fight') return;
  const nibbling = state.mode === 'waiting' && state.wait && state.wait.nibbled
    && state.wait.t < state.wait.nibbleAt + 0.5;
  const dip = state.mode === 'bite' ? 13 : nibbling ? 6 : Math.sin(state.time * 2.6) * 2.4;
  const y = (b.landed ? VIEW.waterY : b.y) + (b.landed ? dip : 0);
  ctx.save();
  ctx.translate(b.x, y);
  ctx.rotate(state.mode === 'bite' ? Math.sin(state.time * 30) * 0.3 : Math.sin(state.time * 2.2) * 0.12);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d94f3f';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#33404f';
  ctx.fillRect(-1.6, -24, 3.2, 15);
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.arc(0, -26, 4.4, 0, 6.29); ctx.fill();
  ctx.restore();

  if (state.mode === 'bite') {
    // The bite must read in a single frame: a big bouncing mark + rings.
    const bounce = Math.abs(Math.sin(state.time * 9)) * 12;
    ctx.save();
    ctx.translate(b.x + 30, VIEW.waterY - 74 - bounce);
    ctx.fillStyle = '#ffb340';
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5d3608';
    ctx.font = '900 40px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.beginPath();
    ctx.moveTo(-8, 24); ctx.lineTo(4, 40); ctx.lineTo(10, 22); ctx.closePath();
    ctx.fillStyle = '#ffb340'; ctx.fill();
    ctx.restore();
  }
}

function drawFightFish(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const species = fight.species;
  const size = (0.75 + fight.sizeFactor * 0.75) * (0.7 + species.rarity * 0.16);
  const leaping = fight.fishY < VIEW.waterY + 8;
  const angle = leaping ? -0.5 + fight.leap * 0.9 : Math.sin(fight.phase) * 0.1;
  if (fight.surgeWarn > 0) {
    // Telegraph: a warning ring tightens around the fish before it surges.
    ctx.strokeStyle = 'rgba(255,179,64,0.9)';
    ctx.lineWidth = 3.5;
    const r = 52 + Math.sin(state.time * 16) * 5;
    ctx.beginPath(); ctx.ellipse(fight.fishX, Math.max(fight.fishY, VIEW.waterY + 30), r, r * 0.55, 0, 0, 6.29); ctx.stroke();
  }
  drawFish(ctx, species, fight.fishX, fight.fishY, size, -1, fight.phase * 2.2, { angle });
  if (leaping && state.rng() < 0.5) {
    // spray handled by particles in world; nothing here
  }
}

function drawAimGuide(ctx, state) {
  if (state.mode !== 'aim' && state.mode !== 'charging') return;
  const [bandLo, bandHi] = spotBand(state);
  // The spot's water glows so the player reads where to land.
  const grad = ctx.createLinearGradient(bandLo, 0, bandHi, 0);
  grad.addColorStop(0, 'rgba(255,214,140,0)');
  grad.addColorStop(0.5, 'rgba(255,214,140,0.34)');
  grad.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(bandLo, VIEW.waterY + 2, bandHi - bandLo, 54);
  ctx.strokeStyle = 'rgba(255,224,160,0.85)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.ellipse((bandLo + bandHi) / 2, VIEW.waterY + 8, (bandHi - bandLo) / 2, 13, 0, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);

  if (state.mode === 'charging') {
    // Dotted preview arc to the landing point.
    const tip = rodTip(state);
    const power = clamp(state.charge, 0.04, 1);
    const landX = 330 + power * 700 * (1 + state.gear.rod * 0.09);
    ctx.fillStyle = 'rgba(255,246,220,0.9)';
    for (let i = 1; i <= 14; i++) {
      const t = i / 15;
      const x = lerp(tip.x, landX, t);
      const y = lerp(tip.y, VIEW.waterY, t) - Math.sin(t * Math.PI) * (90 + power * 90);
      ctx.beginPath(); ctx.arc(x, y, 3.4 - t * 1.2, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(landX, VIEW.waterY + 6, 20, 7, 0, 0, 6.29); ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = 1 - p.age / p.life;
    if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,214,120,${a})`;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 4);
      ctx.fillRect(-p.r, -p.r * 0.32, p.r * 2, p.r * 0.64);
      ctx.fillRect(-p.r * 0.32, -p.r, p.r * 0.64, p.r * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(225,246,250,${a * 0.9})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
  }
}

export function renderScene(ctx, state) {
  const pal = paletteAt(state.dayT);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((state.rng() - 0.5) * state.shake * 9, (state.rng() - 0.5) * state.shake * 7);
  }
  drawSky(ctx, state, pal);
  drawLand(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawAimGuide(ctx, state);
  drawDock(ctx, state);
  drawAngler(ctx, state);
  drawRodAndLine(ctx, state);
  drawBobberAndBite(ctx, state);
  drawFightFish(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
}
