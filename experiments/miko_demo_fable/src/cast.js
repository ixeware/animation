// The cast, modelled in code. Theo follows the "simplest and lightest thing in the frame" rule of the reference style:
// a ball of a head with a drawn face, plus what makes him ours: shaggy black hair, the red hoodie with a white chest
// stripe, the plaster on his cheek, old white sneakers. Brick is the opposite: taller, darker, more detailed.
import * as THREE from 'three';
import { toonMat, part } from './toon.js';
import { tube, limb, bez, lathe, ellipsoid, rbox, cyl, sculpt, prof, box } from './geo.js';
import { Figure, Hand } from './rig.js';
import { FaceDecal, decalGeo, drawTheoFace, drawBrickFace, headTex, THEO, BRICK } from './faces.js';
import { canvasTex, lerp, clamp, DEG, TAU, noise1, smooth } from './util.js';
import { SUN_TRAVEL } from './gym.js';
const _fz = new THREE.Vector3(), _q = new THREE.Quaternion();
// how much the front of a head faces the sun: 1 lit, 0 in shade (drawn faces are unlit, so they are dimmed by hand)
function faceLit(skull) { skull.getWorldQuaternion(_q); _fz.set(0, 0, 1).applyQuaternion(_q); return smooth(clamp((-_fz.dot(SUN_TRAVEL) + 0.05) / 0.4)); }
function shadeDecal(face, skull, k = 1) { const l = lerp(0.7, 1, faceLit(skull)) * k; face.mat.color.setRGB(l, l * (l < 0.99 ? 0.95 : 1), l * (l < 0.99 ? 1.06 : 1)); }

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tooth = (x, period) => Math.abs((((x / period) % 1) + 1) % 1 - 0.5) * 2;

function sneaker({ upper = '#F4F1EC', sole = '#DDD7CC', accent = '#D9362F', s = 1, high = false, outline }) {
  const g = new THREE.Group();
  const U = toonMat({ color: upper }), S = toonMat({ color: sole });
  const so = part(rbox(0.096 * s, 0.03 * s, 0.25 * s, 0.013 * s), S, { outline }); so.position.set(0, -0.05 * s, 0.048 * s); g.add(so);
  const up = part(ellipsoid(0.046 * s, 0.04 * s, 0.118 * s), U, { outline }); up.position.set(0, -0.018 * s, 0.035 * s); g.add(up);
  const toe = part(ellipsoid(0.044 * s, 0.027 * s, 0.05 * s), S, { outline }); toe.position.set(0, -0.027 * s, 0.128 * s); g.add(toe);
  const col = part(cyl(0.043 * s, 0.045 * s, (high ? 0.085 : 0.045) * s, 16), U, { outline }); col.position.set(0, (high ? 0.03 : 0.012) * s, -0.02 * s); g.add(col);
  const tab = part(box(0.024 * s, 0.034 * s, 0.01 * s), toonMat({ color: accent }), { outline: false }); tab.position.set(0, 0.0 * s, -0.082 * s); g.add(tab);
  const lace = part(rbox(0.05 * s, 0.012 * s, 0.07 * s, 0.005 * s), toonMat({ color: accent }), { outline: false }); lace.position.set(0, 0.021 * s, 0.045 * s); lace.rotation.x = 0.32; g.add(lace);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------
export function makeTheo() {
  const R = 0.175;
  const f = new Figure({ hipH: 0.80, hipW: 0.07, hipDrop: -0.035, spine: 0.27, shoulder: [0.13, 0.112, 0], neck: [0, 0.165, 0.004], headUp: 0.19,
    upperArm: 0.235, foreArm: 0.215, thigh: 0.385, shin: 0.36, ankleH: 0.065 });
  const SKIN = '#F7ECE4', RED = '#DA372F', RED_D = '#B42B2A', JEANS = '#32446E', JEANS_L = '#5670A8', HAIR = '#262233';
  const OL = { w: 0.0085, min: 1.4, max: 4.6 }, OLT = { w: 0.006, min: 1.1, max: 3.4 };
  const red = toonMat({ color: RED, rim: 0.16, rimColor: '#FFD0A8' }), redD = toonMat({ color: RED_D }), jeans = toonMat({ color: JEANS }), skin = toonMat({ color: SKIN, rim: 0.12 });

  // pelvis + legs
  const pel = part(ellipsoid(0.112, 0.1, 0.088), jeans, { outline: OL }); pel.position.y = -0.03; f.pelvis.add(pel);
  for (const n of ['L', 'R']) {
    f['th' + n].add(part(limb(0.385, 0.062, 0.05, { seg: 14 }), jeans, { outline: OL }));
    f['sh' + n].add(part(limb(0.36, 0.05, 0.044, { seg: 14 }), jeans, { outline: OL }));
    const cuff = part(cyl(0.05, 0.05, 0.045, 16), toonMat({ color: JEANS_L }), { outline: OL }); cuff.position.y = 0.325; f['sh' + n].add(cuff);
    f['foot' + n].add(sneaker({ outline: OL }));
  }
  // hoodie: body with the white chest stripe, hood, collar, pocket, drawstrings
  const stripe = y => (y > 0.004 && y < 0.06 ? '#F5F2EB' : RED);
  const torso = part(lathe([[0.001, -0.33], [0.09, -0.33], [0.122, -0.318], [0.13, -0.285], [0.128, -0.2], [0.124, -0.08], [0.1275, 0.002], [0.1277, 0.006], [0.1295, 0.058], [0.1297, 0.062],
    [0.127, 0.095], [0.117, 0.128], [0.094, 0.16], [0.064, 0.183], [0.05, 0.2], [0.001, 0.2]], { seg: 36, sz: 0.74, color: stripe }), toonMat({ vertexColors: true, rim: 0.16, rimColor: '#FFD0A8' }), { outline: OL });
  f.chest.add(torso);
  const hem = part(new THREE.TorusGeometry(0.118, 0.017, 10, 32), redD, { outline: OL }); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.74, 1); hem.position.y = -0.318; f.chest.add(hem);
  const hood = part(ellipsoid(0.108, 0.078, 0.074), red, { outline: OL }); hood.position.set(0, 0.158, -0.078); hood.rotation.x = -0.25; f.chest.add(hood);
  const collar = part(new THREE.TorusGeometry(0.066, 0.026, 12, 28), red, { outline: OL }); collar.rotation.x = Math.PI / 2 - 0.2; collar.position.set(0, 0.186, 0.006); f.chest.add(collar);
  const pocket = part(ellipsoid(0.088, 0.05, 0.02), redD, { outline: OLT }); pocket.position.set(0, -0.212, 0.084); f.chest.add(pocket);
  const neck = part(cyl(0.036, 0.04, 0.09, 14), skin, { outline: false }); neck.position.set(0, 0.215, 0.002); f.chest.add(neck);
  const strings = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.03, 0.17, 0.064);
    g.add(part(tube([V(0, 0, 0), V(s * 0.004, -0.05, 0.008), V(s * 0.006, -0.105, 0.006)], 0.0055, { seg: 6 }), toonMat({ color: '#F5F2EB' }), { outline: OLT }));
    const tip = part(cyl(0.0075, 0.0075, 0.022, 8), toonMat({ color: '#D8D2C6' }), { outline: OLT }); tip.position.set(s * 0.006, -0.115, 0.006); g.add(tip);
    f.chest.add(g); strings.push(g);
  }
  // arms
  for (const n of ['L', 'R']) {
    f['ua' + n].add(part(limb(0.235, 0.05, 0.044, { seg: 14 }), red, { outline: OL }));
    f['fa' + n].add(part(limb(0.215, 0.045, 0.041, { seg: 14 }), red, { outline: OL }));
    const cuff = part(cyl(0.044, 0.046, 0.04, 16), redD, { outline: OL }); cuff.position.y = 0.2; f['fa' + n].add(cuff);
    const hm = new Hand({ scale: 0.86, color: SKIN, chunky: 1.2, left: n === 'L', outline: OLT }); f['hand' + n].add(hm.group); f['hand' + n + 'Model'] = hm;
  }
  // head: unit sphere scaled by R, hair painted on the skin texture + a cap for volume + spikes
  const skull = new THREE.Group(); skull.scale.setScalar(R); skull.position.y = f.dim.headUp; f.head.add(skull);
  const hairline = th => {
    const a = Math.abs(th);
    const base = a < 55 ? lerp(49, 40, a / 55) : a < 100 ? lerp(40, 4, (a - 55) / 45) : lerp(4, -24, (a - 100) / 80);
    const amp = a < 75 ? 15 : a < 115 ? 10 : 6;
    return base - amp * tooth(th + 8, 27) + (a < 70 ? 3.5 * Math.sin(th * 0.13 + 1) : 0);
  };
  const headGeo = new THREE.SphereGeometry(1, 72, 54);
  // three soft tones and light that wraps round the ball: his head stays the lightest thing in the frame from any side
  const head = part(headGeo, toonMat({ map: headTex(SKIN, HAIR, hairline), rim: 0.1, bands: [-0.42, 0.02, 0.6] }), { outline: { w: 0.0125, min: 2.2, max: 7.5 } }); skull.add(head);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.12, push: 0.004, ext: 1.08 }), drawTheoFace, { size: 1536, ext: 1.08 }); skull.add(face.mesh);
  const hairM = toonMat({ color: HAIR, rim: 0.5, rimColor: '#6E63A8' });
  { // cap
    const g = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, 60 * DEG), pos = g.getAttribute('position'), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const th = Math.acos(clamp(v.y, -1, 1)) / (60 * DEG); v.multiplyScalar(lerp(1.055, 1.004, smooth(clamp((th - 0.7) / 0.3)))); pos.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const cap = part(g, hairM, { outline: { w: 0.0125, min: 2.2, max: 7.5 } }); cap.rotation.x = -16 * DEG; skull.add(cap);
  }
  const spikes = [];
  const defs = [
    [[0.05, 0.97, -0.2], [0.2, 0.8, 0.35], 0.66, 0.2], [[0.42, 0.86, 0.25], [0.65, 0.62, 0.5], 0.4, 0.21], [[-0.38, 0.88, 0.25], [-0.7, 0.6, 0.5], 0.37, 0.2],
    [[0.72, 0.66, -0.1], [1, 0.3, -0.1], 0.4, 0.21], [[-0.7, 0.68, -0.15], [-1, 0.32, -0.05], 0.4, 0.2], [[0.3, 0.74, -0.6], [0.5, 0.42, -0.9], 0.44, 0.21],
    [[-0.3, 0.72, -0.62], [-0.55, 0.4, -0.9], 0.42, 0.21], [[0, 0.5, -0.86], [0, 0.02, -1], 0.38, 0.21], [[0.62, 0.38, -0.68], [0.9, 0.0, -0.75], 0.34, 0.19],
    [[-0.64, 0.36, -0.67], [-0.9, -0.05, -0.75], 0.34, 0.19], [[0.1, 0.9, 0.42], [0.15, 0.8, 0.8], 0.32, 0.2], [[-0.22, 0.93, 0.3], [-0.42, 0.85, 0.62], 0.29, 0.18],
    [[0.86, 0.3, -0.38], [1, -0.1, -0.4], 0.3, 0.18], [[-0.87, 0.28, -0.38], [-1, -0.12, -0.42], 0.3, 0.18],
  ];
  defs.forEach(([b, tdir, len, r0], i) => {
    const B = V(...b).normalize().multiplyScalar(0.96), tip = V(...tdir).normalize().multiplyScalar(len), ctrl = V(...b).normalize().multiplyScalar(len * 0.62);
    const g = tube(bez(V(0, 0, 0), ctrl, tip, 8), u => r0 * Math.pow(1 - u, 0.85) + 0.004, { seg: 9, cap: [false, true], capSteps: 2 });
    const m = part(g, hairM, { outline: { w: 0.0125, min: 2.0, max: 7 } }); m.position.copy(B); skull.add(m);
    spikes.push({ m, ph: i * 1.7, len });
  });

  let E = { ...THEO.neutral };
  const api = {
    fig: f, face, R, skull, spikes, strings, E: () => E,
    setFace(e) { E = e; },
    // wind: gust strength 0..1 blowing along +Z of the head (from the front); t for idle flutter
    update(t, { wind = 0, blink = 0 } = {}) {
      spikes.forEach(({ m, ph, len }) => {
        const k = len * (0.05 + wind * 0.5), a = noise1(t * (2.2 + wind * 9) + ph, 3) * k, b = noise1(t * (2.6 + wind * 9) + ph * 2, 5) * k;
        m.rotation.set(-wind * 0.45 * len * 1.6 + a, b * 0.6, b);
      });
      strings.forEach((g, i) => { g.rotation.set(-wind * 0.9 + noise1(t * (1.5 + wind * 10) + i * 3, 7) * (0.05 + wind * 0.5), 0, noise1(t * (1.8 + wind * 10) + i * 5, 9) * (0.04 + wind * 0.4)); });
      shadeDecal(face, skull);
      face.update({ ...E, blink });
    },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------------------------------
function jacketTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    const NAVY = '#263C70', GOLD = '#E9B23C', CREAM = '#F3EBD8';
    g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
    // v = 0 is the hem (canvas bottom). ribbed hem and collar
    const rib = (y0, y1) => { g.fillStyle = GOLD; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = NAVY; const hh = (y1 - y0); g.fillRect(0, y0 + hh * 0.28, w, hh * 0.14); g.fillRect(0, y0 + hh * 0.6, w, hh * 0.14); };
    rib(h * 0.90, h); rib(0, h * 0.075);
    // front placket with snaps (u = 0 and u = 1 meet at the front)
    for (const x of [0, w]) { g.fillStyle = '#1B2B54'; g.fillRect(x - 16, h * 0.075, 32, h * 0.825); g.fillStyle = CREAM; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (x ? -7 : 7), h * (0.16 + k * 0.125), 9, 0, TAU); g.fill(); } }
    // chenille letter on his left chest
    g.save(); g.translate(w * 0.082, h * 0.36); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '230px Graduate'; g.lineJoin = 'round'; g.strokeStyle = CREAM; g.lineWidth = 26; g.strokeText('H', 0, 0); g.fillStyle = GOLD; g.fillText('H', 0, 0); g.restore();
    // pocket welts
    g.strokeStyle = '#1B2B54'; g.lineWidth = 12; g.lineCap = 'round';
    for (const s of [-1, 1]) { const x = s > 0 ? w * 0.085 : w * 0.915; g.beginPath(); g.moveTo(x - 60 * s, h * 0.69); g.lineTo(x + 30 * s, h * 0.80); g.stroke(); }
    // back: number and name
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = CREAM; g.font = '150px Graduate'; g.fillText('GULLS', w * 0.5, h * 0.27);
    g.font = '330px Graduate'; g.lineWidth = 22; g.strokeStyle = GOLD; g.strokeText('07', w * 0.5, h * 0.56); g.fillText('07', w * 0.5, h * 0.56);
  }, { aniso: 8 });
}

export function makeBrick() {
  const HS = 0.148;
  const f = new Figure({ hipH: 0.98, hipW: 0.105, hipDrop: -0.045, spine: 0.345, shoulder: [0.232, 0.2, -0.005], neck: [0, 0.285, 0.008], headUp: 0.155,
    upperArm: 0.33, foreArm: 0.29, thigh: 0.47, shin: 0.435, ankleH: 0.08 });
  const SKIN = '#E0A681', CREAM = '#D8CFBB', PANTS = '#2D3142', GOLD = '#E0A935', HAIR = '#7A5A34';
  const OL = { w: 0.0095, min: 1.4, max: 4.8 }, OLT = { w: 0.006, min: 1.1, max: 3.4 };
  const skin = toonMat({ color: SKIN, rim: 0.22, rimColor: '#FFDDB0', bands: [0.02, 0.32, 0.5] }), cream = toonMat({ color: CREAM, rim: 0.2, rimColor: '#FFE7C0' }), pants = toonMat({ color: PANTS, rim: 0.1 }), gold = toonMat({ color: GOLD });

  const pel = part(ellipsoid(0.168, 0.135, 0.125), pants, { outline: OL }); pel.position.y = -0.03; f.pelvis.add(pel);
  for (const n of ['L', 'R']) {
    f['th' + n].add(part(limb(0.47, 0.098, 0.072, { seg: 16 }), pants, { outline: OL }));
    f['sh' + n].add(part(limb(0.435, 0.072, 0.056, { seg: 16, bulge: 0.008 }), pants, { outline: OL }));
    f['foot' + n].add(sneaker({ upper: '#2A2C3A', sole: '#E9E4DA', accent: GOLD, s: 1.28, high: true, outline: OL }));
  }
  // letterman jacket
  const jacket = part(lathe([[0.001, -0.385], [0.13, -0.385], [0.17, -0.37], [0.176, -0.33], [0.172, -0.24], [0.176, -0.12], [0.196, 0.0], [0.214, 0.09], [0.222, 0.16], [0.205, 0.215], [0.15, 0.255], [0.098, 0.28], [0.083, 0.305], [0.001, 0.305]],
    { seg: 40, sz: 0.7, uvY: true }), toonMat({ map: jacketTex(), rim: 0.22, rimColor: '#FFDDB0' }), { outline: OL });
  f.chest.add(jacket);
  const collar = part(new THREE.TorusGeometry(0.08, 0.016, 10, 28), gold, { outline: OL }); collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 0.296, 0.004); f.chest.add(collar);
  const neck = part(cyl(0.062, 0.07, 0.13, 16), skin, { outline: false }); neck.position.set(0, 0.345, 0.004); f.chest.add(neck);
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1;
    const sh = part(ellipsoid(0.084, 0.08, 0.084), cream, { outline: OL }); f['ua' + n].add(sh);
    f['ua' + n].add(part(limb(0.33, 0.078, 0.066, { seg: 16, bulge: 0.008 }), cream, { outline: OL }));
    f['fa' + n].add(part(limb(0.29, 0.07, 0.056, { seg: 16, bulge: 0.006 }), cream, { outline: OL }));
    const cuff = part(cyl(0.058, 0.061, 0.055, 16), gold, { outline: OL }); cuff.position.y = 0.265; f['fa' + n].add(cuff);
    const hm = new Hand({ scale: 1.12, color: SKIN, chunky: 1.08, left: n === 'L', outline: OLT }); f['hand' + n].add(hm.group); f['hand' + n + 'Model'] = hm;
  }
  // head (units: half the head height = 1)
  const skull = new THREE.Group(); skull.scale.setScalar(HS); skull.position.y = f.dim.headUp; f.head.add(skull);
  const Wk = [[-1, 0], [-0.975, 0.36], [-0.87, 0.62], [-0.66, 0.755], [-0.45, 0.79], [-0.1, 0.8], [0.25, 0.8], [0.55, 0.76], [0.78, 0.63], [0.93, 0.38], [1, 0]];
  const Zf = [[-1, 0.1], [-0.975, 0.7], [-0.87, 0.9], [-0.66, 0.935], [-0.45, 0.93], [-0.2, 0.915], [0.03, 0.865], [0.23, 0.93], [0.5, 0.885], [0.78, 0.67], [0.93, 0.39], [1, 0]];
  const Zb = [[-1, 0.1], [-0.9, 0.38], [-0.6, 0.62], [-0.3, 0.82], [0.1, 0.96], [0.45, 0.94], [0.75, 0.74], [0.93, 0.42], [1, 0]];
  const headFn = d => {
    const t = d.y, th = Math.atan2(d.x, d.z), s = Math.sin(th), c = Math.cos(th);
    const p = lerp(3.2, 2.3, clamp((t + 0.45) / 0.8)), e = 2 / p;
    const x = prof(Wk, t) * Math.sign(s) * Math.pow(Math.abs(s), e), z = (c >= 0 ? prof(Zf, t) : prof(Zb, t)) * Math.sign(c) * Math.pow(Math.abs(c), e);
    return V(x, t > 0.6 ? 0.6 + (t - 0.6) * 0.8 : t, z);
  };
  const headGeo = sculpt(headFn, 72, 56);
  const hairline = th => {
    const a = Math.abs(th);
    let lat;
    if (a < 36) lat = 36.5 - 2.5 * Math.cos(a / 36 * Math.PI);            // forehead, a slight widow's peak
    else if (a < 56) lat = lerp(39, 22, (a - 36) / 20);                    // squared temple
    else if (a < 72) lat = lerp(22, -6, (a - 56) / 16);                    // sideburn
    else if (a < 80) lat = -6;
    else if (a < 104) { const u = (a - 80) / 24; lat = -6 + 16 * Math.sin(u * Math.PI) - 2 * u; }   // arc over the ear
    else lat = lerp(-8, -30, (a - 104) / 76);                              // nape
    return lat + 1.6 * tooth(th, 6);
  };
  const tex = headTex(SKIN, HAIR, hairline, { extra: (g, w, h, X, Yl) => {
    // buzz-cut stubble: short darker ticks over the hair area
    g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 2600; i++) { const th = ((i * 137.508) % 360) - 180, lat = 90 - ((i * 0.0731) % 1) * 125; if (lat < hairline(th) + 3) continue; const x = X(th), y = Yl(lat); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 7); g.stroke(); }
  } });
  const head = part(headGeo, toonMat({ map: tex, rim: 0.24, rimColor: '#FFDDB0', bands: [0.02, 0.32, 0.5] }), { outline: { w: 0.0105, min: 1.6, max: 6 } }); skull.add(head);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.1, push: 0.006, ext: 1.1 }), drawBrickFace, { size: 1536, ext: 1.1 }); skull.add(face.mesh);
  for (const s of [-1, 1]) {
    const ear = part(ellipsoid(0.075, 0.2, 0.135), skin, { outline: { w: 0.009, min: 1.4, max: 5 } }); ear.position.set(s * 0.79, -0.04, -0.1); ear.rotation.set(0, -s * 0.5, s * 0.1); skull.add(ear);
  }
  const noseG = sculpt(d => { const k = (1 - d.y) / 2; return V(d.x * lerp(0.05, 0.125, Math.pow(k, 0.8)), -0.145 + d.y * 0.215, 0.895 + (d.z > 0 ? d.z : d.z * 0.3) * lerp(0.045, 0.185, Math.pow(k, 1.25))); }, 20, 16);
  const nose = part(noseG, skin, { outline: { w: 0.006, min: 1.1, max: 3.2 } }); skull.add(nose);

  let E = { ...BRICK.grin };
  return {
    fig: f, face, skull, HS, E: () => E,
    setFace(e) { E = e; },
    update(t, { blink = 0, shade = 1 } = {}) { shadeDecal(face, skull, shade); face.update({ ...E, blink, time: Math.round(t * 30) / 30 }); },
  };
}
