// Seeded random numbers (mulberry32) so staged scenes reproduce exactly.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function chance(rng, probability) {
  return rng() < probability;
}

// A random unit-ish vector with a downward bias, for drifting embers.
export function driftVector(rng, speed) {
  const angle = Math.PI / 2 + range(rng, -0.55, 0.55);
  return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
}
