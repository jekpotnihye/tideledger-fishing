// Interface: the ledger HUD, today's catch log, prompts, meters, and the
// title / caught / shop / game-over panels. Buttons are registered on
// state.buttons each frame so input.js can hit-test clicks.

import { CAMPAIGN, GEAR, RARITY_COLORS, RARITY_NAMES, SPOTS, VIEW, speciesById } from './config.js';
import { clamp } from './random.js';
import { dayWorth } from './fishing.js';
import { drawFish } from './render-fish.js';
import { audioMuted } from './audio.js';

const INK = '#2e2418';
const PAPER = 'rgba(250,243,224,0.94)';
const PAPER_EDGE = '#b08d57';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.94) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,24,32,0.4)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(250,243,224,${alpha})`;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = PAPER_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = 'rgba(176,141,87,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  const hover = state.hoverButton === id;
  const disabled = opts.disabled;
  state.buttons.push({ id, x, y, w, h, disabled: !!disabled });
  roundRect(ctx, x, y, w, h, 11);
  ctx.fillStyle = disabled ? 'rgba(160,148,128,0.55)'
    : opts.primary ? (hover ? '#e08a3c' : '#cf7430')
    : hover ? '#f3e3bc' : 'rgba(255,250,236,0.95)';
  ctx.fill();
  ctx.strokeStyle = disabled ? '#9a8c72' : opts.primary ? '#8a4d16' : PAPER_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#6e6250' : opts.primary ? '#fff6e2' : INK;
  ctx.font = `${opts.bold === false ? 600 : 800} ${opts.fontSize || 19}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function coinIcon(ctx, x, y, r = 10) {
  ctx.save();
  ctx.fillStyle = '#f2b63c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5f10';
  ctx.font = `900 ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
  ctx.restore();
}

function drawHud(ctx, state) {
  panel(ctx, 14, 12, 700, 58, 0.92);
  ctx.textBaseline = 'middle';
  // Day + sun clock
  ctx.fillStyle = INK;
  ctx.font = '800 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${state.day} of ${CAMPAIGN.days}`, 32, 34);
  const clockX = 178, clockW = 150;
  roundRect(ctx, clockX, 26, clockW, 14, 7);
  const skyGrad = ctx.createLinearGradient(clockX, 0, clockX + clockW, 0);
  skyGrad.addColorStop(0, '#f2a56b'); skyGrad.addColorStop(0.5, '#9fd4ec'); skyGrad.addColorStop(1, '#e87a5a');
  ctx.fillStyle = skyGrad; ctx.fill();
  ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 1.4; ctx.stroke();
  const sunPx = clockX + state.dayT * clockW;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunPx, 33, 9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c98a2b'; ctx.stroke();
  ctx.fillStyle = '#6e5a3a';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText(state.dayT < 0.16 ? 'dawn — rare fish!' : state.dayT > 0.82 ? 'dusk — last casts!' : 'the lake is awake', clockX, 56);
  // Coins + goal
  coinIcon(ctx, 366, 32, 11);
  ctx.fillStyle = INK;
  ctx.font = '800 23px Georgia, serif';
  ctx.fillText(`${state.coins}`, 384, 33);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#6e5a3a';
  ctx.fillText(`earned ${state.earnedTotal} / ${CAMPAIGN.goalCoins} goal`, 356, 56);
  const goalT = clamp(state.earnedTotal / CAMPAIGN.goalCoins, 0, 1);
  roundRect(ctx, 356, 60, 150, 6, 3);
  ctx.fillStyle = 'rgba(120,96,60,0.3)'; ctx.fill();
  roundRect(ctx, 356, 60, 150 * goalT, 6, 3);
  ctx.fillStyle = '#d99a2b'; ctx.fill();
  // Counted catches
  ctx.fillStyle = INK;
  ctx.font = '800 22px Georgia, serif';
  ctx.fillText(`🐟 ${state.allCatches} caught`, 528, 33);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#6e5a3a';
  ctx.fillText(`${state.totalKg.toFixed(1)} kg total · best ${state.bestKg.toFixed(1)} kg`, 528, 56);

  // Mute / fullscreen chips
  button(ctx, state, 'mute', VIEW.w - 118, 12, 50, 40, audioMuted() ? '🔇' : '🔊', { fontSize: 19 });
  button(ctx, state, 'fullscreen', VIEW.w - 60, 12, 50, 40, '⛶', { fontSize: 20 });
}

function drawLedger(ctx, state) {
  const x = VIEW.w - 292, y = 64, w = 278;
  const rows = Math.min(state.log.length, 6);
  const h = 140 + rows * 27;
  panel(ctx, x, y, w, h, 0.93);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText(`📖 Tideledger — Day ${state.day}`, x + 16, y + 26);
  ctx.strokeStyle = 'rgba(176,141,87,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 44); ctx.lineTo(x + w - 14, y + 44); ctx.stroke();
  if (state.log.length === 0) {
    ctx.fillStyle = '#7a6a4e';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('No catches yet today.', x + 16, y + 68);
    ctx.fillText('The page is waiting…', x + 16, y + 92);
  } else {
    const shown = state.log.slice(-6);
    shown.forEach((entry, i) => {
      const ry = y + 64 + i * 27;
      const species = speciesById(entry.speciesId);
      drawFish(ctx, species, x + 48, ry, 0.3, 1, state.time * 3 + i);
      ctx.fillStyle = RARITY_COLORS[entry.rarity];
      ctx.font = '900 14px Georgia, serif';
      ctx.fillText('★'.repeat(entry.rarity), x + 74, ry - 8);
      ctx.fillStyle = INK;
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(entry.name, x + 74, ry + 8);
      ctx.textAlign = 'right';
      ctx.font = '600 14px Georgia, serif';
      ctx.fillStyle = '#6e5a3a';
      ctx.fillText(`${entry.kg.toFixed(2)} kg`, x + w - 62, ry + 8);
      coinIcon(ctx, x + w - 44, ry + 7, 8);
      ctx.fillStyle = INK;
      ctx.font = '800 16px Georgia, serif';
      ctx.fillText(`${entry.coins}`, x + w - 14, ry + 8);
      ctx.textAlign = 'left';
    });
  }
  const footY = y + h - 46;
  ctx.strokeStyle = 'rgba(176,141,87,0.55)';
  ctx.beginPath(); ctx.moveTo(x + 14, footY - 16); ctx.lineTo(x + w - 14, footY - 16); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText(`Today's worth:`, x + 16, footY + 2);
  coinIcon(ctx, x + w - 76, footY + 1, 9);
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText(`${dayWorth(state)}`, x + w - 60, footY + 2);
  ctx.font = '600 14px Georgia, serif';
  ctx.fillStyle = '#6e5a3a';
  ctx.fillText(`${state.log.length} catches counted today`, x + 16, footY + 24);
}

function drawSpotTabs(ctx, state) {
  if (!['aim', 'charging'].includes(state.mode)) return;
  const y = VIEW.h - 96;
  SPOTS.forEach((s, i) => {
    const x = 330 + i * 212;
    const active = state.spotIndex === i;
    state.buttons.push({ id: `spot-${i}`, x, y, w: 200, h: 52 });
    roundRect(ctx, x, y, 200, 52, 12);
    ctx.fillStyle = active ? 'rgba(255,224,160,0.96)' : 'rgba(250,243,224,0.78)';
    ctx.fill();
    ctx.strokeStyle = active ? '#c98a2b' : PAPER_EDGE;
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 17px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${s.key} · ${s.name}`, x + 100, y + 17);
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillStyle = '#6e5a3a';
    ctx.fillText(s.blurb, x + 100, y + 37);
  });
}

function promptText(state) {
  switch (state.mode) {
    case 'aim': return 'Move mouse / ← → to aim · HOLD Space or mouse to charge the cast';
    case 'charging': return 'Release to cast — land inside the glowing spot!';
    case 'casting': return 'Away it goes…';
    case 'waiting': return 'Watch the bobber… a nibble is a lie, the ! is the truth';
    case 'bite': return 'NOW! Press Space / click to strike!';
    case 'fight': return state.fight && state.fight.surgeWarn > 0
      ? 'It is about to surge — RELEASE!'
      : 'HOLD Space / mouse to reel · release when it surges';
    default: return '';
  }
}

function drawPromptAndMeters(ctx, state) {
  const text = promptText(state);
  if (text) {
    ctx.font = '800 21px Georgia, serif';
    const w = ctx.measureText(text).width + 44;
    const x = (VIEW.w - w) / 2, y = VIEW.h - 40;
    roundRect(ctx, x, y, w, 34, 17);
    ctx.fillStyle = state.mode === 'bite' ? 'rgba(255,179,64,0.95)' : 'rgba(24,38,48,0.78)';
    ctx.fill();
    ctx.fillStyle = state.mode === 'bite' ? '#5d3608' : '#f7ecd2';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, VIEW.w / 2, y + 18);
  }
  if (state.messageT > 0 && state.message) {
    ctx.font = 'italic 700 20px Georgia, serif';
    const w = ctx.measureText(state.message).width + 40;
    roundRect(ctx, (VIEW.w - w) / 2, 84, w, 36, 18);
    ctx.fillStyle = 'rgba(250,243,224,0.92)';
    ctx.fill();
    ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.message, VIEW.w / 2, 103);
  }

  if (state.mode === 'charging') {
    const x = 440, y = VIEW.h - 150, w = 400, h = 26;
    panel(ctx, x - 14, y - 34, w + 28, 76, 0.92);
    ctx.fillStyle = INK;
    ctx.font = '800 16px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('CAST POWER', x, y - 16);
    roundRect(ctx, x, y, w, h, 13);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.6, '#ffb340'); grad.addColorStop(1, '#e86a4a');
    ctx.fillStyle = 'rgba(90,70,40,0.25)'; ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, h, 13); ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * state.charge, h);
    ctx.restore();
    // Spot band marker on the power bar.
    const s = SPOTS[state.spotIndex];
    ctx.fillStyle = 'rgba(46,36,24,0.85)';
    ctx.fillRect(x + w * s.castMin, y - 5, 3, h + 10);
    ctx.fillRect(x + w * s.castMax, y - 5, 3, h + 10);
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, x + w * (s.castMin + s.castMax) / 2, y + h + 14);
  }

  if (state.mode === 'fight' && state.fight) {
    const fight = state.fight;
    const x = 390, y = VIEW.h - 118, w = 500;
    panel(ctx, x - 16, y - 40, w + 32, 98, 0.94);
    ctx.fillStyle = INK;
    ctx.font = '800 18px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`🎣 ${fight.species.name} — ${fight.kg.toFixed(2)} kg`, x, y - 20);
    ctx.textAlign = 'right';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillStyle = '#6e5a3a';
    ctx.fillText(`${Math.max(0, fight.distance / 10).toFixed(0)} m out`, x + w, y - 20);
    // Tension bar with safe / danger zones.
    const cap = 100 + state.gear.line * 16;
    const t = clamp(fight.tension / cap, 0, 1);
    roundRect(ctx, x, y, w, 24, 12);
    ctx.fillStyle = 'rgba(90,70,40,0.25)'; ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, 24, 12); ctx.clip();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5aa7e8'); grad.addColorStop(0.45, '#7fc97f');
    grad.addColorStop(0.75, '#ffb340'); grad.addColorStop(1, '#e84a3a');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * t, 24);
    ctx.restore();
    ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 1.6;
    roundRect(ctx, x, y, w, 24, 12); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(t > 0.82 ? '⚠ LINE TENSION — RELEASE!' : t < 0.16 ? '⚠ TOO SLACK — REEL!' : 'LINE TENSION', x + w / 2, y + 13);
    // Distance-to-dock bar.
    const dT = 1 - clamp(fight.distance / fight.startDistance, 0, 1);
    roundRect(ctx, x, y + 34, w, 12, 6);
    ctx.fillStyle = 'rgba(90,70,40,0.25)'; ctx.fill();
    roundRect(ctx, x, y + 34, w * dT, 12, 6);
    ctx.fillStyle = '#3d8fa8'; ctx.fill();
    ctx.fillStyle = '#6e5a3a';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText('reeling it in…', x + w / 2, y + 54);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(18,32,46,0.34)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 330, y = 92, w = 620, h = 500;
  panel(ctx, x, y, w, h, 0.96);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('· A FISHING LEDGER IN FIVE DAYS ·', VIEW.w / 2, y + 42);
  ctx.fillStyle = INK;
  ctx.font = '900 76px Georgia, serif';
  ctx.fillText('Tideledger', VIEW.w / 2, y + 102);
  const koi = speciesById('koi');
  drawFish(ctx, koi, VIEW.w / 2, y + 182, 1.5, 1, state.time * 3);
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillStyle = '#5d4c32';
  ctx.fillText(`Earn ${CAMPAIGN.goalCoins} coins in ${CAMPAIGN.days} days to buy the dock.`, VIEW.w / 2, y + 248);
  ctx.fillText('Cast into the right spot, read the bite, fight the surge.', VIEW.w / 2, y + 276);
  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = INK;
  const lines = [
    '🖱 Mouse aims · HOLD Space/click charges, release casts',
    '🎣 Strike on the ! — nibbles are lies',
    '🧵 Hold to reel, release when the fish surges',
    '1/2/3 choose spot · M mute · F fullscreen',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 318 + i * 30));
  button(ctx, state, 'start', VIEW.w / 2 - 140, y + h - 78, 280, 56, '▶  Start Day 1', { primary: true, fontSize: 23 });
}

function drawCaught(ctx, state) {
  const caught = state.lastCatch;
  if (!caught) return;
  const species = speciesById(caught.speciesId);
  ctx.fillStyle = 'rgba(18,32,46,0.3)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 390, y = 108, w = 500, h = 470;
  panel(ctx, x, y, w, h, 0.97);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = RARITY_COLORS[caught.rarity];
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(`${'★'.repeat(caught.rarity)}  ${RARITY_NAMES[caught.rarity].toUpperCase()}  ${'★'.repeat(caught.rarity)}`, VIEW.w / 2, y + 40);
  // The fish, big and dripping, on a painted oval.
  ctx.fillStyle = 'rgba(120,190,205,0.35)';
  ctx.beginPath(); ctx.ellipse(VIEW.w / 2, y + 168, 196, 92, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(90,160,180,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  const flop = Math.sin(state.time * 5) * 0.07;
  drawFish(ctx, species, VIEW.w / 2, y + 168, 2.35, 1, state.time * 4, { angle: flop });
  ctx.fillStyle = INK;
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(caught.name, VIEW.w / 2, y + 292);
  ctx.font = '700 24px Georgia, serif';
  ctx.fillStyle = '#5d4c32';
  ctx.fillText(`${caught.kg.toFixed(2)} kg`, VIEW.w / 2 - 92, y + 336);
  coinIcon(ctx, VIEW.w / 2 + 34, y + 335, 13);
  ctx.fillStyle = INK;
  ctx.font = '900 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`+${caught.coins}`, VIEW.w / 2 + 54, y + 337);
  ctx.textAlign = 'center';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = '#3d7a52';
  ctx.fillText(`✓ Counted — catch #${caught.number} · ${caught.dayNumber} today · ledger updated`, VIEW.w / 2, y + 376);
  button(ctx, state, 'continue', VIEW.w / 2 - 130, y + h - 70, 260, 52, 'Keep fishing →', { primary: true, fontSize: 21 });
}

const GEAR_ICONS = { rod: '🎣', line: '🧵', bait: '🪱', lantern: '🏮' };

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(14,24,38,0.52)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 120, y = 58, w = 1040, h = 604;
  panel(ctx, x, y, w, h, 0.97);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText(`🌇 Day ${state.shopDay} is done — the ledger & the shop`, x + 36, y + 48);
  // Left: the day's log, itemised.
  const logX = x + 36, logY = y + 92, logW = 430;
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(`📖 Today's catch log (${state.log.length} counted)`, logX, logY);
  if (state.log.length === 0) {
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillStyle = '#7a6a4e';
    ctx.fillText('An empty page. The fish send their regards.', logX, logY + 44);
  }
  state.log.slice(0, 9).forEach((entry, i) => {
    const ry = logY + 40 + i * 40;
    const species = speciesById(entry.speciesId);
    drawFish(ctx, species, logX + 36, ry, 0.42, 1, state.time * 3 + i * 2);
    ctx.fillStyle = INK;
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(entry.name, logX + 78, ry - 8);
    ctx.fillStyle = RARITY_COLORS[entry.rarity];
    ctx.font = '900 13px Georgia, serif';
    ctx.fillText('★'.repeat(entry.rarity), logX + 78, ry + 12);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6e5a3a';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, logX + logW - 70, ry);
    coinIcon(ctx, logX + logW - 48, ry, 9);
    ctx.fillStyle = INK;
    ctx.font = '800 18px Georgia, serif';
    ctx.fillText(`${entry.coins}`, logX + logW - 8, ry);
    ctx.textAlign = 'left';
  });
  if (state.log.length > 9) {
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = '#7a6a4e';
    ctx.fillText(`…and ${state.log.length - 9} more in the book`, logX, logY + 40 + 9 * 40);
  }
  const worthY = y + h - 118;
  ctx.strokeStyle = 'rgba(176,141,87,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(logX, worthY - 24); ctx.lineTo(logX + logW, worthY - 24); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(`Day ${state.shopDay} was worth`, logX, worthY);
  coinIcon(ctx, logX + logW - 92, worthY, 12);
  ctx.font = '900 28px Georgia, serif';
  ctx.fillText(`${dayWorth(state)}`, logX + logW - 72, worthY + 1);
  ctx.font = '600 16px Georgia, serif';
  ctx.fillStyle = '#6e5a3a';
  ctx.fillText(`Earned so far ${state.earnedTotal} / ${CAMPAIGN.goalCoins} · ${CAMPAIGN.days - state.shopDay} day(s) left`, logX, worthY + 34);

  // Right: gear for tomorrow.
  const shopX = x + 520, shopW = 484;
  ctx.fillStyle = INK;
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('🛒 Dockside shop — gear for tomorrow', shopX, logY);
  coinIcon(ctx, shopX + shopW - 96, logY, 11);
  ctx.font = '900 23px Georgia, serif';
  ctx.fillText(`${state.coins}`, shopX + shopW - 78, logY + 1);
  GEAR.forEach((track, i) => {
    ctx.textAlign = 'left';
    const gy = logY + 28 + i * 92;
    const tier = state.gear[track.id];
    roundRect(ctx, shopX, gy, shopW, 82, 12);
    ctx.fillStyle = 'rgba(255,250,236,0.85)';
    ctx.fill();
    ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = '30px Georgia, serif';
    ctx.fillText(GEAR_ICONS[track.id], shopX + 16, gy + 42);
    ctx.fillStyle = INK;
    ctx.font = '800 19px Georgia, serif';
    ctx.fillText(track.tiers[tier], shopX + 80, gy + 26);
    ctx.font = '600 14px Georgia, serif';
    ctx.fillStyle = '#8a6a3a';
    ctx.fillText('●'.repeat(tier) + '○'.repeat(3 - tier) + `  ${track.name}`, shopX + 80, gy + 48);
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillStyle = '#6e5a3a';
    ctx.fillText(tier >= 3 ? 'The finest there is.' : `Next: ${track.tiers[tier + 1]} — ${track.blurbs[tier]}`, shopX + 80, gy + 68);
    if (tier < 3) {
      const price = track.prices[tier];
      button(ctx, state, `buy-${track.id}`, shopX + shopW - 128, gy + 18, 112, 46,
        `Buy ¢${price}`, { disabled: state.coins < price, fontSize: 18 });
    } else {
      ctx.fillStyle = '#3d7a52';
      ctx.font = '800 16px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('MAX ★', shopX + shopW - 18, gy + 42);
      ctx.textAlign = 'left';
    }
  });
  button(ctx, state, 'next-day', shopX, y + h - 84, shopW, 56,
    `Sleep — start Day ${state.shopDay + 1} at dawn →`, { primary: true, fontSize: 22 });
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(14,24,38,0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 340, y = 110, w = 600, h = 480;
  panel(ctx, x, y, w, h, 0.97);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '64px Georgia, serif';
  ctx.fillText(state.won ? '🏆' : '🌧', VIEW.w / 2, y + 76);
  ctx.fillStyle = INK;
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(state.won ? 'The dock is yours!' : 'The ledger falls short', VIEW.w / 2, y + 148);
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillStyle = '#5d4c32';
  ctx.fillText(state.won
    ? 'Five dawns, one full ledger. The lake approves.'
    : `You needed ${CAMPAIGN.goalCoins} coins. The fish keep the dock — this time.`, VIEW.w / 2, y + 192);
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = INK;
  const stats = [
    `Earned: ${state.earnedTotal} / ${CAMPAIGN.goalCoins} coins`,
    `Catches counted: ${state.allCatches} · ${state.totalKg.toFixed(1)} kg`,
    `Heaviest fish: ${state.bestKg.toFixed(2)} kg`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 248 + i * 38));
  drawFish(ctx, speciesById(state.won ? 'koi' : 'perch'), VIEW.w / 2, y + 368, 1.0, 1, state.time * 3);
  button(ctx, state, 'restart', VIEW.w / 2 - 140, y + h - 72, 280, 54, '↻  Fish again', { primary: true, fontSize: 22 });
}

export function renderUi(ctx, state) {
  state.buttons = [];
  if (state.mode === 'title') { drawTitle(ctx, state); return; }
  drawHud(ctx, state);
  if (state.mode !== 'shop' && state.mode !== 'over') drawLedger(ctx, state);
  drawSpotTabs(ctx, state);
  drawPromptAndMeters(ctx, state);
  if (state.mode === 'caught') drawCaught(ctx, state);
  if (state.mode === 'shop') drawShop(ctx, state);
  if (state.mode === 'over') drawGameOver(ctx, state);
}
