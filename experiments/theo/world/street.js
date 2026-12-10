// Gull Street, Harbor Hill: the crossroads of the time loop and the front of June's Laundromat. Friday, 4:07 PM, rain.
// The street runs along X. Theo's side (the laundromat) is +Z, the bus stop is on the far side (-Z).
// The van drives in the far lane towards -X. Cool grey daylight, warm lamps, neon and headlights.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { tube, bez, lathe, rbox, box, cyl, placed, merged } from '../engine/geo.js';
import { canvasTex, srand, rr, pick, lerp, clamp, TAU, DEG, noise1 } from '../engine/util.js';
import { Rain, makeWetGround } from './weather.js';
import { paint, label, wall, win, townFront } from './facades.js';

export const ST = {
  CURB: 0.15, ROAD: 3.7, FACADE: 6.7,
  theo: [-0.6, 0.15, 5.5], mia: [-1.9, 0.15, 5.95], dev: [24.3, 0, -2.3], brick: [25.95, 0.15, -4.3],
  cross: [22.6, 25.6], vanZ: -1.85, hydrant: [3.3, 0.15, 4.3], awning: [-4.3, 4.3, 5.15, 6.7, 3.05], shelter: [27.0, 31.0],
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ORANGE = '#F28A1E';
const FLAT = [-1, -1, 1];        // ground and walls take light pools from lamps without a shading step

function glowTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });
}
let _glow = null;
export function glow(color, size, k = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow || (_glow = glowTex()), color: new THREE.Color(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.set(size, size, 1); s.renderOrder = 6; return s;
}
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);

// ---- sky and the far town -----------------------------------------------------------------------------------------------
function skyTex(night) {
  return canvasTex(4096, 1024, (g, w, h) => {
    const top = night ? '#141A2C' : '#4F5A74', hor = night ? '#39425A' : '#A3AEC1', H0 = h * 0.786;
    const gr = g.createLinearGradient(0, 0, 0, H0); gr.addColorStop(0, top); gr.addColorStop(0.75, night ? '#2A3248' : '#8C97AC'); gr.addColorStop(1, hor);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = srand(5);
    // heavy cloud bellies
    for (let i = 0; i < 150; i++) { const y = Math.pow(r(), 1.5) * H0 * 0.86; g.fillStyle = night ? `rgba(10,13,24,${rr(r, 0.05, 0.14)})` : `rgba(52,60,82,${rr(r, 0.05, 0.14)})`; g.beginPath(); g.ellipse(r() * w, y, rr(r, 120, 520), rr(r, 18, 70), 0, 0, TAU); g.fill(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = night ? 'rgba(80,92,124,0.06)' : 'rgba(214,222,236,0.08)'; g.beginPath(); g.ellipse(r() * w, rr(r, 0.35, 0.9) * H0, rr(r, 100, 420), rr(r, 10, 34), 0, 0, TAU); g.fill(); }
    // far rain shafts
    g.strokeStyle = night ? 'rgba(90,100,130,0.05)' : 'rgba(70,80,104,0.07)'; g.lineWidth = 26;
    for (let i = 0; i < 46; i++) { const x = r() * w; g.beginPath(); g.moveTo(x, H0 * rr(r, 0.3, 0.6)); g.lineTo(x - 70, H0); g.stroke(); }
    const X = u => u * w;
    // far hill with the lighthouse (towards +X, u = 0.25), the port cranes (towards -X, u = 0.75)
    const hill = (u0, u1, hh, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(u0), H0 + 2); for (let i = 0; i <= 60; i++) { const k = i / 60; g.lineTo(X(lerp(u0, u1, k)), H0 - hh * Math.pow(Math.sin(k * Math.PI), 1.4) * (1 + 0.08 * Math.sin(k * 23))); } g.lineTo(X(u1), H0 + 2); g.fill(); };
    const far = night ? '#2B3349' : '#8B96AB', mid = night ? '#222A3E' : '#77839A', nearC = night ? '#1A2134' : '#657188';
    hill(0.12, 0.42, 120, far); hill(0.55, 0.95, 70, far); hill(-0.1, 0.2, 60, far); hill(0.9, 1.2, 60, far);
    // lighthouse
    g.fillStyle = mid; const lx = X(0.262), ly = H0 - 118;
    g.beginPath(); g.moveTo(lx - 9, ly); g.lineTo(lx - 6, ly - 78); g.lineTo(lx + 6, ly - 78); g.lineTo(lx + 9, ly); g.fill(); g.fillRect(lx - 9, ly - 90, 18, 12); g.beginPath(); g.moveTo(lx - 10, ly - 90); g.lineTo(lx, ly - 104); g.lineTo(lx + 10, ly - 90); g.fill();
    g.fillStyle = night ? '#FFE9A8' : '#FFF3C8'; g.fillRect(lx - 6, ly - 88, 12, 8);
    // town roofs in two layers, a few lit windows
    for (const [col, hh, n, lit] of [[mid, 44, 260, 0.25], [nearC, 30, 200, 0.4]]) {
      for (let i = 0; i < n; i++) {
        const x = r() * w, bw = rr(r, 14, 44), bh = rr(r, 0.35, 1) * hh * (1 + 0.8 * Math.exp(-Math.pow((x / w - 0.27) / 0.12, 2)));
        g.fillStyle = col; g.fillRect(x, H0 - bh, bw, bh + 4); if (r() < 0.4) { g.beginPath(); g.moveTo(x - 2, H0 - bh); g.lineTo(x + bw / 2, H0 - bh - rr(r, 5, 14)); g.lineTo(x + bw + 2, H0 - bh); g.fill(); }
        if (r() < lit) { g.fillStyle = 'rgba(255,214,140,0.85)'; g.fillRect(x + rr(r, 2, bw - 6), H0 - bh + rr(r, 3, Math.max(4, bh - 8)), 4, 5); }
      }
    }
    // cranes
    g.strokeStyle = mid; g.lineWidth = 5;
    for (const u of [0.70, 0.735, 0.78]) { const cx = X(u); g.beginPath(); g.moveTo(cx, H0); g.lineTo(cx, H0 - 96); g.lineTo(cx + 74, H0 - 82); g.moveTo(cx, H0 - 96); g.lineTo(cx - 30, H0 - 78); g.moveTo(cx, H0 - 70); g.lineTo(cx + 40, H0 - 86); g.stroke(); }
    g.fillStyle = night ? '#2B3348' : '#8D98AD'; g.fillRect(0, H0, w, h - H0);
  }, { aniso: 4 });
}

function asphaltTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#343946'; g.fillRect(0, 0, w, h);
    const r = srand(11);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(10,10,18,0.14)'; g.fillRect(r() * w, r() * h, rr(r, 1, 3.5), rr(r, 1, 3.5)); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(16,18,28,${rr(r, 0.08, 0.2)})`; g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 30, 110), rr(r, 12, 40), r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(12,12,20,0.5)'; g.lineWidth = 2.2; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rr(r, -34, 34); y += rr(r, 8, 36); g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [1, 1] });
}
function pavingTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#737A8A'; g.fillRect(0, 0, w, h);
    const r = srand(13);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '20,20,34'},${rr(r, 0.02, 0.09)})`; g.fillRect(i * 128, j * 128, 128, 128); }
    g.strokeStyle = 'rgba(24,22,36,0.55)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(10,10,18,0.1)'; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(20,20,30,0.4)'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(r, -26, 26); y += rr(r, -26, 26); g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [1, 1] });
}
// worn road paint: a white bar with chipped edges (alpha)
function paintTex(color) {
  return canvasTex(256, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = color; g.fillRect(0, 3, w, h - 6);
    const r = srand(17); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 150; i++) { g.globalAlpha = rr(r, 0.2, 0.9); g.beginPath(); g.ellipse(r() * w, r() < 0.6 ? pick(r, [3, h - 3]) + rr(r, -3, 3) : r() * h, rr(r, 2, 12), rr(r, 1, 3.5), 0, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  });
}

// ---- June's Laundromat front ---------------------------------------------------------------------------------------------
function laundromatFront() {
  const w = 9, h = 7.6;
  return paint(w, h, 200, (g, ge) => {
    wall(g, w, h, '#B5A68E', { style: 'brick', seed: 3, line: 0.2 });
    // upper floor: Theo's home. One window lit.
    win(g, ge, 1.2, 4.75, 1.45, 1.9, { lit: null, frame: '#E6E0D2', seed: 4, blind: 0.45 });
    win(g, ge, 3.75, 4.75, 1.45, 1.9, { lit: '#FFCF86', frame: '#E6E0D2', seed: 9, glow: 0.9 });
    win(g, ge, 6.3, 4.75, 1.45, 1.9, { lit: null, frame: '#E6E0D2', seed: 6 });
    g.fillStyle = 'rgba(22,18,30,0.85)'; g.fillRect(0, h - 0.52, w, 0.52); g.fillStyle = '#E6E0D2'; g.fillRect(0, h - 0.48, w, 0.44); g.fillStyle = 'rgba(22,18,30,0.25)'; g.fillRect(0, h - 0.48, w, 0.1);
    // ground floor: teal tiles, big window, door
    g.fillStyle = 'rgba(22,18,30,0.9)'; g.fillRect(0, 0, w, 3.95); g.fillStyle = '#2E5560'; g.fillRect(0.03, 0, w - 0.06, 3.9);
    g.strokeStyle = 'rgba(14,26,32,0.55)'; g.lineWidth = 0.014; for (let y = 0.25; y < 3.9; y += 0.25) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0.25; x < w; x += 0.25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 3.9); g.stroke(); }
    const r = srand(8); for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(8,16,22,0.16)'; g.fillRect(Math.floor(r() * 36) * 0.25, Math.floor(r() * 15) * 0.25, 0.25, 0.25); }
    const gr0 = g.createLinearGradient(0, 0, 0, 1.0); gr0.addColorStop(0, 'rgba(10,14,22,0.5)'); gr0.addColorStop(1, 'rgba(10,14,22,0)'); g.fillStyle = gr0; g.fillRect(0, 0, w, 1);
    // the window: x 0.6..6.2, y 0.85..3.0 — a warm room with the row of dryers
    const wx = 0.6, wy = 0.85, ww = 5.6, wh = 2.2;
    g.fillStyle = 'rgba(22,18,30,0.95)'; g.fillRect(wx - 0.14, wy - 0.14, ww + 0.28, wh + 0.28); g.fillStyle = '#E9E2D0'; g.fillRect(wx - 0.1, wy - 0.1, ww + 0.2, wh + 0.2);
    for (const k of [g, ge]) {
      const gr = k.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#E9A75C'); gr.addColorStop(0.5, '#FFD591'); gr.addColorStop(1, '#FFE9B8');
      k.fillStyle = gr; k.fillRect(wx, wy, ww, wh);
      k.fillStyle = 'rgba(150,84,40,0.55)'; k.fillRect(wx, wy, ww, 0.5);                                                // folding counter
      k.fillStyle = 'rgba(120,66,34,0.8)'; k.fillRect(wx, wy + 0.5, ww, 0.05);
      for (let i = 0; i < 7; i++) {   // dryers on the back wall
        const cx = wx + 0.45 + i * 0.78, cy = wy + 1.3;
        k.fillStyle = 'rgba(215,160,95,0.9)'; k.fillRect(cx - 0.34, cy - 0.42, 0.68, 0.9);
        k.strokeStyle = 'rgba(110,60,34,0.9)'; k.lineWidth = 0.05; k.beginPath(); k.arc(cx, cy, 0.24, 0, TAU); k.stroke(); k.fillStyle = 'rgba(120,70,44,0.5)'; k.beginPath(); k.arc(cx, cy, 0.2, 0, TAU); k.fill();
      }
      k.fillStyle = 'rgba(255,246,214,0.95)'; k.fillRect(wx + 0.8, wy + wh - 0.14, 1.6, 0.06); k.fillRect(wx + 3.3, wy + wh - 0.14, 1.6, 0.06);   // tube lamps
    }
    // lettering painted on the glass
    label(g, "June's", wx + ww / 2, wy + 1.52, 0.62, 'Pacifico', 'rgba(255,250,236,0.92)', { stroke: 'rgba(120,60,30,0.5)', lw: 0.035 });
    label(g, 'WASH · DRY · FOLD', wx + ww / 2, wy + 0.95, 0.24, 'Bebas', 'rgba(255,250,236,0.9)', { spacing: 10 });
    label(ge, "June's", wx + ww / 2, wy + 1.52, 0.62, 'Pacifico', 'rgba(255,255,255,0.9)'); label(ge, 'WASH · DRY · FOLD', wx + ww / 2, wy + 0.95, 0.24, 'Bebas', 'rgba(255,255,255,0.9)', { spacing: 10 });
    g.fillStyle = 'rgba(200,215,240,0.13)'; g.beginPath(); g.moveTo(wx, wy + 1.1); g.lineTo(wx + 1.5, wy + wh); g.lineTo(wx + 2.3, wy + wh); g.lineTo(wx, wy + 0.5); g.closePath(); g.fill();
    g.strokeStyle = '#E9E2D0'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(wx + ww * 0.5, wy); g.lineTo(wx + ww * 0.5, wy + wh); g.stroke();
    ge.strokeStyle = '#000'; ge.lineWidth = 0.07; ge.beginPath(); ge.moveTo(wx + ww * 0.5, wy); ge.lineTo(wx + ww * 0.5, wy + wh); ge.stroke();
    // door: x 6.85..8.05
    const dx = 6.85, dw = 1.2;
    g.fillStyle = 'rgba(22,18,30,0.95)'; g.fillRect(dx - 0.1, 0, dw + 0.2, 2.62); g.fillStyle = '#C96A2B'; g.fillRect(dx, 0, dw, 2.55);
    for (const k of [g, ge]) { const gr = k.createLinearGradient(0, 0.3, 0, 2.3); gr.addColorStop(0, '#E9A75C'); gr.addColorStop(1, '#FFE2A8'); k.fillStyle = gr; k.fillRect(dx + 0.16, 0.3, dw - 0.32, 2.05); }
    g.fillStyle = '#F1E6C8'; g.fillRect(dx + 0.3, 1.45, 0.6, 0.3); g.strokeStyle = '#B0392E'; g.lineWidth = 0.02; g.strokeRect(dx + 0.3, 1.45, 0.6, 0.3); label(g, 'OPEN', dx + 0.6, 1.6, 0.2, 'Bebas', '#B0392E');
    g.fillStyle = '#E8D9A8'; g.fillRect(dx + 0.14, 1.0, 0.06, 0.45);
    label(g, '24', 8.55, 3.3, 0.3, 'Bebas', '#E9E2D0'); label(g, 'GULL ST', 8.55, 3.02, 0.13, 'Bebas', '#E9E2D0');
  });
}
function neonTex() {
  return canvasTex(2048, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const tubeText = (txt, x, y, font, col, glowCol, lw) => {
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.shadowColor = glowCol; g.shadowBlur = 46; g.strokeStyle = glowCol; g.lineWidth = lw * 1.9; g.strokeText(txt, x, y); g.strokeText(txt, x, y);
      g.shadowBlur = 12; g.strokeStyle = col; g.lineWidth = lw; g.strokeText(txt, x, y);
      g.shadowBlur = 0; g.strokeStyle = '#FFFFFF'; g.lineWidth = lw * 0.34; g.strokeText(txt, x, y);
    };
    tubeText("June's", w * 0.3, h * 0.47, '330px Pacifico', '#FF8A3C', '#FF5A1E', 13);
    g.letterSpacing = '18px'; tubeText('LAUNDROMAT', w * 0.71, h * 0.55, '200px Bebas', '#BFF3FF', '#39C8F0', 9); g.letterSpacing = '0px';
  });
}
function awningTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#EFE7D6' : ORANGE; g.fillRect(i * w / 20, 0, w / 20 + 1, h); }
    const r = srand(23); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(40,24,20,0.07)'; g.fillRect(r() * w, 0, rr(r, 2, 9), h); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(30,20,24,0.28)'); gr.addColorStop(0.5, 'rgba(30,20,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// ---- the location -------------------------------------------------------------------------------------------------------------
export function makeStreet() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#8D98AD', 0.0105);
  const C = ST.CURB;

  // sky drum with the far town painted on it
  const skyDay = skyTex(false), skyNight = skyTex(true);
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(260, 260, 140, 64, 1, true), new THREE.MeshBasicMaterial({ map: skyDay, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.y = 40; sky.renderOrder = -10; scene.add(sky);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(262, 32), new THREE.MeshBasicMaterial({ color: '#4F5A74', fog: false, side: THREE.DoubleSide })); cap.rotation.x = Math.PI / 2; cap.position.y = 109.5; scene.add(cap);
  const beacon = glow('#FFF0C0', 26, 1.6); beacon.position.set(252, 72, -19); scene.add(beacon);

  // lights
  const hemi = new THREE.HemisphereLight('#B9C6E2', '#4A4E60', 1.5); scene.add(hemi);
  const keyDir = V(0.42, 0.8, -0.42).normalize();
  const key = new THREE.DirectionalLight('#DDE5F5', 1.25); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  scene.add(key, key.target);
  const windowL = new THREE.PointLight('#FFC27E', 1.6, 13, 2); windowL.position.set(1.0, 1.7, 4.9); scene.add(windowL);
  const neonL = new THREE.PointLight('#FF7A3C', 2.2, 10, 2); neonL.position.set(0.9, 4.3, 5.2); scene.add(neonL);
  const shelterL = new THREE.PointLight('#C4DAFF', 6, 9, 2); shelterL.position.set(26.6, 1.8, -5.3); scene.add(shelterL);
  const lampL = [0, 1, 2].map(() => { const l = new THREE.PointLight('#FFC480', 60, 26, 2); scene.add(l); return l; });

  // ---- ground
  // Everything stands at y = 0. The road lies a few millimetres lower, and the layers on it never share a height:
  //   road -4 mm, manhole -2.5 mm, film of water -1 mm, road paint -0.5 mm (drawn after the water: paint stays bright).
  // Nothing dips through the water, because a thing that crosses a mirror gets a gap of light under it. Kerbs and
  // pavement slabs go down past the road, and a slab starts inside its kerb: two faces in one plane fight for every pixel.
  const ROAD_Y = -0.004, MANHOLE_Y = -0.0025, WET_Y = -0.001, PAINT_Y = -0.0005, DOWN = 0.02;
  const X0 = -52, X1 = 116, RL = X1 - X0, RX = (X0 + X1) / 2;
  const asp = asphaltTex(); asp.repeat.set(RL / 4, ST.ROAD * 2 / 4);
  const road = part(new THREE.PlaneGeometry(RL, ST.ROAD * 2), toonMat({ map: asp, bands: FLAT }), { outline: false, shadow: false }); road.rotation.x = -Math.PI / 2; road.position.set(RX, ROAD_Y, 0); scene.add(road);
  const pav = pavingTex();
  for (const s of [1, -1]) {
    const t1 = pav.clone(); t1.needsUpdate = true; t1.repeat.set(RL / 2.4, 2.8 / 2.4);
    const walk = part(new THREE.BoxGeometry(RL, C + DOWN, 2.8), toonMat({ map: t1, bands: FLAT }), { outline: false, shadow: false }); walk.position.set(RX, (C - DOWN) / 2, s * (ST.ROAD + 1.6)); scene.add(walk);
    const curb = part(new THREE.BoxGeometry(RL, C + 0.012 + DOWN, 0.26), toonMat({ color: '#9399A8', bands: FLAT }), { outline: { w: 0.012, min: 1, max: 3 }, shadow: false }); curb.position.set(RX, (C + 0.012 - DOWN) / 2, s * (ST.ROAD + 0.13)); scene.add(curb);
  }
  const far = part(new THREE.PlaneGeometry(700, 700), toonMat({ color: '#4B5160', bands: FLAT }), { outline: false, shadow: false }); far.rotation.x = -Math.PI / 2; far.position.set(RX, -0.03, 0); scene.add(far);
  // road paint
  const white = toonMat({ map: paintTex('#CFD3DA'), transparent: true, depthWrite: false, bands: FLAT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const yellow = toonMat({ map: paintTex('#C9A23A'), transparent: true, depthWrite: false, bands: FLAT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const strip = (x, z, len, wid, mat, rotY = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), mat); m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, PAINT_Y, z); m.receiveShadow = true; m.renderOrder = 3; scene.add(m); return m; };
  for (const [a, b] of [[X0, ST.cross[0] - 1.6], [ST.cross[1] + 1.6, X1]]) for (const z of [-0.11, 0.11]) { for (let x = a; x < b; x += 6) strip(Math.min(x + 3, (x + Math.min(x + 6, b)) / 2), z, Math.min(6, b - x), 0.11, yellow); }
  for (let k = 0; k < 8; k++) strip((ST.cross[0] + ST.cross[1]) / 2, -3.22 + k * 0.92, 3.0, 0.5, white);
  strip(ST.cross[0] - 1.1, 1.85, 0.4, 3.5, white, 0); strip(ST.cross[1] + 1.1, -1.85, 0.4, 3.5, white, 0);
  // manhole and a drain
  const mh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), toonMat({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2A2E3A'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill(); g.strokeStyle = '#11131C'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke(); g.lineWidth = 5; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(128 + i * 24, 30); g.lineTo(128 + i * 24, 226); g.moveTo(30, 128 + i * 24); g.lineTo(226, 128 + i * 24); g.stroke(); } g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill(); }), transparent: true, depthWrite: false, bands: FLAT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mh.rotation.x = -Math.PI / 2; mh.position.set(18.5, MANHOLE_Y, 1.2); scene.add(mh);

  // wet layer with puddles (the one by the crossing is in the story: the van's wheel goes through it)
  const wet = makeWetGround({ y: WET_Y, rect: [-34, 76, -ST.ROAD - 0.06, ST.ROAD + 0.06], puddles: [[23.2, -0.9, 0.95, 0.55, 0.3], [-2, 3.3, 2.4, 0.33], [6.5, 3.32, 1.6, 0.3], [14, -3.3, 2.6, 0.33], [25.5, 3.2, 1.7, 0.4], [31, -3.28, 2.2, 0.36],
    [40, -1.5, 1.3, 0.7, 0.4], [47, -2.3, 1.1, 0.5], [11, 0.8, 0.9, 0.5, -0.3], [0.8, 2.3, 0.85, 0.5, 0.2], [33, 1.6, 1.0, 0.6], [19.6, -2.7, 0.9, 0.42], [-9, -1.2, 1.2, 0.6], [54, 0.9, 1.4, 0.6], [-16, 2.6, 1.6, 0.5], [60, -2.6, 1.8, 0.5]] });
  scene.add(wet.mesh);

  // ---- buildings
  const DEPTH = 10;
  function building(x0, x1, side, h, tex, sideColor) {
    const w = x1 - x0, sm = toonMat({ color: sideColor, bands: FLAT }), fm = toonMat({ map: tex.map, emissiveMap: tex.emissiveMap, emissive: '#FFFFFF', emissiveIntensity: 0.45, bands: FLAT });
    const mats = [sm, sm, sm, sm, side > 0 ? sm : fm, side > 0 ? fm : sm];
    const m = part(new THREE.BoxGeometry(w, h, DEPTH), mats, { outline: { w: 0.03, min: 1.2, max: 3.2 } });
    m.position.set((x0 + x1) / 2, C + h / 2, side * (ST.FACADE + DEPTH / 2)); scene.add(m);
    // parapet and roof clutter give the skyline some teeth
    const r = srand(Math.round(x0 * 7 + side * 3 + 500));
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const k = r(), bx = lerp(x0 + 1, x1 - 1, r()), g = k < 0.4 ? box(rr(r, 0.5, 0.9), rr(r, 0.9, 1.8), rr(r, 0.5, 0.9)) : k < 0.75 ? box(rr(r, 1.2, 2.2), rr(r, 0.7, 1.1), rr(r, 1, 1.6)) : cyl(0.75, 0.75, rr(r, 1.4, 2), 12);
      const c = part(g, toonMat({ color: pick(r, ['#5A6070', '#6E5650', '#4C5564']), bands: FLAT }), { outline: { w: 0.03, min: 1.2, max: 3 } }); g.computeBoundingBox();
      c.position.set(bx, C + h + (g.boundingBox.max.y - g.boundingBox.min.y) / 2, side * (ST.FACADE + rr(r, 1.5, 6))); scene.add(c);
    }
    return m;
  }
  const P = ['#7A4B45', '#8A7A5C', '#4F6B6A', '#6C5A66', '#5E6672', '#946A4E', '#6A7A62', '#B5A68E'], STY = ['brick', 'brick', 'siding', 'plaster', 'brick', 'panel'];
  const NAMES = ['TIDE CYCLES', 'ANCHOR TATTOO', 'GULL STREET BOOKS', 'BAIT & TACKLE', 'SHOE REPAIR', "KIM'S MARKET", 'HARBOR DINER', 'PAWN & LOAN', 'DONUTS', 'BARBER', 'RECORDS', 'HILL HARDWARE', 'FLORIST', 'NAILS', 'VACANT', 'PIZZA', 'FISH MARKET', 'ARCADE'];
  const LITS = ['#FFCB7A', '#FFD9A0', '#E8FFF0', '#FFC0A0', '#CFE6FF'];
  const row = (side, cuts, custom) => {
    const r = srand(side > 0 ? 301 : 402);
    for (let i = 0; i < cuts.length - 1; i++) {
      const x0 = cuts[i], x1 = cuts[i + 1], key = `${x0}`;
      if (custom[key] === null) continue;
      const far = x0 > 62 || x1 < -24, h = rr(r, 7.6, 12.5), wc = pick(r, P);
      const o = custom[key] || { wall: wc, style: pick(r, STY), sign: pick(r, NAMES), signBg: pick(r, ['#27313F', '#5A2E2A', '#1F4A44', '#3A3550', '#2B2B2B']), shopLit: r() < 0.55 ? pick(r, LITS) : null, awning: r() < 0.35 ? pick(r, ['#B8443A', '#2F6F62', '#3B4F8A']) : null, lit: 0.28 };
      const tex = townFront({ w: x1 - x0, h: o.h || h, seed: Math.round(x0 * 13 + side * 7 + 900), px: far ? 46 : 78, ...o });
      building(x0, x1, side, o.h || h, tex, new THREE.Color(o.wall || wc).multiplyScalar(0.72));
    }
  };
  row(1, [-50, -40, -30, -21.5, -12.5, -4.5, 4.5, 12.6, 21.4, 27.2, 37, 46.5, 55, 66, 77, 89, 101, 114],
    { '-4.5': null, '21.4': null, '4.5': { wall: '#C9C5BA', style: 'panel', sign: 'HILLSIDE PHARMACY', signBg: '#1F5A46', shopLit: '#DFFFF0', lit: 0.2, h: 9.2 }, '12.6': { wall: '#7A4B45', style: 'brick', sign: "KIM'S MARKET", signBg: '#5A2E2A', shopLit: '#FFD27A', awning: '#B8443A', lit: 0.3, h: 11 } });
  row(-1, [-50, -38, -28, -18, -8.5, 1, 11, 21.6, 34.5, 44, 54, 65, 76, 88, 100, 114],
    { '21.6': { wall: '#6E4A44', style: 'brick', sign: '', shopLit: null, lit: 0.12, h: 9.6 }, '1': { wall: '#4F6B6A', style: 'siding', sign: 'HARBOR DINER', signBg: '#7A2E2A', shopLit: '#FFCB7A', awning: '#B8443A', lit: 0.3, h: 8.4 }, '11': { wall: '#8A7A5C', style: 'brick', sign: 'GULL STREET BOOKS', signBg: '#27313F', shopLit: '#FFD9A0', lit: 0.3, h: 11.2 } });

  // ---- June's Laundromat
  const lf = laundromatFront();
  const june = building(-4.5, 4.5, 1, 7.6, lf, '#8A7F6E');
  const juneMat = june.material[5]; juneMat.emissiveIntensity = 0.6;
  // sign board with neon
  const board = part(rbox(5.6, 1.35, 0.16, 0.05), toonMat({ color: '#1E3A44', bands: FLAT }), { outline: { w: 0.02, min: 1.2, max: 3 } }); board.position.set(0.9, C + 4.42, ST.FACADE - 0.1); scene.add(board);
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex(), transparent: true, depthWrite: false, color: hdr('#FFFFFF', 1.7), fog: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.375), neonMat); neon.position.set(0.9, C + 4.42, ST.FACADE - 0.2); neon.rotation.y = Math.PI; neon.renderOrder = 3; scene.add(neon);
  // awning
  const aw = awningTex(), awM = toonMat({ map: aw, bands: FLAT, side: THREE.DoubleSide });
  const top = part(new THREE.BoxGeometry(8.7, 0.05, 1.68), awM, { outline: { w: 0.018, min: 1.2, max: 3 } }); top.rotation.x = 0.36; top.position.set(0, C + 3.07, 5.92); scene.add(top);
  const val = part(new THREE.BoxGeometry(8.7, 0.32, 0.04), awM, { outline: { w: 0.018, min: 1.2, max: 3 } }); val.position.set(0, C + 2.63, 5.13); scene.add(val);
  for (const x of [-4.2, 4.2]) { const arm = part(tube([V(x, C + 2.5, ST.FACADE - 0.05), V(x, C + 2.78, 5.2)], 0.022, { seg: 6 }), toonMat({ color: '#2B2E38' }), { outline: false }); scene.add(arm); }
  // hydrant, sandwich board, mat
  const hyd = part(merged([lathe([[0.001, 0], [0.15, 0], [0.15, 0.06], [0.105, 0.08], [0.105, 0.5], [0.13, 0.52], [0.13, 0.58], [0.09, 0.66], [0.04, 0.72], [0.001, 0.72]], { seg: 16 }),
    placed(cyl(0.05, 0.05, 0.36, 10), { p: [0, 0.4, 0], r: [0, 0, Math.PI / 2] }), placed(cyl(0.06, 0.06, 0.12, 10), { p: [0, 0.36, 0.12], r: [Math.PI / 2, 0, 0] })]), toonMat({ color: '#C7382E', rim: 0.2 }), { outline: { w: 0.012, min: 1.2, max: 3.6 } });
  hyd.position.set(...ST.hydrant); scene.add(hyd);
  const sbT = canvasTex(512, 768, (g, w, h) => { g.fillStyle = '#23262E'; g.fillRect(0, 0, w, h); g.strokeStyle = '#C8A46A'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22); g.textAlign = 'center'; g.fillStyle = '#F4EBD6'; g.font = '700 120px Caveat'; g.fillText('WASH', w / 2, 190); g.fillText('& FOLD', w / 2, 300); g.fillStyle = ORANGE; g.font = '700 170px Caveat'; g.fillText('$1/lb', w / 2, 480); g.fillStyle = '#F4EBD6'; g.font = '700 74px Caveat'; g.fillText('ask June!', w / 2, 620); });
  const sb = part(new THREE.BoxGeometry(0.62, 0.95, 0.04), [0, 1, 2, 3, 4, 5].map(i => toonMat(i === 5 || i === 4 ? { map: sbT, bands: FLAT } : { color: '#C8A46A', bands: FLAT })), { outline: { w: 0.012, min: 1.2, max: 3 } });
  sb.position.set(-3.55, C + 0.47, 4.75); sb.rotation.x = 0.2; scene.add(sb);
  const mat = part(new THREE.BoxGeometry(1.3, 0.02, 0.7), toonMat({ color: '#5A3A30', bands: FLAT }), { outline: false }); mat.position.set(-2.95, C + 0.01, 6.3); scene.add(mat);

  // ---- street lamps (glow everywhere, real light only at the three nearest to the action)
  const lamps = [];
  const poleM = toonMat({ color: '#3A3F4C', rim: 0.25, rimColor: '#C9D6F0' });
  const lamp = (x, side) => {
    const z = side * 4.15, hz = side * 2.5, g = merged([tube([V(0, 0, 0), V(0, 3.2, 0), V(0, 5.9, 0), V(0, 6.5, -side * 0.5), V(0, 6.62, -side * 1.65)], [0.11, 0.085, 0.07, 0.06, 0.05], { seg: 8 }), placed(box(0.34, 0.12, 0.7), { p: [0, 6.56, -side * 1.75] }), placed(cyl(0.16, 0.2, 0.5, 10), { p: [0, 0.25, 0] })]);
    const m = part(g, poleM, { outline: { w: 0.02, min: 1.2, max: 3 } }); m.position.set(x, C, z); scene.add(m);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.56), new THREE.MeshBasicMaterial({ color: hdr('#FFD9A0', 2.4), fog: false })); bulb.position.set(x, C + 6.49, hz); scene.add(bulb);
    const gl = glow('#FFB866', 2.6, 0.5); gl.position.set(x, C + 6.45, hz); scene.add(gl);
    lamps.push({ x, z: hz, y: C + 6.3, gl, bulb });
  };
  for (const x of [-36, -14, 8, 30, 52, 74, 96]) lamp(x, 1);
  for (const x of [-25, -3, 19, 41, 63, 85, 107]) lamp(x, -1);

  // utility poles and wires on the far side
  const wood = toonMat({ color: '#4A3E3A', bands: FLAT });
  const wireM = new THREE.MeshBasicMaterial({ color: '#1C1E28' });
  const polesX = [-40, -18, 6, 34.8, 58, 82, 106];
  for (const x of polesX) {
    const g = merged([placed(cyl(0.09, 0.12, 8.6, 8), { p: [0, 4.3, 0] }), placed(box(0.1, 0.1, 1.9), { p: [0, 7.9, 0] }), placed(box(0.1, 0.1, 1.3), { p: [0, 7.3, 0] }), placed(cyl(0.2, 0.2, 0.55, 10), { p: [0.24, 6.6, 0] })]);
    const m = part(g, wood, { outline: { w: 0.02, min: 1.2, max: 3 } }); m.position.set(x, C, -6.35); scene.add(m);
  }
  for (let i = 0; i < polesX.length - 1; i++) for (const [dz, y] of [[-0.85, 7.98], [0, 7.98], [0.85, 7.98], [-0.55, 7.38], [0.55, 7.38]]) {
    const a = V(polesX[i], C + y, -6.35 + dz), b = V(polesX[i + 1], C + y, -6.35 + dz), mid = a.clone().lerp(b, 0.5); mid.y -= 0.55 + 0.1 * Math.abs(dz);
    scene.add(new THREE.Mesh(tube(bez(a, mid, b, 12), 0.012, { seg: 4, cap: [false, false] }), wireM));
  }

  // traffic signals at the crossing: green for cars, a raised hand for people (the driver has the light: line 110 of episode 1)
  const sigT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#0D0E14'; g.fillRect(0, 0, w, h); g.fillStyle = '#FF6A3A'; g.beginPath(); g.roundRect(84, 116, 92, 100, 22); g.fill(); [[86, 58], [109, 40], [132, 44], [155, 62]].forEach(([x, y]) => { g.beginPath(); g.roundRect(x, y, 19, 84, 9); g.fill(); }); g.save(); g.translate(92, 176); g.rotate(-0.9); g.beginPath(); g.roundRect(-12, -62, 22, 70, 10); g.fill(); g.restore(); });
  const signal = (x, z, face) => {
    const grp = new THREE.Group(); grp.position.set(x, C, z); scene.add(grp);
    grp.add(part(merged([placed(cyl(0.07, 0.09, 3.9, 8), { p: [0, 1.95, 0] }), placed(rbox(0.34, 1.0, 0.3, 0.05), { p: [face * 0.02, 3.5, 0] }), placed(rbox(0.36, 0.4, 0.16, 0.03), { p: [0, 2.45, -Math.sign(z) * 0.14] })]), toonMat({ color: '#2B2E38', rim: 0.2 }), { outline: { w: 0.016, min: 1.2, max: 3 } }));
    [['#3A1512', 1], ['#3A2E12', 1], ['#35E07A', 2.4]].forEach(([c, k], i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), new THREE.MeshBasicMaterial({ color: hdr(c, k), fog: false })); d.position.set(face * 0.175, 3.82 - i * 0.32, 0); d.rotation.y = face * Math.PI / 2; grp.add(d); });
    const g1 = glow('#35E07A', 1.2, 0.6); g1.position.set(face * 0.3, 3.18, 0); grp.add(g1);
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: sigT, color: hdr('#FFFFFF', 1.7), fog: false })); walk.position.set(0, 2.45, -Math.sign(z) * 0.225); walk.rotation.y = z > 0 ? Math.PI : 0; grp.add(walk);
    return grp;
  };
  signal(22.0, -4.05, 1); signal(26.2, 4.05, -1);

  // bus shelter with a lit poster panel (the light behind Brick)
  {
    const [a, b] = ST.shelter, metal = toonMat({ color: '#2E3340', rim: 0.25, rimColor: '#C9D6F0' }), zf = -4.55, zb = -6.25;
    const frame = merged([placed(box(0.09, 2.5, 0.09), { p: [a, 1.25, zb] }), placed(box(0.09, 2.5, 0.09), { p: [b, 1.25, zb] }), placed(box(0.09, 2.5, 0.09), { p: [a, 1.25, zf] }), placed(box(0.09, 2.5, 0.09), { p: [b, 1.25, zf] }),
      placed(rbox(b - a + 0.5, 0.12, zf - zb + 0.7, 0.04), { p: [(a + b) / 2, 2.56, (zf + zb) / 2 + 0.1] }), placed(box(2.6, 0.07, 0.42), { p: [(a + b) / 2 + 0.3, 0.5, zb + 0.4] }), placed(box(0.07, 0.5, 0.36), { p: [(a + b) / 2 - 0.8, 0.25, zb + 0.4] }), placed(box(0.07, 0.5, 0.36), { p: [(a + b) / 2 + 1.4, 0.25, zb + 0.4] })]);
    const fm = part(frame, metal, { outline: { w: 0.016, min: 1.2, max: 3 } }); fm.position.y = C; scene.add(fm);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2.1), new THREE.MeshBasicMaterial({ color: '#AFC4E6', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); glass.position.set((a + b) / 2, C + 1.35, zb); scene.add(glass);
    const post = canvasTex(512, 768, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#EAF3FF'); gr.addColorStop(1, '#BCD4F6'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#263C70'; g.fillRect(0, 0, w, 150); g.textAlign = 'center'; g.fillStyle = '#E9B23C'; g.font = '112px Graduate'; g.fillText('PLAYOFFS', w / 2, 112);
      g.fillStyle = '#263C70'; g.font = '150px Graduate'; g.fillText('GULLS', w / 2, 330); g.font = '64px Graduate'; g.fillText('vs. RIVERSIDE', w / 2, 420);
      g.fillStyle = '#C7382E'; g.fillRect(40, 500, w - 80, 120); g.fillStyle = '#fff'; g.font = '92px Graduate'; g.fillText('SATURDAY', w / 2, 594); g.fillStyle = '#263C70'; g.font = '46px Graduate'; g.fillText('HARBOR HILL HIGH · 7 PM', w / 2, 700);
    });
    const pm = new THREE.MeshBasicMaterial({ map: post, color: hdr('#FFFFFF', 0.85), fog: false, side: THREE.DoubleSide });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.85), pm); panel.position.set(a + 0.02, C + 1.35, (zf + zb) / 2); panel.rotation.y = -Math.PI / 2; scene.add(panel);
    const pf = part(box(0.1, 2.0, 1.4), metal, { outline: { w: 0.016, min: 1.2, max: 3 } }); pf.position.set(a + 0.08, C + 1.35, (zf + zb) / 2); scene.add(pf);
    const pg = glow('#CFE2FF', 2.6, 0.2); pg.position.set(a - 0.2, C + 1.4, (zf + zb) / 2); scene.add(pg);
    // bus stop sign
    const st = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2456B8'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 110, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '86px Bebas'; g.fillText('BUS', 128, 126); g.font = '64px Bebas'; g.fillText('12', 128, 190); });
    const sp = part(cyl(0.04, 0.04, 2.9, 8), metal, { outline: { w: 0.014, min: 1.2, max: 3 } }); sp.position.set(b + 0.9, C + 1.45, -4.2); scene.add(sp);
    const sd = part(cyl(0.3, 0.3, 0.03, 24), [toonMat({ color: '#2456B8', bands: FLAT }), toonMat({ map: st, bands: FLAT }), toonMat({ map: st, bands: FLAT })], { outline: { w: 0.014, min: 1.2, max: 3 } }); sd.rotation.set(Math.PI / 2, 0, Math.PI / 2); sd.position.set(b + 0.9, C + 2.75, -4.2); scene.add(sd);
  }
  // pharmacy cross and clock (the time of the save)
  const clockT = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#0B0D12'; g.fillRect(0, 0, w, h); g.fillStyle = '#FF9A3C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '118px Pixel'; g.fillText('4:07', w / 2, h / 2 + 8); });
  {
    const br = part(box(0.9, 1.5, 0.16), toonMat({ color: '#20242E', bands: FLAT }), { outline: { w: 0.016, min: 1.2, max: 3 } }); br.position.set(11.4, C + 4.2, ST.FACADE - 0.6); scene.add(br);
    const crossM = new THREE.MeshBasicMaterial({ color: hdr('#3CFF9A', 1.5), fog: false });
    for (const [w, h] of [[0.6, 0.2], [0.2, 0.6]]) for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), crossM); c.position.set(11.4, C + 4.5, ST.FACADE - 0.6 - s * 0.085); c.rotation.y = s > 0 ? Math.PI : 0; scene.add(c); }
    for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.26), new THREE.MeshBasicMaterial({ map: clockT, color: hdr('#FFFFFF', 1.8), fog: false })); c.position.set(11.4, C + 3.78, ST.FACADE - 0.6 - s * 0.085); c.rotation.y = s > 0 ? Math.PI : 0; scene.add(c); }
    const cg = glow('#3CFF9A', 2.2, 0.5); cg.position.set(11.4, C + 4.5, ST.FACADE - 0.8); scene.add(cg);
  }
  // posters on the wall behind the shelter
  const dance = canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#F2D8E4'; g.fillRect(0, 0, w, h); g.fillStyle = '#C2477E'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 40, w, 40); g.textAlign = 'center'; g.fillStyle = '#7A2456'; g.font = '700 150px Caveat'; g.fillText('SPRING', w / 2, 220); g.fillText('DANCE', w / 2, 360); g.fillStyle = '#2B2B3A'; g.font = '56px Bebas'; g.fillText('FRIDAY · GYM · 8 PM', w / 2, 480); g.font = '700 70px Caveat'; g.fillStyle = '#C2477E'; g.fillText('bring someone!', w / 2, 600); });
  for (const [x, rot] of [[24.2, 0.03], [25.4, -0.04]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.12), toonMat({ map: dance, bands: FLAT })); p.position.set(x, C + 1.75, -ST.FACADE + 0.02); p.rotation.z = rot; scene.add(p); }

  // rain
  const rain = new Rain({ n: 3200 }); scene.add(rain.mesh);

  // ---- per-frame state
  const state = { night: false };
  const loc = {
    scene, keyDir, rain, wet, lamps, neonMat, juneMat, key, hemi, windowL, neonL, shelterL, hydrant: hyd,
    // night: the street of "two weeks earlier", after closing time
    setMood(night) {
      if (state.night === night) return; state.night = night;
      sky.material.map = night ? skyNight : skyDay; sky.material.needsUpdate = true; cap.material.color.set(night ? '#141A2C' : '#4F5A74');
      scene.fog.color.set(night ? '#2B3348' : '#8D98AD'); scene.fog.density = night ? 0.013 : 0.0105;
      hemi.intensity = night ? 0.42 : 1.5; hemi.color.set(night ? '#7F90C0' : '#B9C6E2'); key.intensity = night ? 0.22 : 1.25; key.color.set(night ? '#9FB2E6' : '#DDE5F5');
      windowL.intensity = night ? 9 : 1.6; neonL.intensity = night ? 8 : 2.2; juneMat.emissiveIntensity = night ? 0.85 : 0.6; lampL.forEach(l => { l.intensity = night ? 110 : 60; });
      beacon.material.color.copy(hdr('#FFF0C0', night ? 3 : 1.6));
    },
    // aim the real lights and the shadow map at the part of the street the shot looks at
    focus(x, z = 0) {
      const near = [...lamps].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      lampL.forEach((l, i) => l.position.set(near[i].x, near[i].y, near[i].z));
      key.target.position.set(x, 0, z); key.position.copy(key.target.position).addScaledVector(keyDir, 46); key.target.updateMatrixWorld();
    },
    update(t, camera, { rainAmt = 1, wet: wetK = 1, flicker = true, sheen = 0.12 } = {}) {
      rain.update(t, camera, { amount: rainAmt, dry: ST.awning });
      wet.update(t, { wet: wetK, rain: rainAmt, sheen });
      // the neon buzzes: now and then the "J" dips
      const n = flicker ? (noise1(t * 9, 3) > 0.42 ? 0.72 : 1) * (0.96 + 0.04 * Math.sin(t * 120)) : 1;
      neonMat.color.copy(hdr('#FFFFFF', (state.night ? 2.3 : 1.7) * n));
      beacon.material.opacity = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6), 6);
    },
  };
  loc.focus(10, 0);
  return loc;
}
