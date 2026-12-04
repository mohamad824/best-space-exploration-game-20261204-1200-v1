// Builds the Verge Spiral: exactly 109,312 catalog stars in typed arrays,
// laid out as a dense core, two winding arms and a thin disc. Planet totals
// are counted honestly from each star's own seed at boot.

import { hash32, mixSeed, mulberry32, rngFromSeed } from "./rng.js";

export const STAR_COUNT = 109312;
export const GALAXY_RADIUS = 100;

export const SPECTRAL = [
  { letter: "O", color: "#bcd6ff", weight: 0.004 },
  { letter: "B", color: "#cfe0ff", weight: 0.012 },
  { letter: "A", color: "#eef2ff", weight: 0.03 },
  { letter: "F", color: "#fff6d8", weight: 0.08 },
  { letter: "G", color: "#ffe9a8", weight: 0.18 },
  { letter: "K", color: "#ffc98a", weight: 0.28 },
  { letter: "M", color: "#ff9d7a", weight: 0.414 },
];

export function planetCountForStarSeed(starSeed) {
  return hash32(mixSeed(starSeed, 0x9e37)) % 13;
}

function pickSpectral(r) {
  let acc = 0;
  for (let i = 0; i < SPECTRAL.length; i++) {
    acc += SPECTRAL[i].weight;
    if (r < acc) return i;
  }
  return SPECTRAL.length - 1;
}

export function generateGalaxy(runSeed) {
  const xs = new Float32Array(STAR_COUNT);
  const ys = new Float32Array(STAR_COUNT);
  const zs = new Float32Array(STAR_COUNT);
  const spectral = new Uint8Array(STAR_COUNT);
  const seeds = new Uint32Array(STAR_COUNT);
  const radii = new Float32Array(STAR_COUNT);
  const rand = mulberry32(mixSeed(runSeed, 0x6a1a));
  const armCount = 3;
  const twist = 2.35;

  for (let i = 0; i < STAR_COUNT; i++) {
    const seed = hash32(mixSeed(runSeed, i * 2654435761));
    seeds[i] = seed;
    const r = rand();
    let radius, angle, height;
    if (r < 0.14) {
      // Dense galactic core: a tight bright ball.
      radius = Math.pow(rand(), 1.7) * 15;
      angle = rand() * Math.PI * 2;
      height = (rand() + rand() - 1) * (3.2 - radius * 0.12);
    } else if (r < 0.78) {
      // Spiral arms: logarithmic winding with scatter that grows outward.
      const arm = Math.floor(rand() * armCount);
      const t = Math.pow(rand(), 0.72);
      radius = 9 + t * (GALAXY_RADIUS - 12);
      const base = (arm / armCount) * Math.PI * 2 + Math.log(radius / 9) * twist;
      const scatter = (rand() + rand() - 1) * (2.2 + radius * 0.055);
      angle = base + scatter / Math.max(6, radius);
      radius += (rand() + rand() - 1) * (1.6 + radius * 0.05);
      height = (rand() + rand() - 1) * (2.4 - Math.min(2.0, radius * 0.016));
    } else {
      // Diffuse disc between the arms.
      radius = 12 + Math.pow(rand(), 0.6) * (GALAXY_RADIUS - 14);
      angle = rand() * Math.PI * 2;
      height = (rand() + rand() - 1) * 3.4;
    }
    radius = Math.max(0.6, Math.min(GALAXY_RADIUS, radius));
    xs[i] = Math.cos(angle) * radius;
    ys[i] = Math.sin(angle) * radius;
    zs[i] = height;
    radii[i] = radius;
    spectral[i] = pickSpectral(rand());
  }

  let totalPlanets = 0;
  for (let i = 0; i < STAR_COUNT; i++) totalPlanets += planetCountForStarSeed(seeds[i]);

  let beaconIndex = 0, beaconR = Infinity;
  for (let i = 0; i < STAR_COUNT; i++) {
    if (radii[i] < beaconR) { beaconR = radii[i]; beaconIndex = i; }
  }

  return { count: STAR_COUNT, xs, ys, zs, spectral, seeds, radii, totalPlanets, beaconIndex };
}

export function zoneForRadius(radius) {
  const f = radius / GALAXY_RADIUS;
  if (f < 0.18) return { id: "core", name: "Core", hazard: 3, richness: 3.2 };
  if (f < 0.42) return { id: "inner", name: "Inner Drift", hazard: 2, richness: 2.1 };
  if (f < 0.70) return { id: "mid", name: "Mid Reach", hazard: 1, richness: 1.4 };
  return { id: "outer", name: "Outer Verge", hazard: 0, richness: 1.0 };
}

export function starDistancePc(galaxy, a, b) {
  const dx = galaxy.xs[a] - galaxy.xs[b];
  const dy = galaxy.ys[a] - galaxy.ys[b];
  const dz = galaxy.zs[a] - galaxy.zs[b];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function findStartStar(galaxy, runSeed, isPlayable) {
  const rng = rngFromSeed(mixSeed(runSeed, 0x57a7));
  let best = -1, bestScore = -1;
  for (let k = 0; k < 4000; k++) {
    const i = Math.floor(rng.next() * galaxy.count);
    const r = galaxy.radii[i];
    if (r < 72 || r > 94) continue;
    if (!isPlayable(i)) continue;
    const score = rng.next();
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best >= 0 ? best : 0;
}

export function findRelicStars(galaxy, runSeed, hasLandable) {
  const bands = [62, 49, 36, 25, 15];
  const rng = rngFromSeed(mixSeed(runSeed, 0xe11c));
  const chosen = [];
  for (const target of bands) {
    let best = -1, bestGap = Infinity;
    for (let k = 0; k < 9000; k++) {
      const i = Math.floor(rng.next() * galaxy.count);
      if (chosen.includes(i)) continue;
      const gap = Math.abs(galaxy.radii[i] - target);
      if (gap > 7 || gap >= bestGap) continue;
      if (!hasLandable(i)) continue;
      best = i; bestGap = gap;
    }
    if (best >= 0) chosen.push(best);
  }
  return chosen;
}
