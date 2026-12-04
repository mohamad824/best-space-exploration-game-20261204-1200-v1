// Full screens: title brief, the Atlas, station shop, victory and defeat.
// Each renders into the overlay sheet through the same DOM paths as play.

import { formatNumber } from "./rng.js";
import { chartProgress, finalGrade, relicRows, relicsHeld } from "./atlas-progress.js";
import { UPGRADE_DEFS, refuelCost, repairCost, upgradeCost } from "./economy-upgrades.js";
import { solLabel } from "./expedition-clock.js";

const overlay = () => document.getElementById("overlay");

export function hideOverlay() {
  overlay().classList.remove("show");
  overlay().innerHTML = "";
}

export function showTitle(state, onStart) {
  overlay().classList.add("show");
  overlay().innerHTML = `<div class="sheet">
    <h1>GALAXYATLAS</h1>
    <p style="text-align:center;color:#9fd8d2;letter-spacing:2px">CARTOGRAPHERS OF THE VERGE</p>
    <h2>The Expedition</h2>
    <p>You pilot the survey ship <b>Meridian-9</b> for the Cartographers' Guild, charting the Verge Spiral — ${formatNumber(state.galaxy.count)} catalog stars and ${formatNumber(state.galaxy.totalPlanets)} chartable planets. Recover the <b>5 Lost Cartographer Relics</b> scattered toward the galactic core, then reach the <b>Core Beacon</b> before the expedition window of <b>40 sols</b> ends.</p>
    <h2>Win / Lose</h2>
    <ul>
      <li><b>Win:</b> jump to the Core Beacon holding all 5 relics. Grade S–C by sols left and Atlas Points.</li>
      <li><b>Lose:</b> hull reaches 0, or sols run out. Fuel, mines and flares make every route a decision.</li>
    </ul>
    <h2>Controls</h2>
    <ul>
      <li><b>Galaxy Map:</b> drag to rotate, wheel to zoom, click a star, JUMP or Enter to travel.</li>
      <li><b>System Flight:</b> WASD / arrows to fly, hold mouse or Space to scan, E to dock, L to land.</li>
      <li><b>Surface:</b> WASD to walk, hold E to scan creatures, walk over artifacts, E at the lander to lift off.</li>
      <li><b>Atlas:</b> Tab or M anywhere. Each relic reveals the sector of the next.</li>
    </ul>
    <p style="text-align:center;margin-top:14px"><button id="start-btn">BEGIN EXPEDITION</button></p>
  </div>`;
  document.getElementById("start-btn").addEventListener("click", onStart);
}

export function showAtlas(state, onClose, victoryPanel = false) {
  const p = chartProgress(state);
  const grade = finalGrade(state);
  overlay().classList.add("show");
  const relics = relicRows(state).map((r) =>
    `<tr><td>${r.held ? "◆" : "◇"} ${r.revealed ? r.name : "Unrevealed relic"}</td><td>${r.held ? "Recovered" : r.revealed ? r.sector + " sector" : "—"}</td></tr>`).join("");
  const upgrades = UPGRADE_DEFS.map((d) =>
    `<tr><td>${d.name}</td><td>Level ${state.upgrades[d.id]}/${d.max}</td><td>${d.blurb}</td></tr>`).join("");
  const log = state.log.slice(0, 3).map((e) => `<div class="log-entry ${e.kind}" style="font-size:12.5px"><span class="sol">SOL ${e.sol}</span> ${e.text}</div>`).join("");
  overlay().innerHTML = `<div class="sheet">
    <h1>THE ATLAS</h1>
    ${victoryPanel ? `<div class="grade">GRADE ${grade}</div><h2 style="text-align:center">CORE BEACON REACHED — GRADE ${grade}</h2>` : `<p style="text-align:center">${solLabel(state)} · Chart of the Verge Spiral</p>`}
    <table>
      <tr><td>Systems charted</td><td><b>${p.systemsCharted}</b></td><td>Planets scanned</td><td><b>${p.planetsScanned}</b></td></tr>
      <tr><td>Creatures logged</td><td><b>${p.creaturesLogged}</b></td><td>Artifacts recovered</td><td><b>${p.artifacts}</b></td></tr>
      <tr><td>Jumps made</td><td><b>${p.jumps}</b></td><td>Atlas Points</td><td><b>${formatNumber(state.resources.points)}</b></td></tr>
      <tr><td>Catalogue</td><td colspan="3">${formatNumber(state.galaxy.count)} stars · ${formatNumber(state.galaxy.totalPlanets)} chartable planets</td></tr>
    </table>
    <h2>Lost Cartographer Relics — ${relicsHeld(state)}/5</h2>
    <table>${relics}</table>
    <h2>Guild Upgrades</h2>
    <table>${upgrades}</table>
    <h2>Discovery Log</h2>
    ${log}
    <p style="text-align:center;margin-top:12px">
      ${victoryPanel ? `<button id="atlas-restart">NEW EXPEDITION — PRESS R</button>` : `<button id="atlas-close">RETURN — TAB / M</button>`}
    </p>
  </div>`;
  const closeBtn = document.getElementById("atlas-close");
  if (closeBtn) closeBtn.addEventListener("click", onClose);
  const restartBtn = document.getElementById("atlas-restart");
  if (restartBtn) restartBtn.addEventListener("click", () => window.location.reload());
}

export function showVictory(state) {
  const p = chartProgress(state);
  const grade = finalGrade(state);
  overlay().classList.add("show");
  overlay().innerHTML = `<div class="sheet">
    <h1>CORE BEACON REACHED</h1>
    <div class="grade">${grade}</div>
    <p style="text-align:center">The five relics sing together over the beacon. The Verge Spiral is charted, and Meridian-9 turns for home with ${state.resources.solsLeft} sols to spare.</p>
    <table>
      <tr><td>Atlas Points</td><td><b>${formatNumber(state.resources.points)}</b></td><td>Sols left</td><td><b>${state.resources.solsLeft}</b></td></tr>
      <tr><td>Systems charted</td><td><b>${p.systemsCharted}</b></td><td>Planets scanned</td><td><b>${p.planetsScanned}</b></td></tr>
      <tr><td>Creatures logged</td><td><b>${p.creaturesLogged}</b></td><td>Artifacts</td><td><b>${p.artifacts}</b></td></tr>
    </table>
    <p style="text-align:center;margin-top:14px"><button id="victory-restart">NEW EXPEDITION — PRESS R</button></p>
  </div>`;
  document.getElementById("victory-restart").addEventListener("click", () => window.location.reload());
}

export function showDefeat(state, reason) {
  overlay().classList.add("show");
  const text = reason === "hull"
    ? "Meridian-9 breaks apart in the drift. The Guild will chart her wreck as a warning."
    : "The expedition window closes. Meridian-9 goes dark, her charts unfinished, somewhere in the Verge.";
  overlay().innerHTML = `<div class="sheet">
    <h1>EXPEDITION LOST</h1>
    <p style="text-align:center">${text}</p>
    <table>
      <tr><td>Atlas Points</td><td><b>${formatNumber(state.resources.points)}</b></td><td>Relics</td><td><b>${relicsHeld(state)}/5</b></td></tr>
      <tr><td>Systems charted</td><td><b>${state.stats.systemsCharted}</b></td><td>Planets scanned</td><td><b>${state.stats.planetsScanned}</b></td></tr>
    </table>
    <p style="text-align:center;margin-top:14px"><button id="defeat-restart">TRY AGAIN — PRESS R</button></p>
  </div>`;
  document.getElementById("defeat-restart").addEventListener("click", () => window.location.reload());
}

export function stationShopHtml(state) {
  const rows = UPGRADE_DEFS.map((d) => {
    const level = state.upgrades[d.id];
    const cost = level >= d.max ? null : upgradeCost(d, level);
    const afford = cost !== null && state.resources.data >= cost;
    return `<div class="shop-row"><span><b>${d.name}</b> Lv ${level}/${d.max}<br><small>${d.blurb}</small></span>
      <button data-upgrade="${d.id}" ${afford ? "" : "disabled"}>${cost === null ? "MAX" : cost + " Data"}</button></div>`;
  }).join("");
  return `<p>Guild station services. Data on hand: <b>${formatNumber(state.resources.data)}</b></p>
    <div class="shop-row"><span><b>Refuel</b> to full</span><button data-service="refuel" ${state.resources.data >= refuelCost(state) ? "" : "disabled"}>${refuelCost(state)} Data</button></div>
    <div class="shop-row"><span><b>Repair</b> hull to full</span><button data-service="repair" ${state.resources.data >= repairCost(state) ? "" : "disabled"}>${repairCost(state)} Data</button></div>
    ${rows}`;
}
