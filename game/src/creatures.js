// Procedural surface creatures: grazers that flee, spitters that hazard,
// gliders that circle. Each carries a generated name and a behavior note.

import { mixSeed, rngFromSeed, syllableName } from "./rng.js";

const KINDS = [
  { id: "grazer", label: "dune grazer", note: "Browses spore tufts; bolts at a lamp's edge." },
  { id: "spitter", label: "glass spitter", note: "Lobs stinging glass beads at anything warm." },
  { id: "glider", label: "dusk glider", note: "Circles thermals, calling in two soft notes." },
];

export function createCreatures(surface, count = 7) {
  const rng = rngFromSeed(mixSeed(surface.planet.seed, 0xc7ea));
  const creatures = [];
  for (let i = 0; i < count; i++) {
    const kind = KINDS[i % KINDS.length];
    const seed = mixSeed(surface.planet.seed, 900 + i * 37);
    creatures.push({
      kind: kind.id, kindLabel: kind.label, note: kind.note,
      name: syllableName(seed) + " " + kind.label.split(" ")[1],
      seed,
      x: rng.range(120, surface.width - 120),
      y: rng.range(120, surface.height - 120),
      vx: 0, vy: 0, angle: rng.range(0, Math.PI * 2),
      wanderTimer: rng.range(1, 4), orbitPhase: rng.range(0, 6),
      scanned: false, scanProgress: 0, spitTimer: rng.range(2, 4),
    });
  }
  return creatures;
}

export function updateCreatures(creatures, walker, dt, onSpitHit) {
  for (const c of creatures) {
    c.wanderTimer -= dt;
    if (c.wanderTimer <= 0) {
      c.wanderTimer = 2 + Math.random() * 3;
      c.angle = Math.random() * Math.PI * 2;
    }
    const dx = c.x - walker.x, dy = c.y - walker.y;
    const dist = Math.hypot(dx, dy);
    if (c.kind === "grazer") {
      if (dist < 130) { c.vx = (dx / (dist || 1)) * 120; c.vy = (dy / (dist || 1)) * 120; }
      else { c.vx = Math.cos(c.angle) * 26; c.vy = Math.sin(c.angle) * 26; }
    } else if (c.kind === "glider") {
      c.orbitPhase += dt * 0.9;
      const cx = walker.x + Math.cos(c.orbitPhase) * 190;
      const cy = walker.y + Math.sin(c.orbitPhase) * 150;
      c.vx = (cx - c.x) * 1.4; c.vy = (cy - c.y) * 1.4;
    } else {
      c.vx = Math.cos(c.angle) * 18; c.vy = Math.sin(c.angle) * 18;
      c.spitTimer -= dt;
      if (dist < 150 && c.spitTimer <= 0) {
        c.spitTimer = 2.6;
        onSpitHit(c);
      }
    }
    c.x += c.vx * dt; c.y += c.vy * dt;
  }
}

export function drawCreature(ctx, c, camX, camY, time) {
  const x = c.x - camX, y = c.y - camY;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3);
  if (c.kind === "grazer") {
    ctx.fillStyle = "#c9b458";
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a7a34";
    ctx.beginPath(); ctx.arc(14, -4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5a4d1e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-10, 15); ctx.moveTo(8, 8); ctx.lineTo(10, 15); ctx.stroke();
  } else if (c.kind === "spitter") {
    ctx.fillStyle = "#9fb2b8";
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e6eef0";
    ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7e939c";
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + time;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); ctx.stroke();
    }
  } else {
    const flap = Math.sin(time * 7 + c.orbitPhase) * 7;
    ctx.fillStyle = "#7a5fd0";
    ctx.beginPath(); ctx.moveTo(-20, -flap); ctx.lineTo(0, 2); ctx.lineTo(20, -flap); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#cdbcf5";
    ctx.beginPath(); ctx.arc(0, 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (c.scanned) {
    ctx.font = "bold 12px Georgia, serif";
    ctx.fillStyle = "#7fe3d4";
    ctx.fillText(c.name, x - 30, y - 24);
  }
  if (c.scanProgress > 0 && !c.scanned) {
    ctx.strokeStyle = "#f5c86b"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + c.scanProgress * Math.PI * 2); ctx.stroke();
  }
}
