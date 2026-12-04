// Expedition simulation: jumps, docking, landing, scanning, surface
// surveys and every discovery consequence. Rendering stays elsewhere.

import { generateSystem, stationPosition, updatePlanetPositions } from "./planet-gen.js";
import { planRoute } from "./route-planner.js";
import { createShip, updateShip } from "./ship-flight.js";
import { updateFlare, updateMines } from "./hazards.js";
import { updateScan } from "./scan-system.js";
import { generateSurface } from "./surface-gen.js";
import { createWalker, updateWalker } from "./surface-walk.js";
import { createCreatures, updateCreatures } from "./creatures.js";
import { collectArtifact, nearestArtifact } from "./artifacts.js";
import { addLog, narrateArtifact, narrateCreature, narratePlanet, narrateRelic, RELIC_NAMES } from "./discovery-log.js";
import { awardDiscovery, breakChain, nextRelicSectorName, relicsHeld } from "./atlas-progress.js";
import { damageFactor } from "./economy-upgrades.js";
import { spendSols } from "./expedition-clock.js";
import { pickStarAt } from "./galaxy-render.js";
import { setRibbon, showBanner } from "./hud.js";
import { hideOverlay, showAtlas, showDefeat, showVictory } from "./screens.js";
import { formatNumber } from "./rng.js";

export class ExpeditionSim {
  constructor(state, input, view) { this.state = state; this.input = input; this.view = view; }

  camX() { const s = this.state; return s.mode === "surface" && s.walker ? s.walker.x - this.view.w / 2 : s.ship.x - this.view.w / 2; }
  camY() { const s = this.state; return s.mode === "surface" && s.walker ? s.walker.y - this.view.h / 2 : s.ship.y - this.view.h / 2; }

  relicPlanetIndexFor(starIndex) {
    const s = this.state;
    const r = s.relicStars.indexOf(starIndex);
    if (r === -1 || s.relics[r]) return -1;
    const sys = generateSystem(s.galaxy, starIndex, -1);
    const p = sys.planets.find((pl) => pl.landable);
    return p ? p.index : -1;
  }

  enterSystem(starIndex) {
    const s = this.state;
    s.system = generateSystem(s.galaxy, starIndex, this.relicPlanetIndexFor(starIndex));
    updatePlanetPositions(s.system, 0);
    s.ship = createShip();
    s.docked = false;
    s.scanTarget = null;
    s.particles.clear();
    if (!s.charted.has(starIndex)) { s.charted.add(starIndex); s.stats.systemsCharted += 1; }
    s.cardSig = "";
  }

  discover(basePoints, bannerTitle, bannerSub, x, y) {
    const s = this.state;
    const gained = awardDiscovery(s, basePoints);
    if (bannerTitle) showBanner(bannerTitle, `${bannerSub} · +${formatNumber(gained)} Atlas Points · Chain ×${s.resources.chain}`, 4.5);
    s.particles.burst(x ?? this.view.w / 2, y ?? this.view.h / 2, 42, ["#f5c86b", "#7fe3d4", "#fff3d0"], 190, 1.2);
    s.audio.discoveryChord();
    return gained;
  }

  doJump() {
    const s = this.state;
    if (!s.route || !s.route.canJump) return;
    const dest = s.selectedStar;
    s.resources.fuel -= s.route.fuelCost;
    spendSols(s, s.route.solsCost);
    s.stats.jumps += 1;
    s.shipStar = dest;
    s.selectedStar = null; s.route = null;
    s.audio.jump();
    this.enterSystem(dest);
    s.mode = "system";
    setRibbon("");
    addLog(s, `Jump complete. Meridian-9 drifts into a new system with ${Math.round(s.resources.fuel)} fuel and ${s.resources.solsLeft} sols left.`, "find");
    if (dest === s.galaxy.beaconIndex && relicsHeld(s) >= 5) this.winExpedition();
    else if (dest === s.galaxy.beaconIndex) addLog(s, "The Core Beacon hums, locked. It wants all five relics singing together.", "warn");
    s.cardSig = "";
  }

  winExpedition() { this.state.mode = "victory"; this.state.audio.relicChord(); showVictory(this.state); }

  loseExpedition(reason) { this.state.mode = "defeat"; showDefeat(this.state, reason); }

  takeDamage(amount, kind, x, y) {
    const s = this.state;
    const dmg = Math.round(amount * damageFactor(s));
    s.resources.hull -= dmg;
    breakChain(s);
    s.audio.warningBuzz();
    s.particles.burst(x ?? s.ship.x, y ?? s.ship.y, 26, ["#ff8a5c", "#f5c86b"], 150, 0.8);
    addLog(s, kind === "mine" ? `A drifting mine tore the hull for ${dmg}. The chain breaks.` : `A solar flare washed the hull for ${dmg}. The chain breaks.`, "warn");
  }

  onPlanetScanned(planet) {
    const s = this.state;
    s.stats.planetsScanned += 1;
    s.resources.data += planet.dataValue;
    addLog(s, narratePlanet(s, planet), "find");
    this.discover(120, "PLANET CHARTED", `${planet.name} — ${planet.typeLabel}`, planet.x - this.camX(), planet.y - this.camY());
    if (planet.typeKey === "gas" && !s.flags.fuelHarvest) {
      s.flags.fuelHarvest = true;
      addLog(s, "The gas giant taught Meridian-9 to skim fuel from its upper winds. Re-scan giants to harvest.", "relic");
    }
    s.cardSig = "";
  }

  landOn(planet) {
    const s = this.state;
    const key = `${s.shipStar}-${planet.index}`;
    if (!s.surfaceCache.has(key)) {
      s.surfaceCache.set(key, { surface: generateSurface(planet, s.system.relicPlanetIndex === planet.index), creatures: null });
    }
    const entry = s.surfaceCache.get(key);
    s.surface = entry.surface;
    s.creatures = entry.creatures || createCreatures(entry.surface, 7);
    entry.creatures = s.creatures;
    s.walker = createWalker(entry.surface, s);
    s.mode = "surface";
    s.audio.land();
    addLog(s, `Touchdown on ${planet.name}. Oxygen ${s.walker.oxygenMax} — farther artifacts pay more, but mind the walk back.`, "find");
    s.cardSig = "";
  }

  liftOff(emergency = false) {
    const s = this.state;
    if (emergency) {
      s.resources.hull -= 12;
      breakChain(s);
      addLog(s, "Oxygen failed. The suit's emergency recall dragged the surveyor home, hull scorched by the ascent.", "warn");
      showBanner("EMERGENCY RECALL", "Oxygen failed — the surveyor barely made the lander", 4);
    } else {
      addLog(s, "Liftoff. The lander climbs through thin alien air toward Meridian-9.", "find");
    }
    s.mode = "system";
    s.surface = null; s.walker = null;
    const first = s.system.planets[0];
    s.ship.x = first ? first.x + 120 : -200;
    s.ship.y = first ? first.y : 80;
    s.cardSig = "";
  }

  toggleAtlas() {
    const s = this.state;
    if (s.mode === "atlas") { s.mode = s.prevMode; hideOverlay(); }
    else if (["galaxy", "system", "surface"].includes(s.mode)) { s.prevMode = s.mode; s.mode = "atlas"; showAtlas(s, () => this.toggleAtlas(), false); }
    s.cardSig = "";
  }

  updateGalaxy(dt) {
    const s = this.state, input = this.input;
    s.cam.idleFor += dt;
    if (input.dragging) {
      s.cam.yaw += input.dragDX * 0.005;
      s.cam.pitch = Math.max(0.08, Math.min(1.35, s.cam.pitch + input.dragDY * 0.004));
      s.cam.idleFor = 0;
    } else if (s.cam.idleFor > 3) s.cam.yaw += dt * 0.03;
    if (input.wheelDelta) s.cam.zoom = Math.max(1.6, Math.min(9, s.cam.zoom - input.wheelDelta * 0.4));
    if (input.clicked) {
      const picked = pickStarAt(s, input.clicked.x, input.clicked.y, this.view.w, this.view.h);
      if (picked >= 0) { s.selectedStar = picked; s.route = planRoute(s, s.shipStar, picked); s.cardSig = ""; }
    }
    if (input.wasPressed("enter")) this.doJump();
  }

  updateSystem(dt) {
    const s = this.state, input = this.input;
    updatePlanetPositions(s.system, dt);
    if (s.docked) {
      s.audio.setThrust(0);
      if (input.wasPressed("e")) { s.docked = false; s.cardSig = ""; }
      return;
    }
    const thrust = input.thrustVector();
    const speed = updateShip(s.ship, thrust, dt, s.particles);
    s.audio.setThrust(s.ship.thrusting ? 1 : Math.min(0.3, speed / 600));
    updateMines(s.system, s.ship, dt, (a, k, x, y) => this.takeDamage(a, k, x, y));
    updateFlare(s.system, s.ship, s, dt, (a, k, x, y) => this.takeDamage(a, k, x, y), () => {
      s.audio.warningBuzz();
      addLog(s, "Flare watch: the star is clearing its throat. Ride the wave's edge or take shelter behind a planet.", "warn");
    });
    updateScan(s, s.system, s.ship, input.scanHeld(), dt, {
      onPing: (p) => s.audio.scanPing(p),
      onScanned: (p) => this.onPlanetScanned(p),
      onHarvest: (planet) => {
        s.resources.fuel = Math.min(s.resources.fuelMax, s.resources.fuel + 16);
        addLog(s, `Skimmed 16 fuel from ${planet.name}'s upper winds.`, "find");
        s.audio.pickup();
      },
    });
    for (const pk of s.system.pickups) {
      if (pk.taken || Math.hypot(pk.x - s.ship.x, pk.y - s.ship.y) >= 28) continue;
      pk.taken = true;
      if (pk.kind === "fuel") { s.resources.fuel = Math.min(s.resources.fuelMax, s.resources.fuel + 18); addLog(s, "Recovered a fuel cell from the drift. +18 fuel.", "find"); }
      else { s.resources.data += 40; addLog(s, "A data probe blinked in the drift and paid 40 Data.", "find"); }
      s.particles.burst(pk.x, pk.y, 16, ["#f5c86b", "#7fe3d4"], 110, 0.7);
      s.audio.pickup();
    }
    if (input.wasPressed("e") && s.system.hasStation) {
      const st = stationPosition(s.system);
      if (Math.hypot(s.ship.x - st.x, s.ship.y - st.y) < 90) {
        s.docked = true; s.cardSig = "";
        addLog(s, "Docked at the Guild station. Charts traded, tanks and hull on offer.", "find");
      }
    }
    if (input.wasPressed("l")) {
      const target = s.system.planets.find((p) => p.scanned && p.landable && Math.hypot(s.ship.x - p.x, s.ship.y - p.y) < p.radius + 120);
      if (target) this.landOn(target);
    }
    if (input.wasPressed("g")) { s.mode = "galaxy"; s.cardSig = ""; }
  }

  updateSurface(dt) {
    const s = this.state, input = this.input;
    const oxygen = updateWalker(s.walker, s.surface, input.thrustVector(), dt);
    updateCreatures(s.creatures, s.walker, dt, (c) => {
      s.walker.oxygen = Math.max(0, s.walker.oxygen - 6);
      s.audio.warningBuzz();
      addLog(s, `${c.name} spat stinging glass — the suit lost 6 oxygen patching the tear.`, "warn");
    });
    if (input.interactHeld()) {
      for (const c of s.creatures) {
        if (c.scanned || Math.hypot(c.x - s.walker.x, c.y - s.walker.y) >= 85) continue;
        c.scanProgress = Math.min(1, c.scanProgress + dt * 0.55);
        if (c.scanProgress >= 1) {
          c.scanned = true;
          s.stats.creaturesLogged += 1;
          s.flags.sampleBonus += 0.05;
          s.resources.data += 60;
          addLog(s, narrateCreature(s, c), "find");
          this.discover(90, "CREATURE LOGGED", c.name, c.x - this.camX(), c.y - this.camY());
          s.cardSig = "";
        }
      }
    }
    const art = nearestArtifact(s.surface, s.walker, 34);
    if (art) {
      const value = collectArtifact(s, art);
      if (art.isRelic) {
        const idx = s.relicStars.indexOf(s.shipStar);
        if (idx >= 0) s.relics[idx] = true;
        s.system.relicPlanetIndex = -1;
        addLog(s, narrateRelic(s, idx, nextRelicSectorName(s)), "relic");
        this.discover(800, `RELIC RECOVERED — ${RELIC_NAMES[idx]}`, `${relicsHeld(s)}/5 relics · next sector: ${nextRelicSectorName(s)}`, art.x - this.camX(), art.y - this.camY());
        s.audio.relicChord();
        setRibbon(relicsHeld(s) >= 5 ? "CORE BEACON OPEN" : "RELIC RECOVERED");
      } else {
        addLog(s, narrateArtifact(s, { ...art, value }), "find");
        this.discover(60, "ARTIFACT RECOVERED", art.name, art.x - this.camX(), art.y - this.camY());
      }
      s.cardSig = "";
    }
    const nearLander = Math.hypot(s.walker.x - s.surface.lander.x, s.walker.y - s.surface.lander.y) < 55;
    if (nearLander && input.wasPressed("e")) this.liftOff(false);
    if (oxygen <= 0) this.liftOff(true);
  }
}
