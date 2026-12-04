// Deterministic hashing and seeded random streams. Every world in the
// expedition is derived from these, so a seed always rebuilds the same map.

export function hash32(value) {
  let h = (value >>> 0) || 1;
  h ^= h << 13; h >>>= 0;
  h ^= h >> 17;
  h ^= h << 5; h >>>= 0;
  h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function mixSeed(a, b) {
  return hash32((Math.imul(a >>> 0, 2654435761) ^ (b >>> 0)) >>> 0);
}

export function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFromSeed(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    sign() { return next() < 0.5 ? -1 : 1; },
  };
}

export function hash01(seed) {
  return hash32(seed) / 4294967296;
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

const SYL_A = ["ver", "ka", "tho", "mi", "ra", "sel", "an", "or", "il", "nu", "pha", "ze", "lo", "ta", "um", "is", "ek", "avo", "rin", "sol"];
const SYL_B = ["dine", "ra", "mis", "thea", "von", "lis", "kar", "une", "phor", "dex", "mia", "rion", "sath", "vel", "nor", "gath", "line", "mora", "xis", "bel"];
const SYL_C = ["", "", "is", "a", "on", " Prime", " Minor", " Deep", " Reach", " Drift"];

export function syllableName(seed) {
  const r = rngFromSeed(mixSeed(seed, 0x51ab));
  const raw = r.pick(SYL_A) + r.pick(SYL_B);
  const name = raw.charAt(0).toUpperCase() + raw.slice(1);
  return name + r.pick(SYL_C);
}

export function formatNumber(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
