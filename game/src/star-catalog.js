// On-demand catalog facts for any star: its charted name, spectral class,
// zone and planet count are all derived from the star's seed, never stored.

import { SPECTRAL, planetCountForStarSeed, zoneForRadius } from "./galaxy-gen.js";
import { hash01, mixSeed, syllableName } from "./rng.js";

export function starName(galaxy, index) {
  return syllableName(galaxy.seeds[index]);
}

export function starCatalogueNumber(index) {
  return "VA-" + String(index + 1).padStart(6, "0");
}

export function starInfo(galaxy, index) {
  const spec = SPECTRAL[galaxy.spectral[index]];
  const radius = galaxy.radii[index];
  const zone = zoneForRadius(radius);
  const seed = galaxy.seeds[index];
  return {
    index,
    name: starName(galaxy, index),
    catalogue: starCatalogueNumber(index),
    spectral: spec.letter,
    color: spec.color,
    radius,
    zone,
    planetCount: planetCountForStarSeed(seed),
    hasStation: hash01(mixSeed(seed, 0x57a)) < 0.19,
    luminosity: 0.4 + hash01(mixSeed(seed, 0x10)) * 1.8,
  };
}

export function zoneHazardLabel(zone) {
  if (zone.id === "core") return "Severe radiation — shield advised";
  if (zone.id === "inner") return "Radiation belts — hull wear";
  if (zone.id === "mid") return "Mild drift hazards";
  return "Calm lanes";
}
