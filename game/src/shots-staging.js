// Screenshot staging: composes frozen mid-expedition frames for the four
// catalogue shots, rendered through the exact same paths as play.

import { planRoute } from "./route-planner.js";
import { generateSystem, hasLandablePlanet } from "./planet-gen.js";
import { generateSurface } from "./surface-gen.js";
import { createCreatures } from "./creatures.js";
import { createWalker } from "./surface-walk.js";
import { starDistancePc } from "./galaxy-gen.js";
import { addLog } from "./discovery-log.js";
import { setRibbon, showBanner } from "./hud.js";
import { showAtlas } from "./screens.js";
import { rngFromSeed, mixSeed } from "./rng.js";
import { projectStar } from "./galaxy-render.js";

function seedLog(state, entries) {
  state.log = [];
  for (const [text, kind] of entries) addLog(state, text, kind);
}

function chartTrail(state, count) {
  const rng = rngFromSeed(mixSeed(state.seed, 0x7a11));
  state.charted.add(state.shipStar);
  let added = 0;
  for (let k = 0; k < 6000 && added < count; k++) {
    const i = Math.floor(rng.next() * state.galaxy.count);
    const r = state.galaxy.radii[i];
    if (r < 20 || r > 96) continue;
    state.charted.add(i);
    added++;
  }
}

function starAtDistance(state, target, wantDist) {
  // Prefer a ship position that reads on screen: far in pixels, in range in parsecs.
  const tp = projectStar(state, target, 940, 590);
  let best = -1, bestScore = -1;
  for (let i = 0; i < state.galaxy.count; i += 3) {
    if (i === target) continue;
    const d = starDistancePc(state.galaxy, target, i);
    if (d < 9 || d > 20) continue;
    const p = projectStar(state, i, 940, 590);
    const screen = Math.hypot(p.x - tp.x, p.y - tp.y);
    const score = screen - Math.abs(d - wantDist) * 2;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best;
}

export function applyShot(state, shot, helpers) {
  state.frozen = true;
  state.time = 12.5;
  if (shot === "cover") stageCover(state, helpers);
  else if (shot === "system") stageSystem(state, helpers);
  else if (shot === "surface") stageSurface(state, helpers);
  else if (shot === "atlas") stageAtlas(state, helpers);
}

function stageCover(state, helpers) {
  const r = state.resources;
  r.fuel = 62; r.hull = 84; r.data = 1240; r.solsLeft = 23; r.points = 6840; r.chain = 3;
  state.relics = [true, true, false, false, false];
  state.upgrades = { engine: 2, scanner: 2, suit: 1, cargo: 1, shield: 1 };
  state.stats = { systemsCharted: 17, planetsScanned: 29, creaturesLogged: 6, artifacts: 11, jumps: 16 };
  const target = state.relicStars[2];
  state.cam = { yaw: 0.72, pitch: 0.6, zoom: 3.7, idleFor: 0 };
  state.shipStar = starAtDistance(state, target, 15);
  chartTrail(state, 42);
  state.selectedStar = target;
  state.route = planRoute(state, state.shipStar, target);
  state.mode = "galaxy";
  seedLog(state, [
    ["The Tideglass Lens recovered. Its engraving points coreward: the next relic sleeps in the Inner Drift.", "relic"],
    ["Kethmora gliders circled once above the lamp glow — logged as a dusk glider.", "find"],
    ["A gas giant taught Meridian-9 to skim fuel from its upper winds.", "find"],
    ["Guild station at Velmis took our charts and paid in upgrades.", "find"],
  ]);
  setRibbon("RELIC SIGNAL");
  showBanner("RELIC SIGNAL", "The Cartographer's Heart sleeps in the plotted system", 9999);
  helpers.refresh();
}

function findRingedGasSystem(state) {
  for (let k = 0; k < state.galaxy.count; k += 5) {
    const sys = generateSystem(state.galaxy, k, -1);
    const gas = sys.planets.find((p) => p.typeKey === "gas" && p.hasRing && p.radius > 52);
    if (gas && sys.planets.some((p) => p.landable)) return { star: k, gasIndex: gas.index };
  }
  return { star: state.shipStar, gasIndex: 0 };
}

function stageSystem(state, helpers) {
  const r = state.resources;
  r.fuel = 58; r.hull = 76; r.data = 860; r.solsLeft = 27; r.points = 3210; r.chain = 2;
  state.relics = [true, false, false, false, false];
  state.upgrades = { engine: 1, scanner: 2, suit: 1, cargo: 0, shield: 1 };
  state.stats = { systemsCharted: 9, planetsScanned: 14, creaturesLogged: 3, artifacts: 5, jumps: 8 };
  const found = findRingedGasSystem(state);
  state.shipStar = found.star;
  chartTrail(state, 18);
  helpers.enterSystem(found.star);
  const planet = state.system.planets[found.gasIndex];
  planet.x = Math.cos(planet.orbitAngle) * planet.orbitRadius;
  planet.y = Math.sin(planet.orbitAngle) * planet.orbitRadius * 0.82;
  planet.scanProgress = 0.55;
  state.scanTarget = planet;
  state.ship.x = planet.x - planet.radius - 120;
  state.ship.y = planet.y + 42;
  state.ship.vx = 90; state.ship.vy = -26;
  state.ship.angle = -0.35;
  state.ship.thrusting = true;
  for (let i = 0; i < 26; i++) {
    state.particles.plume(state.ship.x - 14, state.ship.y + 4, state.ship.angle + Math.PI, 1);
    state.particles.update(0.05);
  }
  state.system.flare = { phase: "warn", timer: 1.6, radius: 0 };
  if (state.system.mines.length === 0) state.system.mines.push({ x: 0, y: 0, vx: 0, vy: 0, armed: true, pulse: 1 });
  state.system.mines[0].x = planet.x - 210; state.system.mines[0].y = planet.y - 130;
  if (state.system.mines[1]) { state.system.mines[1].x = planet.x + 90; state.system.mines[1].y = planet.y + 150; }
  state.mode = "system";
  seedLog(state, [
    ["Ringed giant resolving under the scanner — bands of amber over a copper storm.", "find"],
    ["A data probe blinked in the drift and paid 40 Data.", "find"],
    ["Flare watch: the star is clearing its throat.", "warn"],
  ]);
  setRibbon("FLARE INBOUND");
  helpers.refresh();
}

function stageSurface(state, helpers) {
  const r = state.resources;
  r.fuel = 71; r.hull = 88; r.data = 540; r.solsLeft = 31; r.points = 1980; r.chain = 2;
  state.relics = [true, false, false, false, false];
  state.upgrades = { engine: 1, scanner: 1, suit: 1, cargo: 1, shield: 0 };
  state.stats = { systemsCharted: 6, planetsScanned: 9, creaturesLogged: 4, artifacts: 3, jumps: 5 };
  let planet = null, star = state.shipStar;
  for (let k = 0; k < state.galaxy.count; k += 7) {
    if (!hasLandablePlanet(state.galaxy, k)) continue;
    const sys = generateSystem(state.galaxy, k, -1);
    const p = sys.planets.find((pl) => pl.landable && (pl.typeKey === "fungal" || pl.typeKey === "crystal"));
    if (p) { planet = p; star = k; break; }
  }
  state.shipStar = star;
  helpers.enterSystem(star);
  const livePlanet = state.system.planets[planet.index];
  livePlanet.scanned = true;
  state.surface = generateSurface(livePlanet, false);
  state.walker = createWalker(state.surface, state);
  state.walker.oxygen = Math.round(state.walker.oxygenMax * 0.62);
  state.walker.x = state.surface.lander.x + 120;
  state.walker.y = state.surface.lander.y - 60;
  state.walker.angle = -0.5;
  state.walker.moving = true;
  state.creatures = createCreatures(state.surface, 7);
  const hero = state.creatures[0];
  hero.x = state.walker.x + 105; hero.y = state.walker.y - 48;
  hero.scanned = true; hero.scanProgress = 1;
  state.creatures[1].x = state.walker.x - 150; state.creatures[1].y = state.walker.y + 90;
  const art = state.surface.artifacts[0];
  art.x = state.walker.x - 80; art.y = state.walker.y + 70; art.taken = false;
  state.mode = "surface";
  seedLog(state, [
    [`${hero.name} slipped into the crystal shade — logged as a ${hero.kindLabel}.`, "find"],
    ["Touchdown. The lander ticks as it cools under an alien sky.", "find"],
    ["A survey shard glinted beyond the grove — farther finds pay more.", "find"],
  ]);
  setRibbon("");
  helpers.refresh();
}

function stageAtlas(state, helpers) {
  const r = state.resources;
  r.fuel = 44; r.hull = 71; r.data = 2310; r.solsLeft = 9; r.points = 15240; r.chain = 5;
  state.relics = [true, true, true, true, true];
  state.upgrades = { engine: 4, scanner: 4, suit: 3, cargo: 3, shield: 3 };
  state.flags.fuelHarvest = true; state.flags.sampleBonus = 0.35;
  state.stats = { systemsCharted: 34, planetsScanned: 71, creaturesLogged: 18, artifacts: 26, jumps: 31 };
  state.shipStar = state.galaxy.beaconIndex;
  chartTrail(state, 90);
  state.cam = { yaw: 0.9, pitch: 0.55, zoom: 3.5, idleFor: 0 };
  state.mode = "atlas";
  state.prevMode = "galaxy";
  seedLog(state, [
    ["The Coreward Key recovered. All five relics sing together — the Core Beacon is open.", "relic"],
    ["Core Beacon reached with 9 sols to spare. The Verge Spiral is charted.", "relic"],
    ["A dusk glider sang two soft notes and was gone.", "find"],
  ]);
  setRibbon("");
  helpers.refresh();
  showAtlas(state, () => {}, true);
}
