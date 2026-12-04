// The 3D-projected galaxy map: rotating spiral, nebula washes, zone rings,
// route lines and star picking. Far stars are stride-sampled; charted and
// signal stars always draw in full.

import { GALAXY_RADIUS, SPECTRAL } from "./galaxy-gen.js";
import { isRelicSignalStar } from "./atlas-progress.js";

export function projectStar(state, index, width, height) {
  const g = state.galaxy;
  const { yaw, pitch, zoom } = state.cam;
  const x = g.xs[index], y = g.ys[index], z = g.zs[index];
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = x * cy - y * sy;
  const y1 = x * sy + y * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp;
  const z2 = y1 * sp + z * cp;
  const f = 260;
  const scale = (zoom * f) / (f + z2 * 0.55);
  return {
    x: width / 2 + x1 * scale,
    y: height / 2 + y2 * scale * 0.92,
    depth: z2,
    scale,
  };
}

function drawNebula(ctx, width, height, time) {
  const washes = [
    { x: 0.32, y: 0.4, r: 300, c: "rgba(64,52,140,0.20)" },
    { x: 0.66, y: 0.58, r: 340, c: "rgba(20,90,96,0.18)" },
    { x: 0.5, y: 0.5, r: 210, c: "rgba(190,120,40,0.16)" },
    { x: 0.78, y: 0.3, r: 200, c: "rgba(120,40,90,0.13)" },
  ];
  for (const w of washes) {
    const grad = ctx.createRadialGradient(width * w.x, height * w.y, 0, width * w.x, height * w.y, w.r);
    grad.addColorStop(0, w.c);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  void time;
}

function drawZoneRings(ctx, state, width, height) {
  const rings = [
    { r: 0.18, label: "CORE" },
    { r: 0.42, label: "INNER DRIFT" },
    { r: 0.70, label: "MID REACH" },
  ];
  ctx.font = "11px Georgia, serif";
  for (const ring of rings) {
    ctx.strokeStyle = "rgba(245,200,107,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let s = 0; s <= 72; s++) {
      const a = (s / 72) * Math.PI * 2;
      const fake = { xs: [Math.cos(a) * GALAXY_RADIUS * ring.r], ys: [Math.sin(a) * GALAXY_RADIUS * ring.r], zs: [0] };
      const saved = state.galaxy;
      state.galaxy = { ...saved, xs: fake.xs, ys: fake.ys, zs: fake.zs };
      const p = projectStar(state, 0, width, height);
      state.galaxy = saved;
      if (s === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    const labelAngle = -0.7;
    const saved = state.galaxy;
    state.galaxy = { ...saved, xs: [Math.cos(labelAngle) * GALAXY_RADIUS * ring.r], ys: [Math.sin(labelAngle) * GALAXY_RADIUS * ring.r], zs: [0] };
    const lp = projectStar(state, 0, width, height);
    state.galaxy = saved;
    ctx.fillStyle = "rgba(245,200,107,0.75)";
    ctx.fillText(ring.label, lp.x + 4, lp.y - 4);
  }
}

function drawCompass(ctx, width, height) {
  const cx = width - 52, cy = height - 52;
  ctx.strokeStyle = "rgba(245,200,107,0.6)";
  ctx.fillStyle = "rgba(245,200,107,0.85)";
  ctx.font = "11px Georgia, serif";
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
    ctx.stroke();
  }
  ctx.fillText("COREWARD", cx - 26, cy + 44);
}

export function drawGalaxyMap(ctx, state, width, height) {
  ctx.fillStyle = "#04081a";
  ctx.fillRect(0, 0, width, height);
  drawNebula(ctx, width, height, state.time);
  drawZoneRings(ctx, state, width, height);
  const g = state.galaxy;
  const stride = 2;

  for (let i = 0; i < g.count; i += stride) {
    const p = projectStar(state, i, width, height);
    if (p.x < -4 || p.x > width + 4 || p.y < -4 || p.y > height + 4) continue;
    const spec = SPECTRAL[g.spectral[i]];
    const charted = state.charted.has(i);
    ctx.globalAlpha = charted ? 0.95 : 0.66;
    ctx.fillStyle = charted ? spec.color : spec.color;
    const size = charted ? 2.3 : 1.6;
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;

  // Charted systems in full detail with a soft glow.
  for (const i of state.charted) {
    const p = projectStar(state, i, width, height);
    const spec = SPECTRAL[g.spectral[i]];
    ctx.fillStyle = spec.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(127,227,212,0.7)";
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.stroke();
  }

  // Plotted route drawn over the star field so the course reads clearly.
  if (state.route && state.selectedStar !== null) {
    const a = projectStar(state, state.shipStar, width, height);
    const b = projectStar(state, state.selectedStar, width, height);
    ctx.strokeStyle = "rgba(20,12,2,0.85)";
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = state.route.canJump ? "#f5c86b" : "#ff8a5c";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath(); ctx.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Relic-signal star pulses amber.
  const pulse = 6 + Math.sin(state.time * 3.2) * 2.5;
  for (let r = 0; r < 5; r++) {
    if (state.relics[r]) continue;
    const i = state.relicStars[r];
    if (!isRelicSignalStar(state, i)) continue;
    const p = projectStar(state, i, width, height);
    ctx.strokeStyle = "#f5c86b";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, pulse + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f5c86b";
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.font = "bold 12px Georgia, serif";
    ctx.fillText("RELIC SIGNAL", p.x + 12, p.y - 12);
  }

  // Core Beacon.
  const bp = projectStar(state, g.beaconIndex, width, height);
  ctx.fillStyle = "#fff3d0";
  ctx.beginPath(); ctx.arc(bp.x, bp.y, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,243,208,0.8)";
  ctx.beginPath(); ctx.arc(bp.x, bp.y, 8 + Math.sin(state.time * 2) * 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("CORE BEACON", bp.x + 12, bp.y + 4);

  // Ship marker.
  const sp = projectStar(state, state.shipStar, width, height);
  ctx.fillStyle = "#7fe3d4";
  ctx.beginPath();
  ctx.moveTo(sp.x, sp.y - 8); ctx.lineTo(sp.x + 6, sp.y + 6); ctx.lineTo(sp.x - 6, sp.y + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7fe3d4";
  ctx.beginPath(); ctx.arc(sp.x, sp.y, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("MERIDIAN-9", sp.x - 96, sp.y + 16);

  if (state.selectedStar !== null && state.selectedStar !== state.shipStar) {
    const tp = projectStar(state, state.selectedStar, width, height);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(tp.x, tp.y, 9, 0, Math.PI * 2); ctx.stroke();
  }
  drawCompass(ctx, width, height);
}

export function pickStarAt(state, mx, my, width, height) {
  let best = -1, bestD = 16 * 16;
  for (let i = 0; i < state.galaxy.count; i++) {
    const p = projectStar(state, i, width, height);
    const dx = p.x - mx, dy = p.y - my;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}
