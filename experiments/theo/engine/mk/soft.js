// Cloth, hair and ropes that move by themselves: nodes on springs in the world, pushed out of the bodies, drawn as smooth thick shells.
//   const c = new Cloth(human, { nu, nv, closed, at: (u, v) => [x, y, z], bind: (u, v) => [['hips', 1]], hold: v => 1..0, mat, fold, thick });
//        a sheet of nu x nv nodes: u runs along the hem, v from the pinned edge (0) to the free one (1); at: its shape in the rest pose
//   const h = new Locks(human, [{ p: [points from the root], w, t, up, wave }], { mat });      hair, beards, tails, ribbons
//   const r = new Rope({ n, len });      a chain or a lasso between two places
// human.apply() moves everything that hangs on a person. The film sets SIM for every frame (key: shot, i: frame in the shot, rate: speed of
// time); a frame out of turn starts the piece afresh, so the film plays a shot from its first frame before it draws a later one.
import * as THREE from 'three';
import { cel, hull, hullMat, SHADOW_LAYER } from './cel.js';
import { Strokes, inkMat } from './ink.js';
import { clamp, lerp, smooth, noise1, srand, FPS } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), I4 = new THREE.Matrix4();
export const SIM = { key: '', i: 0, rate: 1, t: 0, wind: [0, 0, 0], gust: 0, floor: 0, push: [], solids: [], g: 9.8, sub: 1, tick: 0, frozen: false, bare: false, raw: false, near: null, free: null, ahead: new Set() };      // tick: one more with every run of a shot's function; frozen, bare: cloth stays as it is; near, free, raw: touch.js
export const simReset = () => { SIM.rate = 1; SIM.wind = [0, 0, 0]; SIM.gust = 0; SIM.floor = 0; SIM.push = []; SIM.solids = []; SIM.g = 9.8; SIM.sub = 1; };

// ---- what cloth and hair lie on: limbs as cones, the trunk as oval slices, the skull as an egg, all measured on the skin --------------------------------------
const pct = (a, q) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
export class Body {
  constructor(human) {
    this.h = human; const r = human.rig, g = human.meshes.skin.geometry, P = g.userData.rest || g.attributes.position.array, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array, n = P.length / 3, k = human.k, H = b => r.H[r.i[b]], T = b => r.T[r.i[b]], W = names => { const s = new Set(names.map(x => r.i[x])), w = new Float32Array(n); for (let v = 0; v < n; v++) for (let q = 0; q < 4; q++) if (s.has(bi[v * 4 + q])) w[v] += bw[v * 4 + q] / 255; return w; }, p = V(); this.c = [];
    for (const S of ['L', 'R']) for (const [nm, set, e] of [['th', ['th'], 0], ['sh', ['sh'], 0], ['ua', ['ua', 'ua2'], 0], ['fa', ['fa', 'fa2'], 0]]) {
      const w = W(set.map(x => x + S)), a = H(nm + S).clone(), b = T(nm + S).clone(), ax = b.clone().sub(a), L = ax.length(), B = [[], [], [], []]; ax.normalize(); for (let v = 0; v < n; v++) { if (w[v] < 0.6) continue; p.fromArray(P, v * 3).sub(a); const t = p.dot(ax) / L; if (t < 0.02 || t > 0.98) continue; B[Math.min(3, Math.floor(t * 4))].push(p.addScaledVector(ax, -t * L).length()); }
      const m = B.map(x => pct(x, 0.8) || 0.05 * k), r0 = Math.max(m[0], m[1]) * 1.02, r1 = (m[2] + m[3]) / 2; this.c.push({ n: nm + S, type: 0, i: r.i[nm + S], a, b, ra: r0, rb: r1, w: new Float64Array(20) });
    }
    for (const S of ['L', 'R']) { const a = H('foot' + S), b = T('toe' + S); this.c.push({ n: 'foot' + S, type: 0, i: r.i['foot' + S], a: a.clone().add(V(0, -0.02 * k, 0)), b: b.clone().add(V(0, 0.012 * k, -0.01 * k)), ra: 0.05 * k, rb: 0.042 * k, w: new Float64Array(20) }); }
    const trunk = W(['hips', 'spine', 'spine1', 'chest']), legs = W(['thL', 'thR']), arm = W(['clavL', 'clavR', 'uaL', 'uaR', 'ua2L', 'ua2R']), sec = y => { const X = [], Z = []; for (let v = 0; v < n; v++) if (Math.abs(P[v * 3 + 1] - y) < 0.022 * k && trunk[v] + legs[v] > 0.55 && arm[v] < 0.42) { X.push(Math.abs(P[v * 3])); Z.push(P[v * 3 + 2]); } const z0 = pct(Z, 0.03), z1 = pct(Z, 0.97); return { rx: Math.max(0.05 * k, pct(X, 0.985)), rz: Math.max(0.05 * k, (z1 - z0) / 2), zc: (z0 + z1) / 2 }; }; this.sec = sec;
    const ys = [['hips', H('thL').y - 0.05 * k, H('spine').y], ['spine', H('spine').y, H('spine1').y], ['spine1', H('spine1').y, H('chest').y], ['chest', H('chest').y, H('uaL').y + 0.01 * k]];
    for (const [nm, y0, y1] of ys) { const s0 = sec(y0), s1 = sec(y1); this.c.push({ n: nm, type: 1, i: r.i[nm], a: V(0, y0, s0.zc), b: V(0, y1, s1.zc), s0, s1, w: new Float64Array(20) }); }
    // the seat: a ball in each cheek, it hangs half on the pelvis and half on the thigh like the skin there, so cloth goes round it in a squat
    for (const S of ['L', 'R']) { const h = H('th' + S), sg = S === 'L' ? 1 : -1; let zm = 1e9, y0 = h.y; for (let v = 0; v < n; v++) { const y = P[v * 3 + 1]; if (arm[v] > 0.2 || Math.abs(y - h.y) > 0.1 * k || Math.abs(P[v * 3] - h.x) > 0.03 * k) continue; if (P[v * 3 + 2] < zm) { zm = P[v * 3 + 2]; y0 = y; } } const ra = Math.max(0.05 * k, Math.min(0.1 * k, (h.z - zm) * 0.8)), a = V(h.x - sg * 0.004 * k, y0, zm + ra); this.c.push({ n: 'seat' + S, type: 0, i: r.i.hips, i2: r.i['th' + S], a, b: a.clone().add(V(0, 0.001 * k, 0)), ra, rb: ra, w: new Float64Array(20) }); }
    for (const S of ['L', 'R']) { const u = this.c.find(x => x.n === 'ua' + S); this.c.push({ n: 'clav' + S, type: 0, i: r.i['clav' + S], a: H('clav' + S).clone().add(V(0, -0.012 * k, -0.02 * k)), b: H('ua' + S).clone(), ra: 0.052 * k, rb: u.ra * 0.92, w: new Float64Array(20) }); }
    this.c.push({ n: 'neck', type: 0, i: r.i.neck, a: H('neck').clone(), b: H('head').clone(), ra: 0.062 * k, rb: 0.055 * k, w: new Float64Array(20) });
    { const w = W(['head']), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], y0 = H('head').y + 0.01 * k; for (let v = 0; v < n; v++) if (w[v] > 0.9 && P[v * 3 + 1] > y0) for (let q = 0; q < 3; q++) { const x = P[v * 3 + q]; if (q === 0 && Math.abs(P[v * 3]) > 0.09 * k) continue; lo[q] = Math.min(lo[q], x); hi[q] = Math.max(hi[q], x); } this.c.push({ n: 'head', type: 2, i: r.i.head, a: V((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2 - 0.004 * k), r: V((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2 - 0.004 * k), w: new Float64Array(20) }); }
    this.by = Object.fromEntries(this.c.map(c => [c.n, c]));
  }
  // rest -> world for this frame
  update() {
    const { rig: r, root } = this.h, M = root.matrixWorld, s = (this.s = root.matrixWorld.getMaxScaleOnAxis()), a = V(), b = V(), x = V(), y = V(), z = V(), q = new THREE.Quaternion();
    for (const c of this.c) {
      const H = r.H[c.i], R = r.R[c.i], O = r.P[c.i], w = c.w, pt = (p, out) => { out.copy(p).sub(H).applyQuaternion(R).add(O); if (c.i2 !== undefined) out.add(x.copy(p).sub(r.H[c.i2]).applyQuaternion(r.R[c.i2]).add(r.P[c.i2])).multiplyScalar(0.5); return out.applyMatrix4(M); }; pt(c.a, a);
      if (c.type < 2) { pt(c.b, b); b.sub(a); w[0] = a.x; w[1] = a.y; w[2] = a.z; w[3] = b.x; w[4] = b.y; w[5] = b.z; w[6] = Math.max(1e-9, b.lengthSq()); }
      q.setFromRotationMatrix(_m.extractRotation(M)).multiply(R); if (c.type === 0) { w[7] = c.ra * s; w[8] = c.rb * s; const e = _n.makeRotationFromQuaternion(q).elements; for (let i = 0; i < 9; i++) w[9 + i] = e[(i / 3 | 0) * 4 + i % 3]; continue; } x.set(1, 0, 0).applyQuaternion(q); y.set(0, 1, 0).applyQuaternion(q); z.set(0, 0, 1).applyQuaternion(q);
      if (c.type === 1) { w[7] = x.x; w[8] = x.y; w[9] = x.z; w[10] = z.x; w[11] = z.y; w[12] = z.z; w[13] = c.s0.rx * s; w[14] = c.s0.rz * s; w[15] = c.s1.rx * s; w[16] = c.s1.rz * s; }
      else { w[0] = a.x; w[1] = a.y; w[2] = a.z; w[3] = x.x; w[4] = x.y; w[5] = x.z; w[6] = y.x; w[7] = y.y; w[8] = y.z; w[9] = z.x; w[10] = z.y; w[11] = z.z; w[12] = c.r.x * s; w[13] = c.r.y * s; w[14] = c.r.z * s; }
    }
    return this;
  }
}
const _m = new THREE.Matrix4(), _n = new THREE.Matrix4();
// X: places, V0: velocities, j: node; pushes it out of one body part grown by m; true when it touched
export function push(X, j, c, m) {
  const w = c.w, x = X[j], y = X[j + 1], z = X[j + 2];
  if (c.type === 0) {
    let t = ((x - w[0]) * w[3] + (y - w[1]) * w[4] + (z - w[2]) * w[5]) / w[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - w[0] - w[3] * t, dy = y - w[1] - w[4] * t, dz = z - w[2] - w[5] * t, d2 = dx * dx + dy * dy + dz * dz, r = w[7] + (w[8] - w[7]) * t + m; if (d2 >= r * r || d2 < 1e-12) return false; const q = r / Math.sqrt(d2) - 1; X[j] += dx * q; X[j + 1] += dy * q; X[j + 2] += dz * q; return true;
  }
  if (c.type === 1) {
    const t = ((x - w[0]) * w[3] + (y - w[1]) * w[4] + (z - w[2]) * w[5]) / w[6]; if (t < -0.04 || t > 1.04) return false; const dx = x - w[0] - w[3] * t, dy = y - w[1] - w[4] * t, dz = z - w[2] - w[5] * t, a = dx * w[7] + dy * w[8] + dz * w[9], b = dx * w[10] + dy * w[11] + dz * w[12], rx = w[13] + (w[15] - w[13]) * t + m, rz = w[14] + (w[16] - w[14]) * t + m, e = Math.sqrt(a * a / (rx * rx) + b * b / (rz * rz)); if (e >= 1 || e < 1e-6) return false; const q = 1 / e - 1; X[j] += (w[7] * a + w[10] * b) * q; X[j + 1] += (w[8] * a + w[11] * b) * q; X[j + 2] += (w[9] * a + w[12] * b) * q; return true;
  }
  if (c.type === 2) {
    const dx = x - w[0], dy = y - w[1], dz = z - w[2], a = dx * w[3] + dy * w[4] + dz * w[5], b = dx * w[6] + dy * w[7] + dz * w[8], d = dx * w[9] + dy * w[10] + dz * w[11], rx = w[12] + m, ry = w[13] + m, rz = w[14] + m, e = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + d * d / (rz * rz)); if (e >= 1 || e < 1e-6) return false; const q = 1 / e; X[j] = w[0] + dx * q; X[j + 1] = w[1] + dy * q; X[j + 2] = w[2] + dz * q; return true;
  }
  // a block: [x0, x1, top, z0, z1, depth]
  if (x > w[0] - m && x < w[1] + m && z > w[3] - m && z < w[4] + m && y < w[2] + m && y > w[2] - w[5]) { const up = w[2] + m - y, sx = Math.min(x - w[0] + m, w[1] + m - x), sz = Math.min(z - w[3] + m, w[4] + m - z); if (up <= sx && up <= sz) X[j + 1] = w[2] + m; else if (sx < sz) X[j] = x - w[0] < w[1] - x ? w[0] - m : w[1] + m; else X[j + 2] = z - w[3] < w[4] - z ? w[3] - m : w[4] + m; return true; }
  return false;
}
// A garment that goes round a limb must stay on its side of it, however fast the limb moves: D holds for every node and every limb the direction from the limb to the node in the rest pose,
// it turns with the limb, and a node that stands in the shadow of the limb along this direction is lifted onto its surface. A node belongs to the limb it lies along (own: 1 .. 0): the sleeve
// over the forearm has nothing to do with the upper arm, and round the joint its direction turns from the one to the other, so nothing leaps to and fro at a sharply bent elbow or knee.
const NEXT = { ua: 'fa', th: 'sh' }, BEFORE = { fa: 'ua', sh: 'th' };
// back: a cloak hangs behind both legs: its directions stay with the pelvis for the whole length of the legs, so a leg that swings back carries the cloth on its back and does not come out through it
function wrapDirs(P, n, caps, k, free = null, hips = null, back = false) {
  const C = caps.length, D = new Float32Array(n * C * 3), own = new Float32Array(n * C).fill(1), top = hips && caps.some(c => c.n[0] === 't') ? new Float32Array(n * C).fill(back ? 1 : 0) : null, mate = caps.map(c => { const a = c.n.slice(0, 2), S = c.n.slice(2), q = NEXT[a] || BEFORE[a]; return q ? caps.findIndex(x => x.n === q + S) : -1; }), p = V(), e = V(), q = V(), o = V();
  const along = c => { e.copy(c.b).sub(c.a); return q.copy(p).sub(c.a).dot(e) / e.lengthSq(); };
  for (let i = 0; i < n; i++) caps.forEach((c, l) => {
    p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); e.copy(c.b).sub(c.a).normalize(); q.copy(p).sub(c.a); q.addScaledVector(e, -q.dot(e)); const d = q.length(), f = clamp(1 - d / (0.05 * k)); if (f > 0) { o.set(p.x, 0, p.z).normalize(); o.addScaledVector(e, -o.dot(e)).normalize(); q.normalize().lerp(o, f); } q.normalize(); q.toArray(D, (i * C + l) * 3);
    if (mate[l] >= 0 && !back) { const first = !!NEXT[c.n.slice(0, 2)], A = first ? c : caps[mate[l]], B = first ? caps[mate[l]] : c, t = along(A), s = t < 1 ? t : 1 + Math.max(0, along(B)), b = smooth(clamp((s - 0.75) / 0.5)); own[i * C + l] = first ? 1 - b : b; }
    if (top && !back && c.n[0] === 't') top[i * C + l] = (1 - smooth(clamp((along(c) + 0.12) / 0.5))) * smooth(clamp(-1.5 * D[(i * C + l) * 3 + 2]));
    if (free && free[i]) own[i * C + l] = 0;
  }); return { D, own, mate, top, hips, back };
}
function wrapPush(X, n, W, caps, m, hit, hold) {
  const C = caps.length, { D, own, mate, top, hips, back } = W; for (let l = 0; l < C; l++) {
    const hw = top && (back || caps[l].n[0] === 't') ? hips.w : null, w = caps[l].w, mt = mate[l], u = mt >= 0 ? caps[mt].w : null, ax = w[0], ay = w[1], az = w[2], ex = w[3], ey = w[4], ez = w[5], il = 1 / w[6], ra = w[7] + m, dr = w[8] - w[7], rm = Math.max(w[7], w[8]) + m, r2 = rm * rm; for (let i = 0; i < n; i++) {
      const O = own[i * C + l]; if (O <= 0 || (hold && hold[i] >= 1)) continue; const j = i * 3, x = X[j] - ax, y = X[j + 1] - ay, z = X[j + 2] - az; let t = (x * ex + y * ey + z * ez) * il; if (t < -0.3 || t > 1.3) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = x - ex * t, py = y - ey * t, pz = z - ez * t, g = (i * C + l) * 3, a = D[g], b = D[g + 1], c = D[g + 2]; let dx = w[9] * a + w[12] * b + w[15] * c, dy = w[10] * a + w[13] * b + w[16] * c, dz = w[11] * a + w[14] * b + w[17] * c;
      if (O < 1 && u) { const g2 = (i * C + mt) * 3, a2 = D[g2], b2 = D[g2 + 1], c2 = D[g2 + 2], v = 1 - O; dx = dx * O + (u[9] * a2 + u[12] * b2 + u[15] * c2) * v; dy = dy * O + (u[10] * a2 + u[13] * b2 + u[16] * c2) * v; dz = dz * O + (u[11] * a2 + u[14] * b2 + u[17] * c2) * v; const L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 0.15) continue; dx /= L; dy /= L; dz /= L; }
      // behind the pelvis the way out is the pelvis's own, however high the thigh is lifted (hips.w: its axes x and z in the world)
      if (hw) { const q = top[i * C + l]; if (q > 0) { const X1 = hw[7], X2 = hw[8], X3 = hw[9], Z1 = hw[10], Z2 = hw[11], Z3 = hw[12], v = 1 - q; dx = dx * v + (X1 * a + Z1 * c) * q; dy = dy * v + (X2 * a + Z2 * c) * q; dz = dz * v + (X3 * a + Z3 * c) * q; if (back) { const e = (dx * ex + dy * ey + dz * ez) * il; dx -= ex * e; dy -= ey * e; dz -= ez * e; } const L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 0.15) continue; dx /= L; dy /= L; dz /= L; } }
      const h = px * dx + py * dy + pz * dz, o2 = px * px + py * py + pz * pz - h * h; if (o2 >= r2) continue;
      const r = ra + dr * t, q = r * r - o2; if (q <= 0) continue; const up = Math.sqrt(q) - h; if (up <= 0) continue; X[j] += dx * up; X[j + 1] += dy * up; X[j + 2] += dz * up; if (hit) hit[i] = 1;
    }
  }
}
// solids for SIM.solids: a block (the top of a bed), a ball
export const block = (x0, x1, top, z0, z1, depth = 0.4) => ({ n: 'block', type: 3, w: new Float64Array([x0, x1, top, z0, z1, depth]) });
export const ball = (p, r) => ({ n: 'ball', type: 0, w: new Float64Array([p[0], p[1], p[2], 0, 1e-6, 0, 1e-9, r, r]) });

// the volumes of other figures (SIM.near, touch.js) that this figure's cloth may come to
const others = (h, near) => { const me = near.find(x => x.h === h), L = []; if (!me) return null; for (const o of near) { if (o.h === h) continue; const m = 0.45; if (o.lo[0] > me.hi[0] + m || o.hi[0] < me.lo[0] - m || o.lo[1] > me.hi[1] + m || o.hi[1] < me.lo[1] - m || o.lo[2] > me.hi[2] + m || o.hi[2] < me.lo[2] - m) continue; L.push(...o.c); } return L.length ? L : null; };

// ---- the solver: nodes with a place in the rest pose, links with a length -----------------------------------------------------------------------------------
class Sim {
  // rest: [x, y, z]*N in the figure's rest pose (metres); bind: per node [[bone, weight], ...]; hold: per node 1 pinned .. 0 free (pull to its bound place); on: names of body parts that push it
  init(human, { rest, bind, hold, links, on = [], margin = 0.012, drag = 2.2, reach = null, iter = 7, sub = 3, weight = 1, wind = 1, free = false }) {
    const N = rest.length / 3; Object.assign(this, { h: human, N, rest: Float64Array.from(rest), hold, links, margin, drag, reach, iter, sub, weight, wk: wind, free, x: new Float64Array(N * 3), v: new Float64Array(N * 3), g0: new Float64Array(N * 3), g1: new Float64Array(N * 3), _x: new Float64Array(N * 3), _v: new Float64Array(N * 3), _g: new Float64Array(N * 3), old: new Float64Array(N * 3), key: null, f: -9 });
    this.on = on; this.wr = null; const r = human && human.rig; this.bb = human ? bind.map(b => b.map(([n, w]) => [r.i[n], w])) : null; if (human) human.body ||= new Body(human); return this;
  }
  // names: limbs this garment goes round (see wrapDirs)
  wrapOn(names, m, back = false) { const B = this.h.body.by, c = names.map(n => B[n]); this.wr = { c, m: m * this.h.k, D: wrapDirs(this.rest, this.N, c, this.h.k, null, B.hips, back), hit: new Uint8Array(this.N) }; this.on = this.on.filter(n => !names.includes(n)); }
  goals(out) {
    const { h, rest: R, bb, N } = this, r = h.rig, M = h.root.matrixWorld.elements, q = V();
    for (let i = 0; i < N; i++) { let x = 0, y = 0, z = 0; for (const [b, w] of bb[i]) { q.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]).sub(r.H[b]).applyQuaternion(r.R[b]).add(r.P[b]); x += q.x * w; y += q.y * w; z += q.z * w; } out[i * 3] = M[0] * x + M[4] * y + M[8] * z + M[12]; out[i * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; out[i * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; } return out;
  }
  // one call per frame; a second call in the same frame repeats it with the newer pose
  advance() {
    const S = SIM, same = this.key === S.key; if (this.h) this.h.body.update(); this.ot = this.h && S.near && this.keep !== false ? others(this.h, S.near) : null;
    if (same && this.f === S.i) { this.x.set(this._x); this.v.set(this._v); this.g0.set(this._g); this.step(S.rate / FPS, this.sub * (S.sub || 1)); return; }
    if (same && this.f === S.i - 1) { this._x.set(this.x); this._v.set(this.v); this.g0.set(this.g1); this._g.set(this.g0); this.f = S.i; this.step(S.rate / FPS, this.sub * (S.sub || 1)); return; }
    this.key = S.key; this.f = S.i; this.goals(this.g1); this.g0.set(this.g1); this.x.set(this.g1); this.v.fill(0); this.start?.(); const w = S.wind; const n0 = this.rest0 ?? 46; this.shake?.('start'); for (let i = 0; i < n0; i++) { this.solve(1 / 45, 1, i < 34 ? 0.86 : 0.95); if (i >= n0 - 24) this.shake?.(1 / (i - n0 + 25)); } this._x.set(this.x); this._v.set(this.v); this._g.set(this.g1);
  }
  // fast limbs and flying people get more small steps, or a forearm leaves its sleeve through the cloth
  step(dt, n) { this.goals(this.g1); if (this.h) { const { g0, g1, N } = this; let m = 0; for (let i = 0; i < N; i += 3) { const j = i * 3, a = g1[j] - g0[j], b = g1[j + 1] - g0[j + 1], c = g1[j + 2] - g0[j + 2]; m = Math.max(m, a * a + b * b + c * c); } n = Math.max(n, Math.min(10, Math.ceil(Math.sqrt(m) / 0.05))); } const h = Math.max(dt, 1e-4) / n; for (let s = 1; s <= n; s++) this.solve(h, s / n, 1); }
  solve(h, u, keep) {
    const { x, v, old: o, N, hold, links: L, g0, g1, reach } = this, S = SIM, G = S.g * this.weight, sc = this.h ? this.h.body.s : 1, dr = 1 - Math.exp(-this.drag * h), wx = S.wind[0] * this.wk, wy = S.wind[1] * this.wk, wz = S.wind[2] * this.wk, gu = S.gust * this.wk, T = S.t; o.set(x);
    for (let i = 0; i < N; i++) {
      const j = i * 3, gx = g0[j] + (g1[j] - g0[j]) * u, gy = g0[j + 1] + (g1[j + 1] - g0[j + 1]) * u, gz = g0[j + 2] + (g1[j + 2] - g0[j + 2]) * u, H = hold[i]; if (H >= 1) { x[j] = gx; x[j + 1] = gy; x[j + 2] = gz; continue; }
      let ax = wx, ay = wy, az = wz; if (gu) { const n1 = noise1(T * 3.1 + x[j] * 0.9 + x[j + 1] * 0.7, 3), n2 = noise1(T * 2.7 + x[j + 2] * 0.9 + 4, 5); ax += gu * n1; ay += gu * 0.35 * n2; az += gu * n2; }
      v[j] = (v[j] + (ax - v[j]) * dr) * keep; v[j + 1] = (v[j + 1] + (ay - v[j + 1]) * dr - G * h) * keep; v[j + 2] = (v[j + 2] + (az - v[j + 2]) * dr) * keep;
      for (const p of S.push) { const dx = x[j] - p.at[0], dy = x[j + 1] - p.at[1], dz = x[j + 2] - p.at[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6; if (d > p.r) continue; const q = p.k * (1 - d / p.r) * h * 30 / d; v[j] += dx * q; v[j + 1] += dy * q; v[j + 2] += dz * q; }
      x[j] += v[j] * h; x[j + 1] += v[j + 1] * h; x[j + 2] += v[j + 2] * h; if (H > 0) { const e = 1 - Math.pow(1 - H, h * 60); x[j] += (gx - x[j]) * e; x[j + 1] += (gy - x[j + 1]) * e; x[j + 2] += (gz - x[j + 2]) * e; }
      if (reach) { const R = reach[i] * sc, dx = x[j] - gx, dy = x[j + 1] - gy, dz = x[j + 2] - gz, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > R) { const q = R / d; x[j] = gx + dx * q; x[j + 1] = gy + dy * q; x[j + 2] = gz + dz * q; } }
    }
    const { a, b, l, s, n } = L, OT = this.ot, cs = this.on, B = this.h ? this.h.body.by : null, fl = S.floor + 0.006, mg = this.margin;
    for (let it = 0; it < this.iter; it++) {
      for (let q = 0; q < n; q++) {
        const i = a[q] * 3, j = b[q] * 3, dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, w0 = hold[a[q]] >= 1 ? 0 : 1, w1 = hold[b[q]] >= 1 ? 0 : 1, w = w0 + w1; if (!w) continue; const len = l[q] * sc; let k = s[q]; if (k < 0) { if (d <= len) continue; k = -k; }      // a negative stiffness only keeps it from stretching
        const e = (d - len) / d * k / w; x[i] += dx * e * w0; x[i + 1] += dy * e * w0; x[i + 2] += dz * e * w0; x[j] -= dx * e * w1; x[j + 1] -= dy * e * w1; x[j + 2] -= dz * e * w1;
      }
      if (it % 2 === 0 || it === this.iter - 1) { const W = this.wr; if (W) { W.hit.fill(0); wrapPush(x, N, W.D, W.c, W.m * sc, W.hit, hold); } if (this.lay) this.lift(x, this.lay.J, N, this.lay.m, hold, W ? W.hit : null); for (let i = 0; i < N; i++) { if (hold[i] >= 1) continue; const j = i * 3; let hit = W ? W.hit[i] === 1 : false; if (B) for (const c of cs) if (push(x, j, B[c], mg * sc)) hit = true; for (const c of S.solids) if (push(x, j, c, mg)) hit = true; if (OT) for (const c of OT) if (push(x, j, c, mg + c.pad)) hit = true; if (x[j + 1] < fl) { x[j + 1] = fl; hit = true; } if (hit) { o[j] += (x[j] - o[j]) * 0.35; o[j + 1] += (x[j + 1] - o[j + 1]) * 0.35; o[j + 2] += (x[j + 2] - o[j + 2]) * 0.35; } } }
    }
    const q = 1 / h; for (let j = 0; j < N * 3; j++) { let w = (x[j] - o[j]) * q; if (w > 40) w = 40; else if (w < -40) w = -40; v[j] = w; }
  }
}
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const linkSet = () => { const a = [], b = [], l = [], s = []; return { add(i, j, len, k) { a.push(i); b.push(j); l.push(len); s.push(k); }, done: () => ({ a: Int32Array.from(a), b: Int32Array.from(b), l: Float64Array.from(l), s: Float64Array.from(s), n: a.length }) }; };
const cr = t => { const a = t * t, b = a * t; return [-0.5 * b + a - 0.5 * t, 1.5 * b - 2.5 * a + 1, -1.5 * b + 2 * a + 0.5 * t, 0.5 * b - 0.5 * a]; };
// a mesh whose numbers are places in the world
const worldMesh = m => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.identity(); return m; };

// a torn edge for Cloth's `cut`: n teeth, depth: the deepest cut (share of the length), odd widths and lengths; the first and the last meet
export const teeth = (n, depth = 0.2, { seed = 1, sharp = 1, floor = 0.15 } = {}) => { const r = srand(seed), X = [0], D = []; for (let i = 0; i < n; i++) X.push(X[i] + 0.55 + 0.9 * r()); const W = X[n]; for (let i = 0; i < n; i++) D.push([lerp(floor, 1, r()), lerp(0.0, 0.45, r()), lerp(0.25, 0.75, r())]); D.push(D[0]); return u => { const x = (((u % 1) + 1) % 1) * W; let i = 0; while (i < n - 1 && x > X[i + 1]) i++; const t = (x - X[i]) / (X[i + 1] - X[i]), [a, b, m] = D[i], c = D[i + 1][0], q = t < m ? lerp(a, b * 0.4, Math.pow(t / m, sharp)) : lerp(b * 0.4, c, Math.pow((t - m) / (1 - m), 1 / sharp)); return 1 - depth * q; }; };

// ---- cloth ----------------------------------------------------------------------------------------------------------------------------------------------------------
export class Cloth extends Sim {
  // o: nu, nv (nodes), closed (a tube), at(u, v), bind(u, v, p), hold(v, u) 1 pinned .. 0 free, on: body parts, mu, mv (finer grid for the drawing), fold(u, v) m along the normal (pleats), thick (m),
  //    mat (cel options or a material), lining: [colour, shade], stretch: how stiff across (0..1), give: how far it may be stretched across before that (1.5: by a half; for a closed skirt round knees that go wide apart), shear, bend, reach(v, u) m, outline: hullMat options, wide: hull material of the whole figure
  //    over: another Cloth made before it that it lies on (a robe on its kilt): it stays outside of that one, overM: how far (m)
  //    cut(u): how much of the length is left at u (a torn hem, tufts of fur), see teeth();   wrap: limbs the cloth goes round and may never pass, ['thL', 'thR', 'shL', 'shR'], wrapM: how far off them (m)
  constructor(human, o) {
    super(); this.o = o; const { nu, nv, closed = false } = o, k = human.k, rest = [], bind = [], hold = [], reach = o.reach ? [] : null, C = closed ? nu : nu - 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = i / C, v = j / (nv - 1), p = o.at(u, v); rest.push(...p); bind.push(o.bind(u, v, p)); hold.push(o.hold(v, u)); if (reach) reach.push(o.reach(v, u)); }
    const L = linkSet(), id = (i, j) => j * nu + (closed ? (i + nu) % nu : i), D = (a, b) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]), add = (i, j, e, f, s) => { if (j < 0 || f < 0 || j >= nv || f >= nv || (!closed && (i < 0 || e < 0 || i >= nu || e >= nu))) return; const a = id(i, j), b = id(e, f); if (a === b) return; if (o.give && i !== e) { L.add(a, b, D(a, b) * (j === f ? o.give : (1 + o.give) / 2), -s); L.add(a, b, D(a, b), Math.min(s, 0.03)); return; } L.add(a, b, D(a, b), s); };
    const sx = o.stretch ?? 0.7, sh = o.shear ?? 0.25, be = o.bend ?? 0.12; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { add(i, j, i, j + 1, 1); add(i, j, i + 1, j, sx); add(i, j, i + 1, j + 1, sh); add(i + 1, j, i, j + 1, sh); add(i, j, i, j + 2, be); if (nu > 6) add(i, j, i + 2, j, be * 0.6); }
    this.init(human, { rest, bind, hold, reach, links: L.done(), on: o.on || [], margin: (o.margin ?? 0.012) * k, drag: o.drag ?? 2.2, iter: o.iter ?? 7, sub: o.sub ?? 3, weight: o.weight ?? 1, wind: o.wind ?? 1 }); this.nu = nu; this.nv = nv; this.closed = closed; if (o.wrap) this.wrapOn(o.wrap, o.wrapM ?? 0.022, o.back); this.build(); if (o.over) this.layOn(o.over, o.overM ?? 0.012); (human.soft ||= []).push(this);
  }
  // the place of the cloth below that lies under each node (J) and under each drawn point (K): at the start of a shot the nearest one in the rest pose, then it wanders with the cloth
  layOn(c, m) { const R = c.mesh.geometry.attributes.aR.array, near = (P, n) => { const J = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { let b = 0.12 * this.h.k; for (let j = 0; j < c.M; j++) { if (c.uv[j * 2 + 1] > 0.97) continue; const d = Math.hypot(P[i * 3] - R[j * 3], P[i * 3 + 1] - R[j * 3 + 1], P[i * 3 + 2] - R[j * 3 + 2]); if (d < b) { b = d; J[i] = j; } } } return J; }, J0 = near(this.rest, this.N), K0 = near(this.mesh.geometry.attributes.aR.array, this.M); this.lay = { c, m: m * this.h.k, J0, K0, J: J0.slice(), K: K0.slice() }; const st = this.start; this.start = () => { st?.call(this); this.lay.J.set(J0); this.lay.K.set(K0); }; }
  lift(X, J, n, m, hold, hit = null) {
    const c = this.lay.c, { p, nn, cols, rows, closed } = c, sc = this.h.body.s, side = (0.05 * this.h.k * sc) ** 2, deep = -0.16 * this.h.k * sc; m *= sc;
    for (let i = 0; i < n; i++) {
      let q = J[i]; if (q < 0 || (hold && hold[i] >= 1)) continue; const j = i * 3, X0 = X[j], Y0 = X[j + 1], Z0 = X[j + 2], D = e => { const a = p[e * 3] - X0, b = p[e * 3 + 1] - Y0, d = p[e * 3 + 2] - Z0; return a * a + b * b + d * d; }; let r = Math.floor(q / cols), u = q % cols, d0 = D(q);
      for (let s = 3; s > 0; s = s === 3 ? 1 : 0) for (let g = 0; g < 10; g++) { let br = r, bu = u, bd = d0; for (const [a, b] of STEP) { const R = r + a * s; let U = u + b * s; if (R < 0 || R >= rows) continue; if (closed) U = (U + cols) % cols; else if (U < 0 || U >= cols) continue; const d = D(R * cols + U); if (d < bd) { bd = d; br = R; bu = U; } } if (br === r && bu === u) break; r = br; u = bu; d0 = bd; }
      q = r * cols + u; J[i] = q; if (r >= rows - 1) continue; q *= 3; const x = X0 - p[q], y = Y0 - p[q + 1], z = Z0 - p[q + 2], d = x * nn[q] + y * nn[q + 1] + z * nn[q + 2]; if (d >= m || d < deep || x * x + y * y + z * z - d * d > side) continue; X[j] += nn[q] * (m - d); X[j + 1] += nn[q + 1] * (m - d); X[j + 2] += nn[q + 2] * (m - d); if (hit) hit[i] = 1;
    }
  }
  build() {
    const { nu, nv, closed, o, h } = this, mu = (this.mu = o.mu ?? (closed ? nu * 6 : (nu - 1) * 6)), mv = (this.mv = o.mv ?? (nv - 1) * 4), cols = (this.cols = closed ? mu : mu + 1), rows = (this.rows = mv + 1), M = (this.M = cols * rows), ID = new Int32Array(M * 16), WT = new Float32Array(M * 16), th = (this.th = (o.thick ?? 0.006) * h.k);
    const ax = (t, n, cl) => { const s = t * (cl ? n : n - 1), i = cl ? Math.floor(s) : Math.min(n - 2, Math.floor(s)), w = cr(s - i), r = []; for (let q = 0; q < 4; q++) { let j = i + q - 1; if (cl) r.push([(j + n) % n, w[q]]); else if (j < 0) { r.push([0, 2 * w[q]]); r.push([1, -w[q]]); } else if (j >= n) { r.push([n - 1, 2 * w[q]]); r.push([n - 2, -w[q]]); } else r.push([j, w[q]]); } const m = new Map(); for (const [j, x] of r) m.set(j, (m.get(j) || 0) + x); return [...m].filter(e => Math.abs(e[1]) > 1e-9); };
    this.uv = new Float32Array(M * 2); this.fd = new Float32Array(M); this.cutAt = o.cut ? Float32Array.from({ length: cols }, (_, i) => o.cut(i / mu)) : null; for (let j = 0; j < rows; j++) { const v0 = j / mv, B0 = o.cut ? null : ax(v0, nv, false); for (let i = 0; i < cols; i++) { const u = i / mu, v = o.cut ? v0 * this.cutAt[i] : v0, B = B0 || ax(v, nv, false), A = ax(u, nu, closed), m = j * cols + i; let q = 0; for (const [a, wa] of A) for (const [b, wb] of B) { if (q >= 16) break; ID[m * 16 + q] = b * nu + a; WT[m * 16 + q++] = wa * wb; } this.uv[m * 2] = u; this.uv[m * 2 + 1] = v; this.fd[m] = o.fold ? o.fold(u, v) * h.k : 0; } }
    Object.assign(this, { ID, WT, p: new Float32Array(M * 3), nn: new Float32Array(M * 3) }); if (this.wr) { const R = new Float32Array(M * 3); for (let m = 0; m < M; m++) R.set(o.at(this.uv[m * 2], this.uv[m * 2 + 1]), m * 3); this.wf = wrapDirs(R, M, this.wr.c, h.k, typeof o.sewn === 'number' ? Uint8Array.from({ length: M }, (_, m) => (this.uv[m * 2 + 1] < 0.05 ? 1 : 0)) : null, h.body.by.hips, o.back); }
    const G = new THREE.BufferGeometry(), at = (n, a, s) => G.setAttribute(n, new THREE.BufferAttribute(a, s)), pos = (this.pos = new Float32Array(M * 6)), nor = (this.nor = new Float32Array(M * 6)), sn = (this.sn = new Float32Array(M * 6)), F = new Float32Array(M * 4), R = new Float32Array(M * 6), UV = new Float32Array(M * 4), I = [];
    for (let m = 0; m < M; m++) { const u = this.uv[m * 2], v = this.uv[m * 2 + 1], p = o.at(u, v); for (const [e, d] of [[m, 0], [m + M, 2]]) { F[e * 2] = u + d; F[e * 2 + 1] = v; UV[e * 2] = u; UV[e * 2 + 1] = v; R.set(p, e * 3); } }
    const ci = i => (closed ? i % cols : i), qd = (a, b, c, d) => I.push(a, c, b, b, c, d), nc = closed ? cols : cols - 1, f = o.flip ? 1 : 0; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < nc; i++) { const a = j * cols + i, b = j * cols + ci(i + 1), c = a + cols, d = b + cols; if (f) { qd(b, a, d, c); qd(a + M, b + M, c + M, d + M); } else { qd(a, b, c, d); qd(b + M, a + M, d + M, c + M); } }
    const rim = (a, b) => { if (f) I.push(a, b, a + M, b, b + M, a + M); else I.push(a, a + M, b, b, a + M, b + M); }; for (let i = 0; i < nc; i++) { rim(i, ci(i + 1)); const z = (rows - 1) * cols; rim(z + ci(i + 1), z + i); } if (!closed) for (let j = 0; j < rows - 1; j++) { rim((j + 1) * cols, j * cols); rim(j * cols + cols - 1, (j + 1) * cols + cols - 1); }
    at('position', pos, 3); at('normal', nor, 3); at('aSN', sn, 3); at('aF', F, 2); at('aR', R, 3); at('uv', UV, 2); { const hi = o.hemInk ?? (o.cut ? 0.35 : 1), su = typeof o.sewn === 'number' ? o.sewn : 1; at('aW', Float32Array.from({ length: M * 2 }, (_, m) => { const v = this.uv[(m % M) * 2 + 1]; return lerp(su, 1, clamp(v * 14)) * lerp(1, hi, smooth(clamp((v - 0.72) / 0.2))); }), 1); } G.setIndex(I);      // (aW: torn strips are narrow, with a full outline they would be black)
    const mt = o.mat.isMaterial ? o.mat : cel({ ...o.mat, dye: (o.lining ? `if ( F.x > 1.5 ) { base = vec3( ${g3(o.lining[0])} ); own = vec3( ${g3(o.lining[1])} ); } else { ${o.mat.dye || ''} }` : o.mat.dye ? `if ( F.x > 1.5 ) F.x -= 2.0; ${o.mat.dye}` : '') || undefined })      /* (the inside without a lining is painted like the outside) */, me = (this.mesh = worldMesh(new THREE.Mesh(G, mt))); me.layers.enable(SHADOW_LAYER); this.h.root.add(me);
    const ol = h.outline; if (o.outline !== false && ol) worldMesh(hull(me, { mat: hullMat({ w: 0.0042, min: 1.4, max: 16, ...(h.o.outline || {}), ...(o.outline || {}), smooth: true, wattr: true }) })); if (o.wide) worldMesh(hull(me, { mat: o.wide }));
  }
  // From now on it goes round these limbs, without names no more. For a wide sleeve on an arm that is flung about: its nodes stand far apart and let a thin forearm through.
  // Set it before the figure is posed in every frame of the shot and take it off after, the other shots keep their sleeves as they were
  hug(names, m = 0.012) {
    if (!names) { if (this.hg) { this.wr = null; this.on = this.hg.off; } return this; }
    if (!this.hg) { const { M, uv, o, on } = this, R = new Float32Array(M * 3); for (let i = 0; i < M; i++) R.set(o.at(uv[i * 2], uv[i * 2 + 1]), i * 3); this.wrapOn(names, m); this.hg = { off: on, on: this.on, wr: this.wr, wf: wrapDirs(R, M, this.wr.c, this.h.k, null, this.h.body.by.hips) }; }
    this.wr = this.hg.wr; this.wf = this.hg.wf; this.on = this.hg.on; return this;
  }
  // pen strokes that lie on the cloth: pts [[u, v], ...]; done() once after the last one
  pen(pts, st = {}) { (this.st ||= []).push({ pts, st }); return this; }
  ink(o = {}) { const S = new Strokes(); this.sp = []; for (const { pts, st } of this.st || []) { S.add(pts.map((q, i) => V(i * 0.01, 0, 0)), st); this.sp.push(...pts); } if (S.empty) return this; const g = S.geometry(); this.pg = g; const m = worldMesh(new THREE.Mesh(g, inkMat({ w: 0.001 * this.h.k, min: 0.8, max: 40, fade: 0.8, ...o }))); m.renderOrder = 2; this.h.root.add(m); this.pm = m; return this; }
  surf(u, v, out) {      // a point of the drawn surface
    const { cols, rows, mu, mv, p, closed } = this; let r = closed ? ((u % 1) + 1) % 1 * mu : clamp(u) * mu, i = Math.min(closed ? cols - 1 : cols - 2, Math.floor(r)), fu = r - i; const s = clamp(this.cutAt ? v / this.cutAt[i] : v) * mv, j = Math.min(rows - 2, Math.floor(s)), fv = s - j; const i1 = closed ? (i + 1) % cols : i + 1, a = (j * cols + i) * 3, b = (j * cols + i1) * 3, c = a + cols * 3, d = b + cols * 3, w = [(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv];
    return out.set(p[a] * w[0] + p[b] * w[1] + p[c] * w[2] + p[d] * w[3], p[a + 1] * w[0] + p[b + 1] * w[1] + p[c + 1] * w[2] + p[d + 1] * w[3], p[a + 2] * w[0] + p[b + 2] * w[1] + p[c + 2] * w[2] + p[d + 2] * w[3]);
  }
  // A fold caught in a deep squat, between belly, thigh and shin, never comes to rest in the solver: it leaps to and fro from frame to frame. So the cloth is drawn behind the solver
  // when its nodes tremble (go to and fro, seen from the body), the more the worse they do. A cloth that swings, flies or falls goes one way for a while and is drawn as it is.
  // sk: q where the nodes were drawn last, l where the solver had them last, d their mean step, e its mean length, w how much of the way they go in a frame
  shake(mean) {      // 'start'; in the warm-up: the weight of this step in the mean; then once a frame
    const { x, g1, N } = this, A = (this.sk ||= { q: new Float64Array(N * 3), l: new Float64Array(N * 3), d: new Float64Array(N * 3), e: new Float64Array(N), w: 1, f: -9, key: null, was: null }), { q, l, d, e } = A;
    if (mean === 'start') { for (const c of [q, l, d, e]) c.fill(0); A.w = 1; return; }
    const r = mean || 0.3; for (let i = 0; i < N; i++) {
      const j = i * 3, a = x[j] - g1[j], b = x[j + 1] - g1[j + 1], c = x[j + 2] - g1[j + 2], u = a - l[j], v = b - l[j + 1], w = c - l[j + 2]; l[j] = a; l[j + 1] = b; l[j + 2] = c;
      if (mean) { q[j] += (a - q[j]) * mean; q[j + 1] += (b - q[j + 1]) * mean; q[j + 2] += (c - q[j + 2]) * mean; } if (mean === 1) continue;
      d[j] += (u - d[j]) * r; d[j + 1] += (v - d[j + 1]) * r; d[j + 2] += (w - d[j + 2]) * r; e[i] += (Math.sqrt(u * u + v * v + w * w) - e[i]) * r;
    }
  }
  still() {      // -> the nodes to draw
    const S = SIM, A = this.sk, { x, g1, N } = this, { q, d, e } = A, K = ['q', 'l', 'd', 'e'], first = A.key !== S.key;
    if (!first && A.f === S.i) { A.w = A.was.w; for (const k of K) A[k].set(A.was[k]); } else { A.was ||= Object.fromEntries(K.map(k => [k, new Float64Array(A[k].length)])); A.was.w = A.w; for (const k of K) A.was[k].set(A[k]); }      // a second call in a frame begins where the first one did
    A.key = S.key; A.f = S.i; if (!first) this.shake();
    const J = (this.sj ||= new Float64Array(N)); for (let i = 0; i < N; i++) { const j = i * 3; J[i] = e[i] - Math.sqrt(d[j] * d[j] + d[j + 1] * d[j + 1] + d[j + 2] * d[j + 2]); }
    const t = J.sort()[Math.floor(N * 0.88)] / (this.h ? this.h.k * this.h.body.s : 1), w = lerp(1, 0.04, smooth(clamp((t - 0.006) / 0.02))); A.w = w < A.w ? w : Math.min(w, A.w + 0.06); if (A.w === 1) { for (let j = 0; j < N * 3; j++) q[j] = x[j] - g1[j]; return x; }
    const X = (this.xs ||= new Float64Array(N * 3)); for (let j = 0; j < N * 3; j++) { q[j] += (x[j] - g1[j] - q[j]) * A.w; X[j] = g1[j] + q[j]; } return X;
  }
  normals() {
    const { p, nn, cols, rows, closed } = this, sg = this.o.flip ? -1 : 1; for (let j = 0; j < rows; j++) { const j0 = Math.max(0, j - 1) * cols, j1 = Math.min(rows - 1, j + 1) * cols; for (let i = 0; i < cols; i++) { const i0 = closed ? (i + cols - 1) % cols : Math.max(0, i - 1), i1 = closed ? (i + 1) % cols : Math.min(cols - 1, i + 1), a = (j * cols + i0) * 3, b = (j * cols + i1) * 3, c = (j0 + i) * 3, d = (j1 + i) * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = sg / (Math.sqrt(x * x + y * y + z * z) || 1), m = (j * cols + i) * 3; nn[m] = x * l; nn[m + 1] = y * l; nn[m + 2] = z * l; } }
  }
  update() {
    this.advance(); const x = this.still(), { ID, WT, M, p, nn, pos, nor, sn, th, cols, rows, closed } = this, sc = this.h.body.s; for (let m = 0; m < M; m++) { let a = 0, b = 0, c = 0; for (let q = m * 16, e = q + 16; q < e; q++) { const w = WT[q]; if (w === 0) continue; const j = ID[q] * 3; a += x[j] * w; b += x[j + 1] * w; c += x[j + 2] * w; } p[m * 3] = a; p[m * 3 + 1] = b; p[m * 3 + 2] = c; }
    this.normals(); if (this.o.fold) { const f = this.fd; for (let m = 0; m < M; m++) { const e = f[m] * sc, j = m * 3; p[j] += nn[j] * e; p[j + 1] += nn[j + 1] * e; p[j + 2] += nn[j + 2] * e; } if (!this.wr) this.normals(); } if (this.wr) wrapPush(p, M, this.wf, this.wr.c, this.wr.m * 0.8 * sc, null, null); if (this.lay) this.lift(p, this.lay.K, M, this.lay.m * 0.6, null); if (this.wr || this.lay) this.normals();
    const t = th * sc, M3 = M * 3; for (let j = 0; j < M3; j++) { pos[j] = p[j]; pos[j + M3] = p[j] - nn[j] * t; nor[j] = nn[j]; nor[j + M3] = -nn[j]; sn[j] = nn[j]; sn[j + M3] = -nn[j]; }
    // the outline runs round the edges: their normals lean outwards
    const lean = (m, q) => { const a = m * 3, b = q * 3, dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], dz = p[a + 2] - p[b + 2], l = 1.1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); for (const o of [a, a + M3]) { let X = sn[o] * 0.6 + dx * l, Y = sn[o + 1] * 0.6 + dy * l, Z = sn[o + 2] * 0.6 + dz * l; const e = 1 / Math.sqrt(X * X + Y * Y + Z * Z); sn[o] = X * e; sn[o + 1] = Y * e; sn[o + 2] = Z * e; } };
    for (let i = 0; i < cols; i++) { lean((rows - 1) * cols + i, (rows - 2) * cols + i); if (!this.o.sewn) lean(i, cols + i); } if (!closed) for (let j = 1; j < rows - 1; j++) { lean(j * cols, j * cols + 1); lean(j * cols + cols - 1, j * cols + cols - 2); }
    const A = this.mesh.geometry.attributes; A.position.needsUpdate = A.normal.needsUpdate = A.aSN.needsUpdate = true; if (this.pg) this.lines();
  }
  lines() { const P = this.pg.attributes.position.array, D = this.pg.attributes.aDir.array, a = V(), b = V(), c = V(); let i = 0; for (const { pts } of this.st) { const n = pts.length; for (let q = 0; q < n; q++, i++) { this.surf(pts[q][0], pts[q][1], a); this.surf(...pts[Math.max(0, q - 1)], b); this.surf(...pts[Math.min(n - 1, q + 1)], c); c.sub(b).normalize(); for (let s = 0; s < 2; s++) { const j = (i * 2 + s) * 3; P[j] = a.x; P[j + 1] = a.y; P[j + 2] = a.z; D[j] = c.x; D[j + 1] = c.y; D[j + 2] = c.z; } } } this.pg.attributes.position.needsUpdate = this.pg.attributes.aDir.needsUpdate = true; }
  set visible(v) { this.mesh.visible = v; if (this.pm) this.pm.visible = v; }
}
const g3 = c => { const n = parseInt(String(c).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(x => (x / 255).toFixed(5)).join(', '); };

// ---- locks of hair, beards, tails, ribbons -----------------------------------------------------------------------------------------------------------------------------
export class Locks extends Sim {
  // list: { p: [Vector3 | [x, y, z], ...] the lock from its root in the rest pose (metres), w, t: half width and half thickness (m), up: the side it shows (vector), prof: u => share of the width, wave: [m, turns, phase, u => share of it], hold: [root, tip], bone }
  // o: n (nodes), seg (rings), m (points round), mat, on, hold: [root, tip], bend, dye
  constructor(human, list, o = {}) {
    super(); this.o = o = { n: 7, seg: 12, m: 6, hold: [0.35, 0.0], on: ['head', 'neck', 'chest', 'spine1', 'spine', 'clavL', 'clavR'], ...o }; const k = human.k, n = o.n, rest = [], bind = [], hold = [], L = linkSet(); this.list = list;
    list.forEach((l, q) => {
      const c = new THREE.CatmullRomCurve3(l.p.map(p => (p.isVector3 ? p : V(...p))), false, 'centripetal'), P = c.getSpacedPoints(n - 1), b = q * n, H = l.hold || o.hold; l.up = (l.up ? (l.up.isVector3 ? l.up.clone() : V(...l.up)) : V(0, 0, 1)).normalize(); l.prof ||= u => Math.pow(1 - u, 0.6) * smooth(clamp(u * 5 + 0.55)); l.len = c.getLength();
      P.forEach((p, i) => { const u = i / (n - 1); rest.push(p.x, p.y, p.z); bind.push(l.bind ? l.bind(u, p) : [[l.bone || 'head', 1]]); hold.push(i < (o.pin ?? 1) ? 1 : lerp(H[0], H[1], Math.pow(u, 0.7))); if (i) L.add(b + i - 1, b + i, P[i].distanceTo(P[i - 1]), 1); if (i > 1) L.add(b + i - 2, b + i, P[i].distanceTo(P[i - 2]), o.bend ?? 0.3); });
    });
    this.init(human, { rest, bind, hold, links: L.done(), on: o.on, margin: (o.margin ?? 0.012) * k, drag: o.drag ?? 3, iter: o.iter ?? 6, sub: o.sub ?? 2, weight: o.weight ?? 1, wind: o.wind ?? 1 }); (human.soft ||= []).push(this); this.build();
  }
  build() {
    const { o, list, h } = this, { n, seg, m } = o, R = seg + 1, N = (this.NV = list.length * R * m), G = new THREE.BufferGeometry(), at = (nm, a, s) => G.setAttribute(nm, new THREE.BufferAttribute(a, s)), F = new Float32Array(N * 2), UV = new Float32Array(N * 2), Rr = new Float32Array(N * 3), I = []; this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3);
    this.cw = Array.from({ length: R }, (_, i) => { const s = i / seg * (n - 1), a = Math.min(n - 2, Math.floor(s)), t = s - a; return { a, w: cr(t), d: [-1.5 * t * t + 2 * t - 0.5, 4.5 * t * t - 5 * t, -4.5 * t * t + 4 * t + 0.5, 1.5 * t * t - t] }; });
    list.forEach((l, q) => { const b = q * R * m; for (let i = 0; i < R; i++) for (let e = 0; e < m; e++) { const v = b + i * m + e; F[v * 2] = i / seg; F[v * 2 + 1] = e / m; UV[v * 2] = (q * 0.618) % 1; UV[v * 2 + 1] = l.tint ?? 0; } for (let i = 0; i < seg; i++) for (let e = 0; e < m; e++) { const a = b + i * m + e, c = b + i * m + (e + 1) % m; I.push(a, a + m, c, c, a + m, c + m); } for (let e = 1; e < m - 1; e++) { I.push(b, b + e, b + e + 1); const z = b + seg * m; I.push(z, z + e + 1, z + e); } });
    at('position', this.pos, 3); at('normal', this.nor, 3); at('aSN', this.nor, 3); at('aF', F, 2); at('uv', UV, 2); at('aR', Rr, 3); at('aW', Float32Array.from({ length: N }, (_, v) => lerp(1, 0.22, smooth(clamp((F[v * 2] - 0.62) / 0.38)))), 1); G.setIndex(I);
    const me = (this.mesh = worldMesh(new THREE.Mesh(G, o.mat.isMaterial ? o.mat : cel({ at: 0.12, ...o.mat })))); me.layers.enable(SHADOW_LAYER); h.root.add(me); if (o.outline !== false) worldMesh(hull(me, { mat: hullMat({ w: 0.0034, min: 1.4, max: 14, color: '#0E0B12', ...(o.outline || {}), smooth: true, wattr: true }) })); if (o.wide) worldMesh(hull(me, { mat: o.wide }));
  }
  update() {
    this.advance(); const { o, list, x, cw, pos, nor, h } = this, { n, seg, m } = o, sc = h.body.s, R = seg + 1, T = V(), U = V(), Sd = V(), c = V(), q0 = new THREE.Quaternion(), qr = new THREE.Quaternion().setFromRotationMatrix(_m.extractRotation(h.root.matrixWorld)), P = [0, 0, 0, 0];
    list.forEach((l, q) => {
      const b = q * n, ib = h.rig.i[l.bone || 'head']; q0.copy(qr).multiply(h.rig.R[ib]); U.copy(l.up).applyQuaternion(q0);
      for (let i = 0; i < R; i++) {
        const { a, w, d } = cw[i], u = i / seg; c.set(0, 0, 0); T.set(0, 0, 0); for (let e = 0; e < 4; e++) { const j = a + e - 1, k0 = j < 0 ? 0 : j > n - 1 ? n - 1 : j; let X = x[(b + k0) * 3], Y = x[(b + k0) * 3 + 1], Z = x[(b + k0) * 3 + 2]; if (j < 0) { X = 2 * X - x[(b + 1) * 3]; Y = 2 * Y - x[(b + 1) * 3 + 1]; Z = 2 * Z - x[(b + 1) * 3 + 2]; } else if (j > n - 1) { X = 2 * X - x[(b + n - 2) * 3]; Y = 2 * Y - x[(b + n - 2) * 3 + 1]; Z = 2 * Z - x[(b + n - 2) * 3 + 2]; } c.x += X * w[e]; c.y += Y * w[e]; c.z += Z * w[e]; T.x += X * d[e]; T.y += Y * d[e]; T.z += Z * d[e]; }
        T.normalize(); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-6) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); Sd.crossVectors(T, U); const pr = Math.max(0.02, l.prof(u)) * sc; let W = l.w * pr, H = l.t * pr;
        if (l.sink) c.addScaledVector(U, -l.sink(u) * sc / this.h.k);      // (this part of the lock is out of sight, inside the head)
        if (l.wave) { const f = l.wave[0] * sc * smooth(clamp(u * 2.2)) * (l.wave[3] ? l.wave[3](u) : 1), a1 = Math.PI * 2 * l.wave[1] * u + (l.wave[2] || 0); c.addScaledVector(Sd, f * Math.sin(a1)).addScaledVector(U, f * 0.5 * Math.cos(a1 * 1.1)); }
        for (let e = 0; e < m; e++) { const an = e / m * Math.PI * 2, C = Math.cos(an), S = Math.sin(an), v = ((q * R + i) * m + e) * 3; pos[v] = c.x + Sd.x * C * W + U.x * S * H; pos[v + 1] = c.y + Sd.y * C * W + U.y * S * H; pos[v + 2] = c.z + Sd.z * C * W + U.z * S * H; const nx = Sd.x * C * H + U.x * S * W, ny = Sd.y * C * H + U.y * S * W, nz = Sd.z * C * H + U.z * S * W, L = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nor[v] = nx * L; nor[v + 1] = ny * L; nor[v + 2] = nz * L; }
      }
    });
    const A = this.mesh.geometry.attributes; A.position.needsUpdate = A.normal.needsUpdate = A.aSN.needsUpdate = true;
  }
  // where a lock is now (world): u along it
  point(q, u, out = V()) { const { n } = this.o, s = clamp(u) * (n - 1), a = Math.min(n - 2, Math.floor(s)), t = s - a, j = (q * n + a) * 3; return out.set(lerp(this.x[j], this.x[j + 3], t), lerp(this.x[j + 1], this.x[j + 4], t), lerp(this.x[j + 2], this.x[j + 5], t)); }
  set visible(v) { this.mesh.visible = v; }
}

// ---- a rope between two places of the world -------------------------------------------------------------------------------------------------------------------------------
export class Rope extends Sim {
  constructor({ n = 16, len = 2, drag = 1.2, weight = 1, stiff = 0 } = {}) { super(); const L = linkSet(), rest = [], hold = []; for (let i = 0; i < n; i++) { rest.push(0, -i / (n - 1) * len, 0); hold.push(0); if (i) L.add(i - 1, i, len / (n - 1), -1); if (stiff && i > 1) L.add(i - 2, i, len / (n - 1) * 2, stiff); } this.len = len; this.n = n; this.init(null, { rest, bind: [], hold, links: L.done(), drag, weight, iter: 24, sub: 3 }); }
  goals(out) { out.set(this._goal || out); return out; }
  // a, b: ends in the world (b null: hangs free)
  set(a, b = null) { const n = this.n, G = (this._goal ||= new Float64Array(n * 3)), B = b || [a[0], a[1] - this.len, a[2]]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) G[i * 3 + c] = lerp(a[c], B[c], i / (n - 1)); this.hold[0] = 1; this.hold[n - 1] = b ? 1 : 0; this.advance(); return this; }
  at(i, out = V()) { return out.fromArray(this.x, i * 3); }
}

// something that is no person but wears cloth (a bed, a counter): by: body parts of the people who may lie under it (their Body.by), k: scale of lines
export function still({ k = 1, outline = { w: 0.0045, min: 1.4, max: 16 }, bodies = [] } = {}) {
  const root = new THREE.Group(), by = {}; bodies.forEach((b, i) => { for (const [n, c] of Object.entries(b.by)) by[i + n] = c; });
  const h = { k, root, outline, o: { outline }, rig: { i: { w: 0 }, H: [V()], R: [new THREE.Quaternion()], P: [V()] }, body: { by, s: 1, update() { for (const b of bodies) b.update(); this.s = root.matrixWorld.getMaxScaleOnAxis(); return this; } }, soft: [], parts: (names, i = 0) => names.map(n => i + n) };
  h.apply = () => { root.updateMatrixWorld(true); for (const c of h.soft) c.update(); return h; }; return h;
}
