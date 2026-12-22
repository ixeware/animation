// The town outside: a sky with a layer of heaped clouds that can be pushed apart in a ring, some eighty gabled houses along crooked
// lanes, and the long timber wall of the fighting hall that somebody leaves through.
//   const T = makeTown();  scene.add(T.group);  T.update(t, { open: 0..1, wave: metres, breach: 0..1 })
import * as THREE from 'three';
import { cel, hull, rgb, LIGHT, SHADOW_LAYER, smoothNormals, part } from './cel.js';
import { Strokes, edges, taper } from './ink.js';
import { boards, plaster, canvasTex, tint, sliver, blot } from './tex.js';
import { makeFx, boardGeo } from './fx.js';
import { lerp, clamp, DEG, srand, smooth } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TC = { top: '#3E74C4', mid: '#8FC0EC', low: '#FBE9C6', roof: ['#C8603C', '#B5503A', '#D67A46', '#A8483C', '#8E5148'], wall: ['#EBD6AE', '#E2C596', '#EFDFC0', '#DAB68A', '#D3A97E'], beam: '#6B4238', line: '#3C2440', street: '#C9B296' };

export function skyDome({ top = TC.top, mid = TC.mid, low = TC.low, r = 320, h0 = 0.44 } = {}) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 512; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, top); q.addColorStop(0.26, top); q.addColorStop(h0, mid); q.addColorStop(0.5, low); q.addColorStop(1, low); g.fillStyle = q; g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 40), new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main() { gl_FragColor = vec4( texture2D( t, vU ).rgb, 1.0 ); }', side: THREE.BackSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = -10; return m;
}

// merges boxes and prisms with a colour of their own into one mesh
export class Heap {
  constructor() { this.p = []; this.c = []; this.i = []; this.s = new Strokes(); }
  add(g, m, color, w = 1, line = TC.line, deg = 24) { const a = V(), P = g.attributes.position, b = this.p.length / 3, c = rgb(color), I = g.index; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(a.x, a.y, a.z); this.c.push(c.x, c.y, c.z); } if (I) for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); if (w) edges(this.s, g, { m, w, color: line, deg, seed: this.p.length * 0.001, over: 0.03 }); return this; }
  mesh(o = {}) { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const G = new THREE.Group(), m = new THREE.Mesh(g, cel({ color: '#ffffff', vcol: true, at: 0.05, ...o })); m.frustumCulled = false; m.layers.enable(SHADOW_LAYER); G.add(m); G.add(this.s.mesh({ w: o.lw ?? 0.045, min: 0.7, max: 7, fade: 0.9 })); return G; }
}
export const M4 = (x, y, z, ry = 0, s = [1, 1, 1], rx = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V(...s));
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const PRISM = (() => { const g = new THREE.BufferGeometry(), a = [-0.5, 0, 0.5], P = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0, 1, 0.5], [-0.5, 0, -0.5], [0.5, 0, -0.5], [0, 1, -0.5]], T = [[0, 1, 2], [4, 3, 5], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]]; g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(t => t.flatMap(i => P[i])), 3)); return g; })();

function cobble() { return canvasTex(512, 512, (g, w, h) => { const r = srand(6); g.fillStyle = '#8E7770'; g.fillRect(0, 0, w, h); const n = 10, bh = h / n; for (let j = 0; j < n; j++) for (let i = -1; i < 7; i++) { const bw = w / 6, x = i * bw + (j % 2) * bw / 2, y = j * bh; g.fillStyle = tint('#CDB698', 0.9 + 0.2 * r()); g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, bh - 6, 12); g.fill(); g.fillStyle = tint('#E2CDAC', 1); g.globalAlpha = 0.5; g.beginPath(); g.roundRect(x + 8, y + 6, (bw - 16) * (0.3 + 0.5 * r()), 7, 4); g.fill(); g.globalAlpha = 1; } }, { aniso: 8 }); }

// a house: walls with timber, a tiled gable roof, windows, a chimney. x, z, yaw, w, d, h
export function house(H, r, { x, z, yaw = 0, w = 6, d = 8, h = 5.4, rh = 3.2, wall, roof, detail = 1 }) {
  const base = M4(x, 0, z, yaw), at = m => base.clone().multiply(m); H.add(BOX, at(M4(0, h / 2, 0, 0, [w, h, d])), wall, 1.1); H.add(PRISM, at(M4(0, h, 0, 0, [w * 0.99, rh, d * 0.99])), tint(wall, 0.96), 0);
  // the roof: two slabs that stick out
  const sl = Math.atan2(rh, w / 2), L = Math.hypot(rh, w / 2) + 0.55; for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationZ(-s * sl); m.setPosition(s * (w / 4 + 0.12), h + rh / 2 + 0.02, 0); const q = m.multiply(new THREE.Matrix4().makeScale(L, 0.26, d + 1.1)); H.add(BOX, at(q), s > 0 ? roof : tint(roof, 0.94), 1.2); if (detail) for (let i = 1; i < 6; i++) { const u = i / 6 - 0.5, a = V(s * (w / 4 + 0.12) + Math.cos(sl) * u * L, h + rh / 2 - s * 0 - Math.sin(sl) * u * L * 1 + 0.17, 0); if (s < 0) a.x = -(w / 4 + 0.12) - Math.cos(sl) * u * L; const A = a.clone().add(V(0, 0, -(d + 1.1) / 2)).applyMatrix4(base), B = a.clone().add(V(0, 0, (d + 1.1) / 2)).applyMatrix4(base); H.s.add([A, B], { w: 0.7, color: tint(roof, 0.55) }); } }
  if (detail) {
    const wn = (px, py, pz, ry, ww = 0.9, wh = 1.25) => { H.add(BOX, at(M4(px, py, pz, ry, [ww + 0.24, wh + 0.24, 0.12])), TC.beam, 0.9); H.add(BOX, at(M4(px + Math.sin(ry) * 0.05, py, pz + Math.cos(ry) * 0.05, ry, [ww, wh, 0.1])), r() < 0.35 ? '#FFE7A6' : '#5B7090', 0.7); };
    for (const s of [-1, 1]) { const n = Math.max(1, Math.floor(d / 2.6)); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) wn(s * (w / 2 + 0.02), h * (0.3 + 0.42 * k), (i - (n - 1) / 2) * 2.5, s * Math.PI / 2); for (const zz of [-1, 1]) wn(s * w * 0.24, h * 0.72, zz * (d / 2 + 0.02), zz > 0 ? 0 : Math.PI); }
    for (const zz of [-1, 1]) { H.add(BOX, at(M4(0, h, zz * (d / 2 + 0.03), 0, [w, 0.22, 0.14])), TC.beam, 0.9); H.add(BOX, at(M4(0, h * 0.5, zz * (d / 2 + 0.03), 0, [w, 0.18, 0.12])), TC.beam, 0.8); H.add(BOX, at(M4(0, h / 2, zz * (d / 2 + 0.03), 0, [0.2, h, 0.12])), TC.beam, 0.8); wn(0, h + rh * 0.36, zz * (d / 2 + 0.01), zz > 0 ? 0 : Math.PI, 0.7, 0.9); }
  }
  H.add(BOX, at(M4(w * 0.2, h + rh * 0.95, d * 0.2, 0, [0.7, 1.7, 0.7])), '#B78668', 1); H.add(BOX, at(M4(w * 0.2, h + rh * 0.95 + 0.9, d * 0.2, 0, [0.9, 0.2, 0.9])), '#8E5F52', 0.9);
}

export function makeTown({ seed = 5, clouds = true, near = true } = {}) {
  const G = new THREE.Group(), T = { group: G }, r = srand(seed), sky = skyDome(); G.add(sky); T.sky = sky;
  const ground = part(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), cel({ color: '#ffffff', map: cobble(), mapT: [140, 140, 0, 0] })); G.add(ground); T.ground = ground;
  const H = new Heap(), spots = []; T.spots = spots;
  // lanes run away from the hall's wall, which stands at z = 0 and looks to +z
  for (let row = 0; row < 7; row++) for (let k = -7; k <= 7; k++) { const z = 15 + row * 15 + (r() - 0.5) * 3, x = k * 11.5 + (row % 2 ? 5 : 0) + (r() - 0.5) * 3; if (Math.abs(x) < 5.4 + row * 0.4 && row < 6) continue; const w = lerp(5.4, 7.6, r()), h = lerp(4.6, 7.4, r()); spots.push({ x, z, h: h + 3 }); house(H, r, { x, z, yaw: (r() < 0.55 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.24, w, d: lerp(7, 9.5, r()), h, rh: lerp(2.6, 4, r()), wall: TC.wall[Math.floor(r() * 5)], roof: TC.roof[Math.floor(r() * 5)], detail: row < 5 ? 1 : 0 }); }
  G.add(T.houses = H.mesh({ lw: 0.05 })); T.far = T.houses.clone(); T.far.rotation.y = Math.PI; T.far.position.z = -9; G.add(T.far);      // the same streets behind the hall
  // hills at the horizon
  for (let i = 0; i < 16; i++) { const a = lerp(-1.25, 1.25, i / 15), m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), cel({ color: ['#86AD94', '#9ABB9E', '#74A08F'][i % 3], shadow: 0, at: -0.2 })); m.position.set(Math.sin(a) * 230, -8, Math.cos(a) * 230); m.scale.set(46 + 30 * r(), 24 + 20 * r(), 30); m.rotation.y = a; m.frustumCulled = false; G.add(m); }

  // the hall's long wall: timber below, plaster and windows above, a wide roof
  const F = new THREE.Group(); G.add(F); T.wall = F; const tV = boards(1024, 1024, { n: 8, base: '#9A6843', warm: '#AE7850', cool: '#845640', line: '#4A2B30', seed: 21, joints: [0.4], grain: 20, light: 0.1, scratch: 14 }), tW = plaster(1024, 1024, { base: '#F0DFBB', straw: 800 }), S = new Strokes(), bx = (w, h, d, x, y, z, c = '#6F4537', e = 1) => { const g = new THREE.BoxGeometry(w, h, d), m = part(g, cel({ color: c })); m.position.set(x, y, z); m.updateMatrix(); F.add(m); if (e) edges(S, g, { m: m.matrix, w: e, color: TC.line, seed: x * 3 + y }); return m; };
  const LW = 34, low = part(new THREE.PlaneGeometry(LW, 3.4), cel({ color: '#ffffff', map: tV, mapT: [LW / 5, 0.8, 0, 0] })); low.position.y = 1.7; const up = part(new THREE.PlaneGeometry(LW, 3.6), cel({ color: '#ffffff', map: tW, mapT: [LW / 5, 0.7, 0, 0] })); up.position.y = 5.2; F.add(low, up);
  for (let i = 0; i <= 10; i++) bx(0.36, 7, 0.22, (i - 5) * 3.4, 3.5, 0.08); for (const [y, h] of [[0.2, 0.4], [3.42, 0.34], [6.9, 0.36]]) bx(LW, h, 0.3, 0, y, 0.1); for (let i = 0; i < 10; i++) if (i !== 4 && i !== 5) { const x = (i - 4.5) * 3.4; bx(1.7, 2.1, 0.1, x, 5.15, 0.05, '#FFF0C4'); for (let k = 1; k < 4; k++) bx(0.07, 2.1, 0.08, x - 0.85 + k * 0.425, 5.15, 0.12, '#5B3C32', 0); for (let k = 1; k < 4; k++) bx(1.7, 0.07, 0.08, x, 4.1 + k * 0.525, 0.12, '#5B3C32', 0); bx(2, 0.18, 0.34, x, 4.02, 0.14); }
  const rf = bx(LW + 3, 0.3, 7, 0, 8.3, -2.2, '#B5553C', 0); rf.rotation.x = 0.42; rf.updateMatrix(); for (let i = 0; i < 9; i++) { const z = lerp(3.3, -3.3, i / 8); S.add([V(-LW / 2 - 1.5, 0.16, z).applyMatrix4(rf.matrix), V(LW / 2 + 1.5, 0.16, z).applyMatrix4(rf.matrix)], { w: 1.2, color: '#6A2C30' }); } F.add(S.mesh({ w: 0.03, min: 0.8, max: 8, fade: 0.8 }));
  T.breach = makeBreach({ r: 1.45, seed: 8, inside: '#57303A', rim: '#2B1420', box: [-2.3, 2.3, -3, 1.66] }); T.hole = V(1.7, 5.15, 0); T.breach.position.set(1.7, 5.15, 0.06); F.add(T.breach);

  // clouds: a deck of heaps; open pushes them away from a point
  const X = clouds ? makeFx({ puffs: 1500, shards: 2, rings: 2 }) : null; if (X) G.add(X.group); const deck = []; { const q = srand(seed + 9); for (let i = 0; i < 150; i++) { const a = q() * 6.283, d = 14 + Math.sqrt(q()) * 190; deck.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: 78 + (q() - 0.5) * 14, r: lerp(7, 17, q()), yaw: q() * 6.28 }); } }
  T.center = V(0, 0, 60); T.update = (t, { open = 0, ring = 60, breach = 0, rim = 0 } = {}) => {
    T.breach.userData.set(breach); if (!X) return T; X.begin(); for (const c of deck) { const dx = c.x, dz = c.z, d = Math.hypot(dx, dz), k = open * ring * Math.exp(-Math.pow(Math.max(0, d - 8) / (ring * 1.1), 2)), m = d + k, u = m / d, sq = 1 + 0.5 * open * Math.exp(-Math.pow((m - ring) / 26, 2)); const tame = rim ? lerp(1, Math.min(1, 0.3 + Math.max(0, m - ring * open) / 46), rim) : 1; X.cloud(T.center.x + dx * u + t * 0.6 * (1 - rim), c.y + (sq - 1) * 7 * tame, T.center.z + dz * u, c.r * sq * tame, 'cloud', c.yaw, 1, 7, 0.1); }
    // the rim of the hole: a roll of cloud all the way round
    if (rim) { const q = srand(seed + 31), R = ring * open; for (let i = 0; i < 58; i++) { const a = (i + 0.7 * q()) / 58 * 6.283 + t * 0.012, e = lerp(-1, 1, q()), z = lerp(5.4, 9.2, q()) * rim; X.cloud(T.center.x + Math.cos(a) * (R + 5 + e * 2.4), 72 + e * 1.6 + 2 * Math.sin(a * 5 + t), T.center.z + Math.sin(a) * (R + 5 + e * 2.4), z, 'cloud', a * 3, 0.9, 7, 0.1); } }
    X.end(); return T; };
  return T.update(0);
}

// what is seen through a hole: a picture taken from its middle, looked up by the direction of the eye, so that it slides behind the torn edge
function through(inside) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uIn: { value: rgb(inside) }, uPic: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSee: { value: new THREE.Vector4(1, 1, 0, 0) }, uMode: LIGHT.uMode },
    vertexShader: 'varying vec3 vL; varying vec2 vP; void main() { vP = position.xy; vec4 w = modelMatrix * vec4( position, 1.0 ); vL = transpose( mat3( modelMatrix ) ) * ( w.xyz - cameraPosition ); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform vec3 uIn; uniform sampler2D uPic; uniform vec3 uTint; uniform vec4 uSee; uniform vec4 uMode; varying vec3 vL; varying vec2 vP;      // uSee: half the width and the height of the picture (at 1 m, or in metres when it hangs in a room), how much of it is seen, how deep the room is (0: far away)
      void main() { vec3 c = uIn; if ( uSee.z > 0.0 ) c = mix( c, texture2D( uPic, clamp( 0.5 + 0.5 * ( uSee.w > 0.0 ? vP + vL.xy / max( -vL.z, 1e-3 ) * uSee.w : vL.xy / max( -vL.z, 1e-3 ) ) / uSee.xy, 0.002, 0.998 ) ).rgb * uTint, uSee.z );
        if ( uMode.x > 1.5 ) c = vec3( 0.08, 0.06, 0.13 ); else if ( uMode.x > 0.5 ) c = vec3( 0.97 ); gl_FragColor = vec4( c, 1.0 ); }` });
}
// a hole somebody made in a wall: bright (or dark) torn middle, broken boards round it. box [x0, x1, y0, y1]: where its cracks end. set(k); look(canvas, { fov, tint, k }): the picture behind it, far away; with { depth, half } it hangs in a room, so many metres behind the hole, half: half its height in metres
// the grain of a broken plank: a few long strokes from its torn ends inwards, on both faces (boards lie in x, their thickness is y)
function grain(q, len, g) {
  g.computeBoundingBox(); const S = new Strokes(), w = g.boundingBox.max.z - g.boundingBox.min.z, y = g.boundingBox.max.y + 0.002;
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const e = j % 2 ? 1 : -1, z = ((j + 0.25 + 0.5 * q()) / 4 - 0.5) * 0.82 * w, L = len * lerp(0.2, 0.62, q()), x = e * len * lerp(0.34, 0.47, q()); S.add([0, 1, 2, 3, 4].map(k => [x - e * L * k / 4, s * y, z + (k ? (q() - 0.5) * 0.07 * w : 0)]), { color: '#3A2026', press: taper(0.1, 0.75, 0.12) }); }
  return S.mesh({ w: 0.012, min: 0.7, max: 7, bias: [0.001, 0.002] });
}
export function makeBreach({ r = 1.4, seed = 4, inside = '#FFF6DA', rim = '#3A2029', color = '#A8744C', shade = '#5F3B3E', n = 18, out = 1, box = null } = {}) {
  const G = new THREE.Group(), q = srand(seed), shp = (R, m, k) => { const p = [0, 0, 0], id = []; for (let i = 0; i < m; i++) { const a = (i + 0.7 * q()) / m * 6.2832, d = R * (i % 3 === 1 ? k * (0.86 + 0.3 * q()) : 0.84 + 0.3 * q()); p.push(Math.cos(a) * d * 0.92, Math.sin(a) * d * 1.08, 0); id.push(0, 1 + i, 1 + (i + 1) % m); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const a = new THREE.Mesh(shp(r * 1.12, 30, 0.8), cel({ color: rim, flat: true, side: THREE.DoubleSide, bias: -4 })), b = new THREE.Mesh(shp(r, 26, 0.8), through(inside)); b.material.polygonOffset = true; b.material.polygonOffsetFactor = b.material.polygonOffsetUnits = -6; a.position.z = 0.02; b.position.z = 0.035; a.renderOrder = 1; b.renderOrder = 1; G.add(a, b); T_(G, { a, b });
  const mat = cel({ color, shade, at: 0.06 }), P = []; for (let i = 0; i < n; i++) { const an = (i + 0.6 * q()) / n * 6.2832, len = r * lerp(0.3, 0.72, q()), g = boardGeo(seed * 17 + i, { len, w: r * lerp(0.13, 0.24, q()), t: 0.07 }), m = new THREE.Mesh(g, mat); m.layers.enable(SHADOW_LAYER); hull(m, { w: 0.015, min: 1.6, max: 11, color: '#2A1620', smooth: true }); m.add(grain(q, len, g)); G.add(m); P.push({ m, an, d: r * lerp(0.96, 1.16, q()), tilt: lerp(0.35, 1.15, q()) * out, roll: (q() - 0.5) * 0.9 }); }
  const S = new Strokes(); for (let i = 0; i < 13; i++) { let an = (i + q()) / 13 * 6.2832, x = Math.cos(an) * r * 1.05, y = Math.sin(an) * r * 1.1; const pts = [[x, y, 0.05]]; for (let k = 0; k < 4; k++) { an += (q() - 0.5) * 0.9; const s = r * lerp(0.12, 0.3, q()); const nx = x + Math.cos(an) * s, ny = y + Math.sin(an) * s; if (box) { const f = Math.min(1, nx > box[1] ? (box[1] - x) / (nx - x) : 1, nx < box[0] ? (box[0] - x) / (nx - x) : 1, ny > box[3] ? (box[3] - y) / (ny - y) : 1, ny < box[2] ? (box[2] - y) / (ny - y) : 1); if (f < 1) { if (f > 0.15) pts.push([x + (nx - x) * f, y + (ny - y) * f, 0.05]); break; } } x = nx; y = ny; pts.push([x, y, 0.05]); } if (pts.length > 1) S.add(pts, { w: 1, color: '#2A1620', press: taper(0.2, 0.9, 0.03) }); } const cr = S.mesh({ w: 0.05 * r, min: 0.8, max: 30, bias: [0.003, 0.006] }); G.add(cr);
  G.userData.look = (cv, { fov = 90, tint = '#ffffff', k = 1, depth = 0, half = 2 } = {}) => { const t = new THREE.CanvasTexture(cv), U = b.material.uniforms, h = depth ? half : Math.tan(fov * DEG / 2); t.colorSpace = THREE.NoColorSpace; U.uPic.value = t; rgb(tint, U.uTint.value); U.uSee.value.set(h * cv.width / cv.height, h, k, depth); return G; };
  G.userData.set = k => { G.visible = k > 0.001; const u = smooth(clamp(k)); a.scale.setScalar(u); b.scale.setScalar(u); cr.material.uniforms.uGrow.value.set(-1, u * 1.02); for (const p of P) { p.m.position.set(Math.cos(p.an) * p.d * u * 0.92, Math.sin(p.an) * p.d * u * 1.08, 0.06); p.m.rotation.set(0, 0, 0); p.m.rotateZ(p.an); p.m.rotateY(-p.tilt * u); p.m.rotateX(Math.PI / 2 + p.roll); p.m.scale.setScalar(0.3 + 0.7 * u); } return G; };
  return G.userData.set(1);
}
function T_(G, o) { Object.assign(G.userData, o); }
