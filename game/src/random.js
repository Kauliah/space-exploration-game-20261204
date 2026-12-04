// Starward Survey — a small seeded random generator.
// One file, one job: deterministic randomness so a seed always rebuilds
// the same Reach, and the screenshots always show the same sky.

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

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A starfield that never changes for a given seed: a few hundred stars
// scattered over the whole system, each with a size and a twinkle phase.
export function makeStars(seed, count, span) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: range(rng, -span, span),
      y: range(rng, -span, span),
      r: range(rng, 0.6, 2.2),
      phase: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.25,
    });
  }
  return stars;
}

// A few soft nebula clouds, drawn as radial gradients, fixed by the seed.
export function makeNebulae(seed) {
  const rng = mulberry32(seed ^ 0x51ed);
  const hues = ['#2a1a5e', '#123a5e', '#4a1a3a', '#0e3a34'];
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    clouds.push({
      x: range(rng, -1700, 1700),
      y: range(rng, -1400, 1400),
      r: range(rng, 420, 800),
      color: pick(rng, hues),
    });
  }
  return clouds;
}
