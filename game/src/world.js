// The Ember Coast: a deterministic archipelago of islands, a runway, ring
// gates, a cargo target, towns, a lighthouse and wind turbines.
import { clamp, COAST } from './config.js';

export const ISLANDS = [
  { x: 0, z: 0, radius: 1500, height: 120, name: 'Home Field Isle' },
  { x: -2600, z: 2400, radius: 1700, height: 330, name: 'Kitewing Peak' },
  { x: 2900, z: 1900, radius: 1500, height: 250, name: 'Amber Shoal' },
  { x: 1200, z: 4700, radius: 1900, height: 420, name: 'Ember Crown' },
  { x: -3600, z: -1800, radius: 1600, height: 210, name: 'Saltmarsh' },
  { x: 3400, z: -2400, radius: 1800, height: 300, name: 'Gullspire' },
  { x: -900, z: -4300, radius: 1500, height: 180, name: 'Low Lantern' },
  { x: 5200, z: 5200, radius: 1700, height: 360, name: 'Far Ember' },
  { x: -5600, z: 5600, radius: 1800, height: 390, name: 'West Crown' },
];

function ridgeNoise(x, z) {
  return Math.sin(x * 0.0016 + z * 0.0007) * 26
    + Math.sin(z * 0.0023 - x * 0.0011) * 18
    + Math.sin((x + z) * 0.0042) * 7;
}

/** Terrain height in metres at a world point; 0 and below is sea. */
export function terrainHeight(x, z) {
  let height = -26 + ridgeNoise(x, z) * 0.25;
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const d2 = (dx * dx + dz * dz) / (isle.radius * isle.radius);
    if (d2 < 4) {
      const fall = Math.exp(-d2 * 1.9);
      height += isle.height * fall + ridgeNoise(x + isle.x, z - isle.z) * fall;
    }
  }
  // Flatten the home field so the runway sits on honest flat ground.
  const field = COAST.airfield;
  const along = Math.abs(z - field.z);
  const across = Math.abs(x - field.x);
  if (along < 900 && across < 520) {
    const blend = clamp(1 - Math.max(along / 900, across / 520), 0, 1);
    height = height * (1 - blend * blend) + 14 * blend * blend;
  }
  return height;
}

export function groundAt(x, z) {
  return Math.max(COAST.waterY, terrainHeight(x, z));
}

// Ring gates climb from the home field toward Ember Crown and back down
// the far coast, so a sortie teaches throttle and bank discipline.
export const RINGS = [
  { x: 0, y: 190, z: 1500, radius: 64 },
  { x: 700, y: 280, z: 2600, radius: 62 },
  { x: 1700, y: 360, z: 3400, radius: 60 },
  { x: 1300, y: 470, z: 4600, radius: 58 },
  { x: -300, y: 520, z: 5400, radius: 58 },
  { x: -1800, y: 430, z: 4300, radius: 60 },
  { x: -2500, y: 330, z: 2900, radius: 62 },
  { x: -1500, y: 240, z: 1500, radius: 64 },
];
export const CARGO_TARGET = { x: 2850, y: 0, z: 1750, radius: 150 };
CARGO_TARGET.y = Math.max(6, terrainHeight(CARGO_TARGET.x, CARGO_TARGET.z));

export const TOWNS = [
  { x: 620, z: 420, houses: 26, name: 'Port Amber' },
  { x: -980, z: 2350, houses: 18, name: 'Kitewing Village' },
  { x: 2750, z: 1250, houses: 16, name: 'Shoal Town' },
  { x: 900, z: 4300, houses: 14, name: 'Crown Hamlet' },
  { x: 3200, z: -2100, houses: 15, name: 'Gullspire Port' },
];
export const LIGHTHOUSE = { x: 1080, z: -760 };
export const TURBINES = [
  { x: -1450, z: 900 }, { x: -1750, z: 1500 }, { x: 1900, z: -650 },
  { x: 2300, z: -120 }, { x: -700, z: 3600 },
];
export const BOATS = [
  { x: 1500, z: 600, heading: 0.7 }, { x: -1900, z: -300, heading: 2.4 },
  { x: 900, z: -1900, heading: -0.5 }, { x: -800, z: 3300, heading: 1.8 },
  { x: 3600, z: 800, heading: 3.0 },
];

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Deterministic pine trees scattered on land above the shore. */
export const TREES = (() => {
  const rand = seeded(20261219);
  const trees = [];
  let guard = 0;
  while (trees.length < 420 && guard < 6000) {
    guard += 1;
    const x = (rand() * 2 - 1) * 6200;
    const z = (rand() * 2 - 1) * 6200;
    const h = terrainHeight(x, z);
    if (h > 26 && h < 300 && Math.abs(x) > 260) {
      trees.push({ x, z, y: h, size: 14 + rand() * 16, tone: rand() });
    }
  }
  return trees;
})();

export const CLOUDS = (() => {
  const rand = seeded(777);
  const clouds = [];
  for (let i = 0; i < 90; i += 1) {
    clouds.push({
      x: (rand() * 2 - 1) * 9000,
      z: (rand() * 2 - 1) * 9000,
      y: 620 + rand() * 420,
      size: 260 + rand() * 520,
      puff: 0.6 + rand() * 0.7,
    });
  }
  return clouds;
})();

/** Land colour by height and slope, in one golden-hour style. */
export function landColour(height, slope, sparkle) {
  if (height < 3) return sparkle > 0.92 ? '#3f8fb5' : '#2e739e';
  if (height < 12) return '#e8cf9a';
  if (height < 55) return slope > 0.55 ? '#7d9a55' : '#8fae5c';
  if (height < 150) return slope > 0.6 ? '#6d7f52' : '#5f8f57';
  if (height < 280) return slope > 0.55 ? '#7a6a58' : '#4e7a52';
  if (height < 400) return '#8a7a68';
  return '#f4ead8';
}
