// Chapter XI's marks on the stadium, for XI itself, for the aftermath photograph (photo.js) and for XII: the fifty-yard line torn
// open by the first blow (a trench across the field through FIRST) and the student stand the second blow took (BITE: a black hole
// in the south block, a breach in its wall, rubble on the track). The board and the floodlights are the stadium's own (st.update:
// o.smash, o.lights). And the fight's props: the vapor cone round a body faster than sound, a ring of air, the crescent a swing
// throws, the sleeve he pulls over his fist. Everything is given per shot (K.give), so a frame shows only what its shot asks for.
import { V, THREE, TAU, clamp, lerp, ease, srand, rr } from './kit.js';
import { canvasTex } from './four.js';
import { toonMat, part } from '../../engine/toon.js';
import { box, ellipsoid, cyl } from '../../engine/geo.js';
import { hash, smooth } from '../../engine/util.js';
import { TONES } from '../../world/powers.js';

export const FIRST = V(0.55, 0, -3.4);                                     // where the first blow lands: the fifty-yard line, beside him
export const TRENCH = { x: 0.35, hw: 1.45, n: 27.6, s: 34.4, v: 22 };      // centre line, half width, metres north (-z) and south (+z) of FIRST, m/s
// the hole in the south student block (rows 0-9 rise 27.5 degrees from z 34.1, y 2.9): centre on the slope, width along x, length up it
export const BITE = { x: 2.4, z: 38.0, y: 4.95, w: 15, d: 9.8, slope: 27.5, wallZ: 33.38 };
const OLR = { w: 0.02, min: 1.2, max: 4 }, OLP = { w: 0.006, min: 1.1, max: 3.4 };
const flatMat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...o });
export const hx = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const TURF = [hx('#5E9E3C'), hx('#3C6E2A')], SOIL = [hx('#8A6A4C'), hx('#5A4232')], CONCRETE = [hx('#B4B6C2'), hx('#7C7F90')];

// ---- the trench -------------------------------------------------------------------------------------------------------------------
// one half of the strip, from the impact (the bottom of the canvas: v 0) to its far end: soil, a ragged lip of torn turf, chips of
// the white line thrown out, hairline cracks into the grass; wide where the fist went in
function trenchTex(seed) {
  return canvasTex(256, 2048, (g, w, h) => {
    const r = srand(seed), cx = w / 2, N = 72;
    const hwAt = y => { const u = y / h; return w * (0.25 + 0.05 * Math.sin(u * 23 + seed) + 0.17 * Math.pow(clamp((u - 0.9) / 0.1), 2)); };
    const L = [], Rr = []; for (let i = 0; i <= N; i++) { const y = i / N * h; L.push([cx - hwAt(y) - rr(r, 0, 10), y]); Rr.push([cx + hwAt(y) + rr(r, 0, 10), y]); }
    const shape = k => { g.beginPath(); L.forEach(([x, y], i) => { const X = cx + (x - cx) * k; i ? g.lineTo(X, y) : g.moveTo(X, y); }); for (let i = N; i >= 0; i--) g.lineTo(cx + (Rr[i][0] - cx) * k, Rr[i][1]); g.closePath(); };
    g.strokeStyle = 'rgba(42,30,22,0.8)'; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const y = r() * h, s = r() < 0.5 ? -1 : 1; let x = cx + s * hwAt(y) * 0.95, yy = y, a = s > 0 ? rr(r, -0.7, 0.7) : Math.PI + rr(r, -0.7, 0.7);
      g.lineWidth = rr(r, 1.5, 3.5); g.beginPath(); g.moveTo(x, yy); for (let j = 0; j < 4; j++) { a += rr(r, -0.5, 0.5); x += Math.cos(a) * rr(r, 6, 18); yy += Math.sin(a) * rr(r, 8, 24); g.lineTo(x, yy); } g.stroke();
    }
    shape(1.2); g.fillStyle = '#4A8A34'; g.fill();
    shape(1.09); g.fillStyle = '#2E5C22'; g.fill();
    shape(1); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#634631'); gr.addColorStop(0.5, '#24180F'); gr.addColorStop(1, '#634631'); g.fillStyle = gr; g.fill();
    g.save(); shape(1); g.clip();
    for (let i = 0; i < 190; i++) { const x = rr(r, 0, w), y = r() * h, s = rr(r, 4, 13); g.fillStyle = r() < 0.5 ? '#7A573B' : '#3E2C1C'; g.beginPath(); g.ellipse(x, y, s, s * rr(r, 0.5, 1), r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(10,6,4,0.9)'; g.lineWidth = 4; let x = cx, y = 0; g.beginPath(); g.moveTo(x, y); while (y < h) { x = cx + rr(r, -14, 14); y += rr(r, 14, 34); g.lineTo(x, y); } g.stroke();
    g.restore();
    for (let i = 0; i < 110; i++) {
      const y = r() * h, s = r() < 0.5 ? -1 : 1, X = cx + s * hwAt(y) * rr(r, 0.9, 1.4), q = r(), sz = rr(r, 4, 11);
      g.fillStyle = q < 0.42 ? '#F2F2EC' : q < 0.75 ? '#4F8C35' : '#6B4A30'; g.save(); g.translate(X, y); g.rotate(r() * 3); g.fillRect(-sz, -sz * 0.6, 2 * sz, 1.2 * sz); g.restore();
    }
  });
}
export function makeTrench() {
  const g = new THREE.Group(), halves = [];
  for (const [dir, len, seed] of [[-1, TRENCH.n, 61], [1, TRENCH.s, 62]]) {
    const tex = trenchTex(seed), geo = new THREE.PlaneGeometry(2 * TRENCH.hw, len); geo.translate(0, len / 2, 0);
    const m = new THREE.Mesh(geo, flatMat(tex)); m.rotation.set(-Math.PI / 2, 0, dir < 0 ? 0 : Math.PI); m.renderOrder = 3; m.userData.inkSkip = true;
    g.add(m); halves.push({ m, tex, len });
  }
  // k 0..1: how far the tear has run (the longer half reaches its end at 1); both halves run at the same speed
  g.userData.set = k => { const run = clamp(k) * Math.max(TRENCH.n, TRENCH.s); for (const h of halves) { const u = Math.max(clamp(run / h.len), 0.001); h.m.visible = u > 0.002; h.m.scale.y = u; h.tex.repeat.y = u; } };
  return g;
}
// the tear's front at story time tau after the blow, in metres from FIRST, and the share for makeTrench
export const trenchRun = tau => Math.max(0, tau - 0.1) * TRENCH.v;      // it opens a tenth of a second after the blow
export const trenchK = tau => clamp(trenchRun(tau) / Math.max(TRENCH.n, TRENCH.s));

// ---- the bite out of the south stand ------------------------------------------------------------------------------------------------
function holeTex(seed, w, h, { rim = '#7C7F90', core = '#16131B', bits = 70 } = {}) {
  return canvasTex(w, h, (g) => {
    const r = srand(seed), cx = w / 2, cy = h * 0.52, N = 44;
    const ring = k => { g.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * TAU, q = (i % 2 ? rr(r, 0.76, 0.9) : rr(r, 0.9, 1.04)) * k; const x = cx + Math.cos(a) * w * 0.46 * q, y = cy + Math.sin(a) * h * 0.46 * q; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
    const halo = g.createRadialGradient(cx, cy, 20, cx, cy, w * 0.5); halo.addColorStop(0, 'rgba(36,30,38,0.75)'); halo.addColorStop(1, 'rgba(36,30,38,0)'); g.fillStyle = halo; g.fillRect(0, 0, w, h);
    ring(1.0); g.fillStyle = rim; g.fill(); ring(0.88); g.fillStyle = '#2A2630'; g.fill(); ring(0.7); g.fillStyle = core; g.fill();
    for (let i = 0; i < bits; i++) { const a = r() * TAU, q = rr(r, 0.25, 1.0), x = cx + Math.cos(a) * w * 0.44 * q, y = cy + Math.sin(a) * h * 0.44 * q; g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillStyle = ['#1C2F5E', '#F2B92E', '#9497A8', '#5A5D6E'][i % 4]; const s = rr(r, 5, 18) * w / 1024; g.fillRect(-s, -s * 0.4, 2 * s, 0.8 * s); g.restore(); }
    g.strokeStyle = '#8E6446'; g.lineWidth = 3 * w / 1024; for (let i = 0; i < 16; i++) { const a = r() * TAU, x = cx + Math.cos(a) * w * 0.32, y = cy + Math.sin(a) * h * 0.32; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(r, -60, 60) * w / 1024, y + rr(r, -40, 40) * w / 1024); g.stroke(); }
  });
}
export function makeBite() {
  const g = new THREE.Group(), a = BITE.slope * Math.PI / 180;
  // on the slope, a little above the seat backs so they do not poke through it
  const top = new THREE.Mesh(new THREE.PlaneGeometry(BITE.w, BITE.d), flatMat(holeTex(83, 1024, 680))); top.rotation.set(-Math.PI / 2 - a, 0, 0); top.position.set(BITE.x, BITE.y + 0.75, BITE.z); top.renderOrder = 3; top.userData.inkSkip = true; g.add(top);
  // the breach in the wall below it, facing the field
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 3.4), flatMat(holeTex(84, 512, 184, { rim: '#6E7182', bits: 30 }))); wall.rotation.y = Math.PI; wall.position.set(BITE.x + 0.4, 1.45, BITE.wallZ); wall.renderOrder = 3; wall.userData.inkSkip = true; g.add(wall);
  // rubble on the track and the first rows: lumps of concrete, bits of seats
  const r = srand(85), lumps = new THREE.Group(), grey = toonMat({ color: '#A3A6B4' }), dark = toonMat({ color: '#6E7182' }), navy = toonMat({ color: '#22315F' }), gold = toonMat({ color: '#E8B23A' });
  for (let i = 0; i < 26; i++) {
    const s = rr(r, 0.25, 0.85), m = part(new THREE.DodecahedronGeometry(1, 0), i % 3 ? grey : dark, { outline: OLR });
    m.scale.set(s * rr(r, 0.8, 1.4), s * rr(r, 0.5, 0.9), s * rr(r, 0.8, 1.3)); m.rotation.set(r() * 3, r() * 3, r() * 3);
    m.position.set(BITE.x + rr(r, -7, 7), s * 0.45, rr(r, 28.8, 33.1)); lumps.add(m);
  }
  for (let i = 0; i < 18; i++) { const m = part(box(rr(r, 0.4, 0.9), 0.08, 0.35), i % 3 ? navy : gold, { outline: OLP }); m.rotation.set(r() * 3, r() * 3, r() * 3); m.position.set(BITE.x + rr(r, -8, 8), 0.12, rr(r, 27.5, 33)); lumps.add(m); }
  g.add(lumps);
  // k 0..1: the blast opens it (the hole grows out of the flash, the rubble is there once the dust is up)
  g.userData.set = k => { const u = ease.out(clamp(k)); top.scale.setScalar(Math.max(0.001, 0.25 + 0.75 * u)); wall.scale.setScalar(Math.max(0.001, 0.3 + 0.7 * u)); lumps.visible = k > 0.35; top.visible = wall.visible = k > 0.02; };
  return g;
}
// both marks as the shot's story has them (trench 0..1, bite 0..1)
export function xiMarks(K, st, { trench = 0, bite = 0 } = {}) {
  if (trench > 0) K.give('trench', makeTrench, st.scene, [TRENCH.x, 0.018, FIRST.z]).userData.set(trench);
  if (bite > 0) K.give('bite', makeBite, st.scene).userData.set(bite);
}

// ---- the fight's props ----------------------------------------------------------------------------------------------------------------
// the vapor cone round a body faster than sound, in the film's own smoke: puffs of white steam on a bell round the flight line. A tight bright collar just
// behind the fist (round the forearm and the head), then a skirt that flares, streams back and thins out. cl: the set's Cloud;
// F: the fist; dir: the flight (unit); k 0..1: how far it has formed; o: { len, rad (m), n skirt puffs, collar puffs, flow (laps a
// second), size (puff scale), seed }
export function vapor(cl, t, F, dir, k, { len = 3.2, rad = 1.4, n = 60, collar = 20, flow = 1.6, size = 1, seed = 7 } = {}) {
  if (!cl || k <= 0.01) return;
  const d = dir.clone().normalize(), a = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), u = new THREE.Vector3().crossVectors(d, a).normalize(), w = new THREE.Vector3().crossVectors(d, u);
  const S0 = 0.3, R = s => 0.3 + (rad - 0.3) * (1 - Math.exp(-s / (0.3 * len)));      // the radius s metres behind the front edge
  const put = (s, ang, sz, alpha, tone, ink, sd) => {
    const r = R(s) * (0.35 + 0.65 * k), c = Math.cos(ang), sn = Math.sin(ang), b = S0 + s;
    cl.add(F.x - d.x * b + (u.x * c + w.x * sn) * r, F.y - d.y * b + (u.y * c + w.y * sn) * r, F.z - d.z * b + (u.z * c + w.z * sn) * r, sz * size, { seed: sd, tone, alpha, ink, rot: sd * 7 });
  };
  for (let i = 0; i < collar; i++) { const r1 = hash(seed * 13.1 + i * 7.7), r2 = hash(seed * 5.9 + i * 3.3); put(0.04 + 0.14 * r1, (i + 0.5 * r2) / collar * TAU + t * 0.8, (0.15 + 0.08 * r1) * (0.6 + 0.4 * k), k, TONES.steam, 0.5, r2 * 0.9 + 0.05); }
  for (let i = 0; i < n; i++) {
    const r1 = hash(seed * 31.7 + i * 3.1), r2 = hash(seed * 7.3 + i * 11.9), r3 = hash(seed * 2.3 + i * 5.7), v = (r1 + t * flow * (0.8 + 0.4 * r2)) % 1;
    const alpha = k * Math.pow(1 - v, 1.4) * smooth(clamp(v / 0.06));
    put(0.12 + v * len, r2 * TAU + 0.4 * v, (0.14 + 0.34 * v) * (0.75 + 0.5 * r3), alpha, v < 0.3 ? TONES.steam : TONES.pale, 0.45 * (1 - v), r3 * 0.9 + 0.05);
  }
}
// a shock bubble: a sphere lit only at its rim (fresnel), added light; from inside it tints the world. Scale it to the radius in metres;
// userData.mat.uniforms.uK.value: strength 0..1, uCol: colour (HDR)
export function makeDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 1 }, uCol: { value: new THREE.Color(1.6, 1.35, 0.9) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.08 + 0.92 * pow(f, 2.6)) * uK; gl_FragColor = vec4(uCol * a, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat); m.userData.inkSkip = true; m.renderOrder = 6; m.frustumCulled = false;
  const g = new THREE.Group(); g.add(m); g.userData.mat = mat; return g;
}
// a ring of air (normal +z): a sonic boom, the wave off a stopped blow, the shock along the grass
export function makeRing() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 96), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false, opacity: 0.8 })); m.userData.inkSkip = true; m.renderOrder = 4;
  const g = new THREE.Group(); g.add(m); g.userData.mat = m.material; return g;
}
// the crescent a swing throws: an arc round +x in the xy plane (its belly leads along +x); thick in the middle, thin at the tips
export function makeArc() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false, opacity: 0.85, side: THREE.DoubleSide });
  for (const [r, t, a] of [[1, 0.075, 1.5], [0.96, 0.05, 2.1], [0.92, 0.03, 2.5]]) { const geo = new THREE.TorusGeometry(r, t, 5, 40, a); geo.rotateZ(-a / 2); const m = new THREE.Mesh(geo, mat); m.userData.inkSkip = true; m.renderOrder = 4; g.add(m); }
  g.userData.mat = mat; return g;
}
// orient a prop: local +y along dir (the cone), or a basis (x along dir, z up) for the ring and the arc
const _m = new THREE.Matrix4();
export function aimY(o, dir) { o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); return o; }
export function aimX(o, dir, up = V(0, 1, 0)) { const x = dir.clone().normalize(), y = new THREE.Vector3().crossVectors(up, x).normalize(), z = new THREE.Vector3().crossVectors(x, y); _m.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(_m); return o; }

// the suit on his fist: the target's roundel on his knuckles and a warm glow round the fist (+z: along the forearm, out past the
// knuckles); the badge itself is `userData.badge` (scale it to pop it on)
export function makeSleeve() {
  const g = new THREE.Group();
  const tex = canvasTex(128, 128, (q, w) => { const c = w / 2; for (const [r, col] of [[62, '#22232E'], [56, '#FF962E'], [42, '#F4F4F8'], [28, '#FF962E'], [14, '#22232E']]) { q.fillStyle = col; q.beginPath(); q.arc(c, c, r, 0, TAU); q.fill(); } });
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.034, 28), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })); badge.position.z = 0.112; badge.userData.inkSkip = true; badge.renderOrder = 5; g.add(badge);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.z = 0.05; glow.userData.inkSkip = true; g.add(glow);
  g.userData.glow = glow.material; g.userData.badge = badge; return g;
}
