// Faces are drawn, not modelled: a 2D canvas per character, redrawn when the expression changes and projected onto
// the front of the head by the toon shader (uFace). Expressions are plain parameter sets, blended by time.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';

const INK = '#17121C';

export const EXPR = {
  // Theo
  calm:      { browAng: 4, browY: 0, squint: 0.15, eyeOpen: 1, mouthW: 0.16, curve: 0, open: 0, teeth: 0, sweat: 0 },
  glare:     { browAng: 24, browY: -0.05, squint: 0.62, eyeOpen: 0.9, mouthW: 0.14, curve: -0.25, open: 0, teeth: 0, sweat: 0 },
  glareHard: { browAng: 30, browY: -0.07, squint: 0.78, eyeOpen: 0.85, mouthW: 0.15, curve: -0.35, open: 0, teeth: 0, sweat: 0 },
  // Brick
  smug:      { browAng: 18, browY: 0.0, squint: 0.45, eyeOpen: 0.95, mouthW: 0.42, curve: 0.8, open: 0.5, teeth: 1, sweat: 0, asym: 0.5, pupil: 0.55 },
  effort:    { browAng: 30, browY: -0.04, squint: 0.7, eyeOpen: 0.8, mouthW: 0.34, curve: 0.1, open: 0.5, teeth: 1, grit: 1, sweat: 0, pupil: 0.5 },
  doubt:     { browAng: -6, browY: 0.04, squint: 0.1, eyeOpen: 1.05, mouthW: 0.24, curve: -0.1, open: 0.12, teeth: 0.6, sweat: 0.2, pupil: 0.45 },
  fear:      { browAng: -22, browY: 0.1, squint: 0, eyeOpen: 1.35, mouthW: 0.26, curve: -0.45, open: 0.75, teeth: 0.8, sweat: 1, pupil: 0.24 },
};
const KEYS = ['browAng', 'browY', 'squint', 'eyeOpen', 'mouthW', 'curve', 'open', 'teeth', 'grit', 'sweat', 'asym', 'pupil'];
const DEF = { grit: 0, asym: 0, pupil: 0.5, lookX: 0, lookY: 0, blink: 0, redDot: 0, sweatY: 0 };

export function blendExpr(a, b, u) {
  const A = { ...DEF, ...(typeof a === 'string' ? EXPR[a] : a) }, B = { ...DEF, ...(typeof b === 'string' ? EXPR[b] : b) };
  const o = { ...A };
  for (const k of [...KEYS, 'lookX', 'lookY', 'blink', 'redDot', 'sweatY']) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, u);
  return o;
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------- Theo: a ball head, so features stay simple and bold (thick brows, ink eyes, a line mouth)
function drawTheo(g, S, p) {
  const X = u => S / 2 + u * S / 2, Y = v => S / 2 - v * S / 2, L = u => u * S / 2;
  g.clearRect(0, 0, S, S);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // blush
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(X(sx * 0.42), Y(-0.24), 0, X(sx * 0.42), Y(-0.24), L(0.17));
    gr.addColorStop(0, 'rgba(240,140,150,0.34)'); gr.addColorStop(1, 'rgba(240,140,150,0)');
    g.fillStyle = gr; g.fillRect(X(sx * 0.42) - L(0.2), Y(-0.24) - L(0.2), L(0.4), L(0.4));
  }
  // bandage on his right cheek (viewer's left)
  g.save(); g.translate(X(-0.47), Y(-0.17)); g.rotate(-0.42);
  g.fillStyle = '#EBC9A3'; rr(g, -L(0.15), -L(0.052), L(0.3), L(0.104), L(0.045)); g.fill();
  g.lineWidth = L(0.012); g.strokeStyle = 'rgba(120,80,60,0.55)'; g.stroke();
  g.fillStyle = '#F7E2C8'; rr(g, -L(0.05), -L(0.04), L(0.1), L(0.08), L(0.02)); g.fill();
  g.fillStyle = 'rgba(150,100,70,0.6)';
  for (const [a, b] of [[-0.1, -0.022], [-0.1, 0.022], [0.1, -0.022], [0.1, 0.022]]) { g.beginPath(); g.arc(L(a), L(b), L(0.008), 0, 7); g.fill(); }
  g.restore();

  const eyeY = 0.02 + p.lookY * 0.03, eyeDX = 0.25, ew = 0.085, eh = 0.14 * p.eyeOpen * (1 - p.blink * 0.95);
  for (const sx of [-1, 1]) {
    const cx = sx * eyeDX + p.lookX * 0.04, cy = eyeY;
    g.save();
    // lids: a slanted top lid (squint, inner corner low when angry) clips the ink oval
    g.beginPath();
    const tilt = p.browAng / 30 * 0.5 * p.squint;                       // inner side lower
    const topIn = cy + eh * (1 - p.squint * 0.9) - tilt * 0.06, topOut = cy + eh * (1 - p.squint * 0.55) + tilt * 0.02;
    const bot = cy - eh * (1 - p.squint * 0.25);
    const xi = cx - sx * ew * 1.6, xo = cx + sx * ew * 1.6;
    g.moveTo(X(xi), Y(topIn)); g.lineTo(X(xo), Y(topOut)); g.lineTo(X(xo), Y(bot - 0.2)); g.lineTo(X(xi), Y(bot - 0.2)); g.closePath();
    g.clip();
    g.fillStyle = INK; g.beginPath(); g.ellipse(X(cx), Y(cy), L(ew), L(Math.max(0.004, eh)), 0, 0, 7); g.fill();
    // highlight + the red dot of the incoming ball
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(X(cx + 0.025), Y(cy + eh * 0.45), L(0.022), 0, 7); g.fill();
    g.beginPath(); g.arc(X(cx - 0.03), Y(cy - eh * 0.35), L(0.01), 0, 7); g.fill();
    if (p.redDot > 0) { g.fillStyle = '#E2453C'; g.beginPath(); g.arc(X(cx - 0.012), Y(cy + 0.005), L(0.012 + 0.016 * p.redDot), 0, 7); g.fill(); }
    g.restore();
    // lid line over a squint
    if (p.squint > 0.3) {
      g.strokeStyle = INK; g.lineWidth = L(0.022);
      g.beginPath(); g.moveTo(X(xi + sx * 0.035), Y(topIn - 0.004)); g.lineTo(X(xo - sx * 0.02), Y(topOut)); g.stroke();
    }
  }
  // brows: thick rounded bars, inner ends drop with anger
  for (const sx of [-1, 1]) {
    const cx = sx * 0.25, cy = 0.27 + p.browY - p.squint * 0.03;
    const a = -(p.browAng * Math.PI / 180) * sx;
    g.save(); g.translate(X(cx), Y(cy)); g.rotate(a);
    g.fillStyle = INK; rr(g, -L(0.13), -L(0.034), L(0.26), L(0.068), L(0.034)); g.fill();
    g.restore();
  }
  // mouth
  const mw = p.mouthW, my = -0.36, cv = p.curve * 0.05;
  g.strokeStyle = INK; g.lineWidth = L(0.024);
  if (p.open < 0.05) {
    g.beginPath(); g.moveTo(X(-mw / 2), Y(my + cv)); g.quadraticCurveTo(X(0), Y(my - cv), X(mw / 2), Y(my + cv)); g.stroke();
  } else {
    g.fillStyle = '#5A2230'; g.beginPath(); g.ellipse(X(0), Y(my), L(mw / 2), L(0.05 * p.open), 0, 0, 7); g.fill(); g.stroke();
  }
  // sweat drop
  if (p.sweat > 0.02) drawSweat(g, X(0.58), Y(0.36 - p.sweatY * 0.2), L(0.07) * p.sweat);
}

function drawSweat(g, x, y, s) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#BFE6FF'; g.strokeStyle = '#2B4A6A'; g.lineWidth = s * 0.16;
  g.beginPath(); g.moveTo(0, -s * 1.3); g.bezierCurveTo(s * 0.9, 0, s * 0.8, s, 0, s); g.bezierCurveTo(-s * 0.8, s, -s * 0.9, 0, 0, -s * 1.3);
  g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(-s * 0.25, s * 0.2, s * 0.14, s * 0.26, 0.3, 0, 7); g.fill();
  g.restore();
}

// ---------- Brick: a sculpted head with a real nose, so the drawn layer is eyes, brows, mouth and creases
function drawBrick(g, S, p) {
  const X = u => S / 2 + u * S / 2, Y = v => S / 2 - v * S / 2, L = u => u * S / 2;
  g.clearRect(0, 0, S, S);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const eyeY = 0.08, eyeDX = 0.34;
  for (const sx of [-1, 1]) {
    const cx = sx * eyeDX, ew = 0.17, eh = 0.095 * p.eyeOpen * (1 - p.blink);
    const asym = sx > 0 ? p.asym : 0;                                  // smug: one eye narrower
    const sq = clamp(p.squint + asym * 0.25);
    g.save();
    const tilt = (p.browAng / 30) * 0.035;
    const topIn = eyeY + eh * (1 - sq * 0.8) - tilt, topOut = eyeY + eh * (1 - sq * 0.4) + tilt * 0.3, bot = eyeY - eh * (1 - sq * 0.35);
    const xi = cx - sx * ew, xo = cx + sx * ew;
    g.beginPath();
    g.moveTo(X(xi), Y(eyeY));
    g.quadraticCurveTo(X(cx), Y(topIn + (topOut - topIn) * 0.5 + 0.02), X(xo), Y(eyeY + 0.004));
    g.quadraticCurveTo(X(cx), Y(bot - 0.012), X(xi), Y(eyeY));
    g.closePath();
    g.fillStyle = '#F6F1EA'; g.fill();
    g.save(); g.clip();
    // iris + pupil
    const ix = cx + p.lookX * 0.05 + sx * -0.008, iy = eyeY + p.lookY * 0.03;
    g.fillStyle = '#3E6A52'; g.beginPath(); g.arc(X(ix), Y(iy), L(0.07), 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(X(ix), Y(iy), L(0.07 * p.pupil), 0, 7); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(X(ix + 0.024), Y(iy + 0.026), L(0.016), 0, 7); g.fill();
    // upper lid shadow
    g.fillStyle = 'rgba(60,30,30,0.25)'; g.fillRect(X(cx - 0.2), Y(topIn + 0.1), L(0.4), L(0.1 + 0.03));
    g.restore();
    g.strokeStyle = INK; g.lineWidth = L(0.032);
    g.beginPath(); g.moveTo(X(xi), Y(eyeY)); g.quadraticCurveTo(X(cx), Y(topIn + (topOut - topIn) * 0.5 + 0.02), X(xo), Y(eyeY + 0.004)); g.stroke();
    g.lineWidth = L(0.009);
    g.beginPath(); g.moveTo(X(xi + sx * 0.02), Y(eyeY - 0.005)); g.quadraticCurveTo(X(cx), Y(bot - 0.012), X(xo), Y(eyeY + 0.004)); g.stroke();
    // under-eye crease
    g.strokeStyle = 'rgba(90,40,40,0.35)'; g.lineWidth = L(0.008);
    g.beginPath(); g.moveTo(X(cx - sx * 0.06), Y(bot - 0.04)); g.quadraticCurveTo(X(cx), Y(bot - 0.06), X(cx + sx * 0.08), Y(bot - 0.035)); g.stroke();
    g.restore();
    // brow: heavy wedge, thicker at the inner end
    g.save(); g.translate(X(cx), Y(0.27 + p.browY + (sx > 0 ? asym * 0.03 : 0)));
    g.rotate(-(p.browAng * Math.PI / 180) * sx);
    g.fillStyle = '#3A2418';
    g.beginPath(); g.moveTo(-sx * L(0.2), L(0.045)); g.quadraticCurveTo(0, -L(0.05), sx * L(0.2), -L(0.01));
    g.lineTo(sx * L(0.19), L(0.03)); g.quadraticCurveTo(0, L(0.01), -sx * L(0.2), L(0.11)); g.closePath(); g.fill();
    g.restore();
  }
  // brow furrow when angry or scared
  if (Math.abs(p.browAng) > 12) {
    g.strokeStyle = 'rgba(80,35,30,0.45)'; g.lineWidth = L(0.012);
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(X(sx * 0.05), Y(0.33)); g.lineTo(X(sx * 0.03), Y(0.22)); g.stroke(); }
  }
  // mouth
  const mw = p.mouthW * 1.35, my = -0.42, cv = p.curve * 0.08, op = p.open * 0.13;
  const lx = -mw / 2, rx = mw / 2, ly = my + cv * (1 - (p.asym || 0) * 0.6), ry = my + cv * (1 + (p.asym || 0) * 0.4);
  g.save();
  g.beginPath();
  g.moveTo(X(lx), Y(ly));
  g.quadraticCurveTo(X(0), Y(my - cv * 0.2 + op * 0.25), X(rx), Y(ry));
  g.quadraticCurveTo(X(0), Y(my - cv * 0.6 - op), X(lx), Y(ly));
  g.closePath();
  g.fillStyle = '#4A1A22'; g.fill();
  g.save(); g.clip();
  if (p.teeth > 0) {
    g.fillStyle = '#F4F0E6'; g.fillRect(X(lx), Y(my + 0.2), L(mw), L(0.2 + op * 0.2 + 0.02) * (p.grit > 0.5 ? 1.6 : 0.55 + 0.45 * p.teeth));
    if (p.grit > 0.5) { g.fillStyle = '#4A1A22'; g.fillRect(X(lx), Y(my - op * 0.1 + 0.004), L(mw), L(0.008)); }
    g.strokeStyle = 'rgba(120,100,90,0.6)'; g.lineWidth = L(0.006);
    for (let i = 1; i < 7; i++) { const x = lx + mw * i / 7; g.beginPath(); g.moveTo(X(x), Y(my + 0.1)); g.lineTo(X(x), Y(my - op - 0.1)); g.stroke(); }
  }
  g.restore();
  g.strokeStyle = INK; g.lineWidth = L(0.018); g.stroke();
  g.restore();
  // smile creases
  g.strokeStyle = 'rgba(90,40,35,0.4)'; g.lineWidth = L(0.012);
  for (const sx of [-1, 1]) {
    const yy = sx < 0 ? ly : ry;
    g.beginPath(); g.moveTo(X(sx * (mw / 2 + 0.07)), Y(-0.17)); g.quadraticCurveTo(X(sx * (mw / 2 + 0.06)), Y(yy - 0.01), X(sx * (mw / 2 + 0.02)), Y(yy - 0.06)); g.stroke();
  }
  if (p.sweat > 0.02) drawSweat(g, X(0.52), Y(0.38 - p.sweatY * 0.25), L(0.075) * p.sweat);
}

export class Face {
  constructor(kind, size = 512) {
    this.kind = kind; this.S = size;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.NoColorSpace;
    this.tex.anisotropy = 4;
    this.key = '';
    this.set(EXPR.calm);
  }
  set(p) {
    const full = { ...DEF, ...p };
    const key = JSON.stringify(full, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v));
    if (key === this.key) return;
    this.key = key;
    (this.kind === 'brick' ? drawBrick : drawTheo)(this.g, this.S, full);
    this.tex.needsUpdate = true;
  }
}
