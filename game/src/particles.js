// A small pooled particle system: engine plume, discovery bursts, drift
// streaks and surface sparkles all draw from the same pool.

export class ParticleField {
  constructor(capacity = 900) {
    this.items = [];
    this.capacity = capacity;
  }

  spawn(x, y, vx, vy, life, size, color, drag = 0.98) {
    if (this.items.length >= this.capacity) this.items.shift();
    this.items.push({ x, y, vx, vy, life, maxLife: life, size, color, drag });
  }

  burst(x, y, count, colors, speed = 160, life = 1.1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.25 + Math.random() * 0.75);
      this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.5 + Math.random() * 0.8),
        1.5 + Math.random() * 2.5, colors[i % colors.length], 0.96);
    }
  }

  plume(x, y, angle, strength) {
    const spread = 0.32;
    const a = angle + (Math.random() - 0.5) * spread;
    const s = 120 + Math.random() * 140 * strength;
    this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.35 + Math.random() * 0.4,
      2 + Math.random() * 3, Math.random() < 0.6 ? "#7fe3d4" : "#f5c86b", 0.94);
  }

  update(dt) {
    const keep = [];
    for (const p of this.items) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= p.drag; p.vy *= p.drag;
      keep.push(p);
    }
    this.items = keep;
  }

  draw(ctx, camX, camY) {
    for (const p of this.items) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y - camY, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear() { this.items = []; }
}

export function drawDriftStreaks(ctx, ship, width, height) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 30) return;
  ctx.strokeStyle = "rgba(159,216,210,0.35)";
  ctx.lineWidth = 1.5;
  const dx = -ship.vx / speed, dy = -ship.vy / speed;
  for (let i = 0; i < 14; i++) {
    const x = ((i * 173 + 60) % width);
    const y = ((i * 211 + 40) % height);
    const len = Math.min(46, speed * 0.16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * len, y + dy * len);
    ctx.stroke();
  }
}
