// The scanner: hold near a planet and a ring pulses outward while data
// resolves into a card. Gas giants teach Meridian-9 to harvest fuel.

import { scanRangePx, scanSpeedFactor } from "./economy-upgrades.js";

export function nearestPlanet(system, ship) {
  let best = null, bestD = Infinity;
  for (const p of system.planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, distance: bestD };
}

export function updateScan(state, system, ship, held, dt, callbacks) {
  const { planet, distance } = nearestPlanet(system, ship);
  state.scanTarget = null;
  if (!planet || !held || distance > scanRangePx(state)) return null;
  state.scanTarget = planet;
  if (planet.scanned) {
    // A completed gas giant can be re-scanned for fuel once harvesting opens.
    if (planet.typeKey === "gas" && state.flags.fuelHarvest) {
      planet.scanProgress = Math.min(1, planet.scanProgress + dt * 0.4 * scanSpeedFactor(state));
      if (planet.scanProgress >= 1) {
        planet.scanProgress = 0;
        callbacks.onHarvest(planet);
      }
    }
    return planet;
  }
  const before = planet.scanProgress;
  planet.scanProgress = Math.min(1, planet.scanProgress + dt * 0.34 * scanSpeedFactor(state));
  if (Math.floor(before * 5) !== Math.floor(planet.scanProgress * 5)) callbacks.onPing(planet.scanProgress);
  if (planet.scanProgress >= 1) {
    planet.scanned = true;
    callbacks.onScanned(planet);
  }
  return planet;
}

export function drawScanRing(ctx, ship, planet, camX, camY, time) {
  if (!planet) return;
  const x = ship.x - camX, y = ship.y - camY;
  const pulse = ((time * 1.4) % 1);
  ctx.strokeStyle = "rgba(127,227,212,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 24 + pulse * 70, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(127,227,212,0.35)";
  ctx.beginPath(); ctx.arc(x, y, 24 + ((pulse + 0.5) % 1) * 70, 0, Math.PI * 2); ctx.stroke();
  const px = planet.x - camX, py = planet.y - camY;
  ctx.strokeStyle = "#f5c86b";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(px, py, planet.radius + 9, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = "rgba(245,200,107,0.55)";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke();
  ctx.setLineDash([]);
}

export function planetCardRows(planet, state) {
  const rows = [
    ["Type", planet.typeLabel],
    ["Temperature", `${planet.temperature} °C`],
    ["Resources", planet.resource],
    ["Hazards", planet.hazard],
    ["Landing sites", planet.landable ? String(planet.landingSites) : "None — no surface"],
    ["Data value", `${planet.dataValue} Data`],
  ];
  if (state && state.system && state.system.relicPlanetIndex === planet.index) {
    rows.push(["Relic hint", "A cartographer's mark — something sleeps below"]);
  } else if (planet.typeKey === "gas") {
    rows.push(["Note", state && state.flags.fuelHarvest ? "Re-scan to harvest fuel" : "Scan teaches fuel harvesting"]);
  }
  return rows;
}
