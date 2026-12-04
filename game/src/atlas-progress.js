// Atlas progress: charting tallies, the relic chain, scoring and the final
// grade. Discoveries feed the chain multiplier and reveal the next sector.

import { RELIC_NAMES } from "./discovery-log.js";
import { zoneForRadius } from "./galaxy-gen.js";

export function relicsHeld(state) {
  return state.relics.filter(Boolean).length;
}

export function nextRelicIndex(state) {
  const i = state.relics.findIndex((held) => !held);
  return i === -1 ? 5 : i;
}

export function nextRelicSectorName(state) {
  const i = nextRelicIndex(state);
  if (i >= 5) return "Core";
  const star = state.relicStars[i];
  return zoneForRadius(state.galaxy.radii[star]).name;
}

export function isRelicSignalStar(state, starIndex) {
  const i = nextRelicIndex(state);
  return i < 5 && state.relicStars[i] === starIndex;
}

export function awardDiscovery(state, basePoints) {
  state.resources.chain = Math.min(9, state.resources.chain + 1);
  state.resources.chainTimer = 45;
  const gained = Math.round(basePoints * state.resources.chain);
  state.resources.points += gained;
  return gained;
}

export function breakChain(state) {
  state.resources.chain = 1;
  state.resources.chainTimer = 0;
}

export function chartProgress(state) {
  return {
    systemsCharted: state.stats.systemsCharted,
    planetsScanned: state.stats.planetsScanned,
    creaturesLogged: state.stats.creaturesLogged,
    artifacts: state.stats.artifacts,
    jumps: state.stats.jumps,
    relics: relicsHeld(state),
  };
}

export function finalGrade(state) {
  const solsLeft = state.resources.solsLeft;
  const points = state.resources.points;
  const score = solsLeft * 120 + points;
  if (score >= 14000) return "S";
  if (score >= 9500) return "A";
  if (score >= 6000) return "B";
  return "C";
}

export function relicRows(state) {
  return RELIC_NAMES.map((name, i) => ({
    name,
    held: state.relics[i],
    sector: zoneForRadius(state.galaxy.radii[state.relicStars[i]] ?? 50).name,
    revealed: i <= nextRelicIndex(state),
  }));
}
