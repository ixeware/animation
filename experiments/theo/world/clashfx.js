// Effects for flying fights (clash10): the aura (a flickering glow round a figure's silhouette, grown from the ink hulls), the
// trail of light a flyer leaves along his path, the explosion of the clash (fireball in toon bands of the two energies, shock
// sphere, the shock disc across the punch, a ring of cloud, dust off the city, smoke, sparks, light) and 2D lightning.
// Every update is a pure function of time.
import * as THREE from 'three';
import { U } from '../engine/toon.js';
import { srand, rr, lerp, clamp, smooth, TAU } from '../engine/util.js';
import { cloudMat, cloudGeo, SKY } from './sky.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOISE = /* glsl */`
  float hh( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float vn( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( mix( hh( i ), hh( i + vec3( 1, 0, 0 ) ), f.x ), mix( hh( i + vec3( 0, 1, 0 ) ), hh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                mix( mix( hh( i + vec3( 0, 0, 1 ) ), hh( i + vec3( 1, 0, 1 ) ), f.x ), mix( hh( i + vec3( 0, 1, 1 ) ), hh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
  float fbm( vec3 p ) { return vn( p ) * 0.55 + vn( p * 2.1 + 3.1 ) * 0.3 + vn( p * 4.3 + 7.7 ) * 0.15; }`;

// ---- aura: additive hulls on every outlined part of a figure, wider than the ink and flickering --------------------------------
function auraMat(w, color, flick) {
  return new THREE.ShaderMaterial({
    uniforms: { uRes: U.uRes, uTime: U.uTime, uW: { value: w }, uCol: { value: new THREE.Color(color) }, uK: { value: 0 }, uFl: { value: flick } },
    vertexShader: /* glsl */`
      attribute vec3 onormal; uniform vec2 uRes; uniform float uTime, uW, uFl; varying float vF;
      ${NOISE}
      void main() {
        vec4 mv = modelViewMatrix * vec4( position, 1.0 ), clip = projectionMatrix * mv;
        vec3 n = normalize( normalMatrix * onormal ); vec2 sn = ( projectionMatrix * vec4( n, 0.0 ) ).xy * uRes; float l = length( sn ); sn = l > 1e-5 ? sn / l : vec2( 0.0 );
        vec3 wp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        float f = fbm( wp * 7.0 + vec3( uTime * 3.0, -uTime * 11.0, uTime * 2.0 ) ); vF = f;
        float px = uW * ( 1.0 - uFl + uFl * 1.9 * f );
        clip.xy += sn * px * 2.0 / uRes * clip.w; gl_Position = clip;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK; varying float vF; void main() { gl_FragColor = vec4( uCol * uK * ( 0.45 + 0.8 * vF ), 1.0 ); }`,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
}
export function makeAura(root, { color = '#6FE2FF', core = '#E8FBFF', w = 15 } = {}) {
  const outer = auraMat(w, color, 0.75), inner = auraMat(w * 0.38, core, 0.5), list = [];
  root.traverse(o => { if (o.isMesh && !o.userData.outline && !o.userData.aura && !o.userData.inkLine && o.children.some(c => c.userData.outline)) list.push(o); });
  for (const m of list) for (const mat of [outer, inner]) { const a = new THREE.Mesh(m.geometry, mat); a.userData.aura = true; a.frustumCulled = false; a.renderOrder = 5; m.add(a); }
  return { set(k, kin = k * 0.6) { outer.uniforms.uK.value = k * 0.6; inner.uniforms.uK.value = kin * 0.6; } };
}

// ---- a trail of light: a tube along the flyer's path behind him, bright down its middle, streaked, fading to the tail -------------
export class Trail {
  constructor(color, { n = 56, sides = 12, core = '#FFFFFF' } = {}) {
    this.n = n; this.sides = sides; const g = new THREE.BufferGeometry(), N = n * sides;
    this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); const uv = new Float32Array(N * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { uv[(i * sides + j) * 2] = i / (n - 1); uv[(i * sides + j) * 2 + 1] = j / sides; }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color(core) }, uK: { value: 1 }, uTime: U.uTime },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4( position, 1.0 ); vN = normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uCol, uCore; uniform float uK, uTime; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        ${NOISE}
        void main() {
          float f = abs( dot( normalize( vN ), normalize( vV ) ) ), u = vUv.x;
          float streak = 0.55 + 0.45 * vn( vec3( u * 22.0 - uTime * 30.0, vUv.y * 9.0, 0.0 ) ) + 0.35 * vn( vec3( u * 60.0 - uTime * 70.0, vUv.y * 17.0, 3.0 ) );
          float a = pow( f, 1.6 ) * pow( 1.0 - u, 1.4 ) * smoothstep( 0.03, 0.16, u ) * streak * uK;
          gl_FragColor = vec4( mix( uCol, uCore, smoothstep( 0.7, 0.98, f ) * ( 1.0 - u ) ) * a, 1.0 );
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  // at(s): the path s seconds ago (s from 0 to span); r: radius at the head
  update(at, span, { r = 0.55, k = 1 } = {}) {
    const n = this.n, S = this.sides, P = [], T = V(0, 0, 0), A = V(0, 0, 0), B = V(0, 0, 0), up = V(0, 1, 0);
    for (let i = 0; i < n; i++) P.push(at(span * i / (n - 1)));
    for (let i = 0; i < n; i++) {
      T.subVectors(P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]).normalize(); A.crossVectors(T, Math.abs(T.y) > 0.95 ? V(1, 0, 0) : up).normalize(); B.crossVectors(T, A);
      const u = i / (n - 1), rad = r * (0.3 + 0.7 * Math.pow(1 - u, 0.5)) * (1 + 0.25 * Math.sin(u * 30));
      for (let j = 0; j < S; j++) { const a = j / S * TAU, c = Math.cos(a), s = Math.sin(a), o = (i * S + j) * 3; const nx = A.x * c + B.x * s, ny = A.y * c + B.y * s, nz = A.z * c + B.z * s; this.pos.set([P[i].x + nx * rad, P[i].y + ny * rad, P[i].z + nz * rad], o); this.nor.set([nx, ny, nz], o); }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.normal.needsUpdate = true; this.mat.uniforms.uK.value = k; this.mesh.visible = k > 0.001;
  }
}

// ---- the explosion ------------------------------------------------------------------------------------------------------------------
const col = h => new THREE.Color(h);
export const BOOM = {
  fire: t => 150 * (1 - Math.exp(-2 * t)) + 8 * t,          // fireball radius (m)
  shock: t => 700 * (1 - Math.exp(-t * 1.1)),                // the shock sphere
  disc: t => 900 * (1 - Math.exp(-t * 1.5)),                  // the disc across the punch
  light: t => t < 0 ? 0 : 1.2 * Math.exp(-4 * t) + 0.35 * Math.exp(-0.6 * t),
  flash: t => (t < 0 ? 0 : 1.0 * Math.exp(-t * 10)),
};
export class Boom {
  constructor(scene, C = SKY.C) {
    this.C = C.clone(); const g = this.group = new THREE.Group(); g.position.copy(C); scene.add(g); g.visible = false;
    // fireball: toon bands from white-hot to red, Theo's cyan on his side and the rival's orange on his, eaten by smoke as it cools
    this.fireU = { uTime: { value: 0 }, uCool: { value: 0 }, uGrow: { value: 0 }, uDis: { value: 0 }, uWarm: { value: 0 }, uHot: { value: 0 }, uSun: { value: SKY.sun } };
    const fire = new THREE.ShaderMaterial({
      uniforms: this.fireU,
      vertexShader: `uniform float uTime, uGrow; varying vec3 vN; varying vec3 vW; varying float vD; ${NOISE}
        void main() { vec3 n = normalize( position ); float d = fbm( n * 2.6 + vec3( 0.0, -uTime * 0.6, uTime * 0.3 ) ); vD = d;
          vec3 p = n * ( 1.0 + ( d - 0.5 ) * 0.42 * uGrow ); vec4 w = modelMatrix * vec4( p, 1.0 ); vW = w.xyz; vN = normalize( mat3( modelMatrix ) * n ); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uCool, uDis, uWarm, uHot; uniform vec3 uSun; varying vec3 vN; varying vec3 vW; varying float vD; ${NOISE}
        void main() {
          vec3 N = normalize( vN ), Vv = normalize( cameraPosition - vW ); float f = gl_FrontFacing ? max( dot( N, Vv ), 0.0 ) : 0.9;   // seen from inside: glowing folds in the smoke
          float n2 = fbm( vW * 0.05 + vec3( uTime * 0.4 ) );
          if ( n2 < uDis ) discard;
          float b = f * 0.7 + vD * 0.45 + n2 * 0.25 - uCool;
          float side = smoothstep( -0.1, 0.1, N.x + ( n2 - 0.5 ) * 1.2 + uWarm * 1.4 );     // a hard line between the two colours of the clash; his fire eats Theo's as it cools
          float sl = ( dot( N, uSun ) * 0.5 + 0.5 + ( n2 - 0.5 ) * 0.35 ) * ( gl_FrontFacing ? 1.0 : 0.6 );
          vec3 smoke = ( sl > 0.62 ? vec3( 0.36, 0.28, 0.32 ) : sl > 0.4 ? vec3( 0.19, 0.14, 0.19 ) : vec3( 0.08, 0.06, 0.1 ) );
          vec3 hot = mix( vec3( 0.42, 0.84, 1.05 ), vec3( 1.08, 0.8, 0.3 ), side ), mid = mix( vec3( 0.14, 0.48, 0.98 ), vec3( 1.05, 0.4, 0.1 ), side ), edge = mix( vec3( 0.08, 0.16, 0.5 ), vec3( 0.62, 0.12, 0.06 ), side );
          smoke += edge * 0.35 * smoothstep( 0.12, 0.3, b );          // a glow just under the fire
          vec3 c = b > 0.92 + uHot ? vec3( 1.35, 1.3, 1.2 ) : b > 0.8 ? hot : b > 0.55 ? mid : b > 0.32 ? edge : smoke;
          gl_FragColor = vec4( c, 1.0 );
        }`,
    });
    fire.side = THREE.DoubleSide; this.fire = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), fire); g.add(this.fire);
    // shock sphere: only its rim shows, like the edge of a lens
    this.shellU = { uK: { value: 0 }, uNear: { value: 0 }, uTime: { value: 0 } };
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: this.shellU,
      vertexShader: `varying vec3 vN; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vN = normalize( mat3( modelMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uK, uNear, uTime; varying vec3 vN; varying vec3 vW; ${NOISE} void main() { float f = abs( dot( normalize( vN ), normalize( cameraPosition - vW ) ) );
        float wall = uNear * ( 0.1 + 0.3 * smoothstep( 0.45, 0.75, fbm( vW * 0.03 + vec3( 0.0, uTime * 3.0, 0.0 ) ) ) );
        gl_FragColor = vec4( vec3( 1.0, 0.95, 0.88 ) * ( uK * ( pow( 1.0 - f, 6.0 ) * 0.9 + pow( 1.0 - f, 2.0 ) * 0.05 ) + wall ), 1.0 ); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(this.shell);
    // the disc across the punch: a hard bright ring with a glow inside it
    this.discU = { uK: { value: 0 } };
    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.discU,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
      fragmentShader: `uniform float uK; varying vec2 vUv; ${NOISE} void main() { float r = length( vUv ), a = atan( vUv.y, vUv.x ); float w = 0.012 + 0.01 * vn( vec3( a * 9.0, 0.0, 1.0 ) );
        float ring = smoothstep( 1.0 - w * 3.0, 1.0 - w, r ) * ( 1.0 - smoothstep( 1.0 - w * 0.5, 1.0, r ) ), fill = smoothstep( 0.3, 1.0, r ) * ( 1.0 - smoothstep( 0.97, 1.0, r ) ) * 0.12;
        gl_FragColor = vec4( vec3( 1.0, 0.92, 0.8 ) * uK * ( ring * 2.2 + fill ), 1.0 ); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); this.disc.rotation.y = Math.PI / 2; g.add(this.disc);
    // a ring of cloud thrown out along the shock (the condensation ring), and one of dust where the shock meets the city
    this.ringMat = cloudMat({ cl: col('#FFF4EA'), cm: col('#F2C9CF'), cs: col('#A9A9D8'), cb: col('#9294C8'), transparent: true });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 16, 160), this.ringMat); this.ring.rotation.x = Math.PI / 2; g.add(this.ring);
    this.dustMat = cloudMat({ cl: col('#9C847C'), cm: col('#76626A'), cs: col('#4A4058'), cb: col('#3C344A'), transparent: true });
    this.dust = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 20, 160), this.dustMat); this.dust.rotation.x = Math.PI / 2; g.add(this.dust);
    // smoke round the fireball as it cools: dark puffs lit orange from inside
    this.smokeMat = cloudMat({ cl: col('#584A58'), cm: col('#3A3042'), cs: col('#221C2C'), cb: col('#1A1622'), rim: col('#8A6A72') });
    const r = srand(13); this.puffs = [];
    for (let i = 0; i < 40; i++) {
      const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u * 0.6), d = V(Math.cos(a) * s, u * 0.75, Math.sin(a) * s).normalize();
      const m = new THREE.Mesh(cloudGeo(400 + i, { n: 7, h: 0.8, flat: -0.6 }), this.smokeMat); m.rotation.set(r() * 6, r() * 6, r() * 6); g.add(m);
      this.puffs.push({ m, d, k: rr(r, 0.86, 1.02), s: rr(r, 9, 17), ph: r() });
    }
    // sparks: streaks thrown out from the clash
    const N = 180; this.sp = []; for (let i = 0; i < N; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); this.sp.push({ d: V(Math.cos(a) * s, u, Math.sin(a) * s), v: rr(r, 120, 420), len: rr(r, 6, 22), w: rr(r, 0.25, 0.9) }); }
    const sg = new THREE.BufferGeometry(); this.spPos = new Float32Array(N * 12); this.spCol = new Float32Array(N * 16); const idx = []; for (let i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    sg.setIndex(idx); sg.setAttribute('position', new THREE.BufferAttribute(this.spPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(this.spCol, 4));
    this.sparks = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.sparks.frustumCulled = false; scene.add(this.sparks);
    this.light = new THREE.PointLight('#FFD3A0', 0, 0, 2); this.light.position.copy(C); scene.add(this.light);
  }
  // t: seconds since the clash (< 0: nothing yet). Returns what the sky needs: { k, R, flash, burn }
  update(t, camera) {
    const on = t >= 0; this.group.visible = on; this.sparks.visible = on && t < 1.6;      // the point light is the film's to set
    if (!on) return null;
    const Rf = BOOM.fire(t), Rs = BOOM.shock(t), Rd = BOOM.disc(t);
    this.fire.scale.setScalar(Math.max(Rf, 0.5)); this.fireU.uTime.value = t; this.fireU.uGrow.value = smooth(clamp(t / 0.4)); this.fireU.uCool.value = smooth(clamp((t - 0.35) / 2.4)) * 0.85; this.fireU.uWarm.value = smooth(clamp((t - 0.6) / 1.2)); this.fireU.uHot.value = 0.26 * smooth(clamp((t - 0.25) / 0.9));
    this.fireU.uDis.value = smooth(clamp((t - 1.8) / 1.6)) * 1.05; this.fire.visible = t < 3.5;
    this.shell.scale.setScalar(Rs); this.shellU.uK.value = clamp(t / 0.05) * (1 - smooth(clamp((t - 0.6) / 1.6))); const dc = camera.position.distanceTo(this.C); this.shellU.uNear.value = Math.exp(-Math.abs(Rs - dc) / 35) * (Rs < dc ? 1 : 0.25); this.shellU.uTime.value = t;
    this.disc.scale.setScalar(Rd); this.discU.uK.value = clamp(t / 0.04) * (1 - smooth(clamp((t - 0.3) / 1.3)));
    const rk = 0.6 * smooth(clamp((t - 0.05) / 0.2)) * (1 - smooth(clamp((t - 0.6) / 0.7)));
    this.ring.visible = rk > 0.01; this.ring.scale.set(Rs * 0.94, Rs * 0.94, Rs * 0.94 * (0.6 + 1.4 * smooth(clamp(t / 1.5)))); this.ringMat.uniforms.uAlpha.value = rk;
    const gy = this.C.y, Rg = Rs > gy ? Math.sqrt(Rs * Rs - gy * gy) : 0, dk = smooth(clamp(Rg / 60)) * (1 - smooth(clamp((t - 2.6) / 1.5)));
    this.dust.visible = dk > 0.01; this.dust.position.y = -gy + 2; this.dust.scale.set(Rg, Rg, (8 + 10 * smooth(clamp((t - 0.3) / 2.0))) / 0.06);      // a low wall of dust rolling down the streets this.dustMat.uniforms.uAlpha.value = dk;
    const heat = V(this.C.x, this.C.y, this.C.z);
    // puffs ring the fireball's silhouette: the ones that face the camera sink into it, so its hot face stays in view
    const toCam = V().subVectors(camera.position, this.C).normalize();
    for (const p of this.puffs) {
      const k = smooth(clamp((t - 0.7 - p.ph * 0.4) / 0.7)), face = smooth(clamp((p.d.dot(toCam) - 0.35) / 0.4)), R = Rf * (p.k - 0.4 * face) + t * 4;
      p.m.visible = k > 0.01 && t < 6; p.m.position.copy(p.d).multiplyScalar(R); p.m.position.y += t * t * 1.5; p.m.scale.setScalar(p.s * (0.45 + 0.55 * k) * (1 + t * 0.25) * (1 - 0.5 * face));
    }
    this.smokeMat.uniforms.uHeat.value.set(heat.x, heat.y, heat.z, 3.2 * Math.exp(-t * 0.7));
    // sparks
    const cam = camera.position, c = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), w = V(0, 0, 0);
    this.sp.forEach((s, i) => {
      const dist = s.v / 2.2 * (1 - Math.exp(-t * 2.2)), v = s.v * Math.exp(-t * 2.2), L = Math.min(s.len * (0.3 + v / 150), dist);
      c.copy(this.C).addScaledVector(s.d, dist); a.copy(c).addScaledVector(s.d, -L); b.copy(c);
      w.subVectors(cam, c).cross(s.d).normalize().multiplyScalar(s.w * (1 + dist * 0.004));
      this.spPos.set([a.x - w.x, a.y - w.y, a.z - w.z, a.x + w.x, a.y + w.y, a.z + w.z, b.x - w.x, b.y - w.y, b.z - w.z, b.x + w.x, b.y + w.y, b.z + w.z], i * 12);
      const al = clamp(1 - t / 1.4) * (t < 0.02 ? 0 : 1), cr = 1, cg = lerp(0.95, 0.55, clamp(t / 1)), cb = lerp(0.8, 0.25, clamp(t / 0.8));
      this.spCol.set([cr, cg, cb, 0, cr, cg, cb, 0, cr, cg, cb, al, cr, cg, cb, al], i * 16);
    });
    this.sparks.geometry.attributes.position.needsUpdate = true; this.sparks.geometry.attributes.color.needsUpdate = true;
    return { k: BOOM.light(t), R: Rs, flash: BOOM.flash(t), burn: Rf * 1.15 };
  }
}

// ---- 2D: forked lightning between two points of the screen (re-drawn every frame) ----------------------------------------------------
export function bolt(g, x0, y0, x1, y1, seed, { color = '#E8FBFF', glow = 'rgba(120,220,255,0.5)', w = 4, jag = 0.18, n = 9, branch = 2 } = {}) {
  const r = srand(seed), L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const t = i / n, o = (r() - 0.5) * 2 * jag * L * Math.sin(t * Math.PI); pts.push([lerp(x0, x1, t) + nx * o, lerp(y0, y1, t) + ny * o]); }
  pts.push([x1, y1]);
  const stroke = (P, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(...P[0]); for (const p of P.slice(1)) g.lineTo(...p); g.stroke(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; stroke(pts, w * 4, glow); stroke(pts, w, color);
  for (let k = 0; k < branch; k++) { const i = 1 + Math.floor(r() * (n - 2)), [bx, by] = pts[i], a = Math.atan2(y1 - y0, x1 - x0) + (r() - 0.5) * 2.2, bl = L * rr(r, 0.15, 0.35); const P = [[bx, by]]; for (let j = 1; j <= 4; j++) P.push([bx + Math.cos(a) * bl * j / 4 + (r() - 0.5) * bl * 0.3, by + Math.sin(a) * bl * j / 4 + (r() - 0.5) * bl * 0.3]); stroke(P, w * 2.2, glow); stroke(P, w * 0.6, color); }
  g.restore();
}
