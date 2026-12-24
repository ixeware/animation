// Shared helpers. Easing, keyframe tracks and seeded randomness come from the repo's 2D engine (engine/js/core.js),
// so the 3D layer animates with the same curves as the shorts.
import * as THREE from 'three';
export { clamp, lerp, inv, smooth, bezier, ease, seg, env, pulse, rng, hash, noise1, track, mix as mixHex } from '../../../engine/js/core.js';
import { clamp, lerp, rng } from '../../../engine/js/core.js';

// ?fps=60: the same film with twice the frames. Everything is told in seconds; what counts frames (boil) asks FPS
export const W = 1920, H = 1080, FPS = +(new URLSearchParams(globalThis.location?.search || '').get('fps') || 30);
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;

// critically damped spring-ish overshoot: 0 -> 1 with one small overshoot (follow-through on poses)
export const overshoot = (t, k = 1.4) => { t = clamp(t); const s = k * 1.70158; const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
// anticipation then go: dips below 0 first
export const anticipate = (t, k = 1.2) => { t = clamp(t); const s = k * 1.70158; return t * t * ((s + 1) * t - s); };
// decaying wobble after an impulse at time 0: amplitude 1 -> 0, frequency f (Hz), damping d
export const wobble = (dt, f = 6, d = 5) => (dt < 0 ? 0 : Math.exp(-dt * d) * Math.sin(dt * f * TAU));
export const impulse = (dt, d = 5) => (dt < 0 ? 0 : Math.exp(-dt * d));

// Catmull-Rom through numeric arrays (uniform), for arcs between key poses
export function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u;
  return p1.map((_, i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u3));
}

export function canvasTex(w, h, draw, { srgb = true, aniso = 8, mip = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export const srand = seed => { const r = rng(seed * 7919 + 13); r(); r(); return r; };
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
export const rr = (r, a, b) => lerp(a, b, r());
