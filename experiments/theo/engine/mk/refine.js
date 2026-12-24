// Hands for a close-up: every triangle of the hands is cut into four and the new corners are pulled out onto the round of the finger (Phong tessellation), so that the outline of a
// fingertip that fills the picture has no corners. Works on the baked body, before the person is made:
//   refineHands(await loadHuman('c5'), 2); const A = await K.cast('tourist');
import * as THREE from 'three';
import { weldNormals } from './human.js';

export function refineHands(asset, levels = 2, { k = 0.8, on = /^(hand|f\d\d)[LR]$/ } = {}) {
  const p = asset.parts.find(q => q.name === 'skin'), hand = asset.bones.map(b => on.test(b.n)); for (let s = 0; s < levels; s++) {
    const N = weldNormals(p.pos, p.tri), n0 = p.nv, pos = Array.from(p.pos), bi = Array.from(p.bi), bw = Array.from(p.bw), uv = p.uv && Array.from(p.uv), one = Object.fromEntries(['src', 'reg'].filter(a => p[a] && p[a].length === n0).map(a => [a, Array.from(p[a])])), T = [], cid = p.cid && [], mid = new Map(), key = i => `${Math.round(pos[i * 3] * 5e4)}_${Math.round(pos[i * 3 + 1] * 5e4)}_${Math.round(pos[i * 3 + 2] * 5e4)}`;
    const main = i => { let b = 0, q = -1; for (let j = 0; j < 4; j++) if (p.bw[i * 4 + j] > q) { q = p.bw[i * 4 + j]; b = p.bi[i * 4 + j]; } return hand[b]; }, inner = new Map(), nt = p.tri.length / 3, ek = (a, b) => { const x = key(a), y = key(b); return x < y ? x + y : y + x; };
    for (let t = 0; t < nt; t++) { const q = [p.tri[t * 3], p.tri[t * 3 + 1], p.tri[t * 3 + 2]]; if (q.every(main)) for (let j = 0; j < 3; j++) { const e = ek(q[j], q[(j + 1) % 3]); inner.set(e, (inner.get(e) || 0) + 1); } }
    const cut = (a, b) => {
      const id = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(id); if (m !== undefined) return m; m = pos.length / 3; mid.set(id, m); const M = [0, 1, 2].map(j => (pos[a * 3 + j] + pos[b * 3 + j]) / 2), Q = [...M]; if (inner.get(ek(a, b)) === 2) for (const v of [a, b]) { let d = 0; for (let j = 0; j < 3; j++) d += (M[j] - pos[v * 3 + j]) * N[v * 3 + j]; for (let j = 0; j < 3; j++) Q[j] -= 0.5 * k * d * N[v * 3 + j]; } pos.push(...Q);
      const W = new Map(); for (const v of [a, b]) for (let j = 0; j < 4; j++) { const w = bw[v * 4 + j]; if (w) W.set(bi[v * 4 + j], (W.get(bi[v * 4 + j]) || 0) + w); } const L = [...W].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = L.reduce((q, x) => q + x[1], 0); while (L.length < 4) L.push([0, 0]); bi.push(...L.map(x => x[0])); const w = L.map(x => Math.round(x[1] / sum * 255)); w[0] += 255 - w.reduce((x, y) => x + y, 0); bw.push(...w); if (uv) uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); for (const q of Object.values(one)) q.push(q[a]); return m; };
    for (let t = 0; t < nt; t++) { const [a, b, c] = [p.tri[t * 3], p.tri[t * 3 + 1], p.tri[t * 3 + 2]], put = (...q) => { T.push(...q); cid?.push(p.cid[t]); }; if (![a, b, c].every(main)) { put(a, b, c); continue; } const x = cut(a, b), y = cut(b, c), z = cut(c, a); put(a, x, z); put(x, b, y); put(z, y, c); put(x, y, z); }
    p.pos = Float32Array.from(pos); p.bi = Uint8Array.from(bi); p.bw = Uint8Array.from(bw); if (uv) p.uv = Float32Array.from(uv); for (const a of Object.keys(one)) p[a] = p[a].constructor.from(one[a]); p.nv = pos.length / 3; p.tri = Uint32Array.from(T); if (cid) p.cid = p.cid.constructor.from(cid);
  } return asset;
}

// A finished mesh with a rounder outline for a close-up: every triangle is cut into four and the new corners are pulled out onto the round (the old ones stay where they are, so strokes
// drawn on it stay on it). All attributes and bones go with it, and so do its hulls. Not for a mesh whose corners are moved later (trousers with pockets, a face)
export function roundOff(mesh, levels = 1, k = 0.85) {
  let g = mesh.geometry; for (let l = 0; l < levels; l++) {
    const I = g.index.array, A = g.attributes, n0 = A.position.count, P = A.position.array, N = (A.aSN || A.normal).array, mid = new Map(), E = [], tri = new Uint32Array(I.length * 4), sk = A.skinIndex, sw = A.skinWeight;
    const at = (a, b) => { const id = a < b ? a * 1e7 + b : b * 1e7 + a; let m = mid.get(id); if (m === undefined) { m = n0 + E.length; mid.set(id, m); E.push([a, b]); } return m; };
    for (let t = 0, j = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], x = at(a, b), y = at(b, c), z = at(c, a); for (const v of [a, x, z, x, b, y, z, y, c, x, y, z]) tri[j++] = v; }
    const out = new THREE.BufferGeometry(); out.setIndex(new THREE.BufferAttribute(tri, 1)); out.userData = { ...g.userData };
    for (const [name, at0] of Object.entries(A)) {
      const s = at0.itemSize, X = at0.array, Y = new X.constructor((n0 + E.length) * s); Y.set(X); if (name === 'skinIndex' || name === 'skinWeight') { out.setAttribute(name, new THREE.BufferAttribute(Y, s, at0.normalized)); continue; }
      E.forEach(([a, b], i) => { const j = (n0 + i) * s; for (let q = 0; q < s; q++) Y[j + q] = (X[a * s + q] + X[b * s + q]) / 2; if (name === 'normal' || name === 'aSN') { const d = Math.hypot(Y[j], Y[j + 1], Y[j + 2]) || 1; for (let q = 0; q < 3; q++) Y[j + q] /= d; } });
      if (name === 'position') E.forEach(([a, b], i) => { const j = (n0 + i) * 3, M = [Y[j], Y[j + 1], Y[j + 2]]; for (const v of [a, b]) { let d = 0; for (let q = 0; q < 3; q++) d += (M[q] - P[v * 3 + q]) * N[v * 3 + q]; for (let q = 0; q < 3; q++) Y[j + q] -= 0.5 * k * d * N[v * 3 + q]; } });
      out.setAttribute(name, new THREE.BufferAttribute(Y, s, at0.normalized));
    }
    if (sk) { const BI = out.attributes.skinIndex.array, BW = out.attributes.skinWeight.array, one = BW instanceof Float32Array ? 1 : 255; E.forEach(([a, b], i) => { const w = new Map(); for (const v of [a, b]) for (let q = 0; q < 4; q++) { const x = sw.array[v * 4 + q]; if (x) w.set(sk.array[v * 4 + q], (w.get(sk.array[v * 4 + q]) || 0) + x); } const L = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = L.reduce((q, x) => q + x[1], 0) || 1; for (let q = 0; q < 4; q++) { BI[(n0 + i) * 4 + q] = L[q] ? L[q][0] : 0; BW[(n0 + i) * 4 + q] = L[q] ? (one === 1 ? L[q][1] / sum : Math.round(L[q][1] / sum * 255)) : 0; } }); }
    g = out;
  }
  const old = mesh.geometry; mesh.geometry = g; for (const h of mesh.children) if (h.userData.hull && h.geometry === old) h.geometry = g; return mesh;
}
