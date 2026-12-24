// Acting: poses as plain numbers mixed over time, figures put into the world, cameras that never stand still.
//   put(T, { x, z, yaw }, act(t, [[0, A], [0.2, B, 'in'], [0.3, C, 'snap']], { head: 0.04 }))
//   aim(S.camera, camA, camB, u, { shake, t })          cam: [px, py, pz, tx, ty, tz, fov, roll]
import * as THREE from 'three';
import { look } from '../stage.js';
import { clamp, lerp, smooth, noise1, overshoot, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), isA = Array.isArray;
export const EASE = { lin: u => u, in: u => u * u, in3: u => u * u * u, in5: u => u ** 5, out: u => 1 - (1 - u) ** 2, out3: u => 1 - (1 - u) ** 3, out5: u => 1 - (1 - u) ** 5, io: smooth, back: u => overshoot(u, 1.3), back2: u => overshoot(u, 2.4), hold: u => (u >= 1 ? 1 : 0) };
export const ez = (e, u) => (typeof e === 'function' ? e : EASE[e] || smooth)(clamp(u));

const mixV = (a, b, u) => { if (a === undefined) return b; if (b === undefined) return a; if (isA(a) || isA(b)) { const n = isA(a) ? a.length : b.length; return Array.from({ length: n }, (_, i) => lerp(isA(a) ? a[i] : a, isA(b) ? b[i] : b, u)); } return lerp(a, b, u); };
export function mixP(A, B, u) { const R = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) R[k] = mixV(A[k], B[k], u); return R; }
// keys: [[time, pose, ease of the way to it], ...]; lag: { head: 0.05 } seconds by which a part comes later than the rest (negative: leads)
export function act(t, keys, lag = null) {
  const seg = tt => { let i = 0; while (i < keys.length - 1 && tt >= keys[i + 1][0]) i++; if (i >= keys.length - 1 || tt <= keys[0][0]) { const q = keys[i][1]; return [q, q, 0]; } const [t0, A] = keys[i], [t1, B, e] = keys[i + 1]; return [A, B, ez(e || 'io', (tt - t0) / (t1 - t0 || 1))]; };
  if (!lag) return mixP(...seg(t)); const names = new Set(keys.flatMap(k => Object.keys(k[1]))), R = {}, memo = new Map();
  for (const k of names) { const l = lag[k] ?? lag[k.replace(/[LR]$/, '')] ?? 0; if (!memo.has(l)) memo.set(l, seg(t - l)); const [A, B, u] = memo.get(l); R[k] = mixV(A[k], B[k], u); } return R;
}
// a number over time: num(t, [[0, 1], [0.4, 2, 'out']])
export const num = (t, keys) => { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++; if (i >= keys.length - 1 || t <= keys[0][0]) return keys[i][1]; const [t0, a] = keys[i], [t1, b, e] = keys[i + 1], u = ez(e || 'io', (t - t0) / (t1 - t0 || 1)); return isA(a) ? a.map((x, j) => lerp(x, b[j], u)) : lerp(a, b, u); };

// breath and the small unrest of somebody who stands
export function alive(P, t, { k = 1, rate = 0.32, seed = 0 } = {}) {
  const b = Math.sin(t * rate * 6.283 + seed), n = (f, s) => noise1(t * f + s * 7.3 + seed * 3.1, s) * k, add = (a, d) => (a ? a.map((x, i) => x + (d[i] || 0)) : d), Q = { ...P };
  Q.chest = add(P.chest, [-1.1 * b * k + 0.7 * n(0.9, 1), 0.9 * n(0.7, 2), 0.6 * n(0.8, 3)]); Q.head = add(P.head, [0.9 * b * k + 1.1 * n(0.8, 4), 1.5 * n(0.6, 5), 0.9 * n(0.7, 6)]); Q.hip = add(P.hip, [0.004 * n(0.5, 7), 0.0025 * b * k, 0.004 * n(0.5, 8)]); for (const S of ['L', 'R']) Q['shrug' + S] = (P['shrug' + S] || 0) + 1.6 * b * k; return Q;
}
export const plus = (P, D) => { const Q = { ...P }; for (const [k, d] of Object.entries(D)) Q[k] = isA(d) ? (P[k] || d.map(() => 0)).map((x, i) => x + (d[i] || 0)) : (P[k] || 0) + d; return Q; };

// a figure in the world. Keys that end in w (handRw, footLw: places; palmRw, fingersRw, elbowRw, kneeLw: directions) are given in the world
const _q = new THREE.Quaternion();
export const toLocal = (A, P) => {
  const Q = {}; A.root.updateMatrixWorld(true); _q.copy(A.root.quaternion).invert();
  for (const [k, v] of Object.entries(P)) { if (/^(hand|foot)[LR]w$/.test(k)) Q[k.slice(0, -1)] = A.root.worldToLocal(v.isVector3 ? v.clone() : V(...v)).toArray(); else if (/^(palm|fingers|elbow|knee)[LR]w$/.test(k)) Q[k.slice(0, -1)] = (v.isVector3 ? v.clone() : V(...v)).applyQuaternion(_q).toArray(); else if (!(k in Q)) Q[k] = v; }
  return Q;
};
export function put(A, { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 } = {}, P) { A.root.position.set(x, y, z); A.root.rotation.set(pitch * DEG, yaw * DEG, roll * DEG, 'YXZ'); A.pose(toLocal(A, P)); A.limp?.(0); if (A.headG) A.headG.visible = true; return A; }

// ---- cameras ----------------------------------------------------------------------------------------------------------------------------------
// shake: metres at one metre distance from the target (it grows with the distance)
export function aim(cam, a, b = a, u = 0, { shake = 0, t = 0, freq = 13, ease = 'io', roll = 0, sway = 0.0022 } = {}) {
  const e = ez(ease, u), c = a.map((x, i) => lerp(x, b[i] ?? x, e)), d = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), z = d * Math.tan((c[6] || 40) * DEG / 2), s = shake * z, w = sway * z * 6, n = (f, k) => noise1(t * f + k * 11.7, k);
  const p = V(c[0] + s * n(freq, 1) + w * n(0.7, 5), c[1] + s * n(freq, 2) + w * n(0.6, 6), c[2] + s * n(freq, 3) + w * n(0.5, 7)), q = V(c[3] + s * n(freq * 1.1, 8), c[4] + s * n(freq * 0.9, 9), c[5] + s * n(freq, 10));
  look(cam, p, q, c[6] || 40, (c[7] || 0) + roll + shake * 26 * n(freq * 0.8, 4) + sway * 160 * n(0.5, 12)); return c;
}
// a camera on a circle round a point: yaw 0 looks from +z, 90 from +x
export const ring = (c, r, yaw, y, fov, roll = 0) => [c[0] + r * Math.sin(yaw * DEG), y, c[2] + r * Math.cos(yaw * DEG), c[0], c[1], c[2], fov, roll];
export const decay = (dt, d = 6) => (dt < 0 ? 0 : Math.exp(-dt * d));

// ---- poses: Theo (shoulders 1.25 m, reach 0.46) ----------------------------------------------------------------------------------------------------
const AT = 0.071, AG = 0.117;
export const TP = (() => {
  const pocket = { hip: [0, 0.833, 0], hipRot: [-2, 0, 0], spine: [0, 0, 0], chest: [-4, 0, 0], head: [2, 0, 0], handL: [0.156, 0.812, 0.062], handR: [-0.156, 0.812, 0.062], elbowL: [0.9, -0.1, -0.9], elbowR: [-0.9, -0.1, -0.9], palmL: [-1, 0, -0.4], palmR: [1, 0, -0.4], fingersL: [-0.34, -1, 0.12], fingersR: [0.34, -1, 0.12], curlL: 0.35, curlR: 0.35, footL: [0.13, AT, 0.03], footR: [-0.13, AT, -0.01], footRotL: [0, 16, 0], footRotR: [0, -16, 0], kneeL: [0.3, 0.1, 1], kneeR: [-0.3, 0.1, 1], shrugL: 6, shrugR: 6, toeL: 0, toeR: 0, stretchL: 1, stretchR: 1 };
  const down = { ...pocket, handL: [0.27, 0.82, 0.05], handR: [-0.27, 0.82, 0.05], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], fingersL: [0, -1, 0.15], fingersR: [0, -1, 0.15], shrugL: 0, shrugR: 0 };
  // pushed back: leans into the floor on a wide base, hands still in the pockets
  const slide = { ...pocket, hip: [0, 0.7, -0.04], hipRot: [20, 0, 0], chest: [30, 0, 0], head: [-16, 0, 0], handL: [0.156, 0.7, 0.05], handR: [-0.156, 0.7, 0.05], footL: [0.19, AT, 0.2], footR: [-0.19, AT, -0.24], footRotL: [0, 24, 0], footRotR: [0, -34, 0] };
  const out = { ...pocket, handR: [-0.24, 0.98, 0.26], palmR: [0.2, 0.2, 1], fingersR: [0.1, 1, 0.1], elbowR: [-0.8, -1, -0.4], curlR: 0.12 };
  const show = { ...pocket, hip: [0, 0.83, 0], chest: [-2, -14, 0], head: [0, 10, 0], handR: [-0.13, 1.16, 0.36], palmR: [0.1, 0.25, -1], fingersR: [0.1, 1, 0], elbowR: [-0.7, -1, 0], curlR: 0.15 };
  const wind = { ...pocket, hip: [-0.03, 0.66, -0.06], hipRot: [8, -46, 0], chest: [16, -84, -6], head: [-6, 70, 0], handR: [-0.34, 0.92, -0.34], elbowR: [-0.6, 0.2, -1], palmR: [0.7, -0.6, 0], fingersR: [0.3, -0.2, 1], curlR: 1, handL: [0.3, 0.92, 0.42], elbowL: [1, -0.5, -0.2], palmL: [-0.5, -0.6, 0.5], fingersL: [-0.2, 0.5, 0.8], curlL: 0.3, footL: [0.16, AT, 0.44], footR: [-0.2, AT, -0.36], footRotL: [0, 14, 0], footRotR: [0, -58, 0], shrugL: 0, shrugR: 4 };
  const punch = { ...wind, hip: [0.02, 0.72, 0.16], hipRot: [8, 44, 0], chest: [12, 82, 0], head: [-4, -74, 0], handR: [-0.02, 1.27, 0.66], elbowR: [-1, -0.4, 0], palmR: [0, -1, 0.05], fingersR: [0, 0.02, 1], curlR: 1, handL: [0.22, 0.98, -0.12], elbowL: [0.6, -0.2, -1], palmL: [-1, 0, 0], fingersL: [0, 0.2, 1], curlL: 1, footRotR: [18, -18, 0], toeR: 24, pushR: 12 };
  const walk = u => { const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), f = p => { const q = ((p % 1) + 1) % 1; return q < 0.6 ? { z: lerp(0.24, -0.26, q / 0.6), y: 0, r: q < 0.08 ? lerp(-18, 0, q / 0.08) : q > 0.42 ? lerp(0, 34, (q - 0.42) / 0.18) : 0 } : { z: lerp(-0.26, 0.24, smooth((q - 0.6) / 0.4)), y: 0.09 * Math.sin((q - 0.6) / 0.4 * Math.PI), r: lerp(34, -18, smooth((q - 0.6) / 0.4)) }; }, L = f(u), R = f(u + 0.5); return { ...pocket, hip: [0.012 * s, 0.822 + 0.014 * Math.cos(2 * a), 0], hipRot: [2, 8 * c, 2.5 * s], chest: [2, -7 * c, -1.5 * s], head: [0, 5 * c, 0], footL: [0.085, AT + L.y, L.z], footR: [-0.085, AT + R.y, R.z], footRotL: [L.r, 8, 0], footRotR: [R.r, -8, 0], toeL: Math.max(0, L.r) * 0.8, toeR: Math.max(0, R.r) * 0.8, handL: [0.156, 0.8, 0.062], handR: [-0.156, 0.8, 0.062] }; };
  return { pocket, down, slide, out, show, wind, punch, walk };
})();

// ---- poses: Goran (shoulders 1.95 m, reach 0.89) ------------------------------------------------------------------------------------------------------
export const GP = (() => {
  const guard = { hip: [0, 1.2, 0], hipRot: [6, 24, 0], chest: [14, 22, 0], head: [-10, -18, 0], handL: [0.24, 1.72, 0.56], handR: [-0.2, 1.62, 0.36], elbowL: [0.6, -1, 0], elbowR: [-0.7, -1, 0], palmL: [-1, 0, -0.2], palmR: [1, 0, -0.2], fingersL: [-0.2, 0.3, 1], fingersR: [0.2, 0.3, 1], curlL: 1, curlR: 1, footL: [0.26, AG, 0.4], footR: [-0.28, AG, -0.34], footRotL: [0, 14, 0], footRotR: [0, -42, 0], kneeL: [0.2, 0.1, 1], kneeR: [-0.5, 0.1, 1], shrugL: 6, shrugR: 6, pushL: 0, pushR: 0, toeL: 0, toeR: 0, stretchL: 1, stretchR: 1 };
  const windR = { ...guard, hip: [-0.06, 1.14, -0.1], hipRot: [4, -26, 0], chest: [4, -58, -6], head: [-4, 50, 0], handR: [-0.62, 1.96, -0.42], elbowR: [-1, 0.2, -0.4], palmR: [0.4, -0.8, 0.2], fingersR: [0.5, 0.2, 1], handL: [0.2, 1.78, 0.58] };
  const hitR = { ...guard, hip: [0.04, 1.08, 0.26], hipRot: [10, 40, 0], chest: [22, 72, 0], head: [-16, -62, 0], handR: [0, 1.58, 1.16], elbowR: [-1, 0.3, 0], palmR: [0.1, -1, 0], fingersR: [0, -0.12, 1], handL: [0.4, 1.62, 0.06], elbowL: [0.8, -0.6, -0.6], footR: [-0.26, AG + 0.02, -0.38], footRotR: [22, -16, 0], toeR: 24, pushR: 14 };
  const windL = { ...guard, hip: [0.05, 1.12, -0.06], hipRot: [6, 40, 0], chest: [8, 66, 6], head: [-6, -54, 0], handL: [0.66, 1.8, -0.24], elbowL: [1, 0, -0.5], palmL: [-0.4, -0.8, 0.2], fingersL: [-0.5, 0.2, 1], handR: [-0.22, 1.74, 0.44] };
  const hitL = { ...guard, hip: [-0.03, 1.08, 0.2], hipRot: [10, -20, 0], chest: [20, -46, 0], head: [-14, 40, 0], handL: [0, 1.58, 1.14], elbowL: [1, 0.3, 0], palmL: [-0.1, -1, 0], fingersL: [0, -0.12, 1], handR: [-0.4, 1.6, 0.0], elbowR: [-0.8, -0.6, -0.6], pushL: 14 };
  const gutR = { ...hitR, hip: [0.02, 0.92, 0.24], chest: [34, 60, -8], head: [-30, -46, 0], handR: [0, 1.12, 1.02], fingersR: [0, 0.2, 1], palmR: [0.6, 0.4, 0] };
  const pant = { ...guard, hip: [0, 1.2, -0.02], hipRot: [14, 0, 0], chest: [30, 0, 0], head: [-18, 0, 0], handL: [0.42, 1.12, 0.22], handR: [-0.42, 1.12, 0.22], palmL: [-1, 0, 0], palmR: [1, 0, 0], fingersL: [-0.1, -1, 0.3], fingersR: [0.1, -1, 0.3], elbowL: [1, 0, -0.5], elbowR: [-1, 0, -0.5], curlL: 0.55, curlR: 0.55, footL: [0.28, AG, 0.14], footR: [-0.28, AG, -0.08], footRotL: [0, 22, 0], footRotR: [0, -22, 0] };
  const shout = { ...guard, hip: [0, 1.22, 0.02], hipRot: [10, 0, 0], chest: [20, 0, 0], head: [-22, 0, 0], handL: [0.6, 1.36, 0.3], handR: [-0.6, 1.36, 0.3], palmL: [-0.4, 0.5, 0.6], palmR: [0.4, 0.5, 0.6], fingersL: [0.2, 0.4, 1], fingersR: [-0.2, 0.4, 1], elbowL: [1, -0.4, -0.4], elbowR: [-1, -0.4, -0.4], curlL: 0.7, curlR: 0.7, footL: [0.3, AG, 0.14], footR: [-0.3, AG, -0.08], footRotL: [0, 24, 0], footRotR: [0, -24, 0], shrugL: 14, shrugR: 14 };
  const back = { ...pant, hip: [0, 1.22, -0.1], hipRot: [-6, 0, 0], chest: [-6, 0, 0], head: [6, 0, 0], handL: [0.44, 1.5, 0.34], handR: [-0.44, 1.5, 0.34], palmL: [-0.2, 0, 1], palmR: [0.2, 0, 1], fingersL: [0.1, 1, 0.1], fingersR: [-0.1, 1, 0.1], elbowL: [0.8, -1, -0.2], elbowR: [-0.8, -1, -0.2], curlL: 0.2, curlR: 0.2 };
  // struck in the belly: folds round the fist, arms and legs thrown forward
  const fold = { ...guard, hip: [0, 1.28, -0.3], hipRot: [-14, 0, 0], chest: [52, 0, 0], head: [16, 0, 0], handL: [0.36, 1.36, 0.72], handR: [-0.36, 1.32, 0.74], palmL: [-0.3, -1, 0], palmR: [0.3, -1, 0], fingersL: [0, -0.2, 1], fingersR: [0, -0.2, 1], elbowL: [1, 0.2, 0], elbowR: [-1, 0.2, 0], curlL: 0.3, curlR: 0.3, footL: [0.2, 0.34, 0.42], footR: [-0.2, 0.3, 0.38], footRotL: [28, 6, 0], footRotR: [30, -6, 0], kneeL: [0.1, 0.4, 1], kneeR: [-0.1, 0.4, 1], shrugL: 8, shrugR: 8 };
  // carried through the air, bent like a closing knife (hips first along -z)
  const fly = { ...fold, hip: [0, 1.3, -0.1], hipRot: [-30, 0, 0], chest: [44, 0, 0], head: [26, 0, 0], handL: [0.42, 1.62, 0.8], handR: [-0.38, 1.56, 0.84], footL: [0.2, 0.9, 0.86], footR: [-0.2, 0.8, 0.88], footRotL: [-20, 6, 0], footRotR: [-16, -6, 0], kneeL: [0.2, 1, 0.4], kneeR: [-0.2, 1, 0.4] };
  // a rail held in front of the chest
  const rail = { ...guard, hip: [0, 1.24, 0], hipRot: [4, 0, 0], chest: [6, 0, 0], head: [-2, 0, 0], handL: [0.56, 1.62, 0.52], handR: [-0.56, 1.62, 0.52], palmL: [0, -0.3, -1], palmR: [0, -0.3, -1], fingersL: [-0.1, 1, 0], fingersR: [0.1, 1, 0], elbowL: [1, -0.6, 0], elbowR: [-1, -0.6, 0], curlL: [0.7, 0.9, 0.9, 0.9, 0.9], curlR: [0.7, 0.9, 0.9, 0.9, 0.9], footL: [0.32, AG, 0.1], footR: [-0.32, AG, 0], footRotL: [0, 26, 0], footRotR: [0, -26, 0], shrugL: 10, shrugR: 10 };
  return { guard, windR, hitR, windL, hitL, gutR, pant, shout, back, fold, fly, rail };
})();
