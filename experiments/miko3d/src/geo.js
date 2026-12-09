// Geometry helpers: tapered limbs and torsos from lathe profiles, rounded boxes, mittens.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lerp } from './util.js';

// A limb hanging down from its joint at y=0 to y=-len: radius r0 at the top, r1 at the bottom, rounded ends,
// optional muscle bulge (amount, position 0..1 along the limb). seg: lathe segments around.
export function limb(r0, r1, len, o = {}) {
  const pts = [];
  const N = 22, capN = 7, bulge = o.bulge || 0, at = o.at ?? 0.35, width = o.width ?? 0.35;
  // bottom cap (from the pole up)
  for (let i = 0; i <= capN; i++) {
    const a = -Math.PI / 2 + (i / capN) * Math.PI / 2;
    pts.push(new THREE.Vector2(Math.cos(a) * r1, -len + Math.sin(a) * r1));
  }
  for (let i = 1; i < N; i++) {
    const u = i / N;                  // 0 bottom .. 1 top
    const s = 1 - u;                  // 0 top .. 1 bottom (position along the limb from the joint)
    let r = lerp(r1, r0, u);
    r *= 1 + bulge * Math.exp(-((s - at) ** 2) / (2 * width * width * 0.25));
    pts.push(new THREE.Vector2(r, -len * s));
  }
  for (let i = 0; i <= capN; i++) {
    const a = (i / capN) * Math.PI / 2;
    pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0));
  }
  pts[pts.length - 1].x = 0.0001; pts[0].x = 0.0001;
  const g = new THREE.LatheGeometry(pts, o.seg ?? 20);
  if (o.sx || o.sz) g.scale(o.sx ?? 1, 1, o.sz ?? 1);
  return g;
}

// A torso from a list of [y, radius] rings (bottom to top), closed at both ends, scaled to an ellipse in z.
export function lathe(rings, o = {}) {
  const pts = rings.map(([y, r]) => new THREE.Vector2(Math.max(0.0001, r), y));
  const g = new THREE.LatheGeometry(pts, o.seg ?? 28);
  g.scale(o.sx ?? 1, 1, o.sz ?? 0.7);
  return g;
}

export const rbox = (w, h, d, r = 0.02, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);

// mitten hand: palm blob + thumb, pointing down -y from the wrist at y=0; side: +1 right hand, -1 left
export function mitten(size = 1, side = 1) {
  const palm = new THREE.SphereGeometry(0.05 * size, 18, 14);
  palm.scale(0.95, 1.25, 0.62);
  palm.translate(0, -0.058 * size, 0);
  const thumb = new THREE.SphereGeometry(0.022 * size, 12, 10);
  thumb.scale(1, 1.5, 1);
  thumb.rotateZ(side * 0.55);
  thumb.translate(side * 0.042 * size, -0.045 * size, 0.012 * size);
  return [palm, thumb];
}

// ball cap of a sphere above a wavy hairline (for hair caps): r radius; edge(theta) -> polar angle limit
export function capGeo(r, edgeFn, wSeg = 48, hSeg = 24) {
  const g = new THREE.SphereGeometry(r, wSeg, hSeg);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const th = Math.atan2(v.x, v.z);                 // 0 = front
    const lim = edgeFn(th);                           // max polar angle (from +y) at this azimuth
    const pol = Math.acos(THREE.MathUtils.clamp(v.y / r, -1, 1));
    if (pol > lim) {                                  // pull vertices below the edge up onto the edge
      const k = Math.sin(lim) * r, y = Math.cos(lim) * r;
      const len = Math.hypot(v.x, v.z) || 1;
      v.set(v.x / len * k, y, v.z / len * k);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
