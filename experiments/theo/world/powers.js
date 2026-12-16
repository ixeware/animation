// What the students' powers do to a stadium, drawn the way the figures are: flat tones with an inked edge.
//   Cloud        puffs of smoke, dust and fire: camera-facing lumpy shapes in two flat tones (a lit side and a shadow crescent),
//                fire in stepped bands that bloom. Emitters (column, burst, stream, wisp) place puffs as pure functions of time.
//   makeBeam     a beam of light between two points: a white core, a gold sheath, rings that run along it
//   Chunks       pieces thrown on arcs (turf, shards of the scoreboard, glass)
//   makeTeamBus  the Academy's coach; makeCrater: the hole where everything landed
// Nothing here steps: every update takes the time and gives the same picture in any worker.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { canvasTex, srand, rr, clamp, lerp, smooth, TAU, hash, noise1 } from '../engine/util.js';
import { box, rbox, cyl, merged, placed } from '../engine/geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hx = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// two tones for a puff: [lit, shade]
export const TONES = {
  smoke: [hx('#8E8CA4'), hx('#55536E')], dark: [hx('#5A586E'), hx('#33324A')], pale: [hx('#E6E4EE'), hx('#A9A6C6')], dust: [hx('#D8C9A8'), hx('#9C8A7A')],
  steam: [hx('#F4F5FA'), hx('#C4C6DE')], soot: [hx('#3A3848'), hx('#1E1D2A')],
};

const PUFF_VS = /* glsl */`
  attribute vec4 aP; attribute vec4 aT; attribute vec4 aL; attribute vec4 aS;
  varying vec2 vUv; varying vec4 vT; varying vec4 vL; varying vec4 vS; varying float vFogZ;
  void main() {
    vec3 R = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), Up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
    float c = cos( aT.w ), s = sin( aT.w ); vec2 q = vec2( position.x * c - position.y * s, position.x * s + position.y * c );
    vUv = position.xy; vT = aT; vL = aL; vS = aS;
    vec4 mv = viewMatrix * vec4( aP.xyz + ( R * q.x + Up * q.y ) * aP.w, 1.0 ); vFogZ = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
// the solid body of every puff, depth only: the ink pass (engine/post.js) takes the scene's depth, so a figure's outline stops at
// the smoke in front of it instead of being drawn over the puff. Fading puffs (alpha < 0.6) and the soft rim stay see-through
const PUFF_OCC_FS = /* glsl */`
  varying vec2 vUv; varying vec4 vT;
  float blob( vec2 p, float seed ) {
    float d = length( p ) - 0.6;
    for ( int i = 0; i < 6; i ++ ) {
      float fi = float( i ), a = seed * 17.0 + fi * 1.0472 + sin( seed * 31.0 + fi * 2.1 ) * 0.42;
      float r = 0.24 + 0.13 * fract( sin( seed * 91.7 + fi * 12.9898 ) * 43758.5453 );
      d = min( d, length( p - vec2( cos( a ), sin( a ) ) * 0.56 ) - r );
    }
    return d;
  }
  void main() { if ( vT.z < 0.6 || blob( vUv, vT.x ) > -0.015 ) discard; gl_FragColor = vec4( 0.0 ); }`;
const PUFF_FS = /* glsl */`
  uniform vec2 uLight; uniform vec3 uInk; uniform vec4 uFog; uniform float uLine;
  varying vec2 vUv; varying vec4 vT; varying vec4 vL; varying vec4 vS; varying float vFogZ;
  float blob( vec2 p, float seed ) {
    float d = length( p ) - 0.6;
    for ( int i = 0; i < 6; i ++ ) {
      float fi = float( i ), a = seed * 17.0 + fi * 1.0472 + sin( seed * 31.0 + fi * 2.1 ) * 0.42;
      float r = 0.24 + 0.13 * fract( sin( seed * 91.7 + fi * 12.9898 ) * 43758.5453 );
      d = min( d, length( p - vec2( cos( a ), sin( a ) ) * 0.56 ) - r );
    }
    return d;
  }
  void main() {
    float d = blob( vUv, vT.x ), fw = fwidth( d ) + 1e-5, a = 1.0 - smoothstep( -fw, 0.0, d );
    if ( a * vT.z < 0.01 ) discard;
    vec3 col;
    if ( vT.y > 0.02 ) {                                     // fire: stepped bands by depth inside the shape and the puff's heat
      // a hot puff runs from a white core to an orange edge; a cooling one keeps a red body and only a thin dark rim
      float T = vT.y + ( -d - 0.3 ) * ( 0.4 + 0.5 * clamp( vT.y, 0.0, 1.0 ) ) + 0.07 * sin( vUv.x * 9.0 + vT.x * 40.0 ) * sin( vUv.y * 8.0 + vT.x * 13.0 );
      col = T > 0.9 ? vec3( 1.75, 1.6, 1.15 ) : T > 0.62 ? vec3( 1.65, 0.98, 0.2 ) : T > 0.36 ? vec3( 1.4, 0.44, 0.07 ) : T > 0.17 ? vec3( 0.78, 0.15, 0.05 ) : T > 0.02 ? vec3( 0.3, 0.085, 0.07 ) : vS.rgb;
      col = mix( col, col.bgr * vec3( 0.9, 1.0, 1.25 ), vS.a );      // vS.a: a cold flame (blue)
    } else {
      float d2 = blob( vUv - uLight * 0.2, vT.x );
      col = d2 > 0.0 ? vS.rgb : vL.rgb;
      float line = uLine * fw * vL.a;
      if ( d > -line ) col = uInk;
    }
    float f = 1.0 - exp( - uFog.a * uFog.a * vFogZ * vFogZ );
    col = mix( col, uFog.rgb, f * ( vT.y > 0.02 ? 0.3 : 1.0 ) );
    gl_FragColor = vec4( col, a * vT.z );
  }`;

export class Cloud {
  constructor(scene, max = 900) {
    this.max = max; this.list = []; this.holes = [];
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), attr = () => new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aP = attr(); this.aT = attr(); this.aL = attr(); this.aS = attr();
    geo.setAttribute('aP', this.aP); geo.setAttribute('aT', this.aT); geo.setAttribute('aL', this.aL); geo.setAttribute('aS', this.aS); geo.instanceCount = 0;
    this.U = { uLight: { value: new THREE.Vector2(-0.5, 0.8) }, uInk: { value: new THREE.Color('#15121C') }, uFog: { value: new THREE.Vector4(1, 1, 1, 0) }, uLine: { value: 2.6 } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: PUFF_VS, fragmentShader: PUFF_FS, transparent: true, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh); this.scene = scene;
    this.occ = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: PUFF_VS, fragmentShader: PUFF_OCC_FS, colorWrite: false }));
    this.occ.frustumCulled = false; this.occ.renderOrder = 8; scene.add(this.occ);
  }
  begin() { this.list.length = 0; this.holes.length = 0; return this; }
  // keep puffs out of a tube of radius r round the segment a-b (a beam that has burnt its way through the smoke); call before adding
  hole(a, b, r = 1) { this.holes.push([a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, r]); return this; }
  // a puff at (x, y, z), half-size s (m). heat > 0: fire (about 1.2: white-hot core, 0.3: dull red); tone: [lit, shade]; ink 0..1
  add(x, y, z, s, { seed = 0.5, heat = 0, alpha = 1, rot = 0, tone = TONES.smoke, ink = 1, cold = 0 } = {}) {
    if (s <= 0.001 || alpha <= 0.01 || this.list.length >= this.max) return;
    for (const [ax, ay, az, bx, by, bz, r] of this.holes) { const u = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz)), dx = ax + bx * u - x, dy = ay + by * u - y, dz = az + bz * u - z; if (dx * dx + dy * dy + dz * dz < (r + s * 0.7) ** 2) return; }
    this.list.push([x, y, z, s, seed, heat, alpha, rot, tone[0][0], tone[0][1], tone[0][2], ink, tone[1][0], tone[1][1], tone[1][2], cold, 0]);
  }
  // upload, far puffs first. keyDir: the sun (world), for the side the shadow crescent sits on
  end(camera, keyDir = null) {
    const L = this.list, cp = camera.position;
    for (const q of L) q[16] = (q[0] - cp.x) ** 2 + (q[1] - cp.y) ** 2 + (q[2] - cp.z) ** 2;
    L.sort((a, b) => b[16] - a[16]);
    const P = this.aP.array, T = this.aT.array, A = this.aL.array, S = this.aS.array;
    for (let i = 0; i < L.length; i++) { const q = L[i], j = i * 4; P[j] = q[0]; P[j + 1] = q[1]; P[j + 2] = q[2]; P[j + 3] = q[3]; T[j] = q[4]; T[j + 1] = q[5]; T[j + 2] = q[6]; T[j + 3] = q[7]; A[j] = q[8]; A[j + 1] = q[9]; A[j + 2] = q[10]; A[j + 3] = q[11]; S[j] = q[12]; S[j + 1] = q[13]; S[j + 2] = q[14]; S[j + 3] = q[15]; }
    this.mesh.geometry.instanceCount = L.length; this.aP.needsUpdate = this.aT.needsUpdate = this.aL.needsUpdate = this.aS.needsUpdate = true;
    if (keyDir) { const e = camera.matrixWorld.elements, x = keyDir.x * e[0] + keyDir.y * e[1] + keyDir.z * e[2], y = keyDir.x * e[4] + keyDir.y * e[5] + keyDir.z * e[6], n = Math.hypot(x, y) || 1; this.U.uLight.value.set(x / n, y / n); }
    const f = this.scene.fog; if (f) this.U.uFog.value.set(f.color.r, f.color.g, f.color.b, f.isFogExp2 ? f.density : 1.1 / f.far); else this.U.uFog.value.w = 0;
  }
}

// ---- emitters: each adds puffs to a Cloud for time t ---------------------------------------------------------------------------------
const R3 = (seed, k) => hash(seed * 131.7 + k * 17.31);      // 0..1
// drawn on twos: positions that flicker hold for two frames
const twos = t => Math.floor(t * 15) / 15;
// a column of smoke that rises from `at` since t0 (until t1): o = { n, rate (puffs/s), rise (m/s), spread, size, life, lean: [x, z] per metre of height, tone, heat }
export function column(cl, t, at, o = {}) {
  const { t0 = 0, t1 = 1e9, rate = 14, rise = 6, spread = 1.2, size = 1.6, life = 3.5, lean = [0.12, 0.04], tone = TONES.smoke, tone2 = TONES.dark, heat = 0, seed = 1, grow = 1.6, ink = 1, pre = 0, cool = 3.2 } = o;      // cool: how soon a hot puff turns to smoke (1: only at the end of its life)
  const first = Math.max(0, Math.floor((t - t0 - life) * rate)), last = Math.floor((Math.min(t, t1) - t0 + pre) * rate);
  for (let i = first; i <= last; i++) {
    const b = t0 - pre + i / rate, age = t - b; if (age < 0 || age > life) continue;
    const u = age / life, r1 = R3(seed, i), r2 = R3(seed + 3, i), r3 = R3(seed + 7, i), h = rise * life * (1 - Math.pow(1 - u, 1.7)) / 1.7 * (0.75 + 0.5 * r3);
    const w = spread * (0.35 + 1.5 * u), a = r1 * TAU, x = at.x + Math.cos(a) * w * r2 + lean[0] * h * (1 + u), z = at.z + Math.sin(a) * w * r2 + lean[1] * h;
    const s = size * (0.45 + grow * u) * (0.75 + 0.5 * r2) * smooth(clamp(age / 0.18)) * (1 - smooth(clamp((u - 0.78) / 0.22)));
    cl.add(x, at.y + h + s * 0.4, z, s, { seed: r1 * 0.9 + 0.05, heat: heat * Math.max(0, 1 - u * cool), tone: r3 > 0.55 ? tone2 : tone, rot: (r2 - 0.5) * 1.2 + (r1 - 0.5) * age * 0.5, ink });
  }
}
// a burst from `at` at t0: n puffs thrown out, slowed by drag, growing; up: 0 flat ring .. 1 a dome; heat cools with age
export function burst(cl, t, at, o = {}) {
  const { t0 = 0, n = 40, speed = 14, drag = 3.2, size = 1.2, life = 1.6, up = 0.5, tone = TONES.dust, tone2 = null, heat = 0, cool = 3, seed = 2, rise = 0.6, ink = 1, grow = 1.3, flat = 0 } = o, age = t - t0;
  if (age < 0 || age > life * 1.3) return;
  for (let i = 0; i < n; i++) {
    const r1 = R3(seed, i), r2 = R3(seed + 5, i), r3 = R3(seed + 9, i), lf = life * (0.7 + 0.6 * r3); if (age > lf) continue;
    const u = age / lf, a = r1 * TAU, el = Math.asin(r2) * up, v = speed * (0.45 + 0.75 * r3), dist = v / drag * (1 - Math.exp(-drag * age));
    const x = at.x + Math.cos(a) * Math.cos(el) * dist, z = at.z + Math.sin(a) * Math.cos(el) * dist * (1 - flat), y = at.y + Math.sin(el) * dist + rise * age * age;
    const s = size * (0.5 + grow * u) * (0.7 + 0.6 * r1) * smooth(clamp(age / 0.06)) * (1 - smooth(clamp((u - 0.7) / 0.3)));
    cl.add(x, Math.max(y, at.y + s * 0.35), z, s, { seed: r2 * 0.9 + 0.05, heat: heat * Math.exp(-age * cool) * (0.6 + 0.6 * r3), tone: tone2 && r3 > 0.5 ? tone2 : tone, rot: (r1 - 0.5) * 2 + age * (r2 - 0.5), ink });
  }
}
// a torrent of fire from a to b (Vector3): the head travels at `speed` from t0, the tail leaves a at t1. o.size: radius at a, at b
export function stream(cl, t, a, b, o = {}) {
  const { t0 = 0, t1 = 1e9, speed = 60, n = 150, size = [0.35, 2.4], seed = 3, heat = 1.15, wob = 0.5, cold = 0, lift = 0.4 } = o;
  const L = a.distanceTo(b), head = clamp((t - t0) * speed / L), tail = clamp((t - t1) * speed / L); if (t < t0 || tail >= 1) return;
  const tt = twos(t), dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, dz = (b.z - a.z) / L, px = -dz, pz = dx;      // a level axis across the stream
  for (let i = 0; i < n; i++) {
    const r1 = R3(seed, i), r2 = R3(seed + 4, i), r3 = R3(seed + 8, i);
    let u = (r1 + (t - t0) * speed / L * (0.75 + 0.5 * r2)) % 1; if (u > head || u < tail) continue;
    const j = hash(i * 7.13 + tt * 91.7), k = hash(i * 3.71 + tt * 57.3), rad = lerp(size[0], size[1], Math.pow(u, 0.8)), off = (r3 - 0.5) * 2 * rad * wob, edge = Math.abs(r3 - 0.5) * 2;
    const front = smooth(clamp((head - u) / 0.05));      // the head itself is the hottest, widest part
    cl.add(a.x + dx * u * L + px * off + (j - 0.5) * rad * 0.3, a.y + dy * u * L + (k - 0.5) * rad * 0.8 + lift * rad * edge * 0.5 + rad * 0.2, a.z + dz * u * L + pz * off, rad * (0.55 + 0.5 * k) * (1.25 - 0.25 * front),
      { seed: j * 0.9 + 0.05, heat: heat * (1.05 - 0.55 * edge) * (0.8 + 0.2 * front), rot: j * TAU, tone: TONES.soot, ink: 0, cold });
  }
}
// thin smoke off something small (a sleeve, a wreck's edge): a string of little puffs drifting up from `at`
export function wisp(cl, t, at, o = {}) {
  const { t0 = 0, rate = 9, rise = 0.55, size = 0.07, life = 1.3, drift = [0.1, 0], seed = 5, tone = TONES.pale, sway = 0.05 } = o;
  const first = Math.max(0, Math.floor((t - t0 - life) * rate)), last = Math.floor((t - t0) * rate);
  for (let i = first; i <= last; i++) {
    const age = t - (t0 + i / rate); if (age < 0 || age > life) continue;
    const u = age / life, r1 = R3(seed, i), r2 = R3(seed + 2, i), h = rise * age * (0.8 + 0.4 * r2);
    cl.add(at.x + drift[0] * age + Math.sin(age * 4 + r1 * 6) * sway * u, at.y + h, at.z + drift[1] * age + Math.cos(age * 3 + r2 * 6) * sway * u, size * (0.5 + 1.6 * u) * (1 - smooth(clamp((u - 0.6) / 0.4))), { seed: r1 * 0.9 + 0.05, tone, rot: r2 * 6 + age, ink: 0.8 });
  }
}

// ---- a beam of light from a to b: white core, gold sheath, rings that run along it; flare(k) sizes the glow at its start ------------------
export function makeBeam({ core = [1.9, 1.8, 1.45], sheath = [1.5, 1.05, 0.25], r = 0.35, blend = 'add' } = {}) {
  const g = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(...core), fog: false, toneMapped: false }),
    sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(...sheath), fog: false, transparent: true, opacity: 0.55, blending: blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false });
  const coreM = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), cm), sheathM = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), sm);
  const ringG = new THREE.TorusGeometry(1, 0.09, 8, 28), rings = [...Array(7)].map(() => { const m = new THREE.Mesh(ringG, sm); g.add(m); return m; });
  const flare = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), cm), halo = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), sm), hit = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), cm);
  g.add(coreM, sheathM, flare, halo, hit); g.visible = false; for (const m of g.children) { m.frustumCulled = false; m.renderOrder = 7; }
  const Y = V(0, 1, 0), d = V(0, 0, 0), q = new THREE.Quaternion();
  return { group: g,
    // k: 0 off .. 1 full width; t: time (the flicker and the rings); charge: the glow at a before it fires (0..1); hitK: the glow at b;
    // r: the beam's radius in this shot (thin near the lens, thick in a wide view); glow: the size of the flare at a
    set(a, b, { k = 1, t = 0, charge = 0, hitK = 1, r: r0 = r, glow = 1 } = {}) {
      g.visible = k > 0.001 || charge > 0.001; if (!g.visible) return;
      d.subVectors(b, a); const L = d.length(); d.normalize(); q.setFromUnitVectors(Y, d);
      const r = r0, fl = 1 + 0.12 * Math.sin(t * 70) + 0.08 * Math.sin(t * 113 + 1), w = r * k * fl;
      for (const m of [coreM, sheathM]) { m.position.copy(a).addScaledVector(d, L / 2); m.quaternion.copy(q); m.visible = k > 0.001; }
      coreM.scale.set(w * 0.55, L, w * 0.55); sheathM.scale.set(w * 1.25, L, w * 1.25);
      rings.forEach((m, i) => { const u = ((t * 2.6 + i / rings.length) % 1); m.visible = k > 0.3; m.position.copy(a).addScaledVector(d, u * Math.min(L, 60)); m.quaternion.copy(q); m.rotateX(Math.PI / 2); m.scale.setScalar(w * (1.6 + 1.4 * u)); });
      const c = Math.max(charge, k); flare.position.copy(a); flare.scale.setScalar(r * (0.5 + 0.9 * c) * fl * glow); halo.position.copy(a); halo.scale.setScalar(r * (1.1 + 2.2 * c) * fl * glow);
      hit.visible = k > 0.001 && hitK > 0.01; hit.position.copy(b); hit.scale.setScalar(w * 2.6 * hitK * (1 + 0.2 * Math.sin(t * 90)));
    } };
}

// ---- pieces on arcs: n chunks thrown from a point; update(tau) with tau = seconds since they were thrown ---------------------------------
export class Chunks {
  constructor(scene, n, { color = '#6B4A2A', colors = null, size = [0.08, 0.3], seed = 4, outline = false, flatK = 1 } = {}) {
    const r = srand(seed), geo = new THREE.DodecahedronGeometry(1, 0); this.n = n;
    this.mesh = new THREE.InstancedMesh(geo, toonMat({ color: '#ffffff' }), n); this.mesh.frustumCulled = false; this.mesh.castShadow = true; scene.add(this.mesh);
    const c = new THREE.Color(), list = colors || [color]; this.P = [];
    for (let i = 0; i < n; i++) { this.P.push({ a: r() * TAU, el: Math.pow(r(), 0.6), v: rr(r, 0.35, 1), s: rr(r, size[0], size[1]), sq: [rr(r, 0.5, 1.2), rr(r, 0.3, 1) * flatK, rr(r, 0.5, 1.2)], spin: [rr(r, -9, 9), rr(r, -9, 9), rr(r, -9, 9)], ph: r() * 6 }); this.mesh.setColorAt(i, c.set(list[Math.floor(r() * list.length)])); }
    this.mesh.instanceColor.needsUpdate = true; this.mesh.visible = false;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = V(1, 1, 1); this._p = V(0, 0, 0);
  }
  // at: where from; speed: m/s of the fastest; cone: [dir (Vector3 or null = all round), spread 0..1]; g: gravity; floor: y where they come to rest
  update(tau, at, { speed = 12, up = 1, g = 14, floor = 0, dir = null, spread = 1, drag = 0.4 } = {}) {
    this.mesh.visible = tau >= 0; if (tau < 0) return;
    for (let i = 0; i < this.n; i++) {
      const p = this.P[i], el = p.el * 1.35 * up, ch = Math.cos(el), v = speed * p.v, e = (1 - Math.exp(-drag * tau)) / drag;
      let vx = Math.cos(p.a) * ch * v * spread, vz = Math.sin(p.a) * ch * v * spread, vy = Math.sin(el) * v + 0.25 * v; if (dir) { vx += dir.x * v; vy += dir.y * v; vz += dir.z * v; }
      // the time it lands (solved without drag), after which it lies still
      const tl = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, at.y - floor))) / g, tt = Math.min(tau, tl), ee = (1 - Math.exp(-drag * tt)) / drag;
      this._p.set(at.x + vx * ee, Math.max(floor + p.s * 0.3, at.y + vy * tt - 0.5 * g * tt * tt), at.z + vz * ee);
      this._e.set(p.ph + p.spin[0] * tt, p.spin[1] * tt, p.ph + p.spin[2] * tt); this._q.setFromEuler(this._e); this._s.set(p.s * p.sq[0], p.s * p.sq[1], p.s * p.sq[2]);
      this.mesh.setMatrixAt(i, this._m.compose(this._p, this._q, this._s));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---- the Academy's team coach: 11.5 m, navy and gold. Its front is +Z; the origin is on the ground under its middle --------------------------
export const BUS = { L: 11.5, W: 2.55, H: 3.05, clear: 0.42 };
export function makeTeamBus() {
  const NAVY = '#22386E', GOLD = '#F2B92E', CREAM = '#F4EFE2', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const OL = { w: 0.02, min: 1.3, max: 5 }, B = [-0.5, 0.1, 0.85];
  const side = canvasTex(2048, 512, (c, w, h) => {
    c.fillStyle = NAVY; c.fillRect(0, 0, w, h);
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h * 0.09);                                                                                   // the roof's edge
    c.fillStyle = '#14203F'; c.beginPath(); c.roundRect(w * 0.035, h * 0.14, w * 0.93, h * 0.3, 18); c.fill();                          // the window band
    for (let i = 0; i < 9; i++) { const x = w * (0.045 + i * 0.1025); c.fillStyle = '#5C86C8'; c.beginPath(); c.roundRect(x, h * 0.16, w * 0.092, h * 0.26, 10); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x + 20, h * 0.16); c.lineTo(x + 70, h * 0.16); c.lineTo(x + 30, h * 0.42); c.lineTo(x - 0, h * 0.42); c.closePath(); c.fill(); }
    c.fillStyle = GOLD; c.beginPath(); c.moveTo(0, h * 0.74); c.lineTo(w, h * 0.56); c.lineTo(w, h * 0.63); c.lineTo(0, h * 0.86); c.closePath(); c.fill();      // the swoosh
    c.fillStyle = CREAM; c.beginPath(); c.moveTo(0, h * 0.88); c.lineTo(w, h * 0.65); c.lineTo(w, h * 0.67); c.lineTo(0, h * 0.91); c.closePath(); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREAM; c.font = '92px Graduate'; c.fillText('HARBOR HILL ACADEMY', w * 0.5, h * 0.535); c.fillStyle = GOLD; c.font = '60px Graduate'; c.fillText('H O N O R   R O L L', w * 0.5, h * 0.94);
    for (const x of [0.17, 0.8]) { c.fillStyle = '#0D1226'; c.beginPath(); c.arc(w * x, h * 1.0, h * 0.2, Math.PI, 0); c.fill(); }      // wheel arches
    c.strokeStyle = 'rgba(10,14,34,0.7)'; c.lineWidth = 6; c.strokeRect(w * 0.9, h * 0.13, w * 0.075, h * 0.8);                        // the door
  }, { aniso: 16 });
  const front = canvasTex(512, 600, (c, w, h) => {
    c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.fillRect(0, 0, w, h * 0.08);
    c.fillStyle = '#0D1226'; c.beginPath(); c.roundRect(w * 0.2, h * 0.09, w * 0.6, h * 0.08, 8); c.fill(); c.fillStyle = '#FFC84A'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '34px Anton'; c.fillText('HEROES', w / 2, h * 0.133);
    c.fillStyle = '#5C86C8'; c.beginPath(); c.roundRect(w * 0.06, h * 0.2, w * 0.88, h * 0.36, 18); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(w * 0.2, h * 0.2); c.lineTo(w * 0.42, h * 0.2); c.lineTo(w * 0.26, h * 0.56); c.lineTo(w * 0.06, h * 0.56); c.closePath(); c.fill();
    c.fillStyle = '#14203F'; c.fillRect(w * 0.495, h * 0.2, w * 0.012, h * 0.36);
    c.fillStyle = '#0D1226'; c.beginPath(); c.roundRect(w * 0.26, h * 0.66, w * 0.48, h * 0.14, 10); c.fill(); c.fillStyle = GOLD; c.fillRect(w * 0.3, h * 0.715, w * 0.4, h * 0.02);
    for (const x of [0.13, 0.87]) { c.fillStyle = '#FFF6D0'; c.beginPath(); c.arc(w * x, h * 0.73, w * 0.065, 0, TAU); c.fill(); c.strokeStyle = '#0D1226'; c.lineWidth = 6; c.stroke(); }
    c.fillStyle = '#3A3F52'; c.fillRect(0, h * 0.9, w, h * 0.1);
  });
  const back = canvasTex(512, 600, (c, w, h) => { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.fillRect(0, 0, w, h * 0.08); c.fillStyle = '#14203F'; c.beginPath(); c.roundRect(w * 0.1, h * 0.16, w * 0.8, h * 0.26, 14); c.fill(); c.fillStyle = GOLD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '88px Graduate'; c.fillText('HHA', w / 2, h * 0.58); for (const x of [0.12, 0.88]) { c.fillStyle = '#E5342B'; c.beginPath(); c.roundRect(w * x - 26, h * 0.7, 52, 70, 8); c.fill(); } c.fillStyle = '#3A3F52'; c.fillRect(0, h * 0.9, w, h * 0.1); });
  const tm = t => toonMat({ map: t, bands: B }), navy = toonMat({ color: NAVY, bands: B }), cream = toonMat({ color: CREAM, bands: B }), dark = toonMat({ color: '#1B1C26', bands: B });
  const under = toonMat({ color: '#353A4E', bands: B }), steel = toonMat({ color: '#6A7088', bands: B });
  const hh = BUS.H - BUS.clear, shell = part(box(BUS.W, hh, BUS.L), [tm(side), tm(side), cream, under, tm(front), tm(back)], { outline: OL }); shell.position.y = BUS.clear + hh / 2; body.add(shell);
  // the underside, seen when it is thrown: two rails, the axles and their housings, a tank, the exhaust
  for (const s of [-1, 1]) { const rail = part(box(0.16, 0.24, BUS.L * 0.86), dark, { outline: OL }); rail.position.set(s * 0.62, BUS.clear - 0.06, 0); body.add(rail); }
  for (const z of [BUS.L * 0.33, -BUS.L * 0.3]) { const ax = part(cyl(0.09, 0.09, BUS.W - 0.5, 10), steel, { outline: OL }); ax.rotation.z = Math.PI / 2; ax.position.set(0, 0.52, z); body.add(ax); const hub = part(rbox(0.56, 0.4, 0.56, 0.08), dark, { outline: OL }); hub.position.set(0, 0.52, z); body.add(hub); }
  const tank = part(rbox(0.8, 0.38, 1.4, 0.1), steel, { outline: OL }); tank.position.set(-0.55, BUS.clear - 0.1, 0.4); body.add(tank);
  const pipe = part(cyl(0.065, 0.065, BUS.L * 0.55, 8), steel, { outline: OL }); pipe.rotation.x = Math.PI / 2; pipe.position.set(0.45, BUS.clear - 0.13, -BUS.L * 0.18); body.add(pipe);
  const ac = part(rbox(1.5, 0.28, 2.6, 0.08), cream, { outline: OL }); ac.position.set(0, BUS.H + 0.12, -1.2); body.add(ac);
  for (const s of [-1, 1]) { const mir = part(rbox(0.12, 0.42, 0.26, 0.03), dark, { outline: OL }); mir.position.set(s * (BUS.W / 2 + 0.22), 2.25, BUS.L / 2 - 0.35); body.add(mir); const arm = part(box(0.24, 0.05, 0.05), dark, { outline: false }); arm.position.set(s * (BUS.W / 2 + 0.1), 2.35, BUS.L / 2 - 0.35); body.add(arm); }
  const wheels = []; const hub = toonMat({ color: '#B9BCCB', bands: B });
  for (const z of [BUS.L * 0.33, -BUS.L * 0.3]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * (BUS.W / 2 - 0.2), 0.52, z); const tyre = part(cyl(0.52, 0.52, 0.36, 20), dark, { outline: OL }); tyre.rotation.z = Math.PI / 2; w.add(tyre);
    const h2 = part(cyl(0.26, 0.26, 0.38, 14), hub, { outline: false }); h2.rotation.z = Math.PI / 2; w.add(h2); g.add(w); wheels.push(w);
  }
  return { root: g, body, shell, wheels };
}

// ---- the crater: a scorched disc on the grass, a rim of thrown-up earth, cracks. R: the rim's radius ---------------------------------------
export function makeCrater(R = 2.6) {
  const g = new THREE.Group(), S = R * 3.2;
  const tex = canvasTex(1024, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, k = w / (2 * S), r = srand(12);
    const gr = c.createRadialGradient(cx, cy, R * k * 0.2, cx, cy, S * k); gr.addColorStop(0, 'rgba(18,14,20,1)'); gr.addColorStop(0.3, 'rgba(26,20,24,0.96)'); gr.addColorStop(0.42, 'rgba(46,34,30,0.8)'); gr.addColorStop(0.7, 'rgba(60,48,30,0.28)'); gr.addColorStop(1, 'rgba(60,48,30,0)');
    c.fillStyle = gr; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, rad = S * k * (0.8 + 0.2 * hash(i * 3.3) * (i % 2 ? 1 : 0.6)); c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } c.closePath(); c.fill();
    c.strokeStyle = 'rgba(8,6,10,0.9)'; c.lineCap = 'round';
    for (let i = 0; i < 19; i++) { let a = i / 19 * TAU + rr(r, -0.12, 0.12), x = cx + Math.cos(a) * R * k * 0.9, y = cy + Math.sin(a) * R * k * 0.9; c.lineWidth = rr(r, 5, 11); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { a += rr(r, -0.35, 0.35); const st = rr(r, 0.3, 0.75) * R * k * 0.5; x += Math.cos(a) * st; y += Math.sin(a) * st; c.lineTo(x, y); c.lineWidth *= 0.8; } c.stroke(); }
  }, { aniso: 16 });
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); decal.rotation.x = -Math.PI / 2; decal.position.y = 0.02; decal.renderOrder = 3; g.add(decal);
  // the rim: lumps of earth in a ring, the far side higher
  const r = srand(21), lumps = [], N = 30;
  for (let i = 0; i < N; i++) { const a = i / N * TAU + rr(r, -0.06, 0.06), rad = R * rr(r, 0.92, 1.1), s = rr(r, 0.32, 0.62); const gg = new THREE.DodecahedronGeometry(s, 0); gg.scale(1.3, rr(r, 0.55, 1.0), 1.0); gg.rotateY(r() * 6); gg.translate(Math.cos(a) * rad, s * 0.22, Math.sin(a) * rad); lumps.push(gg); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, rad = R * rr(r, 1.2, 2.3), s = rr(r, 0.08, 0.24); const gg = new THREE.DodecahedronGeometry(s, 0); gg.scale(1.2, 0.7, 1); gg.rotateY(r() * 6); gg.translate(Math.cos(a) * rad, s * 0.3, Math.sin(a) * rad); lumps.push(gg); }
  const rim = part(merged(lumps), toonMat({ color: '#5E4630', bands: [-0.5, 0.1, 0.85] }), { outline: { w: 0.02, min: 1.2, max: 4 } }); g.add(rim);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(R * 0.95, 32), new THREE.MeshBasicMaterial({ color: '#120E14' })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.03; pit.renderOrder = 4; g.add(pit);
  g.visible = false;
  return { group: g, rim, decal, pit, R };
}
