// Harbor Hill Academy Stadium by day: an American football field (yard lines, numbers, end zones), a red apron round it, a
// bowl of stands for thirty thousand (seat rows, stairs, a second tier), a scoreboard on posts behind the west end zone, a
// graduation stage in the east end zone, goalposts, floodlights, flags, a sky with drawn clouds. X runs along the field
// (the 50-yard line is x = 0, the scoreboard is at -X, the stage at +X), Z across it.
//   const st = makeStadium(); S.use(st); st.focus(x, z); st.update(t, camera, { cheer, glass, cut, ... })
// Spectators are instanced blobs (body, head, hair in one mesh per sector, coloured per instance); they bob when they cheer.
// What the fight leaves behind is switched on by update(): the lane of grass turned to glass, the scoreboard cut in two.
import * as THREE from 'three';
import { toonMat, part, U } from '../engine/toon.js';
import { canvasTex, srand, rr, clamp, lerp, smooth, TAU, DEG } from '../engine/util.js';
import { box, rbox, cyl, merged, placed } from '../engine/geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const YD = 0.9144;
export const NAVY = '#1C2F5E', GOLD = '#F2B92E', CREAM = '#F4EFE2', TRACK = '#C4694A';
// FL, FW: half the field (with end zones), GL: a goal line; BX, BZ, CR: the wall round the apron (a rounded rectangle);
// tiers: [offset from the wall, height] of the first and the last row
export const SD = { FL: 60 * YD, FW: 26.667 * YD, GL: 50 * YD, BX: 64, BZ: 33.5, CR: 13, wall: 2.7,
  lower: { off: [0.6, 23], y: [2.9, 14.6], rows: 27 }, upper: { off: [25.5, 44], y: [18.5, 31.8], rows: 22 },
  board: { x: -61.2, y: 10.4, w: 22, h: 9.4 }, stage: { x: 50.2, w: 7.5, d: 17, h: 1.45 }, key: [-0.36, 0.74, 0.57] };
const OL = { w: 0.02, min: 1.2, max: 4.5 }, OLT = { w: 0.012, min: 1, max: 3 };

// ---- the bowl's plan: the wall is a rounded rectangle; a ring `off` metres outside it is one too (corner radius CR + off) --------
// s: metres along the wall's own perimeter from the middle of the +Z side, going towards +X (clockwise seen from above)
const SX = SD.BX - SD.CR, SZ = SD.BZ - SD.CR, ARC = SD.CR * Math.PI / 2;
export const PERIM = 4 * SX + 4 * SZ + 4 * ARC;
export function ringAt(s, off, out = {}) {
  s = ((s % PERIM) + PERIM) % PERIM;
  const R = SD.CR + off, seg = [[SX, 0], [ARC, 1], [2 * SZ, 2], [ARC, 3], [2 * SX, 4], [ARC, 5], [2 * SZ, 6], [ARC, 7], [SX, 8]];
  let k = 0; while (k < seg.length - 1 && s > seg[k][0]) { s -= seg[k][0]; k++; }
  const a = s / SD.CR; let x, z, nx, nz;
  if (k === 0) { x = s; z = SZ + R; nx = 0; nz = 1; }
  else if (k === 1) { x = SX + R * Math.sin(a); z = SZ + R * Math.cos(a); nx = Math.sin(a); nz = Math.cos(a); }
  else if (k === 2) { x = SX + R; z = SZ - s; nx = 1; nz = 0; }
  else if (k === 3) { x = SX + R * Math.cos(a); z = -SZ - R * Math.sin(a); nx = Math.cos(a); nz = -Math.sin(a); }
  else if (k === 4) { x = SX - s; z = -SZ - R; nx = 0; nz = -1; }
  else if (k === 5) { x = -SX - R * Math.sin(a); z = -SZ - R * Math.cos(a); nx = -Math.sin(a); nz = -Math.cos(a); }
  else if (k === 6) { x = -SX - R; z = -SZ + s; nx = -1; nz = 0; }
  else if (k === 7) { x = -SX - R * Math.cos(a); z = SZ + R * Math.sin(a); nx = -Math.cos(a); nz = Math.sin(a); }
  else { x = -SX + s; z = SZ + R; nx = 0; nz = 1; }
  out.x = x; out.z = z; out.nx = nx; out.nz = nz; return out;
}
// where the ring's parameter is at the middle of each side
export const SIDE = { pz: 0, px: SX + ARC + SZ, nz: SX + ARC + 2 * SZ + ARC + SX, nx: PERIM - SX - ARC - SZ };
// a seat: row r of a tier (0 = the front row) at s; returns { x, y, z, rot } with rot facing the field
export function seatAt(tier, r, s) {
  const T = SD[tier], u = r / (T.rows - 1), p = ringAt(s, lerp(T.off[0], T.off[1], u));
  return { x: p.x, y: lerp(T.y[0], T.y[1], u) + 0.02, z: p.z, rot: Math.atan2(-p.nx, -p.nz) };
}
const STAIR = PERIM / 20;                                  // a stair every 18.4 m of the wall's perimeter, one in the middle of every side
const onStair = s => { const d = ((s % STAIR) + STAIR) % STAIR; return d < 0.75 || d > STAIR - 0.75; };
// the thousand students: four blocks of 250 (10 rows of 25) at the front of the lower tier, either side of the middle stair
// of both long sides (x from -17.6 to 17.6). Each seat: { x, y, z, rot, side: 1 (+Z) | -1, half, row, col }
export const STUD = { rows: 10, cols: 25 };
export function studentSeats() {
  const out = [];
  for (const side of [1, -1]) for (const h of [-1, 1]) for (let r = 0; r < STUD.rows; r++) for (let c = 0; c < STUD.cols; c++) {
    const s = (side > 0 ? 0 : PERIM / 2) + h * (0.75 + (c + 0.5) * (STAIR - 1.5) / STUD.cols), p = seatAt('lower', r, s);
    out.push({ ...p, side, half: h, row: r, col: c });
  }
  return out;
}
// the west end (behind the scoreboard) has no upper tier
const upperAt = s => Math.abs(((s - SIDE.nx + PERIM * 1.5) % PERIM) - PERIM / 2) > SZ + ARC * 0.9;

// ---- light --------------------------------------------------------------------------------------------------------------------
function daylight(scene, { dir, key = 2.2, color = '#FFF2DE', sky = '#C6D8FF', ground = '#9EC27C', hemi = 1.0, size = 26, far = 260, map = 4096 }) {
  const keyDir = V(...dir).normalize(), H = new THREE.HemisphereLight(sky, ground, hemi), L = new THREE.DirectionalLight(color, key);
  L.castShadow = true; L.shadow.mapSize.set(map, map); Object.assign(L.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far });
  L.shadow.bias = -0.0006; L.shadow.normalBias = 0.04; L.shadow.radius = 3;
  scene.add(H, L, L.target);
  const focus = (x = 0, z = 0, sz = size) => { L.target.position.set(x, 0, z); L.position.copy(L.target.position).addScaledVector(keyDir, far * 0.5); L.target.updateMatrixWorld(); if (sz !== L.shadow.camera.right) { Object.assign(L.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz }); L.shadow.camera.updateProjectionMatrix(); } };
  focus();
  return { keyDir, key: L, hemi: H, focus };
}

// ---- the sky: a dome painted with a gradient and cumulus in three tones (lit body, lavender underside, bright crown) ----------
function skyDome() {
  const t = canvasTex(4096, 1024, (g, w, h) => {
    const hz = h * 0.5, gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#2B6FD6'); gr.addColorStop(0.45, '#4C96EA'); gr.addColorStop(0.82, '#8FC6F6'); gr.addColorStop(1, '#D4ECFB'); g.fillStyle = gr; g.fillRect(0, 0, w, hz); g.fillStyle = '#D4ECFB'; g.fillRect(0, hz, w, h - hz);
    const r = srand(77);
    const cloud = (cx, cy, s, q) => {
      const puffs = []; for (let i = 0; i < 9; i++) puffs.push([cx + (i - 4) * 30 * s + rr(q, -9, 9), (34 - Math.abs(i - 4) * 5.5 + rr(q, 0, 12)) * s]);
      const body = (col, dx, dy, k = 1) => { g.fillStyle = col; g.beginPath(); for (const [x, rad] of puffs) { g.moveTo(x + dx + rad * k, cy + dy); g.arc(x + dx, cy + dy - rad * 0.55, rad * k, 0, TAU); } g.fill(); g.fillRect(cx - 132 * s + dx, cy + dy - 13 * s, 264 * s, 13 * s); };
      body('#AEBFE4', 0, 9 * s); body('#EEF3FB', 0, 0); body('#FFFFFF', 7 * s, -8 * s, 0.76);
    };
    for (let c = 0; c < 26; c++) { const cy = hz * rr(r, 0.5, 0.93); cloud(r() * w, cy, rr(r, 0.6, 1.25) * (1.75 - cy / hz) * 1.45, srand(c * 7 + 1)); }
    for (let c = 0; c < 6; c++) cloud(r() * w, hz * rr(r, 0.2, 0.42), rr(r, 1.7, 2.5), srand(c * 5 + 99));      // big ones high up
  }, { aniso: 4, mip: false });
  const m = new THREE.Mesh(new THREE.SphereGeometry(440, 48, 24), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.94, 0.94, 0.94), side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
}

// ---- the field, painted: mowing stripes, lines, numbers, end zones, the seal at midfield; the apron round it ---------------------
const GX = 72, GZ = 42, PX = 28;
function fieldTex() {
  return canvasTex(GX * 2 * PX, GZ * 2 * PX, (g, w, h) => {
    const X = x => (x + GX) * PX, Z = z => (z + GZ) * PX, r = srand(19), FL = SD.FL, FW = SD.FW, GL = SD.GL;
    g.fillStyle = '#8E90A0'; g.fillRect(0, 0, w, h);                                                             // concrete under the stands
    g.fillStyle = TRACK; g.beginPath(); g.roundRect(X(-SD.BX), Z(-SD.BZ), 2 * SD.BX * PX, 2 * SD.BZ * PX, SD.CR * PX); g.fill();
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,214,190' : '96,40,26'},${rr(r, 0.05, 0.14)})`; g.fillRect(X(rr(r, -SD.BX, SD.BX)), Z(rr(r, -SD.BZ, SD.BZ)), rr(r, 2, 7), rr(r, 2, 5)); }
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.beginPath(); g.roundRect(X(-SD.BX + 2.2), Z(-SD.BZ + 2.2), 2 * (SD.BX - 2.2) * PX, 2 * (SD.BZ - 2.2) * PX, (SD.CR - 2.2) * PX); g.stroke();
    // grass: stripes of five yards, a mottle of blades, soft patches
    const M = 2.4;
    for (let i = -13; i < 13; i++) { g.fillStyle = (i & 1) ? '#63BE58' : '#55AE50'; g.fillRect(X(i * 5 * YD), Z(-FW - M), 5 * YD * PX + 1, 2 * (FW + M) * PX); }
    g.fillStyle = '#63BE58'; g.fillRect(X(-FL - M), Z(-FW - M), (FL - 13 * 5 * YD + M) * PX + 2, 2 * (FW + M) * PX); g.fillStyle = '#55AE50'; g.fillRect(X(13 * 5 * YD) - 1, Z(-FW - M), (FL - 13 * 5 * YD + M) * PX, 2 * (FW + M) * PX);
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '34,110,44' : '196,240,140'},${rr(r, 0.08, 0.24)})`; g.fillRect(X(rr(r, -FL - M, FL + M)), Z(rr(r, -FW - M, FW + M)), 2, rr(r, 3, 8)); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '20,96,36' : '186,236,120'},${rr(r, 0.04, 0.09)})`; g.beginPath(); g.ellipse(X(rr(r, -FL, FL)), Z(rr(r, -FW, FW)), rr(r, 40, 210), rr(r, 24, 100), r() * 3, 0, TAU); g.fill(); }
    // end zones
    for (const s of [-1, 1]) {
      g.fillStyle = NAVY; g.fillRect(X(s > 0 ? GL : -FL), Z(-FW), (FL - GL) * PX, 2 * FW * PX);
      g.save(); g.translate(X(s * (GL + FL) / 2), Z(0)); g.rotate(s * Math.PI / 2); g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${6.3 * PX}px Graduate`; g.fillText(s < 0 ? 'HARBOR HILL' : 'ACADEMY', 0, 0.3 * PX); g.restore();
    }
    // lines
    g.fillStyle = '#F7F7F2'; const lw = 0.13 * PX;
    g.fillRect(X(-FL) - 0.9 * PX, Z(-FW) - 0.9 * PX, 2 * FL * PX + 1.8 * PX, 0.9 * PX); g.fillRect(X(-FL) - 0.9 * PX, Z(FW), 2 * FL * PX + 1.8 * PX, 0.9 * PX);
    g.fillRect(X(-FL) - 0.9 * PX, Z(-FW), 0.9 * PX, 2 * FW * PX); g.fillRect(X(FL), Z(-FW), 0.9 * PX, 2 * FW * PX);
    for (let yd = 0; yd <= 100; yd += 5) g.fillRect(X((yd - 50) * YD) - lw / 2, Z(-FW), yd === 0 || yd === 100 ? lw * 2 : lw, 2 * FW * PX);
    for (let yd = 1; yd < 100; yd++) if (yd % 5) for (const z of [-FW + 0.3, -6.4, 5.8, FW - 0.9]) g.fillRect(X((yd - 50) * YD) - lw * 0.4, Z(z), lw * 0.8, 0.6 * PX);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${2.0 * PX}px Graduate`;
    for (let yd = 10; yd <= 90; yd += 10) for (const s of [-1, 1]) {
      const n = String(yd <= 50 ? yd : 100 - yd); g.save(); g.translate(X((yd - 50) * YD), Z(s * (FW - 11.2))); if (s < 0) g.rotate(Math.PI);
      g.fillText(n[0], -0.95 * PX, 0); g.fillText(n[1], 0.95 * PX, 0); g.restore();
    }
    // the seal at midfield
    g.save(); g.translate(X(0), Z(0)); const R = 5.2 * PX;
    g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(0, 0, R * 0.93, 0, TAU); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(0, 0, R * 0.74, 0, TAU); g.fill();
    g.fillStyle = GOLD; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, rad = (i & 1 ? 0.27 : 0.66) * R; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); g.fill();
    g.fillStyle = NAVY; g.font = `${1.5 * PX}px Graduate`; g.fillText('HHA', 0, 0.1 * PX); g.restore();
    // wear near the benches and the foot of the wall
    const ag = g.createRadialGradient(X(0), Z(0), SD.BZ * PX * 0.9, X(0), Z(0), SD.BX * PX * 1.2); ag.addColorStop(0, 'rgba(40,20,30,0)'); ag.addColorStop(1, 'rgba(40,20,30,0.22)'); g.fillStyle = ag; g.fillRect(0, 0, w, h);
  }, { aniso: 16 });
}

// ---- stands: one strip of rows per tier round the bowl, textured with seats ---------------------------------------------------
function seatTex(seat, dark) {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#9A9CAC'; g.fillRect(0, 0, w, h); g.fillStyle = '#6E7084'; g.fillRect(0, 0, w, 13);                      // the tread and the riser's shade
    for (let i = 0; i < 6; i++) { const x = i * w / 6 + 5; g.fillStyle = dark; g.beginPath(); g.roundRect(x, 14, w / 6 - 10, 44, 7); g.fill(); g.fillStyle = seat; g.beginPath(); g.roundRect(x + 2, 15, w / 6 - 14, 34, 6); g.fill(); }
  }, { aniso: 8, repeat: [1, 1] });
}
function tierGeo(T, N, open) {      // open(s): true where this tier has rows
  const pos = [], uv = [], idx = [], p = {}, q = {};
  let n = 0;
  for (let i = 0; i < N; i++) {
    const s0 = i / N * PERIM, s1 = (i + 1) / N * PERIM; if (open && !(open((s0 + s1) / 2))) continue;
    ringAt(s0, T.off[0] - 0.45, p); ringAt(s0, T.off[1] + 0.45, q); const a = n; pos.push(p.x, T.y[0] - 0.42, p.z, q.x, T.y[1] + 0.05, q.z); uv.push(s0 / 3.3, 0, s0 / 3.3, T.rows);
    ringAt(s1, T.off[0] - 0.45, p); ringAt(s1, T.off[1] + 0.45, q); pos.push(p.x, T.y[0] - 0.42, p.z, q.x, T.y[1] + 0.05, q.z); uv.push(s1 / 3.3, 0, s1 / 3.3, T.rows);
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); n += 4;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a vertical band round the bowl between two heights at an offset (walls, fascias); uv.x in metres / tile
function bandGeo(off, y0, y1, N, tile = 8, open = null, off1 = off, flip = false) {
  const pos = [], uv = [], idx = [], p = {}; let n = 0;
  for (let i = 0; i < N; i++) {
    const s0 = i / N * PERIM, s1 = (i + 1) / N * PERIM; if (open && !open((s0 + s1) / 2)) continue; const a = n;
    for (const s of [s0, s1]) { ringAt(s, off, p); pos.push(p.x, y0, p.z); ringAt(s, off1, p); pos.push(p.x, y1, p.z); const u = (flip ? -s : s) / tile; uv.push(u, 0, u, 1); }
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); n += 4;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---- spectators: one instanced mesh per sector of the bowl. A person is a tapered body, a head and a cap of hair in one
// geometry; aPart says which of the instance's colours a vertex takes. They bob when uCheer > 0 (each at his own beat) ----------
const SPEC_VS = /* glsl */`
  attribute float aPart; attribute vec3 aShirt; attribute vec3 aSkin; attribute vec3 aHair; attribute float aPh;
  uniform float uTime; uniform float uCheer; uniform vec3 uWaveC; uniform float uWaveT;
  varying vec3 vCol; varying vec3 vN; varying float vFogZ;
  void main() {
    vec4 p = instanceMatrix * vec4( position, 1.0 );
    float ch = uCheer * ( 0.35 + 0.65 * fract( aPh * 7.31 ) );
    p.y += ch * 0.16 * abs( sin( uTime * ( 5.0 + 3.0 * aPh ) + aPh * 40.0 ) ) + ch * 0.1;
    vCol = aPart < 0.5 ? aShirt : aPart < 1.5 ? aSkin : aHair;
    vN = normalize( mat3( instanceMatrix ) * normal );
    vec4 mv = modelViewMatrix * p; vFogZ = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const SPEC_FS = /* glsl */`
  uniform vec3 uKey; uniform vec3 uShade; uniform vec4 uFog; uniform float uDim;
  varying vec3 vCol; varying vec3 vN; varying float vFogZ;
  void main() {
    float d = dot( normalize( vN ), uKey ), lit = smoothstep( 0.0, 0.08, d );
    vec3 col = vCol * mix( uShade, vec3( 1.0 ), lit ) * uDim;
    float f = 1.0 - exp( - uFog.a * uFog.a * vFogZ * vFogZ );
    gl_FragColor = vec4( mix( col, uFog.rgb, f ), 1.0 );
  }`;
function personGeo() {
  const body = new THREE.CylinderGeometry(0.17, 0.2, 0.62, 6, 1); body.translate(0, 0.31, 0); body.scale(1, 1, 0.7);
  const head = new THREE.IcosahedronGeometry(0.135, 1); head.translate(0, 0.79, 0);
  const hair = new THREE.SphereGeometry(0.146, 7, 3, 0, TAU, 0, Math.PI * 0.52); hair.rotateX(-0.35); hair.translate(0, 0.8, -0.005);
  const parts = [body, head, hair].map((g, k) => { const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals(); const n = gg.attributes.position.count; gg.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(k), 1)); gg.deleteAttribute('uv'); return gg; });
  return mergeGeometries(parts, false);
}
const SHIRTS = ['#E8533A', '#3B7DD8', '#F2C230', '#3E8A4E', '#F4F1EC', '#8A5BD0', '#F28A1E', '#2FB6B0', '#E86A9A', '#5A6078', '#1C2F5E', '#C7382E', '#7AC25A', '#F4F1EC', '#F2B92E', '#1C2F5E', '#F4F1EC'];
const SKINS = ['#F5D3B5', '#ECC09A', '#DDA780', '#BE855C', '#95603F', '#F8DEC8', '#D9A27A'];
const HAIRS = ['#1E1A22', '#3A2A1E', '#6B4A2A', '#B88A4A', '#8A3A22', '#2A2A3A', '#D8C08A', '#141218', '#C9C4CC'];

// ---- pieces of the set ---------------------------------------------------------------------------------------------------------
function goalpost() {
  const y = toonMat({ color: '#F6C416', rim: 0.2 }), g = new THREE.Group();
  const bar = h => cyl(0.09, 0.09, h, 12);
  const neck = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(2.0, 0, 0), V(2.0, 1.6, 0), V(1.7, 2.6, 0), V(0.9, 3.02, 0), V(0, 3.05, 0)]), 20, 0.11, 10), y, { outline: OLT }); g.add(neck);
  const cross = part(bar(5.64), y, { outline: OLT }); cross.rotation.x = Math.PI / 2; cross.position.set(0, 3.05, 0); g.add(cross);
  for (const s of [-1, 1]) { const up = part(bar(9.2), y, { outline: OLT }); up.position.set(0, 3.05 + 4.6, s * 2.82); g.add(up); const fl = part(box(0.02, 0.5, 0.12), toonMat({ color: '#E8533A' }), { outline: false }); fl.position.set(0, 12.0, s * 2.82 + 0.1); g.add(fl); }
  const pad = part(cyl(0.3, 0.3, 1.9, 14), toonMat({ color: NAVY }), { outline: OLT }); pad.position.set(2.0, 0.95, 0); g.add(pad);
  return g;
}
// LED board: what(g, w, h) paints the screen; a frame, two posts. The board is two halves cut along a slanted line (cut(k): the
// upper half slides down the cut and tips forward), so the light can cut it in two.
function scoreboard() {
  const B = SD.board, g = new THREE.Group(), W = B.w, H = B.h, c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * H / W);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = ({ top = 'HARBOR HILL ACADEMY · GRADUATION DAY', left = 'HONOR ROLL', right = 'TARGET', a = '1000', b = '1', clock = '0:11', note = 'LIVE', off = false } = {}) => {      // default: the finale, a thousand on one
    const q = c.getContext('2d'), w = c.width, h = c.height; q.fillStyle = '#0B0E1C'; q.fillRect(0, 0, w, h);
    if (!off) {
      q.textAlign = 'center'; q.textBaseline = 'middle';
      q.fillStyle = '#16224A'; q.fillRect(0, 0, w, h * 0.19); q.fillStyle = '#FFD45A'; q.font = `${h * 0.105}px Bebas`; q.fillText(top, w / 2, h * 0.105);
      q.fillStyle = '#EAF2FF'; q.font = `${h * 0.14}px Anton`; q.fillText(left, w * 0.25, h * 0.33); q.fillText(right, w * 0.75, h * 0.33);
      q.font = `${h * 0.46}px Anton`; q.fillStyle = '#FFE28A'; q.fillText(a, w * 0.25, h * 0.68); q.fillStyle = '#FF7A5A'; q.fillText(b, w * 0.75, h * 0.68);
      q.fillStyle = '#EAF2FF'; q.font = `${h * 0.2}px Anton`; q.fillText(clock, w * 0.5, h * 0.62); q.font = `${h * 0.075}px Bebas`; q.fillStyle = '#9FB4E8'; q.fillText('TIME', w * 0.5, h * 0.44);
      q.fillStyle = '#E5342B'; q.beginPath(); q.roundRect(w * 0.44, h * 0.8, w * 0.12, h * 0.12, 10); q.fill(); q.fillStyle = '#fff'; q.font = `${h * 0.085}px Anton`; q.fillText(note, w * 0.5, h * 0.865);
      q.fillStyle = 'rgba(8,10,22,0.33)'; for (let y = 0; y < h; y += 6) q.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 6) q.fillRect(x, 0, 2, h);      // the grid of lamps
    }
    tex.needsUpdate = true;
  };
  draw();
  // the cut: from (z0, y0) to (z1, y1) across the face, in the board's own frame (x right = world +Z as seen from the field)
  const CUT = { a: [-W / 2, -1.3], b: [W / 2, 1.5] }, yAt = x => lerp(CUT.a[1], CUT.b[1], (x + W / 2) / W);
  const half = up => {
    const sh = new THREE.Shape(); if (up) { sh.moveTo(-W / 2, yAt(-W / 2)); sh.lineTo(W / 2, yAt(W / 2)); sh.lineTo(W / 2, H / 2); sh.lineTo(-W / 2, H / 2); } else { sh.moveTo(-W / 2, -H / 2); sh.lineTo(W / 2, -H / 2); sh.lineTo(W / 2, yAt(W / 2)); sh.lineTo(-W / 2, yAt(-W / 2)); }
    const fg = new THREE.ShapeGeometry(sh), uv = fg.attributes.uv, pp = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / W + 0.5, pp.getY(i) / H + 0.5);
    const face = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.z = 0.36;
    const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }); bg.translate(0, 0, -0.35);
    const body = part(bg, toonMat({ color: '#2A2F45' }), { outline: OL });
    const grp = new THREE.Group(); grp.add(body, face); return { grp, face };
  };
  const lo = half(false), hi = half(true), board = new THREE.Group(); board.add(lo.grp, hi.grp);
  // the glowing edge of the cut, on both halves
  const edgeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.9), fog: false }), eg = new THREE.BoxGeometry(Math.hypot(W, CUT.b[1] - CUT.a[1]), 0.1, 0.74), ang = Math.atan2(CUT.b[1] - CUT.a[1], W);
  const e1 = new THREE.Mesh(eg, edgeM), e2 = new THREE.Mesh(eg, edgeM); for (const e of [e1, e2]) { e.position.set(0, (CUT.a[1] + CUT.b[1]) / 2, 0); e.rotation.z = ang; e.visible = false; } lo.grp.add(e1); hi.grp.add(e2);
  board.position.set(0, B.y, 0); g.add(board);
  const steel = toonMat({ color: '#4A5068' });
  for (const s of [-1, 1]) { const post = part(box(0.7, B.y, 0.7), steel, { outline: OL }); post.position.set(s * W * 0.32, B.y / 2 - 1.2, -0.2); g.add(post); }
  const sign = part(box(W * 0.72, 1.2, 0.5), toonMat({ color: NAVY }), { outline: OL }); sign.position.set(0, B.y - H / 2 - 0.75, 0); g.add(sign);
  g.rotation.y = Math.PI / 2; g.position.set(B.x, 0, 0);
  const DIR = V(W, CUT.b[1] - CUT.a[1], 0).normalize();
  return { g, draw, board, hi: hi.grp, lo: lo.grp,
    // k 0: whole; 0..1: the upper half slides down along the cut, tips forward and falls; glow: the cut's edge still hot
    // sweep 0..1: how much of the cut's edge glows yet (the light is still crossing the board)
    cut(k, glow = 0, sweep = 1) {
      const u = clamp(k), sl = 8.5 * u * u, drop = 14 * Math.pow(Math.max(0, u - 0.45) / 0.55, 2), sw = clamp(sweep), EL = Math.hypot(W, CUT.b[1] - CUT.a[1]);
      for (const e of [e1, e2]) { e.scale.x = Math.max(0.001, sw); e.position.set(-(1 - sw) * EL / 2 * Math.cos(ang), (CUT.a[1] + CUT.b[1]) / 2 - (1 - sw) * EL / 2 * Math.sin(ang), 0); }
      hi.grp.position.set(-DIR.x * sl, -DIR.y * sl - drop, 1.2 * u + 5.5 * Math.pow(Math.max(0, u - 0.45) / 0.55, 1.5)); hi.grp.rotation.set(0.9 * Math.pow(Math.max(0, u - 0.3) / 0.7, 1.6), 0, -0.16 * u - 0.5 * Math.pow(Math.max(0, u - 0.45) / 0.55, 2));
      e1.visible = e2.visible = glow > 0.01; edgeM.color.setRGB(3.2 * glow, 2.2 * glow, 0.9 * glow);
    },
    // k 0: the lower half where the cut left it; 0..1: it goes over backwards about its bottom edge and drops behind the posts
    smash(k) {
      const u = clamp(k), th = -1.5 * Math.pow(u, 1.4), py = -H / 2, drop = 5.2 * Math.pow(Math.max(0, u - 0.35) / 0.65, 2);
      lo.grp.position.set(0, py - py * Math.cos(th) - drop, -py * Math.sin(th) - 0.8 * u); lo.grp.rotation.set(th, 0, 0.1 * u);
    },
    // world point of the cut line at share u (0..1 along it)
    cutPoint(u) { return V(lerp(CUT.a[0], CUT.b[0], u), B.y + lerp(CUT.a[1], CUT.b[1], u), 0.4).applyAxisAngle(V(0, 1, 0), Math.PI / 2).add(V(B.x, 0, 0)); } };
}
function stage() {
  const T = SD.stage, g = new THREE.Group(), navy = toonMat({ color: NAVY }), gold = toonMat({ color: GOLD }), wood = toonMat({ color: '#C9A06A' });
  const deck = part(box(T.w, 0.16, T.d), wood, { outline: OL }); deck.position.y = T.h; g.add(deck);
  const skirtT = canvasTex(2048, 256, (c, w, h) => { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.fillStyle = GOLD; c.fillRect(0, 0, w, 22); c.fillRect(0, h - 16, w, 16); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '120px Graduate'; c.fillText('CLASS  OF  HEROES', w / 2, h / 2 + 8); });
  const skirt = part(box(T.w - 0.1, T.h - 0.06, T.d - 0.1), [toonMat({ color: NAVY }), toonMat({ map: skirtT, bands: [-0.5, 0.1, 0.85] }), navy, navy, navy, navy], { outline: OL }); skirt.position.y = (T.h - 0.06) / 2; g.add(skirt);
  // the back wall with the seal, two banners
  const wallT = canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = '#22386E'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 16; i++) c.fillRect(i * w / 16, 0, w / 32, h);
    c.fillStyle = GOLD; c.fillRect(0, 0, w, 40); c.fillRect(0, h - 40, w, 40);
    c.save(); c.translate(w / 2, h * 0.5); const R = 300; c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = NAVY; c.beginPath(); c.arc(0, 0, R * 0.92, 0, TAU); c.fill();
    c.fillStyle = GOLD; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, rad = (i & 1 ? 0.3 : 0.74) * R; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); c.fill(); c.fillStyle = NAVY; c.font = '100px Graduate'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HHA', 0, 8); c.restore();
    c.fillStyle = CREAM; c.textAlign = 'center'; c.font = '104px Graduate'; c.fillText('GRADUATION', w * 0.18, h * 0.5); c.fillText('DAY', w * 0.84, h * 0.5);
  });
  const back = part(box(0.3, 5.6, T.d), [toonMat({ color: NAVY }), toonMat({ map: wallT, bands: [-0.5, 0.1, 0.85] }), navy, navy, navy, navy], { outline: OL }); back.position.set(T.w / 2 - 0.2, T.h + 2.8, 0); g.add(back);
  const pod = part(rbox(0.6, 1.15, 0.9, 0.05), wood, { outline: OL }); pod.position.set(-T.w / 2 + 1.4, T.h + 0.62, 0); g.add(pod);
  const podS = part(box(0.04, 0.5, 0.5), gold, { outline: OLT }); podS.position.set(-T.w / 2 + 1.08, T.h + 0.7, 0); g.add(podS);
  for (const z of [-T.d / 2 - 1.2, T.d / 2 + 1.2]) for (let i = 0; i < 4; i++) { const st = part(box(1.3, 0.3, 1.6), wood, { outline: OLT }); st.position.set(-T.w / 2 + 0.74 + i * 0.06, 0.18 + i * 0.3, z - Math.sign(z) * (1.3 - i * 0.42)); st.scale.z = 1; g.add(st); }
  for (let i = 0; i < 9; i++) { const ch = part(box(0.5, 0.9, 0.5), toonMat({ color: CREAM }), { outline: OLT }); ch.position.set(T.w / 2 - 1.6, T.h + 0.5, -6.2 + i * 1.55); g.add(ch); }
  g.position.set(T.x, 0, 0);
  return { g, pod, podAt: V(T.x - T.w / 2 + 1.4, T.h, 0) };
}
function floodlight(h = 46) {
  const g = new THREE.Group(), steel = toonMat({ color: '#6A7088' });
  const mast = part(cyl(0.5, 0.8, h, 8), steel, { outline: OL }); mast.position.y = h / 2; g.add(mast);
  const head = part(box(9, 5, 0.8), toonMat({ color: '#3A4058' }), { outline: OL }); head.position.set(0, h + 1.5, 0.4); head.rotation.x = 0.35; g.add(head);
  const lamps = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.4), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (c, w, hh) => { c.fillStyle = '#3A4058'; c.fillRect(0, 0, w, hh); c.fillStyle = '#F3F6FF'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 11, 0, TAU); c.fill(); } }), fog: false })); lamps.position.set(0, h + 1.5, 0.83); lamps.rotation.x = 0.35 - Math.PI; lamps.rotation.set(-0.35, 0, 0); head.add(lamps); lamps.position.set(0, 0, 0.42); lamps.rotation.set(0, 0, 0);
  g.userData.lamp = lamps.material;
  return g;
}

export function makeStadium() {
  const scene = new THREE.Scene(), dome = skyDome(); scene.background = new THREE.Color('#D4ECFB'); scene.add(dome); scene.fog = new THREE.FogExp2('#CFE4F8', 0.0026);
  const sun = daylight(scene, { dir: SD.key, key: 2.3, color: '#FFF0D2', sky: '#BFD2FF', ground: '#A6CC86', hemi: 1.05 }), kd = sun.keyDir;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GX * 2, GZ * 2), toonMat({ map: fieldTex(), bands: [-0.5, 0.1, 0.86] })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const far = new THREE.Mesh(new THREE.CircleGeometry(480, 40), new THREE.MeshBasicMaterial({ color: '#B8C4D8' })); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; scene.add(far);
  // o.dusk (update): the sky, the haze and the land outside go dark together (the floodlights out, the dust up); the post dims the rest
  const DUSK = { bg: [scene.background.clone(), new THREE.Color('#1D2335')], fog: [scene.fog.color.clone(), new THREE.Color('#2B3246')], far: [far.material.color.clone(), new THREE.Color('#283042')], dome: [dome.material.color.clone(), new THREE.Color(0.25, 0.27, 0.39)] };
  let duskOn = false;

  // ---- the bowl ------------------------------------------------------------------------------------------------------------------
  const N = 220, bowl = new THREE.Group(); scene.add(bowl);
  const wallT = canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.fillRect(0, 0, w, 20); g.fillStyle = CREAM; g.fillRect(0, h - 30, w, 30);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = CREAM; g.font = '104px Graduate';
    ['HARBOR HILL ACADEMY', 'GRADUATION DAY', "JUNE'S LAUNDROMAT", 'HH NEWS 7 · LIVE'].forEach((s, i) => { g.fillStyle = i & 1 ? GOLD : CREAM; g.font = `${i === 2 ? 84 : 100}px ${i === 2 ? 'Pacifico' : 'Graduate'}`; g.fillText(s, w * (0.125 + 0.25 * i), h * 0.47, w * 0.23); });
  }, { repeat: [1, 1], aniso: 16 });
  const wall = part(bandGeo(0, 0, SD.wall, N, PERIM / 6, null, 0, true), toonMat({ map: wallT, bands: [-0.5, 0.1, 0.85], side: THREE.DoubleSide }), { outline: false }); bowl.add(wall);
  const cap = part(bandGeo(0, SD.wall, SD.wall, N, 8, null, 0.5), toonMat({ color: '#C9CCD8' }), { outline: false }); bowl.add(cap);
  const seatsL = seatTex('#3E6FD0', '#24418E'), seatsU = seatTex('#4A7FE0', '#2A4CA0');
  const lowerM = toonMat({ map: seatsL, bands: [-0.5, 0.1, 0.85] }), upperM = toonMat({ map: seatsU, bands: [-0.5, 0.1, 0.85] });
  const lower = new THREE.Mesh(tierGeo(SD.lower, N), lowerM), upper = new THREE.Mesh(tierGeo(SD.upper, N, upperAt), upperM); lower.receiveShadow = upper.receiveShadow = true; bowl.add(lower, upper);
  const conc = toonMat({ color: '#B9BCCB', side: THREE.DoubleSide }), concD = toonMat({ color: '#7E8198', side: THREE.DoubleSide });
  bowl.add(new THREE.Mesh(bandGeo(SD.lower.off[1] + 0.45, SD.lower.y[1], SD.upper.y[0] - 0.5, N, 8, upperAt, SD.upper.off[0] - 0.45), concD));      // the dark mouth of the concourse
  bowl.add(new THREE.Mesh(bandGeo(SD.upper.off[0] - 0.45, SD.upper.y[0] - 1.9, SD.upper.y[0] - 0.42, N, 8, upperAt), toonMat({ color: NAVY, side: THREE.DoubleSide })));
  bowl.add(new THREE.Mesh(bandGeo(SD.upper.off[1] + 0.45, SD.upper.y[1] - 2, SD.upper.y[1] + 4.2, N, 8, upperAt), conc));                               // the back wall of the upper tier
  bowl.add(new THREE.Mesh(bandGeo(SD.lower.off[1] + 0.45, SD.lower.y[1] - 1, SD.lower.y[1] + 3.2, N, 8, s => !upperAt(s)), conc));                     // ... and of the west end
  bowl.add(new THREE.Mesh(bandGeo(SD.upper.off[1] + 0.5, 0, SD.upper.y[1] + 4.2, N, 8, upperAt, SD.upper.off[1] + 3), concD));                          // the shell outside
  // a roof over the upper tier: a light canopy with a dark underside
  const roofT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#DDE1EC'; g.fillRect(0, 0, w, h); g.fillStyle = '#C6CBDA'; g.fillRect(0, 0, w, 10); g.fillRect(0, h * 0.5, w, 6); g.fillStyle = '#8D93AA'; g.fillRect(0, 0, 9, h); g.fillStyle = '#F1F3F8'; g.fillRect(9, 0, 5, h); }, { repeat: [1, 1] });
  const roofM = toonMat({ map: roofT, side: THREE.DoubleSide });
  bowl.add(new THREE.Mesh(bandGeo(SD.upper.off[0] + 8, SD.upper.y[1] + 6.2, SD.upper.y[1] + 4.2, N, 8, upperAt, SD.upper.off[1] + 1.5), roofM));
  // stairs: light bands up the tiers
  { const st = [], p = {}, q = {};
    for (const [T, open] of [[SD.lower, null], [SD.upper, upperAt]]) for (let s = 0; s < PERIM - 1; s += STAIR) {
      if (open && !open(s)) continue; ringAt(s, T.off[0] - 0.45, p); ringAt(s, T.off[1] + 0.45, q);
      const len = Math.hypot(q.x - p.x, q.z - p.z, T.y[1] - T.y[0] + 0.47), b = new THREE.BoxGeometry(1.3, 0.06, len); b.translate(0, 0.07, len / 2);
      const m = new THREE.Matrix4().lookAt(V(p.x, T.y[0] - 0.42, p.z), V(q.x, T.y[1] + 0.05, q.z), V(0, 1, 0)); b.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)); b.applyMatrix4(m); b.translate(p.x, T.y[0] - 0.42, p.z); st.push(b);
    }
    bowl.add(new THREE.Mesh(merged(st), toonMat({ color: '#D6D8E2' }))); }

  // ---- spectators ---------------------------------------------------------------------------------------------------------------
  const specU = { uTime: { value: 0 }, uCheer: { value: 0 }, uKey: { value: kd.clone() }, uShade: { value: new THREE.Color('#7C84B8') }, uFog: { value: new THREE.Vector4(0.8, 0.9, 1, 0.0026) }, uDim: { value: 1 }, uWaveC: { value: V(0, 0, 0) }, uWaveT: { value: 0 } };
  const specM = new THREE.ShaderMaterial({ uniforms: specU, vertexShader: SPEC_VS, fragmentShader: SPEC_FS });
  const pg = personGeo(), NSEC = 16, secs = Array.from({ length: NSEC }, () => []), r = srand(5);
  // reserved(tier, row, s): seats kept free (the students' blocks); set before the bowl is filled
  const blocks = [[-STAIR, STAIR, 0, STUD.rows - 1], [PERIM / 2 - STAIR, PERIM / 2 + STAIR, 0, STUD.rows - 1]];
  const reserve = (s0, s1, r0, r1) => blocks.push([s0, s1, r0, r1]);
  const fill = () => {
    for (const [tier, open] of [['lower', null], ['upper', upperAt]]) {
      const T = SD[tier];
      for (let row = 0; row < T.rows; row++) {
        const off = lerp(T.off[0], T.off[1], row / (T.rows - 1)), per = PERIM + (TAU * off), n = Math.floor(per / 0.56);
        for (let i = 0; i < n; i++) {
          const s = (i + 0.5) / n * PERIM; if (onStair(s) || (open && !open(s)) || r() > 0.95) continue;
          if (tier === 'lower' && blocks.some(b => row >= b[2] && row <= b[3] && Math.abs(((s - (b[0] + b[1]) / 2 + PERIM * 1.5) % PERIM) - PERIM / 2) < (b[1] - b[0]) / 2)) continue;
          const p = seatAt(tier, row, s); secs[Math.floor(s / PERIM * NSEC) % NSEC].push(p);
        }
      }
    }
    let total = 0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _c = new THREE.Color(), Y = V(0, 1, 0);
    for (const list of secs) {
      const n = list.length; if (!n) continue; total += n;
      const g = pg.clone(), A = (k, sz) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * sz), sz); g.setAttribute(k, a); return a; };
      const sh = A('aShirt', 3), sk = A('aSkin', 3), ha = A('aHair', 3), ph = A('aPh', 1), im = new THREE.InstancedMesh(g, specM, n);
      list.forEach((p, i) => {
        const k = rr(r, 0.88, 1.1); _s.set(k, k * rr(r, 0.92, 1.08), k); _m.compose(V(p.x, p.y, p.z), _q.setFromAxisAngle(Y, p.rot + rr(r, -0.25, 0.25)), _s); im.setMatrixAt(i, _m);
        _c.set(SHIRTS[Math.floor(r() * SHIRTS.length)]); sh.setXYZ(i, _c.r, _c.g, _c.b); _c.set(SKINS[Math.floor(r() * SKINS.length)]); sk.setXYZ(i, _c.r, _c.g, _c.b); _c.set(HAIRS[Math.floor(r() * HAIRS.length)]); ha.setXYZ(i, _c.r, _c.g, _c.b); ph.setX(i, r());
      });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; bowl.add(im);
    }
    console.log('[log] spectators', total); return total;
  };

  // ---- furniture -----------------------------------------------------------------------------------------------------------------
  const posts = [-1, 1].map(s => { const gp = goalpost(); gp.position.set(s * (SD.FL + 0.05), 0, 0); gp.rotation.y = s > 0 ? 0 : Math.PI; scene.add(gp); return gp; });
  const board = scoreboard(); scene.add(board.g);
  const stg = stage(); scene.add(stg.g);
  const lamps = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = floodlight(); f.position.set(sx * (SD.BX + 36), 0, sz * (SD.BZ + 36)); f.rotation.y = Math.atan2(-sx, -sz); scene.add(f); lamps.push(f.userData.lamp); }
  // flags on the rim, a row of them along the upper tier's back
  { const fl = [], p = {}, cols = [NAVY, GOLD, '#E8533A', CREAM], poles = [];
    for (let s = 6; s < PERIM; s += 21) { if (!upperAt(s)) continue; ringAt(s, SD.upper.off[1] + 2, p); poles.push(placed(cyl(0.07, 0.07, 7, 6), { p: [p.x, SD.upper.y[1] + 9.5, p.z] })); const g = new THREE.BoxGeometry(2.8, 1.7, 0.04); g.translate(1.45, 0, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationY(0.7)); g.translate(p.x, SD.upper.y[1] + 12, p.z); fl.push([g, cols[fl.length % 4]]); }
    scene.add(new THREE.Mesh(merged(poles), toonMat({ color: '#D8DAE4' })));
    for (const c of cols) { const gs = fl.filter(f => f[1] === c).map(f => f[0]); if (gs.length) scene.add(new THREE.Mesh(merged(gs), toonMat({ color: c, side: THREE.DoubleSide }))); } }
  // benches along both sidelines
  { const b = []; for (const s of [-1, 1]) for (const x of [-22, -11, 11, 22]) { b.push(placed(rbox(7, 0.08, 0.5, 0.03), { p: [x, 0.46, s * (SD.FW + 4.4)] }), placed(box(0.1, 0.46, 0.4), { p: [x - 3.2, 0.23, s * (SD.FW + 4.4)] }), placed(box(0.1, 0.46, 0.4), { p: [x + 3.2, 0.23, s * (SD.FW + 4.4)] })); }
    scene.add(part(merged(b), toonMat({ color: CREAM }), { outline: OLT })); }

  // ---- the lane of glass the fire leaves: a strip along the field's axis ending in a splash at the spot ------------------------------
  const glassT = canvasTex(2048, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r2 = srand(31);
    const edge = up => { const pts = []; for (let x = 0; x <= w; x += 24) pts.push([x, (up ? 34 : h - 34) + rr(r2, -16, 16) * (x < 180 ? x / 180 : 1)]); return pts; };
    const top = edge(true), bot = edge(false);
    const path = k => { g.beginPath(); g.moveTo(0, h / 2); for (const [x, y] of top) g.lineTo(x, h / 2 + (y - h / 2) * k); g.quadraticCurveTo(w + 60 * k, h / 2, w, h / 2 + (bot[bot.length - 1][1] - h / 2) * k); for (const [x, y] of bot.slice().reverse()) g.lineTo(x, h / 2 + (y - h / 2) * k); g.closePath(); };
    path(1.14); g.fillStyle = '#2E211C'; g.fill();                                                                             // the burnt rim
    path(1.04); g.fillStyle = '#5B3A24'; g.fill();
    // the glass itself: the pale sky lying in it, a darker band of depth down the middle, hard white glints, a few cracks
    path(1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#BFEFF6'); gr.addColorStop(0.34, '#8FDDEC'); gr.addColorStop(0.55, '#5FBBD6'); gr.addColorStop(0.8, '#A6E6F2'); gr.addColorStop(1, '#D6F7FA'); g.fillStyle = gr; g.fill();
    g.save(); path(1); g.clip();
    g.fillStyle = 'rgba(46,128,168,0.5)'; for (let i = 0; i < 16; i++) { const x = r2() * w, y = rr(r2, 60, h - 60), l = rr(r2, 120, 420), t = rr(r2, 8, 22); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.1); g.lineTo(x + l - 30, y - l * 0.1 + t); g.lineTo(x - 30, y + t); g.closePath(); g.fill(); }      // the depth
    g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 30; i++) { const x = r2() * w, y = rr(r2, 40, h - 40), l = rr(r2, 50, 260), t = rr(r2, 4, 13); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.1); g.lineTo(x + l - 14, y - l * 0.1 + t); g.lineTo(x - 14, y + t); g.closePath(); g.fill(); }      // glints
    g.strokeStyle = 'rgba(20,52,84,0.75)'; g.lineWidth = 2.5; for (let i = 0; i < 26; i++) { let x = r2() * w, y = rr(r2, 30, h - 30), a = r2() * TAU; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += rr(r2, -0.8, 0.8); x += Math.cos(a) * rr(r2, 14, 46); y += Math.sin(a) * rr(r2, 8, 22); g.lineTo(x, y); } g.stroke(); }      // cracks
    g.restore();
    path(1); g.strokeStyle = '#1D3A5C'; g.lineWidth = 5; g.stroke();
  }, { aniso: 16 });
  const LANE = { x0: -40 * YD, x1: 1.6, hw: 1.0 };
  const glassM = new THREE.MeshBasicMaterial({ map: glassT, transparent: true, depthWrite: false, fog: true }), glass = new THREE.Mesh(new THREE.PlaneGeometry(LANE.x1 - LANE.x0 + 2.4, 2 * LANE.hw * 1.3), glassM);
  glass.rotation.x = -Math.PI / 2; glass.position.set((LANE.x0 + LANE.x1) / 2, 0.012, 0); glass.renderOrder = 2; glass.visible = false; scene.add(glass);
  const hotM = new THREE.MeshBasicMaterial({ map: glassT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color(2.4, 0.9, 0.25) }), hot = new THREE.Mesh(glass.geometry, hotM); hot.rotation.x = -Math.PI / 2; hot.position.copy(glass.position).setY(0.014); hot.renderOrder = 3; hot.visible = false; scene.add(hot);

  const st = {
    scene, keyDir: kd, sun, focus: sun.focus, ground, board, stage: stg, posts, bowl, LANE, glass, specU, blocks, reserve, fill, people: 0,
    // o.cheer 0..1: the stands jump; o.glass: 0 none .. 1 the lane (heat: how much of it still glows); o.cut, o.cutGlow: the scoreboard
    update(t, camera, o = {}) {
      if (camera) dome.position.copy(camera.position);
      const dk = clamp(o.dusk ?? 0);
      if (dk > 0 || duskOn) { duskOn = dk > 0; scene.background.copy(DUSK.bg[0]).lerp(DUSK.bg[1], dk); scene.fog.color.copy(DUSK.fog[0]).lerp(DUSK.fog[1], dk); far.material.color.copy(DUSK.far[0]).lerp(DUSK.far[1], dk); dome.material.color.copy(DUSK.dome[0]).lerp(DUSK.dome[1], dk); }
      specU.uTime.value = t; specU.uCheer.value = o.cheer ?? 0; specU.uDim.value = o.dim ?? 1;
      const f = scene.fog; specU.uFog.value.set(f.color.r, f.color.g, f.color.b, f.density);
      const gk = clamp(o.glass ?? 0); glass.visible = gk > 0.001; glassM.opacity = 1;
      if (glass.visible) { const len = LANE.x1 - LANE.x0 + 2.4; glass.scale.x = gk; glass.position.x = LANE.x0 - 1.2 + len * gk / 2; glassT.repeat.x = gk; hot.scale.x = gk; hot.position.x = glass.position.x; }
      const hk = clamp(o.heat ?? 0); glassM.color.setRGB(1 + 2.1 * hk, 1 + 0.12 * hk, 1 - 0.72 * hk); hot.visible = glass.visible && hk > 0.01; hotM.opacity = 0.3 * hk;      // molten orange that cools to pale glass
      board.cut(o.cut ?? 0, o.cutGlow ?? 0, o.cutSweep ?? 1); board.smash(o.smash ?? 0);
      // o.lights: 1 all four banks on .. 0 all out (they go one by one: NE, SE, NW, SW)
      const lk = o.lights ?? 1; lamps.forEach((m, i) => { const v = clamp(lk * 4 - (3 - i)); m.color.setRGB(lerp(0.13, 1, v), lerp(0.14, 1, v), lerp(0.2, 1, v)); });
    },
  };
  return st;
}
