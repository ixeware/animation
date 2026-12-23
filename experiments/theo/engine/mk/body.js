// Clothes grown from the body, and the ink on hands and arms.
//   garment(human, { name, keep: (v, p) => bool, off: (v, p) => m, smooth, mat, field })   a shell over a part of the skin: smoothed,
//        puffed out, closed along its hems; the skin under it is taken away
//   trim(human, mesh, loop, { sec: [[along, out], ...], mat })   a band along an open edge of a garment: collar, cuff, waistband
//   cut(human, v => bool)   takes a part of the skin away
//   limb(S, human, 'faL', t, deg)   a point on an arm or a leg: t along the bone, deg round it (0: outer side of the elbow or knee)
//   handInk(layer, S, human, 'L', o)   knuckles, tendons, nails, the lines of the palm;  armInk(...)  the muscles of the forearm
import * as THREE from 'three';
import { cel, hull, SHADOW_LAYER, hullMat } from './cel.js';
import { weldNormals } from './human.js';
import { taper } from './ink.js';
import { Surf } from './skin.js';
import { lerp, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const restOf = g => g.userData.rest || (g.userData.rest = Float32Array.from(g.attributes.position.array));
const triOf = g => g.userData.tri0 || (g.userData.tri0 = Uint32Array.from(g.index.array));

// how much of a vertex belongs to a set of bones (names without a side get both)
export function boneWeight(human, names, part = 'skin') {
  const want = new Set(); for (const n of names) for (const b of [n, n + 'L', n + 'R']) if (human.rig.i[b] !== undefined) want.add(human.rig.i[b]);
  const g = human.meshes[part].geometry, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array, n = bi.length / 4, W = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (want.has(bi[i * 4 + k])) W[i] += bw[i * 4 + k] / 255; return W;
}
export function cut(human, gone, part = 'skin') { const g = human.meshes[part].geometry, P = restOf(g), I = (triOf(g), g.index.array), T = [], p = V(), G = new Uint8Array(P.length / 3); for (let v = 0; v < G.length; v++) G[v] = gone(v, p.fromArray(P, v * 3)) ? 1 : 0; for (let t = 0; t < I.length; t += 3) if (!(G[I[t]] && G[I[t + 1]] && G[I[t + 2]])) T.push(I[t], I[t + 1], I[t + 2]); g.setIndex(T); return G; }

// two layers of cloth: what lies `rings` rows inside the edges of the upper one goes from the lower one, nobody sees it there and in a strong pose it would come through.  under(T.h, 'tee', 'jacket')
export function under(human, low, top, rings = 2) {
  const at = (name) => { const g = human.meshes[name].geometry; return { g, S: g.userData.body, I: (triOf(g), g.index.array) }; }, A = at(top), B = at(low), R = restOf(human.meshes.skin.geometry), key = v => Math.round(R[v * 3] * 5e4) + '_' + Math.round(R[v * 3 + 1] * 5e4) + '_' + Math.round(R[v * 3 + 2] * 5e4);
  const nb = new Map(), link = (a, b) => (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); for (let t = 0; t < A.I.length; t += 3) for (let q = 0; q < 3; q++) { const a = A.I[t + q], b = A.I[t + (q + 1) % 3]; link(a, b); link(b, a); }
  const near = new Set(); let front = human.meshes[top].userData.loops.flatMap(l => l.v); front.forEach(v => near.add(v)); for (let r = 0; r < rings; r++) { const next = []; for (const v of front) for (const j of nb.get(v) || []) if (!near.has(j)) { near.add(j); next.push(j); } front = next; }
  const deep = new Set(); for (const v of nb.keys()) if (!near.has(v)) deep.add(key(A.S[v])); for (const v of near) deep.delete(key(A.S[v])); cut(human, v => deep.has(key(B.S[v])), low);
}

export function skinned(human, name, { pos, F, S, mat, outline, soften = 2, field = null, bi: BI, bw: BW, rest = pos, smoothN = null }) {
  const nv = S.length, G = new THREE.BufferGeometry(), bi = new Uint8Array(nv * 4), bw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) { bi[i * 4 + k] = BI[S[i] * 4 + k]; bw[i * 4 + k] = BW[S[i] * 4 + k]; }
  // the four shares are one whole, to the last bit: 254 / 255 of a place 23 m from the middle of the world is 9 cm beside it
  for (let i = 0; i < nv; i++) { const d = 255 - bw[i * 4] - bw[i * 4 + 1] - bw[i * 4 + 2] - bw[i * 4 + 3]; if (!d) continue; let m = 0; for (let k = 1; k < 4; k++) if (bw[i * 4 + k] > bw[i * 4 + m]) m = k; bw[i * 4 + m] += d; }
  const n1 = weldNormals(pos, F), at = (n, a, k) => G.setAttribute(n, new THREE.BufferAttribute(a, k)); at('position', pos, 3); at('aSN', smoothN ? weldNormals(pos, F, smoothN) : n1, 3); at('normal', soften ? weldNormals(pos, F, soften) : n1, 3); at('uv', new Float32Array(nv * 2), 2); at('aW', new Float32Array(nv).fill(1), 1); at('aHd', human.handInk(rest, bi, bw), 1); at('aR', Float32Array.from(rest), 3); at('aF', field || new Float32Array(nv * 2), 2);
  G.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(bi, 4)); G.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(bw, 4, true)); G.setIndex(F);
  const mesh = new THREE.SkinnedMesh(G, mat.isMaterial ? mat : cel(mat)); mesh.bind(human.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.layers.enable(SHADOW_LAYER); human.root.add(mesh); human.meshes[name] = mesh; G.userData.rest = Float32Array.from(pos); G.userData.src = S;
  if (outline !== false && human.outline) human.hulls[name] = hull(mesh, { mat: outline && outline.isMaterial ? outline : outline ? hullMat({ min: 1.4, max: 30, ...(human.o.outline || {}), ...outline, smooth: true, wattr: true }) : human.outline }); return mesh;
}

// keep(v, p): is this vertex under the cloth; off(v, p): how far the cloth stands off (m); hem: 0 leaves the edge open
export function garment(human, { name, keep, off = () => 0.012, smooth = 6, mat, outline = null, hem = 1, inset = 0.02, hide = true, field = null, soften = 2, bulge = null, stiff = 0.55, edge = 0, from = 'skin', snap = true, seam = 0 } = {}) {
  const g0 = human.meshes[from].geometry, R0 = restOf(g0), I0 = triOf(g0), n0 = R0.length / 3, K = new Uint8Array(n0), p = V(), offA = typeof off === 'function' ? off : () => off;
  for (let v = 0; v < n0; v++) K[v] = keep(v, p.fromArray(R0, v * 3)) ? 1 : 0;
  // the edge of the cloth lies on the line that keep() draws, not on the teeth of the triangles under it: the corners nearest to the line are moved onto it
  const P0 = Float32Array.from(R0); if (snap) { const at = new Map(), a = V(), b = V(), K0 = K.slice(), pin = v => Math.round(R0[v * 3] * 5e4) + '_' + Math.round(R0[v * 3 + 1] * 5e4) + '_' + Math.round(R0[v * 3 + 2] * 5e4), same = new Map(), seen = new Set(); for (let t = 0; t < I0.length; t += 3) for (let q = 0; q < 3; q++) { const u = I0[t + q], w = I0[t + (q + 1) % 3]; if (K0[u] === K0[w]) continue; const i = K0[u] ? u : w, o = K0[u] ? w : u; a.fromArray(R0, i * 3); b.fromArray(R0, o * 3); if (keep(i, p.copy(b))) continue; let lo = 0, hi = 1; for (let r = 0; r < 9; r++) { const m = (lo + hi) / 2; if (keep(i, p.copy(a).lerp(b, m))) lo = m; else hi = m; } const v = lo < 0.5 ? i : o, k = pin(v), e = pin(i) + '|' + pin(o); if (!same.has(k)) same.set(k, new Set()); same.get(k).add(v); if (seen.has(e)) continue; seen.add(e); const c = at.get(k) || at.set(k, { p: V(), n: 0 }).get(k); c.p.add(p.copy(a).lerp(b, lo)); c.n++; }
    for (const [k, c] of at) { c.p.multiplyScalar(1 / c.n); for (const v of same.get(k)) c.p.toArray(P0, v * 3); } if (at.size) for (let v = 0; v < n0; v++) if (!K[v] && at.has(pin(v))) { K[v] = 1; at.get(pin(v)).p.toArray(P0, v * 3); } }
  let T = []; for (let t = 0; t < I0.length; t += 3) if (K[I0[t]] && K[I0[t + 1]] && K[I0[t + 2]]) T.push(I0[t], I0[t + 1], I0[t + 2]);
  // single triangles that stick out of the edge, and places where two edges meet in one point, go
  if (snap) { const pin = v => Math.round(P0[v * 3] * 5e4) + '_' + Math.round(P0[v * 3 + 1] * 5e4) + '_' + Math.round(P0[v * 3 + 2] * 5e4), nm = new Map(), no = v => { const k = pin(v); let j = nm.get(k); if (j === undefined) nm.set(k, (j = nm.size)); return j; }; for (let r = 0; r < 4; r++) { const I = T.map(no), E = new Map(), M = 1e6; for (let t = 0; t < I.length; t++) { const q = t - t % 3, a = I[t], b = I[q + (t + 1) % 3], k = a < b ? a * M + b : b * M + a; E.set(k, (E.get(k) || 0) + 1); } const cnt = new Map(); for (const [k, c] of E) if (c === 1) { const a = Math.floor(k / M), b = k % M; cnt.set(a, (cnt.get(a) || 0) + 1); cnt.set(b, (cnt.get(b) || 0) + 1); }
      const out = [], U = []; for (let t = 0; t < I.length; t += 3) { let o = 0; for (let q = 0; q < 3; q++) { const a = I[t + q], b = I[t + (q + 1) % 3]; if (E.get(a < b ? a * M + b : b * M + a) === 1) o++; } const pinch = [0, 1, 2].some(q => (cnt.get(I[t + q]) || 0) > 2); if (o >= 2 || (pinch && o >= 1)) { out.push(t); continue; } U.push(T[t], T[t + 1], T[t + 2]); } if (!out.length) break; T = U; } }
  // the skin is split along its uv seams: one vertex per place
  const key = new Map(), id = new Int32Array(n0).fill(-1), src = [], X = []; for (const v of T) { if (id[v] >= 0) continue; const k = Math.round(P0[v * 3] * 5e4) + '_' + Math.round(P0[v * 3 + 1] * 5e4) + '_' + Math.round(P0[v * 3 + 2] * 5e4); let j = key.get(k); if (j === undefined) { j = src.length; key.set(k, j); src.push(v); X.push(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); } id[v] = j; }
  const m = src.length, tri = T.map(v => id[v]);
  const nb = Array.from({ length: m }, () => new Set()), E = new Map(); for (let t = 0; t < tri.length; t += 3) for (let q = 0; q < 3; q++) { const a = tri[t + q], b = tri[t + (q + 1) % 3]; nb[a].add(b); nb[b].add(a); const k = a < b ? a * m + b : b * m + a, e = E.get(k); if (e) e.n++; else E.set(k, { a, b, n: 1 }); }
  const open = [...E.values()].filter(e => e.n === 1), on = new Uint8Array(m); for (const e of open) on[e.a] = on[e.b] = 1;
  const N0 = weldNormals(X, tri), Y = Float32Array.from(X), O = new Float32Array(m); for (let i = 0; i < m; i++) { O[i] = offA(src[i], p.fromArray(X, i * 3)); for (let k = 0; k < 3; k++) Y[i * 3 + k] += N0[i * 3 + k] * O[i]; }
  for (let r = 0; r < smooth; r++) { const Z = Float32Array.from(Y); for (let i = 0; i < m; i++) { let x = 0, y = 0, z = 0, c = 0; for (const j of nb[i]) { if (on[i] && !on[j]) continue; x += Z[j * 3]; y += Z[j * 3 + 1]; z += Z[j * 3 + 2]; c++; } if (!c) continue; const w = 0.55; Y[i * 3] += (x / c - Z[i * 3]) * w; Y[i * 3 + 1] += (y / c - Z[i * 3 + 1]) * w; Y[i * 3 + 2] += (z / c - Z[i * 3 + 2]) * w; } }
  // the hems run smoothly: each open edge is a closed curve that loses its corners without getting shorter (Taubin's two steps), and the rows next to it follow
  if (edge) { const nx = new Map(), used = new Set(), ring = []; for (const e of open) nx.set(e.a, e.b); for (const e of open) { if (used.has(e.a)) continue; const L = []; let v = e.a; while (v !== undefined && !used.has(v)) { used.add(v); L.push(v); v = nx.get(v); } if (L.length > 5) ring.push(L); }
    const Y0 = Float32Array.from(Y); for (const L of ring) { const n = L.length, Q = new Float32Array(n * 3); L.forEach((v, i) => { for (let k = 0; k < 3; k++) Q[i * 3 + k] = Y[v * 3 + k]; }); for (let r = 0; r < edge * 2; r++) { const f = r % 2 ? -0.53 : 0.5, Z = Float32Array.from(Q); for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; for (let k = 0; k < 3; k++) Q[i * 3 + k] = Z[i * 3 + k] + ((Z[a * 3 + k] + Z[b * 3 + k]) / 2 - Z[i * 3 + k]) * f; } } L.forEach((v, i) => { for (let k = 0; k < 3; k++) Y[v * 3 + k] = Q[i * 3 + k]; }); }
    const mv = new Float32Array(m * 3), dn = new Uint8Array(m); let front = []; for (const L of ring) for (const v of L) { dn[v] = 1; front.push(v); for (let k = 0; k < 3; k++) mv[v * 3 + k] = Y[v * 3 + k] - Y0[v * 3 + k]; } for (const f of [0.6, 0.3]) { const next = new Set(); for (const v of front) for (const j of nb[v]) if (!dn[j]) next.add(j); for (const v of next) { let x = 0, y = 0, z = 0, c = 0; for (const j of nb[v]) if (dn[j]) { x += mv[j * 3]; y += mv[j * 3 + 1]; z += mv[j * 3 + 2]; c++; } mv[v * 3] = x / c * f; mv[v * 3 + 1] = y / c * f; mv[v * 3 + 2] = z / c * f; for (let k = 0; k < 3; k++) Y[v * 3 + k] += mv[v * 3 + k]; } for (const v of next) dn[v] = 1; front = [...next]; } }
  // smoothing shrinks: no point may come closer to the skin than a share of its distance
  for (let i = 0; i < m; i++) { const o = O[i] * stiff, d = (Y[i * 3] - X[i * 3]) * N0[i * 3] + (Y[i * 3 + 1] - X[i * 3 + 1]) * N0[i * 3 + 1] + (Y[i * 3 + 2] - X[i * 3 + 2]) * N0[i * 3 + 2]; if (d < o) for (let k = 0; k < 3; k++) Y[i * 3 + k] += N0[i * 3 + k] * (o - d); }
  if (bulge) { const q = V(), nn = V(); for (let i = 0; i < m; i++) { q.fromArray(Y, i * 3); nn.fromArray(N0, i * 3); bulge(q, nn, src[i]); q.toArray(Y, i * 3); } }
  // open edges as ordered loops, with the direction in which the cloth would go on
  const N1 = weldNormals(Y, tri), nx = new Map(); for (const e of open) nx.set(e.a, e.b); const loops = [], used = new Set(); for (const e of open) { if (used.has(e.a)) continue; const L = []; let v = e.a; while (v !== undefined && !used.has(v)) { used.add(v); L.push(v); v = nx.get(v); } if (L.length > 5) loops.push(L); }
  const out = v => { const d = V(); let c = 0; for (const j of nb[v]) if (!on[j]) { d.x += Y[v * 3] - Y[j * 3]; d.y += Y[v * 3 + 1] - Y[j * 3 + 1]; d.z += Y[v * 3 + 2] - Y[j * 3 + 2]; c++; } if (!c) for (const j of nb[v]) { d.x += Y[v * 3] - Y[j * 3]; d.y += Y[v * 3 + 1] - Y[j * 3 + 1]; d.z += Y[v * 3 + 2] - Y[j * 3 + 2]; } return d; };
  // the edge turns in towards the skin, so the shell is closed and its outline runs round the edge
  const Q = Array.from(Y), S = src.slice(), F = tri.slice(), skirt = new Map(); if (hem) { for (const e of open) for (const v of [e.a, e.b]) if (!skirt.has(v)) { const a = Q.length / 3; for (let k = 0; k < 3; k++) Q.push(lerp(Y[v * 3 + k], X[v * 3 + k], 0.35)); S.push(src[v]); const b = Q.length / 3, d = out(v).normalize().negate(); for (let k = 0; k < 3; k++) Q.push(X[v * 3 + k] - N0[v * 3 + k] * 0.004 + d.getComponent(k) * inset); S.push(src[v]); skirt.set(v, [a, b]); } for (const { a, b } of open) { const [a1, a2] = skirt.get(a), [b1, b2] = skirt.get(b); F.push(b, a, a1, b, a1, b1, b1, a1, a2, b1, a2, b2); } }
  // the bones of an edge change evenly along it: neighbours that hang on different bones would tear it into teeth as soon as the figure moves
  let BI = g0.attributes.skinIndex.array, BW = g0.attributes.skinWeight.array, SW = S; if (edge) {
    const W = src.map(v => { const q = new Map(); for (let i = 0; i < 4; i++) if (BW[v * 4 + i]) q.set(BI[v * 4 + i], (q.get(BI[v * 4 + i]) || 0) + BW[v * 4 + i]); return q; }), mix = L => { const q = new Map(); for (const [w, f] of L) for (const [b, x] of w) q.set(b, (q.get(b) || 0) + x * f); return q; };
    for (const L of loops) { let A = L.map(v => W[v]); const n = L.length; for (let r = 0; r < 14; r++) { const Z = A; A = Z.map((w, i) => mix([[w, 0.5], [Z[(i + 1) % n], 0.25], [Z[(i + n - 1) % n], 0.25]])); } L.forEach((v, i) => { W[v] = A[i]; }); }
    const dn = new Uint8Array(m); let front = loops.flat(); for (const v of front) dn[v] = 1; for (const f of [0.6, 0.3]) { const next = new Set(); for (const v of front) for (const j of nb[v]) if (!dn[j]) next.add(j); const R = [...next].map(v => { const q = [...nb[v]].filter(j => dn[j]); return [v, mix([[W[v], 1 - f], ...q.map(j => [W[j], f / q.length])])]; }); for (const [v, w] of R) { W[v] = w; dn[v] = 1; } front = [...next]; }
    const bi = new Uint8Array(S.length * 4), bw = new Uint8Array(S.length * 4), own = new Int32Array(S.length).fill(-1); for (let v = 0; v < m; v++) own[v] = v; for (const [v, [a, b]] of skirt) own[a] = own[b] = v;
    for (let i = 0; i < S.length; i++) { const L = [...W[own[i]]].sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((a, x) => a + x[1], 0) || 1; let r = 255; L.forEach(([b, x], q) => { bi[i * 4 + q] = b; const y = Math.min(r, Math.round(x / t * 255)); bw[i * 4 + q] = y; r -= y; }); bw[i * 4] += r; } BI = bi; BW = bw; SW = S.map((_, i) => i); }
  let pos = Float32Array.from(Q), A = null; if (field) { A = new Float32Array(S.length * 2); const q = V(); S.forEach((v, i) => { const f = field(v, q.fromArray(pos, i * 3)); A[i * 2] = f[0]; A[i * 2 + 1] = f[1] ?? 0; }); }
  // a field whose second number goes round (seam: its period) jumps where it closes: the triangles there get corners of their own, so that a pattern runs through
  if (seam && A) { const X = Array.from(pos), B = Array.from(A), more = new Map(), twin = v => { let j = more.get(v); if (j === undefined) { j = X.length / 3; more.set(v, j); for (let k = 0; k < 3; k++) X.push(X[v * 3 + k]); B.push(B[v * 2], B[v * 2 + 1] + seam); S.push(S[v]); if (SW !== S) SW.push(SW[v]); } return j; }; for (let t = 0; t < F.length; t += 3) { const y = [0, 1, 2].map(q => A[F[t + q] * 2 + 1]), hi = Math.max(...y); if (hi - Math.min(...y) > seam / 2) for (let q = 0; q < 3; q++) if (hi - y[q] > seam / 2) F[t + q] = twin(F[t + q]); } pos = Float32Array.from(X); A = Float32Array.from(B); }
  if (globalThis.o_dbg) console.log('garment', name, m, 'loops', loops.map(L => L.length + '@' + L.reduce((a, v) => a.add(p.fromArray(Y, v * 3)), V()).divideScalar(L.length).toArray().map(x => x.toFixed(3)).join(',')).join(' | '));
  const mesh = skinned(human, name, { pos, F, S: SW, mat, outline, soften, field: A, bi: BI, bw: BW });
  mesh.geometry.userData.body = S;      // the vertex of the body that each point lies over
  mesh.userData.loops = loops.map(L => ({ v: L, c: L.reduce((a, v) => a.add(p.fromArray(Y, v * 3)), V()).divideScalar(L.length), pts: L.map(v => V().fromArray(Y, v * 3)), nor: L.map(v => V().fromArray(N1, v * 3)), out: L.map(v => out(v)), src: L.map(v => src[v]) }));
  // the skin below: gone where all corners of a triangle lie well inside
  if (hide) { const deep = new Uint8Array(n0); for (const v of T) if (!on[id[v]]) deep[v] = 1; const cur = g0.index.array, keepT = []; for (let t = 0; t < cur.length; t += 3) if (!(deep[cur[t]] && deep[cur[t + 1]] && deep[cur[t + 2]])) keepT.push(cur[t], cur[t + 1], cur[t + 2]); g0.setIndex(keepT); }
  return mesh;
}

// finer skin where the camera comes close: the triangles picked by keep(v, p) (null: all that are left) are taken out of a part and
// come back as a part of their own, each cut into four and rounded (Loop's rule; edges of the piece stay where they are)
export function refine(human, { from = 'skin', name = 'fine', keep = null, levels = 1, soften = 3, outline = null, mat = null } = {}) {
  const g0 = human.meshes[from].geometry, P0 = restOf(g0); triOf(g0); const I0 = g0.index.array, BI = g0.attributes.skinIndex.array, BW = g0.attributes.skinWeight.array, p = V(), n0 = P0.length / 3, K = new Uint8Array(n0); for (let v = 0; v < n0; v++) K[v] = !keep || keep(v, p.fromArray(P0, v * 3)) ? 1 : 0;
  const rest = [], T0 = []; for (let t = 0; t < I0.length; t += 3) (K[I0[t]] && K[I0[t + 1]] && K[I0[t + 2]] ? T0 : rest).push(I0[t], I0[t + 1], I0[t + 2]);
  const AF = g0.attributes.aF?.array, key = new Map(), id = new Map(); let X = [], W = [], tri = [], Fd = []; for (const v of T0) { if (!id.has(v)) { const k = Math.round(P0[v * 3] * 5e4) + '_' + Math.round(P0[v * 3 + 1] * 5e4) + '_' + Math.round(P0[v * 3 + 2] * 5e4); let j = key.get(k); if (j === undefined) { j = X.length; key.set(k, j); X.push([P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]]); Fd.push(AF ? [AF[v * 2], AF[v * 2 + 1]] : [0, 0]); const w = new Map(); for (let q = 0; q < 4; q++) if (BW[v * 4 + q]) w.set(BI[v * 4 + q], (w.get(BI[v * 4 + q]) || 0) + BW[v * 4 + q]); W.push(w); } id.set(v, j); } tri.push(id.get(v)); }
  for (let l = 0; l < levels; l++) {
    const m = X.length, E = new Map(), nb = Array.from({ length: m }, () => new Set()), bd = new Uint8Array(m), ek = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a); for (let t = 0; t < tri.length; t += 3) for (let q = 0; q < 3; q++) { const a = tri[t + q], b = tri[t + (q + 1) % 3], c = tri[t + (q + 2) % 3], k = ek(a, b); nb[a].add(b); nb[b].add(a); const e = E.get(k); if (e) e.o.push(c); else E.set(k, { a, b, o: [c] }); }
    for (const e of E.values()) if (e.o.length !== 2) bd[e.a] = bd[e.b] = 1; const Y = [], Z = []; for (let v = 0; v < m; v++) { if (bd[v]) { Y.push(X[v].slice()); Z.push(W[v]); continue; } const n = nb[v].size, be = n === 3 ? 3 / 16 : 3 / (8 * n), q = X[v].map(x => x * (1 - n * be)); for (const j of nb[v]) for (let k = 0; k < 3; k++) q[k] += X[j][k] * be; Y.push(q); Z.push(W[v]); }
    for (const e of E.values()) { e.i = Y.length; const A = X[e.a], B = X[e.b]; Y.push(e.o.length === 2 ? [0, 1, 2].map(k => (A[k] + B[k]) * 0.375 + (X[e.o[0]][k] + X[e.o[1]][k]) * 0.125) : [0, 1, 2].map(k => (A[k] + B[k]) / 2)); const w = new Map(); for (const S of [W[e.a], W[e.b]]) for (const [b, x] of S) w.set(b, (w.get(b) || 0) + x / 2); Z.push(w); Fd.push([(Fd[e.a][0] + Fd[e.b][0]) / 2, (Fd[e.a][1] + Fd[e.b][1]) / 2]); }
    const N = []; for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], x = E.get(ek(a, b)).i, y = E.get(ek(b, c)).i, z = E.get(ek(c, a)).i; N.push(a, x, z, b, y, x, c, z, y, x, y, z); } X = Y; W = Z; tri = N;
  }
  const n = X.length, bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4); W.forEach((w, i) => { const e = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, x) => a + x[1], 0) || 1; e.forEach(([b, x], q) => { bi[i * 4 + q] = b; bw[i * 4 + q] = Math.round(x / s * 255); }); });
  if (rest.length) g0.setIndex(rest); else { const me = human.meshes[from]; human.root.remove(me); delete human.meshes[from]; delete human.hulls[from]; }
  return skinned(human, name, { pos: Float32Array.from(X.flat()), F: tri, S: Array.from({ length: n }, (_, i) => i), mat: mat || human.meshes[from]?.material || g0.userData.mat, outline, soften, bi, bw, field: Float32Array.from(Fd.flat()) });
}

// a band along an open edge. loop: one of mesh.userData.loops (or a function that finds it: c => score); sec: its section, [along the cloth beyond the edge, out of it] (m), closed
// (even: rounds of smoothing; true to the edge with corners: tight)
export function trim(human, mesh, loop, { name, sec, mat, outline = null, soft = 6, even = 3, tight = false, step = 0.012, dir = null, soften = 1, shape = null, from = 'skin' } = {}) {
  const Ls = mesh.userData.loops; if (typeof loop === 'function') loop = Ls.slice().sort((a, b) => loop(b.c, b) - loop(a.c, a))[0]; let P = loop.pts.map(p => p.clone()), N = loop.nor.map(p => p.clone()), D = loop.out.map(p => p.clone().normalize()), src = loop.v, n = P.length;      // (it moves with the edge it lies on)
  for (let r = 0; r < even; r++) { const q = P.map(p => p.clone()), f = tight && r % 2 ? -0.53 : 0.5; for (let i = 0; i < n; i++) P[i].copy(q[(i + 1) % n]).add(q[(i + n - 1) % n]).multiplyScalar(0.5 * f).addScaledVector(q[i], 1 - f); }
  for (let r = 0; r < soft; r++) for (const A of [N, D]) { const q = A.map(p => p.clone()); for (let i = 0; i < n; i++) A[i].copy(q[(i + 1) % n]).add(q[(i + n - 1) % n]).addScaledVector(q[i], 1.2).normalize(); }
  // even steps along the loop, so that ribs and corners are regular
  const L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + P[i].distanceTo(P[(i + 1) % n])); const len = L[n], m = Math.max(12, Math.round(len / step)), Pp = [], S = [], F = [], pos = [], fld = [], sc = sec.length; let j = 0;
  // a direction of its own for every place, without a jump
  let DR = null; if (typeof dir === 'function') { let j = 0; DR = Array.from({ length: m }, (_, i) => { const s = i / m * len; while (L[j + 1] < s) j++; return dir(P[j % n]).clone(); }); for (let r = 0; r < 6; r++) { const q = DR.map(p => p.clone()); for (let i = 0; i < m; i++) DR[i].copy(q[(i + 1) % m]).add(q[(i + m - 1) % m]).addScaledVector(q[i], 1.2).normalize(); } }
  for (let i = 0; i < m; i++) { const s = i / m * len; while (L[j + 1] < s) j++; const u = (s - L[j]) / (L[j + 1] - L[j] || 1), a = j % n, b = (j + 1) % n, c = P[a].clone().lerp(P[b], u), nn = N[a].clone().lerp(N[b], u).normalize(), d = dir ? (typeof dir === 'function' ? DR[i] : dir.clone()) : D[a].clone().lerp(D[b], u); d.addScaledVector(nn, -d.dot(nn)).normalize(); for (let k = 0; k < sc; k++) { let [al, ou] = sec[k]; if (shape) [al, ou] = shape(al, ou, c, i / m, k); const q = c.clone().addScaledVector(d, al).addScaledVector(nn, ou); pos.push(q.x, q.y, q.z); S.push(src[u < 0.5 ? a : b]); fld.push(s, k / sc); } }
  for (let i = 0; i < m; i++) for (let k = 0; k < sc; k++) { const a = i * sc + k, b = i * sc + (k + 1) % sc, c = ((i + 1) % m) * sc + k, d = ((i + 1) % m) * sc + (k + 1) % sc; F.push(a, c, b, b, c, d); }
  // facing out?
  const pp = Float32Array.from(pos); { const nn = weldNormals(pp, F), c = V(); let s = 0; for (let k = 0; k < sc; k++) { c.set(0, 0, 0); for (let q = 0; q < sc; q++) c.add(V().fromArray(pp, q * 3)); c.divideScalar(sc); s += V().fromArray(pp, k * 3).sub(c).dot(V().fromArray(nn, k * 3)); } if (s < 0) for (let t = 0; t < F.length; t += 3) { const x = F[t + 1]; F[t + 1] = F[t + 2]; F[t + 2] = x; } }
  const g0 = mesh.geometry; return skinned(human, name, { pos: pp, F, S, mat, outline, soften, field: Float32Array.from(fld), bi: g0.attributes.skinIndex.array, bw: g0.attributes.skinWeight.array });
}
// a flat band that lies on a surface and goes with it: a harness, a camera strap, a tie. pts: places near the surface in the rest pose (m); w: width (m) or u => width; t: thickness; lift: how far it stays off;
// closed: runs round and meets itself; stick: { bone, k: u => share } holds a part of it on one bone (the ends of a strap that carries something); keep(v, positions): which points of the surface count (a strap round the chest must not find the arms); taut: how much it cuts across hollows. The field of its material: F.x along (m), F.y across (-1..1)
export function webbing(human, part, pts, { name, w = 0.04, t = 0.003, lift = 0.002, n = 60, closed = false, mat, outline = null, taut = 3, soften = 1, cols = 5, stick = null, keep = null } = {}) {
  const S = new Surf(human, part, keep), g0 = human.meshes[part].geometry, bi = g0.attributes.skinIndex.array, bw = g0.attributes.skinWeight.array, C = new THREE.CatmullRomCurve3(pts.map(p => p.clone()), closed, 'centripetal'), m = closed ? n : n + 1, Q = C.getSpacedPoints(n).slice(0, m), wd = typeof w === 'function' ? w : () => w, at = i => (closed ? (i + m) % m : Math.max(0, Math.min(m - 1, i)));
  let H = Q.map(p => S.near(p, 0.3)), P = H.map(h => h.p.clone().addScaledVector(h.n, lift)), N = H.map(h => h.n.clone()); const up = (p, k = lift) => { const h = S.near(p, 0.3), d = p.clone().sub(h.p).dot(h.n); if (d < k) p.addScaledVector(h.n, k - d); return h; };
  for (let r = 0; r < taut * 2; r++) { const A = P.map(p => p.clone()), B = N.map(p => p.clone()); for (let i = 0; i < m; i++) { if (closed || (i && i < m - 1)) P[i].copy(A[i]).multiplyScalar(0.5).addScaledVector(A[at(i - 1)], 0.25).addScaledVector(A[at(i + 1)], 0.25); N[i].copy(B[i]).multiplyScalar(1.2).add(B[at(i - 1)]).add(B[at(i + 1)]).normalize(); } P.forEach(p => up(p)); }
  // the bones of a place: the same right across the band, and even along it
  let W = P.map(p => { const h = S.near(p, 0.3), q = new Map(); h.i.forEach((v, e) => { for (let k = 0; k < 4; k++) { const x = bw[v * 4 + k] * h.w[e]; if (x > 0) q.set(bi[v * 4 + k], (q.get(bi[v * 4 + k]) || 0) + x); } }); return q; }); for (let r = 0; r < 3; r++) W = W.map((_, i) => { const q = new Map(); for (const [j, f] of [[i, 0.5], [at(i - 1), 0.25], [at(i + 1), 0.25]]) for (const [b, x] of W[j]) q.set(b, (q.get(b) || 0) + x * f); return q; });
  if (stick) W = W.map((q, i) => { const f = stick.k(i / (closed ? m : m - 1)), b = human.rig.i[stick.bone], o = new Map(); for (const [j, x] of q) o.set(j, x * (1 - f)); o.set(b, (o.get(b) || 0) + f); return o; });
  const pos = [], fld = [], BI = [], BW = [], F = [], sc = cols + 2; let s = 0; const T = V(), B = V();
  for (let i = 0; i < m; i++) { T.subVectors(P[at(i + 1)], P[at(i - 1)]).normalize(); B.crossVectors(T, N[i]).normalize(); const u = i / (closed ? m : m - 1), hw = wd(u) / 2, nn = V().crossVectors(B, T).normalize(), base = []; if (i) s += P[i].distanceTo(P[i - 1]); for (let c = 0; c < cols; c++) { const q = P[i].clone().addScaledVector(B, (c / (cols - 1) * 2 - 1) * hw); up(q); base.push(q); } const e = [...W[i]].sort((a, b) => b[1] - a[1]).slice(0, 4), tt = e.reduce((a, x) => a + x[1], 0) || 1; while (e.length < 4) e.push([0, 0]);
    const put = (q, f) => { pos.push(q.x, q.y, q.z); fld.push(s, f); let r = 255; const j = BW.length; e.forEach(([b, x]) => { const y = Math.min(r, Math.round(x / tt * 255)); BI.push(b); BW.push(y); r -= y; }); BW[j] += r; }; base.forEach((q, c) => put(q.clone().addScaledVector(nn, t * (c && c < cols - 1 ? 1 : 0.72)), c / (cols - 1) * 2 - 1)); put(base[cols - 1].clone().addScaledVector(nn, -0.004), 1); put(base[0].clone().addScaledVector(nn, -0.004), -1); }
  const seg = closed ? m : m - 1; for (let i = 0; i < seg; i++) for (let c = 0; c < sc; c++) { const a = i * sc + c, b = i * sc + (c + 1) % sc, d = ((i + 1) % m) * sc + c, e = ((i + 1) % m) * sc + (c + 1) % sc; F.push(a, b, d, b, e, d); } if (!closed) for (const [i, f] of [[0, 1], [m - 1, 0]]) for (let c = 1; c < sc - 1; c++) F.push(...(f ? [i * sc, i * sc + c + 1, i * sc + c] : [i * sc, i * sc + c, i * sc + c + 1]));
  // which way round: the top must look out of the surface
  { const a = V().fromArray(pos, 3), b = V().fromArray(pos, 6), c = V().fromArray(pos, sc * 3 + 3); if (b.sub(a).cross(c.sub(a)).dot(N[0]) < 0) for (let q = 0; q < F.length; q += 3) { const x = F[q + 1]; F[q + 1] = F[q + 2]; F[q + 2] = x; } }
  return skinned(human, name, { pos: Float32Array.from(pos), F, S: Array.from({ length: pos.length / 3 }, (_, i) => i), mat, outline, soften, field: Float32Array.from(fld), bi: BI, bw: BW });
}
// the open edges of a mesh that was not made by garment(): the same loops as garment() leaves in userData.loops (hems and necklines of ready-made clothes)
export function openEdges(mesh) {
  const g = mesh.geometry, P = g.attributes.position.array, I = g.index.array, key = new Map(), id = [], first = []; for (let v = 0; v < P.length / 3; v++) { const k = [0, 1, 2].map(a => Math.round(P[v * 3 + a] * 2e4)).join('_'); let j = key.get(k); if (j === undefined) { j = first.length; key.set(k, j); first.push(v); } id.push(j); }
  const E = new Map(); for (let t = 0; t < I.length; t += 3) { const q = [id[I[t]], id[I[t + 1]], id[I[t + 2]]]; if (q[0] === q[1] || q[1] === q[2] || q[0] === q[2]) continue; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3], r = b + '_' + a; if (E.has(r)) E.delete(r); else E.set(a + '_' + b, [a, b, q[(e + 2) % 3]]); } }
  const nx = new Map(), in3 = new Map(); for (const [a, b, c] of E.values()) { nx.set(a, b); in3.set(a, c); } const N = weldNormals(P, I), at = j => V().fromArray(P, first[j] * 3), used = new Set(), L = []; for (const a of nx.keys()) { if (used.has(a)) continue; const l = []; let v = a; while (v !== undefined && !used.has(v)) { used.add(v); l.push(v); v = nx.get(v); } if (l.length > 5) L.push(l); }
  return (mesh.userData.loops = L.map(l => ({ v: l.map(j => first[j]), c: l.reduce((a, j) => a.add(at(j)), V()).divideScalar(l.length), pts: l.map(at), nor: l.map(j => V().fromArray(N, first[j] * 3)), out: l.map(j => at(j).sub(at(in3.get(j)))), src: l.map(j => first[j]) })));
}
// a rounded section: length l along the cloth (from a0), thickness t, rounding
export function roundSec(a0, a1, t0, t1, n = 4) { const q = [], c = (x, y, r, a) => q.push([x + Math.cos(a) * r[0], y + Math.sin(a) * r[1]]), rx = Math.min(Math.abs(a1 - a0) / 2, (t1 - t0) / 2), ry = (t1 - t0) / 2, my = (t0 + t1) / 2; for (let i = 0; i <= n; i++) c(a1 - rx, my, [rx, ry], -Math.PI / 2 + i / n * Math.PI); for (let i = 0; i <= n; i++) c(a0 + rx, my, [rx, ry], Math.PI / 2 + i / n * Math.PI); return q; }

// a point on a limb: along the bone (0 head .. 1 tail), round it (deg, with the arms hanging: 0 = the back, 90 = the side of the body, 180 = the front, 270 = outside)
export function limb(S, human, bone, t, deg, reach = 0.16) {
  const r = human.rig, i = r.i[bone], a = r.H[i], b = r.T[i], ax = b.clone().sub(a).normalize(), s = bone.endsWith('R') ? -1 : 1, ref = V(0, 0, -1); ref.addScaledVector(ax, -ref.dot(ax)).normalize(); const sd = V().crossVectors(ax, ref).multiplyScalar(-s), d = ref.multiplyScalar(Math.cos(deg * DEG)).addScaledVector(sd, Math.sin(deg * DEG)), c = a.clone().lerp(b, t);
  return S.ray(c.clone().addScaledVector(d, reach * human.k), d.clone().negate());
}
// a tapered stroke through points of limbs: [[bone, t, deg], ...]
export function limbLine(L, S, human, side, pts, { w = 1, color, press = taper(0.3, 0.45, 0.06), n = 4 } = {}) { const q = [], at = (b, t, d) => limb(S, human, b + side, t, d); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const u = j / n; q.push(at(pts[i][0], lerp(pts[i][1], pts[i + 1][1], u), lerp(pts[i][2], pts[i + 1][2], u))); } q.push(at(...pts[pts.length - 1])); L.line(q, { w, color, press, soft: 2 }); }

// lines on a hand. o: { ink, dark, w, knuckle, tendon, nail, palm, nailFill }
export function handInk(L, S, human, side, o = {}) {
  o = { ink: '#A79CC8', dark: '#3D2E66', w: 1, knuckle: 1, tendon: 1, nail: 1, palm: 1, nailFill: null, ...o }; const r = human.rig, k = human.k, mm = 0.001 * k, J = n => r.H[r.i[n + side]], E = n => r.T[r.i[n + side]], pn = r.rest['pn' + side].clone(), back = pn.clone().negate(), T = taper;
  const drop = (p, d, h = 0.05) => S.ray(p.clone().addScaledVector(d, h * k), d.clone().negate());
  const nail = (e, c, ax, sd, up, rw = 4.0) => { const ln = e.distanceTo(c), A = c.clone().addScaledVector(ax, ln * 0.55), q = [], n = 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); q.push(drop(A.clone().addScaledVector(ax, Math.sign(ca) * Math.pow(Math.abs(ca), 0.8) * 0.36 * ln).addScaledVector(sd, Math.sign(sa) * Math.pow(Math.abs(sa), 0.7) * rw * mm), up, 0.03)); } L.line(q, { w: 0.75 * o.w * o.nail, color: o.dark, soft: 1 }); if (o.nailFill) { const a = [], b = []; for (let i = 0; i <= n / 2; i++) { a.push(q[i]); b.push(q[(n - i) % (n + 1)]); } L.strip(a, b, { color: o.nailFill, rows: 2, lift: 0.0004 * k }); } };
  for (let f = 2; f <= 5; f++) {
    const a = J(`f${f}1`), b = J(`f${f}2`), c = J(`f${f}3`), e = E(`f${f}3`), ax = e.clone().sub(b).normalize(), sd = V().crossVectors(ax, back).normalize();
    // two short strokes over the middle joint, one over the last
    if (o.knuckle) for (const [j, of, w, ww] of [[b, -1.8, 4.4, 1], [b, 1.8, 5.0, 1.15], [c, 0, 3.6, 0.8]]) { const q = []; for (const u of [-1, -0.4, 0.4, 1]) q.push(drop(j.clone().addScaledVector(ax, of * mm + Math.abs(u) * 0.8 * mm).addScaledVector(sd, u * w * mm), back)); L.line(q, { w: 1.15 * ww * o.w * o.knuckle, color: o.ink, press: T(0.4, 0.4, 0.1) }); }
    if (o.palm) for (const j of [b, c]) { const q = []; for (const u of [-1, 0, 1]) q.push(drop(j.clone().addScaledVector(sd, u * 5.4 * mm), pn)); L.line(q, { w: o.w * o.palm, color: o.ink, press: T(0.35, 0.35, 0.15) }); }
    // tendons run from the wrist to the knuckles
    if (o.tendon) { const w0 = J('hand').clone().lerp(a, 0.3), w1 = J('hand').clone().lerp(a, 0.84), q = []; for (let i = 0; i <= 4; i++) q.push(drop(w0.clone().lerp(w1, i / 4), back)); L.line(q, { w: 1.7 * o.w * o.tendon, color: o.ink, press: T(0.55, 0.3, 0.1) }); }
    if (o.knuckle) { const q = []; for (const u of [-1, -0.5, 0, 0.5, 1]) q.push(drop(a.clone().addScaledVector(ax, (3.4 - 2.6 * u * u) * mm).addScaledVector(sd, u * 5.2 * mm), back)); L.line(q, { w: 1.25 * o.w * o.knuckle, color: o.ink, press: T(0.35, 0.35, 0.1) }); }
    if (o.nail) nail(e, c, ax, sd, back, f === 5 ? 3.3 : 4.0);
  }
  if (o.nail) { const c = J('f13'), e = E('f13'), ax = e.clone().sub(c).normalize(), s = side === 'L' ? 1 : -1, up = V().crossVectors(ax, pn).multiplyScalar(-s).addScaledVector(back, 0.55); up.addScaledVector(ax, -up.dot(ax)).normalize(); nail(e, c, ax, V().crossVectors(ax, up).normalize(), up, 5.0); }
  if (o.palm) for (const [f0, f1, u0, u1, bend] of [[2, 5, 0.72, 0.8, 0.1], [2, 4, 0.55, 0.45, -0.1]]) { const A = J('hand').clone().lerp(J(`f${f0}1`), u0), B = J('hand').clone().lerp(J(`f${f1}1`), u1), q = []; for (let i = 0; i <= 6; i++) q.push(drop(A.clone().lerp(B, i / 6).addScaledVector(J('f31').clone().sub(J('hand')), bend * Math.sin(Math.PI * i / 6)), pn)); L.line(q, { w: 1.3 * o.w * o.palm, color: o.ink, press: T(0.25, 0.5, 0.08) }); }
  return L;
}

// the lines between the fingers of a shut fist: over the valley between two knuckles, then down the side of the first two joints. They belong
// on a layer of their own that is shown only while the hand is shut (on an open hand they would run along the edge of the finger).
// o.back: how far behind the knuckles a stroke starts (share of the way to the wrist)
// is this hand shut? c: curl of a pose, a number or one for each finger
export const shut = c => (Array.isArray(c) ? (c[1] + c[2] + c[3]) / 3 : c ?? 0) > 0.62;
export function fistInk(L, S, human, side, o = {}) {
  o = { ink: '#3D2E66', w: 1, valley: 1, side: 1, from: 0.42, to: 1.9, back: 0.17, press: taper(0.55, 0.2, 0.05), ...o }; const r = human.rig, k = human.k, J = n => r.H[r.i[n + side]], pn = r.rest['pn' + side].clone(), back = pn.clone().negate(), wr = J('hand'), T = taper;
  const drop = (p, d, h = 0.05) => S.ray(p.clone().addScaledVector(d, h * k), d.clone().negate());
  for (let f = 2; f <= 4; f++) {
    const a = J(`f${f}1`), b = J(`f${f}2`), c = J(`f${f}3`), A = J(`f${f + 1}1`), B = J(`f${f + 1}2`), C = J(`f${f + 1}3`), m0 = a.clone().add(A).multiplyScalar(0.5), m1 = b.clone().add(B).multiplyScalar(0.5);
    if (o.valley) L.line([1, 0.6, 0.2].map(u => drop(m0.clone().lerp(wr, u * o.back), back)).concat([0.14, 0.28, o.from].map(u => drop(m0.clone().lerp(m1, u), back))), { w: 3.2 * o.w * o.valley, color: o.ink, press: o.press, soft: 1 });
    if (o.side) for (const [p, q, e, s] of [[a, b, c, 1], [A, B, C, -1]]) { const H = []; for (let i = 0; i <= 8; i++) { const u = lerp(o.from, o.to, i / 8), x = u < 1 ? p.clone().lerp(q, u) : q.clone().lerp(e, u - 1), ax = (u < 1 ? q.clone().sub(p) : e.clone().sub(q)).normalize(), sd = A.clone().sub(a).multiplyScalar(s); sd.addScaledVector(ax, -sd.dot(ax)).normalize(); const up = back.clone().addScaledVector(ax, -back.dot(ax)).normalize(), d = sd.multiplyScalar(0.86).addScaledVector(up, 0.5).normalize(); H.push(S.ray(x.clone().addScaledVector(d, 0.02 * k), d.clone().negate())); } L.line(H, { w: 2.1 * o.w * o.side, color: o.ink, press: T(0.1, 0.3, 0.2), soft: 1 }); }
  }
  return L;
}

// the pen on a forearm and an upper arm: long tapered strokes along the muscles, dark ones beside pale ones
export function armInk(L, S, human, side, o = {}) {
  o = { ink: '#A79CC8', dark: '#3D2E66', w: 1, fore: 1, upper: 0, veins: 1, to: 1, sign: null, ...o }; const T = taper, run = (pts, w, color, press) => limbLine(L, S, human, side, pts, { w: w * o.w, color, ...(press ? { press } : {}) });
  if (o.fore) { run([['fa', 0.1, 55], ['fa', 0.34, 34], ['fa', 0.62, 22]], 3.2, o.ink); run([['fa', 0.05, 112], ['fa', 0.3, 96], ['fa', 0.6, 84]], 3.0, o.ink); run([['fa', 0.06, -40], ['fa', 0.32, -26], ['fa', 0.7, -10]], 2.6, o.dark); run([['fa', 0.12, 172], ['fa', 0.4, 160], ['fa', 0.66, 150]], 2.6, o.ink); if (o.veins) { run([['fa', 0.5, 128], ['fa', 0.7, 118], ['fa', 0.94, 128]], 1.6 * o.veins, o.ink, T(0.4, 0.5, 0.1)); run([['fa', 0.72, 120], ['fa', 0.82, 100], ['fa', 0.95, 92]], 1.3 * o.veins, o.ink, T(0.3, 0.6, 0.1)); } }
  // the sign of a strained forearm: two long dark strokes joined by a slanting one, a pale one on each side of them
  if (o.sign) { const p = T(0.4, 0.55, 0.03), q = T(0.06, 0.06, 0.8); run([['fa', 0.08, 240], ['fa', 0.28, 230], ['fa', 0.5, 222], ['fa', 0.72, 216]], 6.4, o.sign, p); run([['fa', 0.12, 204], ['fa', 0.32, 212], ['fa', 0.54, 226], ['fa', 0.8, 238]], 6.4, o.sign, p); run([['fa', 0.3, 196], ['fa', 0.5, 204], ['fa', 0.7, 206]], 4.4, o.sign, p); run([['fa', 0.42, 246], ['fa', 0.58, 248], ['fa', 0.74, 252]], 3.6, o.sign, p); run([['fa', 0.2, 270], ['fa', 0.42, 264], ['fa', 0.62, 268]], 4.6, o.ink, q); run([['fa', 0.56, 180], ['fa', 0.7, 184], ['fa', 0.86, 184]], 4.6, o.ink, q); }
  if (o.upper) { run([['ua', 0.3, 40], ['ua', 0.55, 50], ['ua', 0.8, 60]], 3.4, o.dark); run([['ua', 0.45, 140], ['ua', 0.7, 132], ['ua', 0.92, 120]], 3.4, o.ink); run([['ua', 0.12, 20], ['ua', 0.32, 30], ['ua', 0.46, 48]], 3.4, o.dark); run([['ua', 0.5, -30], ['ua', 0.72, -20], ['ua', 0.9, 0]], 3.0, o.ink); }
  return L;
}

// bare feet: a line between the toes, their nails, the ankle bones. L, Sf: the layer and the surface of the part that holds the feet
export function toeInk(human, L, Sf, { ink = '#3D2E66', line = '#9C93C0', part = null } = {}) {
  const r = human.rig, k = human.k, H = n => r.H[r.i[n]], P = (part ? human.meshes[part] : human.meshes.skin || human.meshes.arms).geometry, X = P.userData.rest || P.attributes.position.array, dn = V(0, -1, 0), ay = H('footL').y;
  for (const S of ['L', 'R']) {
    const s = S === 'L' ? 1 : -1, F = H('foot' + S), To = H('toe' + S); let tip = 0, x0 = 1e9, x1 = -1e9; for (let i = 0; i < X.length; i += 3) if (X[i] * s > 0 && X[i + 1] < ay * 0.7) { tip = Math.max(tip, X[i + 2]); if (X[i + 2] > To.z) { x0 = Math.min(x0, X[i] * s); x1 = Math.max(x1, X[i] * s); } } const dr = (x, z) => Sf.ray(V(s * x, 0.16 * k, z), dn), W = x1 - x0;
    for (const [u, a, b, w] of [[0.3, 0.45, 0.06, 1.7], [0.5, 0.5, 0.09, 1.4], [0.68, 0.5, 0.13, 1.3], [0.84, 0.5, 0.2, 1.2]]) { const q = []; for (let i = 0; i <= 6; i++) q.push(dr(x0 + W * u, lerp(lerp(To.z, tip, a), tip - b * 0.08 * k, i / 6))); L.line(q, { w, color: ink, press: taper(0.5, 0.15, 0.1) }); }
    for (const [u, w] of [[0.15, 7], [0.4, 4], [0.59, 3.6], [0.76, 3.4], [0.92, 3.2]]) { const q = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; q.push(dr(x0 + W * u + Math.cos(a) * w * 0.001 * k, tip - (u * u * 34 + 9) * 0.001 * k - Math.sin(a) * w * 0.0012 * k)); } L.line(q, { w: 0.9, color: ink, press: taper(0.2, 0.2, 0.3) }); }
    for (const sd of [-1, 1]) { const q = []; for (let i = 0; i <= 6; i++) { const t = i / 6; q.push(Sf.ray(V(F.x + sd * 0.2 * k, F.y + lerp(0.012, -0.014, t) * k, F.z + lerp(-0.02, 0.016, t) * k), V(-sd, 0, 0))); } L.line(q, { w: 2, color: line, press: taper(0.4, 0.4, 0.1) }); }
  }
}
