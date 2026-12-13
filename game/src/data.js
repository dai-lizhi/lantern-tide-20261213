// Lantern Tide data: species, waters, tackle and baits. Original names and art
// parameters only — every fish is drawn from these numbers at run time.

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
// depth: 0 surface, 1 mid-water, 2 deep. fight: how hard it pulls on the line.
export const SPECIES = [
  { id: "sprat",    name: "Silver Sprat",     rarity: 0, depth: 0, minKg: 0.1, maxKg: 0.6,  coinsPerKg: 14,  fight: 0.25, body: "#c8d6dd", fin: "#7fa3b5", belly: "#eef4f6", pattern: "plain",   waters: ["pier", "kelp", "reef"] },
  { id: "perch",    name: "Ember Perch",      rarity: 0, depth: 1, minKg: 0.3, maxKg: 1.8,  coinsPerKg: 18,  fight: 0.4,  body: "#e08a4c", fin: "#b4552d", belly: "#f6d9ae", pattern: "stripes", waters: ["pier", "kelp"] },
  { id: "mullet",   name: "Dusk Mullet",      rarity: 0, depth: 0, minKg: 0.4, maxKg: 2.4,  coinsPerKg: 16,  fight: 0.45, body: "#8fa8b8", fin: "#5d7c8f", belly: "#dfe9ec", pattern: "plain",   waters: ["pier", "kelp", "reef"] },
  { id: "carp",     name: "Honey Carp",       rarity: 1, depth: 2, minKg: 1.0, maxKg: 6.5,  coinsPerKg: 22,  fight: 0.6,  body: "#d9a441", fin: "#a8742a", belly: "#f3dfae", pattern: "scales",  waters: ["pier", "kelp"] },
  { id: "trout",    name: "Speckled Trout",   rarity: 1, depth: 1, minKg: 0.5, maxKg: 3.2,  coinsPerKg: 30,  fight: 0.65, body: "#7d9b76", fin: "#4f7050", belly: "#e8e4c8", pattern: "spots",   waters: ["pier", "kelp"] },
  { id: "seabream", name: "Rose Sea Bream",   rarity: 1, depth: 1, minKg: 0.6, maxKg: 3.8,  coinsPerKg: 34,  fight: 0.6,  body: "#e5a3a3", fin: "#c06a72", belly: "#f9e3da", pattern: "stripes", waters: ["kelp", "reef"] },
  { id: "pike",     name: "Reed Pike",        rarity: 2, depth: 1, minKg: 1.5, maxKg: 8.0,  coinsPerKg: 38,  fight: 0.9,  body: "#5f7d4f", fin: "#3c5a36", belly: "#d8dcb0", pattern: "spots",   waters: ["kelp"] },
  { id: "koi",      name: "Paper Koi",        rarity: 2, depth: 0, minKg: 0.8, maxKg: 4.5,  coinsPerKg: 70,  fight: 0.55, body: "#f2ede2", fin: "#d96f4e", belly: "#ffffff", pattern: "patches", waters: ["pier", "kelp"] },
  { id: "tuna",     name: "Lantern Tuna",     rarity: 2, depth: 2, minKg: 4.0, maxKg: 22,   coinsPerKg: 42,  fight: 1.1,  body: "#3e6b8f", fin: "#274a66", belly: "#cfe0e8", pattern: "stripes", waters: ["reef"] },
  { id: "moonfish", name: "Moon Moth Fish",   rarity: 3, depth: 2, minKg: 1.2, maxKg: 5.0,  coinsPerKg: 120, fight: 0.8,  body: "#b9c4e8", fin: "#7d8fd0", belly: "#eef0ff", pattern: "glow",    waters: ["reef", "kelp"] },
  { id: "ember",    name: "Cinder Eel",       rarity: 3, depth: 2, minKg: 2.0, maxKg: 9.0,  coinsPerKg: 95,  fight: 1.0,  body: "#4a3a52", fin: "#e07a3f", belly: "#8a6a7a", pattern: "glow",    waters: ["reef"] },
  { id: "glass",    name: "Glasswing Ray",    rarity: 3, depth: 1, minKg: 3.0, maxKg: 14,   coinsPerKg: 85,  fight: 1.05, body: "#a8d8d2", fin: "#6fb3ad", belly: "#e6f6f2", pattern: "plain",   waters: ["reef"] },
  { id: "king",     name: "Tide King Salmon", rarity: 4, depth: 2, minKg: 6.0, maxKg: 30,   coinsPerKg: 160, fight: 1.35, body: "#c65b4e", fin: "#8f3a30", belly: "#f2c9a8", pattern: "scales",  waters: ["reef", "kelp"] },
  { id: "star",     name: "Fallen Starfish Koi", rarity: 4, depth: 0, minKg: 0.9, maxKg: 3.0, coinsPerKg: 320, fight: 0.7, body: "#f4c95d", fin: "#fff3c4", belly: "#fff8dc", pattern: "glow", waters: ["pier", "kelp", "reef"] },
];

export const RARITY = [
  { name: "Common", color: "#b9cdd6", weight: 100 },
  { name: "Uncommon", color: "#7fd08a", weight: 46 },
  { name: "Rare", color: "#5fb3e8", weight: 17 },
  { name: "Epic", color: "#c792ea", weight: 5.5 },
  { name: "Legendary", color: "#ffb74d", weight: 1.1 },
];

export const WATERS = [
  {
    id: "pier", name: "Sunrise Pier", unlockCoins: 0,
    blurb: "Warm shallows off the old wooden pier. Sprats, perch and the odd paper koi.",
    sky: ["#2b4a73", "#7fb2c9", "#f6c98b"], sea: ["#2e7d9b", "#175d7d", "#0d3f5c"],
    sun: "#ffd98a", depthBias: [1.2, 1, 0.55], rarityBoost: 1,
  },
  {
    id: "kelp", name: "Kelp Cove", unlockCoins: 250,
    blurb: "Green shade and reed beds. Pike lurk here, and carp grow fat and lazy.",
    sky: ["#274d5e", "#6fae9b", "#e8e0a8"], sea: ["#2b8a7a", "#17685e", "#0b443e"],
    sun: "#f2e6a2", depthBias: [0.9, 1.25, 0.9], rarityBoost: 1.5,
  },
  {
    id: "reef", name: "Moon Reef", unlockCoins: 900,
    blurb: "Deep blue water under a paper moon. Tuna run here; stranger things glow below.",
    sky: ["#1b2350", "#4a5a9e", "#c9a8d8"], sea: ["#2a5a9e", "#1a4076", "#0e2850"],
    sun: "#f4ecd8", depthBias: [0.65, 1, 1.5], rarityBoost: 2.3,
  },
];

export const RODS = [
  { name: "Bamboo Rod", cast: 0.62, price: 0, blurb: "Your grandfather's. It bends, it creaks, it works." },
  { name: "Willow Rod", cast: 0.74, price: 120, blurb: "Longer casts reach deeper, richer water." },
  { name: "Carbon Rod", cast: 0.86, price: 380, blurb: "Feather-light and true. Casts to the far seam." },
  { name: "Lantern Rod", cast: 1.0, price: 950, blurb: "Its tip glows. Fish come to look; you do the rest." },
];

export const REELS = [
  { name: "Wooden Reel", reelPower: 1, tensionGrace: 1, price: 0, blurb: "Slow, honest winding." },
  { name: "Brass Reel", reelPower: 1.25, tensionGrace: 1.15, price: 150, blurb: "Smoother drag, faster retrieve." },
  { name: "Tide Reel", reelPower: 1.55, tensionGrace: 1.35, price: 460, blurb: "The drag sings instead of screaming." },
  { name: "Moon Reel", reelPower: 1.9, tensionGrace: 1.6, price: 1100, blurb: "Winds like the tide coming in: unstoppable, gentle." },
];

export const BAITS = [
  { id: "crumb", name: "Bread Crumb", price: 2, rarityBoost: 1, biteSpeed: 1, blurb: "Cheap and cheerful. Small fish approve." },
  { id: "worm", name: "Garden Worm", price: 6, rarityBoost: 1.5, biteSpeed: 1.25, blurb: "The classic. Everything notices a worm." },
  { id: "shrimp", name: "Pink Shrimp", price: 16, rarityBoost: 2.4, biteSpeed: 1.15, blurb: "Bream and tuna cannot leave it alone." },
  { id: "glow", name: "Glow Moth", price: 40, rarityBoost: 4.2, biteSpeed: 0.95, blurb: "It glows. Deep things rise to see why." },
];

export const DAY_SECONDS = 210; // one fishing day, dawn to lantern-light

export function dayQuota(day) {
  return Math.round(90 * Math.pow(1.45, day - 1));
}

export const QUESTS = [
  { id: "count5", text: "Land 5 fish today", goal: 5, metric: "count", bonus: 40 },
  { id: "count10", text: "Land 10 fish today", goal: 10, metric: "count", bonus: 110 },
  { id: "rare1", text: "Catch a Rare (or better) fish", goal: 1, metric: "rare", bonus: 90 },
  { id: "heavy", text: "Land a fish over 4 kg", goal: 1, metric: "heavy", bonus: 80 },
  { id: "value300", text: "Today's catch worth 300 coins", goal: 300, metric: "value", bonus: 100 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
