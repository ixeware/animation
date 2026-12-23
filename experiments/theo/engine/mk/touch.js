// Do figures pass through each other, or a hand through its own chest? Every figure is a handful of simple volumes (soft.js Body: limbs as cones, the trunk as oval slices,
// the skull as an egg, Theo's as a ball), grown by the clothes it wears.
//   const L = touching({ cam, min: 0.02 })   -> [{ a, ap, b, bp, d, at }]   part ap of figure a lies d metres deep in part bp of figure b (a = b: in himself), at: where (world)
// tools/touch.mjs walks through all shots of the film with it and lists the places.
import * as THREE from 'three';
import { EVERYBODY } from './human.js';
import { Body, SIM } from './soft.js';
import { clamp, lerp } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pct = (a, q) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
const SKIN = new Set(['skin', 'arms', 'hands', 'fine']), TRUNK = ['hips', 'spine', 'spine1', 'chest'];
// how far a place is from the surface of a volume (negative inside), world numbers; N: the way out
export function gap(c, x, y, z, N = null) {
  const w = c.w, pad = c.pad || 0;
  if (c.type === 0) { let t = ((x - w[0]) * w[3] + (y - w[1]) * w[4] + (z - w[2]) * w[5]) / w[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - w[0] - w[3] * t, dy = y - w[1] - w[4] * t, dz = z - w[2] - w[5] * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; if (N) N.set(dx / d, dy / d, dz / d); return d - (w[7] + (w[8] - w[7]) * t) - pad; }
  if (c.type === 1) { const t = ((x - w[0]) * w[3] + (y - w[1]) * w[4] + (z - w[2]) * w[5]) / w[6]; if (t < -0.02 || t > 1.02) return 9; const dx = x - w[0] - w[3] * t, dy = y - w[1] - w[4] * t, dz = z - w[2] - w[5] * t, a = dx * w[7] + dy * w[8] + dz * w[9], b = dx * w[10] + dy * w[11] + dz * w[12], rx = w[13] + (w[15] - w[13]) * t + pad, rz = w[14] + (w[16] - w[14]) * t + pad, q = Math.hypot(a, b), e = Math.sqrt(a * a / (rx * rx) + b * b / (rz * rz)); if (N) { const gx = a / (rx * rx), gz = b / (rz * rz), l = Math.hypot(gx, gz) || 1; N.set((w[7] * gx + w[10] * gz) / l, (w[8] * gx + w[11] * gz) / l, (w[9] * gx + w[12] * gz) / l); } return e < 1e-4 ? -Math.min(rx, rz) : q * (1 - 1 / e); }
  if (c.type === 2) { const dx = x - w[0], dy = y - w[1], dz = z - w[2], a = dx * w[3] + dy * w[4] + dz * w[5], b = dx * w[6] + dy * w[7] + dz * w[8], d = dx * w[9] + dy * w[10] + dz * w[11], rx = w[12] + pad, ry = w[13] + pad, rz = w[14] + pad, q = Math.sqrt(dx * dx + dy * dy + dz * dz), e = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + d * d / (rz * rz)); if (N) { const l = q || 1; N.set(dx / l, dy / l, dz / l); } return e < 1e-4 ? -Math.min(rx, ry, rz) : q * (1 - 1 / e); }
  return 9;
}
// the volumes of a figure: made once, with its clothes on
export function volumes(h) {
  if (h.vol) return h.vol; const B = (h.body ||= new Body(h)), r = h.rig, k = h.k; for (const c of B.c) if (c.pad === undefined) c.pad = 0;
  // the clothes: how far they stand off the volume of the bone they hang on
  const at = Object.fromEntries(B.c.map(c => [c.i, c])), ALSO = { ua2L: 'uaL', ua2R: 'uaR', fa2L: 'faL', fa2R: 'faR' }; for (const [a, b] of Object.entries(ALSO)) at[r.i[a]] = B.by[b]; const D = new Map(B.c.map(c => [c, []])), p = V();
  const rest = (c, p) => { if (c.type === 0) { const u = c.b.clone().sub(c.a), t = p.clone().sub(c.a).dot(u) / u.lengthSq(); if (t < 0.05 || t > 0.95) return null; return p.distanceTo(c.a.clone().addScaledVector(u, t)) - lerp(c.ra, c.rb, t); } if (c.type === 1) { const t = (p.y - c.a.y) / (c.b.y - c.a.y); if (t < 0 || t > 1) return null; const a = p.x - lerp(c.a.x, c.b.x, t), b = p.z - lerp(c.a.z, c.b.z, t), rx = lerp(c.s0.rx, c.s1.rx, t), rz = lerp(c.s0.rz, c.s1.rz, t), e = Math.hypot(a / rx, b / rz); return Math.hypot(a, b) * (1 - 1 / (e || 1e-3)); } return null; };
  for (const [n, m] of Object.entries(h.meshes)) { if (SKIN.has(n)) continue; const g = m.geometry, P = g.userData.rest || g.attributes.position.array, bi = g.attributes.skinIndex?.array, bw = g.attributes.skinWeight?.array; if (!bi) continue; const N = P.length / 3, st = Math.max(1, Math.floor(N / 3000)); for (let v = 0; v < N; v += st) { let b = 0; for (let q = 1; q < 4; q++) if (bw[v * 4 + q] > bw[v * 4 + b]) b = q; const c = at[bi[v * 4 + b]]; if (!c) continue; const d = rest(c, p.fromArray(P, v * 3)); if (d !== null) D.get(c).push(d); } }
  for (const [c, a] of D) if (a.length > 12) c.pad = clamp(pct(a, 0.75), 0, 0.06 * k);
  const by = B.by, S = [], cone = (nm, g, c, T = [0, 0.25, 0.5, 0.75, 1]) => { for (const t of T) S.push({ g, nm, c, t }); };
  for (const s of ['L', 'R']) { cone('ua' + s, 'arm' + s, by['ua' + s], [0.45, 0.7, 1]); cone('fa' + s, 'arm' + s, by['fa' + s], [0.2, 0.4, 0.6, 0.8, 1]); cone('th' + s, 'leg' + s, by['th' + s], [0.3, 0.55, 0.8, 1]); cone('sh' + s, 'leg' + s, by['sh' + s], [0.25, 0.5, 0.75, 1]); cone('foot' + s, 'leg' + s, by['foot' + s], [0.1, 0.5, 0.9]);
    const H = n => r.H[r.i[n + s]], T = n => r.T[r.i[n + s]], pt = (p, rr) => S.push({ g: 'hand' + s, nm: 'hand' + s, i: r.i['hand' + s], p, r: rr * k }), fp = (f, e, rr) => S.push({ g: 'hand' + s, nm: 'hand' + s, i: r.i[f + s], p: e ? T(f) : H(f), r: rr * k }); pt(H('hand').clone().lerp(H('f31'), 0.55), 0.016); fp('f31', 0, 0.011); fp('f21', 0, 0.011); fp('f51', 0, 0.01); fp('f32', 0, 0.008); fp('f33', 1, 0.005); fp('f22', 0, 0.008); fp('f23', 1, 0.005); fp('f53', 1, 0.005); fp('f13', 1, 0.006); }
  { const c = by.head, q = Math.min(c.r.x, c.r.y, c.r.z); S.push({ g: 'head', nm: 'head', i: c.i, p: c.a, r: q }); S.push({ g: 'head', nm: 'head', i: c.i, p: c.a.clone().add(V(0, (c.r.y - q) * 0.9, 0)), r: q }); S.push({ g: 'head', nm: 'head', i: c.i, p: c.a.clone().add(V(0, -(c.r.y - q) * 0.9, 0)), r: q }); }
  for (const n of TRUNK) { const c = by[n]; for (const t of [0.25, 0.75]) for (let a = 0; a < 8; a++) { const x = Math.cos(a / 8 * 6.2832), z = Math.sin(a / 8 * 6.2832); S.push({ g: 'trunk', nm: n, i: c.i, p: V(lerp(c.a.x, c.b.x, t) + x * (lerp(c.s0.rx, c.s1.rx, t) + c.pad) * 0.97, lerp(c.a.y, c.b.y, t), lerp(c.a.z, c.b.z, t) + z * (lerp(c.s0.rz, c.s1.rz, t) + c.pad) * 0.97), r: 0 }); } }
  return (h.vol = { h, B, S, by, box: V(), r: 0 });
}
const _q = V(), _n = V(), _m = new THREE.Matrix4();
// the places of the samples now
function place(v) {
  const { h, S } = v, r = h.rig, M = h.root.matrixWorld, s = M.getMaxScaleOnAxis(); v.B.update(); if (v.B.ground !== s) { v.B.ground = s; } let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const q of S) { q.w ||= V(); if (q.c) { const w = q.c.w; q.w.set(w[0] + w[3] * q.t, w[1] + w[4] * q.t, w[2] + w[5] * q.t); q.R = w[7] + (w[8] - w[7]) * q.t + q.c.pad * s; } else { q.w.copy(q.p).sub(r.H[q.i]).applyQuaternion(r.R[q.i]).add(r.P[q.i]).applyMatrix4(M); q.R = q.r * s; } const p = q.w; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  v.lo = [x0, y0, z0]; v.hi = [x1, y1, z1]; return v;
}
// figures that stand in this picture
export const present = scene => EVERYBODY.filter(h => { if (h.on !== SIM.tick || !h.meshes) return false; let o = h.root; while (o) { if (!o.visible) return false; if (o === scene) return true; o = o.parent; } return false; });
const OWN = { arm: ['hips', 'spine', 'spine1', 'chest', 'head', 'neck', 'thL', 'thR', 'shL', 'shR'], hand: ['hips', 'spine', 'spine1', 'chest', 'head', 'neck', 'thL', 'thR', 'shL', 'shR'], head: ['thL', 'thR', 'shL', 'shR'] };
export function touching(scene, { min = 0.02, self = true, floor = false } = {}) {
  const F = present(scene).map(h => place(volumes(h))), out = new Map(), hit = (a, ap, b, bp, d, at) => { const k = a.h.id + '|' + ap + '|' + b.h.id + '|' + bp, o = out.get(k); if (!o || o.d < d) out.set(k, { a: a.h, ap, b: b.h, bp, d, at: at.clone() }); };
  for (const A of F) for (const B of F) {
    if (A === B) { if (!self) continue; for (const q of A.S) { const g = q.g.slice(0, -1), sd = q.g.slice(-1); if ((A.h.pk?.[sd] || 0) > 0.25) continue; const set = q.g === 'head' ? OWN.head : OWN[g]; if (!set || q.nm.startsWith('ua')) continue; if (g === 'arm' && q.t < 0.3) continue; for (const n of set) { const c = A.by[n], d = q.R * 0.7 - gap(c, q.w.x, q.w.y, q.w.z); if (d > min && d < 1) hit(A, q.g, A, n, d, q.w); } const o = sd === 'L' ? 'R' : 'L'; if (g === 'arm' || g === 'hand') for (const n of ['fa' + o]) { const c = A.by[n], d = q.R * 0.7 - gap(c, q.w.x, q.w.y, q.w.z); if (d > min && d < 1) hit(A, q.g, A, n, d, q.w); } } continue; }
    const m = 0.25; if (A.lo[0] > B.hi[0] + m || A.hi[0] < B.lo[0] - m || A.lo[1] > B.hi[1] + m || A.hi[1] < B.lo[1] - m || A.lo[2] > B.hi[2] + m || A.hi[2] < B.lo[2] - m) continue;
    for (const q of A.S) for (const c of B.B.c) { const g0 = gap(c, q.w.x, q.w.y, q.w.z); if (g0 > 8) continue; const d = q.R - g0; if (d > min) hit(A, q.g, B, c.n, Math.min(d, 0.6), q.w); }
  }
  return [...out.values()];
}

// ---- arms keep out of bodies by themselves ---------------------------------------------------------------------------------------------------------------------------
// The reel runs every frame twice: first with the cloth frozen, then remember() keeps where everybody stands, and in the second run each arm that would go through somebody (or through
// its own chest, head, thighs) gives way: the elbow turns out, then the wrist comes off the surface. Cloth and hair keep off the others too (SIM.near).
//   In a pose:  holdL / holdR: true   the wrist stays where it is (a grip), only the elbow gives way
//               freeL / freeR / free: false   leave this arm alone;   a shot with { touch: false }: nobody gives way in it
//   human.twin = 'name'    figures that stand in one another on purpose (one man with six arms) do not get out of each other's way
export const remember = scene => (SIM.near = present(scene).map(h => { const v = place(volumes(h)); return { h, lo: v.lo.slice(), hi: v.hi.slice(), M: h.root.matrixWorld.clone(), c: v.B.c.map(c => ({ n: c.n, type: c.type, pad: (c.pad || 0) * v.B.s, soft: c.soft || 0, w: Float64Array.from(c.w) })) }; }));
const LIMB = /^(ua|fa|th|sh|foot|neck|clav)/, MINE = ['hips', 'spine', 'spine1', 'chest', 'head', 'neck', 'thL', 'thR', 'shL', 'shR'], ITER = 26;
const A0 = V(), e0 = V(), w0 = V(), k0 = V(), e = V(), w = V(), K = V(), F0 = V(), p = V(), N = V(), n1 = V(), tmp = V(), qM = new THREE.Quaternion(), qI = new THREE.Quaternion(), qT = new THREE.Quaternion(), Mi = new THREE.Matrix4();
let way = null;      // what was in the way of the arm just solved: the fingers of its hand look at it too
function free(rig, S, Sh, E, W, fd, pn, P) {
  way = null; const h = rig.human; if (!h || !SIM.near || h.dodge === false || P.free === false || P['free' + S] === false || !h.meshes.skin && !h.body) return false; const near = SIM.near, me = near.find(x => x.h === h); if (!me) return false;
  if ((h.pk?.[S] || 0) > 0.25) return false;      // a hand in a pocket stays there
  const v = volumes(h), B = v.B, M = h.root.matrixWorld, was = tmpM.copy(M); M.copy(me.M); B.update(); M.copy(was); Mi.copy(me.M).invert(); qM.setFromRotationMatrix(rotOf(me.M)); qI.copy(qM).invert();
  const s = B.s, k = h.k * s, tol = 0.009 * k, fix = !!P['hold' + S], by = B.by, r = rig, cu = P['curl' + S] ?? 0.2, curl = Array.isArray(cu) ? (cu[1] + cu[2] + cu[3]) / 3 : cu, LH = r.H[r.i['hand' + S]].distanceTo(r.H[r.i['f31' + S]]) * s;
  A0.copy(Sh).applyMatrix4(me.M); e0.copy(E).applyMatrix4(me.M); w0.copy(W).applyMatrix4(me.M); F0.copy(fd).normalize().applyQuaternion(qM); k0.copy(w0).addScaledVector(F0, LH); e.copy(e0); w.copy(w0); K.copy(k0); const LU = A0.distanceTo(e0), LF = e0.distanceTo(w0);
  const ua = by['ua' + S], fa = by['fa' + S], ru = t => (ua.ra + (ua.rb - ua.ra) * t + ua.pad) * s, rf = t => (fa.ra + (fa.rb - fa.ra) * t + fa.pad) * s, tip = 1 + 0.85 * (1 - clamp(curl));
  const seg = [[A0, e, [[0.55, ru(0.55)], [0.78, ru(0.78)], [1, ru(1)]]], [e, w, [[0.15, rf(0.15)], [0.38, rf(0.38)], [0.6, rf(0.6)], [0.8, rf(0.8)], [1, rf(1)]]], [w, K, [[0.5, 0.019 * k], [1, lerp(0.013, 0.03, clamp(curl)) * k], [tip, lerp(0.007, 0.02, clamp(curl)) * k]]]];
  // what may be in the way: [volume, for the upper arm, for the forearm, for the hand, how much of it may be overlapped]
  MINE_.clear(); const O = [], reach = LU + LF + LH * 2, mine = MINE; for (const n of mine) { const c = by[n]; if (c) O.push([own(c, s), /^(hips|spine)/.test(n) ? 0.8 : 0, 1, 1, tol + (n === 'head' ? (c.soft || 0) : 0)]); }
  if (S === 'R') for (const n of ['uaL', 'faL']) { const c = by[n]; O.push([{ type: 0, w: c.w, pad: (c.pad || 0) * s }, 0, 1, 1, tol * 1.4]); }
  for (const o of near) { if (o.h === h || (h.twin && o.h.twin === h.twin) || o.lo[0] > A0.x + reach || o.hi[0] < A0.x - reach || o.lo[1] > A0.y + reach || o.hi[1] < A0.y - reach || o.lo[2] > A0.z + reach || o.hi[2] < A0.z - reach) continue; for (const c of o.c) { const limb = LIMB.test(c.n); O.push([c, 1, 1, limb && curl > 0.3 ? 0 : 1, tol + c.soft]); } }
  way = { h, k, M: me.M, O: fix ? O.filter(o => o[3] && MINE_.has(o[0])) : O };
  const run = (rel, dry) => {
    let worst = 0; for (let g = 0; g < 3; g++) { const [a, b, T] = seg[g]; for (const o of O) { const on = o[1 + g]; if (!on) continue; let any = 0; n1.set(0, 0, 0); for (const q of T) { if (g === 0 && on < 1 && q[0] < on) continue; p.copy(a).lerp(b, q[0]); if (q[0] > 1) p.copy(a).addScaledVector(tmp.copy(b).sub(a), q[0]); const d = q[1] - o[4] - gap(o[0], p.x, p.y, p.z, N); q[2] = d > 0 && d < 5 ? d : 0; if (!q[2]) continue; q[3] ||= V(); q[3].copy(N); n1.addScaledVector(N, d); any = Math.max(any, d); }
      if (!any) continue; worst = Math.max(worst, any); if (dry) continue; if (n1.lengthSq() < 1e-12) n1.copy(N); n1.normalize(); let ua_ = 0, ub = 0; for (const q of T) { if (!q[2]) continue; const need = q[2] / Math.max(0.4, q[3].dot(n1)), t = q[0]; if (g === 0) ub = Math.max(ub, need / t); else if (g === 1) { if (fix) ua_ = Math.max(ua_, t < 0.85 ? need / (1 - t) : 0); else { const l = need / (t * t + (1 - t) * (1 - t)); ua_ = Math.max(ua_, l * (1 - t)); ub = Math.max(ub, l * t); } } else if (!fix) { ua_ = Math.max(ua_, need); ub = Math.max(ub, need); } }
      if (g > 0) a.addScaledVector(n1, Math.min(ua_, 0.12 * k) * rel); b.addScaledVector(n1, Math.min(ub, 0.12 * k) * rel); } } return worst;
  };
  if (run(0, true) < 0.003 * k) return false;
  const len = (a, b, L, wa, wb) => { tmp.copy(b).sub(a); const d = tmp.length() || 1e-9, x = (d - L) / d; a.addScaledVector(tmp, x * wa); b.addScaledVector(tmp, -x * wb); };
  for (let it = 0; it < ITER; it++) { const back = Math.max(0, 1 - it / (ITER * 0.7)); if (!fix) w.addScaledVector(tmp.copy(w0).sub(w), 0.1 * back); e.addScaledVector(tmp.copy(e0).sub(e), 0.04 * back); if (!fix) K.addScaledVector(tmp.copy(w).add(k0).sub(w0).sub(K), 0.25); run(0.75, false); if (fix) { w.copy(w0); K.copy(k0); } for (let q = 0; q < 2; q++) { len(A0, e, LU, 0, 1); if (fix) len(e, w, LF, 1, 0); else len(e, w, LF, 0.5, 0.5); } len(A0, e, LU, 0, 1); if (!fix) { len(e, w, LF, 0, 1); len(w, K, LH, 0, 1); } }
  // back into the figure's own space; the hand turns with what its knuckles did
  qT.setFromUnitVectors(tmp.copy(k0).sub(w0).normalize(), n1.copy(K).sub(w).normalize()); fd.applyQuaternion(qM).applyQuaternion(qT).applyQuaternion(qI); pn.applyQuaternion(qM).applyQuaternion(qT).applyQuaternion(qI); E.copy(e).applyMatrix4(Mi); W.copy(w).applyMatrix4(Mi); h.moved = w.distanceTo(w0) + 0.4 * e.distanceTo(e0); return true;
}
const MINE_ = new Set(), own = (c, s) => { const o = { type: c.type, w: c.w, pad: (c.pad || 0) * s }; MINE_.add(o); return o; };
const tmpM = new THREE.Matrix4(), rotM = new THREE.Matrix4(), rotOf = M => rotM.extractRotation(M);
SIM.solver = free;
// the fingers of a hand that lies on something open until they lie on it too
const f0 = V(), f1 = V();
SIM.rest = (rig, S, P, qh, W) => {
  if (!way || way.h !== rig.human) return; const { k, M, O } = way, r = rig, near = []; f0.copy(W).applyMatrix4(M); for (const o of O) if (o[3] && gap(o[0], f0.x, f0.y, f0.z) < 0.24 * k) near.push(o); if (!near.length) return;
  const cu = P['curl' + S] ?? 0.2, c = Array.isArray(cu) ? cu.slice() : [cu, cu, cu, cu, cu], best = c.slice(), th = P['thumb' + S], sp = P['spread' + S] ?? 0; let any = false;
  const deep = f => { f0.copy(W).add(f1.copy(r.off[r.i[`f${f}1${S}`]]).applyQuaternion(qh)); let m = 0; for (let j = 1; j <= 3; j++) { const b = r.i[`f${f}${j}${S}`]; f0.add(f1.copy(r.T[b]).sub(r.H[b]).applyQuaternion(r.R[b])); p.copy(f0).applyMatrix4(M); for (const o of near) { const d = [0.009, 0.0075, 0.0055][j - 1] * k + 0.004 * k - o[4] - gap(o[0], p.x, p.y, p.z); if (d > m && d < 1) m = d; } } return m; };
  const D = [0, 0, 0, 0, 0, 0]; for (let f = 1; f <= 5; f++) { D[f] = deep(f); if (D[f] > 0.003 * k) any = true; else D[f] = 0; } if (!any) return;
  for (let v = 0; v < 9; v++) { let more = false; for (let f = 2; f <= 5; f++) if (D[f] > 0.002 * k) { c[f - 1] = Math.max(-0.12, c[f - 1] - 0.13); more = true; } if (!more) break; r.fingers(S, c, th, sp, qh); for (let f = 2; f <= 5; f++) if (D[f] > 0.002 * k) { const d = deep(f); if (d < D[f] - 1e-5) { D[f] = d; best[f - 1] = c[f - 1]; } } }
  r.fingers(S, best, th, sp, qh);
  // the thumb comes up beside the first finger
  if (D[1] > 0.002 * k) { const B = [1, 2, 3].map(j => r.i[`f1${j}${S}`]), q0 = B.map(b => r.R[b].clone()), q1 = B.map((b, j) => { const u = FLAT[j]; f1.set(0, 0, 0).addScaledVector(r.rest['fd' + S], u[0]).addScaledVector(r.rest['sp' + S], u[1]).addScaledVector(r.rest['pn' + S], u[2]).normalize(); return qh.clone().multiply(new THREE.Quaternion().setFromUnitVectors(f0.copy(r.T[b]).sub(r.H[b]).normalize(), f1)); }); let bd = D[1], bt = 0; for (const t of [0.25, 0.5, 0.75, 1]) { B.forEach((b, j) => r.R[b].copy(q0[j]).slerp(q1[j], t)); const d = deep(1); if (d < bd - 1e-5) { bd = d; bt = t; } if (d < 0.002 * k) break; } B.forEach((b, j) => r.R[b].copy(q0[j]).slerp(q1[j], bt)); }
};
const FLAT = [[0.62, 0.78, -0.02], [0.8, 0.6, -0.06], [0.88, 0.46, -0.08]];
