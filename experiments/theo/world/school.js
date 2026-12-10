// Harbor Hill High: the places of a school day, bright and full of people. Every function returns a location for the
// stage ({ scene, keyDir, update(t, camera, opts), focus(x, z) }) with its crowd and its props.
//   makeGym()        court, bleachers for 640, hoops, scoreboard, windows with sun shafts, polished floor
//   makeClassroom()  sixteen desks, a blackboard that can be rewritten, windows
//   makeCafeteria()  long tables for three hundred, glass wall, serving line
//   makeYard()       the front of the school under a blue sky, lawn, steps, buses, people walking
import * as THREE from 'three';
import { toonMat as baseToon, part } from '../engine/toon.js';
// every surface of the school takes the room light: in a room with sunlit windows (roomLight) the sun reaches it only through them
const toonMat = (o = {}) => baseToon({ room: true, ...o });
import { rbox, box, cyl, placed, merged } from '../engine/geo.js';
import { canvasTex, srand, rr, TAU, clamp, lerp } from '../engine/util.js';
import { makeCrowd } from './crowd.js';
import { makeWetGround } from './weather.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
export const NAVY = '#1F3F6E', GOLD = '#F2B92E', CREAM = '#F3E9D2';
const OL = { w: 0.012, min: 1.2, max: 4 }, OLT = { w: 0.007, min: 1, max: 3 };

// golden hour inside (as in the Fable demo the user liked): warm sun, lilac sky light, peach bounce from the floor, warm haze
const GOLDEN = { color: '#FFDDB2', sky: '#D2CCF2', ground: '#E9C7A4' }, HAZE = '#E9D3BE';
// a window for the sun shafts of engine/post.js: centre, half axes across and up, panes
const win = (c, u, v, cols = 1, rows = 1) => ({ c, u, v, cols, rows });
// sun through the windows plus the light of the sky; focus() moves the shadow map to where the shot looks
function daylight(scene, { dir, key = 2.0, color = '#FFF2DE', sky = '#D5E0FF', ground = '#C9B08A', hemi = 0.95, size = 15, far = 90, map = 2048 }) {
  const keyDir = V(...dir).normalize(), H = new THREE.HemisphereLight(sky, ground, hemi), L = new THREE.DirectionalLight(color, key);
  L.castShadow = true; L.shadow.mapSize.set(map, map); Object.assign(L.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far });
  L.shadow.bias = -0.0005; L.shadow.normalBias = 0.03; L.shadow.radius = 4;
  scene.add(H, L, L.target);
  const focus = (x = 0, z = 0) => { L.target.position.set(x, 0, z); L.position.copy(L.target.position).addScaledVector(keyDir, far * 0.5); L.target.updateMatrixWorld(); };
  focus();
  return { keyDir, key: L, hemi: H, focus };
}
// a flat surface with a painted texture; n: the side it faces
function wallPlane(w, h, tex, { pos, ry = 0, rx = 0, mat = {} }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat({ map: tex, bands: [-0.3, 0.2, 0.75], ...mat })); m.position.set(...pos); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return m;
}
const stripeWall = (w, h, { top = CREAM, band = NAVY, line = GOLD, bandH = 1.2, px = 64 } = {}) => canvasTex(Math.min(4096, Math.round(w * px)), Math.round(h * px), (g, W, H) => {
  g.fillStyle = top; g.fillRect(0, 0, W, H); const r = srand(Math.round(w * 7 + h));
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,96,60,${rr(r, 0.012, 0.03)})`; g.fillRect(r() * W, r() * H, rr(r, 80, 500), rr(r, 30, 200)); }
  g.fillStyle = band; g.fillRect(0, H - bandH * px, W, bandH * px); g.fillStyle = line; g.fillRect(0, H - bandH * px - 0.09 * px, W, 0.09 * px);
});
// a canvas that a shot can redraw: board('quiz', (g, w, h) => ...). Redrawn only when the key changes.
function slate(w, h, base) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let cur = null;
  const draw = (key = '', fn = null) => { if (key === cur) return; cur = key; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; base(g, w, h); if (fn) fn(g, w, h); tex.needsUpdate = true; };
  draw();
  return { tex, draw };
}
// sunlight lying on a floor: quads that only add light
function sunPatches(quads, y, k = 0.3, color = '#FFE7BC') {
  const pos = [], idx = [];
  quads.forEach((q, i) => { q.forEach(([x, z]) => pos.push(x, y, z)); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hdr(color, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.renderOrder = 4; return m;
}
const paneTex = (cols, rows) => canvasTex(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#CFE6FF'); gr.addColorStop(1, '#F4FAFF'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5E6B86'; for (let i = 0; i <= cols; i++) g.fillRect(i * (w - 8) / cols, 0, 8, h); for (let j = 0; j <= rows; j++) g.fillRect(0, j * (h - 8) / rows, w, 8);
});

// what the cafeteria's glass wall looks out on: sky, a line of trees, the lawn
const gardenTex = () => canvasTex(2048, 512, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.66); sky.addColorStop(0, '#86BDF2'); sky.addColorStop(1, '#E4F2FD'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const r = srand(41);
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 9; i++) { const x = rr(r, 0, w), y = rr(r, h * 0.1, h * 0.42), s = rr(r, 40, 90); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (k - 2) * s * 0.55, y + (k % 2) * s * 0.12, s * 0.6, s * 0.34, 0, 0, Math.PI * 2); g.fill(); } }
  for (let i = 0; i < 46; i++) { const x = i * w / 45 + rr(r, -14, 14), s = rr(r, 46, 84), y = h * 0.66 - s * 0.5; g.fillStyle = ['#6FAE5E', '#7DBB6A', '#5E9E56'][i % 3]; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#A5CF86'; g.fillRect(0, h * 0.66, w, h * 0.34); g.fillStyle = '#93C278'; g.fillRect(0, h * 0.66, w, 10);
  g.fillStyle = '#E9DFC6'; g.beginPath(); g.moveTo(0, h * 0.86); g.lineTo(w, h * 0.8); g.lineTo(w, h * 0.9); g.lineTo(0, h); g.closePath(); g.fill();
  g.fillStyle = '#56627E'; for (let i = 0; i <= 9; i++) g.fillRect(i * (w - 14) / 9, 0, 14, h); for (const y of [0, h * 0.5 - 6, h - 14]) g.fillRect(0, y, w, 14);
}, { aniso: 8 });

// ================================================================= gym ======================================================
export const GYM = { L: 14, W: 7.5, X: 19, Z: 14.8, H: 9.5, rows: 7, row0: 8.7, rowD: 0.78, rowH: 0.42, seat0: 0.45, hoopX: 12.65, rimY: 3.05 };
function gymFloorTex() {
  const px = 107, FW = 38, FD = 17.4;
  return canvasTex(Math.round(FW * px), Math.round(FD * px), (g, w, h) => {
    const r = srand(21); g.fillStyle = '#E3B472'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9) { g.fillStyle = `rgba(${r() < 0.5 ? '120,70,20' : '255,230,170'},${rr(r, 0.02, 0.09)})`; g.fillRect(0, y, w, 9); g.fillStyle = 'rgba(110,64,22,0.16)'; g.fillRect(0, y, w, 1); for (let k = 0; k < 9; k++) g.fillRect(r() * w, y, 2, 9); }
    g.translate(w / 2, h / 2); g.scale(px, px);
    const L = GYM.L, W = GYM.W;
    g.fillStyle = NAVY; g.fillRect(-L - 0.9, -W - 0.9, 2 * L + 1.8, 0.9); g.fillRect(-L - 0.9, W, 2 * L + 1.8, 0.9); g.fillRect(-L - 0.9, -W, 0.9, 2 * W); g.fillRect(L, -W, 0.9, 2 * W);
    for (const s of [-1, 1]) { g.fillRect(s > 0 ? L - 5.8 : -L, -2.45, 5.8, 4.9); }
    g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 1.8, 0, TAU); g.fill();
    g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '1.5px Graduate'; g.fillText('HH', 0, 0.08);
    g.font = '0.62px Bebas'; g.fillStyle = '#FFFFFF'; g.fillText('HARBOR HILL', -L / 2 - 0.5, W + 0.47); g.fillText('GULLS', L / 2 + 0.5, W + 0.47); g.fillText('HARBOR HILL', -L / 2 - 0.5, -W - 0.43); g.fillText('GULLS', L / 2 + 0.5, -W - 0.43);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 0.055; g.strokeRect(-L, -W, 2 * L, 2 * W); g.beginPath(); g.moveTo(0, -W); g.lineTo(0, W); g.stroke(); g.beginPath(); g.arc(0, 0, 1.8, 0, TAU); g.stroke();
    for (const s of [-1, 1]) {
      g.strokeRect(s > 0 ? L - 5.8 : -L, -2.45, 5.8, 4.9); g.beginPath(); g.arc(s * (L - 5.8), 0, 1.8, 0, TAU); g.stroke();
      const hx = s * GYM.hoopX, a = Math.asin(6.6 / 6.75); g.beginPath(); g.moveTo(s * L, -6.6); g.lineTo(hx - s * 6.75 * Math.cos(a), -6.6); g.arc(hx, 0, 6.75, s > 0 ? Math.PI + a : -a, s > 0 ? Math.PI - a : a, s > 0); g.lineTo(s * L, 6.6); g.stroke();
    }
  }, { aniso: 16 });
}
function gymWallTex() {      // the wall the cameras face: mural, banners, clock
  const px = 100;
  return canvasTex(3800, 950, (g, w, h) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h); const r = srand(8);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,96,60,${rr(r, 0.012, 0.03)})`; g.fillRect(r() * w, r() * h, rr(r, 80, 600), rr(r, 30, 220)); }
    g.fillStyle = NAVY; g.fillRect(0, h - 3.6 * px, w, 3.6 * px); g.fillStyle = GOLD; g.fillRect(0, h - 3.72 * px, w, 0.12 * px);
    g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '128px Anton';
    g.fillText('HOME OF THE', w * 0.2, h - 4.75 * px); g.fillText('GULLS', w * 0.8, h - 4.75 * px);
    // championship banners either side of the scoreboard
    [[0.07, 'STATE CHAMPS', "'98"], [0.15, 'DISTRICT', "'04"], [0.23, 'LEAGUE', "'11"], [0.31, 'STATE CHAMPS', "'19"], [0.69, 'LEAGUE', "'07"], [0.77, 'DISTRICT', "'15"], [0.85, 'STATE CHAMPS', "'22"], [0.93, 'SPIRIT CUP', "'24"]].forEach(([u, a, b], i) => {
      const x = u * w, y0 = 0.55 * px, bw = 2.0 * px, bh = 2.7 * px; g.fillStyle = i % 2 ? GOLD : NAVY; g.beginPath(); g.moveTo(x - bw / 2, y0); g.lineTo(x + bw / 2, y0); g.lineTo(x + bw / 2, y0 + bh); g.lineTo(x, y0 + bh - 46); g.lineTo(x - bw / 2, y0 + bh); g.closePath(); g.fill();
      g.fillStyle = i % 2 ? NAVY : GOLD; g.font = '34px Bebas'; g.fillText(a, x, y0 + 56); g.font = '96px Graduate'; g.fillText(b, x, y0 + 150); g.fillRect(x - bw / 2 + 14, y0 + 84, bw - 28, 5);
    });
  }, { aniso: 8 });
}
function boardBase(g, w, h) {      // the scoreboard when nothing else is on it
  g.fillStyle = '#10131C'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3A4258'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#E8EEF8'; g.font = '54px Bebas'; g.fillText('GULLS', w * 0.2, 62); g.fillText('GUESTS', w * 0.8, 62); g.fillStyle = GOLD; g.fillText('HARBOR HILL HIGH', w * 0.5, 62);
  g.fillStyle = '#FF5A3A'; g.font = '200px Pixel'; g.fillText('00', w * 0.2, 250); g.fillText('00', w * 0.8, 250); g.fillStyle = '#FFD23A'; g.font = '120px Pixel'; g.fillText('8:00', w * 0.5, 240);
}
export function makeGym() {
  const scene = new THREE.Scene(), G = GYM; scene.background = new THREE.Color('#C9DBF2');
  const sun = daylight(scene, { dir: [0.32, 0.36, 0.88], key: 2.1, hemi: 0.95, ...GOLDEN, size: 16 }), kd = sun.keyDir; scene.fog = new THREE.FogExp2(HAZE, 0.018);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 17.4), toonMat({ map: gymFloorTex(), bands: [-0.4, 0.15, 0.8] })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.004; floor.receiveShadow = true; scene.add(floor);
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(2 * G.X, 2 * G.Z), toonMat({ color: '#B98F5C' })); sub.rotation.x = -Math.PI / 2; sub.position.y = -0.02; scene.add(sub);
  const wet = makeWetGround({ y: -0.001, rect: [-G.X, G.X, -8.68, 8.68], puddles: [] }); scene.add(wet.mesh);
  // walls and ceiling
  scene.add(wallPlane(38, 9.5, gymWallTex(), { pos: [0, 4.75, -G.Z] }));
  const side = stripeWall(29.6, 9.5, { bandH: 3.6 }), near = stripeWall(38, 9.5, { bandH: 3.6 });
  scene.add(wallPlane(38, 9.5, near, { pos: [0, 4.75, G.Z], ry: Math.PI }), wallPlane(29.6, 9.5, side, { pos: [-G.X, 4.75, 0], ry: Math.PI / 2 }), wallPlane(29.6, 9.5, side, { pos: [G.X, 4.75, 0], ry: -Math.PI / 2 }));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(38, 29.6), toonMat({ color: '#56617E' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = G.H; scene.add(ceil);
  const truss = [], lampG = [];
  for (let i = 0; i < 7; i++) { truss.push(placed(box(0.22, 0.55, 29.6), { p: [-15 + i * 5, G.H - 0.45, 0] })); for (const z of [-9, -3, 3, 9]) lampG.push(placed(box(1.0, 0.1, 1.0), { p: [-15 + i * 5, G.H - 0.8, z] })); }
  const tr = new THREE.Mesh(merged(truss), toonMat({ color: '#3C455E' })); scene.add(tr);
  scene.add(new THREE.Mesh(merged(lampG), new THREE.MeshBasicMaterial({ color: hdr('#FFF6DC', 1.5), fog: false })));
  // windows in the wall behind the main camera, their shafts and the light they lay on the court
  const pane = paneTex(4, 3), paneM = new THREE.MeshBasicMaterial({ map: pane, color: hdr('#FFEACB', 2.5), fog: false }), shaftT = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,205,0.9)'); gr.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.25, 'rgba(0,0,0,0)'); e.addColorStop(0.75, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, w, h);
  }, { srgb: false });
  const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, color: hdr('#FFE9C2', 0.5), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), quads = [], windows = [];
  for (let i = 0; i < 7; i++) {
    const x = -15 + i * 5, w = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), paneM); w.position.set(x, 6.7, G.Z - 0.02); w.rotation.y = Math.PI; scene.add(w); windows.push(win([x, 6.7, G.Z], [1.8, 0, 0], [0, 1.6, 0], 4, 3));
    const fl = y => [-kd.x * y / kd.y, G.Z - kd.z * y / kd.y], [ax, az] = fl(8.3), [bx, bz] = fl(5.1);
    quads.push([[x - 1.8 + ax, az], [x + 1.8 + ax, az], [x + 1.8 + bx, Math.min(bz, 8.6)], [x - 1.8 + bx, Math.min(bz, 8.6)]]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([x - 1.8, 8.3, G.Z - 0.1, x + 1.8, 8.3, G.Z - 0.1, x + 1.8 + (ax + bx) / 2, 0.05, (az + bz) / 2, x - 1.8 + (ax + bx) / 2, 0.05, (az + bz) / 2], 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); sg.setIndex([0, 1, 2, 0, 2, 3]); const sh = new THREE.Mesh(sg, shaftM); sh.renderOrder = 6; sh.visible = false; scene.add(sh);      // replaced by the volumetric shafts
  }
  // (the painted sun patches gave way to the room light)
  // bleachers: wooden seats, navy risers
  const seatM = toonMat({ color: '#D8A862' }), riseM = toonMat({ color: '#2B4C86' }), seats = [];
  for (const s of [-1, 1]) for (let r = 0; r < G.rows; r++) {
    // each row runs 5 cm into the row behind it: with their faces in one plane, the ink edge of a row's back fought with the riser behind it, a line of flicker along every seat
    const hgt = G.seat0 + r * G.rowH, b = part(new THREE.BoxGeometry(31.4, hgt, G.rowD + 0.05), [riseM, riseM, seatM, riseM, riseM, riseM], { outline: OL }); b.position.set(0, hgt / 2, s * (G.row0 + (r + 0.5) * G.rowD + 0.025)); scene.add(b);
    for (let i = 0; i < 46; i++) seats.push({ x: -14.85 + i * 0.66, y: hgt, z: s * (G.row0 + r * G.rowD + 0.34), rot: s > 0 ? Math.PI : 0, sit: 1, side: s, row: r });
  }
  // hoops
  const steel = toonMat({ color: '#D9DCE4' }), netT = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 64, h); g.stroke(); g.beginPath(); g.moveTo(i * 32 + 64, 0); g.lineTo(i * 32, h); g.stroke(); } }), hoops = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(s * G.hoopX, 0, 0); h.rotation.y = s > 0 ? 0 : Math.PI; scene.add(h);      // local +x points away from the court
    const bb = part(rbox(0.06, 1.08, 1.83, 0.02), toonMat({ color: '#FFFFFF', bands: [-1.1, 0, 0.82] }), { outline: OL }); bb.position.set(0.12, G.rimY + 0.42, 0); h.add(bb);
    const sq = part(box(0.02, 0.46, 0.6), toonMat({ color: '#E8533A' }), { outline: false }); sq.position.set(0.082, G.rimY + 0.26, 0); h.add(sq);
    const rim = part(new THREE.TorusGeometry(0.23, 0.014, 8, 28), toonMat({ color: '#F2681E' }), { outline: OLT }); rim.rotation.x = Math.PI / 2; rim.position.set(-0.18, G.rimY, 0); h.add(rim);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.14, 0.42, 18, 1, true), new THREE.MeshBasicMaterial({ map: netT, transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 })); net.position.set(-0.18, G.rimY - 0.22, 0); h.add(net);
    const arm = part(merged([placed(box(0.12, G.H - G.rimY - 0.9, 0.12), { p: [0.42, (G.H + G.rimY + 0.9) / 2, 0] }), placed(box(0.34, 0.1, 0.1), { p: [0.27, G.rimY + 0.75, 0] }), placed(box(0.15, 0.03, 0.1), { p: [0.03, G.rimY - 0.012, 0] })]), steel, { outline: OL }); h.add(arm);
    const pad = part(rbox(0.12, 2.0, 5.0, 0.03), toonMat({ color: NAVY }), { outline: false }); pad.position.set(G.X - G.hoopX - 0.08, 1.0, 0); h.add(pad);
    hoops.push({ group: h, rim: V(s * (G.hoopX - 0.18), G.rimY, 0), net });
  }
  // scoreboard (a shot can put anything on it), strings of pennants
  const sb = slate(1280, 512, boardBase), sbBox = part(rbox(6.6, 2.7, 0.3, 0.05), toonMat({ color: '#1B1E2A' }), { outline: OL }); sbBox.position.set(0, 7.2, -G.Z + 0.2); scene.add(sbBox);
  const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 2.5), new THREE.MeshBasicMaterial({ map: sb.tex, color: hdr('#FFFFFF', 1.25), fog: false })); sbFace.position.set(0, 7.2, -G.Z + 0.36); scene.add(sbFace);
  for (const z of [-4.5, 4.5]) for (const [c, k] of [[NAVY, 0], [GOLD, 1]]) {
    const tri = []; for (let i = k; i < 76; i += 2) { const x = -18.6 + i * 0.49, y = 8.3 - 0.9 * Math.sin((i / 75) * Math.PI); tri.push(x, y, z, x + 0.42, y, z, x + 0.21, y - 0.52, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
  }
  // people
  const crowd = makeCrowd(470, { seed: 5 }); scene.add(crowd.group);
  const r = srand(31), order = seats.map((s, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => seats[x[1]]);
  const klass = order.filter(s => s.side < 0 && s.row < 3 && Math.abs(s.x) < 9.5).slice(0, 58);
  let mode = null;
  const fill = m => { if (m === mode) return; mode = m; crowd.layout(m === 'rally' ? order : m === 'class' ? klass : []); };
  fill('rally');
  // balls
  const ballM = toonMat({ color: '#D9362F', rim: 0.25, rimColor: '#FFD0C0', bands: [-0.1, 0.25, 0.6] }), balls = [];
  for (let i = 0; i < 16; i++) { const b = part(new THREE.SphereGeometry(0.11, 20, 14), ballM, { outline: OLT }); b.visible = false; scene.add(b); balls.push(b); }
  const bballT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#E9792B'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2A1810'; g.lineWidth = 7; for (const x of [0, w / 4, w / 2, 3 * w / 4, w]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); for (const x of [w / 8, 5 * w / 8]) { g.beginPath(); g.ellipse(x, h / 2, w / 9, h * 0.36, 0, 0, TAU); g.stroke(); } });
  const bball = part(new THREE.SphereGeometry(0.12, 24, 16), toonMat({ map: bballT, rim: 0.2, bands: [-0.1, 0.25, 0.6] }), { outline: OLT }); bball.visible = false; scene.add(bball);
  // confetti of the pep rally
  const NC = 520, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), NC), cr = srand(77), cd = [], cm = new THREE.Matrix4(), ce = new THREE.Euler(), cq = new THREE.Quaternion(), cs = V(1, 1, 1), cp = V(0, 0, 0), cc = new THREE.Color();
  for (let i = 0; i < NC; i++) { cd.push([rr(cr, -17, 17), rr(cr, -8, 8), cr(), rr(cr, 0.12, 0.3), cr() * 9, rr(cr, 1, 4)]); conf.setColorAt(i, cc.set(['#F2B92E', '#FFFFFF', '#3B7DD8', '#E8533A', '#F28A1E'][i % 5])); }
  conf.frustumCulled = false; conf.visible = false; scene.add(conf);
  return {
    scene, keyDir: kd, focus: sun.focus, sun, crowd, fill, balls, bball, hoops, seats, windows, roomLight: true, roomFill: 1.7,
    board: sb.draw,
    // crowd: options of the crowd (cheer, laugh, look, face); confetti 0..1; sheen: how glossy the floor is
    update(t, camera, { crowd: co = {}, confetti = 0, sheen = 0.13 } = {}) {
      crowd.update(t, co); wet.update(t, { wet: 0.6, rain: 0, sheen });
      conf.visible = confetti > 0.001; conf.count = Math.round(NC * clamp(confetti));
      if (conf.visible) { for (let i = 0; i < conf.count; i++) { const d = cd[i], u = (t * d[3] + d[2]) % 1; cp.set(d[0] + Math.sin(t * 1.3 + d[4]) * 0.5, 9.2 - u * 9.4, d[1] + Math.cos(t * 1.1 + d[4]) * 0.5); cq.setFromEuler(ce.set(t * d[5] + d[4], t * d[5] * 0.7, d[4])); conf.setMatrixAt(i, cm.compose(cp, cq, cs)); } conf.instanceMatrix.needsUpdate = true; }
    },
  };
}

// ============================================================== classroom ====================================================
export const ROOM = { X: 4.6, Z: 3.9, H: 3.3, cols: [-2.55, -0.85, 0.85, 2.55], rows: [-1.0, 0.35, 1.7, 3.05], seatY: 0.45, deskY: 0.74 };
function boardBaseRoom(g, w, h) {
  g.fillStyle = '#2F5A4A'; g.fillRect(0, 0, w, h); const r = srand(4);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${rr(r, 0.01, 0.035)})`; g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 60, 300), rr(r, 20, 70), rr(r, -0.3, 0.3), 0, TAU); g.fill(); }
}
export function makeClassroom() {
  const scene = new THREE.Scene(), R = ROOM; scene.background = new THREE.Color('#DCEBFA');
  const sun = daylight(scene, { dir: [-0.8, 0.45, 0.4], key: 2.1, size: 8, far: 40, ...GOLDEN, hemi: 0.95 }); scene.fog = new THREE.FogExp2(HAZE, 0.03);
  const floorT = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#D9C8A6'; g.fillRect(0, 0, w, h); const r = srand(6); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(120,90,50,0.06)'; g.fillRect(i * 128, j * 128, 128, 128); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,70,40,${rr(r, 0.05, 0.16)})`; g.fillRect(r() * w, r() * h, 3, 3); } }, { repeat: [3, 2.6] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * R.X, 2 * R.Z), toonMat({ map: floorT, bands: [-0.4, 0.15, 0.8] })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wA = stripeWall(2 * R.X, R.H, { top: '#F8EBC6', band: '#63BDB2', line: '#FFFFFF', bandH: 1.0, px: 128 }), wB = stripeWall(2 * R.Z, R.H, { top: '#F8EBC6', band: '#63BDB2', line: '#FFFFFF', bandH: 1.0, px: 128 });
  scene.add(wallPlane(2 * R.X, R.H, wA, { pos: [0, R.H / 2, -R.Z] }), wallPlane(2 * R.X, R.H, wA, { pos: [0, R.H / 2, R.Z], ry: Math.PI }), wallPlane(2 * R.Z, R.H, wB, { pos: [-R.X, R.H / 2, 0], ry: Math.PI / 2 }), wallPlane(2 * R.Z, R.H, wB, { pos: [R.X, R.H / 2, 0], ry: -Math.PI / 2 }));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * R.X, 2 * R.Z), toonMat({ color: '#FBF7EE' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = R.H; scene.add(ceil);
  // blackboard, clock, teacher's desk, door, posters
  const bd = slate(2048, 640, boardBaseRoom), frame = part(rbox(4.6, 1.56, 0.06, 0.02), toonMat({ color: '#B98A52' }), { outline: OL }); frame.position.set(-0.3, 1.78, -R.Z + 0.04); scene.add(frame);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.375), toonMat({ map: bd.tex, bands: [-0.5, 0.1, 0.85] })); face.position.set(-0.3, 1.78, -R.Z + 0.075); scene.add(face);
  const tray = part(box(4.4, 0.04, 0.09), toonMat({ color: '#B98A52' }), { outline: false }); tray.position.set(-0.3, 1.04, -R.Z + 0.1); scene.add(tray);
  const clockT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); g.strokeStyle = '#23262F'; g.lineWidth = 12; g.stroke(); g.lineWidth = 8; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke(); } g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(168, 96); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 42); g.stroke(); });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.17, 28), toonMat({ map: clockT, bands: [-0.5, 0.1, 0.9] })); clock.position.set(2.9, 2.75, -R.Z + 0.02); scene.add(clock);
  const wood = toonMat({ color: '#C99A5B' }), metal = toonMat({ color: '#8E97AA' });
  const tdesk = part(merged([placed(box(1.5, 0.05, 0.72), { p: [0, 0.76, 0] }), placed(box(1.4, 0.7, 0.04), { p: [0, 0.4, 0.3] }), placed(box(0.04, 0.74, 0.66), { p: [-0.7, 0.37, 0] }), placed(box(0.04, 0.74, 0.66), { p: [0.7, 0.37, 0] })]), wood, { outline: OL }); tdesk.position.set(2.7, 0, -2.75); scene.add(tdesk);
  const door = part(rbox(0.07, 2.1, 0.95, 0.02), toonMat({ color: '#6FA8D8' }), { outline: OL }); door.position.set(R.X - 0.03, 1.05, -2.9); scene.add(door);
  const poster = (w, h, draw, pos, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat({ map: canvasTex(Math.round(w * 300), Math.round(h * 300), draw), bands: [-0.5, 0.1, 0.9] })); m.position.set(...pos); m.rotation.y = ry; scene.add(m); };
  poster(1.3, 0.9, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); const c = ['#F2C230', '#E8533A', '#3B7DD8', '#3E8A4E', '#8A5BD0', '#2FB6B0']; for (let j = 0; j < 7; j++) for (let i = 0; i < 14; i++) { if (j < 3 && i > 1 && i < 12 - j * 2) continue; g.fillStyle = c[(i + j * 2) % 6]; g.fillRect(8 + i * 27, 44 + j * 31, 24, 28); } g.fillStyle = '#23262F'; g.font = '30px Bebas'; g.fillText('PERIODIC TABLE', 10, 30); }, [R.X - 0.02, 1.95, 0.6], -Math.PI / 2);
  poster(0.8, 1.1, (g, w, h) => { g.fillStyle = '#F28A1E'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.font = '86px Anton'; g.fillText('TRY', w / 2, 120); g.fillText('AGAIN', w / 2, 210); g.font = '34px Caveat'; g.fillText('(mistakes are data)', w / 2, 270); }, [R.X - 0.02, 1.95, 2.3], -Math.PI / 2);
  poster(1.6, 1.0, (g, w, h) => { g.fillStyle = '#BFE0F2'; g.fillRect(0, 0, w, h); g.fillStyle = '#7AC25A'; const r = srand(12); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 30, 90), rr(r, 20, 60), r() * 3, 0, TAU); g.fill(); } g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }, [1.6, 2.0, R.Z - 0.02], Math.PI);
  // windows on the left, sun on the floor
  const paneM = new THREE.MeshBasicMaterial({ map: paneTex(2, 2), color: hdr('#FFE8C4', 2.4), fog: false }), quads = [], kd = sun.keyDir, windows = [];
  for (const z of [-2.2, 0.3, 2.8]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), paneM); w.position.set(-R.X + 0.02, 1.95, z); w.rotation.y = Math.PI / 2; scene.add(w); windows.push(win([-R.X, 1.95, z], [0, 0, 0.85], [0, 0.75, 0], 2, 2));
    const fr = part(merged([placed(box(0.08, 0.08, 1.86), { p: [0, 0.79, 0] }), placed(box(0.16, 0.06, 1.9), { p: [0.04, -0.78, 0] })]), toonMat({ color: '#FFFFFF' }), { outline: OLT }); fr.position.set(-R.X + 0.04, 1.95, z); scene.add(fr);
    const fl = y => [-R.X - kd.x * y / kd.y, -kd.z * y / kd.y], [ax, az] = fl(2.7), [bx, bz] = fl(1.2);
    quads.push([[ax, z - 0.85 + az], [ax, z + 0.85 + az], [bx, z + 0.85 + bz], [bx, z - 0.85 + bz]]);
  }
  // (the painted sun patches gave way to the room light)
  // desks and chairs
  const dG = [], cG = [], seats = [];
  for (const z of R.rows) for (const x of R.cols) {
    dG.push(placed(rbox(0.66, 0.035, 0.46, 0.012), { p: [x, R.deskY, z] }), placed(box(0.6, 0.09, 0.4), { p: [x, R.deskY - 0.07, z] }));
    for (const [a, b] of [[-0.29, -0.19], [0.29, -0.19], [-0.29, 0.19], [0.29, 0.19]]) dG.push(placed(box(0.03, R.deskY, 0.03), { p: [x + a, R.deskY / 2, z + b] }));
    cG.push(placed(rbox(0.4, 0.03, 0.4, 0.01), { p: [x, R.seatY - 0.015, z + 0.52] }), placed(rbox(0.4, 0.34, 0.03, 0.01), { p: [x, R.seatY + 0.36, z + 0.72] }));
    for (const [a, b] of [[-0.17, 0.35], [0.17, 0.35], [-0.17, 0.7], [0.17, 0.7]]) cG.push(placed(box(0.025, b > 0.5 ? R.seatY + 0.5 : R.seatY, 0.025), { p: [x + a, (b > 0.5 ? R.seatY + 0.5 : R.seatY) / 2, z + b] }));
    seats.push({ x, y: R.seatY, z: z + 0.5, rot: Math.PI, sit: 1 });
  }
  scene.add(part(merged(dG), wood, { outline: OL }), part(merged(cG), toonMat({ color: '#4E86C4' }), { outline: OL }));
  const theoSeat = 9, crowd = makeCrowd(16, { seed: 9, outline: { w: 0.008, min: 1, max: 3.4 } }); scene.add(crowd.group);
  // quiz papers, one on each desk but his (his own is a prop with a grade on it)
  const pr = srand(21), sheets = part(merged(seats.filter((_, i) => i !== theoSeat).map(s => placed(box(0.215, 0.003, 0.28), { p: [s.x + rr(pr, -0.03, 0.03), R.deskY + 0.022, s.z - 0.48], r: [0, rr(pr, -0.25, 0.25), 0] }))), toonMat({ color: '#F1EDE2' }), { outline: false }); sheets.visible = false; scene.add(sheets);
  crowd.layout(seats.filter((_, i) => i !== theoSeat));
  return {
    scene, keyDir: kd, focus: sun.focus, sun, crowd, seats, windows, roomLight: true, roomFill: 1.7, theoSeat: seats[theoSeat], desk: i => V(seats[i].x, R.deskY + 0.02, seats[i].z - 0.5), board: bd.draw,
    update(t, camera, { crowd: co = {}, quiz = false } = {}) { sheets.visible = !!quiz; crowd.update(t, co); },
  };
}

// ============================================================== cafeteria ====================================================
export const CAF = { X: 15, Z: 10, H: 4.6, cols: [-10, -5, 0, 5, 10], rows: [-6.4, -3.2, 0, 3.2, 6.4], tableY: 0.74, seatY: 0.45, bench: 0.62,
  theo: [-0.3, -0.62], dev: [-0.3, 0.62], brick: [3.5, 0.62] };
// a lunch tray with its food, origin on the table top. pile: Dev's idea of a lunch
export function makeTray({ color = '#2FB6B0', pile = false } = {}) {
  const g = new THREE.Group(), add = (geo, col, p, o = {}) => { const m = part(geo, toonMat({ color: col, rim: 0.12 }), { outline: o.ol ?? OLT }); m.position.set(...p); if (o.r) m.rotation.set(...o.r); g.add(m); return m; };
  add(rbox(0.42, 0.016, 0.3, 0.008), color, [0, 0.008, 0]);
  add(cyl(0.1, 0.085, 0.012, 20), '#ECE8DE', [-0.08, 0.022, 0.02]);      // not pure white: in the sun a white plate glows
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 3), '#F2B84B', [-0.08, 0.036, 0.02], { r: [0, 0.4, 0] });
  for (const [x, z] of [[-0.1, 0.0], [-0.06, 0.045], [-0.085, -0.03]]) add(cyl(0.014, 0.014, 0.004, 10), '#C7382E', [x, 0.045, z], { ol: false });
  add(rbox(0.055, 0.1, 0.055, 0.006), '#F4F1EC', [0.13, 0.066, -0.07]); add(box(0.057, 0.03, 0.057), '#3B7DD8', [0.13, 0.05, -0.07], { ol: false });
  add(new THREE.SphereGeometry(0.036, 14, 10), '#D9362F', [0.12, 0.05, 0.07]);
  if (pile) {
    const fr = [], r = srand(15); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.075, hgt = 0.02 + (1 - d / 0.075) * 0.085 * r(); fr.push(placed(box(0.011, 0.011, rr(r, 0.05, 0.08)), { p: [0.02 + Math.cos(a) * d, 0.03 + hgt, 0.03 + Math.sin(a) * d], r: [rr(r, -0.7, 0.7), r() * 3, rr(r, -0.5, 0.5)] })); }
    add(merged(fr), '#F6CF4A', [0, 0, 0], { ol: { w: 0.004, min: 0.8, max: 2 } });
    add(cyl(0.06, 0.06, 0.03, 18), '#B9743A', [0.02, 0.035, -0.09]); add(cyl(0.064, 0.064, 0.012, 18), '#6FA84A', [0.02, 0.055, -0.09], { ol: false }); add(new THREE.SphereGeometry(0.06, 16, 8, 0, TAU, 0, Math.PI / 2), '#D9A05A', [0.02, 0.06, -0.09]);
    add(rbox(0.055, 0.1, 0.055, 0.006), '#F4F1EC', [0.17, 0.066, 0.02]); add(box(0.057, 0.03, 0.057), '#8A4A2A', [0.17, 0.05, 0.02], { ol: false });
  }
  return g;
}
export function makeCafeteria() {
  const scene = new THREE.Scene(), C = CAF; scene.background = new THREE.Color('#D6E8FA');
  const sun = daylight(scene, { dir: [-0.75, 0.42, 0.42], key: 2.1, size: 17, far: 70, ...GOLDEN, hemi: 1.0 }), kd = sun.keyDir; scene.fog = new THREE.FogExp2(HAZE, 0.02);
  const floorT = canvasTex(512, 512, (g, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#F3EAD6' : '#BFE3DD'; g.fillRect(i * 128, j * 128, 128, 128); } g.strokeStyle = 'rgba(90,110,110,0.22)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }, { repeat: [12.5, 8.33], aniso: 16 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * C.X, 2 * C.Z), toonMat({ map: floorT, bands: [-0.4, 0.15, 0.8] })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // walls: the far one has the kitchen hatch, the left one is glass
  const farT = canvasTex(3000, 460, (g, w, h) => {
    g.fillStyle = '#F8EBC6'; g.fillRect(0, 0, w, h); g.fillStyle = '#F28A1E'; g.fillRect(0, h - 110, w, 110); g.fillStyle = '#FFFFFF'; g.fillRect(0, h - 119, w, 9);
    g.fillStyle = '#2A3142'; g.fillRect(w / 2 - 820, h - 270, 1640, 175); g.fillStyle = '#4A5470'; g.fillRect(w / 2 - 820, h - 270, 1640, 14);
    const r = srand(3); for (let i = 0; i < 9; i++) { g.fillStyle = ['#8E97AA', '#C9D0DA', '#6A7288'][i % 3]; g.fillRect(w / 2 - 760 + i * 170, h - 215 + rr(r, -8, 8), 120, 70); }
    for (const [x, c, t] of [[230, '#3B7DD8', 'EAT YOUR\nGREENS'], [520, '#3E8A4E', 'GO\nGULLS!'], [2480, '#E8533A', 'TRAYS\nGO HERE'], [2770, '#8A5BD0', 'BE KIND']]) { g.fillStyle = c; g.fillRect(x - 90, 70, 180, 230); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.font = '44px Anton'; t.split('\n').forEach((s, i) => g.fillText(s, x, 160 + i * 52)); }
  }, { aniso: 8 });
  scene.add(wallPlane(30, 4.6, farT, { pos: [0, 2.3, -C.Z] }));
  const wS = stripeWall(20, 4.6, { top: '#F8EBC6', band: '#F28A1E', line: '#FFFFFF', bandH: 1.1, px: 100 }), wN = stripeWall(30, 4.6, { top: '#F8EBC6', band: '#F28A1E', line: '#FFFFFF', bandH: 1.1, px: 100 });
  scene.add(wallPlane(30, 4.6, wN, { pos: [0, 2.3, C.Z], ry: Math.PI }), wallPlane(20, 4.6, wS, { pos: [C.X, 2.3, 0], ry: -Math.PI / 2 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(20, 4.6), new THREE.MeshBasicMaterial({ map: gardenTex(), color: hdr('#FFF0D6', 1.3), fog: false })); glass.position.set(-C.X, 2.3, 0); glass.rotation.y = Math.PI / 2; scene.add(glass);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * C.X, 2 * C.Z), toonMat({ color: '#F4EFE4' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = C.H; scene.add(ceil);
  const lamps = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) lamps.push(placed(box(1.8, 0.05, 0.5), { p: [-12.5 + i * 5, C.H - 0.03, -7.5 + j * 5] }));
  scene.add(new THREE.Mesh(merged(lamps), new THREE.MeshBasicMaterial({ color: hdr('#FFFBEA', 1.5), fog: false })));
  const quads = [], windows = []; for (let i = 0; i < 9; i++) { const z0 = -C.Z + i * 20 / 9 + 0.12, z1 = z0 + 20 / 9 - 0.24, f = y => [-C.X - kd.x * y / kd.y, -kd.z * y / kd.y], [ax, az] = f(4.3), [bx, bz] = f(0.35); quads.push([[ax, z0 + az], [ax, z1 + az], [bx, z1 + bz], [bx, z0 + bz]]); windows.push(win([-C.X, 2.325, (z0 + z1) / 2], [0, 0, (z1 - z0) / 2], [0, 1.975, 0], 1, 2)); }
  const wet = makeWetGround({ y: 0.002, rect: [-C.X, C.X, -C.Z, C.Z], puddles: [] }); scene.add(wet.mesh);      // polished tiles
  // (the painted sun patches gave way to the room light)
  // serving line with the menu above it
  const steel = toonMat({ color: '#C9D0DA', spec: 0.2, specSize: 0.9 }), counter = part(rbox(17, 0.95, 0.9, 0.03), [steel, steel, steel, steel, toonMat({ color: '#1F3F6E' }), steel], { outline: OL }); counter.position.set(0, 0.475, -8.9); scene.add(counter);
  const pans = []; for (let i = 0; i < 10; i++) pans.push(placed(box(1.3, 0.06, 0.5), { p: [-7.2 + i * 1.6, 0.98, -8.95] }));
  const pansM = part(merged(pans), toonMat({ color: '#F2B84B' }), { outline: OLT }); scene.add(pansM);
  const menu = slate(1536, 300, (g, w, h) => { g.fillStyle = '#23303A'; g.fillRect(0, 0, w, h); g.strokeStyle = '#B98A52'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 150px Caveat'; g.fillText('TODAY:  PIZZA DAY', w / 2, h / 2 + 6); g.fillStyle = '#F2C230'; g.beginPath(); g.moveTo(120, 80); g.lineTo(240, 110); g.lineTo(150, 230); g.closePath(); g.fill(); });
  const menuM = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.25), toonMat({ map: menu.tex, bands: [-0.5, 0.1, 0.9] })); menuM.position.set(0, 3.55, -C.Z + 0.03); scene.add(menuM);
  // tables with benches, a tray at every seat
  const tops = [], benches = [], legs = [], seats = [], COL = ['#E8533A', '#2FB6B0', '#F2C230', '#5A6078', '#3B7DD8'];
  for (const cz of C.rows) for (const cx of C.cols) {
    tops.push(placed(rbox(3.7, 0.05, 0.78, 0.02), { p: [cx, C.tableY - 0.025, cz] }));
    for (const s of [-1, 1]) {
      benches.push(placed(rbox(3.7, 0.045, 0.3, 0.02), { p: [cx, C.seatY - 0.0225, cz + s * C.bench] }));
      for (const x of [-1.5, 1.5]) legs.push(placed(box(0.05, C.seatY - 0.045, 0.24), { p: [cx + x, (C.seatY - 0.045) / 2, cz + s * C.bench] }), placed(box(0.05, C.tableY - 0.05, 0.6), { p: [cx + x, (C.tableY - 0.05) / 2, cz] }));
      for (let k = 0; k < 6; k++) seats.push({ x: cx - 1.5 + k * 0.6, y: C.seatY, z: cz + s * C.bench, rot: s < 0 ? 0 : Math.PI, sit: 1, hero: cx === 0 && cz === 0, team: cx === 5 && cz === 0, k, side: s });      // not `s`: the crowd keeps each person's scale in `s`, and -1 turned the near side upside down under the floor
    }
  }
  scene.add(part(merged(tops), toonMat({ color: '#F6EEDB' }), { outline: OL }), part(merged(benches), toonMat({ color: '#3B7DD8' }), { outline: OL }), part(merged(legs), toonMat({ color: '#8E97AA' }), { outline: false }));
  const used = seats.filter(s => !(s.hero && s.k >= 1 && s.k <= 3) && !(s.team && s.side > 0 && s.k === 0));
  const NT = used.length, trays = new THREE.InstancedMesh(rbox(0.36, 0.016, 0.25, 0.006), toonMat({ color: '#ffffff' }), NT), food = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 3), toonMat({ color: '#F2B84B' }), NT), carton = new THREE.InstancedMesh(box(0.05, 0.09, 0.05), toonMat({ color: '#F7F4EE' }), NT);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), tr = srand(19);
  used.forEach((s, i) => { const z = s.z - Math.sign(s.z - Math.round(s.z / 3.2) * 3.2) * 0.4, a = rr(tr, -0.2, 0.2);
    trays.setMatrixAt(i, m4.makeRotationY(a).setPosition(s.x, C.tableY + 0.008, z)); trays.setColorAt(i, col.set(COL[Math.floor(tr() * COL.length)]));
    food.setMatrixAt(i, m4.makeRotationY(a + tr() * 3).setPosition(s.x - 0.06, C.tableY + 0.03, z)); carton.setMatrixAt(i, m4.makeRotationY(tr()).setPosition(s.x + 0.11, C.tableY + 0.06, z + 0.04)); });
  for (const m of [trays, food, carton]) { m.receiveShadow = true; scene.add(m); }
  // people: at the tables, in the line, behind the counter
  const line = [...Array(9)].map((_, i) => ({ x: -7.4 + i * 0.85, z: -7.95 + 0.08 * Math.sin(i * 2.1), rot: Math.PI / 2 + 0.2 * Math.sin(i * 1.3) })), staff = [{ x: 3.2, z: -9.62, rot: 0 }, { x: -4.4, z: -9.62, rot: 0.3 }];
  const crowd = makeCrowd(used.length + line.length + staff.length, { seed: 12 }); scene.add(crowd.group);
  crowd.layout([...used, ...line, ...staff]);
  crowd.tint(used.map((s, i) => (s.team ? i : -1)).filter(i => i >= 0), '#1F3F6E', '#E8E0CC'); crowd.tint([used.length + line.length, used.length + line.length + 1], '#FFFFFF');
  return {
    scene, keyDir: kd, focus: sun.focus, sun, crowd, seats: used, board: menu.draw, nSeated: used.length, windows, roomLight: true, roomFill: 1.7,
    // crowd: options of the crowd (eat, laugh, look, lookK, aim, freeze, face)
    update(t, camera, { crowd: co = {}, sheen = 0.09 } = {}) { crowd.update(t, { eat: 1, ...co }); wet.update(t, { wet: 0.6, rain: 0, sheen }); },
  };
}

// ================================================================= yard ======================================================
export const YARD = { face: -12, door: -10, landing: -8.5, foot: -6.9, rise: 0.8, road: [14, 22] };
// height of the ground under a walker: the steps in front of the doors
export const yardGround = (x, z) => (Math.abs(x) > 5 || z > YARD.foot ? 0 : z < YARD.landing ? YARD.rise : YARD.rise * (1 - Math.ceil((z - YARD.landing) / 0.4) / 5));
function skyDome() {
  const t = canvasTex(4096, 1024, (g, w, h) => {
    const hz = h * 0.5, gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#1A5CC8'); gr.addColorStop(0.5, '#3F8BE6'); gr.addColorStop(0.86, '#8EC2F4'); gr.addColorStop(1, '#CFE6FA'); g.fillStyle = gr; g.fillRect(0, 0, w, hz); g.fillStyle = '#CFE6FA'; g.fillRect(0, hz, w, h - hz);
    const r = srand(41);
    for (let c = 0; c < 30; c++) {      // cumulus low over the horizon: a lit body, a blue-grey underside, a brighter side towards the sun
      const cx = r() * w, cy = hz * rr(r, 0.66, 0.92), s = rr(r, 0.55, 1.15) * (1.6 - cy / hz) * 1.5, q = srand(c * 7 + 1), puffs = [];
      for (let i = 0; i < 7; i++) puffs.push([cx + (i - 3) * 34 * s + rr(q, -8, 8), (30 - Math.abs(i - 3) * 6 + rr(q, 0, 10)) * s]);
      const body = (col, dx, dy, k = 1) => { g.fillStyle = col; g.beginPath(); for (const [x, rad] of puffs) { g.moveTo(x + dx + rad * k, cy + dy); g.arc(x + dx, cy + dy - rad * 0.55, rad * k, 0, TAU); } g.fill(); g.fillRect(cx - 118 * s + dx, cy + dy - 12 * s, 236 * s, 12 * s); };
      body('#B9CCE6', 0, 8 * s); body('#E9F0F9', 0, 0); body('#F8FBFE', 6 * s, -7 * s, 0.78);
    }
  }, { aniso: 4, mip: false });
  // a little under white, so that clouds do not bloom into a glare
  const m = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.93, 0.93, 0.93), side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
function makeBus() {
  const g = new THREE.Group(), Y = '#F6B81C', yel = toonMat({ color: Y, rim: 0.1 }), dark = toonMat({ color: '#23262F' });
  const side = canvasTex(2048, 512, (c, w, h) => {
    c.fillStyle = Y; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) { const x = 80 + i * 170; c.fillStyle = '#23262F'; c.fillRect(x - 6, 54, 152, 172); const gr = c.createLinearGradient(0, 60, 0, 220); gr.addColorStop(0, '#9FD0F2'); gr.addColorStop(1, '#E4F3FC'); c.fillStyle = gr; c.fillRect(x, 60, 140, 160); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(x + 20, 60); c.lineTo(x + 60, 60); c.lineTo(x + 20, 220); c.lineTo(x, 220); c.lineTo(x, 140); c.fill(); }
    c.fillStyle = '#23262F'; c.fillRect(0, 268, w, 18); c.fillRect(0, 352, w, 12); c.fillRect(0, 420, w, 12);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '58px Bebas'; c.fillText('HARBOR HILL SCHOOL DISTRICT', w / 2, 322);
  });
  const front = canvasTex(512, 512, (c, w, h) => { c.fillStyle = Y; c.fillRect(0, 0, w, h); c.fillStyle = '#23262F'; c.fillRect(34, 40, w - 68, 210); const gr = c.createLinearGradient(0, 50, 0, 240); gr.addColorStop(0, '#9FD0F2'); gr.addColorStop(1, '#E4F3FC'); c.fillStyle = gr; c.fillRect(44, 50, w - 88, 190); c.fillStyle = '#23262F'; c.font = '54px Bebas'; c.textAlign = 'center'; c.fillText('SCHOOL BUS', w / 2, 316); });
  const sm = toonMat({ map: side, rim: 0.1 }), body = part(new THREE.BoxGeometry(9.6, 2.35, 2.5), [toonMat({ map: front }), yel, toonMat({ color: '#FBE9B4' }), dark, sm, sm], { outline: OL }); body.position.set(0, 1.9, 0); g.add(body);
  const hood = part(rbox(1.7, 1.15, 2.3, 0.12), yel, { outline: OL }); hood.position.set(5.6, 1.28, 0); g.add(hood);
  const bump = part(box(0.2, 0.3, 2.5), dark, { outline: false }); bump.position.set(6.5, 0.8, 0); g.add(bump);
  for (const x of [-3.2, 3.6]) for (const z of [-1.15, 1.15]) { const w = part(cyl(0.52, 0.52, 0.34, 20), dark, { outline: OLT }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.52, z); g.add(w); const hub = part(cyl(0.24, 0.24, 0.36, 14), toonMat({ color: '#C9D0DA' }), { outline: false }); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.52, z); g.add(hub); }
  const stop = part(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 8), toonMat({ color: '#D9362F' }), { outline: OLT }); stop.rotation.x = Math.PI / 2; stop.position.set(2.2, 2.0, 1.3); g.add(stop);
  return g;
}
export function makeYard() {
  const scene = new THREE.Scene(), Y = YARD; scene.background = new THREE.Color('#CFE6FA'); scene.add(skyDome()); scene.fog = new THREE.FogExp2('#CFE6FA', 0.0042);
  // a morning sun from the side: long shadows across the walk, the entrance block shades the wing behind it
  const sun = daylight(scene, { dir: [0.74, 0.6, 0.3], key: 2.25, color: '#FFE9C4', sky: '#B8D2FF', ground: '#A8C68C', hemi: 0.9, size: 30, far: 130, map: 4096 }), kd = sun.keyDir;
  // ground: lawn, the walk to the doors, the bus lane
  const GW = 120, GD = 56, px = 34, gz0 = -16;
  const groundT = canvasTex(GW * px, GD * px, (g, w, h) => {
    const X = x => (x + GW / 2) * px, Z = z => (z - gz0) * px, r = srand(23);
    g.fillStyle = '#7CC95C'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(20,90,30,0.05)'; g.fillRect(0, i * h / 40, w, h / 40); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,120,40' : '190,240,130'},${rr(r, 0.1, 0.3)})`; g.fillRect(r() * w, r() * h, 3, rr(r, 4, 9)); }
    for (let i = 0; i < 220; i++) { g.fillStyle = ['#FFFFFF', '#F2C230', '#F6A6C8'][i % 3]; g.beginPath(); g.arc(r() * w, r() * h, 2.6, 0, TAU); g.fill(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '24,100,36' : '170,230,110'},${rr(r, 0.05, 0.11)})`; g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 40, 190), rr(r, 24, 90), r() * 3, 0, TAU); g.fill(); }
    g.fillStyle = '#E9DDC4'; g.fillRect(X(-5), Z(-12), 10 * px, (Y.road[0] + 12) * px); g.fillRect(0, Z(10.5), w, 3.5 * px); g.fillRect(X(-34), Z(-12), 68 * px, 1.6 * px);      // walk, sidewalk, apron under the wall
    g.strokeStyle = 'rgba(120,100,70,0.42)'; g.lineWidth = 3; for (let z = -6; z < 14; z += 2) { g.beginPath(); g.moveTo(X(-5), Z(z)); g.lineTo(X(5), Z(z)); g.stroke(); } for (let x = -58; x < 60; x += 2) { g.beginPath(); g.moveTo(X(x), Z(10.5)); g.lineTo(X(x), Z(14)); g.stroke(); }
    g.fillStyle = '#4A4F5E'; g.fillRect(0, Z(Y.road[0]), w, (Y.road[1] - Y.road[0]) * px); g.fillStyle = '#F2C230'; g.fillRect(0, Z(Y.road[0]), w, 0.22 * px);
    g.fillStyle = '#F4F1EC'; for (let x = -56; x < 60; x += 6) g.fillRect(X(x), Z(18) - 3, 3 * px, 6);
    g.fillStyle = '#6A7084'; g.fillRect(0, Z(Y.road[1]), w, h - Z(Y.road[1]));
    g.fillStyle = '#F2C230'; g.font = '74px Anton'; g.textAlign = 'center'; g.fillText('BUS  ZONE', X(-9), Z(16.4)); g.fillText('BUS  ZONE', X(13), Z(16.4));
    g.save(); g.translate(X(0), Z(-1.6)); g.fillStyle = NAVY; g.beginPath(); g.arc(0, 0, 1.75 * px, 0, TAU); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 1.55 * px, 0, TAU); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(0, 0, 1.42 * px, 0, TAU); g.fill();      // the school's seal on the walk
    g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${1.5 * px}px Graduate`; g.fillText('HH', 0, 0.06 * px); g.restore();
    g.fillStyle = 'rgba(150,120,80,0.5)'; g.fillRect(X(-5), Z(-12), 0.16 * px, (Y.road[0] + 12) * px); g.fillRect(X(5) - 0.16 * px, Z(-12), 0.16 * px, (Y.road[0] + 12) * px);      // kerb stones along the walk
    const ag = g.createLinearGradient(0, Z(-12), 0, Z(-10.3)); ag.addColorStop(0, 'rgba(30,40,20,0.36)'); ag.addColorStop(1, 'rgba(30,40,20,0)'); g.fillStyle = ag; g.fillRect(0, Z(-12), w, 1.7 * px);      // the foot of the wall
  }, { aniso: 16 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), toonMat({ map: groundT, bands: [-0.5, 0.1, 0.85] })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, gz0 + GD / 2); ground.receiveShadow = true; scene.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), toonMat({ color: '#74BF58', bands: [-0.5, 0.1, 0.85] })); far.rotation.x = -Math.PI / 2; far.position.y = -0.03; scene.add(far);
  const hillT = canvasTex(2048, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const r = srand(9); for (const [c, y0, a] of [['#9CCFE0', 0.35, 18], ['#6FB98A', 0.55, 12], ['#4FA060', 0.72, 8]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * y0 + Math.sin(x * 0.012 + y0 * 9) * a + Math.sin(x * 0.05 + y0 * 3) * a * 0.4 + rr(r, -3, 3)); g.lineTo(w, h); g.fill(); } }, { repeat: [3, 1] });
  const hills = new THREE.Mesh(new THREE.CylinderGeometry(230, 230, 30, 64, 1, true), new THREE.MeshBasicMaterial({ map: hillT, side: THREE.BackSide, transparent: true, alphaTest: 0.5, fog: false })); hills.position.y = 14; scene.add(hills);
  // the school: a long brick front, the entrance block with the sign, steps
  const faceT = canvasTex(4096, 608, (g, w, h) => {
    const m = 64; g.fillStyle = '#D0734C'; g.fillRect(0, 0, w, h); const r = srand(2);
    for (let y = 0; y < h; y += 9) { g.fillStyle = 'rgba(90,40,20,0.16)'; g.fillRect(0, y, w, 1.5); for (let x = (y / 9) % 2 ? 0 : 14; x < w; x += 28) { g.fillRect(x, y, 1.5, 9); if (r() < 0.08) { g.fillStyle = `rgba(${r() < 0.5 ? '255,220,180' : '110,50,30'},0.16)`; g.fillRect(x, y, 28, 9); g.fillStyle = 'rgba(90,40,20,0.16)'; } } }
    g.fillStyle = '#F1E4C8'; g.fillRect(0, 0, w, 44); g.fillRect(0, h - 46, w, 46); g.fillRect(0, h * 0.5 - 8, w, 16); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 44, w, 8);
    for (let i = 0; i < 17; i++) { const x = (i + 0.5) * w / 17; if (Math.abs(x - w / 2) < 6.4 * m) continue; for (const y of [78, 352]) { g.fillStyle = '#FFFFFF'; g.fillRect(x - 82, y - 8, 164, 152); const gr = g.createLinearGradient(0, y, 0, y + 136); gr.addColorStop(0, '#2B5A9A'); gr.addColorStop(0.6, '#5E9BD8'); gr.addColorStop(1, '#A9D2F2'); g.fillStyle = gr; g.fillRect(x - 74, y, 148, 136); g.fillStyle = 'rgba(8,18,48,0.42)'; g.fillRect(x - 74, y, 148, 16); g.fillRect(x + 58, y, 16, 136); g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x - 10, y); g.lineTo(x - 60, y + 136); g.lineTo(x - 74, y + 136); g.lineTo(x - 74, y + 60); g.fill(); g.fillStyle = '#FFFFFF'; g.fillRect(x - 3, y, 6, 136); g.fillRect(x - 74, y + 62, 148, 6); g.fillStyle = 'rgba(60,20,10,0.34)'; g.fillRect(x - 88, y + 144, 164, 13); } }
    const ao = g.createLinearGradient(0, h - 150, 0, h); ao.addColorStop(0, 'rgba(50,22,10,0)'); ao.addColorStop(1, 'rgba(50,22,10,0.3)'); g.fillStyle = ao; g.fillRect(0, h - 150, w, 150);      // darker towards the ground and under the cornice
    const ao2 = g.createLinearGradient(0, 44, 0, 112); ao2.addColorStop(0, 'rgba(50,22,10,0.32)'); ao2.addColorStop(1, 'rgba(50,22,10,0)'); g.fillStyle = ao2; g.fillRect(0, 44, w, 68);
  }, { aniso: 16 });
  const brick = toonMat({ color: '#C96C47' }), main = part(new THREE.BoxGeometry(64, 9.5, 12), [brick, brick, toonMat({ color: '#E6D9BE' }), brick, toonMat({ map: faceT, bands: [-0.5, 0.1, 0.85] }), brick], { outline: OL }); main.position.set(0, 4.75, Y.face - 6); scene.add(main);
  const trim = [placed(box(64.7, 0.42, 0.54), { p: [0, 9.36, Y.face + 0.23] })];      // a cornice, sills and lintels: relief for the sun to catch. They run 4 cm into the wall: a part that only touches it flickers along the line
  for (let i = 0; i < 17; i++) { const wx = -32 + (i + 0.5) * 64 / 17; if (Math.abs(wx) < 6.4) continue; for (const top of [9.5 - 78 / 64, 9.5 - 352 / 64]) trim.push(placed(box(2.75, 0.1, 0.24), { p: [wx, top - 2.125 - 0.18, Y.face + 0.08] }), placed(box(2.75, 0.14, 0.16), { p: [wx, top + 0.2, Y.face + 0.04] })); }
  scene.add(part(merged(trim), toonMat({ color: '#F4E9D0', bands: [-0.4, 0.1, 0.8] }), { outline: OLT }));
  const entT = canvasTex(1152, 1104, (g, w, h) => {
    const m = 96; g.fillStyle = '#F4E8CE'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,120,70,0.14)'; for (let y = 0; y < h; y += 48) g.fillRect(0, y, w, 3);
    g.fillStyle = '#E7D8B6'; for (const x of [40, 300, 852, 1112]) g.fillRect(x - 34, 200, 68, h - 200);
    g.fillStyle = NAVY; g.fillRect(60, 46, w - 120, 150); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(72, 58, w - 144, 126); g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '78px Graduate'; g.fillText('HARBOR HILL HIGH', w / 2, 124);
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(w / 2, 330, 92, 0, TAU); g.fill(); g.strokeStyle = NAVY; g.lineWidth = 12; g.stroke(); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, 330); g.lineTo(w / 2 + 44, 296); g.moveTo(w / 2, 330); g.lineTo(w / 2 - 6, 262); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 72, 330 + Math.sin(a) * 72); g.lineTo(w / 2 + Math.cos(a) * 82, 330 + Math.sin(a) * 82); g.stroke(); }
    g.fillStyle = GOLD; g.fillRect(150, 470, w - 300, 96); g.fillStyle = NAVY; g.font = '66px Anton'; g.fillText('WELCOME BACK, GULLS!', w / 2, 522);
    const y0 = h - (Y.rise + 2.75) * m, dh = 2.75 * m;      // two double doors, standing open on a dark hall
    for (const cx of [w / 2 - 250, w / 2 + 250]) { g.fillStyle = '#E7D8B6'; g.fillRect(cx - 200, y0 - 26, 400, dh + 26); g.fillStyle = '#1A2233'; g.fillRect(cx - 176, y0, 352, dh); g.fillStyle = '#2B3A55'; g.fillRect(cx - 176, y0 + dh * 0.72, 352, dh * 0.28); g.fillStyle = NAVY; g.fillRect(cx - 176, y0, 46, dh); g.fillRect(cx + 130, y0, 46, dh); g.fillStyle = '#9FD0F2'; g.fillRect(cx - 168, y0 + 30, 30, dh * 0.5); g.fillRect(cx + 138, y0 + 30, 30, dh * 0.5); }
  }, { aniso: 16 });
  const stone = toonMat({ color: '#F1E4C8' }), ent = part(new THREE.BoxGeometry(12, 11.5, 3), [stone, stone, stone, stone, toonMat({ map: entT, bands: [-0.5, 0.1, 0.85] }), stone], { outline: OL }); ent.position.set(0, 5.75, Y.door - 1.5); scene.add(ent);
  scene.add(part(merged([placed(box(9.6, 0.24, 2.4), { p: [0, Y.rise + 3.17, Y.door + 0.9] }), ...[-5.6, 5.6].map(x => placed(box(0.74, 11.56, 0.56), { p: [x, 5.75, Y.door - 0.02] }))]), stone, { outline: OL }));      // a canopy over the doors, piers at the corners
  const cEdge = part(box(9.66, 0.1, 2.14), toonMat({ color: NAVY }), { outline: false }); cEdge.position.set(0, Y.rise + 3.33, Y.door + 1.05); scene.add(cEdge);
  // the steps: one profile pulled across the entrance, so no face of one step lies on a face of another; it runs into the wall
  // behind it, into the ground and into the cheek walls (parts that only touch flicker along the line where they meet)
  const stepM = toonMat({ color: '#EADFC8', bands: [-0.4, 0.45, 0.84] }), prof = new THREE.Shape(), zy = [[Y.door - 0.3, -0.1], [Y.door - 0.3, Y.rise], [Y.landing, Y.rise]], seams = [];
  for (let k = 1; k <= 4; k++) { const hgt = Y.rise * (1 - k / 5), z = Y.landing + (k - 1) * 0.4; zy.push([z, hgt], [z + 0.4, hgt]); seams.push(placed(box(10.4, 0.016, 0.016), { p: [0, hgt + 0.004, z + 0.004] })); }
  zy.push([Y.foot, -0.1]); zy.forEach(([z, y], i) => (i ? prof.lineTo(-z, y) : prof.moveTo(-z, y)));
  const stepsG = new THREE.ExtrudeGeometry(prof, { depth: 10.4, bevelEnabled: false }); stepsG.rotateY(Math.PI / 2); stepsG.translate(-5.2, 0, 0);
  scene.add(part(stepsG, stepM, { outline: OL }), part(merged([-1, 1].map(sd => placed(box(0.5, 1.25, Y.foot - Y.door + 0.5), { p: [sd * 5.25, 0.525, (Y.door + Y.foot) / 2 - 0.05] }))), stepM, { outline: OL }));
  scene.add(part(merged(seams), toonMat({ color: '#9A8B72' }), { outline: false, shadow: false }));
  // trees, hedge, flag, the sign on the lawn, benches, buses
  const trunks = [], crowns = [], r = srand(77), TREES = [[-8.3, -5.4], [9.2, -6.4], [-13, -3], [13, -3], [-21, 5], [21, 6], [-29, -5], [29, -4], [-27, 11], [27, 11], [-38, 2], [38, 3], [-46, -6], [46, -7], [-44, 12], [45, 12], [-36, 19], [36, 20], [-52, 4], [53, 5]];
  for (const [x, z] of TREES) { const s = rr(r, 0.85, 1.25); trunks.push(placed(cyl(0.2 * s, 0.3 * s, 2.6 * s, 8), { p: [x, 1.3 * s, z] })); for (const [dx, dy, dz, rad] of [[0, 4.2, 0, 1.9], [-1.1, 3.4, 0.3, 1.4], [1.0, 3.5, -0.2, 1.5], [0.2, 3.3, 1.0, 1.3], [0, 5.3, 0.1, 1.2]]) crowns.push(placed(new THREE.IcosahedronGeometry(rad * s, 1), { p: [x + dx * s, dy * s, z + dz * s], r: [r(), r(), r()] })); }
  scene.add(part(merged(trunks), toonMat({ color: '#8A5A3A' }), { outline: OL }), part(merged(crowns), toonMat({ color: '#58B657', bands: [-0.1, 0.3, 0.62], rim: 0.15, rimColor: '#D8FFB0' }), { outline: { w: 0.03, min: 1.2, max: 4 } }));
  const hedge = []; for (const s of [-1, 1]) for (let i = 0; i < 13; i++) hedge.push(placed(new THREE.IcosahedronGeometry(0.85, 1), { p: [s * (7.4 + i * 1.9), 0.55, Y.face + 1.0], s: [1.25, 0.9, 0.9], r: [i, i * 2, 0] }));
  scene.add(part(merged(hedge), toonMat({ color: '#3E9A4E', bands: [-0.1, 0.3, 0.62] }), { outline: OL }));
  const pole = part(cyl(0.05, 0.06, 9, 8), toonMat({ color: '#D9DCE4' }), { outline: OLT }); pole.position.set(8.5, 4.5, -3.5); scene.add(pole);
  const flagT = canvasTex(256, 160, (g, w, h) => { g.fillStyle = NAVY; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.fillRect(0, h * 0.78, w, h * 0.1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '92px Graduate'; g.fillText('HH', w / 2, h * 0.42); });
  const fg = new THREE.PlaneGeometry(1.9, 1.15, 12, 1), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, 0.09 * Math.sin(fp.getX(i) * 3.4)); fg.computeVertexNormals();
  const flag = new THREE.Mesh(fg, toonMat({ map: flagT, bands: [-0.6, 0, 0.8] })); flag.material.side = THREE.DoubleSide; flag.position.set(9.5, 8.3, -3.5); scene.add(flag);
  const signT = canvasTex(1024, 384, (g, w, h) => { g.fillStyle = NAVY; g.fillRect(0, 0, w, h); g.strokeStyle = GOLD; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.font = '112px Graduate'; g.fillText('HARBOR HILL', w / 2, 132); g.fillStyle = GOLD; g.font = '76px Bebas'; g.fillText('HIGH SCHOOL  ·  HOME OF THE GULLS', w / 2, 262); });
  const sign = part(new THREE.BoxGeometry(4.4, 1.65, 0.3), [stone, stone, stone, stone, toonMat({ map: signT, bands: [-0.5, 0.1, 0.9] }), toonMat({ color: NAVY })], { outline: OL }); sign.position.set(-10.5, 1.3, 6.5); sign.rotation.y = 0.22; scene.add(sign);
  const base = part(box(4.9, 0.5, 0.6), toonMat({ color: '#C96C47' }), { outline: OL }); base.position.set(-10.5, 0.25, 6.5); base.rotation.y = 0.22; scene.add(base);
  const bench = [], benchSeats = [];
  for (const s of [-1, 1]) for (const z of [-3, 2.5, 8]) { bench.push(placed(rbox(0.5, 0.06, 1.9, 0.02), { p: [s * 5.9, 0.44, z] }), placed(rbox(0.07, 0.5, 1.9, 0.02), { p: [s * 6.17, 0.7, z] }), placed(box(0.4, 0.42, 0.08), { p: [s * 5.9, 0.21, z - 0.8] }), placed(box(0.4, 0.42, 0.08), { p: [s * 5.9, 0.21, z + 0.8] })); for (const dz of [-0.55, 0.05, 0.6]) benchSeats.push({ x: s * 5.86, y: 0.47, z: z + dz, rot: -s * Math.PI / 2, sit: 1 }); }
  scene.add(part(merged(bench), toonMat({ color: '#3B7DD8' }), { outline: OL }));
  const buses = [[-15, 0], [-3.5, 0], [19, Math.PI]].map(([x, ry]) => { const b = makeBus(); b.position.set(x, 0, 17.4); b.rotation.y = ry; scene.add(b); return b; });
  // people: a stream to the doors, passers-by on the sidewalk, groups on the lawn and the walk, some on the benches
  const pr = srand(52), list = [];
  for (let i = 0; i < 30; i++) list.push({ x: rr(pr, -3.6, 3.6), z: 1.6, rot: Math.PI + rr(pr, -0.05, 0.05), walk: rr(pr, 1.0, 1.5), range: 23, ground: yardGround, pack: i % 5 !== 0 });
  for (let i = 0; i < 16; i++) { const d = i % 2 ? 1 : -1; list.push({ x: 0, z: rr(pr, 11, 13.6), rot: d * Math.PI / 2, walk: rr(pr, 1.0, 1.5), range: 90, pack: i % 3 !== 0 }); }
  for (let gI = 0; gI < 26; gI++) {
    let cx, cz; do { cx = rr(pr, -26, 26); cz = rr(pr, -6, 9.5); } while (Math.abs(cx) < 7.2 || (Math.abs(cx + 10.5) < 3.5 && Math.abs(cz - 6.5) < 2));
    const k = 2 + Math.floor(pr() * 3), a0 = pr() * TAU; for (let j = 0; j < k; j++) { const a = a0 + j * TAU / k; list.push({ x: cx + Math.sin(a) * 0.55, z: cz + Math.cos(a) * 0.55, rot: a + Math.PI + rr(pr, -0.3, 0.3), pack: (gI + j) % 3 !== 0 }); }
  }
  benchSeats.forEach((s, i) => { if (i % 9 !== 4 && pr() < 0.75) list.push(s); });
  const crowd = makeCrowd(list.length, { seed: 33, shadow: true, rim: 0.22 }); scene.add(crowd.group); crowd.layout(list);
  return {
    scene, keyDir: kd, focus: sun.focus, sun, crowd, buses, benchSeats, people: list,
    update(t, camera, { crowd: co = {} } = {}) { crowd.update(t, co); },
  };
}

// ================================================================ hallway ===================================================
// A corridor along Z between two rows of lockers: class doors, lamps in the ceiling, glass doors to the yard at the -Z end.
// The key light comes from +Z and -X, so the lockers on the +X wall are the lit ones and cameras look toward -Z. Walkers keep
// to x < -0.5: the +X half of the floor is free for a scene and its camera. hall.jam(k): the door of the locker that sticks, 0 shut ..
// 1 open; update(..., { empty: true }): nobody in it.
export const HALL = { X: 2.3, Z: 17, H: 3.3, face: 1.88, lockH: 1.84, lockW: 0.3, jamZ: 1.15 };
const lockerTex = () => canvasTex(128, 768, (g, w, h) => {      // one door: vents, a number plate, the handle on its right
  g.fillStyle = '#4682C8'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, w, 12); g.fillRect(0, 0, 8, h); g.fillStyle = 'rgba(10,20,50,0.2)'; g.fillRect(0, h - 14, w, 14); g.fillRect(w - 8, 0, 8, h);
  g.strokeStyle = '#2F5F9E'; g.lineWidth = 6; g.strokeRect(11, 11, w - 22, h - 22);
  g.fillStyle = '#284F87'; for (let i = 0; i < 5; i++) g.fillRect(30, 64 + i * 22, w - 60, 10); for (let i = 0; i < 4; i++) g.fillRect(30, h - 142 + i * 22, w - 60, 10);
  g.fillStyle = '#EEF1F5'; g.fillRect(40, 196, 48, 24); g.fillStyle = '#284F87'; g.fillRect(48, 205, 32, 6);
  g.fillStyle = '#D5DAE2'; g.fillRect(w - 38, 330, 18, 76); g.fillStyle = '#7E8798'; g.fillRect(w - 33, 356, 8, 26);
});
export function makeHall() {
  const scene = new THREE.Scene(), C = HALL; scene.background = new THREE.Color('#EAF2FB');
  const sun = daylight(scene, { dir: [-0.42, 0.72, 0.55], key: 1.9, size: 9, far: 44, ...GOLDEN, hemi: 1.0 }), kd = sun.keyDir; scene.fog = new THREE.FogExp2(HAZE, 0.024);
  const floorT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#E4D9C2'; g.fillRect(0, 0, w, h); const r = srand(14);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(110,90,60,0.07)'; g.fillRect(i * 64, j * 64, 64, 64); }
    g.fillStyle = NAVY; g.fillRect(w / 2 - 20, 0, 40, h); g.fillStyle = GOLD; g.fillRect(w / 2 - 28, 0, 8, h); g.fillRect(w / 2 + 20, 0, 8, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,40,${rr(r, 0.04, 0.12)})`; g.fillRect(r() * w, r() * h, 3, 3); }
  }, { repeat: [1, 8] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * C.X, 2 * C.Z), toonMat({ map: floorT, bands: [-0.4, 0.15, 0.8] })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wS = canvasTex(2176, 211, (g, w, h) => { g.fillStyle = '#F6EBCF'; g.fillRect(0, 0, w, h); const r = srand(88); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(120,96,60,${rr(r, 0.012, 0.03)})`; g.fillRect(r() * w, r() * h, rr(r, 80, 400), rr(r, 20, 90)); } g.fillStyle = NAVY; g.fillRect(0, 0, w, 20); g.fillStyle = GOLD; g.fillRect(0, 20, w, 5); });
  const wE = canvasTex(589, 422, (g, w, h) => { g.fillStyle = '#F6EBCF'; g.fillRect(0, 0, w, h); g.fillStyle = NAVY; g.fillRect(0, 0, w, 40); g.fillStyle = GOLD; g.fillRect(0, 40, w, 10); });
  scene.add(wallPlane(2 * C.Z, C.H, wS, { pos: [-C.X, C.H / 2, 0], ry: Math.PI / 2 }), wallPlane(2 * C.Z, C.H, wS, { pos: [C.X, C.H / 2, 0], ry: -Math.PI / 2 }), wallPlane(2 * C.X, C.H, wE, { pos: [0, C.H / 2, -C.Z] }), wallPlane(2 * C.X, C.H, wE, { pos: [0, C.H / 2, C.Z], ry: Math.PI }));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * C.X, 2 * C.Z), toonMat({ color: '#FBF7EE' })); ceil.rotation.x = Math.PI / 2; ceil.position.y = C.H; scene.add(ceil);
  // lamps let into the ceiling, and their light on the floor
  const lampG = [], glow = [];
  for (let z = -C.Z + 1.8; z < C.Z; z += 3.2) { lampG.push(placed(box(1.3, 0.08, 0.5), { p: [0, C.H - 0.03, z] })); glow.push([[-0.8, z - 0.5], [0.8, z - 0.5], [0.8, z + 0.5], [-0.8, z + 0.5]]); }
  scene.add(new THREE.Mesh(merged(lampG), new THREE.MeshBasicMaterial({ color: hdr('#FFF8E6', 1.12), fog: false })), sunPatches(glow, 0.004, 0.1, '#FFF4DC'));
  // the doors to the yard at the far end: glass, and daylight on the floor in front of them
  const exitF = part(box(2.56, 2.5, 0.16), toonMat({ color: '#56627E' }), { outline: OL }); exitF.position.set(0, 1.25, -C.Z + 0.02); scene.add(exitF);
  const glassM = new THREE.MeshBasicMaterial({ map: paneTex(1, 3), color: hdr('#FFE7C0', 2.4), fog: false }), windows = [];
  for (const sx of [-1, 1]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.16), glassM); gl.position.set(sx * 0.6, 1.2, -C.Z + 0.13); scene.add(gl); windows.push(win([sx * 0.6, 1.2, -C.Z + 0.13], [0.54, 0, 0], [0, 1.08, 0], 1, 3)); }
  const wet = makeWetGround({ y: 0.002, rect: [-C.X, C.X, -C.Z, C.Z], puddles: [] }); scene.add(wet.mesh);      // polished floor
  const exitT = canvasTex(160, 64, (g, w, h) => { g.fillStyle = '#2E9B57'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '52px Anton'; g.fillText('EXIT', w / 2, h / 2 + 3); });
  const exitS = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.24), new THREE.MeshBasicMaterial({ map: exitT, color: hdr('#FFFFFF', 1.05), fog: false })); exitS.position.set(0, 2.78, -C.Z + 0.03); scene.add(exitS);
  scene.add(sunPatches([[[-1.1, -C.Z + 0.2], [1.1, -C.Z + 0.2], [1.7, -C.Z + 4.6], [-1.7, -C.Z + 4.6]]], 0.006, 0.26));
  // lockers: one long carcass along each stretch of wall, and a door every 30 cm that stands proud of it (its back is inside the
  // carcass, so no two faces share a plane)
  const lockM = toonMat({ map: lockerTex(), bands: [-0.35, 0.15, 0.8] }), dw = C.lockW - 0.012, dh = C.lockH - 0.06, doorY = 0.11 + dh / 2;
  const rows = [[-1, -15.4, -3.2], [-1, -1.9, 11.8], [-1, 13.1, 15.4], [1, -15.4, -7.2], [1, -5.9, 8.8], [1, 10.1, 15.4]], doors = [], cars = [];
  let jamAt = null;
  for (const [sd, z0, z1] of rows) {
    const n = Math.round((z1 - z0) / C.lockW);
    cars.push(placed(box(C.X - C.face + 0.04, C.lockH + 0.08, z1 - z0), { p: [sd * ((C.X + C.face) / 2 + 0.02), (C.lockH + 0.08) / 2, (z0 + z1) / 2] }));
    for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / n; if (sd === 1 && jamAt === null && Math.abs(z - C.jamZ) < C.lockW / 2) { jamAt = z; continue; } doors.push(placed(box(0.04, dh, dw), { p: [sd * (C.face - 0.008), doorY, z] })); }
  }
  scene.add(part(merged(cars), toonMat({ color: '#2B5488' }), { outline: OL }), part(merged(doors), lockM, { outline: OLT }));
  // the one that sticks: its own door, hinged at its far edge, and what is behind it
  const inT = canvasTex(128, 768, (g, w, h) => { g.fillStyle = '#161C2A'; g.fillRect(0, 0, w, h); g.fillStyle = '#2A3246'; g.fillRect(0, 170, w, 12); g.fillRect(0, 470, w, 12); const cs = ['#E8533A', '#F2C230', '#3E8A4E', '#8A5BD0', '#2FB6B0']; for (let i = 0; i < 5; i++) { const hg = 150 + (i % 2) * 22; g.fillStyle = cs[i]; g.fillRect(14 + i * 21, 470 - hg, 17, hg); } g.fillStyle = '#F1EDE2'; g.fillRect(30, 60, 62, 78); g.fillStyle = '#C96F4A'; g.fillRect(18, 560, 92, 150); });
  const inside = part(box(0.02, dh - 0.03, dw - 0.02), toonMat({ map: inT, bands: [-0.5, 0.1, 0.9] }), { outline: false, shadow: false }); inside.position.set(C.face - 0.004, doorY, jamAt); scene.add(inside);
  const jamP = new THREE.Group(), jamD = part(box(0.04, dh, dw), lockM, { outline: OLT }); jamP.position.set(C.face - 0.008, doorY, jamAt - dw / 2); jamD.position.set(0, 0, dw / 2); jamP.add(jamD); scene.add(jamP);
  // class doors in the gaps between the lockers
  const paneM = new THREE.MeshBasicMaterial({ map: paneTex(1, 2), color: hdr('#FFFFFF', 1.1), fog: false }), dG = [], fG = [];
  for (const [sd, z] of [[-1, -2.55], [-1, 12.45], [1, -6.55], [1, 9.45]]) {
    dG.push(placed(box(0.1, 2.1, 0.96), { p: [sd * (C.X - 0.01), 1.05, z] })); fG.push(placed(box(0.14, 2.24, 1.14), { p: [sd * (C.X + 0.02), 1.12, z] }));
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.62), paneM); w.position.set(sd * (C.X - 0.075), 1.52, z + sd * 0.2); w.rotation.y = -sd * Math.PI / 2; scene.add(w);
  }
  scene.add(part(merged(dG), toonMat({ color: '#C08A4E' }), { outline: OL }), part(merged(fG), toonMat({ color: '#8A5E34' }), { outline: OL }));
  // posters above the lockers
  const poster = (w, h, draw, sd, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat({ map: canvasTex(Math.round(w * 300), Math.round(h * 300), draw), bands: [-0.5, 0.1, 0.9] })); m.position.set(sd * (C.X - 0.02), 2.5, z); m.rotation.y = -sd * Math.PI / 2; scene.add(m); };
  const words = (g, w, lines, y0, font, lh, color) => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; lines.forEach((s, i) => g.fillText(s, w / 2, y0 + i * lh)); };
  poster(0.95, 1.0, (g, w, h) => { g.fillStyle = '#E8533A'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); words(g, w, ['WING', 'NIGHT'], 84, '100px Anton', 100, '#FFFFFF'); words(g, w, ['fridays at 6', 'bring a friend'], 232, '38px Caveat', 36, '#FFE9A8'); }, 1, -1.3);
  poster(1.3, 0.9, (g, w, h) => { g.fillStyle = NAVY; g.fillRect(0, 0, w, h); words(g, w, ['PEP RALLY'], 100, '84px Anton', 0, GOLD); words(g, w, ['THURSDAY  IN THE GYM'], 196, '42px Bebas', 0, '#FFFFFF'); }, 1, 3.4);
  poster(1.2, 0.8, (g, w, h) => { g.fillStyle = GOLD; g.fillRect(0, 0, w, h); words(g, w, ['GO GULLS'], 124, '96px Anton', 0, NAVY); }, 1, -4.6);
  poster(0.9, 1.0, (g, w, h) => { g.fillStyle = '#F7C7D9'; g.fillRect(0, 0, w, h); words(g, w, ['SPRING', 'DANCE'], 86, '84px Anton', 88, '#8A2F5B'); words(g, w, ['tickets at lunch'], 244, '38px Caveat', 0, '#8A2F5B'); }, -1, 0.9);
  // people: a lane of walkers each way on the -X side of the floor (one speed to a lane, so nobody walks through anybody),
  // others at their lockers
  const pr = srand(77), list = [];
  for (const [x, rot, v, m] of [[-1.15, Math.PI, 1.15, 6], [-0.72, 0, 1.3, 6]]) for (let j = 0; j < m; j++) list.push({ x, z: 0, rot, walk: v, range: 2 * C.Z - 3, ph: (j + rr(pr, 0.1, 0.6)) / m, pack: (j + m) % 3 !== 0 });
  for (let i = 0; i < 12; i++) { const z = -14.2 + i * 2.4 + rr(pr, -0.4, 0.4); if (Math.abs(z + 2.55) < 0.9 || Math.abs(z - 12.45) < 0.9) continue; list.push({ x: -1.52, z, rot: -Math.PI / 2 + rr(pr, -0.6, 0.6), pack: false }); }
  for (const z of [-13.6, -11.4, -9.2, 6.1, 11.7, 13.5]) list.push({ x: 1.44, z: z + rr(pr, -0.3, 0.3), rot: Math.PI / 2 + rr(pr, -0.6, 0.6), pack: pr() < 0.5 });
  const crowd = makeCrowd(list.length, { seed: 61, shadow: true, rim: 0.12 }); scene.add(crowd.group); crowd.layout(list);
  return {
    scene, keyDir: kd, focus: sun.focus, sun, crowd, people: list, jamAt, windows, shaftDir: V(0.12, 0.3, -1).normalize(),
    jam(k) { jamP.rotation.y = -1.83 * k; },
    update(t, camera, { crowd: co = {}, empty = false, sheen = 0.11 } = {}) { crowd.group.visible = !empty; crowd.update(t, co); wet.update(t, { wet: 0.6, rain: 0, sheen }); },
  };
}
