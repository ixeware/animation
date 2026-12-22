// The country round the arena, for the moments when one looks at it from outside or when a stand is missing: fields in the shape of a dial, a road from every gate,
// farms, a village with a clock tower to the north; over all of it a deck of clouds that a blow can open.
//   const L = makeCountry();  P.on(L.group);
//   L.sky(t, { open: 0..1, R: radius of the hole, zip: metres the slit has run to the north, w: its half width });  L.sky(null): no clouds
//   L.line(k)  the straight line from the twelve to the tower, 0..1      L.clock(h, m)      L.hole(k, [x, y, size])  the hole in the clock      L.X  its own effects
import * as THREE from 'three';
import { cel, hull, part, smoothNormals, SHADOW_LAYER } from './cel.js';
import { canvasTex, tint, blot } from './tex.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Heap, M4, BOX, house, TC, makeBreach } from './town.js';
import { makeFx } from './fx.js';
import { paint } from './build.js';
import { lerp, clamp, srand, smooth, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIZE = 900, INK = '#43324A';
const FIELD = ['#A9BE72', '#C3C97C', '#E2CE7E', '#EAD999', '#93B06C', '#D5BC74', '#B4C48C', '#CBAA74', '#9DB77E', '#DCC58A'];
const north = 170;      // where the tower stands, in metres from the middle of the arena

// x and z in metres; the middle of the arena is the middle of the picture
function painted(px, seed) {
  return canvasTex(px, px, g => {
    const r = srand(seed), S = px / SIZE, jr = q => (r() - 0.5) * 2 * q; g.fillStyle = '#A9BE72'; g.fillRect(0, 0, px, px); g.setTransform(S, 0, 0, S, px / 2, px / 2); g.lineJoin = g.lineCap = 'round';
    // rings of fields between the twelve roads; from far above the country goes on where the dial ends
    const RR = [50, 84, 122, 166, 214, 268, 330, 400, 480, 580, 700], N = [12, 24, 24, 36, 36, 48, 48, 60, 60, 72, 72], P = RR.map((q, j) => Array.from({ length: N[j] }, (_, i) => { const road = i % (N[j] / 12) === 0, a = (i + (road ? 0 : jr(0.26))) / N[j] * 6.28319, d = q + (j ? jr(q * 0.03) : 0); return [Math.sin(a) * d, -Math.cos(a) * d]; }));
    const poly = L => { g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); }, mid = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < N[j + 1]; i++) {
      const m = N[j + 1] / N[j], at = u => { const v = u / m, f = Math.floor(v); return mid(P[j][f % N[j]], P[j][(f + 1) % N[j]], v - f); }, a = at(i), b = at(i + 1), c = P[j + 1][(i + 1) % N[j + 1]], d = P[j + 1][i], cut = r() < 0.4 ? 0.3 + 0.4 * r() : 1;
      for (const [u0, u1] of cut < 1 ? [[0, cut], [cut, 1]] : [[0, 1]]) { const q = [mid(a, d, u0), mid(b, c, u0), mid(b, c, u1), mid(a, d, u1)], col = FIELD[Math.floor(r() * FIELD.length)], n = 5 + Math.floor(7 * r()), way = r() < 0.5; g.save(); poly(q); g.fillStyle = col; g.fill(); g.clip(); g.strokeStyle = tint(col, 0.86); g.lineWidth = 0.7; for (let k = 1; k < n; k++) { const u = k / n, s = way ? [mid(q[0], q[1], u), mid(q[3], q[2], u)] : [mid(q[0], q[3], u), mid(q[1], q[2], u)]; g.beginPath(); g.moveTo(...s[0]); g.quadraticCurveTo((s[0][0] + s[1][0]) / 2 + jr(2), (s[0][1] + s[1][1]) / 2 + jr(2), ...s[1]); g.stroke(); }
        if (r() < 0.3) { g.fillStyle = tint(col, 1.08); for (let k = 0; k < 4; k++) { const u = r(), v = r(), p = mid(mid(q[0], q[1], u), mid(q[3], q[2], u), v); blot(g, r, p[0], p[1], 4 + 5 * r(), 2 + 3 * r(), 8); } } g.restore(); poly(q); g.strokeStyle = INK; g.lineWidth = 0.55; g.stroke(); g.strokeStyle = '#5E7F4E'; g.lineWidth = 1.7; g.setLineDash([3 + 5 * r(), 2 + 9 * r()]); poly(q); g.stroke(); g.setLineDash([]); }
    }
    // a river that goes round the east side
    const W0 = [[460, -300], [330, -210], [262, -120], [196, -40], [150, 60], [108, 130], [20, 176], [-80, 236], [-120, 330], [-90, 470]], way = L => { g.beginPath(); g.moveTo(...L[0]); for (let i = 1; i < L.length - 1; i++) g.quadraticCurveTo(...L[i], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); g.lineTo(...L[L.length - 1]); };
    for (const [w, c] of [[13, INK], [12, '#D9CFA0'], [9.4, INK], [8.6, '#7DB2DE']]) { way(W0); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.setLineDash([9, 14]); way(W0.map(([x, z]) => [x + 1.4, z + 1])); g.lineWidth = 0.7; g.strokeStyle = '#E9F5FF'; g.stroke(); g.setLineDash([]);
    // twelve roads. The one to the north goes round, not straight
    for (let i = 0; i < 12; i++) { const a = i * 30 * DEG, d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], L = [44, 90, 140, 200, 270, 350, 450, 620].map((q, k) => { const s = i === 0 ? [0, 9, 17, 11, 2, -8, 4, 0][k] : jr(5 + 0.02 * q) * (k > 0); return [d[0] * q + n[0] * s, d[1] * q + n[1] * s]; }); for (const [w, c] of [[5.2, INK], [4.3, '#EAD9AE'], [0.5, '#CDB68A']]) { way(L); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
    // trodden ground round the walls and in the village
    for (const [x, z, a, b] of [[0, 0, 55, 55], [0, -north, 40, 30], [34, -north - 8, 22, 18]]) { g.fillStyle = '#E3D0A2'; blot(g, r, x, z, a, b, 22); } g.fillStyle = '#D3BD8E'; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 44 + 9 * r(); blot(g, r, Math.sin(a) * d, Math.cos(a) * d, 1 + 2 * r(), 0.5 + r(), 6); }
  }, { aniso: 8 });
}

export function makeCountry({ seed = 7, px = 4096, clouds = 190 } = {}) {
  const G = new THREE.Group(), L = { group: G, north }, r = srand(seed);
  const ground = part(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), cel({ color: '#FFFFFF', shade: '#9A8FC0', map: painted(px, seed), mapT: [1, 1, 0, 0] }), { shadow: false }); ground.position.y = -0.09; ground.frustumCulled = false; G.add(ground); L.ground = ground;
  // houses: a village round the tower, a farm here and there
  const H = new Heap(), put = (x, z, yaw, detail = 0) => house(H, r, { x, z, yaw, w: lerp(6, 9, r()), d: lerp(9, 13, r()), h: lerp(4.6, 7, r()), rh: lerp(3, 4.6, r()), wall: TC.wall[Math.floor(r() * 5)], roof: TC.roof[Math.floor(r() * 5)], detail });
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 17 + 40 * Math.sqrt(r()), x = Math.cos(a) * d * 1.3, z = -north - 4 + Math.sin(a) * d * 0.72; if (Math.abs(x) < 9 && z > -north) continue; put(x, z, a + (r() < 0.5 ? 0 : 1.57), z > -north ? 1 : 0); }
  for (let i = 0; i < 17; i++) { const a = r() * 6.283, d = lerp(92, 330, r()), x = Math.sin(a) * d, z = -Math.cos(a) * d; if (Math.abs(x) < 24 && z < 0) continue; put(x, z, a); put(x + 11, z + 5, a + 1.5); }
  // tents and stalls outside the walls
  { const cone = new THREE.ConeGeometry(1, 1, 10).toNonIndexed(), col = ['#C8402F', '#F1DDB4', '#D9912F', '#4F86B8', '#F1DDB4', '#7E5A9A']; cone.deleteAttribute('uv'); for (let i = 0; i < 26; i++) { const a = (i + 0.6 * r()) / 26 * 6.283, d = 48 + 6 * r(), k = lerp(2, 3.4, r()); if (Math.abs(Math.sin(a) * d) < 7 && Math.cos(a) > 0) continue; H.add(cone, M4(Math.sin(a) * d, 0.9 * k, -Math.cos(a) * d, 0, [k, 1.7 * k, k]), col[i % 6], 0.8, INK, 20); } }
  G.add(L.houses = H.mesh({ lw: 0.09 }));
  // trees: round heads on nothing, from here one does not see more
  { const P = [], C = [], b = new THREE.IcosahedronGeometry(1, 2), dye = ['#7FA35A', '#6C9152', '#92B266'], add = (x, z, k) => { P.push(b.clone().applyMatrix4(M4(x, 0.75 * k, z, r() * 6, [k * lerp(0.85, 1.15, r()), k * lerp(0.8, 1.1, r()), k]))); C.push(dye[Math.floor(r() * 3)]); };
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = lerp(62, 300, Math.sqrt(r())), x = Math.sin(a) * d, z = -Math.cos(a) * d; if (Math.abs(x) < 13 && z < 0) continue; for (let k = 0; k < 1 + 3 * r() * r(); k++) add(x + 5 * (r() - 0.5) * k, z + 5 * (r() - 0.5) * k, lerp(1.5, 3.4, r())); }
    const by = dye.map(q => P.filter((_, i) => C[i] === q)); by.forEach((l, i) => { const g = mergeGeometries(l.map(x => { x.deleteAttribute('uv'); return x; })); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); smoothNormals(g); G.add(part(g, cel({ color: dye[i], shade: ['#4F7350', '#42634A', '#5E8453'][i], at: 0.1 }), { hull: { w: 0.16, min: 0.7, max: 6, color: INK, smooth: true } })); }); }
  // the tower
  const TW = new THREE.Group(); TW.position.set(0, 0, -north); G.add(TW); { const Q = new Heap(); Q.add(BOX, M4(0, 13, 0, 0, [7, 26, 7]), '#E8D3A6', 1.5, INK); Q.add(BOX, M4(0, 26.4, 0, 0, [8.4, 1, 8.4]), '#8E5148', 1.2, INK); Q.add(BOX, M4(0, 17.2, 0, 0, [7.7, 0.6, 7.7]), '#8E5148', 1, INK); Q.add(BOX, M4(0, 1.2, 0, 0, [8.6, 2.4, 8.6]), '#CDB48A', 1.2, INK); const roof = new THREE.ConeGeometry(6.2, 12, 4).rotateY(Math.PI / 4).toNonIndexed(); roof.deleteAttribute('uv'); Q.add(roof, M4(0, 32.9, 0), '#C8603C', 1.4, INK, 20); for (const s of [-1, 1]) for (const y of [6, 12]) Q.add(BOX, M4(s * 1.6, y, 3.53, 0, [1, 2.2, 0.1]), '#5B4A66', 0.8, INK); TW.add(Q.mesh({ lw: 0.13 })); }
  const face = new THREE.Group(); face.position.set(0, 21.8, 3.56); TW.add(face); const disc = (R, z, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(R, 48), cel({ color: c, shade: c, at: -1 })); m.position.z = z; m.frustumCulled = false; face.add(m); return m; }; disc(3.1, 0.02, INK); disc(2.85, 0.05, '#D9A53E'); disc(2.55, 0.08, '#FFF6DE'); const bar = (len, w, back = 0.3) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, len + back), cel({ color: INK, shade: INK, at: -1 })); m.position.y = (len - back) / 2; g.add(m); face.add(g); m.frustumCulled = false; return g; }; for (let i = 0; i < 12; i++) { const g = bar(0.42, i % 3 ? 0.13 : 0.24, 0), a = i * 30 * DEG; g.position.set(Math.sin(a) * 2.02, Math.cos(a) * 2.02, 0.1); g.rotation.z = -a; } const hh = bar(1.25, 0.3), mm = bar(1.95, 0.2); hh.position.z = 0.13; mm.position.z = 0.16;
  L.tower = TW; L.face = face; L.clock = (h, m) => { hh.rotation.z = -(h % 12 + m / 60) * 30 * DEG; mm.rotation.z = -m * 6 * DEG; return L; }; L.clock(0, 0); const BR = makeBreach({ r: 1.5, seed: 5, inside: '#3A2442', rim: '#2B1420', color: '#E8D3A6', shade: '#A98A78', n: 12 }); face.add(BR); L.breach = BR; L.hole = (k, [x, y, s] = [0.3, 0.2, 1]) => { BR.position.set(x, y, 0.2); BR.scale.setScalar(s); BR.userData.set(k); return L; }; L.hole(0);
  // the straight line: what is left of a field when something has gone over it
  { const map = canvasTex(256, 2048, (g, w, h) => { const q = srand(seed + 3), e = s => Array.from({ length: 60 }, (_, i) => [w / 2 + s * (70 + 16 * q()), i / 59 * h]); g.clearRect(0, 0, w, h); const a = e(-1), b = e(1); g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); b.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#F7EBC4'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); for (let i = 0; i < 80; i++) { const x = w / 2 + (q() - 0.5) * 120, y = q() * h, l = 60 + 260 * q(); g.strokeStyle = q() < 0.5 ? '#D2B987' : '#B99A70'; g.lineWidth = 2 + 4 * q(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (q() - 0.5) * 6, y + l); g.stroke(); } }); const g = new THREE.PlaneGeometry(9, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), m = new THREE.Mesh(g, paint(map, { write: false })); m.position.set(0, 0.06, -24); m.frustumCulled = false; m.renderOrder = 1; G.add(m); L.strip = m; L.line = k => { m.visible = k > 0.001; m.scale.z = Math.max(0.001, (north - 28) * k); return L; }; L.line(0); }
  // the clouds: heaps on a white floor. The floor has the same hole
  const X = makeFx({ puffs: 2600, shards: 90, rings: 8 }); G.add(X.group); L.X = X; const Y0 = 78, deck = []; { const q = srand(seed + 9); for (let i = 0; i < clouds; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * 250; deck.push({ x: Math.cos(a) * d, z: Math.sin(a) * d - 40, y: Y0 + (q() - 0.5) * 9, r: lerp(9, 21, q() * q()), yaw: q() * 6.28 }); } }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uH: { value: new THREE.Vector4(0, 0, 0, 0) } }, vertexShader: 'varying vec2 vW; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform vec4 uH; varying vec2 vW; void main() { float n = 3.0 * sin( vW.x * 0.11 + 2.0 * sin( vW.y * 0.07 ) ) + 2.0 * sin( vW.y * 0.17 ); if ( length( vW ) < uH.x + n * step( 0.5, uH.x ) ) discard; if ( vW.y < 0.0 && vW.y > - uH.y && abs( vW.x ) < uH.z * smoothstep( - uH.y, - uH.y + 60.0, vW.y ) + n * 0.3 ) discard; float s = 0.5 + 0.5 * sin( vW.x * 0.045 + 1.7 * sin( vW.y * 0.03 ) ) * sin( vW.y * 0.05 ); gl_FragColor = vec4( mix( vec3( 0.80, 0.83, 0.95 ), vec3( 0.90, 0.92, 0.99 ), step( 0.55, s ) ), 1.0 ); }' })); floor.position.y = Y0 - 5; floor.frustumCulled = false; G.add(floor);
  L.sky = (t, { open = 0, R = 70, zip = 0, w = 16 } = {}) => {
    X.begin(); floor.visible = t !== null; if (t === null) return L; const H1 = R * open; floor.material.uniforms.uH.value.set(H1, zip, w, 0);
    for (const c of deck) { const d = Math.max(0.5, Math.hypot(c.x, c.z)), m = H1 > 0 ? Math.pow(Math.pow(d, 3) + Math.pow(H1 + 5, 3), 1 / 3) : d; let x = c.x / d * m, z = c.z / d * m; if (zip > 0 && z < 0) { const f = smooth((z + zip) / 60), q = Math.max(0.5, Math.abs(x)), g = Math.pow(Math.pow(q, 3) + Math.pow(w * f + 4 * f, 3), 1 / 3); x = (x < 0 ? -1 : 1) * g; } X.cloud(x, c.y, z, c.r, 'cloud', c.yaw + 0.01 * t, 1, 8, 0.1); }
    if (H1 > 1) { const q = srand(seed + 31); for (let i = 0; i < 52; i++) { const a = (i + 0.7 * q()) / 52 * 6.283, e = lerp(-1, 1, q()), x = Math.sin(a) * (H1 + 4 + 2 * e), z = Math.cos(a) * (H1 + 4 + 2 * e), k = lerp(6, 10, q()); if (zip > H1 && z < 0 && Math.abs(x) < w * 0.8) continue; X.cloud(x, Y0 - 3 + 1.6 * e, z, k * smooth(open * 3), 'cloud', a * 3, 0.95, 7, 0.1); } }
    if (zip > H1) { const q = srand(seed + 41), n = 30; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i + q()) / n, z = -lerp(H1 * 0.9, 330, u), f = smooth((z + zip) / 60), k = lerp(5, 9, q()); if (f > 0.02) X.cloud(s * (w * f + 3 + 3 * q()), Y0 - 3, z, k * smooth(f * 3), 'cloud', i + s, 0.95, 6, 0.1); } }
    return L;
  };
  return L.sky(null);
}
void clamp; void V; void SHADOW_LAYER;
