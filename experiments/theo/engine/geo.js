// Geometry builders for procedural models (no downloaded assets): tapered tubes with round caps, lathes with
// vertex colours, squashed spheres, sculpted spheres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from './util.js';

const _v = new THREE.Vector3();

// Tube through `pts` (Vector3[]) with radius per point (number | number[] | fn(u)); round caps; optional squash of
// the cross-section (sx along the frame normal, sz along the binormal). `up` seeds the frame normal.
export function tube(pts, rad, { seg = 12, cap = [true, true], capSteps = 5, sx = 1, sz = 1, up = null } = {}) {
  const n = pts.length;
  const R = i => (typeof rad === 'function' ? rad(i / (n - 1)) : Array.isArray(rad) ? rad[i] : rad);
  const T = pts.map((p, i) => new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize());
  let N0 = (up ? up.clone() : Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0));
  N0.addScaledVector(T[0], -N0.dot(T[0])).normalize();
  const Ns = [N0];
  for (let i = 1; i < n; i++) {
    const axis = new THREE.Vector3().crossVectors(T[i - 1], T[i]), N = Ns[i - 1].clone();
    if (axis.lengthSq() > 1e-10) N.applyAxisAngle(axis.normalize(), T[i - 1].angleTo(T[i]));
    N.addScaledVector(T[i], -N.dot(T[i])).normalize();
    Ns.push(N);
  }
  const rings = [];
  if (cap[0]) for (let k = capSteps - 1; k >= 1; k--) { const a = (k / capSteps) * Math.PI / 2; rings.push([pts[0].clone().addScaledVector(T[0], -R(0) * Math.sin(a)), R(0) * Math.cos(a), 0]); }
  for (let i = 0; i < n; i++) rings.push([pts[i], R(i), i]);
  if (cap[1]) for (let k = 1; k < capSteps; k++) { const a = (k / capSteps) * Math.PI / 2; rings.push([pts[n - 1].clone().addScaledVector(T[n - 1], R(n - 1) * Math.sin(a)), R(n - 1) * Math.cos(a), n - 1]); }
  const pos = [], idx = [], uv = [];
  rings.forEach(([c, r, fi], ri) => {
    const N = Ns[fi], B = new THREE.Vector3().crossVectors(T[fi], N).normalize();
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU;
      _v.copy(c).addScaledVector(N, Math.cos(a) * r * sx).addScaledVector(B, Math.sin(a) * r * sz);
      pos.push(_v.x, _v.y, _v.z); uv.push(j / seg, ri / (rings.length - 1));
    }
  });
  for (let ri = 0; ri < rings.length - 1; ri++) for (let j = 0; j < seg; j++) {
    const a = ri * seg + j, b = ri * seg + (j + 1) % seg, c = (ri + 1) * seg + j, d = (ri + 1) * seg + (j + 1) % seg;
    idx.push(a, b, c, b, d, c);
  }
  if (cap[0]) { const p = pts[0].clone().addScaledVector(T[0], -R(0)), pi = pos.length / 3; pos.push(p.x, p.y, p.z); uv.push(0.5, 0); for (let j = 0; j < seg; j++) idx.push(pi, (j + 1) % seg, j); }
  if (cap[1]) { const p = pts[n - 1].clone().addScaledVector(T[n - 1], R(n - 1)), pi = pos.length / 3, last = (rings.length - 1) * seg; pos.push(p.x, p.y, p.z); uv.push(0.5, 1); for (let j = 0; j < seg; j++) idx.push(pi, last + j, last + (j + 1) % seg); }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// straight limb along +Y from the origin: length L, radii r0 (at origin) -> r1, optional mid bulge
export function limb(L, r0, r1, { seg = 14, bulge = 0, sx = 1, sz = 1, n = 7 } = {}) {
  const pts = [], rad = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push(new THREE.Vector3(0, u * L, 0)); rad.push(r0 + (r1 - r0) * u + bulge * Math.sin(u * Math.PI)); }
  const g = tube(pts, rad, { seg, sx, sz, up: new THREE.Vector3(1, 0, 0) });
  g.userData.limb = { L, r0, r1, bulge, sx, sz };      // for drawn lines on its surface (engine/drawn.js)
  return g;
}

// a limb with a muscle profile: rad(u) gives the radius from the root (u = 0) to the end (u = 1)
export function limbP(L, rad, { seg = 16, sx = 1, sz = 1, n = 12 } = {}) {
  const pts = []; for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(0, (i / (n - 1)) * L, 0));
  const g = tube(pts, rad, { seg, sx, sz, up: new THREE.Vector3(1, 0, 0) });
  g.userData.limb = { L, r0: rad(0), r1: rad(1), bulge: 0, sx, sz, rad };      // for drawn lines on its surface (engine/drawn.js)
  return g;
}
export const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));

// curved path helper: quadratic bezier sampled to n points
export function bez(a, b, c, n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), k = 1 - u; out.push(new THREE.Vector3(k * k * a.x + 2 * k * u * b.x + u * u * c.x, k * k * a.y + 2 * k * u * b.y + u * u * c.y, k * k * a.z + 2 * k * u * b.z + u * u * c.z)); }
  return out;
}

// Lathe around Y from [[r, y], ...]; cross-section squashed by (sx, sz); colour(y, i) -> hex gives vertex colours
export function lathe(profile, { seg = 28, sx = 1, sz = 1, color = null, uvY = false } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
  g.scale(sx, 1, sz);
  if (uvY) {   // v by height instead of by profile point index, so a painted texture lines up with the model
    const pos = g.getAttribute('position'), uv = g.getAttribute('uv'), ys = profile.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - y0) / (y1 - y0));
  }
  if (color) {
    const pos = g.getAttribute('position'), col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.set(color(pos.getY(i), pos.getX(i), pos.getZ(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  g.computeVertexNormals();
  // weld the lathe seam normals (first and last column share positions)
  const nor = g.getAttribute('normal'), rows = profile.length;
  for (let k = 0; k < rows; k++) {
    const a = k, b = seg * rows + k;
    const x = nor.getX(a) + nor.getX(b), y = nor.getY(a) + nor.getY(b), z = nor.getZ(a) + nor.getZ(b), l = Math.hypot(x, y, z) || 1;
    nor.setXYZ(a, x / l, y / l, z / l); nor.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

export const ball = (r = 1, w = 32, h = 22) => new THREE.SphereGeometry(r, w, h);
export function ellipsoid(rx, ry, rz, w = 28, h = 20) { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); return g; }
export const rbox = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r0, r1, h, seg = 20, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);

// sphere whose points are pushed around by fn(dir: Vector3 unit) -> Vector3 position (sculpted heads, noses)
export function sculpt(fn, w = 56, h = 40) {
  const g = new THREE.SphereGeometry(1, w, h), pos = g.getAttribute('position'), d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { d.fromBufferAttribute(pos, i).normalize(); const p = fn(d.clone()); pos.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  // weld normals along the sphere seam and at the poles
  const nor = g.getAttribute('normal'), acc = new Map(), key = i => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  for (let i = 0; i < pos.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i); acc.set(k, a); }
  for (let i = 0; i < pos.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; nor.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  return g;
}

// place a geometry: translate/rotate/scale a clone (for merging static props)
export function placed(g, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])));
  return g.clone().applyMatrix4(m);
}
export function merged(list) {
  const clean = list.map(g => { const c = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); if (!c.getAttribute('uv')) c.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.getAttribute('position').count * 2), 2)); return c; });
  return mergeGeometries(clean, false);
}

// smooth curve through [[t, value], ...] (non-uniform Catmull-Rom); used for head cross-sections
export function prof(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const [t1, v1] = keys[i], [t2, v2] = keys[i + 1], [t0, v0] = keys[Math.max(0, i - 1)], [t3, v3] = keys[Math.min(n - 1, i + 2)];
  const u = (t - t1) / (t2 - t1), m1 = i > 0 ? (v2 - v0) / (t2 - t0) * (t2 - t1) : (v2 - v1), m2 = i < n - 2 ? (v3 - v1) / (t3 - t1) * (t2 - t1) : (v2 - v1);
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * v2 + (u3 - u2) * m2;
}
