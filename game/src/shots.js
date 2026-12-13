// Screenshot presets (?shot=...): each stages a real moment of the game
// through the game's own state, so the screenshots are honest renders.

import { VIEW, speciesById } from './config.js';
import { startDay } from './fishing.js';

function seedLog(state, entries) {
  state.log = entries;
  state.allCatches = entries.length + 3;
  state.totalKg = entries.reduce((s, e) => s + e.kg, 0) + 2.4;
  state.bestKg = Math.max(...entries.map((e) => e.kg));
  state.coins = 148;
  state.earnedTotal = 312;
}

const MORNING_LOG = [
  { speciesId: 'perch', name: 'Sun Perch', kg: 0.72, coins: 11, rarity: 1 },
  { speciesId: 'pike', name: 'Reed Pike', kg: 1.94, coins: 27, rarity: 2 },
  { speciesId: 'trout', name: 'Ember Trout', kg: 2.41, coins: 48, rarity: 3 },
  { speciesId: 'carp', name: 'Crown Carp', kg: 4.86, coins: 92, rarity: 4 },
];

export function applyShotPreset(state, shot) {
  if (!shot) return false;
  startDay(state);
  state.day = 2;
  state.messageT = 0;
  if (shot === 'fight') {
    // Cover: a Crown Carp leaping on a taut line, ledger counting the day.
    state.dayT = 0.14;
    seedLog(state, MORNING_LOG);
    state.gear = { rod: 1, line: 1, bait: 1, lantern: 1 };
    state.spotIndex = 2;
    state.mode = 'fight';
    state.bobber = { x: 872, y: VIEW.waterY, landed: true, power: 0.8 };
    state.fight = {
      species: speciesById('carp'), kg: 5.62,
      distance: 430, startDistance: 640, tension: 52, slack: 0,
      fishX: 748, fishY: VIEW.waterY - 58,
      surge: 0, surgeWarn: 1, surgeTimer: 99, phase: 1.2, leap: 0.72,
      sizeFactor: 0.72, strainCooldown: 9,
    };
    state.reelHeld = true;
    return true;
  }
  if (shot === 'cast') {
    // Bobber soaking in the Reed Beds, fish shadows closing in below.
    state.dayT = 0.3;
    seedLog(state, MORNING_LOG.slice(0, 2));
    state.spotIndex = 1;
    state.mode = 'waiting';
    state.bobber = { x: 742, y: VIEW.waterY, landed: true, power: 0.58 };
    state.wait = { t: 1.2, biteAt: 99, nibbleAt: 98, nibbled: false, species: speciesById('pike'), inSpot: true };
    // Gather a few ambient fish under the bobber.
    state.fish.slice(0, 5).forEach((fish, i) => {
      fish.x = 640 + i * 62;
      fish.y = VIEW.waterY + 66 + (i % 3) * 44;
      fish.dir = i % 2 ? -1 : 1;
      fish.depth = 0.85;
      fish.size = 0.95;
    });
    return true;
  }
  if (shot === 'caught') {
    // The counted catch: an Aurora Koi card over the dawn lake.
    state.dayT = 0.08;
    seedLog(state, [...MORNING_LOG,
      { speciesId: 'koi', name: 'Aurora Koi', kg: 2.87, coins: 318, rarity: 5 }]);
    state.mode = 'caught';
    state.lastCatch = { speciesId: 'koi', name: 'Aurora Koi', kg: 2.87, coins: 318, rarity: 5, number: 8, dayNumber: 5 };
    return true;
  }
  if (shot === 'shop') {
    // Dusk: the day's log itemised beside the dockside shop.
    state.dayT = 1;
    state.shopDay = 2;
    seedLog(state, [...MORNING_LOG,
      { speciesId: 'eel', name: 'Glass Eel', kg: 1.12, coins: 38, rarity: 3 },
      { speciesId: 'catfish', name: 'Moon Catfish', kg: 3.94, coins: 64, rarity: 3 }]);
    state.gear = { rod: 1, line: 0, bait: 1, lantern: 0 };
    state.mode = 'shop';
    return true;
  }
  return false;
}
