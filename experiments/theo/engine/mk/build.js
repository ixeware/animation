// A small kit for sets: boxes, tubes, turned shapes and boards with ink on their edges, all in one group; textures of tiles; lamps, halos, pools of light.
//   const B = builder(group, { line: '#3A2440' });  B.box(w, h, d, x, y, z, mat, { rot, e, hull });  B.done()   one mesh of strokes for the whole group
import * as THREE from 'three';
import { cel, hull, hullMat, rgb, smoothNormals, SHADOW_LAYER } from './cel.js';
import { Strokes, edges, taper } from './ink.js';
import { canvasTex, tint, mixh, sliver, blot } from './tex.js';
import { clamp, lerp, DEG, srand } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const mat = (color, shade, o = {}) => cel({ color, shade, at: 0.06, shadow: 1, ...o });
export function builder(G, { line = '#3A2440', lw = 0.016, min = 1.0, max = 9, fade = 0.8, split = 1.4 } = {}) {
  const S = new Strokes(), rel = q => { const m = new THREE.Matrix4(); let o = q; while (o && o !== G) { o.updateMatrix(); m.premultiply(o.matrix); o = o.parent; } return m; };
  const B = { G, S, rel,
    // e: weight of the ink on its edges (0: none), hull: width of a contour in metres, sh: does it throw a shadow
    add(geo, m, { at = [0, 0, 0], rot = null, scale = null, e = 1, col = line, sh = true, hull: hw = 0, hmax = 12, par = G, deg = 24, cull = true, order = null } = {}) { const q = new THREE.Mesh(geo, m); q.position.set(...at); if (rot) q.rotation.set(...rot.map(x => x * DEG)); if (scale) q.scale.set(...scale); if (sh) q.layers.enable(SHADOW_LAYER); q.frustumCulled = cull; par.add(q); if (order !== null) q.renderOrder = order; if (e) edges(S, geo, { m: rel(q), w: e, color: col, seed: S.idx.length * 0.13, split, deg }); if (hw) { smoothNormals(geo); hull(q, { w: hw, min: 1.2, max: hmax, color: col, smooth: true }); } return q; },
    box(w, h, d, x, y, z, m, o = {}) { return B.add(new THREE.BoxGeometry(w, h, d), m, { at: [x, y, z], ...o }); },
    cyl(r0, r1, h, x, y, z, m, { n = 22, ...o } = {}) { return B.add(new THREE.CylinderGeometry(r1, r0, h, n), m, { at: [x, y, z], e: 0, hull: 0.01, ...o }); },
    plane(w, h, x, y, z, m, o = {}) { return B.add(new THREE.PlaneGeometry(w, h), m, { at: [x, y, z], e: 0, sh: false, ...o }); },
    lathe(pts, x, y, z, m, { n = 28, ...o } = {}) { return B.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), m, { at: [x, y, z], e: 0, hull: 0.01, ...o }); },
    tube(pts, r, m, { n = 40, k = 8, closed = false, ...o } = {}) { return B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, k, closed), m, { e: 0, hull: 0.008, ...o }); },
    line(pts, w = 1, col = line, press = taper(0.05, 0.05, 0.6)) { S.add(pts.map(p => (p.isVector3 ? p : V(...p))), { w, color: col, press }); return B; },
    done(o = {}) { if (!S.idx.length) return null; const m = S.mesh({ w: lw, min, max, fade, ...o }); m.frustumCulled = false; G.add(m); B.lines = m; return m; } };
  return B;
}

// glazed tiles: nx * ny of them; col(i, j, r) -> colour. chips: broken corners, shine: slanted patches of light
export function tiles(w, h, { nx = 4, ny = 4, col, grout = '#6A5A6A', gap = 5, seed = 1, vary = 0.05, shine = 0.3, chips = 0.05, dirt = 6, edge = 0.5 } = {}) {
  return canvasTex(w, h, g => { const r = srand(seed), tw = w / nx, th = h / ny; g.fillStyle = grout; g.fillRect(0, 0, w, h);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = tint(col(i, j, r), 1 + (r() - 0.5) * 2 * vary), x = i * tw + gap / 2, y = j * th + gap / 2, W = tw - gap, HH = th - gap; g.save(); g.beginPath(); g.rect(x, y, W, HH); g.clip(); g.fillStyle = c; g.fillRect(x, y, W, HH); g.fillStyle = tint(c, 1.1); g.globalAlpha = edge; g.fillRect(x, y, W, Math.max(2, gap * 0.6)); g.fillRect(x, y, Math.max(2, gap * 0.6), HH); g.fillStyle = tint(c, 0.86); g.fillRect(x, y + HH - Math.max(2, gap * 0.6), W, Math.max(2, gap * 0.6)); g.globalAlpha = 1;
      if (r() < shine) { g.fillStyle = '#FFFFFF'; g.globalAlpha = 0.2 + 0.16 * r(); const a = x + W * (0.1 + 0.5 * r()), b = W * (0.1 + 0.16 * r()); g.beginPath(); g.moveTo(a, y); g.lineTo(a + b, y); g.lineTo(a + b - W * 0.4, y + HH); g.lineTo(a - W * 0.4, y + HH); g.fill(); g.globalAlpha = 1; }
      if (r() < chips) { g.fillStyle = tint(c, 0.7); const s = W * (0.08 + 0.12 * r()), q = r() < 0.5; g.beginPath(); g.moveTo(q ? x : x + W, y); g.lineTo(q ? x + s : x + W - s, y); g.lineTo(q ? x : x + W, y + s * 1.2); g.fill(); } if (r() < chips) { g.strokeStyle = tint(c, 0.6); g.lineWidth = 2; g.beginPath(); let a = x + W * r(), b = y; g.moveTo(a, b); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * W * 0.4; b += HH * 0.26; g.lineTo(a, b); } g.stroke(); } g.restore(); }
    g.fillStyle = grout; g.globalAlpha = 0.1; for (let i = 0; i < dirt; i++) blot(g, r, r() * w, r() * h, w * 0.05, h * 0.04, 6); g.globalAlpha = 1; });
}
const soft = (() => { let t; return () => (t ||= canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,0.45)'); q.addColorStop(0.6, 'rgba(255,255,255,0.11)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, { aniso: 1 })); })();
const lin = c => { const v = rgb(c); return new THREE.Color().setRGB(v.x, v.y, v.z, THREE.LinearSRGBColorSpace); }, raw = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', ''); }; m.toneMapped = false; return m; };
// a halo round a lamp; set .material.opacity
export function halo(color = '#FFD78A', size = 1, a = 0.6) { const s = new THREE.Sprite(raw(new THREE.SpriteMaterial({ map: soft(), color: lin(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: a }))); s.scale.setScalar(size); s.renderOrder = 7; s.frustumCulled = false; return s; }
// light that lies on a floor or a wall: a soft oval (or a hard polygon pts [[x, z], ...])
export function pool(color = '#FFC46A', rx = 1, rz = 1, a = 0.4, pts = null) { let g; if (pts) { g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p[0], 0, p[1]]), 3)); g.setIndex(Array.from({ length: pts.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat()); } else g = new THREE.PlaneGeometry(2 * rx, 2 * rz).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, raw(new THREE.MeshBasicMaterial({ map: pts ? null : soft(), color: lin(color), transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); m.renderOrder = 2; m.frustumCulled = false; return m; }
// flat paint without light: glass with letters, a painted view outside a window, a screen
export function paint(map, { a = 1, side = THREE.FrontSide, color = '#FFFFFF', write = a >= 1, add = false } = {}) { return raw(new THREE.MeshBasicMaterial({ map, color: lin(color), transparent: a < 1 || !write, opacity: a, side, depthWrite: write, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); }
export { edges, taper, Strokes, canvasTex, tint, mixh, sliver, blot };
