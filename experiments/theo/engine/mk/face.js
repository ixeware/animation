// A drawn face on a sculpted head: ink along the lids, a crease, lashes, brows, nostrils, the line between the lips, wrinkles.
// Everything is found on the head itself (where the eyeball shows, where the lips part, where the nose meets the cheek) and
// bound to the skin, so one spec works on any head and lives through every expression.
//   const F = new Face(human, { iris: '#5A3A26', brow: { h: 1 }, ... });
//   F.set({ browDn: 1, open: 0.6, gaze: [yaw, pitch] })       expression units 0..1; L/R variants: browUpL ...
import * as THREE from 'three';
import { cel, rgb, LIGHT, SHADOW_LAYER } from './cel.js';
import { WARP, WARP_GLSL } from './warp.js';
import { Surf, Layer, curve2 } from './skin.js';
import { weldNormals } from './human.js';
import { taper } from './ink.js';
import { clamp, lerp, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const o_dbg = false;
const PAIRS = ['browUp', 'browDn', 'browIn', 'browOut', 'close', 'wide', 'slit', 'nose', 'flare'];

// ---- eyes: a ball painted by the angle from the gaze -------------------------------------------------------------------------------
const EVS = /* glsl */`uniform vec3 uR; varying vec3 vP; varying vec3 vN; varying vec3 vW; varying float vD; ${WARP_GLSL}
  void main() { vP = position; vec4 wp = modelMatrix * vec4( position * uR, 1.0 ); vN = normalize( mat3( modelMatrix ) * ( position / uR ) );
    #ifdef WARP
      vec3 n0 = vN; warp( wp.xyz, n0 );
    #endif
    vW = wp.xyz; vec4 mv = viewMatrix * wp; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const EFS = /* glsl */`uniform vec3 uGaze; uniform vec3 uIris; uniform vec3 uRing; uniform vec3 uPupil; uniform vec3 uWhite; uniform vec3 uShadeC; uniform vec4 uE; uniform vec4 uF; uniform vec4 uGlow; uniform vec4 uOver; uniform vec3 uUp; varying vec3 vP; varying vec3 vN; varying vec3 vW; varying float vD;
  float aa( float e, float x ) { float w = fwidth( x ) * 0.75 + 1e-5; return smoothstep( e - w, e + w, x ); }
  void main() {      // uE: iris, pupil (radians), highlight size, lid shadow height; uF: shade 0..1, ring width, second highlight, -
    vec3 p = normalize( vP ), g = normalize( uGaze ), rt = normalize( cross( uUp, g ) ), up = cross( g, rt );
    float a = acos( clamp( dot( p, g ), -1.0, 1.0 ) ); vec2 q = vec2( dot( p, rt ), dot( p, up ) );
    vec3 c = mix( uWhite, uShadeC, max( aa( uE.w, p.y ), uF.x ) );
    float ir = 1.0 - aa( uE.x, a ); vec3 ic = mix( uIris, uRing, aa( uE.x - uF.y, a ) ); ic = mix( ic, uIris * 0.62, aa( 0.12 * uE.x, q.y ) * 0.85 * ( 1.0 - aa( uE.x - uF.y, a ) ) );
    ic = mix( ic, uGlow.rgb, uGlow.a * aa( uE.y * 1.12, a ) * ( 1.0 - aa( uE.x - uF.y, a ) ) );
    ic = mix( uPupil, ic, aa( uE.y, a ) ); ic = mix( ic, ic * 0.75, uF.x );
    c = mix( c, ic, ir );
    float h1 = 1.0 - aa( uE.z, length( ( q - vec2( -0.36, 0.42 ) * uE.x ) * vec2( 1.0, 0.92 ) ) ); c = mix( c, vec3( 1.0 ), h1 * ( 1.0 - 0.35 * uF.x ) );
    float h2 = 1.0 - aa( uE.z * 0.42, length( q - vec2( 0.4, -0.46 ) * uE.x ) ); c = mix( c, vec3( 0.98, 0.9, 0.8 ), h2 * uF.z );
    gl_FragColor = vec4( mix( c, uOver.rgb, uOver.a ), 1.0 );
  }`;
function eyeMat(o) {
  return new THREE.ShaderMaterial({ vertexShader: EVS, fragmentShader: EFS, uniforms: { ...WARP, uR: { value: V(1, 1, 1) }, uGaze: { value: V(0, 0, 1) }, uUp: { value: V(0, 1, 0) }, uIris: { value: rgb(o.iris || '#5A3A26') }, uRing: { value: rgb(o.ring || '#24150F') }, uPupil: { value: rgb('#0E090A') }, uWhite: { value: rgb(o.white || '#FBF6F0') }, uShadeC: { value: rgb(o.whiteShade || '#C2BCD0') },
    uE: { value: new THREE.Vector4(0.62, 0.28, 0.13, 0.62) }, uF: { value: new THREE.Vector4(0, 0.09, 1, 0) }, uGlow: { value: new THREE.Vector4(0.2, 0.9, 0.85, 0) }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) } } });
}

export class Face {
  constructor(human, o = {}) {
    this.h = human; this.o = o = { ink: '#3A1A12', dark: '#1B1216', ...o }; human.face = this; this.w = {}; this.gaze = [0, 0];
    const A = human.asset, yN = human.rig.H[human.rig.i.head].y - 0.115 * human.k; this.k = human.k;
    this.S = new Surf(human, 'skin', (i, P) => P[i * 3 + 1] > yN); this.mm = Object.fromEntries(A.morphs.map(m => [m.n, m]));
    this.eyes(); this.marks(); this.draw(); this.egg(o.egg ?? 0.68);
  }
  // one clean edge of shade on a face: the normals that catch the light lean towards those of a plain egg, the drawn lines tell the rest
  egg(q) {
    if (!q) return; const g = this.h.meshes.skin.geometry, N = g.attributes.normal.array, P = this.S.pos, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array, hd = this.h.rig.i.head, n = P.length / 3, W = new Float32Array(n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], y0 = this.L.chin.p.y; this.S.nor = Float32Array.from(N);
    for (let v = 0; v < n; v++) { for (let j = 0; j < 4; j++) if (bi[v * 4 + j] === hd) W[v] += bw[v * 4 + j] / 255; if (W[v] > 0.9 && P[v * 3 + 1] > y0) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], P[v * 3 + j]); hi[j] = Math.max(hi[j], P[v * 3 + j]); } }
    const c = lo.map((x, j) => (x + hi[j]) / 2), r = lo.map((x, j) => (hi[j] - x) / 2), a = V(), b = V();
    for (let v = 0; v < n; v++) { const w = q * clamp((W[v] - 0.5) * 2.2); if (w <= 0) continue; a.fromArray(N, v * 3); b.set((P[v * 3] - c[0]) / (r[0] * r[0]), (P[v * 3 + 1] - c[1]) / (r[1] * r[1]), (P[v * 3 + 2] - c[2]) / (r[2] * r[2])).normalize(); a.multiplyScalar(1 - w).addScaledVector(b, w).normalize().toArray(N, v * 3); }
    g.attributes.normal.needsUpdate = true; for (const l of this.h.layers || []) if (l.part === 'skin') l.follow();
  }
  // how far a morph moves the point of a hit (metres)
  moved(name, h, ax = 1) { const m = this.mm[name]; if (!m) return 0; if (!m.map) { m.map = new Map(); m.i.forEach((v, j) => m.map.set(v, j)); } let s = 0; for (let q = 0; q < 3; q++) { const j = m.map.get(h.i[q]); if (j !== undefined) s += h.w[q] * m.d[j * 3 + ax]; } return s * this.k; }

  eyes() {
    const E = this.h.asset.eyes, k = this.k, head = this.h.rig.i.head, H = this.h.rig.H[head]; this.eye = {}; const geo = new THREE.SphereGeometry(1, 40, 28);
    for (const S of ['L', 'R']) {
      const c = V(...E[S].c).multiplyScalar(k), r = V(...E[S].r).multiplyScalar(k); r.x = r.y = Math.max(r.x, r.y); const grow = this.o.eyeGrow ?? 1; r.multiplyScalar(grow);
      const m = new THREE.Mesh(geo, eyeMat(this.o)); m.material.uniforms.uR.value.copy(r); m.position.copy(c).sub(H); m.renderOrder = 0; m.frustumCulled = false; const sz = this.o.irisSize ?? 1, u = m.material.uniforms.uE.value; u.x = 0.6 * sz; u.y = 0.27 * sz * (this.o.pupil ?? 1); u.z = 0.14 * sz;
      this.h.attach('head', m); this.eye[S] = { c, r, m };
    }
  }
  // z of the eyeball's surface
  ballZ(S, x, y, k = 1) { const e = this.eye[S], u = (x - e.c.x) / e.r.x / k, v = (y - e.c.y) / e.r.y / k, q = 1 - u * u - v * v; return q <= 0 ? null : e.c.z + e.r.z * k * Math.sqrt(q); }

  // skin of the lids that lies before the ball in the rest pose stays before it in every expression (called by Human.morph with the moved points)
  lids(P) {
    const k = this.k, mm = 0.001 * k, P0 = this.S.pos; for (const S of ['L', 'R']) {
      const e = this.eye[S], c = e.c, q = e.m.scale.x, r = e.r; if (!e.out) { e.out = []; e.rim = []; const N = this.S.nor; for (const v of new Set(this._near(S))) { const d0 = Math.hypot((P0[v * 3] - c.x) / r.x, (P0[v * 3 + 1] - c.y) / r.y, (P0[v * 3 + 2] - c.z) / r.z); if (d0 > 1) e.out.push(v); else if (d0 > 0.86 && N[v * 3 + 2] > 0.05) e.rim.push(v); } }
      for (const v of e.out) { const x = P[v * 3] - c.x, y = P[v * 3 + 1] - c.y, z = P[v * 3 + 2] - c.z, d = Math.hypot(x / r.x, y / r.y, z / r.z) / q; if (d < 1.014 && z > 0) { const f = 1.014 / d; P[v * 3] = c.x + x * f; P[v * 3 + 1] = c.y + y * f; P[v * 3 + 2] = c.z + z * f; } }
      // (the rim that hides inside the ball while the eye is open: what lies above the upper or below the lower edge of the eye as it is now comes out)
      const Q = e.scan = this.scan(S, P); if (Q.any < 4) continue; for (const v of e.rim) { const x = P[v * 3], y = P[v * 3 + 1], i = Math.min(Q.M - 1, Math.max(0, Math.round((x - Q.xi) / (Q.xo - Q.xi) * Q.M - 0.5))); if (Q.up[i] === null || (y < Q.up[i] && y > Q.lo[i])) continue; const u = x - c.x, w = y - c.y, z = P[v * 3 + 2] - c.z, d = Math.hypot(u / r.x, w / r.y, z / r.z) / q; if (d < 1.014 && z > 0) { const f = 1.014 / d; P[v * 3] = c.x + u * f; P[v * 3 + 1] = c.y + w * f; P[v * 3 + 2] = c.z + z * f; } }
    }
    // a lid that folds over itself turns some of its triangles away from the lens: they are drawn from behind too, or the ball would look out through the fold
    const g = this.h.meshes.skin.geometry; if (!this.fold) { const I = []; for (const S of ['L', 'R']) { const T = this._near(S), O = new Set([...this.eye[S].out, ...this.eye[S].rim]); for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t], T[t + 1], T[t + 2]]; if (O.has(a) && O.has(b) && O.has(c) && (P0[b * 3] - P0[a * 3]) * (P0[c * 3 + 1] - P0[a * 3 + 1]) - (P0[b * 3 + 1] - P0[a * 3 + 1]) * (P0[c * 3] - P0[a * 3]) > 0) I.push(a, c, b); } } const G = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) G.setAttribute(n, g.attributes[n]); G.setIndex(I); const m = this.fold = new THREE.SkinnedMesh(G, this.h.meshes.skin.material); m.bind(this.h.skeleton, new THREE.Matrix4()); m.frustumCulled = false; this.h.meshes.skin.add(m); }
    this.fold.material = this.h.meshes.skin.material; for (const n of Object.keys(g.attributes)) if (this.fold.geometry.attributes[n] !== g.attributes[n]) this.fold.geometry.setAttribute(n, g.attributes[n]);
  }
  _near(S) { const e = this.eye[S]; if (!e.tri) { const I = this.h.meshes.skin.geometry.index.array, P0 = this.S.pos, mm = 0.001 * this.k; e.tri = []; for (let t = 0; t < I.length; t += 3) { let ok = true; for (let j = 0; j < 3 && ok; j++) { const v = I[t + j] * 3; ok = Math.abs(P0[v] - e.c.x) < 27 * mm && Math.abs(P0[v + 1] - e.c.y) < 24 * mm && P0[v + 2] > e.c.z; } if (ok) e.tri.push(I[t], I[t + 1], I[t + 2]); } } return e.tri; }
  // column by column the widest stretch of the ball that shows between the lids (P: the points of the skin now)
  scan(S, P) {
    const e = this.eye[S], L = this.L, mm = 0.001 * this.k, q = e.m.scale.x, c = e.c, T = this._near(S);
    const xi = L['in' + S].x, xo = L['out' + S].x, M = 40, B0 = c.x - 28 * mm, BW = 0.8 * mm, B = Array.from({ length: 70 }, () => []); for (let t = 0; t < T.length; t += 3) { const x0 = P[T[t] * 3], x1 = P[T[t + 1] * 3], x2 = P[T[t + 2] * 3], a = Math.max(0, Math.floor((Math.min(x0, x1, x2) - B0) / BW)), b = Math.min(69, Math.floor((Math.max(x0, x1, x2) - B0) / BW)); for (let i = a; i <= b; i++) B[i].push(t); }
    const front = (x, y) => { let z = -1e9; for (const t of B[Math.floor((x - B0) / BW)] || []) { const a = T[t] * 3, b = T[t + 1] * 3, g = T[t + 2] * 3, ax = P[a] - x, bx = P[b] - x, gx = P[g] - x, ay = P[a + 1] - y, by = P[b + 1] - y, gy = P[g + 1] - y, w0 = bx * gy - by * gx, w1 = gx * ay - gy * ax, w2 = ax * by - ay * bx; if ((w0 < 0 || w1 < 0 || w2 < 0) && (w0 > 0 || w1 > 0 || w2 > 0)) continue; const w = w0 + w1 + w2; if (w) z = Math.max(z, (P[a + 2] * w0 + P[b + 2] * w1 + P[g + 2] * w2) / w); } return z; };
    const open = (x, y) => { const z = this.ballZ(S, x, y, q); return z !== null && front(x, y) < z; }, X = i => lerp(xi, xo, (i + 0.5) / M), up = [], lo = [], st = 0.5 * mm; let any = 0;
    for (let i = 0; i < M; i++) { const x = X(i); let a = null, b = null; for (let y = c.y - 20 * mm; y <= c.y + 20 * mm; y += st) { if (open(x, y)) { if (a === null) a = y; } else if (a !== null) { if (!b || y - st - a > b[1] - b[0]) b = [a, y - st]; a = null; } }
      if (b) { any++; const fine = (y, d) => { let g = y, s = y + d * st; for (let j = 0; j < 5; j++) { const m = (g + s) / 2; if (open(x, m)) g = m; else s = m; } return s; }; lo.push(fine(b[0], -1)); up.push(fine(b[1], 1)); } else { lo.push(null); up.push(null); } }
    return { xi, xo, M, X, up, lo, any, front };
  }
  // the open eye as it is now, seen from the front: its upper and its lower edge from the inner to the outer corner (rest pose), n points each, the upper one with a tail of 3 points past the corner.
  // Every column keeps its widest open stretch, so a fold of the lid over the eye takes the line down with it.
  edge(S, n = 28) {
    const e = this.eye[S], k = this.k, mm = 0.001 * k, P = this.h.meshes.skin.geometry.attributes.position.array, sgn = S === 'L' ? 1 : -1, q = e.m.scale.x, c = e.c, lid = { w: 1, wing: 0.5, ...(this.o.lid || {}) };
    const { xi, xo, M, X, up, lo, any, front } = e.scan || this.scan(S, P);
    if (any < 4) return (this.lidE ||= {})[S] ||= null;
    const fill = a => { for (let i = 0; i < M; i++) if (a[i] === null) { let l = i, r = i; while (l >= 0 && a[l] === null) l--; while (r < M && a[r] === null) r++; a[i] = l < 0 ? a[r] : r >= M ? a[l] : lerp(a[l], a[r], (i - l) / (r - l)); } return a; };
    const calm = a => { let b = a.map((y, i) => [a[Math.max(0, i - 1)], y, a[Math.min(M - 1, i + 1)]].sort((p, r) => p - r)[1]); for (let r = 0; r < 2; r++) b = b.map((y, i) => (i && i < M - 1 ? (b[i - 1] + b[i + 1]) / 4 + y / 2 : y)); return b; };
    const U = calm(fill(up)), D = calm(fill(lo)), ends = [[xi, (U[0] + D[0]) / 2], [xo, (U[M - 1] + D[M - 1]) / 2]];
    const even = a => { const p = [ends[0], ...a.map((y, i) => [X(i), y]), ends[1]], s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const r = []; let j = 0; for (let i = 0; i < n; i++) { const w = s[s.length - 1] * i / (n - 1); while (j < s.length - 2 && s[j + 1] < w) j++; const f = (w - s[j]) / Math.max(1e-9, s[j + 1] - s[j]); r.push([lerp(p[j][0], p[j + 1][0], f), lerp(p[j][1], p[j + 1][1], f)]); } return r; };
    const th = u => mm * lid.w * (0.35 + 2.3 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.8)), 1.25)), tl = lid.wing * mm, set = (pts, w, dy) => { let z = pts.map(([x, y], i) => { const y1 = y + w[i] * dy; return Math.max(this.ballZ(S, x, y1, q) ?? -1e9, front(x, y1), front(x, y1 + w[i] * dy)); }); for (let i = 0; i < z.length; i++) if (z[i] < -1e8) z[i] = z[i - 1] ?? c.z; for (let r = 0; r < 2; r++) z = z.map((v, i) => (i && i < z.length - 1 ? Math.max(v, (z[i - 1] + z[i + 1]) / 2) : v)); return pts.map(([x, y], i) => V(x, y + w[i] * dy, z[i] + 0.55 * mm)); };
    const A = even(U), w = A.map(([x]) => th((x - xi) / (xo - xi))); [[1.5, -0.1, 0.62], [3.0, 0.45, 0.3], [3.9, 1.0, 0.1]].forEach(([dx, dy, f]) => { A.push([xo + sgn * dx * tl, ends[1][1] + dy * tl]); w.push(th(1) * f); });
    return ((this.lidE ||= {})[S] = { up: set(A, w, 0.26), lo: set(even(D), A.map(() => 0.4 * mm), -0.3), w });
  }

  marks() {
    const F = this.S, k = this.k, L = (this.L = {});
    // the lids: from the middle of the eye outwards, the first place where skin lies in front of the ball
    // (a second time with the ball a little smaller than it was sculpted: up0, the edge that really moves when the eye closes)
    const q0 = 0.955 / Math.max(1, this.o.eyeGrow ?? 1); for (const [S, q] of [['L', 1], ['R', 1], ['L', q0], ['R', q0]]) {
      const e = this.eye[S], sgn = S === 'L' ? 1 : -1, open = (x, y) => { const z = this.ballZ(S, x, y, q); if (z === null) return false; const h = F.front(x, y); return !h || h.p.z < z; };
      const pt = th => { const cx = Math.cos(th) * sgn, cy = Math.sin(th); let r = 0; const st = 0.0004 * k; while (r < 0.03 * k && open(e.c.x + cx * r, e.c.y + cy * r)) r += st; let a = r - st, b = r; for (let j = 0; j < 6; j++) { const m = (a + b) / 2; if (open(e.c.x + cx * m, e.c.y + cy * m)) a = m; else b = m; } b += 0.00025 * k; return { x: e.c.x + cx * b, y: e.c.y + cy * b, h: F.front(e.c.x + cx * b, e.c.y + cy * b) }; };
      const ring = []; const n = 72; for (let i = 0; i < n; i++) ring.push(pt(i / n * Math.PI * 2)); const x = ring.map(p => p.x * sgn), out = x.indexOf(Math.max(...x)), inn = x.indexOf(Math.min(...x));      // corners: outer near angle 0, inner near pi
      const walk = (a, b, d) => { const r = []; let i = a; for (let g = 0; g < n + 1; g++) { r.push(ring[i]); if (i === b) break; i = (i + d + n) % n; } return r; };
      const smooth = q => q.map((p, i) => (i === 0 || i === q.length - 1 ? p : { ...p, h: p.h }));
      if (q !== 1) { L['up0' + S] = walk(inn, out, -1).filter(p => p.h); continue; }
      L['up' + S] = smooth(walk(inn, out, -1)).filter(p => p.h); L['lo' + S] = smooth(walk(inn, out, 1)).filter(p => p.h);      // inner -> outer corner
      L['in' + S] = ring[inn]; L['out' + S] = ring[out]; L['hgt' + S] = Math.max(...ring.map(p => p.y)) - Math.min(...ring.map(p => p.y)); L['wid' + S] = Math.abs(ring[out].x - ring[inn].x);
    }
    const ey = (this.eye.L.c.y + this.eye.R.c.y) / 2, ex = this.eye.L.c.x; L.ey = ey; L.ex = ex;
    // the nose: tip = the furthest point between the eyes and the chin near the middle; the wing = where it meets the cheek
    let tip = null; for (let y = ey; y > ey - 0.07 * k; y -= 0.0008 * k) { const h = F.front(0.0003 * k, y); if (h && (!tip || h.p.z > tip.p.z)) tip = h; } L.tip = tip;
    let base = tip, low = tip; for (let y = tip.p.y; y > tip.p.y - 0.032 * k; y -= 0.0005 * k) { const h = F.front(0.0003 * k, y); if (!h) continue; if (h.p.z < low.p.z) low = h; else if (tip.p.z - low.p.z > 0.006 * k && h.p.z > low.p.z + 0.0004 * k) break; } base = low;      // the hollow between the nose and the upper lip
    L.nbase = base;
    L.wing = {}; const wy = lerp(tip.p.y, base.p.y, 0.45); for (const s of [1, -1]) { L.wing[s] = 0.016 * k; for (let x = 0.03 * k; x > 0.007 * k; x -= 0.0005 * k) { const h0 = F.front(s * x, wy), h1 = F.front(s * (x - 0.001 * k), wy); if (h0 && h1 && h1.p.z - h0.p.z > 0.0011 * k) { L.wing[s] = x; break; } } }
    L.wy = lerp(tip.p.y, base.p.y, 0.45);
    // the mouth: between two neighbouring points of a column one belongs to the lower lip (it follows the jaw), the other does not
    const slit = x => { let best = null, bd = 0, ph = null, pm = 0; for (let y = base.p.y - 0.002 * k; y > base.p.y - 0.045 * k; y -= 0.0003 * k) { const h = F.front(x, y); if (!h || h.p.z < tip.p.z - 0.055 * k) continue; const m = this.moved('open', h); if (ph && pm - m > bd) { bd = pm - m; best = [ph, h]; } ph = h; pm = m; } return bd > 0.0022 * k ? best : null; };
    L.lips = []; let c = 0; for (const s of [-1, 1]) for (let x = c; x < 0.045 * k; x += 0.0015 * k) { const b = slit(s * x + 0.0001); if (!b) break; if (s < 0) L.lips.unshift([s * x, ...b]); else if (x > 0) L.lips.push([s * x, ...b]); }
    if (L.lips.length < 4) { const y = base.p.y - 0.022 * k; L.lips = []; for (let x = -0.024; x <= 0.0241; x += 0.002) { const h = F.front(x * k, y); if (h) L.lips.push([x * k, h, h]); } }
    if (o_dbg) console.log('[log]', this.h.asset.name, JSON.stringify({ wing: L.wing, lips: L.lips.length, up: L.upL.length, lo: L.loL.length, w: L.widL, h: L.hgtL, tip: tip.p.toArray().map(v => +v.toFixed(4)), base: base.p.toArray().map(v => +v.toFixed(4)) }));
    L.my = L.lips[L.lips.length >> 1][1].p.y; L.mw = (L.lips[L.lips.length - 1][0] - L.lips[0][0]) / 2; L.mx = 0;
    // the chin and the top of the forehead
    let ch = null; for (let y = L.my; y > L.my - 0.08 * k; y -= 0.001 * k) { const h = F.front(0.0003 * k, y); if (h && h.n.y > -0.75) ch = h; else if (ch) break; } L.chin = ch || L.tip;
    // the brow ridge: what the brow-lifting muscle moves most
    for (const S of ['L', 'R']) {
      const sgn = S === 'L' ? 1 : -1, e = this.eye[S], pts = [], y0 = L['up' + S][L['up' + S].length >> 1].y; for (let x = e.c.x * sgn - 0.021 * k; x <= e.c.x * sgn + 0.0225 * k; x += 0.0015 * k) { let sw = 0, sy = 0; for (let y = y0 + 0.004 * k; y < y0 + 0.032 * k; y += 0.001 * k) { const h = F.front(sgn * x, y); if (!h) continue; const w = Math.pow(Math.abs(this.moved('browUp' + S, h)) * 1e3, 3); sw += w; sy += w * y; } pts.push([x, sw > 0 ? sy / sw : y0 + 0.014 * k]); }
      L['brow' + S] = pts;
    }
  }

  draw() {
    const { h, S: F, L, k, o } = this, ink = o.ink, dark = o.dark, mm = 0.001 * k, B = (this.base = new Layer(h, 'skin', { surf: F, ink: { w: 0.001 * k, min: 0.55, max: 60, fade: 0.8 } }));
    const at = (x, y) => F.front(x, y), T = taper;
    for (const S of ['L', 'R']) {
      const sgn = S === 'L' ? 1 : -1, up = L['up' + S], lo = L['lo' + S], n = up.length, lid = { w: 1, lash: 0, crease: 1, low: 0.6, wing: 0.5, ...(o.lid || {}) };
      // the upper lid: one stroke along the moving edge, thin at the inner corner, heavy over the outer half; its tail runs past the corner. It stands on the edge and a little before the skin,
      // so that no fold of the lid comes through it (a flat patch between the edge and the skin above it was torn by every half closed eye)
      const th = u => mm * lid.w * (0.35 + 2.3 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.8)), 1.25)), eO = L['out' + S], NL = 28, E0 = this.edge(S, NL), near = (q, i, m) => q[Math.round(i / (m - 1) * (q.length - 1))].h;
      const own = !!L['up0' + S], U = own ? new Layer(h, 'skin', { surf: F, ink: { w: 0.001 * k, min: 0.55, max: 60, fade: 0.8 } }) : B, live = f => () => (this.lidE && this.lidE[S] ? f(this.lidE[S]) : null);
      if (E0) { U.before(() => this.edge(S, NL)); U.line(E0.up.map((_, i) => near(up, Math.min(i, NL - 1), NL)), { w: 1, color: dark, press: E0.w.map(w => w / mm + 0.25), pull: 0.0006 * k, live: live(E => E.up) }); }
      // the crease above it, the lower lid, the bag under the eye
      if (lid.crease) B.line(up.slice(Math.floor(n * 0.1)).map((p, i, q) => { const u = i / (q.length - 1); return at(p.x + sgn * mm * (u - 0.45) * 1.6, p.y + th(0.1 + u * 0.9) + mm * lerp(1.7, 2.4, Math.sin(Math.PI * u)) * lid.crease); }), { w: 0.55 * (lid.creaseW ?? 1), color: ink, press: T(0.35, 0.45, 0.1), soft: 14 });
      if (E0) U.line(E0.lo.map((_, i) => near(lo, i, NL)), { w: 0.85 * lid.low * 1.3, color: dark, press: u => 0.25 + 0.9 * Math.pow(u, 1.2) * (u > 0.96 ? 0.6 : 1), pull: 0.0005 * k, live: live(E => E.lo) });
      if (o.bags) { const m = lo.length; B.line(lo.slice(Math.floor(m * 0.12), Math.floor(m * 0.78)).map((p, i, q) => { const u = i / (q.length - 1); return at(p.x - sgn * mm * 1.5, p.y - mm * (3.2 + 2.2 * Math.sin(Math.PI * u)) * o.bags); }), { w: 0.55 * o.bags, color: ink, press: T(0.5, 0.5, 0.05) }); }
      if (o.crow) for (let i = 0; i < 3; i++) B.line(Array.from({ length: 5 }, (_, j) => at(eO.x + sgn * mm * (4.2 + j * 1.6), eO.y + mm * ((1 - i) * 2.2 + (1 - i) * j * 0.7 - 0.4))), { w: 0.5 * o.crow, color: ink, press: T(0.3, 0.7, 0.05) });
      // lashes leave the skin at the outer third
      if (E0) for (let i = 0; i < lid.lash; i++) { const u = 0.96 - i * 0.13, p = near(up, u, 2), l = mm * (4.6 - i * 0.9) * (lid.lashLen ?? 1), dir = [sgn * (0.95 - i * 0.12), 0.35 + i * 0.22, 0.35], O = [0, 0.35, 0.7, 1].map(q => V(dir[0] * l * q, (dir[1] * q + 0.45 * q * q) * l, dir[2] * l * (q - 0.5 * q * q))); U.line([p, p, p, p], { w: 1.25, color: dark, press: q => 1 - q * 0.92, pull: 0.0006 * k, live: live(E => { const b = E.up[Math.round(u * (NL - 1))]; return O.map(o => o.clone().add(b)); }) }); }
      if (own) { U.done(); const C = new Layer(h, 'skin', { surf: F, ink: { w: 0.001 * k, min: 0.55, max: 60, fade: 0.8 } }), l0 = L['up0' + S], m = l0.length; C.line(l0.map(p => p.h), { w: 2.6 * lid.w, color: dark, press: u => 0.35 + 0.75 * Math.sin(Math.PI * clamp(0.12 + 0.7 * u)), pull: 0.0007 * k }); for (let i = 0; i < 3; i++) { const p = l0[Math.min(m - 1, Math.round((0.97 - i * 0.16) * (m - 1)))].h, l = mm * (4.4 - i * 0.7), d = [sgn * (0.9 - i * 0.2), -0.5 - i * 0.2, 0.3]; C.line([p, p, p, p], { w: 1.3, color: dark, press: q => 1 - q * 0.9, off: [0, 0.35, 0.7, 1].map(q => [d[0] * l * q, (d[1] * q + 0.2 * q * q) * l, d[2] * l * (q - 0.5 * q * q)]), pull: 0.0006 * k }); } C.done(); C.visible = false; (this.lidInk ||= {})[S] = [U, C]; }

      // the brow: a filled shape with its own outline
      const br = { h: 1, in: 1, tail: 0.35, y: 0, tilt: 0, arch: 1, len: 1, start: 0, color: '#2B2526', line: 0.8, hair: 0, ...(o.brow || {}) }, K = L['brow' + S], x0 = K[0][0] + br.start * mm, x1 = lerp(K[0][0], K[K.length - 1][0], br.len), N = 26, top = [], bot = [], cap = (d, r) => (d < r ? Math.pow(1 - (1 - d / r) ** 2, 0.5) : 1);
      const ky = x => { const u = clamp((x - K[0][0]) / (K[K.length - 1][0] - K[0][0])) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(u)); return lerp(K[i][1], K[i + 1][1], u - i); }, y0 = ky(x0), ym = K.reduce((s, p) => s + p[1], 0) / K.length;
      for (let i = 0; i <= N; i++) { const u = 0.5 - 0.5 * Math.cos(Math.PI * i / N), x = lerp(x0, x1, u), y = lerp(ym, ky(x), 0.6) + mm * (br.y + br.tilt * (u - 0.4) * 4 + br.arch * 2.2 * Math.sin(Math.PI * Math.pow(u, 1.25)) - 2.2 * Math.max(0, u - 0.7) * 4 * br.arch), hh = mm * (0.12 + 3.1 * br.h * lerp(br.in, br.tail, Math.pow(clamp((u - 0.12) / 0.88), 1.5)) * cap(u, 0.17) * cap(1 - u, 0.1)); top.push(at(sgn * x, y + hh)); bot.push(at(sgn * x, y - hh * 0.85)); }
      B.strip(top, bot, { color: br.color, rows: 3, lift: 0.0011 * k });
      if (br.line) { B.line(top, { w: br.line, color: dark, pull: 0.0012 * k, soft: 2 }); B.line(bot, { w: br.line, color: dark, pull: 0.0012 * k, soft: 2 }); }
      this['browPts' + S] = [top, bot];
    }
    // the nose: one side is drawn from the brow to the tip, the wings, the shadow under it
    const no = { side: -1, w: 1, wings: 1, under: 1, bridge: 1, ...(o.nose || {}) }, tp = L.tip.p, wy = L.wy;
    if (no.side) { const s = no.side, ptsN = curve2([[s * mm * 9.5, L.ey + 9 * mm], [s * mm * 7.4, L.ey + 1 * mm], [s * mm * 6.8, lerp(L.ey, tp.y, 0.45)], [s * mm * 8.6, lerp(L.ey, tp.y, 0.82)], [s * mm * 9.2, tp.y - 1.5 * mm]], 16); this.noseLine = ptsN.map(p => at(...p)); B.line(this.noseLine, { w: 1.5 * no.w, color: ink, press: u => (0.16 + 0.84 * Math.sin(Math.PI * Math.pow(u, 0.8))) , tag: 'nose' }); }
    if (no.shade && no.side) { const s = no.side, y0 = L.ey + 7 * mm, y1 = tp.y - 1 * mm, A = [], C = []; for (let i = 0; i <= 14; i++) { const u = i / 14, y = lerp(y0, y1, u), q = this.noseLine[Math.round(u * 16)]; A.push(q); C.push(at(q.p.x - s * mm * lerp(0.8, 5.2, Math.pow(u, 1.6)), y)); } B.strip(A, C, { color: no.shade, rows: 2, lift: 0.0004 * k }); const wx = Math.min(L.wing[1], L.wing[-1]), yb = L.nbase.p.y, P = [], Q = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; P.push(at(u * wx * 0.94, yb + mm * (2.4 + 2.2 * u * u))); Q.push(at(u * wx * 0.8, yb - mm * 1.2 * (1 - u * u))); } B.strip(P, Q, { color: no.shade, rows: 2, lift: 0.0004 * k }); }
    if (no.wings) for (const s of [-1, 1]) { const wx = L.wing[s], w = curve2([[s * (wx - 1.8 * mm), wy + 5.4 * mm], [s * (wx + 0.3 * mm), wy + 2.6 * mm], [s * (wx + 0.2 * mm), wy - 1.2 * mm], [s * (wx - 3.4 * mm), wy - 3.4 * mm]], 10); B.line(w.map(p => at(...p)), { w: 1.2 * no.wings, color: ink, press: T(0.45, 0.3, 0.12) }); }
    if (no.under) { const y = L.nbase.p.y + 0.5 * mm, wx = Math.min(L.wing[1], L.wing[-1]) * 0.72; B.line(curve2([[-wx, y + 1.8 * mm], [-wx * 0.5, y + 0.2 * mm], [0, y + 0.4 * mm], [wx * 0.5, y + 0.2 * mm], [wx, y + 1.8 * mm]], 12).map(p => at(...p)), { w: 1.0 * no.under, color: ink, press: T(0.3, 0.3, 0.2) }); }
    // the lips: the line between them (two lines on one another until the mouth opens), a stroke under the lower lip
    const mo = { w: 1, under: 0.8, tick: 1, ...(o.mouth || {}) }, up = L.lips.map(q => q[1]), dn = L.lips.map(q => q[2]), l0 = L.lips[0], l1 = L.lips[L.lips.length - 1];
    if (mo.lips) { const hU = mm * 4.2 * (mo.full ?? 1), hD = mm * 5.4 * (mo.full ?? 1), n = L.lips.length, bow = u => Math.pow(Math.sin(Math.PI * u), 0.7) * (1 - 0.22 * Math.exp(-Math.pow((u - 0.5) / 0.07, 2))); const jaw = Math.min(...L.lips.map(q => this.moved('open', q[2]))), low = h => h && this.moved('open', h) < jaw * 0.45, R = 4, rU = [], rD = [], mid = L.lips.slice(1, -1);      // rows of points that stay on their own lip
      for (let r = 0; r <= R; r++) { rU.push(mid.map(([x, a], i) => { const u = (i + 1) / (n - 1), y1 = a.p.y + Math.max(0.6 * mm, hU * bow(u)), h = r === R ? a : at(x, lerp(y1, a.p.y, r / R)); return !h || low(h) ? a : h; })); rD.push(mid.map(([x, , b], i) => { const u = (i + 1) / (n - 1), y1 = b.p.y - Math.max(0.6 * mm, hD * Math.pow(Math.sin(Math.PI * u), 0.8)), h = r === 0 ? b : at(x, lerp(b.p.y, y1, r / R)); return !h || !low(h) ? b : h; })); }
      B.patch(rU, { color: mo.lips, lift: 0.0005 * k }); B.patch(rD, { color: mo.lips, lift: 0.0005 * k }); }
    const c0 = at(l0[0] - 1.6 * mm, l0[1].p.y + 0.5 * mm * (mo.up ?? 0)), c1 = at(l1[0] + 1.6 * mm, l1[1].p.y + 0.5 * mm * (mo.up ?? 0));
    B.line([c0, ...up, c1], { w: 1.7 * mo.w, color: ink, press: T(0.16, 0.16, 0.25), pull: 0.0022 * k, soft: 4 }); B.line([c0, ...dn, c1], { w: 1.2 * mo.w, color: ink, press: T(0.2, 0.2, 0.2), pull: 0.0018 * k, soft: 4 });
    if (mo.tick) this.ticks = new Layer(h, 'skin', { surf: F, ink: { w: 0.001 * k, min: 0.55, max: 60, fade: 0.8 } }); if (mo.tick) for (const [c, s] of [[l0, -1], [l1, 1]]) this.ticks.line([[0.8, 1.6], [1.7, 0.2], [1.5, -1.8]].map(([x, y]) => at(c[0] + s * x * mm, c[1].p.y + y * mm)), { w: 0.8 * mo.tick, color: ink, press: T(0.3, 0.6, 0.1) });
    if (mo.under) { const y = L.my - mm * 8.5 * (mo.full ?? 1); B.line(curve2([[-L.mw * 0.42, y + 0.8 * mm], [0, y - 0.6 * mm], [L.mw * 0.42, y + 0.8 * mm]], 8).map(p => at(...p)), { w: 0.9 * mo.under, color: ink, press: T(0.5, 0.5, 0.05) }); }
    // age and character: folds from the nose to the mouth, lines on the forehead, the frown between the brows, cheek hollows, a cleft
    const ln = { fold: 0, fore: 0, frown: 0, cheek: 0, cleft: 0, philtrum: 0, ...(o.lines || {}) };
    if (ln.fold) for (const s of [-1, 1]) { const wx = L.wing[s], mxx = L.mw; B.line(curve2([[s * (wx + 1.6 * mm), wy + 1.5 * mm], [s * (lerp(wx, mxx, 0.6) + 3 * mm), lerp(wy, L.my, 0.5)], [s * (mxx + 5.2 * mm), L.my + 1 * mm], [s * (mxx + 5.4 * mm), L.my - 6 * mm * ln.fold]], 14).map(p => at(...p)), { w: 1.05 * ln.fold, color: ink, press: T(0.25, 0.55, 0.06) }); }
    if (ln.frown) for (const s of [-1, 1]) B.line(curve2([[s * mm * 4.2, L.ey + 10 * mm], [s * mm * 3.2, L.ey + 14 * mm], [s * mm * 4.4, L.ey + 19 * mm]], 8).map(p => at(...p)), { w: 0.95 * ln.frown, color: ink, press: T(0.4, 0.5, 0.05) });
    if (ln.cheek) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) B.line(curve2([[s * (L.ex + (13 - i * 3) * mm), wy + (4 - i * 5) * mm], [s * (L.ex + (8 - i * 2) * mm), wy - (3 + i * 5) * mm], [s * (L.ex + (2 - i) * mm), wy - (12 + i * 5) * mm]], 9).map(p => at(...p)), { w: 0.85 * ln.cheek, color: ink, press: T(0.35, 0.6, 0.05) });
    if (ln.cleft) B.line([0, 1, 2, 3].map(j => at(0.0002, L.chin.p.y + (9 - j * 2) * mm)), { w: 0.9 * ln.cleft, color: ink, press: T(0.4, 0.5, 0.05) });
    if (o.blush) for (const s of [-1, 1]) { const cx = s * (L.ex + 4 * mm), cy = wy + 6 * mm, a = [], b = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, y = Math.sqrt(1 - u * u * 0.999); a.push(at(cx + u * 9 * mm, cy + y * 4.6 * mm)); b.push(at(cx + u * 9 * mm, cy - y * 4.6 * mm)); } B.strip(a, b, { color: o.blush, rows: 3, lift: 0.0004 * k }); }
    B.done(); if (this.ticks) this.ticks.done();
    // forehead lines appear with raised brows
    this.fore = new Layer(h, 'skin', { surf: F, ink: { w: 0.001 * k, min: 0.55, max: 60, fade: 0.8 } }); const yf = L.ey + 27 * mm, nf = Math.round(ln.fore || 2);
    for (let i = 0; i < nf; i++) this.fore.line(curve2([[-(27 - i * 3) * mm, yf + i * 6.2 * mm - 1.6 * mm], [-(12) * mm, yf + i * 6.2 * mm + 0.5 * mm], [0, yf + i * 6.2 * mm - 0.4 * mm], [12 * mm, yf + i * 6.2 * mm + 0.5 * mm], [(25 - i * 2) * mm, yf + i * 6.2 * mm - 1.4 * mm]], 18).map(p => at(...p)), { w: 1.05 * (ln.foreW ?? 1), color: ink, press: T(0.3, 0.3, 0.05), soft: 26 });
    this.fore.done(); this.fore.visible = !!ln.fore;
    this.mouthParts();
  }

  // inside the mouth: the skin behind the lips is painted dark; two rows of teeth and a tongue
  mouthParts() {
    const { h, L, k, o } = this, me = h.meshes.skin, g = me.geometry, P = this.S.pos, I = g.index.array, n = P.length / 3, mm = 0.001 * k, col = new Float32Array(n * 3).fill(1), seen = new Uint8Array(n);
    // the inside of the mouth: skin behind the lips that is turned towards the middle of the mouth
    const zl = L.lips[L.lips.length >> 1][1].p.z, yM = L.my, mw = L.mw, C = [0, yM, zl - 26 * mm], N = this.rawN || (this.rawN = weldNormals(P, I)), W = g.attributes.aW && g.attributes.aW.array; this.cav = new Uint8Array(n);
    for (let x = -mw - 6 * mm; x <= mw + 6 * mm; x += 0.5 * mm) for (let y = yM + 16 * mm; y > yM - 20 * mm; y -= 0.5 * mm) { const q = this.S.front(x, y); if (q) for (const v of q.i) seen[v] = 1; }
    const turned = v => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (Math.abs(x) > 62 * mm || Math.abs(y - yM) > 75 * mm || z < zl - 120 * mm || z > zl + 1 * mm || (seen[v] && z > zl - 16 * mm)) return false; const dx = C[0] - x * 0.4, dy = C[1] - y, dz = C[2] - z, l = Math.hypot(dx, dy, dz) || 1; return (dx * N[v * 3] + dy * N[v * 3 + 1] + dz * N[v * 3 + 2]) / l > 0.05 || (z > C[2] && N[v * 3 + 2] < -0.35); };
    let seed = -1, sz = 1e9; for (let v = 0; v < n; v++) if (Math.abs(P[v * 3]) < 12 * mm && Math.abs(P[v * 3 + 1] - yM) < 24 * mm && P[v * 3 + 2] < zl - 45 * mm && P[v * 3 + 2] > zl - 120 * mm && N[v * 3 + 2] > 0.3 && P[v * 3 + 2] < sz) { sz = P[v * 3 + 2]; seed = v; }
    if (seed >= 0) { const link = new Array(n); for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = I[t + q], c = I[t + (q + 1) % 3]; (link[a] ||= []).push(c); (link[c] ||= []).push(a); } const st = [seed]; this.cav[seed] = 1; while (st.length) { const v = st.pop(); col[v * 3] = 0; if (W) W[v] = 0; for (const u of link[v] || []) if (!this.cav[u] && turned(u)) { this.cav[u] = 1; st.push(u); } } }
    if (o_dbg) { let c = 0, z0 = 1e9, near = 0, sn = 0; for (let v = 0; v < n; v++) { c += this.cav[v]; if (Math.abs(P[v * 3]) < 0.01 && Math.abs(P[v * 3 + 1] - yM) < 0.02 && P[v * 3 + 2] < zl - 0.02 && P[v * 3 + 2] > zl - 0.12) { near++; sn += seen[v]; z0 = Math.min(z0, P[v * 3 + 2]); } } console.log('[log] cav', c, 'near', near, 'seen', sn, 'zl', zl, 'z0', z0, 'n', n, 'W', !!W); }
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); me.material.defines.VCOL = 1; me.material.defines.CAV = 1; rgb(o.cavity || '#43121A', me.material.uniforms.uCav.value); me.material.needsUpdate = true;
    // teeth: two bowed strips behind the lips, a line between every two
    this.zl = zl; const row = (up, H, y0) => {
      const M = 24, W = mw * 0.93, zf = zl - 4.5 * mm, pos = [], idx = [], arc = x => zf - Math.pow(Math.abs(x) / W, 2.2) * 17 * mm; for (let i = 0; i <= M; i++) { const x = (i / M * 2 - 1) * W, e = 1 - 0.35 * Math.pow(Math.abs(x) / W, 3); pos.push(x, y0, arc(x), x, y0 + (up ? 1 : -1) * H * e, arc(x) - 1 * mm); if (i < M) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, cel({ color: '#FBF7EE', flat: true, side: THREE.DoubleSide })); m.frustumCulled = false;
      const lp = [], li = []; const cuts = [0, 1, 2, 3, 4, 5].flatMap(i => { const x = [0, 0.27, 0.5, 0.68, 0.83, 0.94][i] * W; return i ? [x, -x] : [0]; }); for (const x of cuts) { const z = arc(x) + 0.35 * mm, w = 0.2 * mm, a = lp.length / 3; lp.push(x - w, y0, z, x + w, y0, z, x - w * 0.6, y0 + (up ? 1 : -1) * H * 0.9, z, x + w * 0.6, y0 + (up ? 1 : -1) * H * 0.9, z); li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(lp.length), 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(lp.length / 3 * 2), 2)); G2.setIndex(li); const l = new THREE.Mesh(G2, cel({ color: '#C9B3AC', flat: true, side: THREE.DoubleSide })); l.frustumCulled = false; const R = new THREE.Group(); R.add(m, l); return R;
    };
    const head = h.rig.H[h.rig.i.head]; this.teethU = row(true, 9 * mm, yM + 0.4 * mm); this.teethD = row(false, 8 * mm, yM - 0.4 * mm); this.tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12).scale(mw * 0.62, 5 * mm, 15 * mm), cel({ color: '#C4575E', shade: '#9A3540', shadow: 0 })); this.tongue.position.set(0, yM - 9 * mm, zl - 30 * mm);
    this.mouthG = new THREE.Group(); this.mouthG.add(this.teethU, this.teethD, this.tongue); this.mouthG.position.copy(head).negate(); h.attach('head', this.mouthG); this.mouthG.visible = false;
  }

  // the bag of the mouth is drawn in from the cheeks: no jaw can push it through them
  squeeze(P) { const k = this.k, yM = this.L.my, zc = this.zl - 7 * 0.001 * k; for (let v = 0; v < this.cav.length; v++) if (this.cav[v] && this.S.pos[v * 3 + 2] < zc) { P[v * 3] *= 0.66; P[v * 3 + 1] = yM + (P[v * 3 + 1] - yM) * 0.86; } }

  // units 0..1 (a name without L/R sets both sides); gaze [yaw, pitch] deg; blink 0..1; show 0..1: the upper row of teeth comes down; clench 0..1: the two rows meet in the middle of the mouth
  // o.rest: the mood of a person at rest, added to every expression, the less of it the stronger the expression is
  set(e = {}) {
    if (this.o.rest && e.rest !== 0) { let m = 0; for (const [n, v] of Object.entries(e)) if (typeof v === 'number' && !/^(iris|pupil|shade|rest)$/.test(n)) m = Math.max(m, Math.abs(v)); const q = 1 - 0.65 * clamp(m); e = { ...e }; for (const [n, v] of Object.entries(this.o.rest)) if (!(n === 'slit' && e.blink > 0.5)) e[n] = (e[n] || 0) + v * q; }
    const w = {}; for (const [n, v] of Object.entries(e)) { if (typeof v !== 'number') continue; if (PAIRS.includes(n)) { w[n + 'L'] = (w[n + 'L'] || 0) + v; w[n + 'R'] = (w[n + 'R'] || 0) + v; } else if (this.mm[n]) w[n] = (w[n] || 0) + v; }
    if (e.blink) { w.closeL = Math.max(w.closeL || 0, e.blink); w.closeR = Math.max(w.closeR || 0, e.blink); }
    const eb = lerp(1, 0.965 / Math.max(1, this.o.eyeGrow ?? 1), clamp(e.blink || 0)); for (const S of ['L', 'R']) this.eye[S].m.scale.setScalar(eb);      // a closed eye sinks a little, or a ball drawn large would look out through the lids
    this.w = w; this.h.morph(w); const g = e.gaze || [0, 0], gz = V(Math.sin(g[0] * DEG) * Math.cos(g[1] * DEG), Math.sin(g[1] * DEG), Math.cos(g[0] * DEG) * Math.cos(g[1] * DEG));
    for (const S of ['L', 'R']) { const u = this.eye[S].m.material.uniforms; u.uGaze.value.copy(gz); if (e.shade !== undefined) u.uF.value.x = e.shade; const sz = (this.o.irisSize ?? 1) * (e.iris ?? 1); u.uE.value.x = 0.6 * sz; u.uE.value.y = 0.27 * sz * (this.o.pupil ?? 1) * (e.pupil ?? 1); u.uE.value.z = 0.14 * (this.o.glint ?? 1) * Math.pow(sz, 0.8); if (e.glow) { const c = rgb(e.glow[0]); u.uGlow.value.set(c.x, c.y, c.z, e.glow[1]); } }
    if (this.lidInk) for (const S of ['L', 'R']) { const c = (w['close' + S] || 0) > 0.8, I = this.lidInk[S]; if (I) { I[0].visible = !c && !this.masked; I[1].visible = c && !this.masked; } }      // (masked: a sleep mask lies over them)
    this.fore.visible = !!(this.o.lines || {}).fore || (w.browUpL || 0) + (w.browUpR || 0) + (w.browInL || 0) > 0.7;
    // the jaw takes the lower teeth and the tongue along
    const dn = this.L.lips[this.L.lips.length >> 1][2]; let dy = 0, dz = 0, uy = 0; const upH = this.L.lips[this.L.lips.length >> 1][1]; for (const [n, v] of Object.entries(w)) { dy += this.moved(n, dn, 1) * v; dz += this.moved(n, dn, 2) * v; uy += this.moved(n, upH, 1) * v; } const gap = uy - dy;
    this.mouthG.visible = gap > 0.0012 * this.k; const mm = 0.001 * this.k; this.teethD.position.set(0, dy + Math.min(gap * 0.16, 2.6 * mm), dz * 0.9 - 1.5 * mm); this.teethU.position.set(0, uy - Math.min(gap * 0.36, 4.6 * mm) - (e.show || 0) * Math.min(gap * 0.5, 6 * mm), (e.show || 0) * 1.2 * mm); const cl = e.clench || 0; this.teethU.scale.y = this.teethD.scale.y = 1; if (cl) { const m = (uy + dy) / 2; const sc = 1 + 0.5 * cl, off = this.L.my * (1 - sc); this.teethU.position.y = lerp(this.teethU.position.y, m, cl) + off; this.teethD.position.y = lerp(this.teethD.position.y, m, cl) + off; this.teethU.scale.y = this.teethD.scale.y = sc; this.teethU.position.z = this.teethD.position.z = lerp(this.teethD.position.z, 0.8 * mm, cl); }
    this.tongue.position.set(0, this.L.my + dy - 1.5 * mm + Math.min(gap * 0.12, 3 * mm), this.zl - 27 * mm + dz); this.tongue.visible = gap > 9 * mm && cl < 0.5; if (this.ticks) this.ticks.visible = gap < 4 * mm; return this;
  }
}
