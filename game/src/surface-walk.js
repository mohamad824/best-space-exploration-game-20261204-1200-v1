// The suited walker: movement, the lamp cone, and oxygen that drains with
// every step away from the lander.

import { oxygenMax } from "./economy-upgrades.js";

export function createWalker(surface, state) {
  return {
    x: surface.lander.x + 40, y: surface.lander.y + 30,
    vx: 0, vy: 0, angle: -0.6, moving: false,
    oxygen: oxygenMax(state), oxygenMax: oxygenMax(state),
  };
}

export function updateWalker(walker, surface, move, dt) {
  walker.moving = move.x !== 0 || move.y !== 0;
  const speed = 150;
  walker.vx = move.x * speed;
  walker.vy = move.y * speed;
  if (walker.moving) walker.angle = Math.atan2(move.y, move.x);
  walker.x = Math.max(20, Math.min(surface.width - 20, walker.x + walker.vx * dt));
  walker.y = Math.max(20, Math.min(surface.height - 20, walker.y + walker.vy * dt));
  const drain = walker.moving ? 1.5 : 0.85;
  walker.oxygen = Math.max(0, walker.oxygen - drain * dt);
  return walker.oxygen;
}

export function drawWalker(ctx, walker, camX, camY, time) {
  const x = walker.x - camX, y = walker.y - camY;
  // Lamp cone.
  ctx.save();
  const cone = ctx.createRadialGradient(x, y, 0, x, y, 230);
  cone.addColorStop(0, "rgba(255,240,190,0.36)");
  cone.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, 230, walker.angle - 0.62, walker.angle + 0.62);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Suit shadow and body.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(x + 5, y + 15, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  const bob = walker.moving ? Math.sin(time * 10) * 2 : 0;
  ctx.fillStyle = "#e8d9ae";
  ctx.beginPath(); ctx.arc(x, y + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5a12"; ctx.lineWidth = 2.4; ctx.stroke();
  // Helmet visor toward facing.
  const vx = x + Math.cos(walker.angle) * 5, vy = y + bob + Math.sin(walker.angle) * 5;
  ctx.fillStyle = "#2e8fa3";
  ctx.beginPath(); ctx.arc(vx, vy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#dff6ff";
  ctx.beginPath(); ctx.arc(vx - 2, vy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
  // Backpack tanks.
  ctx.fillStyle = "#7fe3d4";
  ctx.fillRect(x - Math.cos(walker.angle) * 14 - 4, y + bob - Math.sin(walker.angle) * 14 - 6, 8, 13);
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillStyle = "#fff6dd";
  ctx.fillText("SURVEYOR", x - 26, y - 20);
}
