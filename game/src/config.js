// GEYSERLOCK world constants, 5 basin biomes, 6 relays/vents, 12 landmarks, and routes.

export const WORLD_HALF = 260;
export const TERRAIN_SEGS = 192;
export const WATER_LEVEL = 0.65;

export const BIOMES = [
  { id: 'prism', name: 'Prism Flats', color: '#e9c46a' },
  { id: 'pine', name: 'Pine Rim', color: '#2b6a4f' },
  { id: 'basalt', name: 'Basalt Chasm', color: '#585c66' },
  { id: 'mudpot', name: 'Mudpot Bench', color: '#c97a40' },
  { id: 'obsidian', name: 'Obsidian Caldera', color: '#3b3d4a' },
];

export const PRISM_POOLS = [
  { id: 'grand-prism', x: 6, z: 8, rx: 38, rz: 31, rot: 0.25 },
  { id: 'emerald-pool', x: -64, z: -26, rx: 24, rz: 20, rot: -0.35 },
  { id: 'saffron-pool', x: 64, z: 54, rx: 22, rz: 18, rot: 0.4 },
  { id: 'north-mirror', x: -18, z: -64, rx: 21, rz: 16, rot: -0.15 },
];

// 6 geothermal relays (each paired with a fragile-crust vent valve + boardwalk + linked consequence)
export const RELAYS = [
  {
    id: 0,
    code: 'RELAY #1',
    name: 'South Prism Relay',
    x: -48,
    z: 74,
    ventX: -36,
    ventZ: 64,
    boardwalkStart: [-64, 78],
    rampId: 0,
    floodId: 0,
    linksTo: 2,
  },
  {
    id: 1,
    code: 'RELAY #2',
    name: 'Sulfur Bench Relay',
    x: 82,
    z: 66,
    ventX: 68,
    ventZ: 56,
    boardwalkStart: [94, 74],
    rampId: 1,
    floodId: 1,
    linksTo: 2,
  },
  {
    id: 2,
    code: 'RELAY #3',
    name: 'Grand Prism Relay',
    x: 28,
    z: -12,
    ventX: 20,
    ventZ: -2,
    boardwalkStart: [46, -8],
    rampId: 2,
    floodId: 2,
    linksTo: 5,
  },
  {
    id: 3,
    code: 'RELAY #4',
    name: 'Emerald Walk Relay',
    x: -88,
    z: -42,
    ventX: -66,
    ventZ: -24,
    boardwalkStart: [-86, -18],
    rampId: 3,
    floodId: 2,
    linksTo: 5,
  },
  {
    id: 4,
    code: 'RELAY #5',
    name: 'Basalt Arch Relay',
    x: 94,
    z: -48,
    ventX: 80,
    ventZ: -38,
    boardwalkStart: [104, -32],
    rampId: 2,
    floodId: 1,
    linksTo: 5,
  },
  {
    id: 5,
    code: 'RELAY #6',
    name: 'Obsidian Observatory',
    x: 0,
    z: -130,
    ventX: -14,
    ventZ: -112,
    boardwalkStart: [-28, -104],
    rampId: 3,
    floodId: 0,
    linksTo: 2,
  },
];

// 4 angled basalt steam-ramp shortcuts energized when linked vents are capped
export const STEAM_RAMPS = [
  { id: 0, x: -16, z: 34, yaw: -0.75, radius: 11, boostY: 16, boostFwd: 24, name: 'Prism South Ramp' },
  { id: 1, x: 52, z: 22, yaw: 0.52, radius: 11, boostY: 15, boostFwd: 23, name: 'Sulfur Launch Ramp' },
  { id: 2, x: 46, z: -48, yaw: 0.62, radius: 11, boostY: 17, boostFwd: 24, name: 'Chasm Updraft Ramp' },
  { id: 3, x: -34, z: -78, yaw: -0.38, radius: 11, boostY: 17, boostFwd: 25, name: 'Caldera Ridge Ramp' },
];

// 3 low valley road washout zones that flood with scalding turquoise runoff as pressure shifts
export const FLOOD_ZONES = [
  { id: 0, x: -78, z: 42, rx: 24, rz: 15, rot: -0.3, name: 'West Rim Washout' },
  { id: 1, x: 88, z: 18, rx: 22, rz: 14, rot: 0.25, name: 'East Bench Overflow' },
  { id: 2, x: -24, z: -42, rx: 25, rz: 15, rot: 0.15, name: 'North Flat Runoff' },
];

// 12 named discoverable landmarks (6 relays + 6 signature open-world sites)
export const LANDMARKS = [
  { id: 0, name: 'Pine Base Camp', x: -114, z: 108, kind: 'camp', radius: 24 },
  { id: 1, name: 'South Prism Relay', x: -48, z: 74, kind: 'relay', relayId: 0, radius: 22 },
  { id: 2, name: 'Sulfur Bench Relay', x: 82, z: 66, kind: 'relay', relayId: 1, radius: 22 },
  { id: 3, name: 'Grand Prism Relay', x: 26, z: -10, kind: 'relay', relayId: 2, radius: 24 },
  { id: 4, name: 'Emerald Walk Relay', x: -82, z: -32, kind: 'relay', relayId: 3, radius: 22 },
  { id: 5, name: 'Basalt Arch Relay', x: 94, z: -48, kind: 'relay', relayId: 4, radius: 22 },
  { id: 6, name: 'Obsidian Observatory', x: 0, z: -130, kind: 'observatory', relayId: 5, radius: 28 },
  { id: 7, name: 'Ranger Fire Tower', x: -126, z: 16, kind: 'firetower', radius: 24 },
  { id: 8, name: 'Natural Basalt Arch', x: 70, z: -12, kind: 'arch', radius: 24 },
  { id: 9, name: 'Prism Falls Trestle', x: 118, z: 24, kind: 'trestle', radius: 26 },
  { id: 10, name: 'Sinter Monoliths', x: -20, z: -76, kind: 'monoliths', radius: 22 },
  { id: 11, name: 'Caldera Condenser Mill', x: 58, z: -98, kind: 'windmill', radius: 24 },
];

// Safe outer dirt perimeter road (longer, low heat/strain)
export const SAFE_ROAD_POINTS = [
  [-114, 108],
  [-102, 82],
  [-86, 54],
  [-92, 18],
  [-104, -18],
  [-84, -64],
  [-48, -98],
  [-14, -118],
  [26, -114],
  [66, -92],
  [98, -54],
  [104, -10],
  [94, 34],
  [84, 76],
  [36, 98],
  [-24, 106],
  [-74, 108],
  [-114, 108],
];

// High-risk direct Prism Flats shortcut routes (shorter, crosses sinter crust & steam ramps)
export const SHORTCUT_ROUTE_POINTS = [
  [-64, 78],
  [-36, 54],
  [-16, 34],
  [4, 18],
  [28, -4],
  [46, -48],
  [26, -86],
  [0, -118],
];

// Deterministic seeded PRNG (Mulberry32) so renders & shots never depend on Math.random()
export function createRng(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
