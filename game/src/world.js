// Game state and the living lake: ambient fish, birds, ripples, particles.

import { CAMPAIGN, SPOTS, SPECIES, VIEW } from './config.js';
import { clamp, makeRng, range } from './random.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    mode: 'title', // title | aim | charging | casting | waiting | bite | fight | caught | shop | over
    time: 0,
    day: 1,
    dayT: 0, // 0 dawn .. 1 dusk
    coins: CAMPAIGN.startCoins,
    earnedTotal: 0,
    gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
    spotIndex: 1,
    aimAngle: -0.72, // radians from horizontal, up is negative
    charge: 0,
    chargeDir: 1,
    bobber: null, // {x,y,vx,vy,landed,landT}
    wait: null, // {biteAt, nibbleAt, fishId}
    bite: null, // {until, species}
    fight: null, // see fishing.js hookFish
    lastCatch: null,
    log: [], // today's catches {speciesId,name,kg,coins,rarity}
    allCatches: 0,
    totalKg: 0,
    bestKg: 0,
    message: '',
    messageT: 0,
    fish: [],
    birds: [],
    particles: [],
    ripples: [],
    clouds: [],
    stars: [],
    won: false,
    shopDay: 1,
    hoverButton: null,
    buttons: [],
    reelHeld: false,
    shake: 0,
    birdTimer: 4,
  };
  seedLake(state);
  return state;
}

export function spot(state) { return SPOTS[state.spotIndex]; }

// Where a cast of the given power (0..1) lands, in world x.
export function castLandingX(state, power) {
  const rodBonus = 1 + state.gear.rod * 0.09;
  return 330 + power * 700 * rodBonus;
}

// The x band the chosen spot covers, for the aim guide.
export function spotBand(state) {
  const s = spot(state);
  return [castLandingX(state, s.castMin), castLandingX(state, s.castMax)];
}

function seedLake(state) {
  const { rng } = state;
  for (let i = 0; i < 14; i++) state.fish.push(spawnAmbientFish(state, true));
  for (let i = 0; i < 7; i++) {
    state.clouds.push({ x: rng() * VIEW.w, y: range(rng, 30, 170), s: range(rng, 0.6, 1.6), v: range(rng, 2, 6) });
  }
  for (let i = 0; i < 70; i++) {
    state.stars.push({ x: rng() * VIEW.w, y: rng() * 240, r: range(rng, 0.6, 1.8), tw: rng() * 6.28 });
  }
}

export function spawnAmbientFish(state, anywhere = false) {
  const { rng } = state;
  const pool = SPECIES.filter((s) => s.shape !== 'boot');
  const species = pool[Math.floor(rng() * pool.length)];
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    speciesId: species.id,
    x: anywhere ? range(rng, 60, VIEW.w - 40) : (dir > 0 ? -60 : VIEW.w + 60),
    y: range(rng, VIEW.waterY + 46, VIEW.h - 46),
    dir,
    speed: range(rng, 14, 42) * (species.rarity >= 4 ? 0.7 : 1),
    size: range(rng, 0.45, 0.92) * (0.7 + species.rarity * 0.14),
    phase: rng() * 6.28,
    depth: rng(),
    interested: 0,
  };
}

export function splash(state, x, y, count = 16, power = 1) {
  const { rng } = state;
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: range(rng, -70, 70) * power,
      vy: range(rng, -190, -40) * power,
      life: range(rng, 0.35, 0.8), age: 0,
      r: range(rng, 1.4, 3.6),
      kind: 'drop',
    });
  }
  state.ripples.push({ x, y: VIEW.waterY + 4, r: 6, age: 0, life: 1.4 });
}

export function sparkle(state, x, y, count = 18) {
  const { rng } = state;
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + range(rng, -50, 50), y: y + range(rng, -30, 30),
      vx: range(rng, -16, 16), vy: range(rng, -42, -8),
      life: range(rng, 0.6, 1.3), age: 0,
      r: range(rng, 1.6, 3.4), kind: 'spark',
    });
  }
}

export function setMessage(state, text, seconds = 2.6) {
  state.message = text;
  state.messageT = seconds;
}

// Advance everything that lives whether or not the player is acting.
export function updateWorld(state, dt) {
  const { rng } = state;
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  state.shake = Math.max(0, state.shake - dt * 2.2);

  for (const cloud of state.clouds) {
    cloud.x += cloud.v * dt;
    if (cloud.x > VIEW.w + 180) { cloud.x = -180; cloud.y = range(rng, 30, 170); }
  }

  // Ambient fish cruise; when a bobber is soaking, nearby fish drift to it.
  const bobber = state.bobber && state.bobber.landed ? state.bobber : null;
  for (const fish of state.fish) {
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    let vx = fish.dir * fish.speed;
    if (bobber && Math.abs(fish.x - bobber.x) < 300 && state.mode === 'waiting') {
      const want = Math.sign(bobber.x - fish.x) || fish.dir;
      vx = want * fish.speed * 0.85;
      fish.dir = want;
      fish.y += clamp((VIEW.waterY + 62) - fish.y, -1, 1) * 14 * dt;
      fish.interested = Math.min(1, fish.interested + dt);
    } else {
      fish.y += Math.sin(fish.phase * 0.7) * 5 * dt;
      fish.interested = Math.max(0, fish.interested - dt);
    }
    fish.x += vx * dt;
    fish.y = clamp(fish.y, VIEW.waterY + 34, VIEW.h - 30);
    if (fish.x < -90 || fish.x > VIEW.w + 90) {
      Object.assign(fish, spawnAmbientFish(state));
    }
  }

  state.birdTimer -= dt;
  if (state.birdTimer <= 0) {
    state.birdTimer = range(rng, 5, 11);
    const dir = rng() < 0.5 ? 1 : -1;
    state.birds.push({
      x: dir > 0 ? -30 : VIEW.w + 30, y: range(rng, 60, 190),
      dir, speed: range(rng, 42, 70), phase: rng() * 6.28,
    });
    if (state.onBird) state.onBird();
  }
  for (const bird of state.birds) { bird.x += bird.dir * bird.speed * dt; bird.phase += dt * 9; }
  state.birds = state.birds.filter((b) => b.x > -60 && b.x < VIEW.w + 60);

  for (const p of state.particles) {
    p.age += dt;
    if (p.kind === 'drop') p.vy += 620 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life && p.y < VIEW.h + 10);

  for (const r of state.ripples) { r.age += dt; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  if (bobber && rng() < dt * 1.6) {
    state.ripples.push({ x: bobber.x, y: VIEW.waterY + 4, r: 4, age: 0, life: 1.2 });
  }
}
