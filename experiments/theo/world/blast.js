// The blast of the clash, staged like a film explosion: a few hundred soft billowing puffs that fly out, slow down, grow, rise and
// cool (white -> yellow -> orange -> dark red -> smoke), burning debris on arcs with smoke trails, a white condensation dome and a
// flat shock ring as the shock leaves, a ring of dust that rolls out through the streets, sparks, and the light of the fire.
// Every puff is a camera-facing impostor of a lumpy sphere. Its edge, bumps and fire pattern come from a tileable 3D noise texture
// sampled in the puff's own frame, so a puff keeps its shape while it grows. Puffs are drawn back to front with premultiplied alpha.
// update(t, camera) is a pure function of time and returns { k, R, flash, burn } for the sky (light, shock radius, flash, fire radius).
import * as THREE from 'three';
import { srand, rr, lerp, clamp, smooth, TAU } from '../engine/util.js';
import { SKY, SKYU, SKY_GLSL } from './sky.js';
import { BOOM } from './clashfx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a tileable 64^3 noise texture: four independent value-noise fbm fields (R, G, B, A), built once per page
let NT = null;
export function noise3D(N = 64) {
  if (NT) return NT;
  const r = srand(91), n3 = N * N * N, data = new Uint8Array(n3 * 4), f = new Float32Array(n3), s3 = t => t * t * (3 - 2 * t);
  const sets = [[4, 8, 16, 32], [3, 6, 12, 24], [5, 10, 20], [6, 12, 24]], W = [0.5, 0.26, 0.15, 0.09];
  sets.forEach((ps, ch) => {
    f.fill(0);
    ps.forEach((p, o) => {
      const L = new Float32Array(p * p * p); for (let i = 0; i < L.length; i++) L[i] = r();
      const w = W[o], i0 = new Int32Array(N), i1 = new Int32Array(N), tt = new Float32Array(N);
      for (let i = 0; i < N; i++) { const u = (i / N) * p, k = Math.floor(u); i0[i] = k % p; i1[i] = (k + 1) % p; tt[i] = s3(u - k); }
      let idx = 0;
      for (let z = 0; z < N; z++) {
        const z0 = i0[z] * p * p, z1 = i1[z] * p * p, tz = tt[z];
        for (let y = 0; y < N; y++) {
          const y0 = i0[y] * p, y1 = i1[y] * p, ty = tt[y];
          for (let x = 0; x < N; x++, idx++) {
            const x0 = i0[x], x1 = i1[x], t = tt[x];
            const a = L[z0 + y0 + x0] + (L[z0 + y0 + x1] - L[z0 + y0 + x0]) * t, b = L[z0 + y1 + x0] + (L[z0 + y1 + x1] - L[z0 + y1 + x0]) * t;
            const c = L[z1 + y0 + x0] + (L[z1 + y0 + x1] - L[z1 + y0 + x0]) * t, d = L[z1 + y1 + x0] + (L[z1 + y1 + x1] - L[z1 + y1 + x0]) * t;
            const e = a + (b - a) * ty, g = c + (d - c) * ty; f[idx] += w * (e + (g - e) * tz);
          }
        }
      }
    });
    let lo = 1e9, hi = -1e9; for (let i = 0; i < n3; i++) { if (f[i] < lo) lo = f[i]; if (f[i] > hi) hi = f[i]; }
    for (let i = 0; i < n3; i++) data[i * 4 + ch] = Math.round(((f[i] - lo) / (hi - lo)) * 255);
  });
  const t = new THREE.Data3DTexture(data, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return (NT = t);
}

// the look of the blast; the film may change these (e.g. the day palette)
export const BLAST = {
  smokeD: new THREE.Color(0.03, 0.027, 0.027), smokeL: new THREE.Color(0.27, 0.255, 0.245), sky: new THREE.Color(0.32, 0.36, 0.44),
  dustD: new THREE.Color(0.13, 0.115, 0.1), dustL: new THREE.Color(0.5, 0.45, 0.38),
};

const PUFF_VS = /* glsl */`
  attribute vec4 aP; attribute vec4 aT; attribute vec4 aX;
  varying vec2 vUv; varying vec3 vC; varying float vS; varying vec4 vT; varying vec4 vX;
  void main() {
    vec3 R = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), Up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
    vec3 c = ( modelMatrix * vec4( aP.xyz, 1.0 ) ).xyz;
    vUv = position.xy; vC = c; vS = aP.w; vT = aT; vX = aX;
    vX.z = smoothstep( 120.0, 520.0, aP.w / max( length( c - cameraPosition ), 1.0 ) * projectionMatrix[ 1 ][ 1 ] * 540.0 );   // big on screen: add finer lumps
    gl_Position = projectionMatrix * viewMatrix * vec4( c + ( R * position.x + Up * position.y ) * aP.w, 1.0 );
  }`;
const PUFF_FS = /* glsl */`
  ${SKY_GLSL}
  uniform highp sampler3D uNoise; uniform float uTime, uFire, uCyan, uFireR; uniform vec3 uCentre, uSmokeD, uSmokeL, uSkyAmb, uDustD, uDustL;
  varying vec2 vUv; varying vec3 vC; varying float vS; varying vec4 vT; varying vec4 vX;
  vec3 ramp( float T ) {
    vec3 c = mix( vec3( 0.20, 0.045, 0.02 ), vec3( 0.95, 0.30, 0.06 ), smoothstep( 0.27, 0.47, T ) );
    c = mix( c, vec3( 1.35, 0.78, 0.26 ), smoothstep( 0.47, 0.72, T ) );
    return mix( c, vec3( 1.5, 1.38, 1.1 ), smoothstep( 0.74, 0.98, T ) );
  }
  void main() {
    float r2 = dot( vUv, vUv ); if ( r2 >= 1.0 ) discard;
    vec3 R = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), Up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ),
         B = vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] );
    float z = sqrt( 1.0 - r2 ); vec3 N = normalize( R * vUv.x + Up * vUv.y + B * z ), P = vC + N * vS * 0.8;
    // the puff's own noise frame: fixed to the puff, boiling slowly
    float sd = vT.y * 37.0; vec3 q = N * 0.42 + vec3( sd, sd * 0.61, sd * 1.37 ) + vec3( 0.0, -uTime * 0.05, uTime * 0.02 );
    vec4 n1 = texture( uNoise, q ), n2 = texture( uNoise, q * 2.7 + 0.37 );
    float e = 0.015, gx = texture( uNoise, q + R * e ).r - n1.r, gy = texture( uNoise, q + Up * e ).r - n1.r;
    float hgt = n1.r * 0.65 + n2.a * 0.35;                                   // the lumps as a height field: domes and crevices
    if ( vX.z > 0.0 ) hgt += ( texture( uNoise, q * 7.3 + 0.71 ).r - 0.5 ) * 0.4 * vX.z;
    float dens = z * 0.95 + ( hgt - 0.5 ) * 2.4 - 0.2;
    float a = smoothstep( 0.0, 0.45, dens ) * vX.x;
    if ( a < 0.003 ) discard;
    vec3 Nb = normalize( N - ( R * gx + Up * gy ) * ( 0.42 / e ) * 0.42 );
    // heat: the puff's temperature, hotter in the middle of the puff and on the domes, cooler at its rim and in the crevices
    float T = vT.x + ( hgt - 0.5 ) * 0.6 + ( n1.b - 0.5 ) * 0.34 - ( 1.0 - z ) * 0.34;
    vec3 fire = ramp( T );
    fire = mix( fire, vec3( 0.55, 1.05, 1.55 ) * ( 0.45 + 0.75 * smoothstep( 0.45, 0.95, T ) ), uCyan * vX.y * smoothstep( 0.4, 0.62, T ) );
    // smoke: sun on the lumps, darker deep in the cloud, sky from above, the fire's glow from inside
    float lit = clamp( ( dot( Nb, uSun ) * 0.6 + 0.45 ) * mix( 0.4, 1.0, vT.w ) * ( 0.5 + 0.8 * hgt ), 0.0, 1.0 );
    vec3 smoke = vT.z > 1.5 ? mix( uDustD, uDustL, lit ) : mix( uSmokeD, uSmokeL, lit );
    smoke += uSkyAmb * ( 0.5 + 0.5 * Nb.y ) * 0.14;
    vec3 toC = uCentre - P; float dc = length( toC );
    smoke += vec3( 1.0, 0.4, 0.12 ) * uFire * ( 0.25 + 0.75 * max( dot( Nb, toC / dc ), 0.0 ) ) * 0.6 / ( 1.0 + dc * dc / ( uFireR * uFireR + 1.0 ) ) * step( vT.z, 1.5 );
    smoke += vec3( 1.0, 0.3, 0.06 ) * smoothstep( 0.12, 0.3, T ) * 0.3;
    vec3 col = mix( smoke, fire, smoothstep( 0.25, 0.4, T ) );
    gl_FragColor = vec4( fogged( col, P ) * a, a );
  }`;

export class Blast {
  constructor(scene, C = SKY.C) {
    this.C = C.clone(); const r = srand(29), sun = SKY.sun; this.P = [];
    for (let i = 0; i < 320; i++) {                                          // billows
      const u = Math.pow(r(), 0.6), a = r() * TAU, z = r() * 2 - 1, sx = Math.sqrt(1 - z * z);
      const d = V(z * 0.85, sx * Math.sin(a), sx * Math.cos(a)).normalize();
      this.P.push({ kind: 0, d, Rm: 14 + 186 * u, k: rr(r, 2.2, 3.4), s0: rr(r, 17, 32) * (0.7 + 0.6 * u), tau: 0.75 + 2.2 * (1 - u) + rr(r, -0.15, 0.15),
        seed: r(), sun: clamp(0.5 + 0.5 * d.dot(sun) + 0.25 * d.y) * (0.25 + 0.75 * u), side: d.x < -0.1 ? 1 : 0 });
    }
    this.E = [];
    for (let i = 0; i < 24; i++) {                                           // burning debris on arcs, each with a smoke trail
      const a = r() * TAU, z = rr(r, -0.3, 0.9), sx = Math.sqrt(1 - z * z);
      this.E.push({ d: V(sx * Math.cos(a), z, sx * Math.sin(a)).normalize(), v: rr(r, 480, 700) });
      for (let j = 0; j < 20; j++) this.P.push({ kind: 1, e: i, j, seed: r() });
    }
    for (let i = 0; i < 140; i++) this.P.push({ kind: 2, a: (i / 70) * TAU + rr(r, -0.04, 0.04), row: i % 2, s0: rr(r, 10, 20), seed: r() });   // dust ring, two rows
    const N = this.P.length, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
    const attr = n => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage);
    this.aP = attr(4); this.aT = attr(4); this.aX = attr(4);
    geo.setAttribute('aP', this.aP); geo.setAttribute('aT', this.aT); geo.setAttribute('aX', this.aX); geo.instanceCount = 0;
    this.U = { uNoise: { value: noise3D() }, uTime: { value: 0 }, uFire: { value: 0 }, uCyan: { value: 0 }, uFireR: { value: 100 }, uCentre: { value: this.C.clone() },
      uSmokeD: { value: BLAST.smokeD }, uSmokeL: { value: BLAST.smokeL }, uSkyAmb: { value: BLAST.sky }, uDustD: { value: BLAST.dustD }, uDustL: { value: BLAST.dustL } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...SKYU, ...this.U }, vertexShader: PUFF_VS, fragmentShader: PUFF_FS,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
    // the condensation dome the shock leaves, with the bright rim of the shock
    this.shellU = { uK: { value: 0 }, uWil: { value: 0 }, uTime: { value: 0 }, uNoise: this.U.uNoise };
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: this.shellU,
      vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vL; void main() { vL = position; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vN = normalize( mat3( modelMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform highp sampler3D uNoise; uniform float uK, uWil, uTime; varying vec3 vN; varying vec3 vW; varying vec3 vL;
        void main() { float f = abs( dot( normalize( vN ), normalize( cameraPosition - vW ) ) );
          float n = texture( uNoise, vL * 0.9 + vec3( 0.0, uTime * 0.2, 0.0 ) ).g;
          float wil = uWil * smoothstep( 0.42, 0.68, n ) * ( 0.3 + 0.7 * pow( 1.0 - f, 1.4 ) );
          gl_FragColor = vec4( vec3( 1.0, 0.97, 0.93 ) * ( uK * pow( 1.0 - f, 6.0 ) * 0.22 * smoothstep( 0.3, 0.7, n ) + wil * 0.45 ), 1.0 ); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.shell.position.copy(this.C); this.shell.visible = false; this.shell.renderOrder = 4; scene.add(this.shell);
    // the flat shock ring across the punch (the clash is along X)
    this.discU = { uK: { value: 0 }, uTime: { value: 0 }, uNoise: this.U.uNoise };
    this.disc = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 192, 1), new THREE.ShaderMaterial({ uniforms: this.discU,
      vertexShader: `varying vec3 vL; varying vec3 vW; void main() { vL = position; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform highp sampler3D uNoise; uniform float uK, uTime; varying vec3 vL; varying vec3 vW;
        void main() { float r = length( vL.xy ), band = smoothstep( 0.78, 0.96, r ) * ( 1.0 - smoothstep( 0.975, 1.0, r ) ) * smoothstep( 0.25, 0.6, abs( normalize( cameraPosition - vW ).x ) );
          float n = texture( uNoise, vec3( vL.xy * 0.7, uTime * 0.25 ) ).r;
          gl_FragColor = vec4( vec3( 1.0, 0.96, 0.9 ) * band * ( 0.25 + 0.75 * smoothstep( 0.35, 0.7, n ) ) * uK, 1.0 ); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.disc.position.copy(this.C); this.disc.rotation.y = Math.PI / 2; this.disc.visible = false; this.disc.renderOrder = 4; scene.add(this.disc);
    // sparks
    const Ns = 200; this.sp = [];
    for (let i = 0; i < Ns; i++) { const u = r() * 2 - 1, a = r() * TAU, s2 = Math.sqrt(1 - u * u); this.sp.push({ d: V(Math.cos(a) * s2, u, Math.sin(a) * s2), v: rr(r, 140, 460), len: rr(r, 8, 26), w: rr(r, 0.3, 1.0) }); }
    const sg = new THREE.BufferGeometry(), idx = []; this.spPos = new Float32Array(Ns * 12); this.spCol = new Float32Array(Ns * 16);
    for (let i = 0; i < Ns; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    sg.setIndex(idx); sg.setAttribute('position', new THREE.BufferAttribute(this.spPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(this.spCol, 4));
    this.sparks = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.renderOrder = 6; scene.add(this.sparks);
    this.light = new THREE.PointLight('#FFD3A0', 0, 0, 2); this.light.position.copy(C); scene.add(this.light);
    this._o = []; this._f = V(0, 0, 0);
  }
  ejecta(e, t) { const D = (e.v / 1.2) * (1 - Math.exp(-1.2 * t)); return [e.d.x * D, e.d.y * D - 9 * t * t, e.d.z * D]; }
  update(t, camera) {
    const on = t >= 0; this.mesh.visible = this.shell.visible = this.disc.visible = on; this.sparks.visible = on && t < 1.7;
    if (!on) return null;
    const C = this.C, cam = camera.position, gy = C.y, Rs = BOOM.shock(t), f = camera.getWorldDirection(this._f), list = this._o; list.length = 0;
    const fire = clamp(1.3 * Math.exp(-t / 1.4)); let Rmax = 0;
    this.U.uTime.value = t; this.U.uFire.value = fire; this.U.uCyan.value = 1 - smooth(clamp((t - 0.1) / 0.6));
    for (const p of this.P) {
      let x, y, z, s, T, al = 1, sun = 0.75, side = 0;
      if (p.kind === 0) {
        const R = Math.max(2 + (p.Rm - 2) * (1 - Math.exp(-p.k * t)), 48 * (1 - Math.exp(-2.5 * t))), roll = p.d.y < 0 ? -p.d.y * R * 0.3 * smooth(clamp(t / 2.4)) : 0;
        x = p.d.x * R; y = p.d.y * R + 3.2 * t * t + roll; z = p.d.z * R;
        s = p.s0 * (0.25 + 0.75 * (1 - Math.exp(-3 * t))) * (1 + 0.25 * t); T = 1.1 * Math.exp(-t / p.tau); sun = p.sun; side = p.side; Rmax = Math.max(Rmax, R);
      } else if (p.kind === 1) {
        const e = this.E[p.e], age = p.j * 0.032, te = t - age; if (te <= 0.03) continue;
        [x, y, z] = this.ejecta(e, te); s = p.j === 0 ? 5 : 4 + 16 * age + 5 * Math.min(age, te);
        T = p.j === 0 ? 1.1 * Math.exp(-t / 2.2) : 0.95 * Math.exp(-age * 6) * Math.exp(-t / 2.5); al = p.j === 0 ? 1 : 0.85 * Math.exp(-age * 1.3);
      } else {
        const Rg = Rs > gy ? Math.sqrt(Rs * Rs - gy * gy) : 0; if (Rg < 20) continue;
        const Rr = Rg * (1 - 0.07 * p.row); x = Math.cos(p.a) * Rr; z = Math.sin(p.a) * Rr;
        s = (p.s0 + Rg * 0.045) * (0.45 + 0.55 * smooth(clamp((t - 0.25) / 1.2))); y = -gy + s * 0.4; T = 0; al = smooth(clamp((Rg - 20) / 60));
      }
      const dx = C.x + x - cam.x, dy = C.y + y - cam.y, dz = C.z + z - cam.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dx * f.x + dy * f.y + dz * f.z < -s) continue;                     // behind the camera
      al *= smooth(clamp((d / s - 0.7) / 0.8));                              // the camera is in or at the puff
      if (al < 0.01) continue;
      list.push([d, x, y, z, s, T, p.seed, p.kind, sun, al, side]);
    }
    list.sort((a, b) => b[0] - a[0]);                                        // back to front
    const A = this.aP.array, B = this.aT.array, X = this.aX.array;
    for (let i = 0; i < list.length; i++) {
      const q = list[i], j = i * 4;
      A[j] = q[1]; A[j + 1] = q[2]; A[j + 2] = q[3]; A[j + 3] = q[4];
      B[j] = q[5]; B[j + 1] = q[6]; B[j + 2] = q[7]; B[j + 3] = q[8];
      X[j] = q[9]; X[j + 1] = q[10]; X[j + 2] = 0; X[j + 3] = 0;
    }
    this.mesh.geometry.instanceCount = list.length; this.aP.needsUpdate = this.aT.needsUpdate = this.aX.needsUpdate = true;
    this.mesh.position.copy(C); this.U.uFireR.value = Math.max(Rmax, 20);
    // shock: the dome and its rim, the ring across the punch
    this.shell.scale.setScalar(Math.max(Rs, 1)); this.shellU.uK.value = clamp(t / 0.05) * (1 - smooth(clamp((t - 0.4) / 1.2))); this.shellU.uTime.value = t;
    this.shellU.uWil.value = smooth(clamp((t - 0.03) / 0.08)) * (1 - smooth(clamp((t - 0.16) / 0.5)));
    this.disc.scale.setScalar(Math.max(BOOM.disc(t), 1)); this.discU.uK.value = clamp(t / 0.04) * (1 - smooth(clamp((t - 0.15) / 0.9))); this.discU.uTime.value = t;
    // sparks
    const c = V(0, 0, 0), a = V(0, 0, 0), w = V(0, 0, 0);
    this.sp.forEach((sp, i) => {
      const dist = (sp.v / 2.2) * (1 - Math.exp(-t * 2.2)), v = sp.v * Math.exp(-t * 2.2), L = Math.min(sp.len * (0.3 + v / 150), dist);
      c.copy(C).addScaledVector(sp.d, dist); a.copy(c).addScaledVector(sp.d, -L);
      w.subVectors(cam, c).cross(sp.d).normalize().multiplyScalar(sp.w * (1 + dist * 0.004));
      this.spPos.set([a.x - w.x, a.y - w.y, a.z - w.z, a.x + w.x, a.y + w.y, a.z + w.z, c.x - w.x, c.y - w.y, c.z - w.z, c.x + w.x, c.y + w.y, c.z + w.z], i * 12);
      const al = clamp(1 - t / 1.5) * (t < 0.02 ? 0 : 1), cg = lerp(0.95, 0.55, clamp(t)), cb = lerp(0.8, 0.25, clamp(t / 0.8));
      this.spCol.set([1, cg, cb, 0, 1, cg, cb, 0, 1, cg, cb, al, 1, cg, cb, al], i * 16);
    });
    this.sparks.geometry.attributes.position.needsUpdate = true; this.sparks.geometry.attributes.color.needsUpdate = true;
    return { k: BOOM.light(t), R: Rs, flash: BOOM.flash(t), burn: Rmax * 1.1 + 10 };
  }
}
