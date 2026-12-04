// GalaxyAtlas boot and mode router: builds the expedition state, wires
// input and cards to the simulation, and runs the render loop.

import { findRelicStars, findStartStar, generateGalaxy } from "./galaxy-gen.js";
import { hasLandablePlanet, isPlayableStart } from "./planet-gen.js";
import { createShip, drawShip } from "./ship-flight.js";
import { drawGalaxyMap } from "./galaxy-render.js";
import { drawSystem } from "./system-render.js";
import { drawFlare, drawMines } from "./hazards.js";
import { drawScanRing } from "./scan-system.js";
import { drawSurface } from "./surface-gen.js";
import { drawWalker } from "./surface-walk.js";
import { drawCreature } from "./creatures.js";
import { drawArtifacts } from "./artifacts.js";
import { addLog } from "./discovery-log.js";
import { buyUpgrade, refuelCost, repairCost } from "./economy-upgrades.js";
import { checkExpeditionEnd } from "./expedition-clock.js";
import { ParticleField, drawDriftStreaks } from "./particles.js";
import { AudioSynth } from "./audio-synth.js";
import { InputState } from "./input.js";
import { renderCard, renderCardHtml, renderHud, setCounts, setHelp, updateBanner } from "./hud.js";
import { hideOverlay, showTitle } from "./screens.js";
import { refreshCard } from "./cards.js";
import { applyShot } from "./shots-staging.js";
import { ExpeditionSim } from "./expedition-sim.js";

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d");
const view = { w: canvas.width, h: canvas.height };
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed")) || 12345;
const shot = params.get("shot");

const galaxy = generateGalaxy(seed);
const state = {
  seed, galaxy, mode: "title", prevMode: "galaxy", frozen: false, time: 0, tick: 0,
  shipStar: 0, selectedStar: null, route: null, charted: new Set(), relicStars: [],
  resources: { fuel: 100, fuelMax: 100, hull: 100, hullMax: 100, data: 120, points: 0, chain: 1, chainTimer: 0, solsLeft: 40, solsTotal: 40 },
  relics: [false, false, false, false, false],
  upgrades: { engine: 0, scanner: 0, suit: 0, cargo: 0, shield: 0 },
  flags: { fuelHarvest: false, sampleBonus: 0 },
  stats: { systemsCharted: 0, planetsScanned: 0, creaturesLogged: 0, artifacts: 0, jumps: 0 },
  log: [], cam: { yaw: 0.6, pitch: 0.58, zoom: 3.4, idleFor: 0 },
  ship: createShip(), system: null, surface: null, walker: null, creatures: [],
  scanTarget: null, docked: false, cardSig: "", surfaceCache: new Map(),
  particles: new ParticleField(), audio: new AudioSynth(),
};
state.relicStars = findRelicStars(galaxy, seed, (i) => hasLandablePlanet(galaxy, i));
state.shipStar = findStartStar(galaxy, seed, (i) => isPlayableStart(galaxy, i));

const input = new InputState(canvas);
input.onFirstGesture = () => state.audio.ensureStarted();
const sim = new ExpeditionSim(state, input, view);

function update(dt) {
  state.time += dt; state.tick += 1;
  if (state.resources.chainTimer > 0) {
    state.resources.chainTimer -= dt;
    if (state.resources.chainTimer <= 0) state.resources.chain = 1;
  }
  if (input.wasPressed("tab", "m")) sim.toggleAtlas();
  if (input.wasPressed("r") && (state.mode === "victory" || state.mode === "defeat")) window.location.reload();
  if (state.mode === "galaxy") sim.updateGalaxy(dt);
  else if (state.mode === "system") sim.updateSystem(dt);
  else if (state.mode === "surface") sim.updateSurface(dt);
  state.particles.update(dt);
  const end = checkExpeditionEnd(state);
  if (end.ended && !["victory", "defeat", "title"].includes(state.mode)) sim.loseExpedition(end.reason);
  updateBanner(state);
  refreshCard(state, renderCard, renderCardHtml);
  renderHud(state);
}

function render() {
  if (state.mode === "system") {
    drawSystem(ctx, state, sim.camX(), sim.camY(), view.w, view.h);
    drawMines(ctx, state.system, sim.camX(), sim.camY());
    drawFlare(ctx, state.system, sim.camX(), sim.camY(), view.w);
    if (state.scanTarget) drawScanRing(ctx, state.ship, state.scanTarget, sim.camX(), sim.camY(), state.time);
    state.particles.draw(ctx, sim.camX(), sim.camY());
    drawShip(ctx, state.ship, sim.camX(), sim.camY(), state.time);
    drawDriftStreaks(ctx, state.ship, view.w, view.h);
  } else if (state.mode === "surface") {
    drawSurface(ctx, state.surface, sim.camX(), sim.camY(), view.w, view.h);
    drawArtifacts(ctx, state.surface, sim.camX(), sim.camY(), state.time);
    for (const c of state.creatures) drawCreature(ctx, c, sim.camX(), sim.camY(), state.time);
    drawWalker(ctx, state.walker, sim.camX(), sim.camY(), state.time);
    state.particles.draw(ctx, sim.camX(), sim.camY());
  } else {
    drawGalaxyMap(ctx, state, view.w, view.h);
    state.particles.draw(ctx, 0, 0);
  }
}

document.getElementById("card-actions").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;
  state.audio.ensureStarted();
  const action = btn.dataset.action;
  if (action === "jump") sim.doJump();
  else if (action === "enter-system") { state.mode = "system"; state.cardSig = ""; }
  else if (action === "galaxy-map") { state.mode = "galaxy"; state.cardSig = ""; }
  else if (action === "dock") { state.docked = true; state.cardSig = ""; }
  else if (action === "undock") { state.docked = false; state.cardSig = ""; }
  else if (action === "atlas") sim.toggleAtlas();
  else if (action === "land") {
    const target = state.system.planets.find((p) => p.scanned && p.landable && Math.hypot(state.ship.x - p.x, state.ship.y - p.y) < p.radius + 160);
    if (target) sim.landOn(target);
  }
  if (btn.dataset.upgrade) {
    const result = buyUpgrade(state, btn.dataset.upgrade);
    if (result.ok) { addLog(state, `${result.name} fitted to level ${result.level} for ${result.cost} Data.`, "relic"); state.audio.pickup(); }
    state.cardSig = "";
  }
  if (btn.dataset.service === "refuel") {
    const c = refuelCost(state);
    if (state.resources.data >= c) { state.resources.data -= c; state.resources.fuel = state.resources.fuelMax; state.cardSig = ""; }
  }
  if (btn.dataset.service === "repair") {
    const c = repairCost(state);
    if (state.resources.data >= c) { state.resources.data -= c; state.resources.hull = state.resources.hullMax; state.cardSig = ""; }
  }
});

const HELP = {
  galaxy: "Drag to rotate · wheel to zoom · click a star to plot · JUMP / Enter to travel · Tab: Atlas",
  system: "WASD fly · hold mouse/Space near a planet to scan · E dock · L land · G galaxy map · Tab: Atlas",
  surface: "WASD walk · hold E near a creature to scan · walk over artifacts · E at lander to lift off · watch oxygen",
};

function boot() {
  sim.enterSystem(state.shipStar);
  state.stats.systemsCharted = 1;
  setCounts(state);
  addLog(state, "Meridian-9 undocks. The Verge Spiral unrolls — 5 relics, 40 sols, one beacon.", "find");
  if (shot) {
    hideOverlay();
    applyShot(state, shot, {
      enterSystem: (i) => sim.enterSystem(i),
      refresh: () => { state.cardSig = ""; refreshCard(state, renderCard, renderCardHtml); renderHud(state); },
    });
  } else {
    state.mode = "title";
    showTitle(state, () => { state.audio.ensureStarted(); hideOverlay(); state.mode = "galaxy"; state.cardSig = ""; });
  }
  setHelp(HELP[state.mode === "atlas" ? "galaxy" : state.mode] || HELP.galaxy);
  renderHud(state);
  refreshCard(state, renderCard, renderCardHtml);
  let last = performance.now();
  const frame = (now) => {
    const dt = state.frozen ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.frozen) update(dt);
    else { refreshCard(state, renderCard, renderCardHtml); renderHud(state); }
    if (HELP[state.mode]) setHelp(HELP[state.mode]);
    render();
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
