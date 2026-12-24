// A quick way to model something round and alive: a list of simple bodies that melt into each other, turned into one smooth mesh.
//   const g = sculpt([ball(0, 1.6, 0, 1.0, 0.8, 0.8), limb([0.6, 1.2, 0.3], [0.6, 0, 0.3], 0.26, 0.24), ...], { k: 0.18, cell: 0.05 })
// ball(x, y, z, rx, ry, rz)   limb([from], [to], r at the start, r at the end)   path([[x, y, z, r], ...])   k: how far two of them melt (m), { cut: true } takes away
import * as THREE from 'three';
import { clamp } from '../util.js';

export const ball = (x, y, z, rx, ry = rx, rz = rx, o = {}) => ({ t: 0, x, y, z, rx, ry, rz, ...o });
export const limb = (a, b, r0, r1 = r0, o = {}) => ({ t: 1, a, b, r0, r1, ...o });
export const path = (pts, o = {}) => pts.slice(1).map((p, i) => limb(pts[i], p, pts[i][3], p[3], o));
const dist = (q, x, y, z) => {
  if (q.t === 0) { const a = (x - q.x) / q.rx, b = (y - q.y) / q.ry, c = (z - q.z) / q.rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / q.rx, b / q.ry, c / q.rz); return k1 < 1e-9 ? -Math.min(q.rx, q.ry, q.rz) : k0 * (k0 - 1) / k1; }
  const [ax, ay, az] = q.a, bx = q.b[0] - ax, by = q.b[1] - ay, bz = q.b[2] - az, px = x - ax, py = y - ay, pz = z - az, h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (q.r0 + (q.r1 - q.r0) * h);
};
export function field(prims, k = 0.1) {
  return (x, y, z) => { let d = 1e9; for (const q of prims) { const e = dist(q, x, y, z), kk = q.k ?? k; if (q.cut) { const h = clamp(0.5 - 0.5 * (d + e) / kk); d = d * (1 - h) - e * h + kk * h * (1 - h); } else { const h = clamp(0.5 + 0.5 * (e - d) / kk); d = e * (1 - h) + d * h - kk * h * (1 - h); } } return d; };
}
export function sculpt(prims, { k = 0.1, cell = 0.05, pad = null } = {}) {
  const L = prims.flat(), f = field(L, k), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = pad ?? k + cell * 2;
  for (const q of L) if (!q.cut) for (const [c, r] of q.t === 0 ? [[[q.x, q.y, q.z], [q.rx, q.ry, q.rz]]] : [[q.a, [q.r0, q.r0, q.r0]], [q.b, [q.r1, q.r1, q.r1]]]) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c[a] - r[a] - P); hi[a] = Math.max(hi[a], c[a] + r[a] + P); }
  const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / cell) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, l)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + l * cell);
  // one point in every cell the surface runs through, in the middle of its crossings; a quad round every edge it cuts
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = C.map(c => D[at(i + c[0], j + c[1], l + c[2])]); let m = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; } if (!m) continue; id[at(i, j, l)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (l + z / m) * cell); }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = D[at(i, j, l)] < 0; if (s !== D[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], s); if (s !== D[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], s); if (s !== D[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], s); }
  const N = new Float32Array(pos.length), e = cell * 0.5; for (let v = 0; v < pos.length; v += 3) { const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1, d0 = f(x, y, z); a /= l; b /= l; c /= l; pos[v] -= a * d0; pos[v + 1] -= b * d0; pos[v + 2] -= c * d0; N[v] = a; N[v + 1] = b; N[v + 2] = c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.setAttribute('aSN', new THREE.BufferAttribute(N.slice(), 3)); return g;
}

// ---- an elephant, 3 m at the shoulder, looking along +x. gather: 0 it stands on the ground .. 1 its feet meet under it (on a tub, on a ball)
export function elephant({ gather = 0, cell = 0.055 } = {}) {
  const x = (a, b) => a + (b - a) * gather, leg = (hx, fx, z, r0 = 0.33, r1 = 0.25) => [limb([hx, 1.75, z], [(hx + x(fx, fx * 0.42)) / 2, 0.95, z * x(1, 0.86)], r0, r1 + 0.02), limb([(hx + x(fx, fx * 0.42)) / 2, 0.95, z * x(1, 0.86)], [x(fx, fx * 0.42), 0.1, z * x(1, 0.66)], r1 + 0.02, r1 + 0.02), ball(x(fx, fx * 0.42) + 0.04, 0.1, z * x(1, 0.66), 0.31, 0.15, 0.29)];
  const body = sculpt([ball(-0.25, 2.12, 0, 1.38, 0.92, 0.84), ball(-0.95, 2.05, 0, 0.86, 0.84, 0.76), ball(0.72, 2.3, 0, 0.72, 0.78, 0.64), leg(-1.12, -1.1, 0.42), leg(-1.12, -1.1, -0.42), leg(0.66, 0.72, 0.4), leg(0.66, 0.72, -0.4), path([[-1.74, 2.3, 0, 0.07], [-1.98, 2.02, 0.03, 0.05], [-2.02, 1.62, 0.02, 0.035], [-1.98, 1.42, 0, 0.055]], { k: 0.06 })].flat(), { k: 0.24, cell });
  const head = sculpt([ball(1.5, 2.82, 0, 0.56, 0.6, 0.5), ball(1.42, 3.12, 0, 0.42, 0.32, 0.38), ball(1.72, 2.5, 0, 0.36, 0.36, 0.3), path([[1.86, 2.56, 0, 0.27], [2.2, 2.3, 0, 0.215], [2.52, 2.28, 0, 0.18], [2.78, 2.52, 0, 0.155], [2.86, 2.9, 0, 0.135], [2.74, 3.24, 0, 0.12], [2.5, 3.4, 0, 0.115]])].flat(), { k: 0.2, cell: cell * 0.85 });
  const tusk = s => sculpt([path([[1.78, 2.36, 0.2 * s, 0.085], [2.04, 2.08, 0.29 * s, 0.07], [2.36, 2.02, 0.31 * s, 0.05], [2.62, 2.12, 0.27 * s, 0.022]])].flat(), { k: 0.05, cell: 0.03 });
  // an ear: a thin leaf like the map of Africa; its hinge is at the origin
  const ear = s => { const g = sculpt([ball(-0.34, 0.04, 0, 0.5, 0.6, 0.075), ball(-0.3, -0.4, 0, 0.34, 0.4, 0.065), ball(-0.12, 0.2, 0, 0.3, 0.44, 0.08)], { k: 0.16, cell: 0.045 }); return g; };
  return { body, head, tusks: [tusk(1), tusk(-1)], ears: [ear(1), ear(-1)], hinge: [[1.24, 2.86, 0.42], [1.24, 2.86, -0.42]] };
}
