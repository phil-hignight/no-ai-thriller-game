/**
 * Seeded PRNG using mulberry32.
 * All randomness in the simulation flows through this.
 */
export function createPRNG(seed) {
  let state = seed | 0;

  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    nextRange(min, max) {
      return min + next() * (max - min);
    },
    nextInt(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    getSeed() {
      return seed;
    },
  };
}
