// Small math helpers shared by every module. Everything that moves is a pure function of time, so any frame can be
// rendered alone, in any order, by any worker, and always looks the same.
export const W = 1920, H = 1080, FPS = 30;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = t => t * t * (3 - 2 * t);
export const DEG = Math.PI / 180;

export const ease = {
  lin: t => t,
  inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  out5: t => 1 - Math.pow(1 - t, 5),
  in5: t => t ** 5,
  sine: t => 0.5 - 0.5 * Math.cos(Math.PI * t),
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  smooth,
};

// progress of x through [a, b] with easing
export const seg = (x, a, b, e = smooth) => e(inv(a, b, x));

// keyframes [[t, value, ease?], ...] -> value at t; value is a number or an array of numbers
export function track(keys, t, e = smooth) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1, e1] = keys[i + 1];
    if (t <= t1) {
      const u = (e1 || e)(inv(t0, t1, t));
      return Array.isArray(v0) ? v0.map((x, j) => lerp(x, v1[j], u)) : lerp(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; };
}
export const hash = n => { const r = rng(Math.floor(n * 9301 + 49297)); r(); return r(); };
// smooth 1D value noise in [-1, 1]
export function noise1(x, seed = 1) {
  const i = Math.floor(x), f = x - i;
  const a = hash(i * 13.1 + seed * 71.7), b = hash((i + 1) * 13.1 + seed * 71.7);
  return lerp(a, b, smooth(f)) * 2 - 1;
}
// decaying pulse after time a: 1 -> 0 over d seconds
export const pulse = (t, a, d = 0.4) => (t < a ? 0 : Math.exp(-((t - a) / d) * 3));
