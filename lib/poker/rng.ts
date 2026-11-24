// Seeded randomness. Every deck, bot decision and final is reproducible from a seed,
// so a result can be re-run to check it, and a test run is the same every time.

export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [0, n). */
  int(n: number): number;
}

type SeedPart = string | number;

/** FNV-1a over the joined parts. Cheap, stable across browsers and Node. */
export function hashSeed(...parts: SeedPart[]): number {
  const s = parts.join("|");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** sfc32: fast, small state, good statistical quality for simulations. */
export function makeRng(...seed: SeedPart[]): Rng {
  let a = hashSeed(...seed, "a");
  let b = hashSeed(...seed, "b");
  let c = hashSeed(...seed, "c");
  let d = 1;
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next(); // mix the seed in before use
  return { next, int: (n) => Math.floor(next() * n) };
}
