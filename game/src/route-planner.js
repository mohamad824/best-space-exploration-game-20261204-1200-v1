// Jump mathematics: distance, fuel and sols for a plotted route, plus the
// stranded check that warns when a jump would strand Meridian-9.

import { starDistancePc, zoneForRadius } from "./galaxy-gen.js";
import { coreGateOpen, maxJumpRangePc } from "./economy-upgrades.js";
import { starInfo } from "./star-catalog.js";

export function planRoute(state, fromIndex, toIndex) {
  const galaxy = state.galaxy;
  const distancePc = starDistancePc(galaxy, fromIndex, toIndex);
  const range = maxJumpRangePc(state);
  const fuelCost = Math.max(1, Math.round(distancePc * 0.55 * 10) / 10);
  const solsCost = Math.max(1, Math.ceil(distancePc / 6));
  const dest = starInfo(galaxy, toIndex);
  const inRange = distancePc <= range;
  const gated = dest.zone.id === "core" && !coreGateOpen(state);
  const enoughFuel = state.resources.fuel >= fuelCost;
  const enoughSols = state.resources.solsLeft > solsCost;
  const stranded = inRange && enoughFuel && wouldStrand(state, toIndex, state.resources.fuel - fuelCost);
  return {
    fromIndex, toIndex, distancePc, fuelCost, solsCost, range,
    inRange, gated, enoughFuel, enoughSols, stranded,
    hazard: dest.zone.hazard, zoneName: dest.zone.name,
    canJump: inRange && !gated && enoughFuel && enoughSols && fromIndex !== toIndex,
  };
}

function wouldStrand(state, destIndex, fuelAfter) {
  if (fuelAfter <= 2) return true;
  const galaxy = state.galaxy;
  const range = maxJumpRangePc(state);
  // Search a coarse stride for any station star reachable on the fuel left.
  for (let i = 0; i < galaxy.count; i += 7) {
    const info = starInfo(galaxy, i);
    if (!info.hasStation) continue;
    const d = starDistancePc(galaxy, destIndex, i);
    if (d <= range && d * 0.55 <= fuelAfter) return false;
  }
  return true;
}

export function nearestStarsWithinRange(state, fromIndex, limit) {
  const galaxy = state.galaxy;
  const range = maxJumpRangePc(state);
  const found = [];
  for (let i = 0; i < galaxy.count; i++) {
    if (i === fromIndex) continue;
    const d = starDistancePc(galaxy, fromIndex, i);
    if (d <= range) found.push({ index: i, distancePc: d });
  }
  found.sort((a, b) => a.distancePc - b.distancePc);
  return found.slice(0, limit);
}

export function zoneOfStar(state, index) {
  return zoneForRadius(state.galaxy.radii[index]);
}
