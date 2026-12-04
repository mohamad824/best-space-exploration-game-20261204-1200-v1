// System hazards: drifting mines and telegraphed solar-flare waves that
// sweep outward from the star. Both cost hull; shielding blunts them.

import { damageFactor } from "./economy-upgrades.js";

export function updateMines(system, ship, dt, onHit) {
  for (const mine of system.mines) {
    if (!mine.armed) continue;
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.pulse += dt * 3;
    const dx = ship.x - mine.x, dy = ship.y - mine.y;
    if (dx * dx + dy * dy < 30 * 30) {
      mine.armed = false;
      onHit(12, "mine", mine.x, mine.y);
    }
  }
}

export function updateFlare(system, ship, state, dt, onHit, onWarn) {
  const flare = system.flare;
  flare.timer -= dt;
  if (flare.phase === "idle" && flare.timer <= 0) {
    flare.phase = "warn"; flare.timer = 2.2;
    onWarn();
  } else if (flare.phase === "warn" && flare.timer <= 0) {
    flare.phase = "wave"; flare.radius = 60; flare.timer = 3.4; flare.hitDone = false;
  } else if (flare.phase === "wave") {
    flare.radius += 260 * dt;
    const shipDist = Math.hypot(ship.x, ship.y);
    if (!flare.hitDone && Math.abs(shipDist - flare.radius) < 26) {
      flare.hitDone = true;
      onHit(Math.round(10 * damageFactor(state)), "flare", ship.x, ship.y);
    }
    if (flare.timer <= 0) { flare.phase = "idle"; flare.timer = 11 + Math.random() * 8; }
  }
}

export function drawMines(ctx, system, camX, camY) {
  for (const mine of system.mines) {
    if (!mine.armed) continue;
    const x = mine.x - camX, y = mine.y - camY;
    ctx.fillStyle = "#3a2030";
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ff8a5c"; ctx.lineWidth = 1.4;
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + mine.pulse * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
      ctx.stroke();
    }
    const blink = Math.sin(mine.pulse * 2) > 0;
    ctx.fillStyle = blink ? "#ff5c3a" : "#7a2a1a";
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawFlare(ctx, system, camX, camY, width) {
  const flare = system.flare;
  const sx = -camX, sy = -camY;
  if (flare.phase === "warn") {
    ctx.strokeStyle = "rgba(255,138,92,0.9)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const r = 90 + i * 26 + Math.sin(flare.timer * 10) * 3;
      ctx.beginPath();
      ctx.arc(sx, sy, r, -0.5, 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = "#ff9d7a";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText("FLARE INBOUND", sx + 80, sy - 70);
    // Warning chevron at the top edge.
    ctx.fillStyle = "#ff8a5c";
    ctx.beginPath();
    ctx.moveTo(width / 2 - 14, 14); ctx.lineTo(width / 2 + 14, 14); ctx.lineTo(width / 2, 30);
    ctx.closePath(); ctx.fill();
  } else if (flare.phase === "wave") {
    ctx.strokeStyle = "rgba(255,170,90,0.85)";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(sx, sy, flare.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,220,150,0.5)";
    ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(sx, sy, flare.radius, 0, Math.PI * 2); ctx.stroke();
  }
}
