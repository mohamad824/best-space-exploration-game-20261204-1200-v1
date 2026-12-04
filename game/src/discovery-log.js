// The narrated discovery log: every find becomes one short sentence in the
// expedition record, shown in every mode and kept for the Atlas screen.

import { formatNumber, rngFromSeed, mixSeed } from "./rng.js";

export const RELIC_NAMES = [
  "The Astrolabe of Verge",
  "The Tideglass Lens",
  "The Cartographer's Heart",
  "The Ninth Meridian",
  "The Coreward Key",
];

const CREATURE_MOMENTS = [
  "slipped into the crystal shade",
  "froze, listening, then bounded away",
  "circled once above the lamp glow",
  "tasted the air and turned aside",
  "vanished under a rust dune lip",
  "sang two soft notes and was gone",
];

const PLANET_MOMENTS = [
  "its terminator burning amber against the dark",
  "clouds braiding slowly over a teal sea",
  "craters holding the light like hammered copper",
  "a ring shadow cutting the disc in two",
  "storms the size of continents, turning",
];

export function addLog(state, text, kind = "find") {
  state.log.unshift({ text, kind, sol: state.resources.solsTotal - state.resources.solsLeft + 1 });
  if (state.log.length > 60) state.log.length = 60;
  renderLog(state);
}

export function narrateCreature(state, creature) {
  const rng = rngFromSeed(mixSeed(creature.seed, state.stats.creaturesLogged));
  return `${creature.name} ${rng.pick(CREATURE_MOMENTS)} — logged as a ${creature.kindLabel}.`;
}

export function narratePlanet(state, planet) {
  const rng = rngFromSeed(mixSeed(planet.seed, 7));
  return `${planet.name}, a ${planet.typeLabel.toLowerCase()}, ${rng.pick(PLANET_MOMENTS)}. Scan banked ${formatNumber(planet.dataValue)} Data.`;
}

export function narrateArtifact(state, artifact) {
  return `Recovered ${artifact.name} from the ${artifact.biomeLabel} — ${formatNumber(artifact.value)} Data of cartography.`;
}

export function narrateRelic(state, relicIndex, nextSectorName) {
  const name = RELIC_NAMES[relicIndex];
  if (relicIndex >= 4) return `${name} recovered. All five relics sing together — the Core Beacon is open.`;
  return `${name} recovered. Its engraving points coreward: the next relic sleeps in the ${nextSectorName}.`;
}

export function renderLog(state) {
  const el = document.getElementById("log-list");
  if (!el) return;
  el.innerHTML = state.log.slice(0, 5).map((entry) =>
    `<div class="log-entry ${entry.kind}"><span class="sol">SOL ${entry.sol}</span> ${entry.text}</div>`
  ).join("");
}
