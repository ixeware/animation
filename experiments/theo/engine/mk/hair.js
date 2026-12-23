// Hair and beards as chunky flat shells with their own outline and a few pen ticks. A shell is laid over the head from a polar
// grid round the skull (az: 0 front, +90 his left, 180 back; el: degrees above the level of the brows) and is bound to the
// skin under it, so a beard goes with the jaw.
//   const K = new Hair(face, { color: '#2B2430', hi: '#4A4258' });
//   K.cap({ line: [[0, 34], [48, 26], [62, 6], [80, -8], [96, 14], [130, -22], [180, -34]], t: 0.012 });  K.flatTop({...})
//   K.bun({ at: [az, el], r: 0.03 });  K.petals([...]);  K.moustache({...});  K.beard({...});  K.done()
import * as THREE from 'three';
import { cel, hull, rgb, SHADOW_LAYER, mulc, hexOf } from './cel.js';
import { Layer, curve2 } from './skin.js';
import { taper, inkMat, Strokes } from './ink.js';
import { clamp, lerp, DEG, srand } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// a height for every direction: a soft line through the given places, no corners between them
const knots = (k, x) => { const n = k.length; if (x <= k[0][0]) return k[0][1]; if (x >= k[n - 1][0]) return k[n - 1][1]; let i = 1; while (x > k[i][0]) i++; const S = j => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0] || 1), m = j => { if (j <= 0) return 0; if (j >= n - 1) return 0; const a = S(j - 1), b = S(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = k[i][0] - k[i - 1][0] || 1, u = (x - k[i - 1][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * k[i - 1][1] + (u3 - 2 * u2 + u) * h * m(i - 1) + (3 * u2 - 2 * u3) * k[i][1] + (u3 - u2) * h * m(i); };

export class Hair {
  constructor(face, o = {}) {
    this.f = face; this.h = face.h; this.k = face.k; this.o = { color: '#2B2430', shade: null, ink: '#0E0B12', w: 0.0034, at: 0.12, ...o }; this.r = srand(o.seed ?? 7); const S = face.S, B = S.box, L = face.L;
    this.top = B[3]; const zb = S.back(0.0002, L.ey + 0.02 * this.k); this.zb = zb ? zb.p.z : B[4]; this.C = V(0, L.ey + 0.012 * this.k, (this.zb + L.tip.p.z) / 2 - 0.012 * this.k);      // the middle of the skull
    this.mat = cel({ color: this.o.color, shade: this.o.shade || hexOf(mulc(this.o.color, '#8C84B0')), at: this.o.at, side: THREE.DoubleSide }); this.hmat = { w: this.o.w, min: 1.5, max: 16, color: this.o.ink };
    this.L = new Layer(this.h, 'skin', { surf: S, ink: { w: 0.001 * this.k, min: 0.6, max: 60, fade: 0.8 } }); this.shells = [];
  }
  dir(az, el) { const a = az * DEG, e = el * DEG; return V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }
  // the skin under a direction from the middle of the skull
  hit(az, el) { const d = this.dir(az, el), key = az.toFixed(1) + '_' + el.toFixed(1), c = (this.cache ||= new Map()); if (c.has(key)) return c.get(key); const h = this.f.S.ray(this.C.clone().addScaledVector(d, 0.32 * this.k), d.clone().negate()); c.set(key, h); return h; }

  // rows of { h: hit, p: place in the rest frame } -> a closed-looking shell: skirts along its open edges go down into the skin
  shell(rows, { loop = false, mat = this.mat, outline = true, name = 'hair' } = {}) {
    const m = rows[0].length, n = rows.length, H = [], off = [], idx = [], id = (r, c) => r * m + (loop ? (c + m) % m : c); for (const row of rows) for (const q of row) { H.push(q.h); off.push(q.p.clone().sub(q.h.p)); }
    const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c), M = loop ? m : m - 1; for (let r = 0; r < n - 1; r++) for (let c = 0; c < M; c++) quad(id(r, c), id(r, c + 1), id(r + 1, c), id(r + 1, c + 1));
    const g = this.h.meshes.skin.geometry, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array, BI = [], BW = []; for (const h of H) { let q = 0; for (let e = 1; e < h.i.length; e++) if (h.w[e] > h.w[q]) q = e; const v = h.i[q]; for (let e = 0; e < 4; e++) { BI.push(bi[v * 4 + e]); BW.push(bw[v * 4 + e] / 255); } }
    const G = new THREE.BufferGeometry(), N = H.length; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); G.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(N).fill(1), 1)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(BI, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(BW, 4)); G.setIndex(idx);
    const me = new THREE.SkinnedMesh(G, mat), P0 = this.f.S.pos, sh = { H, off, me, follow: () => { const P = this.h.meshes.skin.geometry.attributes.position.array, X = G.attributes.position.array; for (let i = 0; i < N; i++) { const h = H[i]; let x = off[i].x, y = off[i].y, z = off[i].z; for (let q = 0; q < h.i.length; q++) { const j = h.i[q] * 3, w = h.w[q]; x += P[j] * w; y += P[j + 1] * w; z += P[j + 2] * w; } X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; } G.attributes.position.needsUpdate = true; } };
    sh.follow(); G.computeVertexNormals(); if (loop || true) { G.setAttribute('aSN', G.attributes.normal.clone()); }
    me.bind(this.h.skeleton, new THREE.Matrix4()); me.frustumCulled = false; me.layers.enable(SHADOW_LAYER); this.h.root.add(me); if (outline) hull(me, { ...this.hmat, smooth: true }); this.shells.push(sh); sh.part = 'skin'; (this.h.layers ||= []).push(sh); return sh;
  }

  // a cap of hair. line: the hairline (az, el), mirrored; t: thickness (m) or (az, el, v) => m; top: { y } cuts it flat; jag: teeth along the hairline
  cap({ line, t = 0.012, crown = null, n = 72, rows = 13, jag = 0, jagN = 26, shape = null, lift = 0.7, ticks = 26, tickC = null, tickW = 0.9, outlineW = 0, mat = this.mat, outline = true, even = 3, combed = 0, combC = null, combW = 1 } = {}) {
    const k = this.k, R = [], tk = typeof t === 'function' ? t : () => t; const el0 = az => { const a = Math.abs(((az + 540) % 360) - 180); return knots(line, a) + (jag ? jag * (Math.abs(((az / 360 * jagN) % 1 + 1) % 1 - 0.5) * 2 - 0.5) : 0); };
    for (let r = -1; r <= rows; r++) {
      const v = Math.max(0, r) / rows, row = []; for (let c = 0; c < n; c++) {
        const az = c / n * 360 - 180, e0 = el0(az), el = Math.min(89.5, lerp(e0, 90, Math.pow(v, 0.85))), h = this.hit(az, el); if (!h) { row.push(row[row.length - 1] || { h: this.hit(0, 60), p: V() }); continue; }
        const d = this.dir(az, el), th = r < 0 ? -0.0015 * k : tk(az, el, v) * k * (r === 0 ? lift : 1), p = h.p.clone().addScaledVector(d, th); row.push({ h, p: shape && r >= 0 ? shape(p, d, az, el, v) : p });
      }
      R.push(row);
    }
    // the scalp is made of flat pieces: the hair over it is not
    if (!shape) for (let it = 0; it < even; it++) { const Q = R.map(row => row.map(q => q.p.clone())); for (let r = 1; r < R.length - 1; r++) for (let c = 0; c < n; c++) { const p = Q[r][(c + 1) % n].clone().add(Q[r][(c + n - 1) % n]); if (r > 1) p.add(Q[r - 1][c]).add(Q[r + 1][c]).multiplyScalar(0.25); else p.multiplyScalar(0.5); if (r > 1 || !jag) R[r][c].p.copy(Q[r][c]).lerp(p, 0.6); } }
    this.shell(R, { loop: true, mat, outline });
    // combed back: long lines from the hairline up
    for (let i = 0; i < combed; i++) { const c = Math.floor((i + 0.2 + 0.6 * this.r()) / combed * n) % n, r0 = this.r() < 0.6 ? 1 : 1 + Math.floor(this.r() * rows * 0.45), r1 = Math.min(rows - 1, r0 + 3 + Math.floor(this.r() * (rows * 0.75))), q = []; for (let r = r0; r <= r1; r++) q.push(R[r][c]); if (q.length > 2) this.pen(q, { w: combW * (0.6 + 0.8 * this.r()), color: combC || this.o.ink, press: taper(0.25, 0.6, 0.05) }); }
    // the hairline once more as a pen line, ticks that grow from it
    if (outlineW) { const e = []; for (let c = 0; c <= n; c++) e.push(R[1][c % n]); this.pen(e.map(q => q), { w: outlineW }); }
    for (let i = 0; i < ticks; i++) { const c = Math.floor(this.r() * n), r0 = 1 + Math.floor(this.r() * (rows * 0.55)), l = 2 + Math.floor(this.r() * 3), q = []; for (let j = 0; j <= l; j++) q.push(R[Math.min(rows, r0 + j)][c]); this.pen(q, { w: tickW * (0.6 + 0.8 * this.r()), color: tickC || (i % 3 ? this.o.ink : this.o.hi || this.o.ink), press: taper(0.4, 0.6, 0.05) }); }
    return (this.last = R);
  }
  // a shaved side: the scalp in another tone up to a clean line with a thin border
  stubble({ line, color = '#7A5A58', shade = null, w = 1.2, ticks = 0, tickC = null } = {}) { const mat = cel({ color, shade: shade || hexOf(mulc(color, '#A08CB8')), at: this.o.at, side: THREE.DoubleSide, bias: -3 }); return this.cap({ line, t: 0.0026, lift: 1, mat, outline: false, outlineW: w, ticks, tickC, even: 0 }); }      // (even: 0: smoothing would sink so thin a layer into the scalp)
  // a stroke over points of a shell
  pen(q, { w = 1, color = this.o.ink, press = null, lift = 0.0006 } = {}) { const H = q.map(x => x.h), off = q.map(x => { const o = x.p.clone().sub(x.h.p); o.addScaledVector(o.clone().normalize(), lift * this.k); return o.toArray(); }); this.L.line(H, { w, color, press, off }); return this; }
  // flat on top, square sides (a block of hair), its upper edge cut in notches
  flatTop({ line, h = 0.03, side = 0.007, notch = 0.003, front = 0.004, ...o } = {}) {
    const k = this.k, T0 = this.top + h * k, C = this.C, B = this.f.S.box, zF = this.hit(0, 62), zf = (zF ? zF.p.z : B[5]) + front * k, zr = this.zb - side * k; let sx = 0; for (let y = 20; y < 50; y += 6) { const q = this.hit(90, y); if (q) sx = Math.max(sx, Math.abs(q.p.x)); } sx += side * k * 0.6;
    this.cap({ line, rows: 17, ...o, t: (az, el, v) => (v < 0.14 ? lerp(0.003, side, v / 0.14) : lerp(side, 0.075, clamp((v - 0.2) / 0.45))), shape: (p, d, az, el, v) => {
      const q = p.clone(), nt = notch * k * (Math.abs(((az / 13) % 1 + 1) % 1 - 0.5) * 2 - 0.5), T = T0 + nt - 0.12 * Math.max(0, C.z - q.z) * 0.5; const box = (ax, lo, hi) => { const x = q[ax]; if (x > hi || x < lo) { const w = x > hi ? hi : lo, s = (w - C[ax]) / (x - C[ax]); q.sub(C).multiplyScalar(s).add(C); } };
      box('y', -1e9, T); box('x', -sx, sx); box('z', zr, zf); return q; } }); return this;
  }
  // loose lumps: { at: [az, el] | p: [x, y, z], r: [rx, ry, rz], rot: [x, y, z] deg, color }
  petals(list) {
    const k = this.k, H = this.h.rig.H[this.h.rig.i.head], grp = new THREE.Group(); grp.position.copy(H).negate();
    for (const p of list) {
      const g = new THREE.SphereGeometry(1, p.seg?.[0] ?? 12, p.seg?.[1] ?? 9); g.scale(p.r[0] * k, p.r[1] * k, p.r[2] * k); if (p.taper) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = clamp((a.getY(i) / (p.r[1] * k) + 1) / 2), s = lerp(1, 1 - p.taper, u); a.setX(i, a.getX(i) * s); a.setZ(i, a.getZ(i) * s); } } g.computeVertexNormals();
      const m = new THREE.Mesh(g, p.color ? cel({ color: p.color, shade: hexOf(mulc(p.color, '#8C84B0')), at: this.o.at }) : this.mat); let c; if (p.at) { const h = this.hit(...p.at), d = this.dir(...p.at); c = h.p.clone().addScaledVector(d, (p.out ?? 0) * k); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); if (p.lean) m.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.lean.map(x => x * DEG)))); } else c = V(...p.p).multiplyScalar(k); m.position.copy(c); if (p.rot) m.rotation.set(...p.rot.map(x => x * DEG));
      m.layers.enable(SHADOW_LAYER); m.frustumCulled = false; hull(m, this.hmat); grp.add(m);
    }
    this.h.attach('head', grp); return grp;
  }
  // moustache: a thick curved lump on the upper lip, its ends as far down and out as wished. In front of the mouth all of it is bound to the upper lip:
  // hair that hangs below the line of the lips must not go down with the jaw, else the shell is torn open in the middle
  moustache({ w = 1.35, h = 7.5, t = 7, drop = 9, curl = 0, y = 0, color = null } = {}) {
    const f = this.f, L = f.L, mm = 0.001 * this.k, S = f.S, n = 22, rows = 6, R = [], X = L.mw * w, yt = L.nbase.p.y - 1.0 * mm + y * mm;
    for (let r = -1; r <= rows + 1; r++) { const row = [], v = clamp(r / rows); for (let c = 0; c <= n; c++) { const u = c / n * 2 - 1, a = Math.abs(u), cx = u * X, top = yt - drop * mm * Math.pow(a, 1.9) + curl * mm * Math.pow(a, 5), hh = h * mm * (1 - 0.12 * Math.exp(-Math.pow(u / 0.12, 2))) * Math.pow(1 - Math.pow(a, 3.2), 0.62) + 1.0 * mm, yy = top + 1.2 * mm - hh * v, k = clamp((1.3 - Math.abs(cx) / L.mw) / 0.3), yh = lerp(yy, Math.max(yy, L.my + 1.6 * mm), k), q = S.front(cx, yh) || S.front(cx * 0.96, yh); if (!q) { row.push(row[row.length - 1]); continue; } const bulge = Math.sin(Math.PI * clamp(v * 0.86 + 0.1)) * (1 - 0.35 * a * a); row.push({ h: q, p: q.p.clone().setY(q.p.y + yy - yh).add(V(0, 0, 1).multiplyScalar(r < 0 || r > rows ? -1.5 * mm : (1.2 + t * bulge) * mm)) }); } R.push(row); }
    const mat = color ? cel({ color, shade: hexOf(mulc(color, '#8C84B0')), at: this.o.at, side: THREE.DoubleSide }) : this.mat; this.shell(R, { mat });
    // a few hairs, combed from the middle outwards; evenly spaced strokes that reach the edge would look like a seam
    for (let i = 0; i < 9; i++) { const u = ((i + 0.15 + 0.7 * this.r()) / 9) * 2 - 1, s = Math.sign(u) || 1, a = Math.abs(u); if (a > 0.86) continue; const r0 = 1 + Math.floor(this.r() * 2), l = 2 + Math.floor(this.r() * 2), q = []; for (let j = 0; j <= l; j++) { const c = Math.round((u + s * j * 0.055 + 1) / 2 * n); if (r0 + j < rows && c > 0 && c < n) q.push(R[r0 + 1 + j][c]); } if (q.length > 2) this.pen(q, { w: 0.75 * (0.6 + 0.7 * this.r()), press: taper(0.3, 0.6, 0.04), color: i % 3 === 1 && this.o.hi ? this.o.hi : this.o.ink }); }
    return R;
  }
  // a beard round the jaw: from the sideburns under the cheeks to below the chin, leaving the mouth free
  beard({ t = 8, cheek = 0.5, chin = 6, side = 78, low = 0, lip = 0, jag = 0 } = {}) {
    const f = this.f, L = f.L, mm = 0.001 * this.k, S = f.S, n = 44, rows = 8, R = [], C = V(0, L.my, this.C.z); const cast = (az, y) => { const d = V(Math.sin(az * DEG), 0, Math.cos(az * DEG)); return S.ray(V(0, y, C.z).addScaledVector(d, 0.3 * this.k), d.negate()); };
    const jaw = L.chin.p.y - 4 * mm, mAz = Math.atan2(L.mw * 1.14, L.lips[L.lips.length >> 1][1].p.z - C.z) / DEG;
    for (let r = -1; r <= rows + 1; r++) { const row = [], v = clamp(r / rows); for (let c = 0; c <= n; c++) {
      const az = (c / n * 2 - 1) * side, a = Math.abs(az), yEar = L.ey - 6 * mm, yCh = lerp(L.wy, L.my, cheek), topY = a < mAz ? L.my - (9.5 + lip) * mm * (0.55 + 0.45 * Math.cos(a / mAz * Math.PI / 2)) : a < mAz + 9 ? lerp(L.my - 5 * mm, yCh, (a - mAz) / 9) : lerp(yCh, yEar, Math.pow((a - mAz - 9) / (side - mAz - 9), 1.6)), botY = lerp(jaw - low * mm, L.my + 2 * mm, Math.pow(clamp((a - 18) / (side - 18)), 1.9)), y = lerp(topY, botY, v), h = cast(az, y); if (!h) { row.push(row[row.length - 1]); continue; }
      const d = h.n.clone().setY(h.n.y * 0.6).normalize(), th = r < 0 || r > rows ? -1.5 : (1.4 + t * Math.sin(Math.PI * clamp(v * 0.75 + 0.18)) * (a < 40 ? 1 : lerp(1, 0.45, (a - 40) / (side - 40))) + (chin && a < 26 ? chin * Math.pow(v, 1.5) * Math.cos(a / 26 * Math.PI / 2) : 0)), p = h.p.clone().addScaledVector(d, th * mm); if (r > rows - 2 && a < 34) p.y -= chin * 0.7 * mm * Math.cos(a / 34 * Math.PI / 2) * (r - rows + 2) / 2 * (r > rows ? 0.4 : 1); if (jag && r === rows) p.y -= jag * mm * (Math.abs(((c / 3) % 1) - 0.5) * 2); row.push({ h, p }); } R.push(row); }
    if (R[0][0] === undefined) return null; this.shell(R); const e = r => R[r]; this.pen(e(1), { w: 1.2 });
    for (let i = 0; i < 26; i++) { const c = 2 + Math.floor(this.r() * (n - 3)), r0 = 2 + Math.floor(this.r() * 5), q = []; for (let j = 0; j < 3; j++) q.push(R[Math.min(rows, r0 + j)][c]); this.pen(q, { w: 0.9, press: taper(0.4, 0.6, 0.05), color: i % 3 === 0 && this.o.hi ? this.o.hi : this.o.ink }); }
    return R;
  }
  done() { this.L.done(); this.f.hair = this; return this; }
}
