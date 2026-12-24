// Drawn lines in the scene. A stroke is a ribbon that always faces the camera: its width is given in metres and clamped in
// pixels, it swells and tapers like a pen's, it is pulled a hair towards the camera so that it lies on the surface it was
// drawn on. Many strokes are merged into one mesh (Strokes). edges(): the edges of hard geometry as strokes.
import * as THREE from 'three';
import { LIGHT, VERT_WORLD, MODE, rgb } from './cel.js';
import { WARP_GLSL, TEAR_GLSL } from './warp.js';

const VS = /* glsl */`
  attribute vec3 aDir; attribute vec4 aS; attribute vec3 aCol;      // aS: side (-1, 1), width factor, along (0..1), pull (m)
  uniform vec4 uW; uniform float uPx; uniform vec2 uGrow; varying vec3 vC; varying float vD; varying float vA; varying float vS;
  #ifdef USE_SKINNING
    #include <skinning_pars_vertex>
  #endif
  uniform vec4 uBias; ${WARP_GLSL}
  void main() {
    vec4 p = vec4( position, 1.0 ); vec3 d = aDir;
    #ifdef USE_SKINNING
      mat4 bx = getBoneMatrix( skinIndex.x ), by = getBoneMatrix( skinIndex.y ), bz = getBoneMatrix( skinIndex.z ), bw = getBoneMatrix( skinIndex.w );
      mat4 sm = skinWeight.x * bx + skinWeight.y * by + skinWeight.z * bz + skinWeight.w * bw; sm = bindMatrixInverse * sm * bindMatrix;
      p = sm * p; d = ( sm * vec4( d, 0.0 ) ).xyz;
    #endif
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; d = mat3( instanceMatrix ) * d;
    #endif
    #ifdef WARP
      vec3 w0 = ( modelMatrix * p ).xyz, w1 = w0 + normalize( mat3( modelMatrix ) * d ) * 0.004, n0 = vec3( 0.0, 1.0, 0.0 ), n1 = n0; warp( w0, n0 ); warp( w1, n1 ); vec4 mv = viewMatrix * vec4( w0, 1.0 ); vec3 dv = normalize( mat3( viewMatrix ) * ( w1 - w0 ) );
    #else
      vec4 mv = modelViewMatrix * p; vec3 dv = normalize( mat3( modelViewMatrix ) * d );
    #endif
    float z = -mv.z > 0.02 ? -mv.z : 0.25, px = uPx * z;      // an end behind the camera must not drag the line up from its floor
    float w = clamp( uW.x * aS.y, uW.y * px * min( 1.0, aS.y + 0.25 ), uW.z * px );      // the taper also thins the least width
    float fade = clamp( uW.x * aS.y / ( uW.y * px ), 0.0, 1.0 );
    vA = mix( 1.0, fade, uW.w );
    vec3 side = normalize( cross( dv, normalize( mv.xyz ) ) );
    mv.xyz += side * aS.x * w * 0.5;
    mv.xyz *= 1.0 - ( uBias.x + uBias.y / z + aS.w / z );
    vC = aCol; vD = z; vS = aS.z; gl_Position = projectionMatrix * mv;
  }`;
const FS = /* glsl */`
  uniform vec3 uTint; uniform float uAlpha; uniform vec2 uGrow; varying vec3 vC; varying float vD; varying float vA; varying float vS; uniform vec3 uFogCol; uniform vec4 uFogD; uniform vec4 uOver; ${MODE} ${TEAR_GLSL}
  void main() {
    tear();
    if ( vS < uGrow.x || vS > uGrow.y ) discard;
    vec3 c = mix( vC * uTint, uFogCol, clamp( ( vD - uFogD.x ) / uFogD.y, 0.0, 1.0 ) * uFogD.z );
    gl_FragColor = vec4( mix( mangaInk( c ), uOver.rgb, uOver.a ), uAlpha * vA );
  }`;
// o: w (m at factor 1), min, max (px), fade (0..1: a line thinner than min px also pales), alpha, bias [share of depth, m]
export function inkMat(o = {}) {
  const b = o.bias || [0.0012, 0.002];
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { ...LIGHT, uW: { value: new THREE.Vector4(o.w ?? 0.01, o.min ?? 1.2, o.max ?? 8, o.fade ?? 0.75) }, uTint: { value: rgb(o.tint || '#ffffff') }, uAlpha: { value: o.alpha ?? 1 }, uBias: { value: new THREE.Vector4(b[0], b[1], 0, 0) },
      uGrow: { value: new THREE.Vector2(-1, 2) }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) } } });
}

// a pen's pressure along a stroke: thin at both ends (in, out: shares of the length that taper)
export const taper = (a = 0.2, b = 0.35, lo = 0.12) => u => { const x = Math.min(1, a > 0 ? u / a : 1), y = Math.min(1, b > 0 ? (1 - u) / b : 1), k = Math.min(x, y); return lo + (1 - lo) * Math.sin(Math.PI / 2 * k); };

export class Strokes {
  constructor() { this.pos = []; this.dir = []; this.s = []; this.col = []; this.idx = []; this.bi = []; this.bw = []; }
  // pts: Vector3 | [x, y, z] list; o: w (factor), press (u -> factor), color, pull (m), bone: per point { i: [4], w: [4] } for a skinned stroke
  add(pts, { w = 1, press = null, color = '#3B2A5A', pull = 0, bone = null } = {}) {
    const c = rgb(color), n = pts.length, P = pts.map(p => (p.isVector3 ? p : new THREE.Vector3(...p))), L = [0]; if (n < 2) return this;
    for (let i = 1; i < n; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const len = L[n - 1] || 1, base = this.pos.length / 3, d = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      d.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); const u = L[i] / len, k = w * (press ? press(u) : 1);
      for (const s of [-1, 1]) { this.pos.push(P[i].x, P[i].y, P[i].z); this.dir.push(d.x, d.y, d.z); this.s.push(s, k, u, pull); this.col.push(c.x, c.y, c.z); if (bone) { this.bi.push(...bone[i].i); this.bw.push(...bone[i].w); } }
      if (i < n - 1) { const a = base + i * 2; this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.pos, 3); f('aDir', this.dir, 3); f('aS', this.s, 4); f('aCol', this.col, 3); g.setIndex(this.idx);
    if (this.bi.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.bi, 4)); f('skinWeight', this.bw, 4); }
    return g;
  }
  get empty() { return !this.idx.length; }
  mesh(o = {}) { const m = new THREE.Mesh(this.geometry(), o.mat || inkMat(o)); m.frustumCulled = false; m.renderOrder = o.order ?? 1; return m; }
}

// the hard edges of a geometry (angle between faces > deg) as strokes: a hand-ruled line, its ends a little past the corner
const _h = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
export function edges(S, geo, { m = null, deg = 24, w = 1, color = '#3B2A5A', over = 0.004, seed = 0, pull = 0, split = 0 } = {}) {
  const e = new THREE.EdgesGeometry(geo, deg), p = e.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 2) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); if (m) { a.applyMatrix4(m); b.applyMatrix4(m); }
    d.subVectors(b, a); const l = d.length(); if (l < 1e-5) continue; d.divideScalar(l); const r0 = _h(seed + i * 1.3), r1 = _h(seed + i * 2.1 + 5), r2 = _h(seed + i * 0.7 + 9);
    const o0 = Math.min(over, l * 0.04) * r0 * 2, o1 = Math.min(over, l * 0.04) * r1 * 2;
    const A = a.clone().addScaledVector(d, -o0), B = b.clone().addScaledVector(d, o1), k0 = 0.7 + 0.5 * r1, k1 = 0.7 + 0.5 * r2, n = split ? Math.max(1, Math.min(12, Math.ceil(l / split))) : 1, pts = [];
    for (let j = 0; j <= n; j++) pts.push(A.clone().lerp(B, j / n));
    S.add(pts, { w, press: u => k0 + (k1 - k0) * u, color, pull });
  }
  e.dispose(); return S;
}
