// A camera that breathes. Measured on Miko's film (19 minutes, frame by frame): it stands still in 1.7 % of the time and yet hardly moves: it creeps
// closer by 1.5 % a second, slides by 15 pixels a second, turns by a quarter of a degree a second, without any shake. Now and then one long smooth zoom
// (30 to 100 % in 1 to 3 seconds) that pulls back a little first and settles into the creeping again, and a cut that falls inside a zoom that speeds up.
//   film(cam, c, A, { ... })     A: [px, py, pz, tx, ty, tz, fov, roll], or a function of the time in the shot; c: { lt, dur } of the shot
//     breath   1: the measured calm; 0 stands still
//     glide    [[t0, seconds, zoom (1.3: closer by 30 %), { pan: [x, y] (share of half the picture's height), roll, back (0.016) }], ...]
//     to       [t0, seconds, B]: the same curve from the place A to the place B
//     enter    [seconds, share]: the shot begins inside a zoom that dies away;  leave: [seconds, share]: it ends inside one that speeds up
//     crash    [t0, seconds, zoom]: thrown back (0.4) or forward at once, then it slows down (a hit)
//     hit      [[t0, strength], ...]: a jolt that dies within 0.35 s, for blows only
//     lens     0..1: which share of a zoom the lens does and not the walk (1 near things that must not come through the glass)
//     seed     another way to drift
import * as THREE from 'three';
import { look } from '../stage.js';
import { clamp, lerp, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q5 = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
// the way of his zooms: they gather speed for a quarter of the time, are through at three quarters and take the rest to come to rest
export const glide = (u, back = 0.016) => { u = clamp(u); return q5((u - 0.03) / 0.87) - back * Math.sin(Math.PI * clamp(u / 0.3)) * (1 - clamp(u / 0.3)) * 1.8; };
// a head that turns, a hand that comes up: four or five frames, a hair too far, back, still. u over 0.27 s
const TURN = [0, 0.143, 0.473, 0.8, 0.99, 1.036, 1.004, 0.992, 1];
export const turn = u => { u = clamp(u) * 8; const i = Math.min(7, Math.floor(u)), f = u - i, p = j => TURN[Math.max(0, Math.min(8, j))], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };

const slow = (t, s) => 0.62 * Math.sin(t * 1.13 + s * 2.3) + 0.38 * Math.sin(t * 1.97 + s * 5.1), slow0 = (t, s) => slow(t, s) - slow(0, s);
const pos = V(), tgt = V(), dir = V(), X = V(), Y = V();
export function film(cam, c, A, { breath = 1, glide: gl = [], to = null, enter = null, leave = null, crash = null, hit = null, lens = 0.3, seed = 1, creep = 0.015, pan = [0, 0], roll = 0, zoom = 1 } = {}) {
  const t = c.lt, dur = c.dur, at = typeof A === 'function' ? A(t) : A; let a = at.slice(); if (to) { const B = typeof to[2] === 'function' ? to[2](t) : to[2], u = glide((t - to[0]) / to[1], to[3] ?? 0.016); a = a.map((x, i) => lerp(x, B[i] ?? x, u)); }
  let z = breath * (creep * t + 0.006 * slow0(t, seed)) + Math.log(zoom), px = pan[0] + breath * 0.021 * slow0(t, seed + 3), py = pan[1] + breath * 0.012 * slow0(t * 0.9, seed + 7), ro = (a[7] || 0) + roll + breath * 0.21 * slow0(t * 0.85, seed + 11);
  for (const [t0, T, k, o = {}] of gl) { const u = glide((t - t0) / T, o.back ?? 0.016); z += Math.log(k) * u; if (o.pan) { px += o.pan[0] * u; py += o.pan[1] * u; } if (o.roll) ro += o.roll * u; }
  if (enter) z -= enter[1] * Math.pow(1 - clamp(t / enter[0]), 3); if (leave) z += leave[1] * Math.pow(clamp((t - (dur - leave[0])) / leave[0]), 2.6);
  if (crash) { const u = clamp((t - crash[0]) / crash[1]); z += Math.log(crash[2]) * (1 - Math.pow(1 - u, 3.2)); }
  let jx = 0, jy = 0, jr = 0; for (const [t0, k] of hit || []) { const d = t - t0; if (d < 0 || d > 0.6) continue; const e = k * Math.exp(-d * 11); jx += e * 0.05 * Math.sin(d * 74 + 0.6); jy += e * 0.065 * Math.cos(d * 61); jr += e * 1.5 * Math.sin(d * 52 + 1); }
  pos.set(a[0], a[1], a[2]); tgt.set(a[3], a[4], a[5]); dir.subVectors(pos, tgt); const d0 = dir.length(), f0 = a[6] || 35, d = d0 * Math.exp(-z * (1 - lens)), fov = 2 * Math.atan(Math.tan(f0 * DEG / 2) * Math.exp(-z * lens)) / DEG, hh = d * Math.tan(fov * DEG / 2); dir.divideScalar(d0);
  X.set(0, 1, 0).cross(dir).normalize(); Y.crossVectors(dir, X); const ox = (px + jx) * hh, oy = (py + jy) * hh; tgt.addScaledVector(X, ox).addScaledVector(Y, oy); pos.copy(tgt).addScaledVector(dir, d); look(cam, pos, tgt, fov, ro + jr); return { zoom: Math.exp(z), d, fov, hh };
}
// a camera described by what is in the picture: the point it looks at, how high the picture is there (m), from where (yaw 0: from +z, 90: from +x; pitch: down), lens (deg)
export const frame = (p, high, yaw = 0, pitch = 0, fov = 28, roll = 0, off = [0, 0]) => { const q = p.isVector3 ? p.toArray() : p, d = high / 2 / Math.tan(fov * DEG / 2), cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG), ox = off[0] * high / 2, oy = off[1] * high / 2, T = [q[0] - ox * cy, q[1] - oy, q[2] + ox * sy]; return [T[0] + d * sy * cp, T[1] + d * sp, T[2] + d * cy * cp, T[0], T[1], T[2], fov, roll]; };
