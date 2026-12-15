// Building blocks of a painted cel figure (engine/cel.js): bodies of stacked sections (a trunk, a jacket, a sneaker: one surface,
// no seams), limbs as tapered tubes that share their joint's sphere, lines drawn on those surfaces, a hand whose fingers are
// inked shapes of their own. A character module (world/theocel.js) gives the numbers and the palette.
import * as THREE from 'three';
import { celPart } from './cel.js';
import { tube, prof } from './geo.js';
import { inkLine } from './drawn.js';
import { lerp, clamp, smooth, TAU, DEG } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const sm = (a, b, x) => smooth(clamp((x - a) / (b - a)));

// ---- a body of stacked sections: heights ys, half-width X(y), half-depth Z(y), squareness E(y) (2: an ellipse, more: boxier) ----
export function sections(ys, X, Z, E, { seg = 96, off = 0, dome = [0.012, 0.012], capSteps = 4, zc = null, xc = null } = {}) {
  const R = [], add = (y, k, yy) => R.push([yy, (X(y) + off) * k, (Z(y) + off) * k, E(y), zc ? zc(y) : 0, xc ? xc(y) : 0]);
  const y0 = ys[0], y1 = ys[ys.length - 1];
  for (let i = capSteps; i >= 1; i--) { const a = (i / capSteps) * Math.PI / 2; add(y0, Math.max(0.02, Math.cos(a)), y0 - dome[0] * Math.sin(a)); }
  for (const y of ys) add(y, 1, y);
  for (let i = 1; i <= capSteps; i++) { const a = (i / capSteps) * Math.PI / 2; add(y1, Math.max(0.02, Math.cos(a)), y1 + dome[1] * Math.sin(a)); }
  const n = R.length, pos = new Float32Array(n * seg * 3), idx = [];
  for (let i = 0; i < n; i++) {
    const [y, rx, rz, e, z0, x0] = R[i];
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU, s = Math.sin(a), c = Math.cos(a), k = (i * seg + j) * 3;
      pos[k] = x0 + rx * Math.sign(s) * Math.pow(Math.abs(s), 2 / e); pos[k + 1] = y; pos[k + 2] = z0 + rz * Math.sign(c) * Math.pow(Math.abs(c), 2 / e);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}


export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => +(a + (b - a) * i / (n - 1)).toFixed(5));
export const range = (a, b, st) => { const o = []; for (let y = a; y < b - 1e-9; y += st) o.push(+y.toFixed(5)); return o; };


// a surface of sections as a thing to draw on: X(y), Z(y) half-sizes, E(y) squareness, C(y) centre line. on(x, y): the point of
// its front at (x, y) and the normal there; line(keys, style): a stroke through [x, y] keys lying on it
export function surface(X, Z, E, C = () => 0) {
  const at = (th, y, off = 0) => {
    const s = Math.sin(th), c = Math.cos(th), e = E(y), xx = X(y) + off, zz = Z(y) + off;
    return V(C(y) + xx * Math.sign(s) * Math.pow(Math.abs(s), 2 / e), y, zz * Math.sign(c) * Math.pow(Math.abs(c), 2 / e));
  };
  const on = (x, y, lift = 0.0012, off = 0, back = false) => {
    const xx = X(y) + off, e = E(y), xr = x - C(y), s = clamp(Math.sign(xr) * Math.pow(Math.min(1, Math.abs(xr) / xx), e / 2), -1, 1), th = back ? Math.PI - Math.asin(s) : Math.asin(s);
    const p = at(th, y, off), d = 0.004, px = at(th + d, y, off), py = at(th, y + d, off), n = px.sub(p).cross(py.sub(p)).normalize();
    if ((n.z < 0) !== back) n.negate();
    return [p.addScaledVector(n, lift), n];
  };
  const line = (keys, o = {}, off = 0, warp = null, back = false) => {
    const pts = [], nor = [], n = Math.max(10, keys.length * 7);
    const crv = new THREE.CatmullRomCurve3(keys.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
    for (let i = 0; i <= n; i++) { const q = crv.getPoint(i / n), [p, nn] = on(q.x, q.y, o.lift ?? 0.0012, off, back); if (warp) warp(p); pts.push(p); nor.push(nn); }
    return inkLine(pts, nor, o);
  };
  return { X, Z, E, C, at, on, line };
}

// a limb along +Y from its joint: radius by rad(u), round ends (the joint's sphere)
// (off(u) -> [x, z]: the axis bows sideways there: a muscle that swells on one side only)
export function limbGeo(L, rad, { seg = 32, n = 22, capSteps = 9, off = null } = {}) {
  const pts = [], r = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), o = off ? off(u) : [0, 0]; pts.push(V(o[0], u * L, o[1])); r.push(rad(u)); }
  const g = tube(pts, r, { seg, capSteps, up: V(1, 0, 0) }); g.userData.limb = { L, rad }; return g;
}
// a line along a limb at angle a (rad, 0 = the limb's +X) from u0 to u1, bowed sideways by bow (rad) in the middle
export function limbLine(L, rad, a, u0, u1, bow, o, off = null) {
  const pts = [], nor = [], n = 12;
  for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t), aa = a + bow * Math.sin(t * Math.PI), r = rad(u) + (o.lift ?? 0.001), c = off ? off(u) : [0, 0]; pts.push(V(c[0] + Math.cos(aa) * r, u * L, c[1] - Math.sin(aa) * r)); nor.push(V(Math.cos(aa), 0, -Math.sin(aa))); }
  return inkLine(pts, nor, o);
}


// ---- a hand: a palm that grows out of the wrist, four fingers of three joints, a thumb. Right hand: fingers +Y, palm +Z, thumb +X --
// Every finger is one inked shape (its joints share spheres), joined to the palm at the knuckle. fingersInk(false): the whole hand
// one shape (a small fist far away), the fingers then told apart by thin drawn lines.
export function makeCelHand(mat, { left = false, scale = 1, lines = null, L = m => m, forearm = null } = {}) {
  const group = new THREE.Group(), inner = new THREE.Group(); inner.scale.set(left ? -scale : scale, scale, scale); group.add(inner);
  // the palm ends just short of the knuckles: the fingers' root balls make the knuckle row (a fist's front is then four bars under it)
  const PX = [[-0.012, 0.0235], [0.0, 0.026], [0.02, 0.034], [0.05, 0.0425], [0.075, 0.0445], [0.088, 0.0435]], PZ = [[-0.012, 0.0215], [0.0, 0.021], [0.03, 0.0195], [0.06, 0.017], [0.08, 0.0135], [0.088, 0.012]];
  const palm = celPart(sections([...range(-0.012, 0.088, 0.004), 0.088], y => prof(PX, y), y => prof(PZ, y), y => lerp(2.2, 3.0, sm(0.0, 0.05, y)), { seg: 48, dome: [0.012, 0.005], capSteps: 5 }), mat);
  if (forearm) palm.userData.inkJoin = { to: forearm, r: 0.045 * scale };
  inner.add(palm);
  const seg = (l, ra, rb) => { const pts = [], r = [], n = 8; for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push(V(0, u * l, 0)); r.push(lerp(ra, rb, u) * (1.0 - 0.07 * Math.sin(Math.PI * u))); } return tube(pts, r, { seg: 16, capSteps: 6, up: V(1, 0, 0), sx: 1.04, sz: 0.94 }); };
  const fingers = [], fx = [0.0318, 0.0108, -0.0104, -0.0308], fy = [0.094, 0.099, 0.096, 0.087], fl = [0.074, 0.083, 0.077, 0.06], fr = [0.0116, 0.0119, 0.0114, 0.0102], dims = [];
  const parts = [palm], roots = [];
  for (let k = 0; k < 4; k++) {
    const j0 = new THREE.Group(); j0.position.set(fx[k], fy[k], 0); inner.add(j0);
    const Lk = fl[k], r = fr[k], l0 = Lk * 0.44, l1 = Lk * 0.31, l2 = Lk * 0.27;
    const m0 = celPart(seg(l0, r, r * 0.95), mat), m1 = celPart(seg(l1, r * 0.95, r * 0.9), mat), m2 = celPart(seg(l2, r * 0.9, r * 0.8), mat);
    const j1 = new THREE.Group(); j1.position.y = l0; const j2 = new THREE.Group(); j2.position.y = l1;
    j0.add(m0, j1); j1.add(m1, j2); j2.add(m2);
    m1.userData.inkWith = m0; m2.userData.inkWith = m0; m0.userData.inkJoin = { to: palm, r: 0.016 * scale };
    // the nail: a paler patch on the back of the last joint (a flat cap, its edge drawn)
    fingers.push([j0, j1, j2]); dims.push({ l: [l0, l1, l2], r, x: fx[k], y: fy[k] }); parts.push(m0, m1, m2); roots.push(m0);
  }
  const t0 = new THREE.Group(); t0.position.set(0.036, 0.024, 0.008); inner.add(t0);
  const tm0 = celPart(seg(0.046, 0.0145, 0.0132), mat), t1 = new THREE.Group(); t1.position.y = 0.046;
  const tm1 = celPart(seg(0.036, 0.0132, 0.011), mat); t0.add(tm0, t1); t1.add(tm1);
  tm1.userData.inkWith = tm0; tm0.userData.inkJoin = { to: palm, r: 0.022 * scale }; parts.push(tm0, tm1); roots.push(tm0);
  const thumb = [t0, t1];
  // drawn lines that tell the fingers of a fist apart when the hand is one inked shape: along the gap of each pair of neighbours,
  // over the backs of the first two joints (drawFist() after the curl is set)
  const fistLines = new THREE.Group(); inner.add(fistLines);
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
  const hand = {
    group, inner, palm, fingers, thumb, dims, parts, roots, fistLines,
    // c: [thumb, index, middle, ring, pinky] 0 (open) .. 1 (fist); spread fans the fingers; thumb: [x, y, z, bend] degrees
    curl(c, spread = 0.3, th = null) {
      if (!Array.isArray(c)) c = [c, c, c, c, c];
      const sp = [10, 3, -4, -11];
      fingers.forEach(([j0, j1, j2], k) => { const v = c[k + 1]; j0.rotation.set(v * 82 * DEG, 0, -sp[k] * spread * DEG); j1.rotation.x = v * 100 * DEG; j2.rotation.x = v * 72 * DEG; });
      const t = c[0];
      if (th) { thumb[0].rotation.set(th[0] * DEG, th[1] * DEG, th[2] * DEG, 'ZYX'); thumb[1].rotation.x = th[3] * DEG; return; }
      thumb[0].rotation.set(lerp(8, 52, t) * DEG, lerp(-12, -38, t) * DEG, lerp(-52, -30, t) * DEG, 'ZYX'); thumb[1].rotation.x = lerp(8, 58, t) * DEG;
    },
    // sizes along the hand's width, length and thickness (a cartoon fist is thicker than a hand)
    size(sx, sy = sx, sz = sx) { inner.scale.set(left ? -sx : sx, sy, sz); },
    // a fist: the fingers rolled up, the thumb laid across their second joints (k: how tight)
    fist(k = 1, th = [[-0.1, 0.95, 0.3], [-0.7, 0.1, 0.7], 0.7], ts = 1) { hand.curl([1, k, k, k, k], 0); hand.thumbAim(th[0], th[1]); thumb[0].scale.setScalar(th[2] ?? ts); },
    // the thumb's two joints along two directions (hand space: fingers +Y, palm +Z, thumb side +X)
    thumbAim(d1, d2) {
      const y = V(0, 1, 0), q1 = new THREE.Quaternion().setFromUnitVectors(y, V(...d1).normalize()), q2 = new THREE.Quaternion().setFromUnitVectors(y, V(...d2).normalize());
      thumb[0].quaternion.copy(q1); thumb[1].quaternion.copy(q1.invert().multiply(q2));
    },
    // joints per finger in degrees: [[j0x, j1x, j2x, splay], ...] for index..pinky (a grip round something)
    bend(F, th = null) {
      fingers.forEach(([j0, j1, j2], k) => { const [a, b, c, s = 0] = F[k]; j0.rotation.set(a * DEG, 0, s * DEG); j1.rotation.x = b * DEG; j2.rotation.x = c * DEG; });
      if (th) { thumb[0].rotation.set(th[0] * DEG, th[1] * DEG, th[2] * DEG, 'ZYX'); thumb[1].rotation.x = th[3] * DEG; }
    },
    // true: every finger its own inked shape, its edge always drawn (close-ups); false: the hand one shape (thumb: the thumb apart)
    fingersInk(on, { thumb: th = on, edge = on } = {}) {
      roots.forEach((m, i) => { const own = i < 4 ? on : th; if (own) delete m.userData.inkWith; else m.userData.inkWith = palm; m.userData.inkEdge = own && edge; });
    },
    drawFist(o = {}) {
      for (const m of [...fistLines.children]) { fistLines.remove(m); m.geometry.dispose(); }
      if (o === false) return;
      for (const fj of fingers) for (const j of fj) j.updateMatrix();
      const at = (k, lvl, x, y, z) => { const [j0, j1] = fingers[k]; _m.copy(j0.matrix); if (lvl > 0) _m.multiply(j1.matrix); return V(x, y, z).applyMatrix4(_m); };
      const dir = (k, lvl, x, y, z) => { const [j0, j1] = fingers[k]; _m.copy(j0.matrix); if (lvl > 0) _m.multiply(j1.matrix); return V(x, y, z).transformDirection(_m); };
      for (let k = 0; k < 3; k++) {
        const pts = [], nor = [], ra = dims[k].r, rb = dims[k + 1].r, back = o.back ?? 0.5;
        const add = (lvl, u, l) => { const a = at(k, lvl, -ra * 0.9, u * l[0], -ra * back), b = at(k + 1, lvl, rb * 0.9, u * l[1], -rb * back); pts.push(a.add(b).multiplyScalar(0.5)); nor.push(dir(k, lvl, 0, 0, -1).add(dir(k + 1, lvl, 0, 0, -1)).normalize()); };
        for (const u of [-0.25, 0.1, 0.45, 0.8, 1.0]) add(0, u, [dims[k].l[0], dims[k + 1].l[0]]);
        for (const u of [0.25, 0.55, o.end ?? 0.8]) add(1, u, [dims[k].l[1], dims[k + 1].l[1]]);
        fistLines.add(inkLine(pts, o.flat ? null : nor, { w: 0.0052, min: 1.5, max: 7, color: '#15121C', taper: [0.12, 0.3], ...(o.line || {}) }));
      }
    },
  };
  hand.curl([0.25, 0.3, 0.3, 0.35, 0.4]);
  return hand;
}
