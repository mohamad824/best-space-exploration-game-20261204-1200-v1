// Deterministic system generation: planets, moons, stations, mines and
// pickups for one star, all from that star's seed stream.

import { planetCountForStarSeed, zoneForRadius } from "./galaxy-gen.js";
import { hash01, mixSeed, rngFromSeed, syllableName } from "./rng.js";

export const PLANET_TYPES = {
  gas: { label: "Gas Giant", landable: false, colors: ["#d9a05b", "#b87a3e", "#e8c07a", "#9c6230"] },
  ocean: { label: "Ocean World", landable: true, colors: ["#2e8fa3", "#57c4cf", "#1d6f87", "#8fe0d8"] },
  rust: { label: "Rust World", landable: true, colors: ["#b45a32", "#8a3f22", "#d98a52", "#6e2f1a"] },
  crystal: { label: "Crystal World", landable: true, colors: ["#7a5fd0", "#a68fe8", "#5b43a8", "#cdbcf5"] },
  fungal: { label: "Fungal World", landable: true, colors: ["#4d8a4a", "#79b06a", "#335c33", "#a8cc8a"] },
  glass: { label: "Glass World", landable: true, colors: ["#c9d4d8", "#9fb2b8", "#e6eef0", "#7e939c"] },
  ice: { label: "Ice World", landable: true, colors: ["#bfe2f2", "#8fc3dd", "#e8f6fc", "#6fa8c4"] },
  lava: { label: "Ember World", landable: false, colors: ["#5a2a1c", "#c04a24", "#2c1712", "#e8763a"] },
};

const TYPE_KEYS = Object.keys(PLANET_TYPES);
const RESOURCES = ["ferric salts", "lumen crystals", "frozen volatiles", "rare silicates", "spore cultures", "heavy water", "auric dust", "charged glass"];
const HAZARDS = ["dust storms", "acid rain", "thin air", "seismic rifts", "spore haze", "glass shards", "tidal quakes", "none charted"];

export function planetName(starSeed, planetIndex) {
  return syllableName(mixSeed(starSeed, 1000 + planetIndex * 77));
}

export function generatePlanets(galaxy, starIndex) {
  const starSeed = galaxy.seeds[starIndex];
  const count = planetCountForStarSeed(starSeed);
  const rng = rngFromSeed(mixSeed(starSeed, 0x91a7));
  const zone = zoneForRadius(galaxy.radii[starIndex]);
  const planets = [];
  let orbit = 150;
  for (let i = 0; i < count; i++) {
    orbit += rng.range(95, 175);
    const typeKey = TYPE_KEYS[Math.floor(rng.next() * TYPE_KEYS.length)];
    const type = PLANET_TYPES[typeKey];
    const radius = typeKey === "gas" ? rng.range(46, 68) : rng.range(20, 38);
    const moons = typeKey === "gas" ? rng.int(1, 3) : rng.chance(0.35) ? 1 : 0;
    planets.push({
      index: i,
      name: planetName(starSeed, i),
      typeKey,
      typeLabel: type.label,
      landable: type.landable,
      colors: type.colors,
      orbitRadius: orbit,
      orbitAngle: rng.range(0, Math.PI * 2),
      orbitSpeed: rng.range(0.008, 0.03) * (i % 2 ? 1 : -1),
      radius,
      hasRing: typeKey === "gas" ? rng.chance(0.65) : rng.chance(0.12),
      moons,
      temperature: Math.round(rng.range(-120, 90) - i * 6),
      resource: rng.pick(RESOURCES),
      hazard: rng.pick(HAZARDS),
      landingSites: type.landable ? rng.int(1, 5) : 0,
      dataValue: Math.round((30 + rng.next() * 70) * zone.richness),
      seed: mixSeed(starSeed, 5000 + i * 131),
      scanned: false,
      scanProgress: 0,
      x: 0, y: 0,
    });
  }
  return planets;
}

export function hasLandablePlanet(galaxy, starIndex) {
  return generatePlanets(galaxy, starIndex).some((p) => p.landable);
}

export function isPlayableStart(galaxy, starIndex) {
  const planets = generatePlanets(galaxy, starIndex);
  return planets.length >= 4 && planets.some((p) => p.landable)
    && hash01(mixSeed(galaxy.seeds[starIndex], 0x57a)) < 0.19;
}

export function generateSystem(galaxy, starIndex, relicPlanetIndex) {
  const starSeed = galaxy.seeds[starIndex];
  const rng = rngFromSeed(mixSeed(starSeed, 0x5157));
  const planets = generatePlanets(galaxy, starIndex);
  const zone = zoneForRadius(galaxy.radii[starIndex]);
  const hasStation = hash01(mixSeed(starSeed, 0x57a)) < 0.19;
  const mineCount = zone.hazard * rng.int(2, 4) + (rng.chance(0.4) ? 2 : 0);
  const mines = [];
  for (let i = 0; i < mineCount; i++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(220, 900);
    mines.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, vx: rng.range(-8, 8), vy: rng.range(-8, 8), armed: true, pulse: rng.range(0, 6) });
  }
  const pickups = [];
  const pickupCount = rng.int(2, 4);
  for (let i = 0; i < pickupCount; i++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(180, 820);
    pickups.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, kind: rng.chance(0.5) ? "fuel" : "probe", taken: false, bob: rng.range(0, 6) });
  }
  return {
    starIndex,
    planets,
    hasStation,
    stationAngle: rng.range(0, Math.PI * 2),
    stationDist: rng.range(300, 420),
    mines,
    pickups,
    relicPlanetIndex: relicPlanetIndex ?? -1,
    flare: { phase: "idle", timer: rng.range(9, 16), radius: 0 },
    charted: false,
  };
}

export function updatePlanetPositions(system, dt) {
  for (const p of system.planets) {
    p.orbitAngle += p.orbitSpeed * dt;
    p.x = Math.cos(p.orbitAngle) * p.orbitRadius;
    p.y = Math.sin(p.orbitAngle) * p.orbitRadius * 0.82;
  }
}

export function stationPosition(system) {
  return {
    x: Math.cos(system.stationAngle) * system.stationDist,
    y: Math.sin(system.stationAngle) * system.stationDist * 0.82,
  };
}
