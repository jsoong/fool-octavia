// JOB is set by `npm run check <number>`. Checks for later jobs wait until you get there.
export const JOB = Number(process.env.JOB || 0);
export const need = (job) => JOB >= job;

/** A stand-in for localStorage. */
export function memory(start = {}) {
  const data = { ...start };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = String(v)),
    removeItem: (k) => void delete data[k],
  };
}

/** A seeded random number maker, so every run is the same. */
export function seeded(a = 1) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
