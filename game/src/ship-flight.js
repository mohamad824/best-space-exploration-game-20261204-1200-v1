// Meridian-9 in system flight: thrust, inertia, damping and the drawn
// silhouette — arrow hull, twin fins, glowing drive.

export function createShip() {
  return { x: -260, y: 120, vx: 30, vy: -8, angle: -0.4, thrusting: false, radius: 13 };
}

export function updateShip(ship, thrust, dt, particles) {
  const accel = 230;
  ship.thrusting = thrust.x !== 0 || thrust.y !== 0;
  if (ship.thrusting) {
    ship.vx += thrust.x * accel * dt;
    ship.vy += thrust.y * accel * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
    if (particles) {
      const bx = ship.x - Math.cos(ship.angle) * 14;
      const by = ship.y - Math.sin(ship.angle) * 14;
      particles.plume(bx, by, ship.angle + Math.PI, 1);
      particles.plume(bx, by, ship.angle + Math.PI, 0.7);
    }
  }
  const damping = Math.pow(0.55, dt);
  ship.vx *= damping; ship.vy *= damping;
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = 300;
  if (speed > maxSpeed) { ship.vx *= maxSpeed / speed; ship.vy *= maxSpeed / speed; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const bound = 1250;
  ship.x = Math.max(-bound, Math.min(bound, ship.x));
  ship.y = Math.max(-bound, Math.min(bound, ship.y));
  return speed;
}

export function drawShip(ctx, ship, camX, camY, time) {
  const x = ship.x - camX, y = ship.y - camY;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Drive glow.
  const glow = ship.thrusting ? 0.9 : 0.45 + Math.sin(time * 6) * 0.08;
  const grad = ctx.createRadialGradient(-14, 0, 0, -14, 0, 20);
  grad.addColorStop(0, `rgba(127,227,212,${glow})`);
  grad.addColorStop(1, "rgba(127,227,212,0)");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(-14, 0, 20, 0, Math.PI * 2); ctx.fill();
  // Twin fins.
  ctx.fillStyle = "#8a5a12";
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-16, -14); ctx.lineTo(-12, -3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-16, 14); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
  // Arrow hull.
  ctx.fillStyle = "#e8d9ae";
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-4, -7); ctx.lineTo(-12, -3); ctx.lineTo(-12, 3); ctx.lineTo(-4, 7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5a471e"; ctx.lineWidth = 1.2; ctx.stroke();
  // Canopy and drive core.
  ctx.fillStyle = "#2e8fa3";
  ctx.beginPath(); ctx.arc(6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7fe3d4";
  ctx.beginPath(); ctx.arc(-11, 0, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
