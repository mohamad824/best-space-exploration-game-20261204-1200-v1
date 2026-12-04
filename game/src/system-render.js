// System flight rendering: the star, planets with terminator shading,
// bands, rings and moons, the station, pickups and orbit guides.

import { SPECTRAL } from "./galaxy-gen.js";
import { stationPosition } from "./planet-gen.js";

function drawStarfield(ctx, camX, camY, width, height) {
  ctx.fillStyle = "#04081a";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgba(220,232,255,0.7)";
  for (let i = 0; i < 130; i++) {
    const x = ((i * 197 + 31 - camX * 0.12) % width + width) % width;
    const y = ((i * 263 + 47 - camY * 0.12) % height + height) % height;
    const s = i % 5 === 0 ? 2 : 1.2;
    ctx.fillRect(x, y, s, s);
  }
}

export function drawCentralStar(ctx, state, camX, camY, time) {
  const info = SPECTRAL[state.galaxy.spectral[state.system.starIndex]];
  const x = -camX, y = -camY;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 130);
  glow.addColorStop(0, "rgba(255,240,200,0.95)");
  glow.addColorStop(0.25, info.color + "cc");
  glow.addColorStop(1, "rgba(255,200,100,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff6dd";
  ctx.beginPath(); ctx.arc(x, y, 26 + Math.sin(time * 2) * 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = info.color;
  ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill();
}

function drawPlanetDisc(ctx, planet, x, y, time) {
  const r = planet.radius;
  const lightAngle = Math.atan2(-planet.y, -planet.x);
  // Ring behind the disc.
  if (planet.hasRing) {
    ctx.strokeStyle = "rgba(232,217,174,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.42, -0.32, Math.PI, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = planet.colors[0];
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Bands and surface features per type.
  if (planet.typeKey === "gas") {
    for (let b = 0; b < 6; b++) {
      ctx.fillStyle = planet.colors[b % planet.colors.length];
      const by = y - r + (b / 6) * r * 2;
      ctx.fillRect(x - r, by, r * 2, r * 0.34);
    }
    ctx.fillStyle = "rgba(200,90,40,0.8)";
    ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.3, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (planet.typeKey === "rust" || planet.typeKey === "lava") {
    ctx.fillStyle = planet.colors[1];
    for (let c = 0; c < 7; c++) {
      const cx = x + Math.sin(c * 2.7 + planet.seed) * r * 0.6;
      const cy = y + Math.cos(c * 1.9 + planet.seed) * r * 0.55;
      ctx.beginPath(); ctx.arc(cx, cy, r * (0.1 + (c % 3) * 0.05), 0, Math.PI * 2); ctx.fill();
    }
  } else if (planet.typeKey === "ocean" || planet.typeKey === "fungal") {
    ctx.fillStyle = planet.colors[1];
    for (let c = 0; c < 5; c++) {
      const cx = x + Math.sin(c * 3.1 + planet.seed) * r * 0.55;
      const cy = y + Math.cos(c * 2.3 + planet.seed) * r * 0.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.34, r * 0.2, c, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = planet.colors[1];
    for (let c = 0; c < 6; c++) {
      const cx = x + Math.sin(c * 4.1 + planet.seed) * r * 0.6;
      const cy = y + Math.cos(c * 3.3 + planet.seed) * r * 0.55;
      ctx.fillRect(cx - 2, cy - 8, 4, 16);
    }
  }
  // Terminator: night side away from the star.
  const tx = x + Math.cos(lightAngle) * r * 0.4;
  const ty = y + Math.sin(lightAngle) * r * 0.4;
  const shade = ctx.createRadialGradient(tx, ty, r * 0.1, x, y, r * 1.35);
  shade.addColorStop(0, "rgba(255,255,240,0.28)");
  shade.addColorStop(0.55, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(2,4,16,0.88)");
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Specular glint for ocean and glass worlds.
  if (planet.typeKey === "ocean" || planet.typeKey === "glass") {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(tx, ty, r * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(243,233,207,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // Ring front arc.
  if (planet.hasRing) {
    ctx.strokeStyle = "rgba(245,220,160,0.85)";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.42, -0.32, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = "rgba(200,170,110,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.95, r * 0.48, -0.32, 0, Math.PI); ctx.stroke();
  }
  // Moons.
  for (let m = 0; m < planet.moons; m++) {
    const a = time * (0.5 + m * 0.23) + planet.seed + m * 2.1;
    const mx = x + Math.cos(a) * (r + 20 + m * 11);
    const my = y + Math.sin(a) * (r + 20 + m * 11) * 0.7;
    ctx.fillStyle = "#cfd8dc";
    ctx.beginPath(); ctx.arc(mx, my, 4.5 - m * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  void time;
}

export function drawSystem(ctx, state, camX, camY, width, height) {
  const system = state.system;
  drawStarfield(ctx, camX, camY, width, height);
  // Orbit guides.
  ctx.strokeStyle = "rgba(159,216,210,0.16)";
  ctx.lineWidth = 1;
  for (const p of system.planets) {
    ctx.beginPath();
    ctx.ellipse(-camX, -camY, p.orbitRadius, p.orbitRadius * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawCentralStar(ctx, state, camX, camY, state.time);
  for (const p of system.planets) {
    drawPlanetDisc(ctx, p, p.x - camX, p.y - camY, state.time);
    ctx.font = "12px Georgia, serif";
    ctx.fillStyle = p.scanned ? "#7fe3d4" : "rgba(243,233,207,0.85)";
    ctx.fillText(p.scanned ? p.name : "Unscanned world", p.x - camX - 24, p.y - camY + p.radius + 18);
  }
  if (system.hasStation) {
    const s = stationPosition(system);
    const x = s.x - camX, y = s.y - camY;
    ctx.strokeStyle = "#f5c86b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.stroke();
    ctx.fillStyle = "#f5c86b";
    ctx.fillRect(x - 30, y - 4, 8, 8); ctx.fillRect(x + 22, y - 4, 8, 8);
    ctx.font = "bold 12px Georgia, serif";
    ctx.fillText("GUILD STATION — E to dock", x - 62, y - 26);
  }
  for (const pk of system.pickups) {
    if (pk.taken) continue;
    const x = pk.x - camX, y = pk.y - camY + Math.sin(state.time * 2 + pk.bob) * 3;
    if (pk.kind === "fuel") {
      ctx.fillStyle = "#f5c86b";
      ctx.fillRect(x - 6, y - 8, 12, 16);
      ctx.fillStyle = "#8a5a12";
      ctx.fillRect(x - 6, y - 2, 12, 3);
    } else {
      ctx.fillStyle = "#7fe3d4";
      ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
    }
  }
}
