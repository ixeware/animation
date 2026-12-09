// Small shared pieces of the cast: shoes, hand-shading of drawn faces, vertex colouring.
import * as THREE from 'three';
import { toonMat, part, U } from '../engine/toon.js';
import { ellipsoid, rbox, cyl, box } from '../engine/geo.js';
import { lerp, clamp, smooth } from '../engine/util.js';

const _fz = new THREE.Vector3(), _q = new THREE.Quaternion();
// how much the front of a head faces the key light: 1 lit, 0 in shade (drawn faces are unlit, so they are dimmed by hand)
export function faceLit(skull) { skull.getWorldQuaternion(_q); _fz.set(0, 0, 1).applyQuaternion(_q); return smooth(clamp((_fz.dot(U.keyDir) + 0.05) / 0.4)); }
// k: overall level of the scene light on the face (1 = daylight); cool tint in the shade
export function shadeDecal(face, skull, k = 1, cool = 1) {
  const l = lerp(0.72, 1, faceLit(skull)) * k, sh = l < 0.99 ? 1 : 0;
  face.mat.color.setRGB(l * (1 - 0.05 * sh * cool), l, l * (1 + 0.06 * sh * cool));
}

export function sneaker({ upper = '#F4F1EC', sole = '#DDD7CC', accent = '#D9362F', s = 1, high = false, outline }) {
  const g = new THREE.Group();
  const Um = toonMat({ color: upper }), S = toonMat({ color: sole });
  const so = part(rbox(0.096 * s, 0.03 * s, 0.25 * s, 0.013 * s), S, { outline }); so.position.set(0, -0.05 * s, 0.048 * s); g.add(so);
  const up = part(ellipsoid(0.046 * s, 0.04 * s, 0.118 * s), Um, { outline }); up.position.set(0, -0.018 * s, 0.035 * s); g.add(up);
  const toe = part(ellipsoid(0.044 * s, 0.027 * s, 0.05 * s), S, { outline }); toe.position.set(0, -0.027 * s, 0.128 * s); g.add(toe);
  const col = part(cyl(0.043 * s, 0.045 * s, (high ? 0.085 : 0.045) * s, 16), Um, { outline }); col.position.set(0, (high ? 0.03 : 0.012) * s, -0.02 * s); g.add(col);
  const tab = part(box(0.024 * s, 0.034 * s, 0.01 * s), toonMat({ color: accent }), { outline: false }); tab.position.set(0, 0.0 * s, -0.082 * s); g.add(tab);
  const lace = part(rbox(0.05 * s, 0.012 * s, 0.07 * s, 0.005 * s), toonMat({ color: accent }), { outline: false }); lace.position.set(0, 0.021 * s, 0.045 * s); lace.rotation.x = 0.32; g.add(lace);
  return g;
}

// vertex colours from a function of the vertex position: fn(x, y, z) -> css colour
export function colorize(geo, fn) {
  const pos = geo.getAttribute('position'), col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.set(fn(pos.getX(i), pos.getY(i), pos.getZ(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
