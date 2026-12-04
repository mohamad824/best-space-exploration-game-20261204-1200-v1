// Surface artifacts and samples: farther finds pay more, relics trigger the
// big discovery moment, and cargo racks raise every value.

import { cargoValueFactor } from "./economy-upgrades.js";

export function artifactDisplayValue(state, artifact) {
  return Math.round(artifact.value * cargoValueFactor(state));
}

export function nearestArtifact(surface, walker, range = 46) {
  let best = null, bestD = range;
  for (const a of surface.artifacts) {
    if (a.taken) continue;
    const d = Math.hypot(a.x - walker.x, a.y - walker.y);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

export function collectArtifact(state, artifact) {
  artifact.taken = true;
  const value = artifactDisplayValue(state, artifact);
  state.resources.data += value;
  state.stats.artifacts += 1;
  return value;
}

export function drawArtifacts(ctx, surface, camX, camY, time) {
  for (const a of surface.artifacts) {
    if (a.taken) continue;
    const x = a.x - camX, y = a.y - camY + Math.sin(time * 2.4 + a.x) * 2;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, a.isRelic ? 46 : 26);
    glow.addColorStop(0, a.isRelic ? "rgba(245,200,107,0.85)" : "rgba(127,227,212,0.6)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, a.isRelic ? 46 : 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = a.isRelic ? "#f5c86b" : "#7fe3d4";
    const s = a.isRelic ? 13 : 8;
    ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.7, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.7, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 1.2; ctx.stroke();
    if (a.isRelic) {
      ctx.font = "bold 12px Georgia, serif";
      ctx.fillStyle = "#ffe9b0";
      ctx.fillText("RELIC SIGNAL", x - 36, y - 24);
    }
  }
}
