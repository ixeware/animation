// Mannequin rig. A pose is a small set of numbers in the figure's own space (facing +Z, its left hand at +X):
// where the hips are, how pelvis / chest / head are turned, and where the wrists and ankles are. Elbows and knees
// are solved with two-bone IK, so poses are written as "where the hands and feet are", and blending two poses
// moves the limbs along sensible arcs.
import * as THREE from 'three';
import { part, toonMat } from './toon.js';
import { limb, limbP, rbox, tube, ellipsoid } from './geo.js';
import { clamp, lerp, DEG, catmull } from './util.js';

const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const qe = (r, q = new THREE.Quaternion()) => q.setFromEuler(_e.set(r[0] * DEG, r[1] * DEG, r[2] * DEG, 'YXZ'));

// two-bone IK: joint S, target T, bone lengths a and b, pole = direction the middle joint bends towards
function ik2(S, T, a, b, pole, E, Wr) {
  const dir = _a.copy(T).sub(S); const L = clamp(dir.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.9995); dir.normalize();
  Wr.copy(S).addScaledVector(dir, L);
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
  const perp = _b.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).addScaledVector(dir, -dir.z);
  perp.normalize();
  E.copy(S).addScaledVector(dir, x).addScaledVector(perp, h);
}
function aim(obj, from, to) { obj.position.copy(from); obj.quaternion.setFromUnitVectors(Y, _c.copy(to).sub(from).normalize()); }
// orientation from a finger direction (y) and a palm normal (z)
function basis(q, fingers, palm) {
  const y = _a.copy(fingers).normalize(), z = _b.copy(palm).addScaledVector(y, -palm.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize(); const x = _c.crossVectors(y, z);
  return q.setFromRotationMatrix(_m.makeBasis(x, y, z));
}

// ---- hand: palm, four fingers with three phalanges, thumb. Right hand: fingers +Y, palm +Z, thumb +X -----------------
export class Hand {
  // soft: a rounder palm with a thumb pad, fingers flatter and narrower between the knuckles, tips rounded off
  constructor({ scale = 1, color = '#E2A985', chunky = 1, outline = { w: 0.006, min: 1.2, max: 4 }, left = false, soft = false } = {}) {
    this.group = new THREE.Group();
    const inner = new THREE.Group(); inner.scale.set(left ? -scale : scale, scale, scale); this.group.add(inner);
    const mat = toonMat({ color, rim: 0.12 }); this.mat = mat; this.inner = inner; this.dims = []; this.chunky = chunky;
    const P = (g, parent, p) => { const m = part(g, mat, { outline }); if (p) m.position.set(...p); parent.add(m); return m; };
    if (soft) { P(rbox(0.082, 0.095, 0.036 * chunky, 0.019), inner, [0, 0.05, 0]); P(ellipsoid(0.022, 0.032, 0.016 * chunky), inner, [0.022, 0.03, 0.009 * chunky]); }
    else P(rbox(0.084, 0.098, 0.034 * chunky, 0.016), inner, [0, 0.05, 0]);
    const seg = (l, ra, rb) => (soft ? limbP(l, u => lerp(ra, rb, u) * (1.04 - 0.08 * Math.sin(Math.PI * u)), { seg: 10, sx: 1.08, sz: 0.9, n: 5 }) : limb(l, ra, rb, { seg: 9, n: 3 }));
    this.fingers = [];
    const fx = [0.031, 0.0105, -0.0105, -0.031], fy = [0.094, 0.099, 0.095, 0.086], fl = [0.072, 0.081, 0.075, 0.058], fr = [0.0108, 0.0112, 0.0108, 0.0098];
    for (let k = 0; k < 4; k++) {
      const j0 = new THREE.Group(); j0.position.set(fx[k], fy[k], 0); inner.add(j0);
      const L = fl[k], r = fr[k] * chunky, l0 = L * 0.44, l1 = L * 0.31, l2 = L * 0.27;
      P(seg(l0, r, r * 0.96), j0);
      const j1 = new THREE.Group(); j1.position.y = l0; j0.add(j1); P(seg(l1, r * 0.96, r * 0.9), j1);
      const j2 = new THREE.Group(); j2.position.y = l1; j1.add(j2); P(seg(l2, r * 0.9, r * (soft ? 0.78 : 0.82)), j2);
      this.fingers.push([j0, j1, j2]); this.dims.push({ l: [l0, l1, l2], r: [r, r * 0.96, r * 0.9, r * 0.82], x: fx[k], y: fy[k] });
    }
    const t0 = new THREE.Group(); t0.position.set(0.036, 0.026, 0.008); inner.add(t0);
    P(seg(0.044, 0.0135 * chunky, 0.0125 * chunky), t0);
    const t1 = new THREE.Group(); t1.position.y = 0.044; t0.add(t1); P(seg(0.034, 0.0125 * chunky, 0.0105 * chunky), t1);
    this.thumb = [t0, t1]; this.thumbDims = { l: [0.044, 0.034], r: [0.0135 * chunky, 0.0125 * chunky, 0.0105 * chunky] };
    this.curl([0.25, 0.3, 0.3, 0.35, 0.4]);
  }
  // c: [thumb, index, middle, ring, pinky] 0 (open) .. 1 (fist); spread fans the fingers.
  // thumb: [x, y, z, bend] in degrees replaces the thumb's own curl, for a grip round something thick (see gripCurl)
  curl(c, spread = 0.3, thumb = null) {
    if (!Array.isArray(c)) c = [c, c, c, c, c];
    const sp = [10, 3, -4, -11];
    this.fingers.forEach(([j0, j1, j2], k) => {
      const v = c[k + 1];
      j0.rotation.set(v * 82 * DEG, 0, -sp[k] * spread * DEG); j1.rotation.x = v * 100 * DEG; j2.rotation.x = v * 72 * DEG;
    });
    const t = c[0];
    if (thumb) { this.thumb[0].rotation.set(thumb[0] * DEG, thumb[1] * DEG, thumb[2] * DEG, 'ZYX'); this.thumb[1].rotation.x = thumb[3] * DEG; return; }
    this.thumb[0].rotation.set(lerp(8, 52, t) * DEG, lerp(-12, -38, t) * DEG, lerp(-52, -30, t) * DEG, 'ZYX');
    this.thumb[1].rotation.x = lerp(8, 58, t) * DEG;
  }
}

// ---- figure -----------------------------------------------------------------------------------------------------------
export class Figure {
  // dim: hipH, hipW, hipDrop, spine, shoulder: [x, y, z] (chest frame), neck: [x, y, z] (chest frame), upperArm, foreArm, thigh, shin, ankleH
  constructor(dim) {
    this.dim = dim;
    this.root = new THREE.Group();
    for (const k of ['pelvis', 'chest', 'head', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'thR', 'shR', 'handL', 'handR', 'footL', 'footR']) { this[k] = new THREE.Group(); this[k].name = k; this.root.add(this[k]); }
    this.J = {};   // solved joint positions (figure space), for effects and cameras
  }
  // world position of a solved joint
  world(name, out = new THREE.Vector3()) { return out.copy(this.J[name]).applyMatrix4(this.root.matrixWorld); }

  pose(P) {
    const d = this.dim, J = this.J;
    const v = (k, x, y, z) => (J[k] || (J[k] = new THREE.Vector3())).set(x, y, z);
    const qP = qe(P.hipRot || [0, 0, 0]), qC = qe(P.chest || [0, 0, 0]), qMid = qP.clone().slerp(qC, 0.5);
    const hip = v('hip', ...P.hip);
    this.pelvis.position.copy(hip); this.pelvis.quaternion.copy(qP);
    const cp = v('chest', 0, d.spine, 0).applyQuaternion(qMid).add(hip);
    this.chest.position.copy(cp); this.chest.quaternion.copy(qC);
    const qH = qC.clone().multiply(qe(P.head || [0, 0, 0]));
    const nk = v('neck', ...d.neck).applyQuaternion(qC).add(cp);
    this.head.position.copy(nk); this.head.quaternion.copy(qH);
    v('headC', 0, d.headUp, 0).applyQuaternion(qH).add(nk);
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R';
      // arm
      const sh = P['shrug' + n] || 0; this['shrug' + n] = sh;
      const so = P['shoulder' + n] || [0, 0, 0];      // this side's joint moved: [outwards, up, forwards] (a shoulder thrown forward, an arm's root tucked behind the trunk)
      const S = v('sh' + n, s * (d.shoulder[0] + so[0]), d.shoulder[1] + sh + so[1], d.shoulder[2] + so[2]).applyQuaternion(qC).add(cp);
      const T = _c.set(...P['hand' + n]).clone();
      const pole = new THREE.Vector3(...(P['elbow' + n] || [s * 0.35, -0.45, -1]));
      const E = v('el' + n, 0, 0, 0), Wr = v('wr' + n, 0, 0, 0);
      ik2(S, T, d.upperArm, d.foreArm, pole, E, Wr);
      aim(this['ua' + n], S, E); aim(this['fa' + n], E, Wr);
      const hand = this['hand' + n]; hand.position.copy(Wr);
      const fwd = new THREE.Vector3().subVectors(Wr, E).normalize();
      const fingers = P['fingers' + n] ? new THREE.Vector3(...P['fingers' + n]) : fwd;
      const palm = P['palm' + n] ? new THREE.Vector3(...P['palm' + n]) : new THREE.Vector3(-s, 0, 0.15);
      basis(hand.quaternion, fingers, palm);
      if (this['hand' + n + 'Model'] && P['curl' + n] !== undefined) this['hand' + n + 'Model'].curl(P['curl' + n], P['spread' + n] ?? 0.3, P['thumb' + n]);
      // leg
      const Hj = v('hj' + n, s * d.hipW, d.hipDrop, 0).applyQuaternion(qP).add(hip);
      const A = new THREE.Vector3(...P['foot' + n]);
      const fr = P['footRot' + n] || [0, 0, 0];      // pitch (toes down +), yaw (toes out + for left), roll
      const kp = new THREE.Vector3(...(P['knee' + n] || [Math.sin(fr[1] * DEG) * 0.6, 0.1, 1]));
      const K = v('kn' + n, 0, 0, 0), An = v('an' + n, 0, 0, 0);
      ik2(Hj, A, d.thigh, d.shin, kp, K, An);
      aim(this['th' + n], Hj, K); aim(this['sh' + n], K, An);
      const foot = this['foot' + n]; foot.position.copy(An); foot.quaternion.setFromEuler(_e.set(fr[0] * DEG, fr[1] * DEG, fr[2] * DEG, 'YXZ'));
    }
    this.root.updateMatrixWorld(true);
  }
}

// ---- pose maths -------------------------------------------------------------------------------------------------------
const NUMK = ['hip', 'hipRot', 'chest', 'head', 'handL', 'handR', 'elbowL', 'elbowR', 'fingersL', 'fingersR', 'palmL', 'palmR', 'footL', 'footR', 'footRotL', 'footRotR', 'kneeL', 'kneeR', 'curlL', 'curlR'];
const DEF = { hipRot: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], elbowL: [0.35, -0.45, -1], elbowR: [-0.35, -0.45, -1], footRotL: [0, 0, 0], footRotR: [0, 0, 0], curlL: [0.25, 0.3, 0.3, 0.35, 0.4], curlR: [0.25, 0.3, 0.3, 0.35, 0.4] };
const norm = P => { const o = { ...P }; for (const k of Object.keys(DEF)) if (o[k] === undefined) o[k] = DEF[k]; for (const k of ['curlL', 'curlR']) if (!Array.isArray(o[k])) o[k] = [o[k], o[k], o[k], o[k], o[k]]; return o; };
export function mixPose(A, B, u) {
  A = norm(A); B = norm(B); const o = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k], b = B[k];
    if (a === undefined || b === undefined) { o[k] = u < 0.5 ? (a ?? b) : (b ?? a); continue; }
    o[k] = Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], u)) : typeof a === 'number' ? lerp(a, b, u) : (u < 0.5 ? a : b);
  }
  return o;
}
// keys: [[time, pose, ease?], ...] — Catmull-Rom through the poses so hands and hips travel on arcs
export function poseTrack(keys, t) {
  if (t <= keys[0][0]) return norm(keys[0][1]);
  const n = keys.length;
  if (t >= keys[n - 1][0]) return norm(keys[n - 1][1]);
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const [t0, , ] = keys[i], [t1, , e1] = keys[i + 1];
  let u = clamp((t - t0) / (t1 - t0)); if (e1) u = e1(u);
  const P0 = norm(keys[Math.max(0, i - 1)][1]), P1 = norm(keys[i][1]), P2 = norm(keys[i + 1][1]), P3 = norm(keys[Math.min(n - 1, i + 2)][1]);
  const o = {};
  for (const k of new Set([...Object.keys(P1), ...Object.keys(P2)])) {
    const a = P1[k], b = P2[k];
    if (a === undefined || b === undefined) { o[k] = u < 0.5 ? (a ?? b) : (b ?? a); continue; }
    if (Array.isArray(a)) {
      const arc = ['hip', 'handL', 'handR', 'footL', 'footR'].includes(k) && P0[k] && P3[k];
      o[k] = arc ? catmull(P0[k], a, b, P3[k], u) : a.map((x, j) => lerp(x, b[j], u));
    } else o[k] = typeof a === 'number' ? lerp(a, b, u) : (u < 0.5 ? a : b);
  }
  return o;
}
export const addPose = (P, D) => { const o = { ...P }; for (const k of Object.keys(D)) o[k] = Array.isArray(D[k]) && Array.isArray(P[k]) ? P[k].map((x, i) => x + (D[k][i] || 0)) : D[k]; return o; };
