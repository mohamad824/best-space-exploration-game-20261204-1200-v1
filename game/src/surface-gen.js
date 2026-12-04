// Procedural planet surfaces: value-noise biomes — crystal fields, rust
// dunes, fungal groves, glass plains and ruins — with decor and the lander.

import { mixSeed, rngFromSeed } from "./rng.js";

export const TILE = 34;
export const GRID_W = 58;
export const GRID_H = 42;

export const BIOMES = {
  crystal: { label: "Crystal Fields", ground: "#3d2f66", accent: "#a68fe8" },
  dunes: { label: "Rust Dunes", ground: "#6e3a22", accent: "#d98a52" },
  grove: { label: "Fungal Groves", ground: "#274a2c", accent: "#a8cc8a" },
  glass: { label: "Glass Plains", ground: "#4d5d63", accent: "#cfe6ec" },
  ruins: { label: "Cartographer Ruins", ground: "#4a4232", accent: "#e8d9ae" },
};

function makeNoise(rng, cells) {
  const grid = [];
  for (let y = 0; y <= cells; y++) {
    grid.push([]);
    for (let x = 0; x <= cells; x++) grid[y].push(rng.next());
  }
  return (u, v) => {
    const gx = u * cells, gy = v * cells;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = grid[y0][x0], b = grid[y0][x0 + 1], c = grid[y0 + 1][x0], d = grid[y0 + 1][x0 + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

const BIOME_BY_PLANET = {
  ocean: ["glass", "grove", "crystal"],
  rust: ["dunes", "ruins", "glass"],
  crystal: ["crystal", "glass", "ruins"],
  fungal: ["grove", "crystal", "dunes"],
  glass: ["glass", "crystal", "ruins"],
  ice: ["glass", "crystal", "grove"],
};

export function generateSurface(planet, hasRelic) {
  const rng = rngFromSeed(mixSeed(planet.seed, 0x5f1));
  const noiseA = makeNoise(rng, 7);
  const noiseB = makeNoise(rng, 11);
  const palette = BIOME_BY_PLANET[planet.typeKey] || ["dunes", "grove", "glass"];
  const tiles = [];
  const decor = [];
  for (let y = 0; y < GRID_H; y++) {
    tiles.push([]);
    for (let x = 0; x < GRID_W; x++) {
      const n = noiseA(x / GRID_W, y / GRID_H) * 0.65 + noiseB(x / GRID_W, y / GRID_H) * 0.35;
      let biome = palette[0];
      if (n > 0.62) biome = palette[1];
      if (n > 0.78) biome = palette[2];
      if (rng.chance(0.012)) biome = "ruins";
      tiles[y].push(biome);
      if (rng.chance(0.32)) {
        decor.push({ x: x * TILE + rng.range(4, TILE - 4), y: y * TILE + rng.range(4, TILE - 4), biome, kind: rng.int(0, 2), size: rng.range(5, 13) });
      }
    }
  }
  const lander = { x: GRID_W * TILE * 0.5, y: GRID_H * TILE * 0.62 };
  const artifacts = [];
  const artifactCount = rng.int(4, 6);
  for (let i = 0; i < artifactCount; i++) {
    const ax = rng.range(80, GRID_W * TILE - 80);
    const ay = rng.range(80, GRID_H * TILE - 80);
    const distFromLander = Math.hypot(ax - lander.x, ay - lander.y);
    artifacts.push({
      x: ax, y: ay, taken: false, isRelic: false,
      value: Math.round(30 + distFromLander * 0.12 + rng.next() * 40),
      biomeLabel: BIOMES[tiles[Math.floor(ay / TILE)][Math.floor(ax / TILE)]].label,
      name: rng.pick(["survey shard", "etched waystone", "brass orrery fragment", "star-chart tablet", "Guild seal", "lumen sample"]),
    });
  }
  if (hasRelic) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(520, 720);
    const rx = Math.max(70, Math.min(GRID_W * TILE - 70, lander.x + Math.cos(angle) * dist));
    const ry = Math.max(70, Math.min(GRID_H * TILE - 70, lander.y + Math.sin(angle) * dist));
    artifacts.push({
      x: rx, y: ry, taken: false, isRelic: true, value: 400,
      biomeLabel: BIOMES[tiles[Math.floor(ry / TILE)][Math.floor(rx / TILE)]].label,
      name: "Lost Cartographer Relic",
    });
  }
  return { planet, tiles, decor, lander, artifacts, width: GRID_W * TILE, height: GRID_H * TILE };
}

export function biomeAt(surface, x, y) {
  const tx = Math.max(0, Math.min(GRID_W - 1, Math.floor(x / TILE)));
  const ty = Math.max(0, Math.min(GRID_H - 1, Math.floor(y / TILE)));
  return surface.tiles[ty][tx];
}

export function drawSurface(ctx, surface, camX, camY, width, height) {
  const startX = Math.max(0, Math.floor(camX / TILE));
  const startY = Math.max(0, Math.floor(camY / TILE));
  const endX = Math.min(GRID_W - 1, Math.ceil((camX + width) / TILE));
  const endY = Math.min(GRID_H - 1, Math.ceil((camY + height) / TILE));
  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      const biome = BIOMES[surface.tiles[y][x]];
      ctx.fillStyle = biome.ground;
      ctx.fillRect(x * TILE - camX, y * TILE - camY, TILE + 1, TILE + 1);
      const shade = (x * 7 + y * 13) % 3;
      if (shade === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(x * TILE - camX, y * TILE - camY, TILE + 1, TILE + 1);
      } else if (shade === 1) {
        ctx.fillStyle = "rgba(0,0,0,0.10)";
        ctx.fillRect(x * TILE - camX, y * TILE - camY, TILE + 1, TILE + 1);
      }
    }
  }
  for (const d of surface.decor) {
    const x = d.x - camX, y = d.y - camY;
    if (x < -20 || y < -20 || x > width + 20 || y > height + 20) continue;
    const accent = BIOMES[d.biome].accent;
    ctx.fillStyle = accent;
    if (d.biome === "crystal") {
      ctx.beginPath(); ctx.moveTo(x, y - d.size); ctx.lineTo(x + d.size * 0.5, y + d.size * 0.5); ctx.lineTo(x - d.size * 0.5, y + d.size * 0.5); ctx.closePath(); ctx.fill();
    } else if (d.biome === "grove") {
      ctx.beginPath(); ctx.arc(x, y, d.size * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 1.5, y, 3, d.size * 0.6);
    } else if (d.biome === "ruins") {
      ctx.fillRect(x - d.size * 0.6, y - d.size * 0.4, d.size * 1.2, d.size * 0.8);
    } else if (d.biome === "dunes") {
      ctx.beginPath(); ctx.arc(x, y, d.size, Math.PI, 0); ctx.fill();
    } else {
      ctx.strokeStyle = accent; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - d.size, y); ctx.lineTo(x + d.size, y - d.size * 0.5); ctx.stroke();
    }
  }
  // Lander.
  const lx = surface.lander.x - camX, ly = surface.lander.y - camY;
  ctx.fillStyle = "#e8d9ae";
  ctx.beginPath(); ctx.moveTo(lx, ly - 22); ctx.lineTo(lx + 16, ly + 12); ctx.lineTo(lx - 16, ly + 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5a471e"; ctx.stroke();
  ctx.fillStyle = "#7fe3d4";
  ctx.beginPath(); ctx.arc(lx, ly - 4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f5c86b";
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("LANDER — E to lift off", lx - 52, ly - 30);
}
