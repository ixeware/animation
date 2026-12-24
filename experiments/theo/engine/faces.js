// Faces are drawn, not modelled: a transparent canvas is projected onto the front of the head and redrawn every frame
// from a handful of expression numbers, so emotions blend smoothly (the idea of EXPR / exprAt from the 2D engine).
import * as THREE from 'three';
import { clamp, lerp, TAU, DEG } from './util.js';

export const INK = '#1B1524';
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
    // E.zoom [x, y, half]: all the pixels go to one place of the face (an eye that fills the frame)
    const [cx, cy, half] = E.zoom || [0, 0, this.ext], k = this.ext / half; this.tex.repeat.set(k, k); this.tex.offset.set((half - this.ext - cx) / (2 * half), (half - this.ext - cy) / (2 * half));
    const g = this.g, S = this.size / (2 * half);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.size, this.size);
    g.setTransform(S, 0, 0, -S, this.size / 2 - cx * S, this.size / 2 + cy * S);
    g.lineCap = 'round'; g.lineJoin = 'round';
    this.draw(g, E);
    if (E.zoom) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.size, 3); g.clearRect(0, this.size - 3, this.size, 3); g.clearRect(0, 0, 3, this.size); g.clearRect(this.size - 3, 0, 3, this.size); }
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

// a sweat drop / tear (drawn in head units)
export function drop(g, x, y, r, a = 1) {
  g.save(); g.globalAlpha = clamp(a); g.fillStyle = '#CFEAFB'; g.strokeStyle = '#3B6C92'; g.lineWidth = r * 0.22;
  g.beginPath(); g.moveTo(x, y + r * 1.7); g.bezierCurveTo(x + r * 1.3, y, x + r, y - r, x, y - r); g.bezierCurveTo(x - r, y - r, x - r * 1.3, y, x, y + r * 1.7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.2, r * 0.18, r * 0.3, 0.3, 0, TAU); g.fill();
  g.restore();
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
