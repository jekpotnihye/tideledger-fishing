// Tideledger tuning: species, spots, gear and the shape of a fishing day.
// Everything the balance of the game depends on lives here so the other
// modules can stay about behaviour, not numbers.

export const VIEW = { w: 1280, h: 720, waterY: 470, dockY: 452 };

export const CAMPAIGN = {
  days: 5,
  daySeconds: 135,
  goalCoins: 600,
  startCoins: 25,
};

// Three places to cast from the same dock. Depth and cover decide which
// species cruise past; the deep channel is far, so it needs a strong cast.
export const SPOTS = [
  {
    id: 'shallows', name: 'Sunny Shallows', key: '1',
    blurb: 'Warm sand, quick small fish',
    castMin: 0.05, castMax: 0.45, depth: 0.35, biteSpeed: 1.25, rareBonus: 0,
  },
  {
    id: 'reeds', name: 'Reed Beds', key: '2',
    blurb: 'Cover for pike and eels',
    castMin: 0.35, castMax: 0.75, depth: 0.6, biteSpeed: 1.0, rareBonus: 0.06,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    blurb: 'Cold dark water, heavy fish',
    castMin: 0.65, castMax: 1.0, depth: 1.0, biteSpeed: 0.8, rareBonus: 0.14,
  },
];

// rarity: 1 common .. 5 legendary. fight: how the fish behaves on the line.
// spots: which spot ids it visits. hours: [from,to] in day fraction where it
// bites most (dawn and dusk are kind to rare fish).
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 1, kg: [0.08, 0.3], coins: 4,
    spots: ['shallows', 'reeds'], hours: [0, 1], fight: 'steady', strength: 0.35,
    body: '#b8c7c9', belly: '#eef3ec', fin: '#7d979c', mark: '#5d7a80', shape: 'slim' },
  { id: 'perch', name: 'Sun Perch', rarity: 1, kg: [0.3, 0.9], coins: 9,
    spots: ['shallows', 'reeds'], hours: [0.1, 0.9], fight: 'steady', strength: 0.5,
    body: '#e8a33d', belly: '#f7dd9a', fin: '#c46a2b', mark: '#8a4b1f', shape: 'round' },
  { id: 'dace', name: 'Copper Dace', rarity: 2, kg: [0.4, 1.1], coins: 14,
    spots: ['shallows', 'channel'], hours: [0, 0.5], fight: 'dasher', strength: 0.6,
    body: '#c97b4a', belly: '#f2d3ac', fin: '#9c5530', mark: '#6e3a1e', shape: 'slim' },
  { id: 'pike', name: 'Reed Pike', rarity: 2, kg: [0.8, 2.6], coins: 24,
    spots: ['reeds'], hours: [0.15, 0.85], fight: 'dasher', strength: 0.85,
    body: '#5f7d4f', belly: '#d8e2b8', fin: '#415c36', mark: '#2e4426', shape: 'long' },
  { id: 'eel', name: 'Glass Eel', rarity: 3, kg: [0.5, 1.6], coins: 34,
    spots: ['reeds', 'channel'], hours: [0.55, 1], fight: 'thrasher', strength: 0.8,
    body: '#9fd8d2', belly: '#e6fbf4', fin: '#5aa79f', mark: '#2f6f6a', shape: 'eel' },
  { id: 'trout', name: 'Ember Trout', rarity: 3, kg: [0.9, 3.2], coins: 42,
    spots: ['channel', 'reeds'], hours: [0, 0.35], fight: 'dasher', strength: 1.0,
    body: '#b85c48', belly: '#f4cfa4', fin: '#7e3a2c', mark: '#54241a', shape: 'round' },
  { id: 'catfish', name: 'Moon Catfish', rarity: 3, kg: [1.8, 5.5], coins: 55,
    spots: ['channel'], hours: [0.6, 1], fight: 'diver', strength: 1.15,
    body: '#4a5570', belly: '#aeb8cc', fin: '#333d55', mark: '#232b3e', shape: 'catfish' },
  { id: 'carp', name: 'Crown Carp', rarity: 4, kg: [2.5, 7.5], coins: 85,
    spots: ['reeds', 'channel'], hours: [0.2, 0.8], fight: 'diver', strength: 1.3,
    body: '#d9a441', belly: '#f7e3ae', fin: '#a8742a', mark: '#7a521a', shape: 'round' },
  { id: 'sturgeon', name: 'Velvet Sturgeon', rarity: 4, kg: [4, 11], coins: 120,
    spots: ['channel'], hours: [0.35, 1], fight: 'thrasher', strength: 1.5,
    body: '#6b5a78', belly: '#c9bcd4', fin: '#4a3d57', mark: '#322842', shape: 'long' },
  { id: 'koi', name: 'Aurora Koi', rarity: 5, kg: [1.5, 3.5], coins: 260,
    spots: ['shallows', 'reeds', 'channel'], hours: [0, 0.18], fight: 'dasher', strength: 1.25,
    body: '#f2f0e6', belly: '#ffffff', fin: '#e86a92', mark: '#3fa7a0', shape: 'round' },
  { id: 'boot', name: 'Old Boot', rarity: 1, kg: [0.6, 0.9], coins: 1,
    spots: ['shallows', 'reeds'], hours: [0, 1], fight: 'steady', strength: 0.25,
    body: '#6e5136', belly: '#8a6a48', fin: '#4c3620', mark: '#33220f', shape: 'boot' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#9fb4ad', '#7fc97f', '#5aa7e8', '#c07fe8', '#ffb340'];

// Gear sold between days. Each track has three tiers above the starter kit.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    tiers: ['Bamboo Rod', 'Cedar Rod', 'Split-Cane Rod', 'Aurora Rod'],
    prices: [40, 110, 240],
    blurbs: ['Longer casts, calmer aim', 'Reach the deep channel easily', 'Feather-light, iron-strong'] },
  { id: 'line', name: 'Line', icon: 'line',
    tiers: ['Twine Line', 'Braided Line', 'Silk Line', 'Moonthread Line'],
    prices: [35, 95, 210],
    blurbs: ['Holds more tension', 'Forgives a hard surge', 'Nearly unbreakable'] },
  { id: 'bait', name: 'Bait', icon: 'bait',
    tiers: ['Bread Crumbs', 'Garden Worms', 'Honey Grubs', 'Starlight Lure'],
    prices: [30, 85, 190],
    blurbs: ['Bites come sooner', 'Rare fish notice you', 'Legends come looking'] },
  { id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: ['No Lantern', 'Tin Lantern', 'Brass Lantern', 'Dawn Lantern'],
    prices: [45, 120, 260],
    blurbs: ['Dusk fish bite longer', 'The last hour glows', 'Every hour feels like dawn'] },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
