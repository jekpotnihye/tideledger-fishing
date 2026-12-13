// The fishing loop: cast, wait, read the bite, fight the fish, count the
// catch, spend the day's worth in the shop, and do it again tomorrow.

import { CAMPAIGN, GEAR, SPECIES, VIEW, speciesById } from './config.js';
import { clamp, range } from './random.js';
import { castLandingX, setMessage, sparkle, splash, spot } from './world.js';
import { sfx } from './audio.js';

export function startRun(state) {
  state.day = 1;
  state.coins = CAMPAIGN.startCoins;
  state.earnedTotal = 0;
  state.gear = { rod: 0, line: 0, bait: 0, lantern: 0 };
  state.allCatches = 0;
  state.totalKg = 0;
  state.bestKg = 0;
  state.won = false;
  startDay(state);
}

export function startDay(state) {
  state.mode = 'aim';
  state.dayT = 0;
  state.log = [];
  state.bobber = null;
  state.wait = null;
  state.bite = null;
  state.fight = null;
  state.lastCatch = null;
  state.charge = 0;
  setMessage(state, `Day ${state.day} — the lake is waking up`, 3);
}

// Which species is sniffing the bait: spot, hour, bait and lantern all count.
export function rollSpecies(state) {
  const { rng } = state;
  const here = spot(state);
  const dayT = state.dayT;
  const lantern = state.gear.lantern;
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(here.id)) return 0;
    let w = Math.pow(0.45, s.rarity - 1) * 100;
    const inHours = dayT >= s.hours[0] && dayT <= s.hours[1];
    // A lantern stretches a species' biting hours toward the whole day.
    const stretch = lantern * 0.16;
    const nearHours = dayT >= s.hours[0] - stretch && dayT <= s.hours[1] + stretch;
    if (inHours) w *= 1.7; else if (nearHours) w *= 0.85; else w *= 0.22;
    if (s.rarity >= 3) w *= 1 + here.rareBonus * 3 + state.gear.bait * 0.45;
    if (s.rarity === 5) w *= 0.22 + state.gear.bait * 0.16 + (dayT < 0.18 ? 0.55 : 0);
    if (s.id === 'boot') w = 5;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function beginCharge(state) {
  if (state.mode !== 'aim') return;
  state.mode = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
}

export function releaseCast(state) {
  if (state.mode !== 'charging') return;
  const power = clamp(state.charge, 0.04, 1);
  const targetX = castLandingX(state, power);
  const startX = 408, startY = 252;
  const flight = 0.85 + power * 0.45;
  state.bobber = {
    x: startX, y: startY,
    vx: (targetX - startX) / flight,
    vy: (VIEW.waterY - startY) / flight - 0.5 * 900 * flight,
    landed: false, landT: 0, power,
  };
  state.mode = 'casting';
  sfx.cast();
}

function landBobber(state) {
  const bobber = state.bobber;
  bobber.landed = true;
  bobber.y = VIEW.waterY;
  splash(state, bobber.x, VIEW.waterY, 14, 0.8);
  sfx.plop();
  const here = spot(state);
  const inSpot = bobber.power >= here.castMin - 0.03 && bobber.power <= here.castMax + 0.03;
  const baitSpeed = 1 + state.gear.bait * 0.28;
  const waitSeconds = range(state.rng, 2.4, 5.2) / (here.biteSpeed * baitSpeed) * (inSpot ? 1 : 1.7);
  state.wait = {
    t: 0,
    biteAt: waitSeconds,
    nibbleAt: waitSeconds * range(state.rng, 0.35, 0.7),
    nibbled: false,
    species: rollSpecies(state),
    inSpot,
  };
  state.mode = 'waiting';
  if (!inSpot) setMessage(state, `That landed outside the ${here.name}…`, 2.2);
}

// Pressing during the wait: a real bite hooks, a nibble scares the fish off.
export function strike(state) {
  if (state.mode === 'bite' && state.bite) {
    hookFish(state, state.bite.species);
    return true;
  }
  if (state.mode === 'waiting') {
    splash(state, state.bobber.x, VIEW.waterY, 10, 0.7);
    sfx.splash(0.7);
    setMessage(state, 'Too soon — you scared it off!', 2.2);
    resetToAim(state);
    return true;
  }
  return false;
}

export function hookFish(state, species) {
  const { rng } = state;
  const kg = range(rng, species.kg[0], species.kg[1]);
  const sizeFactor = (kg - species.kg[0]) / Math.max(0.01, species.kg[1] - species.kg[0]);
  state.fight = {
    species, kg,
    distance: clamp((state.bobber ? state.bobber.x : 800) - 300, 220, 760),
    startDistance: clamp((state.bobber ? state.bobber.x : 800) - 300, 220, 760),
    tension: 34,
    slack: 0,
    fishX: state.bobber ? state.bobber.x : 800,
    fishY: VIEW.waterY + 70,
    surge: 0, // -1 resting .. 1 full surge, telegraphed by surgeWarn
    surgeWarn: 0,
    surgeTimer: range(rng, 1.1, 2.0),
    phase: rng() * 6.28,
    leap: 0,
    sizeFactor,
    strainCooldown: 0,
  };
  state.bite = null;
  state.wait = null;
  state.mode = 'fight';
  splash(state, state.fight.fishX, VIEW.waterY, 22, 1.1);
  sfx.hook(); sfx.splash(1);
  setMessage(state, `Hooked! Hold to reel — ease off when it surges!`, 2.6);
}

export function resetToAim(state) {
  state.mode = 'aim';
  state.bobber = null;
  state.wait = null;
  state.bite = null;
  state.fight = null;
  state.charge = 0;
  state.reelHeld = false;
}

function landCatch(state) {
  const fight = state.fight;
  const species = fight.species;
  const coins = Math.max(1, Math.round(species.coins * (0.65 + fight.sizeFactor * 0.9)));
  const entry = {
    speciesId: species.id, name: species.name,
    kg: Math.round(fight.kg * 100) / 100, coins, rarity: species.rarity,
  };
  state.log.push(entry);
  state.allCatches += 1;
  state.totalKg += entry.kg;
  state.bestKg = Math.max(state.bestKg, entry.kg);
  state.coins += coins;
  state.earnedTotal += coins;
  state.lastCatch = { ...entry, number: state.allCatches, dayNumber: state.log.length };
  state.fight = null;
  state.bobber = null;
  state.mode = 'caught';
  splash(state, 330, VIEW.waterY, 30, 1.3);
  sparkle(state, 330, 300, species.rarity >= 4 ? 34 : 16);
  sfx.caught(species.rarity);
  if (species.id === 'koi') setMessage(state, 'The Aurora Koi! The ledger will remember this.', 4);
}

function loseFish(state, reason) {
  const fight = state.fight;
  if (fight) splash(state, fight.fishX, VIEW.waterY, 18, 1);
  if (reason === 'snap') { sfx.snap(); setMessage(state, 'The line snapped! Too much tension.', 2.8); }
  else { sfx.escape(); setMessage(state, 'It slipped the hook — keep some tension on.', 2.8); }
  state.shake = 0.7;
  resetToAim(state);
}

// One fight tick. Holding reels in and builds tension; the fish surges in
// telegraphed bursts (watch it flash and hear the strain) — release then.
export function updateFight(state, dt) {
  const fight = state.fight;
  if (!fight) return;
  const species = fight.species;
  fight.phase += dt * (3 + species.strength);
  fight.strainCooldown -= dt;

  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    const style = species.fight;
    if (fight.surgeWarn > 0) {
      fight.surge = 1;
      fight.surgeWarn = 0;
      fight.surgeTimer = style === 'thrasher' ? range(state.rng, 0.45, 0.8) : range(state.rng, 0.8, 1.4);
      splash(state, fight.fishX, VIEW.waterY, 12, 0.9);
      if (state.rng() < 0.45) fight.leap = 1;
    } else if (fight.surge > 0) {
      fight.surge = 0;
      fight.surgeTimer = range(state.rng, 1.0, 2.1) / (0.7 + species.strength * 0.4);
    } else {
      fight.surgeWarn = 1;
      fight.surgeTimer = style === 'dasher' ? 0.42 : 0.62;
      if (fight.strainCooldown <= 0) { sfx.strain(); fight.strainCooldown = 0.8; }
    }
  }
  fight.leap = Math.max(0, fight.leap - dt * 1.6);

  const lineCap = 100 + state.gear.line * 16;
  const rodPull = 58 + state.gear.rod * 13;
  if (state.reelHeld) {
    const pull = rodPull * (fight.surge > 0 ? 0.32 : 1);
    fight.distance -= pull * dt;
    fight.tension += (26 + species.strength * 15 + (fight.surge > 0 ? 52 : 0)) * dt;
    fight.slack = Math.max(0, fight.slack - dt * 2);
    if (state.rng() < dt * 9) sfx.reelClick();
  } else {
    fight.tension -= 46 * dt;
    fight.distance += (fight.surge > 0 ? 30 : 7) * species.strength * dt;
    if (fight.tension < 14) fight.slack += dt; else fight.slack = Math.max(0, fight.slack - dt);
  }
  fight.tension = clamp(fight.tension, 0, lineCap + 30);
  fight.distance = clamp(fight.distance, 0, fight.startDistance + 90);

  // The fish swims where the line says: nearer the dock as distance falls.
  const targetX = 318 + fight.distance;
  fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 3.2);
  const dive = species.fight === 'diver' && fight.surge > 0 ? 90 : 0;
  fight.fishY = VIEW.waterY + 54 + Math.sin(fight.phase) * 16 + dive
    - Math.sin(fight.leap * Math.PI) * 195;

  if (fight.tension >= lineCap) { loseFish(state, 'snap'); return; }
  if (fight.slack > 1.5) { loseFish(state, 'escape'); return; }
  if (fight.distance <= 6) landCatch(state);
}

export function updateFishing(state, dt) {
  // The day clock runs whenever the player is on the dock.
  if (['aim', 'charging', 'casting', 'waiting', 'bite', 'fight'].includes(state.mode)) {
    state.dayT += dt / CAMPAIGN.daySeconds;
    if (state.dayT >= 1) { endDay(state); return; }
  }

  if (state.mode === 'charging') {
    state.charge += state.chargeDir * dt * 0.85;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
  }

  if (state.mode === 'casting' && state.bobber) {
    const b = state.bobber;
    b.vy += 900 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= VIEW.waterY && b.vy > 0) landBobber(state);
  }

  if (state.mode === 'waiting' && state.wait) {
    state.wait.t += dt;
    if (!state.wait.nibbled && state.wait.t >= state.wait.nibbleAt) {
      state.wait.nibbled = true;
      splash(state, state.bobber.x, VIEW.waterY, 5, 0.45);
      sfx.nibble();
    }
    if (state.wait.t >= state.wait.biteAt) {
      state.bite = { species: state.wait.species, until: 0.95 };
      state.wait = null;
      state.mode = 'bite';
      splash(state, state.bobber.x, VIEW.waterY, 16, 0.9);
      sfx.bite();
    }
  }

  if (state.mode === 'bite' && state.bite) {
    state.bite.until -= dt;
    if (state.bite.until <= 0) {
      setMessage(state, 'It took the bait and left…', 2.2);
      sfx.escape();
      resetToAim(state);
    }
  }

  if (state.mode === 'fight') updateFight(state, dt);
}

export function dayWorth(state) {
  return state.log.reduce((sum, e) => sum + e.coins, 0);
}

export function endDay(state) {
  state.dayT = 1;
  state.bobber = null; state.wait = null; state.bite = null; state.fight = null;
  if (state.day >= CAMPAIGN.days) {
    state.mode = 'over';
    state.won = state.earnedTotal >= CAMPAIGN.goalCoins;
    if (state.won) sfx.win(); else sfx.dayEnd();
  } else {
    state.shopDay = state.day;
    state.mode = 'shop';
    sfx.dayEnd();
  }
}

export function buyGear(state, gearId) {
  const track = GEAR.find((g) => g.id === gearId);
  if (!track) return false;
  const tier = state.gear[gearId];
  if (tier >= 3) { sfx.denied(); return false; }
  const price = track.prices[tier];
  if (state.coins < price) {
    sfx.denied();
    setMessage(state, `Not enough coins for the ${track.tiers[tier + 1]}`, 2.2);
    return false;
  }
  state.coins -= price;
  state.gear[gearId] = tier + 1;
  sfx.buy();
  setMessage(state, `${track.tiers[tier + 1]} — yours!`, 2.4);
  return true;
}

export function nextDay(state) {
  state.day += 1;
  startDay(state);
}

export { speciesById };
