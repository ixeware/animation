// Effects of the drawn look: lobed dust in three flat tones, faceted stones and splinters with ink edges, paper, glass, torn shock
// rings, streaks of speed, motes. Nothing here keeps state: every frame says what is in the air and how long ago it was thrown,
//   const X = makeFx();  scene.add(X.group);
//   X.begin();  X.dust(dt, { at, n, r, dir, speed });  X.shards(dt, { kind: 'rock', at, n });  X.streaks({...});  X.ring(dt, {...});  X.end();
// dt: seconds since the burst (nothing is drawn before 0), so slow motion is a slower dt.
import * as THREE from 'three';
import { cel, hull, rgb, LIGHT, SHADOW_LAYER, smoothNormals, mixc } from './cel.js';
import { Strokes, inkMat, taper } from './ink.js';
import { clamp, lerp, srand, smooth, noise1, overshoot } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = a => (a.isVector3 ? a.clone() : V(...a));
export const DUST = { taupe: ['#B7A995', '#8E7D70', '#61524B', 0], cream: ['#F6EFE0', '#D8CDBB', '#A79A90', 1], white: ['#FFFDF6', '#E9E4EE', '#B9B1CE', 1], smoke: ['#6A5E70', '#463B52', '#2A2238', 0], cloud: ['#FFFFFF', '#E3E6F6', '#B4BCE2', 0], gold: ['#FFF3C4', '#F6C872', '#C98A4A', 0], plank: ['#F1DDB4', '#C9A97C', '#8D6A55', 1], night: ['#A99FD6', '#7F74B2', '#54498A', 0] };
const PALS = Object.keys(DUST);

// ---- puffs -------------------------------------------------------------------------------------------------------------------------------
const PVS = line => /* glsl */`attribute vec4 aP; varying vec3 vN; varying vec3 vW; varying float vD; varying float vP; varying float vF; uniform float uPx;
  void main() { vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 ); vN = normalize( mat3( instanceMatrix ) * normal ); vP = aP.x; vF = 1.0 - aP.w; vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z;
    ${line ? 'float s = length( instanceMatrix[ 0 ].xyz ), px = uPx * max( vD, 0.01 ); mv.xyz += normalize( mat3( viewMatrix ) * vN ) * clamp( s * 0.03, 1.3 * px, 9.0 * px ) * aP.y; mv.xyz += normalize( mv.xyz ) * s * aP.z;' : ''}
    gl_Position = projectionMatrix * mv;${line ? ' if ( aP.y < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );' : ''} }`;      // a puff with no line has no back either
const PFS = /* glsl */`uniform vec3 uPal[ ${PALS.length * 3} ]; uniform vec3 uKey; uniform vec3 uFogCol; uniform vec4 uFogD; uniform vec4 uMode; varying vec3 vN; varying vec3 vW; varying float vD; varying float vP; varying float vF;
  float aa( float e, float x ) { float w = max( fwidth( x ) * 0.8, 1e-4 ); return smoothstep( e - w, e + w, x ); }
  void main() { vec3 n = normalize( vN ), k = normalize( uKey + vec3( 0.0, 0.7, 0.0 ) ); float l = dot( n, k ) + 0.045 * sin( n.x * 7.0 + n.y * 5.0 + n.z * 3.0 ); int p = int( vP + 0.5 ) * 3; vec3 a = uPal[ 0 ], b = uPal[ 1 ], c = uPal[ 2 ];
    for ( int i = 0; i < ${PALS.length * 3}; i += 3 ) if ( i == p ) { a = uPal[ i ]; b = uPal[ i + 1 ]; c = uPal[ i + 2 ]; }
    vec3 o = mix( mix( c, b, aa( -0.3, l ) ), a, aa( 0.36, l ) ); o = mix( o, uFogCol, clamp( ( vD - uFogD.x ) / uFogD.y, 0.0, 1.0 ) * uFogD.z );
    if ( uMode.x > 1.5 ) o = mix( vec3( 0.07, 0.05, 0.12 ), vec3( 0.2, 0.15, 0.3 ), aa( 0.36, l ) ); else if ( uMode.x > 0.5 ) o = mix( vec3( uMode.y ), vec3( 0.98, 0.97, 0.94 ), aa( -0.3, l ) );
    gl_FragColor = vec4( o, vF ); }`;
const PLF = /* glsl */`uniform vec4 uMode; varying float vP; varying float vD; varying float vF; void main() { gl_FragColor = vec4( uMode.x > 1.5 ? vec3( 0.97 ) : vec3( 0.24, 0.18, 0.22 ), vF ); }`;
// a cumulus: the places and sizes of its lobes
const LOBES = [[0, 0.22, 0, 1], [0.82, -0.02, 0.12, 0.74], [-0.86, -0.04, 0.05, 0.7], [0.42, 0.5, -0.22, 0.66], [-0.46, 0.44, -0.2, 0.62], [0.05, -0.12, 0.52, 0.8], [1.42, -0.2, -0.04, 0.44], [-1.44, -0.2, 0.08, 0.42]];
// the small lobes that sit on a big one when it is large in the picture: a cloud of a few big balls reads as a pillow. [direction, size, how far out], evenly spread, none below
const BUDS = (() => { const r = srand(17), n = 15; return Array.from({ length: n }, (_, i) => { const y = 0.96 - (i + 0.5) / n * 1.3, a = i * 2.39996, q = Math.sqrt(1 - y * y), w = lerp(0.24, 0.66, r() ** 1.3); return [Math.cos(a) * q, y, Math.sin(a) * q, w, 1.14 - w * lerp(0.62, 0.8, r())]; }); })();

// ---- pieces with drawn edges ---------------------------------------------------------------------------------------------------------------
// triangles with a normal of their own; aR: distance to every edge that is a real crease (1 where it is not), aF: a tone for the facet
function faceted(geo, { crease = 22, seed = 1, tone = 0.12 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, E = new Map(), key = i => Math.round(p.getX(i) * 2e3) + '_' + Math.round(p.getY(i) * 2e3) + '_' + Math.round(p.getZ(i) * 2e3), N = [], a = V(), b = V(), c = V(), r = srand(seed);
  for (let t = 0; t < n; t += 3) { a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); c.fromBufferAttribute(p, t + 2); N.push(b.clone().sub(a).cross(c.clone().sub(a)).normalize()); for (let q = 0; q < 3; q++) { const k0 = key(t + q), k1 = key(t + (q + 1) % 3), k = k0 < k1 ? k0 + k1 : k1 + k0; if (!E.has(k)) E.set(k, []); E.get(k).push(t / 3); } }
  const R = new Float32Array(n * 3), F = new Float32Array(n * 2), nor = new Float32Array(n * 3), lim = Math.cos(crease * Math.PI / 180), tn = new Map();
  for (let t = 0; t < n; t += 3) {
    const m = N[t / 3], kn = [m.x, m.y, m.z].map(x => Math.round(x * 20)).join(); if (!tn.has(kn)) tn.set(kn, 1 + (r() - 0.5) * 2 * tone); const f = tn.get(kn);
    for (let q = 0; q < 3; q++) { R[(t + q) * 3 + q] = 1; F[(t + q) * 2] = f; m.toArray(nor, (t + q) * 3); }
    for (let q = 0; q < 3; q++) { const i = t + q, j = t + (q + 1) % 3, o = (q + 2) % 3, k0 = key(i), k1 = key(j), L = E.get(k0 < k1 ? k0 + k1 : k1 + k0); if (L.length === 2 && N[L[0]].dot(N[L[1]]) > lim) { R[i * 3 + o] = 1; R[j * 3 + o] = 1; } }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R, 3)); g.setAttribute('aF', new THREE.BufferAttribute(F, 2)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); smoothNormals(g); return g;
}
const EDGE = (w, ink) => `vec3 fw = max( fwidth( R ), vec3( 1e-5 ) ), q = smoothstep( fw * ${(w * 0.5).toFixed(2)}, fw * ${(w * 0.5 + 1).toFixed(2)}, R ); float e = 1.0 - min( q.x, min( q.y, q.z ) ); e *= 1.0 - smoothstep( 0.12, 0.35, max( fw.x, max( fw.y, fw.z ) ) ); base *= F.x; own *= F.x; vec3 k0 = vec3( ${rgb(ink).toArray().map(x => x.toFixed(4))} ); base = mix( base, k0, e ); own = mix( own, k0, e );`;
// a broken stone: a slab with its corners knocked off, eight to eleven flat faces of three to seven sides. (It was a ball of twenty dented triangles with a line on every edge, and that reads as a die)
export function stoneGeo(seed = 1) {
  const r = srand(seed * 13 + 5), pm = () => (r() < 0.5 ? -1 : 1); let P = [];
  [[1, 0, 0, 1.06], [0, 1, 0, 0.7], [0, 0, 1, 0.86]].forEach(([x, y, z, d]) => { for (const s of [1, -1]) P.push([V(x * s + (r() - 0.5) * 0.55, y * s + (r() - 0.5) * 0.55, z * s + (r() - 0.5) * 0.55).normalize(), d * lerp(0.84, 1.06, r())]); });
  for (let i = 0; i < 6; i++) P.push([V(pm() * lerp(0.45, 1, r()), pm() * lerp(0.35, 1, r()), pm() * lerp(0.4, 1, r())).normalize(), lerp(0.84, 1.06, r())]);
  const solve = () => { const F = P.map(() => []), c = V(), t = V(); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) { const [a, d] = P[i], [b, e] = P[j], [q, f] = P[k], D = a.dot(c.crossVectors(b, q)); if (Math.abs(D) < 1e-4) continue; const p = V().addScaledVector(c, d).addScaledVector(t.crossVectors(q, a), e).addScaledVector(t.crossVectors(a, b), f).divideScalar(D); if (P.every(([n, h]) => n.dot(p) < h + 1e-6)) for (const x of [i, j, k]) F[x].push(p); } return F.map((L, i) => { if (L.length < 3) return { A: 0, L: [] }; const m = V(); L.forEach(p => m.add(p)); m.divideScalar(L.length); const u = L[0].clone().sub(m).normalize(), w = V().crossVectors(P[i][0], u); L.sort((x, y) => Math.atan2(x.clone().sub(m).dot(w), x.clone().sub(m).dot(u)) - Math.atan2(y.clone().sub(m).dot(w), y.clone().sub(m).dot(u))); let A = 0; for (let q = 1; q + 1 < L.length; q++) A += L[q].clone().sub(L[0]).cross(L[q + 1].clone().sub(L[0])).length() / 2; return { A, L }; }); };
  let F = solve(); for (let q = 0; q < 6; q++) { const bad = F.findIndex(x => x.A < 0.1); if (bad < 0 || P.length < 8) break; P.splice(bad, 1); F = solve(); }      // chips too small to be drawn go
  const a = []; for (const { L } of F) for (let q = 1; q + 1 < L.length; q++) for (const p of [L[0], L[q], L[q + 1]]) a.push(p.x, p.y, p.z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
}
export const rockGeo = (seed = 1) => faceted(stoneGeo(seed), { crease: 12, seed, tone: 0.13 });
// a broken board: jagged at one end or both
export function boardGeo(seed = 1, { len = 1, w = 0.24, t = 0.07, both = true } = {}) {
  const r = srand(seed), sh = new THREE.Shape(), n = 5, jag = (x, s) => Array.from({ length: n + 1 }, (_, i) => [x + s * (i % 2 ? 1 : -0.4) * (0.05 + 0.13 * r()) * len, lerp(-w / 2, w / 2, i / n)]), A = jag(len / 2, 1), B = both ? jag(-len / 2, -1) : [[-len / 2, -w / 2], [-len / 2, w / 2]]; sh.moveTo(...B[0]); for (const q of A) sh.lineTo(...q); for (const q of B.slice().reverse()) sh.lineTo(...q); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); return faceted(g, { seed, tone: 0.08 });
}
function splinterGeo(seed) { const r = srand(seed), P = [[-0.5, 0, 0], [0.5, 0.02, 0.01], [-0.12, 0.05, 0.03], [-0.08, -0.045, 0.035], [-0.1, 0.0, -0.055]].map(q => V(q[0], q[1] * (0.8 + 0.5 * r()), q[2] * (0.8 + 0.5 * r()))), T = [[0, 3, 2], [0, 4, 3], [0, 2, 4], [1, 2, 3], [1, 3, 4], [1, 4, 2]], a = []; for (const t of T) for (const i of t) a.push(P[i].x, P[i].y, P[i].z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return faceted(g, { seed }); }
function paperGeo(seed) { const r = srand(seed), g = new THREE.PlaneGeometry(1, 0.72, 6, 1), p = g.attributes.position, k = 0.25 + 0.5 * r(); for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, k * (x * x - 0.12) + 0.12 * Math.sin(x * 6) * p.getY(i)); } g.deleteAttribute('uv'); return faceted(g, { crease: 60, seed, tone: 0.02 }); }
function glassGeo(seed) { const r = srand(seed), sh = new THREE.Shape(), n = 3 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const a = (i + r() * 0.7) / n * 6.283, q = 0.32 + 0.35 * r(); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * 1.3, Math.sin(a) * q); } sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); g.deleteAttribute('uv'); return faceted(g, { seed, tone: 0.06 }); }
// a feather: a leaf bent along its quill, one edge torn
function featherGeo(seed) { const r = srand(seed), n = 9, P = [], bend = 0.16 + 0.14 * r(), W = 0.13 + 0.05 * r(), row = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, x = u - 0.5, w = W * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.96)), 0.7), y = bend * (4 * x * x - 0.4), t = i % 3 === 1 ? 0.72 : 1; return [[x, y + 0.05, -w * t], [x, y, 0], [x, y + 0.05, w * (0.8 + 0.2 * r())]]; }); const tri = (...q) => { for (const p of q) P.push(...p); }; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = row[i][s], b = row[i][s + 1], c = row[i + 1][s], d = row[i + 1][s + 1]; tri(a, b, d); tri(a, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return faceted(g, { crease: 70, seed, tone: 0.02 }); }
const KINDS = {
  feather: { geo: [1, 2, 3].map(s => () => featherGeo(s)), color: ['#FFFFFF', '#B9B0D6'], cols: ['#ffffff', '#FFF8EA', '#F1ECFA'], ink: '#3A2E4E', side: THREE.DoubleSide, hull: 0.02 },
  leaf: { geo: [1, 2, 3].map(s => () => featherGeo(s)), color: ['#8CBF6E', '#4E7F5E'], cols: ['#ffffff', '#D8F0A8', '#A8D89A'], ink: '#1E3A34', side: THREE.DoubleSide, hull: 0.02 },
  rock: { geo: [1, 2, 3].map(s => () => rockGeo(s)), color: ['#B39C80', '#6E5A50'], cols: ['#ffffff', '#EAD9C4', '#C9B6A8'], hull: 0.03, ink: '#2A1A20' },
  stone: { geo: [1, 2, 3].map(s => () => rockGeo(s)), color: ['#F1E3CC', '#A794C8'], cols: ['#ffffff', '#F6DFC8', '#E4D3E4'], hull: 0.026, ink: '#33264E' },
  steel: { geo: [4, 5, 6].map(s => () => rockGeo(s)), color: ['#D3D8E4', '#6D7095'], cols: ['#ffffff', '#E3E7F1', '#C6CCDD'], hull: 0.034, ink: '#1E1836' },
  iron: { geo: [4, 5].map(s => () => rockGeo(s)), color: ['#6A6880', '#2E2A40'], cols: ['#ffffff', '#D4D0E2', '#A9A3BE'], hull: 0.03, ink: '#14101C' },
  board: { geo: [1, 2, 3].map(s => () => boardGeo(s)), color: ['#E3C391', '#8E6A62'], cols: ['#ffffff', '#F3D9B4', '#D3AE84'], hull: 0.02, ink: '#3A2028' },
  timber: { geo: [4, 5, 6].map(s => () => boardGeo(s, { len: 1, w: 0.2, t: 0.12 })), color: ['#96623F', '#55323A'], cols: ['#ffffff', '#E8C9AE', '#C79C80'], hull: 0.02, ink: '#2A1620' },
  tile: { geo: [7, 8, 9].map(s => () => boardGeo(s, { len: 0.72, w: 0.5, t: 0.09 })), color: ['#D8653F', '#8E3A42'], cols: ['#ffffff', '#F0C0A4', '#D99A84'], hull: 0.02, ink: '#3A1620' },
  splinter: { geo: [1, 2, 3].map(s => () => splinterGeo(s)), color: ['#F0D6A6', '#A47C66'], cols: ['#ffffff', '#D9B48A', '#FFF0CE'], hull: 0.012, ink: '#3A2028' },
  paper: { geo: [1, 2].map(s => () => paperGeo(s)), color: ['#FFFBEF', '#CFC6DC'], cols: ['#ffffff', '#FFF3DC'], ink: '#4A3A4E', side: THREE.DoubleSide },
  glass: { geo: [1, 2, 3].map(s => () => glassGeo(s)), color: ['#F4FBFF', '#A9BEDC'], cols: ['#ffffff', '#E4F1FA'], hull: 0.012, ink: '#46517A' },
};

// ---- a torn ring -----------------------------------------------------------------------------------------------------------------------------
const RFS = /* glsl */`uniform vec4 uR; uniform vec4 uC; uniform vec3 uCol; uniform vec3 uCol2; uniform vec4 uMode; varying vec2 vQ;      // uR: radius (0..1), width, tear, seed; uC: alpha, lines, turn, -
  float h( float n ) { return fract( sin( n * 127.1 + uR.w * 31.7 ) * 43758.5 ); } float nz( float u, float m, float o ) { float x = u * m, i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( h( mod( i, m ) + o ), h( mod( i + 1.0, m ) + o ), f ); }      // m whole waves a turn, so the ring closes without a seam
  void main() { float r = length( vQ ), a = atan( vQ.y, vQ.x ) / 6.2831853 + 0.5 + uC.z / 97.0; float n1 = nz( a, 32.0, 0.0 ), n2 = nz( a, 165.0, 211.0 ), n3 = nz( a, 12.0, 405.0 );
    float w = uR.y * ( 0.25 + 0.95 * n1 + 0.35 * ( n2 - 0.5 ) ) * smoothstep( uR.z - 0.1, uR.z + 0.3, n3 * 0.78 + n1 * 0.22 ), c = uR.x + ( n1 - 0.5 ) * uR.y * 0.8, d = abs( r - c ) - w * 0.5, f = fwidth( r ); float al = 1.0 - smoothstep( -f, f, d );
    float inner = 1.0 - smoothstep( -f, f, abs( r - c + w * 0.22 ) - w * 0.16 ); vec3 col = mix( uCol, uCol2, inner );
    for ( int i = 0; i < 3; i ++ ) { float fi = float( i ), g = nz( a, 10.0 + 5.0 * fi, 500.0 + 40.0 * fi ), rr = uR.x * ( 0.93 - 0.085 * fi + 0.02 * ( nz( a, 16.0, 700.0 + 20.0 * fi ) - 0.5 ) ), lw = uR.y * 0.06 * uC.y * smoothstep( 0.42, 0.75, g ); al = max( al, 1.0 - smoothstep( lw - f, lw + f, abs( r - rr ) ) ) ; }
    if ( al * uC.x < 0.01 ) discard; if ( uMode.x > 0.5 && uMode.x < 1.5 ) col = vec3( 0.06, 0.05, 0.08 ); gl_FragColor = vec4( col, al * uC.x ); }`;
const ringMat = () => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: RFS, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uR: { value: new THREE.Vector4(0.9, 0.1, 0.3, 0) }, uC: { value: new THREE.Vector4(1, 1, 0, 0) }, uCol: { value: rgb('#FFFDF4') }, uCol2: { value: rgb('#CFC5E8') }, uMode: LIGHT.uMode } });

const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), _p = V(), _ax = V();
// cam: the camera of the film; X.end() asks it how large a cloud is in the picture and gives the large ones their small lobes
export function makeFx({ puffs = 520, shards = 160, rings = 8, cam = null } = {}) {
  const G = new THREE.Group(), X = { group: G };
  // puffs: fill and line share their places
  const pal = []; for (const k of PALS) for (let i = 0; i < 3; i++) pal.push(rgb(DUST[k][i])); X.palette = pal; const fillM = new THREE.ShaderMaterial({ vertexShader: PVS(false), fragmentShader: PFS, transparent: true, uniforms: { ...LIGHT, uPal: { value: pal } } }), lineP = new THREE.ShaderMaterial({ vertexShader: PVS(true), fragmentShader: PLF, side: THREE.BackSide, transparent: true, uniforms: { ...LIGHT } });
  const balls = (detail, max) => { const g = new THREE.IcosahedronGeometry(1, detail), a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aP', a); const f = new THREE.InstancedMesh(g, fillM, max), l = new THREE.InstancedMesh(g, lineP, max); l.instanceMatrix = f.instanceMatrix; f.renderOrder = -2; l.renderOrder = -1; for (const m of [f, l]) { m.frustumCulled = false; G.add(m); } return { f, l, a, n: 0, max }; }, big = balls(6, puffs), bud = balls(3, puffs * 4); let Pf = [], Mt = [];
  const place = (B, x, y, z, r, q, squash, sink) => { if (B.n >= B.max) return; _m.makeScale(r, r * squash, r); _m.setPosition(x, y, z); B.f.setMatrixAt(B.n, _m); B.a.setXYZW(B.n++, q.p, q.line, sink, q.gone); };
  // pieces
  const pool = {}; for (const [k, K] of Object.entries(KINDS)) pool[k] = K.geo.map(f => { const g = f(), m = new THREE.InstancedMesh(g, cel({ color: K.color[0], shade: K.color[1], dye: EDGE(1.1, K.ink), side: K.side ?? THREE.FrontSide, at: 0.05 }), shards); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(shards * 3).fill(1), 3); m.frustumCulled = false; m.layers.enable(SHADOW_LAYER); if (K.hull) hull(m, { w: K.hull, min: 1.2, max: 9, color: K.ink, smooth: true }); G.add(m); return { m, n: 0 }; });
  const lineM = inkMat({ w: 1, min: 0.6, max: 22, fade: 1, bias: [0, 0] }), lines = new THREE.Mesh(new THREE.BufferGeometry(), lineM); lines.frustumCulled = false; lines.renderOrder = 5; G.add(lines);
  const rg = new THREE.PlaneGeometry(2, 2), RG = Array.from({ length: rings }, () => { const m = new THREE.Mesh(rg, ringMat()); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; G.add(m); return m; });
  let S = new Strokes(), nr = 0;
  const cols = {}; for (const [k, K] of Object.entries(KINDS)) cols[k] = K.cols.map(c => rgb(c));

  X.begin = () => { Pf = []; Mt = []; nr = 0; S = new Strokes(); for (const L of Object.values(pool)) for (const o of L) o.n = 0; return X; };
  // buds: 0 a plain ball, else the turn (rad) of the small lobes on it
  X.puff = (x, y, z, r, p = 'cream', squash = 0.92, sink = 0.35, gone = 0, buds = 0) => { if (r >= 0.002 && gone <= 0.98) Pf.push({ x, y, z, r, p: PALS.indexOf(p), line: DUST[p][3], squash, sink, gone, buds }); };
  X.cloud = (x, y, z, r, p = 'cream', yaw = 0, k = 1, lobes = 8, sink, gone = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < Math.min(lobes, LOBES.length); i++) { const [a, b, d, q] = LOBES[i]; X.puff(x + (a * c + d * s) * r * k, y + b * r, z + (-a * s + d * c) * r * k, q * r, p, 0.92, sink, gone, yaw + i * 1.7 + 0.001); } };
  // a burst of dust: o: at, n, r (m) or [a, b], dir (null: all round), spread (0 straight .. 1 any way), speed or [a, b] (m/s), drag, up (m/s), life (s), grow (s), stagger (s), flat (0..1: keeps low), box (spread of the places), pal, lobes (1: single balls), seed, floor
  X.dust = (dt, o = {}) => {
    if (dt < 0) return X; const { n = 24, seed = 1, spread = 0.6, drag = 2.4, up = 0.25, life = 1.6, grow = 0.18, stagger = 0.05, flat = 0.6, pal: p = 'cream', lobes = 6, floor = 0, hold = 0.55 } = o, r = srand(seed), at = v(o.at || [0, 0, 0]), d = o.dir ? v(o.dir).normalize() : null, bx = o.box || [0, 0, 0], R = Array.isArray(o.r) ? o.r : [(o.r ?? 0.3) * 0.6, (o.r ?? 0.3) * 1.25], SP = Array.isArray(o.speed) ? o.speed : [(o.speed ?? 3) * 0.3, o.speed ?? 3];
    for (let i = 0; i < n; i++) {
      const a = (i + r() * 0.8) / n * 6.2832, q = [r(), r(), r(), r(), r(), r(), r(), r()], t = dt - q[0] * stagger; if (t < 0) continue; const L = life * (0.7 + 0.6 * q[1]); if (t > L) continue; const gone = clamp((t / L - hold) / (1 - hold));      // it thins out in the air, it does not shrink to a ball
     
      _p.set(Math.cos(a), (q[2] * 2 - 0.5) * (1 - flat), Math.sin(a)); if (d) _p.multiplyScalar(spread).addScaledVector(d, 1 - spread * 0.4 + 0.3 * q[3]); _p.normalize(); const s = lerp(SP[0], SP[1], q[4]), m = s * (1 - Math.exp(-drag * t)) / drag, z = lerp(R[0], R[1], q[5] * q[5]) * overshoot(clamp(t / (grow * (0.8 + 0.6 * q[6]))), 0.7) * (1 - 0.3 * smooth(gone)); if (z < 0.004) continue;
      const x = at.x + (q[2] - 0.5) * bx[0] + _p.x * m, y = Math.max(floor + z * 0.35, at.y + (q[3] - 0.5) * bx[1] + _p.y * m + up * t), w = at.z + (q[7] - 0.5) * bx[2] + _p.z * m; if (lobes > 1) X.cloud(x, y, w, z, p, q[6] * 6.28, 0.85 + 0.3 * q[1], lobes, o.sink, gone); else X.puff(x, y, w, z, p, 0.92, o.sink, gone);
    } return X;
  };
  // pieces thrown: o: kind, at, n, size [a, b] (m), dir, spread, speed [a, b], up [a, b] (m/s), g, floor (null: none), spin, seed, box, life, drag, stretch (long boards), r0 (m from the middle where they start), gap [direction (rad, 1.57: +z), half width]: none fly there (towards the camera)
  X.shards = (dt, o = {}) => {
    if (dt < 0) return X; const { kind = 'rock', gap = null, n = 12, seed = 1, spread = 0.7, g = 9.8, spin = 9, life = 1e9, drag = 0.35, stagger = 0, wide = 1 } = o, floor = o.floor === undefined ? 0 : o.floor, L = pool[kind], r = srand(seed), at = v(o.at || [0, 0, 0]), d = o.dir ? v(o.dir).normalize() : null, bx = o.box || [0, 0, 0], Z = o.size || [0.04, 0.14], SP = o.speed || [1, 5], U = o.up || [1, 5], R0 = o.r0 || 0;
    for (let i = 0; i < n; i++) {
      const a = (i + r()) / n * 6.2832, q = Array.from({ length: 11 }, r), t = dt - q[10] * stagger; if (t < 0 || t > life * (0.7 + 0.6 * q[0])) continue; const P = L[i % L.length]; if (P.n >= shards || (gap && Math.abs(((a - gap[0] + 9.4248) % 6.2832) - 3.1416) < gap[1])) continue;
      _p.set(Math.cos(a), 0, Math.sin(a)); if (d) _p.multiplyScalar(spread).addScaledVector(d, 1); _p.normalize(); const s = lerp(SP[0], SP[1], q[1]), z = lerp(Z[0], Z[1], q[2] * q[2]), y0 = at.y + (q[3] - 0.5) * bx[1], vy = lerp(U[0], U[1], q[4]) + (d ? d.y * s : 0); let tl = 1e9; if (floor !== null && g > 0) tl = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * Math.max(0, y0 - floor - z * 0.3)))) / g;
      let y, th = t, ang; const vb = Math.max(0, (g * tl - vy)) * 0.28, tb = tl + 2 * vb / g; if (t < tl) { y = y0 + vy * t - g * t * t / 2; ang = t; } else if (t < tb) { const u = t - tl; y = floor + z * 0.3 + vb * u - g * u * u / 2; th = tl + u * 0.5; ang = tl + u * 0.5; } else { y = floor + z * 0.3; th = tl + (tb - tl) * 0.5; ang = th; }
      const m = R0 * (0.8 + 0.5 * q[0]) + s * (1 - Math.exp(-drag * th)) / drag; _ax.set(q[5] - 0.5, q[6] - 0.5, q[7] - 0.5).normalize(); _q.setFromAxisAngle(_ax, q[8] * 6.28 + ang * spin * (0.5 + q[9])); _s.set(z * wide, z, z); _m.compose(V(at.x + (q[7] - 0.5) * bx[0] + _p.x * m, y, at.z + (q[8] - 0.5) * bx[2] + _p.z * m), _q, _s); P.m.setMatrixAt(P.n, _m); const c = cols[kind][Math.floor(q[9] * 0.999 * cols[kind].length)]; P.m.instanceColor.setXYZ(P.n++, c.x, c.y, c.z);
    } return X;
  };
  // feathers: thrown out, stopped by the air at once, then they rock down.   o: at, n, size [a, b], speed [a, b], up, dir, spread, box, fall (m/s), seed, floor
  X.feathers = (dt, o = {}) => {
    if (dt < 0) return X; const { n = 30, seed = 1, spread = 1, fall = 0.34, floor = 0, drag = 3.4 } = o, r = srand(seed), at = v(o.at || [0, 0, 0]), d = o.dir ? v(o.dir).normalize() : null, bx = o.box || [0, 0, 0], Z = o.size || [0.05, 0.13], SP = o.speed || [1, 5];
    for (let i = 0; i < n; i++) { const q = Array.from({ length: 10 }, r), a = q[0] * 6.2832; _p.set(Math.cos(a), q[1] * 1.3 - 0.2, Math.sin(a)); if (d) _p.multiplyScalar(spread).add(d); _p.normalize(); const m = lerp(SP[0], SP[1], q[2]) * (1 - Math.exp(-drag * dt)) / drag, w = 1.7 + 1.5 * q[3], ph = q[4] * 6.28, sw = 0.12 * Math.min(1, dt * 1.6), y = at.y + (q[5] - 0.5) * bx[1] + _p.y * m - fall * (0.6 + 0.8 * q[6]) * Math.max(0, dt - 0.25) + 0.04 * Math.cos(2 * (dt * w + ph)) * Math.min(1, dt), z = lerp(Z[0], Z[1], q[7]), down = y < floor + 0.012; X.piece('feather', i, [at.x + (q[8] - 0.5) * bx[0] + _p.x * m + sw * Math.sin(dt * w + ph), Math.max(y, floor + 0.012), at.z + (q[9] - 0.5) * bx[2] + _p.z * m + sw * 0.6 * Math.cos(dt * w * 0.8 + ph)], down ? [0, ph, 0] : [0.5 * Math.cos(dt * w + ph) + 6 * q[1] * Math.exp(-dt * 3), ph + dt * (q[2] - 0.5), 0.9 * Math.sin(dt * w + ph) + 9 * q[3] * Math.exp(-dt * 3)], z, i); } return X;
  };
  // the hum: soft waves that run along a way through the air.   o: pts (two or more places), n lines, gap, amp, len (m of a wave), speed (m/s), t, w, alpha
  X.hum = (o = {}) => { const { n = 3, gap = 0.12, amp = 0.09, len = 1.1, speed = 1.6, t = 0, w = 0.012, color = '#FFF6DC', seed = 0 } = o, C = new THREE.CatmullRomCurve3(o.pts.map(v)), L = C.getLength(), N = Math.max(24, Math.round(L / len * 14)), up = v(o.up || [0, 1, 0]); for (let j = 0; j < n; j++) { const P = []; for (let i = 0; i <= N; i++) { const u = i / N, p = C.getPointAt(u), e = Math.sin(Math.PI * u) ** 0.6; p.addScaledVector(up, (j - (n - 1) / 2) * gap * e + amp * e * (0.6 + 0.4 * Math.sin(t * 2.3 + j)) * Math.sin((u * L - t * speed) / len * 6.2832 + j * 0.7 + seed)); P.push(p); } S.add(P, { w: w * (j === 1 ? 1.4 : 1), press: k => Math.sin(Math.PI * k) ** 0.5 * (0.6 + 0.4 * Math.sin(k * 23 + j * 2 + t * 3)), color }); } return X; };
  // stones that lie about: o: kind, at, n, r [from, to] (m) round it, arc [a, b] (rad, 0 = +z), size [a, b], seed, y
  X.rubble = (o = {}) => { const { kind = 'rock', n = 20, seed = 1 } = o, r = srand(seed), at = v(o.at || [0, 0, 0]), y = o.y ?? at.y, R = o.r || [1, 3], A = o.arc || [0, 6.2832], Z = o.size || [0.04, 0.2]; for (let i = 0; i < n; i++) { const a = lerp(A[0], A[1], (i + r()) / n), d = lerp(R[0], R[1], r()), z = lerp(Z[0], Z[1], r() ** 2.2); X.piece(kind, i, [at.x + Math.sin(a) * d, y + z * 0.32, at.z + Math.cos(a) * d], [r() * 6, r() * 6, r() * 6], [z * (1 + 0.4 * r()), z * 0.8, z], Math.floor(r() * 3)); } return X; };
  // one piece where it is told to be
  X.piece = (kind, i, p, q, s, col = 0) => { const L = pool[kind], P = L[i % L.length]; if (P.n >= shards) return X; _m.compose(v(p), q.isQuaternion ? q : _q.setFromEuler(new THREE.Euler(...q)), Array.isArray(s) ? V(...s) : _s.setScalar(s)); P.m.setMatrixAt(P.n, _m); const c = cols[kind][col % cols[kind].length]; P.m.instanceColor.setXYZ(P.n++, c.x, c.y, c.z); return X; };
  // a line in the air: pts, w (m)
  X.line = (pts, { w = 0.01, color = '#FFFDF4', press = taper(0.4, 0.4, 0.02) } = {}) => { S.add(pts.map(v), { w, press, color }); return X; };
  // parallel streaks that run along dir through a tube round `at`: o: at, dir, n, len [a, b], r [inner, outer] (m), span (m), speed (m/s), t, w [a, b], color(s), seed, bend
  X.streaks = (o = {}) => {
    const { n = 40, t = 0, speed = 12, span = 8, seed = 1, alpha = 1 } = o, r = srand(seed), at = v(o.at || [0, 0, 0]), d = v(o.dir || [1, 0, 0]).normalize(), a = V(0, 1, 0); if (Math.abs(d.y) > 0.9) a.set(1, 0, 0); a.cross(d).normalize(); const b = V().crossVectors(d, a), two = (x, d) => (Array.isArray(x) ? x : x ? [x * 0.4, x] : d), Ls = two(o.len, [0.6, 2.4]), Rr = two(o.r, [0.3, 1.6]), Ws = two(o.w, [0.004, 0.014]), C = o.colors || ['#FFFDF4', '#FFFFFF', '#F3E7D2'];
    for (let i = 0; i < n; i++) { const q = [r(), r(), r(), r(), r(), r()], an = q[0] * 6.2832, rad = lerp(Rr[0], Rr[1], Math.sqrt(q[1])), u = ((q[2] + t * speed / span * (0.7 + 0.6 * q[3])) % 1 + 1) % 1, L = lerp(Ls[0], Ls[1], q[4]) * alpha; if (L < 0.01) continue; const c = at.clone().addScaledVector(d, (u - 0.5) * span).addScaledVector(a, Math.cos(an) * rad).addScaledVector(b, Math.sin(an) * rad); S.add([c, c.clone().addScaledVector(d, L * 0.35), c.clone().addScaledVector(d, L * 0.7), c.clone().addScaledVector(d, L)], { w: lerp(Ws[0], Ws[1], q[5] * q[5]), press: taper(0.5, 0.3, 0.02), color: C[i % C.length] }); }
    return X;
  };
  // specks that hang in the air and glint: o: at, box, n, size, t, drift, color, seed
  X.motes = (o = {}) => { const { n = 60, t = 0, size = 0.012, seed = 1 } = o, r = srand(seed), at = v(o.at || [0, 1, 0]), bx = o.box || [4, 2, 4], C = o.colors || ['#FFFFFF', '#FFF0C8'], dr = o.drift || [0.05, 0.03, 0.02]; for (let i = 0; i < n; i++) { const q = [r(), r(), r(), r(), r()], w = (a, b, k) => ((a + b * t / bx[k]) % 1 + 1) % 1 - 0.5, p = V(at.x + w(q[0], dr[0] * (0.5 + q[3]), 0) * bx[0], at.y + w(q[1], dr[1] * (0.5 + q[4]), 1) * bx[1], at.z + w(q[2], dr[2], 2) * bx[2]), k = size * (0.4 + q[3] * q[3] * 1.4) * (0.55 + 0.45 * Math.sin(t * (3 + 4 * q[4]) + i)), c = C[i % C.length]; if (k < 0.0008) continue; Mt.push([p, k, q[4] * 1.2, c]); } return X; };
  // they are drawn when the camera stands where it should: one near the lens stays a speck of a few pixels, never a tile in front of a face
  const specks = () => { const px = cam ? 2 * Math.tan(cam.fov * Math.PI / 360) / 1080 : 0; for (const [p, k0, a, c] of Mt) { const d = cam ? p.distanceTo(cam.position) : 0; if (cam && d < 0.35) continue; const k = cam ? Math.min(k0, 4.6 * px * d) : k0; S.add([p.clone().add(V(-k * Math.cos(a), -k * Math.sin(a), 0)), p, p.clone().add(V(k * Math.cos(a), k * Math.sin(a), 0))], { w: k * 1.1, press: u => 1 - Math.abs(u * 2 - 1) * 0.85, color: c }); } };
  // a torn ring that opens: o: at, normal, r0, r1 (m), time (s) to open, width (share), tear, seed, alpha, color
  X.ring = (dt, o = {}) => { if (dt < 0 || nr >= rings) return X; const T = o.time ?? 0.5, u = clamp(dt / T); if (u >= 1 && !o.stay) return X; const m = RG[nr++], k = 1 - Math.pow(1 - u, 2.6), R = lerp(o.r0 ?? 0.2, o.r1 ?? 4, k) / 0.86; m.visible = true; m.position.copy(v(o.at || [0, 0, 0])); m.quaternion.setFromUnitVectors(V(0, 0, 1), v(o.normal || [0, 1, 0]).normalize()); m.scale.setScalar(R); const U = m.material.uniforms; U.uR.value.set(0.86, (o.width ?? 0.16) * (1 - 0.8 * u), lerp(o.tear ?? 0.25, 0.85, u * u), o.seed ?? 1); U.uC.value.set(o.alpha ?? 1, o.lines ?? 1, (o.turn ?? 0) + dt * 2, 0); rgb(o.color || '#FFFDF4', U.uCol.value); rgb(o.color2 || '#D6CCEC', U.uCol2.value); return X; };
  X.end = () => {
    specks(); big.n = bud.n = 0; if (cam) { const c = cam.position, px = 2 * Math.tan(cam.fov * Math.PI / 360) / 1080; for (const q of Pf) q.d = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); Pf.sort(Pf.some(q => q.gone > 0) ? (a, b) => b.d - a.d : (a, b) => a.d - b.d);      // what thins out is laid over what is behind it; else the near ones go first and save the rest
      for (const q of Pf) { place(big, q.x, q.y, q.z, q.r, q, q.squash, q.sink); const R = q.r / Math.max(q.d * px, 1e-6); if (!q.buds || R < 30) continue; const ca = Math.cos(q.buds), sa = Math.sin(q.buds), v = [(c.x - q.x) / q.d, (c.y - q.y) / q.d, (c.z - q.z) / q.d], k = R > 110 ? 1 : R > 60 ? 2 : 3; for (let b = 0; b < BUDS.length; b += k) { const [ax, ay, az, w, o] = BUDS[b], dx = ax * ca + az * sa, dz = az * ca - ax * sa; if (dx * v[0] + ay * v[1] + dz * v[2] < -0.3) continue; place(bud, q.x + dx * q.r * o, q.y + ay * q.r * o * q.squash, q.z + dz * q.r * o, q.r * w, q, q.squash, 0.16); } }
    } else for (const q of Pf) place(big, q.x, q.y, q.z, q.r, q, q.squash, q.sink);
    for (const B of [big, bud]) { B.f.count = B.l.count = B.n; B.f.instanceMatrix.needsUpdate = true; B.a.needsUpdate = true; B.f.visible = B.l.visible = B.n > 0; }
    for (const L of Object.values(pool)) for (const o of L) { o.m.count = o.n; o.m.visible = o.n > 0; if (o.m.userData.hullMesh) o.m.userData.hullMesh.count = o.n; o.m.instanceMatrix.needsUpdate = true; o.m.instanceColor.needsUpdate = true; }
    lines.geometry.dispose(); lines.visible = !S.empty; if (!S.empty) lines.geometry = S.geometry(); for (let i = nr; i < RG.length; i++) RG[i].visible = false; return X;
  };
  return X.begin().end();
}

// ---- a floor that gave way ---------------------------------------------------------------------------------------------------------------------
// boards broken round a point: the dark under them, pieces that stand up at the rim, cracks that run out. set(k): 0 whole .. 1 broken
export function makeCrater({ r = 1, n = 14, seed = 3, map = null, color = '#DDBE8E', shade = '#8E6A62', cracks = 11, lift = 1, hole = 0.6 } = {}) {
  const G = new THREE.Group(), q = srand(seed), ink = '#2E1722', dark = cel({ color: '#3A2029', flat: true, side: THREE.DoubleSide, bias: -3 }), deep = cel({ color: '#1E0F18', flat: true, side: THREE.DoubleSide, bias: -4 });
  const star = (R, m, k) => { const p = [0, 0, 0], id = []; for (let i = 0; i < m; i++) { const a = i / m * 6.2832, d = R * (i % 2 ? k * (0.6 + 0.6 * q()) : 0.8 + 0.5 * q()); p.push(Math.cos(a) * d, 0, Math.sin(a) * d * 0.9); id.push(0, 1 + (i + 1) % m, 1 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const a0 = new THREE.Mesh(star(r * 0.98, 30, 0.72), dark), a1 = new THREE.Mesh(star(r * hole, 24, 0.7), deep); a0.position.y = 0.006; a1.position.y = 0.009; a0.renderOrder = 1; a1.renderOrder = 1; G.add(a0, a1);
  const mat = cel({ color, shade, dye: EDGE(2, ink), at: 0.06 }), P = []; for (let i = 0; i < n; i++) { const a = (i + 0.5 * q()) / n * 6.2832, ring = i % 3 === 2 ? 0.62 : 0.94, len = r * lerp(0.42, 0.78, q()), g = boardGeo(seed * 31 + i, { len, w: r * lerp(0.2, 0.36, q()), t: 0.05, both: true }), m = new THREE.Mesh(g, mat); m.layers.enable(SHADOW_LAYER); hull(m, { w: 0.008, min: 1.3, max: 10, color: ink, smooth: true }); G.add(m); P.push({ m, a, d: r * ring * lerp(0.82, 1.12, q()), tilt: lerp(0.08, 0.62, q() * q()) * (ring < 0.8 ? 1.3 : 1), roll: (q() - 0.5) * 0.7, yaw: (q() - 0.5) * 0.7, late: q() * 0.25 }); }
  const S = new Strokes(); for (let i = 0; i < cracks; i++) { let a = (i + q() * 0.7) / cracks * 6.2832, x = Math.cos(a) * r * 0.6, z = Math.sin(a) * r * 0.6; const pts = [[x, 0.012, z]], m = 5 + Math.floor(q() * 5); for (let k = 0; k < m; k++) { const s = r * lerp(0.14, 0.34, q()); a += (q() - 0.5) * 1.0; x += Math.cos(a) * s; z += Math.sin(a) * s; pts.push([x, 0.012, z]); if (q() < 0.3) { const b = a + (q() < 0.5 ? 0.9 : -0.9); S.add([[x, 0.012, z], [x + Math.cos(b) * s * 0.6, 0.012, z + Math.sin(b) * s * 0.6]], { w: 0.5, color: ink, press: taper(0, 0.9, 0.05) }); } } S.add(pts, { w: 1, color: ink, press: taper(0, 0.95, 0.05) }); }
  const cr = S.mesh({ w: 0.035 * r, min: 0.8, max: 40, bias: [0.002, 0.004] }); G.add(cr);
  G.userData.set = k => { G.visible = k > 0.001; a0.scale.setScalar(clamp(k * 1.6)); a1.scale.setScalar(clamp(k * 1.4)); cr.material.uniforms.uGrow.value.set(-1, clamp(k * 1.2) * 1.02); for (const p of P) { const u = overshoot(clamp((k - p.late) / (1 - p.late)), 1.2); p.m.visible = u > 0.01; p.m.position.set(Math.cos(p.a) * p.d, 0.02 + (0.03 + Math.sin(p.tilt) * r * 0.2) * u * lift, Math.sin(p.a) * p.d); p.m.rotation.set(0, -p.a + p.yaw * u, 0, 'YXZ'); p.m.rotateZ(p.tilt * u * lift); p.m.rotateX(p.roll * u); } return G; };
  G.userData.boards = P; return G.userData.set(1), G;
}
