// HUD, cards and banners: the always-visible resource bars, the survey
// card that answers scans and routes, and full-width discovery banners.

import { formatNumber } from "./rng.js";
import { relicsHeld } from "./atlas-progress.js";

const el = (id) => document.getElementById(id);

export function renderHud(state) {
  const r = state.resources;
  el("fuel-bar").style.width = `${Math.max(0, (r.fuel / r.fuelMax) * 100)}%`;
  el("hull-bar").style.width = `${Math.max(0, (r.hull / r.hullMax) * 100)}%`;
  el("fuel-num").textContent = Math.round(r.fuel);
  el("hull-num").textContent = Math.round(r.hull);
  el("stat-data").textContent = formatNumber(r.data);
  el("stat-relics").textContent = `${relicsHeld(state)}/5`;
  el("stat-sols").textContent = Math.max(0, r.solsLeft);
  el("stat-points").textContent = formatNumber(r.points);
  el("stat-chain").textContent = `×${r.chain}`;
  if (state.surface && state.walker) {
    el("o2-bar").style.width = `${(state.walker.oxygen / state.walker.oxygenMax) * 100}%`;
    el("o2-num").textContent = Math.round(state.walker.oxygen);
  }
  document.body.classList.toggle("surface-mode", state.mode === "surface");
  const tags = { galaxy: "GALAXY MAP", system: "SYSTEM FLIGHT", surface: "SURFACE SURVEY", atlas: "ATLAS", title: "EXPEDITION BRIEF", victory: "EXPEDITION COMPLETE", defeat: "EXPEDITION LOST" };
  el("mode-tag").textContent = tags[state.mode] || "GALAXY MAP";
}

export function showBanner(title, sub, seconds = 4) {
  const banner = el("banner");
  el("banner-title").textContent = title;
  el("banner-sub").textContent = sub;
  banner.classList.remove("hidden");
  banner.dataset.until = String(performance.now() + seconds * 1000);
}

export function updateBanner(state) {
  const banner = el("banner");
  if (state.frozen) return;
  if (!banner.classList.contains("hidden") && performance.now() > Number(banner.dataset.until || 0)) {
    banner.classList.add("hidden");
  }
}

export function setRibbon(text) {
  const ribbon = el("ribbon");
  if (!text) { ribbon.classList.add("hidden"); return; }
  ribbon.textContent = text;
  ribbon.classList.remove("hidden");
}

export function renderCard(title, rows, actionsHtml = "") {
  el("card-title").textContent = title;
  el("card-body").innerHTML = rows.map(([k, v, cls]) =>
    `<div class="row"><span>${k}</span><b class="${cls || ""}">${v}</b></div>`).join("");
  el("card-actions").innerHTML = actionsHtml;
}

export function renderCardHtml(title, html, actionsHtml = "") {
  el("card-title").textContent = title;
  el("card-body").innerHTML = html;
  el("card-actions").innerHTML = actionsHtml;
}

export function setHelp(text) {
  el("help-text").textContent = text;
}

export function setCounts(state) {
  el("counts").textContent =
    `Verge Spiral catalogue: ${formatNumber(state.galaxy.count)} stars · ${formatNumber(state.galaxy.totalPlanets)} chartable planets · Seed ${state.seed} · Recover 5 relics, then reach the Core Beacon within 40 sols.`;
}
