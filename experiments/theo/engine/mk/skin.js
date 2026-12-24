// Drawing on a body. A pen line, a brow, a stripe on a sleeve: each is laid on the surface of a skinned part in its rest pose and
// keeps to it: every point remembers its triangle and its place in it, so it bends with the bones and moves with the face.
//   const F = new Surf(human, 'skin', i => rest y of vertex i > ...);      // the triangles that can be drawn on
//   F.front(x, y) | F.back | F.left | F.right | F.ray(o, d)  ->  a hit { i: [a, b, c], w: [..], p, n }
//   const L = new Layer(human);  L.line([hits], { w, press, color });  L.strip(top hits, bottom hits, { color });  L.done()
// After human.morph(...) the layer follows (human calls layer.follow()).
import * as THREE from 'three';
import { cel, rgb, hexOf, LIGHT } from './cel.js';
import { inkMat } from './ink.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// the point of a triangle nearest to p: [share of b, share of c, distance squared]
function nearTri(p, P, a, b, c) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, x = p.x - ax, y = p.y - ay, z = p.z - az, d1 = ux * x + uy * y + uz * z, d2 = vx * x + vy * y + vz * z, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz; let s, t; const D = uu * vv - uv * uv;
  s = vv * d1 - uv * d2; t = uu * d2 - uv * d1; if (D > 1e-18 && s >= 0 && t >= 0 && s + t <= D) { s /= D; t /= D; } else { const e = (n, m) => Math.max(0, Math.min(1, m > 1e-18 ? n / m : 0)), L = [[e(d1, uu), 0], [0, e(d2, vv)]], w = e((d2 - d1) + uu - uv, uu - 2 * uv + vv); L.push([1 - w, w]); let bd = 1e18; for (const [i, j] of L) { const q = (x - ux * i - vx * j) ** 2 + (y - uy * i - vy * j) ** 2 + (z - uz * i - vz * j) ** 2; if (q < bd) { bd = q; s = i; t = j; } } }
  return [s, t, (x - ux * s - vx * t) ** 2 + (y - uy * s - vy * t) ** 2 + (z - uz * s - vz * t) ** 2];
}
export class Surf {
  // part: name of a mesh of the human; keep(i, pos): which vertices count (null: all)
  constructor(human, part = 'skin', keep = null) {
    this.h = human; this.part = part; const me = human.meshes[part], g = me.geometry; this.pos = g.userData.rest || (g.userData.rest = Float32Array.from(g.attributes.position.array)); this.idx = g.index.array; const P = this.pos, I = this.idx, t = [];
    for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], c = I[k + 2]; if (!keep || (keep(a, P) && keep(b, P) && keep(c, P))) t.push(a, b, c); }
    this.t = t; this.nor = g.attributes.normal.array;
    const box = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (const i of t) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; box[k * 2] = Math.min(box[k * 2], v); box[k * 2 + 1] = Math.max(box[k * 2 + 1], v); } this.box = box; this.grids = {};
  }
  // a grid of triangles as seen along one axis (u, v: the two other axes)
  grid(ax) {
    if (this.grids[ax]) return this.grids[ax]; const u = (ax + 1) % 3, v = (ax + 2) % 3, n = 48, B = this.box, P = this.pos, G = { u, v, n, u0: B[u * 2], v0: B[v * 2], du: (B[u * 2 + 1] - B[u * 2]) / n + 1e-9, dv: (B[v * 2 + 1] - B[v * 2]) / n + 1e-9, c: Array.from({ length: n * n }, () => []) };
    for (let k = 0; k < this.t.length; k += 3) {
      const q = [this.t[k] * 3, this.t[k + 1] * 3, this.t[k + 2] * 3], us = q.map(i => P[i + u]), vs = q.map(i => P[i + v]);
      const a = Math.max(0, Math.floor((Math.min(...us) - G.u0) / G.du)), b = Math.min(n - 1, Math.floor((Math.max(...us) - G.u0) / G.du)), c = Math.max(0, Math.floor((Math.min(...vs) - G.v0) / G.dv)), d = Math.min(n - 1, Math.floor((Math.max(...vs) - G.v0) / G.dv));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) G.c[j * n + i].push(k);
    }
    return (this.grids[ax] = G);
  }
  // the outermost point along an axis: sign +1 looks from the positive end
  axis(ax, sign, U, W) {
    const G = this.grid(ax), i = Math.floor((U - G.u0) / G.du), j = Math.floor((W - G.v0) / G.dv); if (!(i >= 0 && j >= 0 && i < G.n && j < G.n)) return null; const P = this.pos, { u, v } = G; let best = null, bd = -1e9;
    for (const k of G.c[j * G.n + i]) {
      const a = this.t[k] * 3, b = this.t[k + 1] * 3, c = this.t[k + 2] * 3, au = P[a + u], av = P[a + v], e1u = P[b + u] - au, e1v = P[b + v] - av, e2u = P[c + u] - au, e2v = P[c + v] - av, det = e1u * e2v - e1v * e2u; if (Math.abs(det) < 1e-14) continue;
      const x = U - au, y = W - av, s = (x * e2v - y * e2u) / det, t = (e1u * y - e1v * x) / det; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
      if (det * sign < 0) continue;      // faces turned away
      const d = (P[a + ax] * (1 - s - t) + P[b + ax] * s + P[c + ax] * t) * sign; if (d > bd) { bd = d; best = [k, s, t]; }
    }
    return best ? this.hit(best[0], best[1], best[2]) : null;
  }
  hit(k, s, t) { const i = [this.t[k], this.t[k + 1], this.t[k + 2]], w = [1 - s - t, s, t], p = V(), n = V(); for (let q = 0; q < 3; q++) { const j = i[q] * 3; p.x += this.pos[j] * w[q]; p.y += this.pos[j + 1] * w[q]; p.z += this.pos[j + 2] * w[q]; n.x += this.nor[j] * w[q]; n.y += this.nor[j + 1] * w[q]; n.z += this.nor[j + 2] * w[q]; } return { i, w, p, n: n.normalize(), k }; }
  front(x, y) { return this.axis(2, 1, x, y); }
  back(x, y) { return this.axis(2, -1, x, y); }
  left(y, z) { return this.axis(0, 1, y, z); }      // from +X (his left)
  right(y, z) { return this.axis(0, -1, y, z); }
  // the nearest place of the surface to a point: { ...hit, d } or null beyond r (m)
  near(p, r = 0.15) {
    const h = 0.03, P = this.pos, key = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512); if (!this.c3) { const M = this.c3 = new Map(); for (let q = 0; q < this.t.length; q += 3) { const v = [this.t[q] * 3, this.t[q + 1] * 3, this.t[q + 2] * 3], lo = [0, 1, 2].map(a => Math.floor(Math.min(...v.map(i => P[i + a])) / h)), hi = [0, 1, 2].map(a => Math.floor(Math.max(...v.map(i => P[i + a])) / h)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const x = key(i, j, k), l = M.get(x); if (l) l.push(q); else M.set(x, [q]); } } }
    const c = [p.x, p.y, p.z].map(v => Math.floor(v / h)), R = Math.ceil(r / h) + 1; let best = null, bd = r * r;
    for (let m = 0; m <= R; m++) { if (best && bd <= ((m - 1) * h) ** 2) break; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== m) continue; const l = this.c3.get(key(c[0] + i, c[1] + j, c[2] + k)); if (!l) continue; for (const q of l) { const e = nearTri(p, P, this.t[q] * 3, this.t[q + 1] * 3, this.t[q + 2] * 3); if (e[2] < bd) { bd = e[2]; best = [q, e[0], e[1]]; } } } }
    return best ? Object.assign(this.hit(...best), { d: Math.sqrt(bd) }) : null;
  }
  // any direction: nearest hit from o along d
  ray(o, d) {
    const P = this.pos, a = V(), b = V(), c = V(), e1 = V(), e2 = V(), h = V(), s = V(), q = V(); let best = null, bt = 1e9;
    for (let k = 0; k < this.t.length; k += 3) {
      a.fromArray(P, this.t[k] * 3); b.fromArray(P, this.t[k + 1] * 3); c.fromArray(P, this.t[k + 2] * 3); e1.subVectors(b, a); e2.subVectors(c, a); h.crossVectors(d, e2); const A = e1.dot(h); if (A < 1e-14) continue;
      const f = 1 / A; s.subVectors(o, a); const u = f * s.dot(h); if (u < -1e-4 || u > 1.0001) continue; q.crossVectors(s, e1); const v = f * d.dot(q); if (v < -1e-4 || u + v > 1.0001) continue; const t = f * e2.dot(q); if (t > 1e-6 && t < bt) { bt = t; best = [k, u, v]; }
    }
    return best ? this.hit(best[0], best[1], best[2]) : null;
  }
}

// ---- what is drawn: strokes (always face the camera) and strips (flat patches on the skin) -----------------------------------
export class Layer {
  // o: ink (options of inkMat), lift (m: how far strips lie above the surface), part
  constructor(human, part = 'skin', o = {}) { this.h = human; this.part = part; this.o = o; this.st = []; this.sp = []; this.me = human.meshes[part]; (human.layers ||= []).push(this); }
  // hits: list; off: list of [x, y, z] added to the points (metres, rest frame): a lash that leaves the skin
  line(hits, { w = 1, press = null, color = '#3A1A12', pull = 0, off = null, tag = null, soft = 0, live = null } = {}) { const H = hits.filter(Boolean); if (H.length > 1) this.st.push({ H, w, press, c: rgb(color), pull, off, tag, soft, live }); return this; }
  before(f) { (this.pre ||= []).push(f); return this; }      // called whenever the surface has moved, before the lines are laid on it again; a line with `live` asks it for its points (rest pose) instead of following its hits
  // a patch between two lines of hits (same length); color or colours along it
  strip(a, b, { color = '#2B2526', lift = 0.0006, rows = 2, tag = null } = {}) { const A = [], B = []; for (let i = 0; i < a.length; i++) if (a[i] && b[i]) { A.push(a[i]); B.push(b[i]); } if (A.length > 1) this.sp.push({ A, B, c: rgb(color), lift, rows, tag }); return this; }
  // a patch given by rows of hits
  // (field: the same rows of [x, y], for a paint with a dye of its own: F in cel())
  patch(rows, { color = '#2B2526', lift = 0.0006, tag = null, field = null } = {}) { this.sp.push({ rowsH: rows, c: rgb(color), lift, tag, field }); return this; }
  done({ flat = false, shadow = 1 } = {}) {
    const g = this.me.geometry, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array;
    const bone = h => { const m = new Map(); for (let q = 0; q < h.i.length; q++) for (let k = 0; k < 4; k++) { const w = h.w[q] * bw[h.i[q] * 4 + k]; if (w > 0) m.set(bi[h.i[q] * 4 + k], (m.get(bi[h.i[q] * 4 + k]) || 0) + w); } const e = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = e.reduce((a, x) => a + x[1], 0) || 1; while (e.length < 4) e.push([0, 0]); return { i: e.map(x => x[0]), w: e.map(x => x[1] / s) }; };
    if (this.st.length) {
      const S = [], I = [], C = [], BI = [], BW = []; let base = 0; this.lp = [];
      for (const s of this.st) {
        const L = [0], n = s.H.length; for (let i = 1; i < n; i++) L.push(L[i - 1] + s.H[i].p.distanceTo(s.H[i - 1].p)); const len = L[n - 1] || 1; s.at = base;
        s.H.forEach((h, i) => { const u = L[i] / len, k = s.w * (Array.isArray(s.press) ? s.press[i] : s.press ? s.press(u) : 1), b = bone(h); for (const sd of [-1, 1]) { S.push(sd, k, u, s.pull); C.push(s.c.x, s.c.y, s.c.z); BI.push(...b.i); BW.push(...b.w); } if (i < n - 1) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
        base += n * 2;
      }
      const G = new THREE.BufferGeometry(), f = (n, a, k) => G.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', new Float32Array(base * 3), 3); f('aDir', new Float32Array(base * 3), 3); f('aS', S, 4); f('aCol', C, 3); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(BI, 4)); f('skinWeight', BW, 4); G.setIndex(I);
      this.lines = new THREE.SkinnedMesh(G, inkMat({ w: 0.001, min: 0.7, max: 30, fade: 0.85, ...(this.o.ink || {}) })); this._add(this.lines, 3);
    }
    if (this.sp.length) {
      const I = [], C = [], BI = [], BW = [], FD = []; let base = 0; this.ph = []; const fielded = this.sp.some(s => s.field);
      for (const s of this.sp) {
        const R = s.rowsH || Array.from({ length: s.rows + 1 }, (_, r) => s.A.map((a, i) => this._mid(a, s.B[i], r / s.rows))), m = R[0].length; s.at = base;
        // mirrored strips (the brow over the right eye) run the other way round: their front must look away from the skin too, else light and rim are reckoned from behind
        let out = 0; for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < m - 1; i++) { const h = R[r][i], u = R[r + 1][i], v = R[r][i + 1]; if (h.p && u.p && v.p && h.n) out += u.p.clone().sub(h.p).cross(v.p.clone().sub(h.p)).dot(h.n); }
        R.forEach((row, r) => row.forEach((h, i) => { this.ph.push([h, s.lift]); const b = bone(h); BI.push(...b.i); BW.push(...b.w); C.push(s.c.x, s.c.y, s.c.z); if (fielded) FD.push(...(s.field ? s.field[r][i] : [0, 0])); if (r < R.length - 1 && i < m - 1) { const a = base + r * m + i; if (out < 0) I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); else I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } })); base += R.length * m;
      }
      const G = new THREE.BufferGeometry(), f = (n, a, k) => G.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', new Float32Array(base * 3), 3); f('normal', new Float32Array(base * 3), 3); f('uv', new Float32Array(base * 2), 2); f('aCol', C, 3); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(BI, 4)); f('skinWeight', BW, 4); G.setIndex(I); if (fielded) { f('aF', FD, 2); f('aR', new Float32Array(base * 3), 3); this.ph.forEach(([h], i) => { G.attributes.aR.array.set([h.p.x, h.p.y, h.p.z], i * 3); }); }
      // a patch goes into shade the way the thing under it does: brows and blush on a warm face stay warm
      const U = !flat && this.me.material?.uniforms, shade = U?.uShade?.value.w > 0 ? hexOf(new THREE.Vector3(...['x', 'y', 'z'].map(a => U.uShade.value[a] / Math.max(0.05, U.uColor.value[a])))) : undefined;
      this.fill = new THREE.SkinnedMesh(G, cel({ color: '#ffffff', vcol: true, side: THREE.DoubleSide, flat, shadow, shade, bias: -2, ...(this.o.cel || {}) })); this._add(this.fill, 2);
    }
    this.follow(); return this;
  }
  _add(m, order) { m.bind(this.h.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = order; this.h.root.add(m); }
  // a hit between two hits: found again on the surface when a Surf is given, else mixed (weights of both triangles)
  _mid(a, b, k) { if (k === 0) return a; if (k === 1) return b; const S = this.o.surf; if (S) { const p = a.p.clone().lerp(b.p, k), n = a.n.clone().lerp(b.n, k).normalize(), h = S.ray(p.clone().addScaledVector(n, 0.012), n.negate()); if (h && h.p.distanceTo(p) < 0.012) return h; } return { i: [...a.i, ...b.i], w: [...a.w.map(x => x * (1 - k)), ...b.w.map(x => x * k)], n: a.n, p: a.p.clone().lerp(b.p, k), mix: true }; }
  follow() {      // the surface moved (a morph): take the points along
    if (this.pre) for (const f of this.pre) f();
    const P = this.me.geometry.attributes.position.array, N = this.me.geometry.attributes.normal.array, at = (h, out) => { out.set(0, 0, 0); for (let q = 0; q < h.i.length; q++) { const j = h.i[q] * 3, w = h.w[q]; out.x += P[j] * w; out.y += P[j + 1] * w; out.z += P[j + 2] * w; } return out; };
    if (this.lines) {
      const g = this.lines.geometry, X = g.attributes.position.array, D = g.attributes.aDir.array, d = V();
      for (const s of this.st) {
        const own = s.live && s.live(), pts = own ? own.map(p => p.clone()) : s.H.map((h, i) => { const p = at(h, V()); if (s.off && s.off[i]) p.add(_o.set(...s.off[i])); return p; }), n = pts.length; for (let r = 0; r < s.soft; r++) { const q = pts.map(p => p.clone()); for (let i = 1; i < n - 1; i++) pts[i].copy(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25).addScaledVector(q[i], 0.5); }
        for (let i = 0; i < n; i++) { d.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); for (let e = 0; e < 2; e++) { const j = (s.at + i * 2 + e) * 3; pts[i].toArray(X, j); d.toArray(D, j); } }
      }
      g.attributes.position.needsUpdate = g.attributes.aDir.needsUpdate = true;
    }
    if (this.fill) {
      const g = this.fill.geometry, X = g.attributes.position.array, M = g.attributes.normal.array, p = V(), n = V();
      this.ph.forEach(([h, lift], i) => { at(h, p); n.set(0, 0, 0); for (let q = 0; q < h.i.length; q++) { const j = h.i[q] * 3; n.x += N[j] * h.w[q]; n.y += N[j + 1] * h.w[q]; n.z += N[j + 2] * h.w[q]; } n.normalize(); p.addScaledVector(n, lift); p.toArray(X, i * 3); n.toArray(M, i * 3); });
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
    return this;
  }
  set visible(v) { if (this.lines) this.lines.visible = v; if (this.fill) this.fill.visible = v; }
}
const _o = V();

// points of a smooth curve through [x, y] knots
export function curve2(k, n = 14) { const c = new THREE.CatmullRomCurve3(k.map(p => V(p[0], p[1], 0)), false, 'centripetal'); return c.getPoints(n).map(p => [p.x, p.y]); }
