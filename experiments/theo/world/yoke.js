// The neck as Miko draws it: one piece with the trapezius (chest coordinates). A round neck straight under the ball head whose
// sides curve out (concave) into the shoulder line; the head's shadow painted across its top (aShade, toonMat shadeAttr); each
// frame it shears to stay under the head as the head tilts, leans back a little above the flare (so the head's whole circle
// shows over it) and lifts each side's shoulder line with that arm's shrug. Meshes listed in `lifted` (the trunk under it, lines
// drawn on the trunk) move with the shoulder line, so the trunk never shows over a lowered one.
//   const y = makeYoke(fig, { r, yv, prof, follow, back, band, liftK }, mat, { outline, lifted: [trunk, ...lines] }); ... y.update()
import * as THREE from 'three';
import { part } from '../engine/toon.js';
import { prof } from '../engine/geo.js';
import { clamp, smooth, TAU } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => smooth(clamp((x - a) / (b - a)));

// ---- the neck and the trapezius in one piece, as Miko draws them: a round neck, straight for a little under the head, whose sides
// curve out (concave) into the shoulder line. Chest coordinates, rings from inside the head down into the trunk. Y.prof [t, rx]: the
// half-width t below yv (the depth grows by Y.zf of what the width grows). userData.w: how far each vertex follows the head (1 at
// yv and up, falling to 0 over Y.wT below it: the neck shears under the ball as he cocks it, the flare stays on the shoulders), dw
// its change with height (to turn the normals). Y.band: the head's shadow painted on the neck top (aShade), its lower edge at
// y + slope * x, soft (m)
export function yokeGeo(Y) {
  const r = Y.r, yv = Y.yv, sz = Y.sz ?? 0.92, zf = Y.zf ?? 0.25, seg = Y.seg ?? 72, top = Y.top ?? 0.3, P = Y.prof, tEnd = P[P.length - 1][0];
  const wT = Y.wT ?? 0.03, wP = Y.wP ?? 2.2, [b0, b1] = Y.backW || [yv - 0.005, yv + 0.02];      // backW: where the neck leans back (Y.back), above the flare
  const ys = [top + 0.012];
  for (let y = top; y > yv + 0.03; y -= 0.02) ys.push(y);
  for (let y = yv + 0.03; y > yv - tEnd - 1e-6; y -= 0.0012) ys.push(y);
  const rings = ys.map((y, i) => {
    if (i === 0) return [y, 0.002, 0.002];
    const t = Math.max(0, yv - y), rx = t <= 0 ? r : prof(P, t); return [y, rx, r * sz + zf * (rx - r)];
  });
  const last = rings[rings.length - 1], yb = yv - tEnd;
  rings.push([yb - 0.01, last[1] * 0.7, last[2] * 0.7], [yb - 0.02, 0.002, 0.002]);
  const n = rings.length, pos = new Float32Array(n * seg * 3), shade = new Float32Array(n * seg), w = new Float32Array(n * seg), dw = new Float32Array(n * seg), wb = new Float32Array(n * seg), dwb = new Float32Array(n * seg), lw = new Float32Array(n * seg), idx = [];
  const B = Y.band;
  for (let i = 0; i < n; i++) {
    const [y, rx, rz] = rings[i], u = clamp((y - (yv - wT)) / wT), ww = y >= yv ? 1 : 1 - Math.pow(1 - u, wP), dww = y >= yv || u <= 0 ? 0 : wP * Math.pow(1 - u, wP - 1) / wT;
    const ub = clamp((y - b0) / (b1 - b0)), wbb = smooth(ub), dwbb = ub <= 0 || ub >= 1 ? 0 : 6 * ub * (1 - ub) / (b1 - b0);
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU, k = i * seg + j, x = rx * Math.sin(a);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = rz * Math.cos(a); w[k] = ww; dw[k] = dww; wb[k] = wbb; dwb[k] = dwbb;
      lw[k] = Math.sign(x) * smooth(clamp((Math.abs(x) - r * 0.9) / (Y.liftW ?? 0.07))) * (y < yv + 0.004 ? 1 : 0);      // the shoulder line lifts with a raised arm
      if (B) { const e = B.y + (B.slope || 0) * x; shade[k] = smooth(clamp((y - e + B.soft) / (2 * B.soft))); }
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  if (B) g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1));
  g.computeVertexNormals();
  g.userData.w = w; g.userData.dw = dw; g.userData.wb = wb; g.userData.dwb = dwb; g.userData.lw = lw;
  return g;
}


// fig: the Figure (fig.dim.neck, headUp; fig.J.headC); Y: yokeGeo's settings plus follow (how far the neck follows the head,
// 0..1), back (m the neck leans back above the flare), lift ([his right (-x), his left (+x)] m, fixed) or liftK (times the
// shrugs), liftW, liftY ([y0, y1]: where the lifted meshes start to follow, chest y)
export function makeYoke(f, Y, mat, { outline = false, lifted = [], z = 0.004 } = {}) {
  const g = yokeGeo(Y), mesh = part(g, mat, { outline }); mesh.position.set(0, 0, z); f.chest.add(mesh);
  const lk = Y.liftK ?? 1, lift = Y.lift ? () => Y.lift : fig => [(fig.shrugR || 0) * lk, (fig.shrugL || 0) * lk];
  const st = { rest: g.attributes.position.array.slice(), last: '', lastLift: '', k: Y.follow ?? 0.67, back: Y.back ?? 0 };
  const r = Y.r, lw = Y.liftW ?? 0.07, [ly0, ly1] = Y.liftY || [0.04, 0.1];
  const of = (x, y) => Math.sign(x) * smooth(clamp((Math.abs(x) - r * 0.9) / lw)) * sm(ly0, ly1, y);
  const L = [];
  const addLifted = meshes => {
    for (const m of meshes) for (const k of ['position', 'aPrev', 'aNext']) {      // a drawn line's neighbours too (its direction)
      const a = m.geometry.attributes[k]; if (!a) continue;
      const w = new Float32Array(a.count);
      for (let i = 0; i < a.count; i++) w[i] = of(a.getX(i), a.getY(i));
      if (w.some(v => v !== 0)) L.push({ m, a, rest: a.array.slice(), w });
    }
  };
  addLifted(lifted);
  const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  function update() {
    const d = f.dim; _q.copy(f.chest.quaternion).invert();
    _v.copy(f.J.headC).sub(f.chest.position).applyQuaternion(_q).sub(V(d.neck[0], d.neck[1] + d.headUp, d.neck[2]));
    const dx = _v.x * st.k, dz = _v.z * st.k, bk = st.back;
    const [lL, lR] = lift(f);      // how far each side's shoulder line rises (m): [x < 0, x > 0]
    const lkey = lL.toFixed(6) + ',' + lR.toFixed(6);
    if (lkey !== st.lastLift) {
      st.lastLift = lkey;
      for (const e of L) {
        const A = e.a.array;
        for (let i = 0; i < e.w.length; i++) { const l = e.w[i]; A[i * 3 + 1] = e.rest[i * 3 + 1] + (l < 0 ? -l * lL : l * lR); }
        e.a.needsUpdate = true; e.m.geometry.computeBoundingSphere();
      }
    }
    const key = [dx, dz, lL, lR].map(v => v.toFixed(6)).join();
    if (key === st.last) return;
    st.last = key;
    const P = g.attributes.position, R0 = st.rest, U = g.userData, w = U.w, wb = U.wb, lw2 = U.lw;
    for (let i = 0; i < P.count; i++) {
      const k = i * 3, l = lw2[i];
      P.array[k] = R0[k] + dx * w[i]; P.array[k + 1] = R0[k + 1] + (l < 0 ? -l * lL : l * lR); P.array[k + 2] = R0[k + 2] + dz * w[i] - bk * wb[i];
    }
    P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  }
  return { mesh, g, update, addLifted };
}
