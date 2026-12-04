// Data economy and the five Guild upgrades bought at stations. Each level
// opens deeper routes: range reaches the Core, shields blunt radiation.

export const UPGRADE_DEFS = [
  { id: "engine", name: "Engine Range", max: 5, baseCost: 140, blurb: "+4 pc jump range per level. Level 2 opens the Core gate." },
  { id: "scanner", name: "Scanner Array", max: 5, baseCost: 110, blurb: "Faster, longer scans. +25% scan speed per level." },
  { id: "suit", name: "Suit Oxygen", max: 5, baseCost: 100, blurb: "+30 oxygen per level for longer surface walks." },
  { id: "cargo", name: "Cargo Racks", max: 5, baseCost: 90, blurb: "+20% sample and artifact value per level." },
  { id: "shield", name: "Hull Shielding", max: 5, baseCost: 120, blurb: "Halves flare and mine damage at level 2, more beyond." },
];

export function upgradeCost(def, level) {
  return Math.round(def.baseCost * Math.pow(1.55, level));
}

export function maxJumpRangePc(state) {
  return 14 + state.upgrades.engine * 4;
}

export function scanSpeedFactor(state) {
  return 1 + state.upgrades.scanner * 0.25;
}

export function scanRangePx(state) {
  return 170 + state.upgrades.scanner * 22;
}

export function oxygenMax(state) {
  return 100 + state.upgrades.suit * 30;
}

export function cargoValueFactor(state) {
  return 1 + state.upgrades.cargo * 0.2 + state.flags.sampleBonus;
}

export function damageFactor(state) {
  const s = state.upgrades.shield;
  return s >= 4 ? 0.3 : s >= 2 ? 0.5 : s >= 1 ? 0.75 : 1;
}

export function coreGateOpen(state) {
  return state.upgrades.engine >= 2;
}

export function buyUpgrade(state, id) {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return { ok: false, reason: "Unknown fitting." };
  const level = state.upgrades[id];
  if (level >= def.max) return { ok: false, reason: "Already at Guild maximum." };
  const cost = upgradeCost(def, level);
  if (state.resources.data < cost) return { ok: false, reason: "Not enough Data." };
  state.resources.data -= cost;
  state.upgrades[id] = level + 1;
  return { ok: true, cost, level: level + 1, name: def.name };
}

export function refuelCost(state) {
  const missing = state.resources.fuelMax - state.resources.fuel;
  return Math.max(0, Math.ceil(missing * 0.6));
}

export function repairCost(state) {
  const missing = state.resources.hullMax - state.resources.hull;
  return Math.max(0, Math.ceil(missing * 0.5));
}
