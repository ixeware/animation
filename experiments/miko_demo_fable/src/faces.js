// Faces are drawn, not modelled: a transparent canvas is projected onto the front of the head and redrawn every frame
// from a handful of expression numbers, so emotions blend smoothly (the idea of EXPR / exprAt from the 2D engine).
import * as THREE from 'three';
import { clamp, lerp, TAU, DEG } from './util.js';

const INK = '#1B1524';
export const lerpE = (A, B, u) => { const o = {}; for (const k of Object.keys(A)) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k] ?? A[k], u) : A[k]; return o; };

export class FaceDecal {
  // geo: mesh geometry with orthographic UVs over [-ext, ext] head units; draw(g, E) paints in head units (y up)
  constructor(geo, draw, { size = 1536, ext = 1.1 } = {}) {
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d'); this.size = size; this.ext = ext; this.draw = draw;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.renderOrder = 1;
    this.last = '';
  }
  update(E) {
    const key = JSON.stringify(E); if (key === this.last) return; this.last = key;
    const g = this.g, S = this.size / (2 * this.ext);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.size, this.size);
    g.setTransform(S, 0, 0, -S, this.size / 2, this.size / 2);
    g.lineCap = 'round'; g.lineJoin = 'round';
    this.draw(g, E);
    this.tex.needsUpdate = true;
  }
}

// front part of a head geometry as its own mesh, pushed out a hair, with orthographic UVs
export function decalGeo(src, { zMin = 0.1, push = 0.004, ext = 1.1 } = {}) {
  const pos = src.getAttribute('position'), nor = src.getAttribute('normal'), idx = src.index.array;
  const P = [], UV = [], I = [], map = new Map();
  const vtx = i => {
    if (map.has(i)) return map.get(i);
    const x = pos.getX(i) + nor.getX(i) * push, y = pos.getY(i) + nor.getY(i) * push, z = pos.getZ(i) + nor.getZ(i) * push;
    P.push(x, y, z); UV.push(pos.getX(i) / (2 * ext) + 0.5, pos.getY(i) / (2 * ext) + 0.5);
    const n = P.length / 3 - 1; map.set(i, n); return n;
  };
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k], b = idx[k + 1], c = idx[k + 2];
    if (pos.getZ(a) > zMin && pos.getZ(b) > zMin && pos.getZ(c) > zMin) I.push(vtx(a), vtx(b), vtx(c));
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  return g;
}

// ---- Theo: thick brows, oval eyes, a dash of a mouth, a plaster on the cheek -----------------------------------------
export const THEO = {
  neutral: { browIn: 0.30, browOut: 0.33, browY: 0, eye: 1, lid: 0, lookX: 0, lookY: 0, mouthW: 0.15, mouthC: 0, mouthO: 0, sweat: 0, blush: 0, shine: 1, big: 0, refl: 0 },
  bored: { browIn: 0.27, browOut: 0.30, browY: 0, eye: 1, lid: 0.45, lookX: 0, lookY: 0, mouthW: 0.14, mouthC: -0.01, mouthO: 0, sweat: 0, blush: 0, shine: 1, big: 0, refl: 0 },
  glare: { browIn: 0.165, browOut: 0.36, browY: 0, eye: 1, lid: 0.36, lookX: 0, lookY: 0, mouthW: 0.13, mouthC: -0.035, mouthO: 0, sweat: 0, blush: 0, shine: 1, big: 0, refl: 0 },
  fierce: { browIn: 0.13, browOut: 0.39, browY: -0.01, eye: 1, lid: 0.3, lookX: 0, lookY: 0, mouthW: 0.17, mouthC: -0.05, mouthO: 0, sweat: 0, blush: 0, shine: 1, big: 0, refl: 0 },
  calm: { browIn: 0.25, browOut: 0.31, browY: 0, eye: 1, lid: 0.25, lookX: 0, lookY: 0, mouthW: 0.12, mouthC: 0.02, mouthO: 0, sweat: 0, blush: 0, shine: 1, big: 0, refl: 0 },
};
export function drawTheoFace(g, E) {
  const blink = clamp(E.blink ?? 0);
  for (const s of [-1, 1]) {
    const ex = s * 0.305 + E.lookX * 0.03, ey = 0.02 + E.lookY * 0.03, rx = 0.083 * (1 + E.big * 0.5), ry = 0.128 * E.eye * (1 + E.big * 0.5) * (1 - blink * 0.9);
    const lidY = ey + ry - 2 * ry * clamp(E.lid);       // everything above this is cut by the lid
    g.save();
    g.beginPath(); g.rect(ex - 0.3, ey - 0.4, 0.6, lidY - (ey - 0.4)); g.clip();
    g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, rx, Math.max(ry, 0.004), 0, 0, TAU); g.fill();
    if (E.big > 0.01) {   // close-up eye: dark iris with a warm ring
      g.fillStyle = `rgba(120,78,60,${0.9 * E.big})`; g.beginPath(); g.ellipse(ex, ey - ry * 0.12, rx * 0.74, ry * 0.74, 0, 0, TAU); g.fill();
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey - ry * 0.05, rx * 0.46, ry * 0.5, 0, 0, TAU); g.fill();
    }
    if (E.refl > 0.01) {   // something red is coming: its reflection grows in the eye
      const rr = rx * lerp(0.14, 0.5, E.refl);
      g.fillStyle = '#E2382E'; g.beginPath(); g.arc(ex, ey - ry * 0.08, rr, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,190,150,0.9)'; g.beginPath(); g.arc(ex - rr * 0.3, ey - ry * 0.08 + rr * 0.32, rr * 0.3, 0, TAU); g.fill();
    }
    if (E.shine > 0 && ry > 0.03) {
      g.fillStyle = `rgba(255,255,255,${E.shine})`;
      g.beginPath(); g.ellipse(ex - 0.028, ey + ry * 0.36, 0.024 * (1 + E.big), 0.03 * (1 + E.big), 0, 0, TAU); g.fill();
      if (E.big > 0.3) { g.beginPath(); g.ellipse(ex + 0.03, ey - ry * 0.45, 0.012, 0.014, 0, 0, TAU); g.fill(); }
    }
    g.restore();
    if (E.lid > 0.02 || blink > 0.02) {   // flat upper lid
      g.strokeStyle = INK; g.lineWidth = 0.034; g.beginPath();
      const half = Math.sqrt(Math.max(0, 1 - Math.pow((lidY - ey) / Math.max(ry, 1e-3), 2))) * rx + 0.022;
      g.moveTo(ex - half, lidY - s * 0.004); g.lineTo(ex + half, lidY + s * 0.004); g.stroke();
    }
    // brow: thick tapered stroke, inner end can drop for a glare
    const bi = E.browIn + E.browY, bo = E.browOut + E.browY;
    g.strokeStyle = INK; g.lineWidth = 0.068; g.beginPath(); g.moveTo(s * 0.125, bi); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 + 0.018, s * 0.47, bo); g.stroke();
  }
  // mouth
  g.strokeStyle = INK; g.lineWidth = 0.036;
  const my = -0.37, w = E.mouthW;
  if (E.mouthO > 0.02) { g.fillStyle = '#5A2230'; g.beginPath(); g.ellipse(0.01, my, w * 0.8, E.mouthO, 0, 0, TAU); g.fill(); g.stroke(); }
  else { g.beginPath(); g.moveTo(-w + 0.01, my + E.mouthC * 0.5); g.quadraticCurveTo(0.01, my - E.mouthC * 1.5, w + 0.01, my + E.mouthC * 0.5); g.stroke(); }
  // plaster on his left cheek
  g.save(); g.translate(0.56, -0.2); g.rotate(-24 * DEG);
  g.fillStyle = '#E9C9A0'; g.strokeStyle = '#B48A62'; g.lineWidth = 0.012;
  g.beginPath(); g.roundRect(-0.135, -0.05, 0.27, 0.1, 0.045); g.fill(); g.stroke();
  g.fillStyle = '#F4E2C4'; g.beginPath(); g.roundRect(-0.05, -0.05, 0.1, 0.1, 0.01); g.fill(); g.stroke();
  g.fillStyle = '#B48A62'; for (const dx of [-0.1, -0.075, 0.075, 0.1]) for (const dy of [-0.02, 0.02]) { g.beginPath(); g.arc(dx, dy, 0.006, 0, TAU); g.fill(); }
  g.restore();
  if (E.blush > 0.01) { g.fillStyle = `rgba(240,120,130,${0.4 * E.blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.5, -0.17, 0.11, 0.06, 0, 0, TAU); g.fill(); } }
  if (E.sweat > 0.01) drop(g, -0.62, 0.3 - E.sweat * 0.12, 0.07, E.sweat);
}
function drop(g, x, y, r, a = 1) {
  g.save(); g.globalAlpha = clamp(a); g.fillStyle = '#CFEAFB'; g.strokeStyle = '#3B6C92'; g.lineWidth = r * 0.22;
  g.beginPath(); g.moveTo(x, y + r * 1.7); g.bezierCurveTo(x + r * 1.3, y, x + r, y - r, x, y - r); g.bezierCurveTo(x - r, y - r, x - r * 1.3, y, x, y + r * 1.7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.2, r * 0.18, r * 0.3, 0.3, 0, TAU); g.fill();
  g.restore();
}

// ---- Brick: a fuller face — eyes with whites, a grin full of teeth, and fear when it goes wrong ------------------------
export const BRICK = {
  grin: { browIn: 0.165, browOut: 0.37, eyeH: 0.075, eyeW: 0.135, iris: 0.07, pupil: 0.034, lookX: 0, lookY: -0.02, lidDrop: 0.35, mw: 0.36, my: -0.57, smile: 0.11, open: 0.115, teeth: 1, skew: 0.035, sweat: 0, gloom: 0, wob: 0, crease: 1 },
  strain: { browIn: 0.14, browOut: 0.39, eyeH: 0.06, eyeW: 0.135, iris: 0.07, pupil: 0.03, lookX: 0, lookY: -0.02, lidDrop: 0.45, mw: 0.33, my: -0.585, smile: 0.02, open: 0.14, teeth: 1, skew: 0.02, sweat: 0, gloom: 0, wob: 0, crease: 1 },
  blank: { browIn: 0.34, browOut: 0.37, eyeH: 0.115, eyeW: 0.135, iris: 0.066, pupil: 0.03, lookX: 0, lookY: -0.05, lidDrop: 0.05, mw: 0.15, my: -0.6, smile: -0.01, open: 0.03, teeth: 0, skew: 0, sweat: 0, gloom: 0, wob: 0, crease: 0 },
  fear: { browIn: 0.5, browOut: 0.36, eyeH: 0.165, eyeW: 0.15, iris: 0.046, pupil: 0.016, lookX: 0, lookY: 0, lidDrop: 0, mw: 0.2, my: -0.62, smile: -0.07, open: 0.13, teeth: 0.6, skew: 0, sweat: 1, gloom: 1, wob: 1, crease: 0 },
};
const B_INK = '#2A1820', B_BROW = '#4A3218';
export function drawBrickFace(g, E) {
  const blink = clamp(E.blink ?? 0), t = E.time ?? 0;
  if (E.gloom > 0.01) {   // dread: blue shade and hatching over the upper face
    const gr = g.createLinearGradient(0, 0.9, 0, -0.1);
    gr.addColorStop(0, `rgba(52,60,120,${0.55 * E.gloom})`); gr.addColorStop(1, 'rgba(52,60,120,0)');
    g.fillStyle = gr; g.fillRect(-1.1, -0.1, 2.2, 1.1);
    g.strokeStyle = `rgba(38,44,96,${0.55 * E.gloom})`; g.lineWidth = 0.014;
    for (let i = 0; i < 13; i++) { const x = -0.6 + i * 0.1 + (i % 2) * 0.02, l = 0.2 + ((i * 37) % 10) * 0.022; g.beginPath(); g.moveTo(x, 0.72); g.lineTo(x, 0.72 - l * E.gloom); g.stroke(); }
  }
  for (const s of [-1, 1]) {
    const ex = s * 0.3, ey = 0.045, w = E.eyeW, h = E.eyeH * (1 - blink * 0.92);
    const tilt = 0.035 * (1 - E.gloom);   // outer corner higher when aggressive
    const top = new Path2D();
    top.moveTo(ex - s * w, ey - tilt * 0.6); top.quadraticCurveTo(ex - s * w * 0.1, ey + h * 2.1, ex + s * w, ey + tilt);
    top.quadraticCurveTo(ex + s * w * 0.1, ey - h * 1.75, ex - s * w, ey - tilt * 0.6); top.closePath();
    g.save(); g.clip(top);
    g.fillStyle = '#F6F2EC'; g.fillRect(ex - 0.3, ey - 0.3, 0.6, 0.6);
    const ix = ex + E.lookX * 0.06, iy = ey + E.lookY + (E.wob ? Math.sin(t * 46 + s) * 0.004 * E.wob : 0);
    g.fillStyle = '#6F8CA8'; g.beginPath(); g.arc(ix, iy, E.iris, 0, TAU); g.fill();
    g.strokeStyle = '#2E4258'; g.lineWidth = 0.014; g.stroke();
    g.fillStyle = '#16121C'; g.beginPath(); g.arc(ix, iy, E.pupil, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - 0.022, iy + 0.024, 0.014, 0, TAU); g.fill();
    // lid shadow under the upper lid
    g.fillStyle = 'rgba(60,40,70,0.28)'; g.fillRect(ex - 0.3, ey + h * (1.0 - E.lidDrop * 0.9), 0.6, 0.3);
    g.restore();
    g.strokeStyle = B_INK; g.lineWidth = 0.03; g.beginPath(); g.moveTo(ex - s * w, ey - tilt * 0.6); g.quadraticCurveTo(ex - s * w * 0.1, ey + h * 2.1, ex + s * (w + 0.02), ey + tilt + 0.012); g.stroke();
    g.lineWidth = 0.012; g.beginPath(); g.moveTo(ex + s * w, ey + tilt); g.quadraticCurveTo(ex + s * w * 0.1, ey - h * 1.75, ex - s * w * 0.75, ey - h * 0.55 - tilt * 0.3); g.stroke();
    if (E.crease > 0.3) { g.lineWidth = 0.011; g.beginPath(); g.moveTo(ex - s * 0.1, ey - h - 0.075); g.quadraticCurveTo(ex + s * 0.02, ey - h - 0.1, ex + s * 0.12, ey - h - 0.06); g.stroke(); }
    // brow: heavy block, thicker towards the nose
    const bi = E.browIn, bo = E.browOut;
    g.fillStyle = B_BROW; g.beginPath();
    g.moveTo(s * 0.115, bi + 0.05); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 + 0.085, s * 0.55, bo + 0.02);
    g.lineTo(s * 0.56, bo - 0.03); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 - 0.02, s * 0.12, bi - 0.055); g.closePath(); g.fill();
    if (s > 0) { g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(0.4, bo + 0.12); g.lineTo(0.45, bo - 0.1); g.stroke(); g.restore(); }   // scar through his left brow
  }
  if (E.gloom > 0.3) { g.strokeStyle = B_INK; g.lineWidth = 0.011; for (const y of [0.62, 0.7]) { g.beginPath(); g.moveTo(-0.2, y); g.quadraticCurveTo(0, y + 0.03, 0.2, y); g.stroke(); } }
  // nostril hints under the modelled nose
  g.strokeStyle = B_INK; g.lineWidth = 0.014;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.055, -0.335); g.quadraticCurveTo(s * 0.1, -0.35, s * 0.118, -0.3); g.stroke(); }
  // mouth
  const w = E.mw, my = E.my + (E.wob ? Math.sin(t * 38) * 0.006 * E.wob : 0), cl = E.smile - E.skew, cr = E.smile + E.skew, op = E.open;
  const lip = new Path2D();
  lip.moveTo(-w, my + cl);
  lip.bezierCurveTo(-w * 0.5, my + cl * 0.2 + 0.018, w * 0.5, my + cr * 0.2 + 0.018, w, my + cr);
  if (E.wob > 0.4) lip.bezierCurveTo(w * 0.7, my - op * 1.9, w * 0.25, my - op * 1.2, 0, my - op * 1.75), lip.bezierCurveTo(-w * 0.25, my - op * 2.2, -w * 0.7, my - op * 1.3, -w, my + cl);
  else lip.bezierCurveTo(w * 0.62, my - op * 1.55 + cr * 0.3, -w * 0.62, my - op * 1.55 + cl * 0.3, -w, my + cl);
  lip.closePath();
  if (op > 0.02) {
    g.save(); g.clip(lip);
    g.fillStyle = '#4A1620'; g.fillRect(-1, my - 0.6, 2, 1.2);
    if (E.teeth > 0.05) {
      const ty = my + Math.max(cl, cr) + 0.03, th = op * (E.wob > 0.4 ? 0.55 : 1.42) * E.teeth;
      g.fillStyle = '#FBF7EE'; g.fillRect(-w, ty - th - 0.2 + 0.2, 2 * w, -0.3); g.fillRect(-w, ty - th, 2 * w, th + 0.05);
      g.strokeStyle = 'rgba(70,50,70,0.55)'; g.lineWidth = 0.008;
      for (let i = -5; i <= 5; i++) { const x = i * w / 5.2 + 0.012; g.beginPath(); g.moveTo(x, ty + 0.05); g.lineTo(x, ty - th); g.stroke(); }
      if (E.wob < 0.4) { g.lineWidth = 0.012; g.beginPath(); g.moveTo(-w, my + (cl + cr) * 0.25 - op * 0.62); g.quadraticCurveTo(0, my - op * 0.78, w, my + (cl + cr) * 0.25 - op * 0.62); g.stroke(); }
    }
    g.restore();
  }
  g.strokeStyle = B_INK; g.lineWidth = 0.026; g.stroke(lip);
  if (E.crease > 0.3) for (const s of [-1, 1]) { g.lineWidth = 0.014; g.beginPath(); g.moveTo(s * (w + 0.035), my + (s < 0 ? cl : cr) + 0.075); g.quadraticCurveTo(s * (w + 0.075), my + (s < 0 ? cl : cr) + 0.01, s * (w + 0.04), my + (s < 0 ? cl : cr) - 0.06); g.stroke(); }
  // chin dimple line
  g.lineWidth = 0.012; g.beginPath(); g.moveTo(-0.07, my - op * 1.6 - 0.12); g.quadraticCurveTo(0, my - op * 1.6 - 0.14, 0.07, my - op * 1.6 - 0.12); g.stroke();
  if (E.sweat > 0.01) { drop(g, 0.6, 0.42 - E.sweat * 0.25, 0.06, E.sweat); drop(g, -0.63, 0.16 - E.sweat * 0.18, 0.045, E.sweat * 0.9); drop(g, 0.52, -0.2 - E.sweat * 0.1, 0.035, E.sweat * 0.8); }
}

// ---- head textures (equirectangular, as SphereGeometry maps them: front at u = 0.25) -------------------------------------
// hairline(thetaDeg from front, + towards the figure's left) -> latitude in degrees above which the head is hair
export function headTex(skin, hair, hairline, { w = 2048, h = 1024, extra = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, w, h);
  g.fillStyle = hair; g.beginPath();
  const X = th => ((0.25 + th / 360 + 1) % 1) * w, Yl = lat => (90 - lat) / 180 * h;
  // u runs 0..1 = theta -90 .. 270
  g.moveTo(0, 0);
  for (let i = 0; i <= 720; i++) { const th = -90 + i * 0.5; g.lineTo(i / 720 * w, Yl(hairline(th > 180 ? th - 360 : th))); }
  g.lineTo(w, 0); g.closePath(); g.fill();
  if (extra) extra(g, w, h, X, Yl);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return t;
}
