// Survey-card content for each mode: route plots, planet data, creature
// cards and surface status, rendered into the side panel.

import { formatNumber } from "./rng.js";
import { starInfo, zoneHazardLabel } from "./star-catalog.js";
import { planetCardRows, nearestPlanet } from "./scan-system.js";
import { stationPosition } from "./planet-gen.js";
import { BIOMES, biomeAt } from "./surface-gen.js";
import { isRelicSignalStar, nextRelicSectorName } from "./atlas-progress.js";
import { stationShopHtml } from "./screens.js";

export function galaxyCard(state) {
  const current = starInfo(state.galaxy, state.shipStar);
  if (state.selectedStar !== null && state.selectedStar !== state.shipStar && state.route) {
    const dest = starInfo(state.galaxy, state.selectedStar);
    const r = state.route;
    const rows = [
      ["Destination", `${dest.name} (${dest.catalogue})`],
      ["Spectral class", `${dest.spectral} · ${dest.planetCount} planets`],
      ["Zone", dest.zone.name],
      ["Distance", `${r.distancePc.toFixed(1)} pc (range ${r.range} pc)`],
      ["Fuel cost", `${r.fuelCost} fuel`],
      ["Time cost", `${r.solsCost} sol${r.solsCost > 1 ? "s" : ""}`],
      ["Hazard", zoneHazardLabel(dest.zone)],
    ];
    if (isRelicSignalStar(state, state.selectedStar)) rows.push(["Signal", "RELIC SIGNAL — a Lost Cartographer Relic sleeps here", "good"]);
    if (dest.hasStation) rows.push(["Station", "Guild station charted", "good"]);
    if (!r.inRange) rows.push(["Warning", "Beyond engine range — upgrade Engine Range", "warn"]);
    if (r.gated) rows.push(["Warning", "Core gate: needs Engine Range level 2", "warn"]);
    if (!r.enoughFuel) rows.push(["Warning", "Not enough fuel for this jump", "warn"]);
    if (r.stranded) rows.push(["Warning", "STRANDED RISK: too little fuel left to reach any station", "warn"]);
    const actions = `<button data-action="jump" ${r.canJump ? "" : "disabled"}>JUMP</button>
      <button class="teal" data-action="enter-system">SYSTEM FLIGHT</button>`;
    return { title: "Plotted Route", rows, actions, sig: `route-${state.selectedStar}-${r.canJump}-${state.resources.fuel}` };
  }
  const rows = [
    ["Current system", `${current.name} (${current.catalogue})`],
    ["Zone", current.zone.name],
    ["Planets", `${current.planetCount} chartable`],
    ["Station", current.hasStation ? "Guild station in system" : "None charted"],
    ["Next relic sector", nextRelicSectorName(state)],
    ["Hint", "Click a star within jump range to plot a route"],
  ];
  return { title: "Survey", rows, actions: `<button data-action="enter-system">SYSTEM FLIGHT</button>`, sig: `survey-${state.shipStar}` };
}

export function systemCard(state) {
  const system = state.system;
  if (state.docked) {
    return { title: "Guild Station", html: stationShopHtml(state), actions: `<button class="teal" data-action="undock">UNDOCK (E)</button>`, sig: `shop-${state.resources.data}-${JSON.stringify(state.upgrades)}-${Math.round(state.resources.fuel)}-${Math.round(state.resources.hull)}` };
  }
  const { planet, distance } = nearestPlanet(system, state.ship);
  const nearStation = system.hasStation && Math.hypot(state.ship.x - stationPosition(system).x, state.ship.y - stationPosition(system).y) < 90;
  if (planet && (planet.scanned || planet.scanProgress > 0) && distance < 320) {
    const rows = planetCardRows(planet, state);
    if (!planet.scanned) rows.push(["Scan", `${Math.round(planet.scanProgress * 100)}% — hold mouse / Space`]);
    const canLand = planet.scanned && planet.landable && distance < planet.radius + 120;
    const actions = `${canLand ? `<button data-action="land">LAND (L)</button>` : ""}
      ${nearStation ? `<button data-action="dock">DOCK (E)</button>` : ""}
      <button class="teal" data-action="galaxy-map">GALAXY MAP (G)</button>`;
    return { title: planet.scanned ? planet.name : "Scanning…", rows, actions, sig: `planet-${planet.index}-${planet.scanned}-${Math.round(planet.scanProgress * 10)}-${canLand}-${nearStation}` };
  }
  const info = starInfo(state.galaxy, system.starIndex);
  const rows = [
    ["System", `${info.name} · class ${info.spectral}`],
    ["Zone", info.zone.name],
    ["Planets", `${system.planets.length} (${system.planets.filter((p) => p.scanned).length} scanned)`],
    ["Station", system.hasStation ? "Guild station — fly close, press E" : "None"],
    ["Mines", `${system.mines.filter((m) => m.armed).length} drifting`],
    ["Hint", "Fly close to a planet and hold mouse / Space to scan"],
  ];
  if (system.relicPlanetIndex >= 0) rows.push(["Signal", "A relic signal echoes in this system", "good"]);
  const actions = `${nearStation ? `<button data-action="dock">DOCK (E)</button>` : ""}<button class="teal" data-action="galaxy-map">GALAXY MAP (G)</button>`;
  return { title: "System Survey", rows, actions, sig: `sys-${system.starIndex}-${system.planets.filter((p) => p.scanned).length}-${nearStation}` };
}

export function surfaceCard(state) {
  const surface = state.surface;
  const walker = state.walker;
  const biome = BIOMES[biomeAt(surface, walker.x, walker.y)];
  const distLander = Math.round(Math.hypot(walker.x - surface.lander.x, walker.y - surface.lander.y) / 10);
  let nearCreature = null, bestD = 130;
  for (const c of state.creatures) {
    const d = Math.hypot(c.x - walker.x, c.y - walker.y);
    if (d < bestD) { bestD = d; nearCreature = c; }
  }
  if (nearCreature && nearCreature.scanned) {
    const rows = [
      ["Creature", nearCreature.name],
      ["Kind", nearCreature.kindLabel],
      ["Behavior", nearCreature.note],
      ["Sample value", "Raised by every creature logged"],
      ["Oxygen", `${Math.round(walker.oxygen)} — lander ${distLander} m`],
    ];
    return { title: "Creature Logged", rows, actions: `<button class="teal" data-action="atlas">ATLAS (TAB)</button>`, sig: `creature-${nearCreature.name}-${Math.round(walker.oxygen)}` };
  }
  const remaining = surface.artifacts.filter((a) => !a.taken).length;
  const rows = [
    ["World", `${surface.planet.name} · ${surface.planet.typeLabel}`],
    ["Biome", biome.label],
    ["Artifacts nearby", `${remaining} unrecovered`],
    ["Oxygen", `${Math.round(walker.oxygen)} / ${walker.oxygenMax}`],
    ["Lander", `${distLander} m — return before oxygen fails`],
  ];
  if (walker.oxygen < 30) rows.push(["Warning", "OXYGEN LOW — return to the lander now", "warn"]);
  if (nearCreature) rows.push(["Creature", `Hold E to scan the ${nearCreature.kindLabel} (${Math.round(nearCreature.scanProgress * 100)}%)`]);
  return { title: "Surface Survey", rows, actions: `<button class="teal" data-action="atlas">ATLAS (TAB)</button>`, sig: `surf-${Math.round(walker.oxygen)}-${remaining}-${nearCreature ? nearCreature.name + Math.round(nearCreature.scanProgress * 5) : "none"}` };
}

export function atlasCard(state) {
  const rows = [
    ["Systems charted", String(state.stats.systemsCharted)],
    ["Planets scanned", String(state.stats.planetsScanned)],
    ["Creatures logged", String(state.stats.creaturesLogged)],
    ["Artifacts", String(state.stats.artifacts)],
    ["Relics", `${state.relics.filter(Boolean).length}/5`],
    ["Next sector", nextRelicSectorName(state)],
  ];
  return { title: "Atlas Summary", rows, actions: `<button data-action="atlas">CLOSE ATLAS</button>`, sig: `atlas-${state.stats.systemsCharted}-${state.relics.filter(Boolean).length}` };
}

export function titleCard(state) {
  const rows = [
    ["Catalogue", `${formatNumber(state.galaxy.count)} stars`],
    ["Chartable planets", formatNumber(state.galaxy.totalPlanets)],
    ["Objective", "5 relics, then the Core Beacon"],
    ["Window", "40 sols"],
    ["Ship", "Meridian-9, Cartographers' Guild"],
  ];
  return { title: "Expedition Brief", rows, actions: "", sig: "title-card" };
}

export function refreshCard(state, renderCard, renderCardHtml) {
  const card = state.mode === "title" ? titleCard(state)
    : state.mode === "galaxy" ? galaxyCard(state)
    : state.mode === "system" ? systemCard(state)
    : state.mode === "surface" ? surfaceCard(state)
    : state.mode === "atlas" ? atlasCard(state) : null;
  if (!card) return;
  if (card.sig === state.cardSig) return;
  state.cardSig = card.sig;
  if (card.html) renderCardHtml(card.title, card.html, card.actions);
  else renderCard(card.title, card.rows, card.actions);
}
