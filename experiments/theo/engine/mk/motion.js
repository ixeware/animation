// How his figures move. Measured on Miko's film: a head turns in four or five frames, goes two to five per cent too far, comes back and then stands still
// for a quarter or half a second while only the camera breathes. The eyes go first, hands and hair come after.
//   const P = track([[0, TP.pocket], [0.6, LOOK_LEFT], [1.4, TP.show, { d: 0.33 }]], { lag: LAG });   put(T, at, alive(P(t), t, { k: 0.4 }))
//       a change begins at the time of its key and lasts d seconds (0.27); every part of the body has its own delay
//   const E = gaze([[0, [0, 0]], [0.5, [-0.9, 0.1]]]);   T.face({ ...THEO.deadpan, ...E(t) })      the eyes: 0.07 s before the head, 2 frames long
//   blinks(t, [0.4, 1.9])   0..1;   trail(f, t)   what hangs on a thing that moves by f(t): it lags, swings over and dies away
import { clamp, lerp, noise1 } from '../util.js';
import { turn } from './lens.js';

const isA = Array.isArray, mix = (a, b, u) => (a === undefined ? b : b === undefined ? a : isA(a) || isA(b) ? Array.from({ length: isA(a) ? a.length : b.length }, (_, i) => lerp(isA(a) ? a[i] : a, isA(b) ? b[i] : b, u)) : lerp(a, b, u));
export const LAG = { head: 0, chest: 0.035, hipRot: 0.05, hip: 0.05, shrug: 0.05, hand: 0.07, palm: 0.07, fingers: 0.085, curl: 0.1, elbow: 0.06, foot: 0.05 };
const lagOf = (lag, k) => (lag ? lag[k] ?? lag[k.replace(/[LR]$/, '')] ?? 0 : 0);
// anti: the short way back before a big move (share of it; 0 for a turn of the head)
export const swingTo = (u, anti = 0) => (anti ? turn(clamp((u - 0.18) / 0.82)) - anti * Math.sin(Math.PI * clamp(u / 0.3)) : turn(u));
export function track(keys, { d = 0.27, lag = LAG, anti = 0 } = {}) {
  const names = [...new Set(keys.flatMap(k => Object.keys(k[1])))];
  return t => { const R = {}; for (const n of names) { const tt = t - lagOf(lag, n); let v = keys[0][1][n]; for (let i = 1; i < keys.length; i++) { const [t0, P, o = {}] = keys[i]; if (tt <= t0) break; const D = o.d ?? d; v = mix(v, P[n], swingTo((tt - t0) / D, o.anti ?? anti)); } R[n] = v; } return R; };
}
// a pair or a number over time with the same curve
export const step = (keys, d = 0.27) => t => { let v = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t0, x, D = d] = keys[i]; if (t <= t0) break; v = mix(v, x, turn((t - t0) / D)); } return v; };
// the eyes: quick jumps, and small ones of their own while they rest on something
export function gaze(keys, { lead = 0.07, d = 0.09, dart = 0.07, seed = 1 } = {}) {
  return t => { let v = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t0, x, D = d] = keys[i], u = clamp((t - t0 + lead) / D); if (u <= 0) break; v = mix(v, x, u * u * (3 - 2 * u)); } const q = t * 1.35 + seed * 7.3, i = Math.floor(q), f = clamp((q - i) * 9), s = j => [noise1(j * 5.13 + seed, 3), noise1(j * 3.71 + seed, 8)], a = s(i - 1), b = s(i); return { lookX: v[0] + dart * lerp(a[0], b[0], f), lookY: v[1] + dart * 0.6 * lerp(a[1], b[1], f) }; };
}
// a blink: shut within 0.05 s, 0.03 s closed, open again in 0.1 s
export const blinks = (t, times) => { let b = 0; for (const t0 of times) { const d = t - t0; if (d < 0 || d > 0.2) continue; b = Math.max(b, d < 0.05 ? d / 0.05 : d < 0.08 ? 1 : 1 - (d - 0.08) / 0.1); } return clamp(b); };
// what follows: f(t) is the place (or the angle) of what carries it; hz its own swing, damp how soon it rests. Answers how far it hangs behind (in the units of f)
export function trail(f, t, { hz = 3.4, damp = 6.5, k = 1, len = 0.7, dt = 1 / 120 } = {}) {
  const n = Math.round(len / dt), w = 2 * Math.PI * hz, one = typeof f(t) === 'number'; let s = one ? 0 : f(t).map(() => 0), p = f(t);
  for (let i = 1; i <= n; i++) { const tau = (i - 0.5) * dt, q = f(t - i * dt), g = Math.exp(-damp * tau) * Math.cos(w * tau); if (one) s -= (p - q) * g; else s = s.map((x, j) => x - (p[j] - q[j]) * g); p = q; } return one ? s * k : s.map(x => x * k);
}
