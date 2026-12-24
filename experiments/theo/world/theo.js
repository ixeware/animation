// Theo, the hero of the series. By the rule of the reference style he is the simplest and lightest thing in every
// frame: a ball of a head with a drawn face. What makes him ours: short black spiky hair, the charcoal track jacket with a wide
// orange stripe across the chest (the orange of every save / load effect), rolled sleeves, the plaster on his cheek,
// the June's Laundromat bag. Nothing is downloaded: every part is built here.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { tube, limb, limbP, bump, bez, lathe, ellipsoid, rbox, cyl } from '../engine/geo.js';
import { Figure, Hand } from '../engine/rig.js';
import { FaceDecal, decalGeo, headTex, INK, drop } from '../engine/faces.js';
import { canvasTex, lerp, clamp, DEG, TAU, noise1, smooth, srand, rr } from '../engine/util.js';
import { sneaker, shadeDecal } from './parts.js';
import { makeYoke } from './yoke.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const LOOK = { plaster: true };      // per-episode switches of his look

export const ORANGE = '#F28A1E';
const SKIN = '#F7ECE4', CHAR = '#3A3C47', CHAR_D = '#272832', WHITE = '#F1EEE6', PANTS = '#262831', HAIR = '#1E1A28';

// ---- face -------------------------------------------------------------------------------------------------------------
const BASE = { browIn: 0.30, browOut: 0.33, browY: 0, browL: 0, browR: 0, eye: 1, eyeS: 1, lid: 0, shut: 0, shutCurve: -0.6, lookX: 0, lookY: 0,
  mouthW: 0.15, mouthC: 0, mouthO: 0, mouthY: 0, teeth: 0, tongue: 0, sweat: 0, blush: 0, tear: 0, bags: 0.5, gloom: 0, shine: 1, big: 0, sleep: 0, drool: 0, tired: 0, hurt: 0, stare: 0 };
const F = o => ({ ...BASE, ...o });
export const THEO = {
  neutral: F({ lid: 0.22 }),
  sleepy: F({ lid: 0.5, browIn: 0.31, browOut: 0.30, mouthW: 0.11, mouthC: -0.01, bags: 1 }),
  yawn: F({ shut: 1, shutCurve: -0.7, browIn: 0.40, browOut: 0.36, mouthW: 0.15, mouthO: 0.21, mouthY: -0.05, tongue: 0.7, tear: 1, bags: 0.3 }),
  deadpan: F({ lid: 0.42, browIn: 0.285, browOut: 0.30, mouthW: 0.13, mouthC: -0.012, bags: 0.8 }),
  skeptic: F({ lid: 0.36, browIn: 0.25, browOut: 0.30, browL: 0.115, mouthW: 0.11, mouthC: -0.03, mouthY: 0.0, bags: 0.7 }),
  curious: F({ lid: 0.05, browIn: 0.36, browOut: 0.37, mouthW: 0.06, mouthO: 0.035, bags: 0.4 }),
  smirk: F({ lid: 0.3, browIn: 0.27, browOut: 0.33, mouthW: 0.13, mouthC: 0.04, bags: 0.5 }),
  dread: F({ eye: 1.1, eyeS: 0.74, browIn: 0.43, browOut: 0.36, mouthW: 0.09, mouthO: 0.03, sweat: 1, gloom: 0.8, shine: 0.7, bags: 0.9 }),
  resolve: F({ lid: 0.3, browIn: 0.15, browOut: 0.37, mouthW: 0.14, mouthC: -0.045, bags: 0.8 }),
  asleep: F({ shut: 1, sleep: 1, browIn: 0.27, browOut: 0.31, mouthW: 0.12, mouthC: 0.06, bags: 0.4, drool: 1 }),
  scream: F({ eye: 0.9, eyeS: 0.86, lid: 0.12, browIn: 0.14, browOut: 0.41, mouthW: 0.3, mouthO: 0.3, mouthY: -0.1, teeth: 1, tongue: 1, sweat: 0.6, bags: 0.6 }),
};
export function drawTheoFace(g, E) {
  const blink = clamp(E.blink ?? 0), shut = clamp(Math.max(E.shut, blink > 0.6 ? 0 : 0));
  for (const s of [-1, 1]) {
    const k = E.eyeS * (1 + E.big * 0.5);
    const ex = s * 0.305 + E.lookX * 0.03, ey = 0.02 + E.lookY * 0.03, rx = 0.083 * k, ry = 0.128 * E.eye * k * (1 - blink * 0.9) * (1 - shut);
    const lidY = ey + ry - 2 * ry * clamp(E.lid);       // everything above this is cut by the lid
    if (E.bags > 0.01 && shut < 0.5) {   // he never sleeps enough: a soft shade and a line under each eye
      g.strokeStyle = `rgba(120,96,128,${0.5 * E.bags})`; g.lineWidth = 0.014;
      g.beginPath(); g.ellipse(ex, ey - 0.128 * E.eye * k - 0.035, rx * 0.95, 0.03, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    }
    if (E.tired > 0.01 && shut < 0.5) {   // eleven nights without sleep: heavy violet sacks and two lines under them
      const y0 = ey - 0.128 * E.eye * k; g.save(); g.fillStyle = `rgba(126,96,158,${0.62 * E.tired})`; g.beginPath(); g.moveTo(ex - rx * 1.35, ey - 0.02); g.bezierCurveTo(ex - rx * 1.5, y0 - 0.12, ex + rx * 1.5, y0 - 0.12, ex + rx * 1.35, ey - 0.02); g.quadraticCurveTo(ex, y0 - 0.03, ex - rx * 1.35, ey - 0.02); g.fill(); g.strokeStyle = `rgba(74,52,104,${0.85 * E.tired})`; g.lineCap = 'round';
      for (const [q, l] of [[0.105, 1.2], [0.15, 0.8]]) { g.lineWidth = 0.014; g.beginPath(); g.moveTo(ex - rx * l, y0 - q * 0.35); g.quadraticCurveTo(ex, y0 - q, ex + rx * l, y0 - q * 0.35); g.stroke(); } g.restore();
    }
    if (E.stare > 0.01 && ry > 0.03) {   // wide awake: a white round behind the pupil, small red veins from its corners
      const a = clamp(E.stare), R1 = rx * 1.62, R2 = ry * 1.3; g.save(); g.globalAlpha = a; g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 0.017; g.beginPath(); g.ellipse(ex, ey, R1, R2, 0, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = '#C8504E'; g.lineCap = 'round'; for (const [q, l, w] of [[-0.35, 0.42, 0.011], [0.12, 0.5, 0.013], [0.55, 0.36, 0.009], [2.75, 0.4, 0.011], [3.2, 0.46, 0.012], [3.7, 0.34, 0.009]]) { const x0 = ex + Math.cos(q) * R1 * 0.97, y0 = ey + Math.sin(q) * R2 * 0.97, x1 = ex + Math.cos(q + 0.12) * R1 * (1 - l * 0.7), y1 = ey + Math.sin(q + 0.12) * R2 * (1 - l * 0.7); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 0.014, x1, y1); g.stroke(); } g.restore();
    }
    if (ry > 0.006) {
      g.save();
      g.beginPath(); g.rect(ex - 0.3, ey - 0.4, 0.6, lidY - (ey - 0.4)); g.clip();
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill();
      if (E.big > 0.01) {   // close-up eye: dark iris with a warm ring
        g.fillStyle = `rgba(120,78,60,${0.9 * E.big})`; g.beginPath(); g.ellipse(ex, ey - ry * 0.12, rx * 0.74, ry * 0.74, 0, 0, TAU); g.fill();
        g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey - ry * 0.05, rx * 0.46, ry * 0.5, 0, 0, TAU); g.fill();
      }
      if (E.shine > 0 && ry > 0.03) {
        g.fillStyle = `rgba(255,255,255,${E.shine})`;
        g.beginPath(); g.ellipse(ex - 0.028 * k, ey + ry * 0.36, 0.024 * (1 + E.big) * k, 0.03 * (1 + E.big) * k, 0, 0, TAU); g.fill();
        if (E.big > 0.3) { g.beginPath(); g.ellipse(ex + 0.03, ey - ry * 0.45, 0.012, 0.014, 0, 0, TAU); g.fill(); }
      }
      if (E.ring > 0.01) {   // a light that wakes in the eye: an orange ring
        g.globalAlpha = E.ring; g.strokeStyle = '#FF8A1E'; g.lineWidth = 0.03 * k; g.beginPath(); g.ellipse(ex, ey, rx * 0.72, ry * 0.8, 0, 0, TAU); g.stroke(); g.strokeStyle = '#FFE3A8'; g.lineWidth = 0.007 * k; g.beginPath(); g.ellipse(ex, ey, rx * 0.72, ry * 0.8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
      }
      g.restore();
      if (E.lid > 0.02 || blink > 0.02) {   // flat upper lid
        g.strokeStyle = INK; g.lineWidth = 0.034; g.beginPath();
        const half = Math.sqrt(Math.max(0, 1 - Math.pow((lidY - ey) / Math.max(ry, 1e-3), 2))) * rx + 0.022;
        g.moveTo(ex - half, lidY - s * 0.004); g.lineTo(ex + half, lidY + s * 0.004); g.stroke();
      }
    }
    if (E.sleep > 0.01) {   // asleep: a swelling arc that hangs like a hammock, thin at both ends; flut lifts it a hair (a dream, the moment before he wakes)
      const w = 0.155 * (E.sleepW ?? 1), d = 0.07 * E.sleep, th = 0.052, y0 = ey - 0.012 + 0.02 * (E.flut || 0); g.fillStyle = INK; g.beginPath(); g.moveTo(ex - w, y0 + 0.012); g.quadraticCurveTo(ex, y0 - d * 1.75 - th * 0.3, ex + w, y0 + 0.012); g.quadraticCurveTo(ex, y0 - d * 1.75 + th * 1.35, ex - w, y0 + 0.012); g.closePath(); g.fill();
      g.strokeStyle = INK; g.lineWidth = 0.016; for (const q of E.lash ? [0.55, 0.85, 1.12] : []) { const a = s * q; g.beginPath(); g.moveTo(ex + a * w * 0.86, y0 - d * 0.8 * (1 - q * q * 0.6)); g.lineTo(ex + a * w * 1.12, y0 - d * 0.8 * (1 - q * q * 0.6) - 0.045); g.stroke(); }
    } else if (shut > 0.02 || ry <= 0.006) {   // eyes squeezed shut: one thick arc
      g.strokeStyle = INK; g.lineWidth = 0.04; g.globalAlpha = Math.max(shut, ry <= 0.006 ? 1 : 0);
      const c = E.shutCurve * 0.06;
      g.beginPath(); g.moveTo(ex - 0.1, ey - 0.02 - c * 0.4); g.quadraticCurveTo(ex, ey - 0.02 + c * 1.6, ex + 0.1, ey - 0.02 - c * 0.4); g.stroke();
      g.globalAlpha = 1;
    }
    if (E.tear > 0.01 && s > 0) drop(g, ex + 0.135, ey - 0.07, 0.034, E.tear);
    // brow: thick stroke; the inner end drops for a glare, one side can lift on its own
    const lift = s > 0 ? E.browL : E.browR, bi = E.browIn + E.browY + lift * 0.75, bo = E.browOut + E.browY + lift;
    g.strokeStyle = INK; g.lineWidth = 0.068; g.beginPath(); g.moveTo(s * 0.125, bi); g.quadraticCurveTo(s * 0.3, (bi + bo) / 2 + 0.018 + lift * 0.35, s * 0.47, bo); g.stroke();
  }
  if (E.veil > 0.01) {   // the head hangs: the hair throws its shade over the eyes
    g.fillStyle = `rgba(74,62,116,${0.62 * E.veil})`; g.beginPath(); g.moveTo(-1.1, 1.1); g.lineTo(1.1, 1.1); g.lineTo(1.1, -0.16); for (let i = 0; i <= 9; i++) g.lineTo(0.95 - i * 0.211, i % 2 ? -0.02 : -0.17); g.lineTo(-1.1, -0.1); g.closePath(); g.fill();
  }
  if (E.gloom > 0.01) {   // dread: hatching hangs from the top of his face
    g.strokeStyle = `rgba(70,62,110,${0.6 * E.gloom})`; g.lineWidth = 0.016;
    for (let i = 0; i < 13; i++) { const x = -0.6 + i * 0.1, l = 0.1 + 0.11 * Math.abs(Math.sin(i * 2.3)); g.beginPath(); g.moveTo(x, 0.9 - Math.abs(x) * 0.35); g.lineTo(x, 0.9 - Math.abs(x) * 0.35 - l * E.gloom - 0.22); g.stroke(); }
  }
  // mouth
  g.strokeStyle = INK; g.lineWidth = 0.036;
  const my = -0.37 + E.mouthY, w = E.mouthW, o = E.mouthO;
  if (o > 0.02) {
    const path = () => { g.beginPath(); g.moveTo(-w, my + o * 0.55); g.bezierCurveTo(-w * 0.9, my + o * 1.12, w * 0.9, my + o * 1.12, w, my + o * 0.55); g.bezierCurveTo(w * 1.12, my - o * 0.9, w * 0.5, my - o * 1.05, 0, my - o * 1.05); g.bezierCurveTo(-w * 0.5, my - o * 1.05, -w * 1.12, my - o * 0.9, -w, my + o * 0.55); g.closePath(); };
    g.save(); path(); g.fillStyle = '#4A1826'; g.fill(); g.clip();
    if (E.tongue > 0.01) { g.fillStyle = '#E2707A'; g.beginPath(); g.ellipse(0.01, my - o * 0.95, w * 0.62, o * 0.55 * E.tongue, 0, 0, TAU); g.fill(); g.strokeStyle = '#B04C5C'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0.01, my - o * 0.95 + o * 0.5 * E.tongue); g.lineTo(0.01, my - o * 0.6); g.stroke(); }
    if (E.teeth > 0.01) { g.fillStyle = '#FBF7EE'; g.fillRect(-w * 1.2, my + o * (1.15 - 0.42 * E.teeth), w * 2.4, o * 0.6); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 0.036; path(); g.stroke();
  } else { g.beginPath(); g.moveTo(-w + 0.01, my + E.mouthC * 0.5); g.quadraticCurveTo(0.01, my - E.mouthC * 1.5, w + 0.01, my + E.mouthC * 0.5); g.stroke(); }
  // plaster on his left cheek (LOOK.plaster false: an episode where nothing has ever hit him)
  if (LOOK.plaster) {
  g.save(); g.translate(0.56, -0.2); g.rotate(-24 * DEG);
  g.fillStyle = '#E9C9A0'; g.strokeStyle = '#B48A62'; g.lineWidth = 0.012;
  g.beginPath(); g.roundRect(-0.135, -0.05, 0.27, 0.1, 0.045); g.fill(); g.stroke();
  g.fillStyle = '#F4E2C4'; g.beginPath(); g.roundRect(-0.05, -0.05, 0.1, 0.1, 0.01); g.fill(); g.stroke();
  g.fillStyle = '#B48A62'; for (const dx of [-0.1, -0.075, 0.075, 0.1]) for (const dy of [-0.02, 0.02]) { g.beginPath(); g.arc(dx, dy, 0.006, 0, TAU); g.fill(); }
  g.restore();
  }
  if (E.hurt > 0.01) {   // after a beating: a bruise on the right cheekbone, scratches (from 1), a plaster on the forehead (3); no blood
    const a = clamp(E.hurt); g.save(); g.fillStyle = `rgba(150,96,160,${0.5 * a})`; g.beginPath(); g.ellipse(-0.56, -0.13, 0.15, 0.1, 0.35, 0, TAU); g.fill(); g.strokeStyle = `rgba(96,54,120,${0.8 * a})`; g.lineWidth = 0.013; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-0.67 + i * 0.05, -0.09 + i * 0.004); g.lineTo(-0.64 + i * 0.05, -0.18 + i * 0.012); g.stroke(); }
    if (E.hurt > 1) { const b = clamp(E.hurt - 1); g.globalAlpha = b; if (E.hurt > 2.5) { g.save(); g.translate(-0.3, 0.56); g.rotate(16 * DEG); g.fillStyle = '#E9C9A0'; g.strokeStyle = '#B48A62'; g.lineWidth = 0.012; g.beginPath(); g.roundRect(-0.13, -0.045, 0.26, 0.09, 0.04); g.fill(); g.stroke(); g.fillStyle = '#F4E2C4'; g.beginPath(); g.roundRect(-0.045, -0.045, 0.09, 0.09, 0.01); g.fill(); g.stroke(); g.restore(); } g.strokeStyle = '#8A4A5A'; g.lineWidth = 0.014; for (const [x, y, l, q] of [[0.2, 0.6, 0.1, -0.5], [0.24, 0.57, 0.08, -0.5], [0.42, -0.42, 0.09, 0.7], [-0.2, -0.56, 0.07, 0.2]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(q), y + l * Math.sin(q)); g.stroke(); } }
    g.restore();
  }
  if (E.blush > 0.01) { g.fillStyle = `rgba(240,120,130,${0.4 * E.blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.5, -0.17, 0.11, 0.06, 0, 0, TAU); g.fill(); } }
  if (E.drool > 0.01) {   // a thread from the corner of the mouth, with a bead at its end
    const x = w * 0.62, y0 = my + E.mouthC * 0.1 - 0.02, l = 0.15 * E.drool; g.fillStyle = '#CFE6FA'; g.strokeStyle = '#6E7FA8'; g.lineWidth = 0.009; g.beginPath(); g.moveTo(x - 0.016, y0); g.quadraticCurveTo(x - 0.012, y0 - l * 0.6, x - 0.021, y0 - l); g.bezierCurveTo(x - 0.03, y0 - l - 0.045, x + 0.03, y0 - l - 0.045, x + 0.021, y0 - l); g.quadraticCurveTo(x + 0.01, y0 - l * 0.6, x + 0.014, y0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 0.006, y0 - l - 0.006, 0.007, 0.011, 0, 0, TAU); g.fill();
  }
  if (E.sweat > 0.01) drop(g, -0.62, 0.3 - E.sweat * 0.12, 0.07, E.sweat);
}

// ---- costume textures ---------------------------------------------------------------------------------------------------
const TY0 = -0.33, TY1 = 0.2;   // torso lathe height range; the texture is laid out in model heights
function jacketTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    const Y = y => (1 - (y - TY0) / (TY1 - TY0)) * h;
    g.fillStyle = CHAR; g.fillRect(0, 0, w, h);
    // lighter side panels under the arms (u = 0.25 is his left side, 0.75 his right)
    g.fillStyle = '#474A57';
    for (const u of [0.25, 0.75]) { g.beginPath(); g.moveTo((u - 0.045) * w, Y(0.14)); g.lineTo((u + 0.045) * w, Y(0.14)); g.lineTo((u + 0.075) * w, h); g.lineTo((u - 0.075) * w, h); g.closePath(); g.fill(); }
    // the chest stripe: wide orange band between two thin white lines
    const a = Y(0.074), b = Y(-0.008), e = 13;
    g.fillStyle = WHITE; g.fillRect(0, a - e, w, b - a + 2 * e);
    g.fillStyle = ORANGE; g.fillRect(0, a, w, b - a);
    g.fillStyle = 'rgba(190,84,16,0.55)'; g.fillRect(0, b - 12, w, 12);                 // a darker lower edge: drawn, not printed
    // ribbed hem
    g.fillStyle = CHAR_D; g.fillRect(0, Y(-0.268), w, h - Y(-0.268));
    g.strokeStyle = 'rgba(12,12,18,0.7)'; g.lineWidth = 5; for (let i = 0; i < 96; i++) { const x = (i + 0.5) / 96 * w; g.beginPath(); g.moveTo(x, Y(-0.272)); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = WHITE; g.fillRect(0, Y(-0.262), w, 9);
    // zipper down the front (u = 0 and u = 1 meet there)
    for (const x of [0, w]) {
      g.fillStyle = CHAR_D; g.fillRect(x - 20, 0, 40, h);
      g.fillStyle = '#D9D6CE'; g.fillRect(x - 7, 0, 14, h);
      g.fillStyle = '#8D8A86'; for (let y = 6; y < h; y += 15) g.fillRect(x - 7, y, 14, 5);
    }
    g.fillStyle = '#EDEAE2'; g.strokeStyle = '#1B1A22'; g.lineWidth = 5;
    for (const x of [0, w]) { g.beginPath(); g.roundRect(x - 13, Y(0.135), 26, 58, 8); g.fill(); g.stroke(); }
    // drawn folds: ink strokes where the cloth bunches (sides of the waist, under the arms, across the belly)
    const fold = (x0, y0, x1, y1, bend, lw = 9, al = 0.5) => { g.strokeStyle = `rgba(16,15,24,${al})`; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 * w, Y(y0)); g.quadraticCurveTo((x0 + x1) / 2 * w + bend, (Y(y0) + Y(y1)) / 2 + Math.abs(bend) * 0.6, x1 * w, Y(y1)); g.stroke(); };
    for (const s of [1, -1]) {
      const u = x => (s > 0 ? x : 1 - x);
      fold(u(0.165), -0.1, u(0.225), -0.19, 18 * s); fold(u(0.19), -0.045, u(0.25), -0.12, 14 * s, 7, 0.42); fold(u(0.2), -0.2, u(0.245), -0.255, 10 * s, 7, 0.42);
      fold(u(0.3), -0.09, u(0.34), -0.2, -12 * s, 8, 0.45); fold(u(0.06), -0.2, u(0.12), -0.235, 8 * s, 6, 0.36); fold(u(0.215), 0.13, u(0.19), 0.09, -6 * s, 7, 0.45);
      fold(u(0.035), -0.12, u(0.085), -0.15, 6 * s, 5, 0.3); fold(u(0.4), -0.14, u(0.47), -0.2, 10 * s, 7, 0.38);
    }
    // soft worn patches so the flat colour is not dead
    const r = srand(41);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rr(r, 0.012, 0.03)})`; g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 30, 120), rr(r, 8, 26), rr(r, -0.4, 0.4), 0, TAU); g.fill(); }
  });
}
// track pants: dark with a white side stripe (tube uv: u = 0 is the limb's local +X)
function pantsTex(at) {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = PANTS; g.fillRect(0, 0, w, h);
    g.fillStyle = WHITE; for (const x of [at * w, at * w + w, at * w - w]) g.fillRect(x - 11, 0, 22, h);
    g.fillStyle = PANTS; for (const x of [at * w, at * w + w, at * w - w]) g.fillRect(x - 3, 0, 6, h);
  }, { mip: true });
}
function bagTex() {
  return canvasTex(1024, 768, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ORANGE;
    g.font = "190px Pacifico"; g.fillText("June's", w / 2, h * 0.3);
    g.font = "108px Bebas"; g.fillStyle = '#3A3C47'; g.fillText('L A U N D R O M A T', w / 2, h * 0.58);
    g.strokeStyle = ORANGE; g.lineWidth = 12; g.beginPath(); g.moveTo(w * 0.14, h * 0.72); g.lineTo(w * 0.86, h * 0.72); g.stroke();
    g.font = "58px Bebas"; g.fillStyle = '#6B6E7A'; g.fillText('WASH · DRY · FOLD   SINCE 1989', w / 2, h * 0.84);
  });
}

// ---- the model ----------------------------------------------------------------------------------------------------------
// hair: 'spiky' (the series look: short black hair in loose spikes, as in the first demo; the person asked for
// normal hair, 2026-12-09) or 'curl' (bare ball head with one thick curl, the first idea, rejected)
// body 2 (the Miko-like build): a neck you can see, sloped shoulders with deltoids, a chest under the jacket, muscle in the
// forearms, knees and calves, softer hands with a thumb pad and knuckles. An episode sets THEO_BODY.v = 2 before the cast is made.
export const THEO_BODY = { v: 1 };
export function makeTheo({ hair = 'spiky', bag = true, lite = false, body = THEO_BODY.v } = {}) {
  const R = 0.175, B2 = body === 2;
  const f = new Figure({ hipH: 0.80, hipW: 0.07, hipDrop: -0.035, spine: 0.27, shoulder: [0.13, 0.112, 0], neck: [0, 0.165, 0.004], headUp: B2 ? 0.25 : 0.19,
    upperArm: 0.235, foreArm: 0.215, thigh: 0.385, shin: 0.36, ankleH: 0.065 });
  const OL = { w: 0.0085, min: 1.4, max: 4.6 }, OLT = { w: 0.006, min: 1.1, max: 3.4 };
  const RIM = { rim: 0.2, rimColor: '#DCE6FF' };
  const char = toonMat({ color: CHAR, ...RIM }), charD = toonMat({ color: CHAR_D, ...RIM }), white = toonMat({ color: WHITE, rim: 0.1 }), skin = toonMat({ color: SKIN, rim: 0.12, bands: [-0.3, 0.05, 0.62] });
  const orange = toonMat({ color: ORANGE, rim: 0.12 });

  // pelvis + legs
  const pantsM = toonMat({ color: PANTS, ...RIM });
  const pel = part(ellipsoid(0.112, 0.1, 0.088), pantsM, { outline: OL }); pel.position.y = -0.03; f.pelvis.add(pel);
  for (const n of ['L', 'R']) {
    const m = toonMat({ map: pantsTex(n === 'L' ? 0.5 : 0), ...RIM });
    if (B2) {
      f['th' + n].add(part(limbP(0.385, u => 0.066 - 0.015 * u + 0.004 * bump(u, 0.3, 0.3), { seg: 18 }), m, { outline: OL }));
      const shin = part(limbP(0.36, u => 0.046 + 0.008 * bump(u, 0.27, 0.2) - 0.008 * u, { seg: 18, sz: 1.06 }), m, { outline: OL }); f['sh' + n].add(shin);
      const kneeCap = part(ellipsoid(0.04, 0.05, 0.03), pantsM, { outline: OL }); kneeCap.position.set(0, 0.012, 0.024); kneeCap.userData.inkWith = shin; f['sh' + n].add(kneeCap);
    } else {
    f['th' + n].add(part(limb(0.385, 0.064, 0.052, { seg: 16 }), m, { outline: OL }));
    f['sh' + n].add(part(limb(0.36, 0.052, 0.046, { seg: 16 }), m, { outline: OL }));
    }
    const cuff = part(cyl(0.05, 0.046, 0.04, 16), charD, { outline: OL }); cuff.position.y = 0.33; f['sh' + n].add(cuff);
    f['foot' + n].add(sneaker({ accent: ORANGE, outline: OL }));
  }
  // track jacket
  const torsoG = B2 ? lathe([[0.001, -0.33], [0.095, -0.33], [0.112, -0.32], [0.116, -0.29], [0.112, -0.2], [0.116, -0.1], [0.124, -0.02], [0.132, 0.05], [0.133, 0.09],
    [0.125, 0.124], [0.108, 0.15], [0.088, 0.168], [0.072, 0.182], [0.062, 0.194], [0.001, 0.2]], { seg: 48, sz: 0.7, uvY: true })
    : lathe([[0.001, -0.33], [0.092, -0.33], [0.121, -0.32], [0.128, -0.29], [0.1265, -0.2], [0.124, -0.08], [0.1275, 0.0], [0.1295, 0.06],
    [0.127, 0.095], [0.117, 0.128], [0.094, 0.16], [0.066, 0.183], [0.054, 0.2], [0.001, 0.2]], { seg: 40, sz: 0.74, uvY: true });
  if (B2) {      // the chest pushes the jacket out in front, the shoulder blades behind
    const pos = torsoG.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ax = Math.abs(x);
      if (z > 0) pos.setZ(i, z + 0.011 * bump(y, 0.065, 0.05) * (0.55 + 0.45 * smooth(clamp((ax - 0.008) / 0.04))) * (1 - smooth(clamp((ax - 0.1) / 0.035))));
      else pos.setZ(i, z - 0.006 * bump(y, 0.075, 0.05) * smooth(clamp((ax - 0.01) / 0.05)) * (1 - smooth(clamp((ax - 0.1) / 0.03))));
    }
    torsoG.computeVertexNormals();
  }
  const torso = part(torsoG, toonMat({ map: jacketTex(), ...RIM }), { outline: OL });
  f.chest.add(torso);
  const hem = part(new THREE.TorusGeometry(0.117, 0.016, 10, 32), charD, { outline: OL }); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.74, 1); hem.position.y = -0.318; f.chest.add(hem);
  // stand collar, open at the front, white inside
  let yoke = null;
  if (B2) {
    // a low collar open in front: the neck, the hollow of the throat and the collarbones show
    const arc = []; for (let i = 0; i <= 24; i++) { const a = lerp(42, 318, i / 24) * DEG; arc.push(V(Math.sin(a) * 0.066, 0.186 + 0.006 * Math.cos(a) - 0.01 * smooth(clamp((Math.cos(a) - 0.3) / 0.5)), Math.cos(a) * 0.05)); }
    f.chest.add(part(tube(arc, 0.0105, { seg: 10, capSteps: 3 }), charD, { outline: OL }));
    const vg = ellipsoid(0.05, 0.036, 0.011, 24, 14), vp = vg.getAttribute('position');
    for (let i = 0; i < vp.count; i++) { const y = vp.getY(i); if (y < 0) vp.setX(i, vp.getX(i) * (1 + y / 0.04)); }
    vg.computeVertexNormals();
    const vee = part(vg, skin, { outline: false }); vee.position.set(0, 0.178, 0.05); vee.rotation.x = -0.32; f.chest.add(vee);
    vee.userData.veeOf = true;
    f.chest.userData.collarbones = [[V(-0.006, 0.185, 0.058), V(-0.03, 0.19, 0.054), V(-0.05, 0.195, 0.046)], [V(0.006, 0.185, 0.058), V(0.03, 0.19, 0.054), V(0.05, 0.195, 0.046)]];
    // the neck as Miko draws it (world/yoke.js): 3 cm of it straight under the ball (it follows the head's tilt and leans back a
    // little, so the head's whole circle shows over it), the head's shadow painted across its top, flaring out inside the jacket
    yoke = makeYoke(f, { r: 0.047, yv: 0.2, prof: [[0, 0.047], [0.01, 0.049], [0.02, 0.053], [0.035, 0.064]], sz: 0.9, follow: 0.5, back: 0.03,
      band: { y: 0.224, slope: 0, soft: 0.0015 }, lift: [0, 0] }, toonMat({ color: SKIN, rim: 0.12, bands: [-0.3, 0.05, 0.62], shadeAttr: true }), { outline: OLT });
    f.chest.traverse(o => { if (o.userData.veeOf) o.userData.inkWith = yoke.mesh; });      // the throat in the open collar and the neck: one drawn shape
  } else {
  const collarG = lathe([[0.05, 0.0], [0.07, 0.0], [0.073, 0.03], [0.0705, 0.058], [0.07, 0.0585], [0.058, 0.064], [0.052, 0.05], [0.05, 0.0]], { seg: 28, sz: 0.9, color: y => (y > 0.0583 ? WHITE : CHAR) });
  const collar = part(collarG, toonMat({ vertexColors: true, ...RIM }), { outline: OL }); collar.position.set(0, 0.176, 0.002); collar.rotation.x = -0.1; f.chest.add(collar);
  const neck = part(cyl(0.036, 0.04, 0.09, 14), skin, { outline: false }); neck.position.set(0, 0.215, 0.002); f.chest.add(neck);
  }
  // arms: sleeves rolled to the elbow, the chest stripe continues over the upper arm
  const band = (y0, y1, r0, r1, mat) => part(tube([V(0, y0, 0), V(0, y1, 0)], [r0, r1], { seg: 16, cap: [false, false], up: V(1, 0, 0) }), mat, { outline: false });
  const rUA = u => 0.05 - 0.009 * u + 0.004 * bump(u, 0.42, 0.22), rFA = u => 0.03 + 0.006 * bump(u, 0.2, 0.22) - 0.005 * u;
  for (const n of ['L', 'R']) {
    if (B2) {
      f['ua' + n].add(part(limbP(0.235, rUA, { seg: 18, sz: 0.95 }), char, { outline: OL }));
      const delt = part(ellipsoid(0.055, 0.068, 0.052), char, { outline: OL }); delt.position.set(0, 0.016, 0); delt.userData.inkWith = torso; f['ua' + n].add(delt);      // the shoulder: deltoid under the jacket
      const r0 = y => rUA(y / 0.235) + 0.0008;
      f['ua' + n].add(band(0.05, 0.118, r0(0.05), r0(0.118), orange), band(0.04, 0.05, r0(0.04) + 0.0003, r0(0.05) + 0.0003, white), band(0.118, 0.128, r0(0.118), r0(0.128), white));
      f['fa' + n].add(part(limbP(0.215, rFA, { seg: 16, sx: 1.1, sz: 0.88 }), skin, { outline: OL }));
      const roll = part(tube([V(0, -0.012, 0), V(0, 0.012, 0), V(0, 0.04, 0)], [0.046, 0.049, 0.045], { seg: 16, up: V(1, 0, 0) }), white, { outline: OL }); f['fa' + n].add(roll);
    } else {
    f['ua' + n].add(part(limb(0.235, 0.051, 0.046, { seg: 16 }), char, { outline: OL }));
    f['ua' + n].add(band(0.05, 0.118, 0.0517, 0.0502, orange), band(0.04, 0.05, 0.0521, 0.0519, white), band(0.118, 0.128, 0.0504, 0.0502, white));
    f['fa' + n].add(part(limb(0.215, 0.041, 0.037, { seg: 14 }), skin, { outline: OL }));
    const roll = part(tube([V(0, -0.012, 0), V(0, 0.012, 0), V(0, 0.04, 0)], [0.051, 0.054, 0.052], { seg: 16, up: V(1, 0, 0) }), white, { outline: OL }); f['fa' + n].add(roll);
    f['fa' + n].add(band(0.05, 0.057, 0.0445, 0.0435, charD));
    }
    if (lite) { const mit = part(ellipsoid(0.04, 0.055, 0.03), skin, { outline: OLT }); mit.position.y = 0.05; f['hand' + n].add(mit); }
    else { const hm = new Hand({ scale: 0.86, color: SKIN, chunky: B2 ? 1.0 : 1.2, left: n === 'L', outline: OLT, soft: B2 }); f['hand' + n].add(hm.group); f['hand' + n + 'Model'] = hm; }
  }
  // head
  const skull = new THREE.Group(); skull.scale.setScalar(R); skull.position.y = f.dim.headUp; f.head.add(skull);
  const tooth = (x, period) => Math.abs((((x / period) % 1) + 1) % 1 - 0.5) * 2;
  const hairline = th => {
    if (hair !== 'spiky') return 200;      // bare ball
    const a = Math.abs(th);
    const base = a < 55 ? lerp(49, 40, a / 55) : a < 100 ? lerp(40, 4, (a - 55) / 45) : lerp(4, -24, (a - 100) / 80);
    return base - (a < 75 ? 15 : a < 115 ? 10 : 6) * tooth(th + 8, 27) + (a < 70 ? 3.5 * Math.sin(th * 0.13 + 1) : 0);
  };
  const headGeo = new THREE.SphereGeometry(1, 72, 54);
  const HOL = { w: 0.0125, min: 2.2, max: 7.5 };
  // three soft tones and light that wraps round the ball: his head stays the lightest thing in the frame from any side
  const headMat = toonMat({ map: headTex(SKIN, HAIR, hairline), rim: 0.1, bands: [-0.42, 0.02, 0.6] });
  const head = part(headGeo, headMat, { outline: HOL }); skull.add(head);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.12, push: 0.004, ext: 1.08 }), drawTheoFace, { size: lite ? 512 : 2048, ext: 1.08 }); skull.add(face.mesh);
  const hairM = toonMat({ color: HAIR, rim: 0.55, rimColor: '#7A70B8' });
  const spikes = [];
  // the curl: one thick lock that climbs off the top of his head and hooks forward
  const curlG = new THREE.Group(); curlG.position.set(0.0, 0.93, 0.03); skull.add(curlG);
  if (hair === 'curl') {
    const tilt = new THREE.Group(); tilt.rotation.y = 38 * DEG; curlG.add(tilt);
    const P = [[0, -0.08, 0, 0.15], [0, 0.14, -0.07, 0.145], [0, 0.37, -0.05, 0.13], [0.01, 0.55, 0.1, 0.115], [0.02, 0.6, 0.32, 0.1], [0.03, 0.5, 0.5, 0.086], [0.04, 0.32, 0.52, 0.073],
      [0.045, 0.2, 0.41, 0.062], [0.045, 0.21, 0.28, 0.05], [0.04, 0.31, 0.25, 0.036]];
    const c = new THREE.CatmullRomCurve3(P.map(p => V(p[0], p[1], p[2])), false, 'catmullrom', 0.5), N = 40, pts = c.getPoints(N);
    const rad = pts.map((_, i) => { const x = i / N * (P.length - 1), k = Math.min(P.length - 2, Math.floor(x)); return lerp(P[k][3], P[k + 1][3], x - k); });
    tilt.add(part(tube(pts, rad, { seg: 14, capSteps: 5 }), hairM, { outline: HOL }));
  }
  if (hair === 'spiky') {
    const g = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, 60 * DEG), pos = g.getAttribute('position'), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const th = Math.acos(clamp(v.y, -1, 1)) / (60 * DEG); v.multiplyScalar(lerp(1.055, 1.004, smooth(clamp((th - 0.7) / 0.3)))); pos.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const cap = part(g, hairM, { outline: HOL }); cap.rotation.x = -16 * DEG; skull.add(cap);
    const defs = [[[0.05, 0.97, -0.2], [0.2, 0.8, 0.35], 0.66, 0.2], [[0.1, 0.9, 0.42], [0.15, 0.8, 0.8], 0.32, 0.2], [[0.42, 0.86, 0.25], [0.65, 0.62, 0.5], 0.4, 0.21], [[-0.38, 0.88, 0.25], [-0.7, 0.6, 0.5], 0.37, 0.2],
      [[0.72, 0.66, -0.1], [1, 0.3, -0.1], 0.4, 0.21], [[-0.7, 0.68, -0.15], [-1, 0.32, -0.05], 0.4, 0.2], [[0.3, 0.74, -0.6], [0.5, 0.42, -0.9], 0.44, 0.21],
      [[-0.3, 0.72, -0.62], [-0.55, 0.4, -0.9], 0.42, 0.21], [[0, 0.5, -0.86], [0, 0.02, -1], 0.38, 0.21], [[0.62, 0.38, -0.68], [0.9, 0.0, -0.75], 0.34, 0.19],
      [[-0.64, 0.36, -0.67], [-0.9, -0.05, -0.75], 0.34, 0.19], [[-0.22, 0.93, 0.3], [-0.42, 0.85, 0.62], 0.29, 0.18],
      [[0.86, 0.3, -0.38], [1, -0.1, -0.4], 0.3, 0.18], [[-0.87, 0.28, -0.38], [-1, -0.12, -0.42], 0.3, 0.18]];
    defs.forEach(([b, tdir, len, r0], i) => {
      const B = V(...b).normalize().multiplyScalar(0.96), tip = V(...tdir).normalize().multiplyScalar(len), ctrl = V(...b).normalize().multiplyScalar(len * 0.62);
      const m = part(tube(bez(V(0, 0, 0), ctrl, tip, 8), u => r0 * Math.pow(1 - u, 0.85) + 0.004, { seg: 9, cap: [false, true], capSteps: 2 }), hairM, { outline: { w: 0.0125, min: 2.0, max: 7 } });
      m.position.copy(B); skull.add(m); spikes.push({ m, ph: i * 1.7, len });
    });
  }
  // the laundromat bag: hangs from a hand, always straight down, swings a little
  let bagG = null, bagHand = 'L';
  if (bag) {
    bagG = new THREE.Group(); f.root.add(bagG);
    const bm = toonMat({ color: '#F6F4EE', rim: 0.25, rimColor: '#FFFFFF', bands: [-0.2, 0.2, 0.75] });
    const bg = rbox(0.27, 0.3, 0.11, 0.05, 5), pos = bg.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), u = clamp((y + 0.15) / 0.3);
      const gather = lerp(1, 0.5, smooth(clamp((u - 0.55) / 0.45))), belly = 1 + 0.35 * Math.sin(u * Math.PI) * (1 - 0.5 * u);
      pos.setXYZ(i, x * gather * (1 + 0.06 * Math.sin(y * 40)), y, z * belly * lerp(1, 0.55, smooth(clamp((u - 0.6) / 0.4))));
    }
    bg.computeVertexNormals();
    const body = part(bg, bm, { outline: OL }); body.position.y = -0.3; bagG.add(body);
    for (const s of [-1, 1]) {
      const hg = tube(bez(V(s * 0.055, -0.165, 0.018 * s), V(s * 0.04, -0.06, 0.006 * s), V(0, -0.012, 0), 8), 0.0065, { seg: 6 });
      bagG.add(part(hg, bm, { outline: OLT }));
    }
    const lt = bagTex();
    for (const s of [1, -1]) {
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      logo.position.set(0, -0.31, s * 0.073); logo.rotation.y = s > 0 ? 0 : Math.PI; logo.userData.logo = true; body.parent.add(logo);
    }
  }

  let E = { ...THEO.neutral };
  const _w = new THREE.Vector3();
  const api = {
    fig: f, face, R, skull, curl: curlG, bag: bagG, headMat, E: () => E,
    setFace(e) { E = e; },
    holdBag(hand) { bagHand = hand; if (bagG) bagG.visible = !!hand; },
    // wind: gust 0..1 from the front of the head; bounce: extra kick on the curl (-1..1); shade: light level on the drawn face
    update(t, { wind = 0, blink = 0, shade = 1, cool = 1, bounce = 0, swing = 0 } = {}) {
      const k = 0.05 + wind * 0.4;
      curlG.rotation.set(-wind * 0.5 + bounce * 0.5 + noise1(t * (1.4 + wind * 8), 3) * k, noise1(t * 1.1, 8) * k * 0.6, noise1(t * (1.7 + wind * 8), 5) * k);
      spikes.forEach(({ m, ph, len }) => { const q = len * (0.05 + wind * 0.5), a = noise1(t * (2.2 + wind * 9) + ph, 3) * q, b = noise1(t * (2.6 + wind * 9) + ph * 2, 5) * q; m.rotation.set(-wind * 0.45 * len * 1.6 + a, b * 0.6, b); });
      if (bagG && bagG.visible) {
        const J = f.J['wr' + bagHand]; if (J) { _w.copy(J); bagG.position.set(_w.x, _w.y - 0.055, _w.z); }
        bagG.rotation.set(swing * 0.25 + noise1(t * 1.3, 21) * 0.04 - wind * 0.2, 0.35, noise1(t * 1.1, 23) * 0.05 + swing * 0.1);
      }
      shadeDecal(face, skull, shade, cool);
      face.update({ ...E, blink });
      if (yoke) yoke.update();
    },
  };
  return api;
}

// ---- ghosts of earlier attempts: the same boy as a flat orange after-image -------------------------------------------------
export function ghostMaterial(color = '#FF7A1E') {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0.5 } },
    vertexShader: /* glsl */`varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vV = normalize( -mv.xyz ); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; uniform float uAlpha; varying vec3 vN; varying vec3 vV;
      void main() { float fr = 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) ); float rim = smoothstep( 0.45, 0.9, fr ); gl_FragColor = vec4( uColor * ( 0.75 + 1.6 * rim ), uAlpha * ( 0.55 + 0.45 * rim ) ); }`,
    transparent: true, depthWrite: false, depthTest: true, depthFunc: THREE.EqualDepth, blending: THREE.AdditiveBlending,
  });
}
export function makeGhost(color) {
  const th = makeTheo({ bag: false, lite: true });
  const mat = ghostMaterial(color), depth = new THREE.MeshBasicMaterial({ colorWrite: false });
  const kill = [], meshes = [];
  th.fig.root.traverse(o => { if (!o.isMesh) return; if (o.userData.outline || o === th.face.mesh) kill.push(o); else meshes.push(o); });
  kill.forEach(o => o.parent.remove(o));
  for (const o of meshes) {
    o.material = mat; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 21;
    const d = new THREE.Mesh(o.geometry, depth); d.renderOrder = 20; o.add(d);       // depth first: the body does not show through itself
  }
  return { fig: th.fig, mat, setAlpha(a) { mat.uniforms.uAlpha.value = a; th.fig.root.visible = a > 0.003; } };
}

// ---- poses (figure space: facing +Z, feet near the origin) ------------------------------------------------------------
export const POSE = {
  stand: { hip: [0, 0.795, 0], hipRot: [0, 0, 0], chest: [3, 0, 0], head: [0, 0, 0], handL: [0.2, 0.69, 0.03], handR: [-0.2, 0.69, 0.03], elbowL: [0.5, -0.2, -1], elbowR: [-0.5, -0.2, -1],
    footL: [0.085, 0.065, 0.01], footR: [-0.085, 0.065, -0.01], footRotL: [0, 10, 0], footRotR: [0, -10, 0], curlL: 0.45, curlR: 0.45 },
};
// run cycle, ph 0..1 (left foot lands at 0). Returns a pose around x = z = 0; the caller moves the root.
export function runPose(ph, { lean = 16, stride = 1 } = {}) {
  const foot = p => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.34) { const u = p / 0.34; return { z: lerp(0.33, -0.3, u) * stride, y: 0.065 + 0.02 * Math.sin(u * Math.PI) * 0, pitch: lerp(-14, 34, u * u) }; }
    const s = (p - 0.34) / 0.66, e = s * s * (3 - 2 * s);
    return { z: (lerp(-0.3, 0.33, e) - 0.16 * Math.sin(Math.PI * s) * (1 - s)) * stride, y: 0.065 + 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 1.1), pitch: lerp(62, -14, Math.pow(s, 1.4)) };
  };
  const L = foot(ph), Rr = foot(ph + 0.5), sw = Math.sin(TAU * ph), bob = Math.cos(2 * TAU * ph + 0.6);
  const arm = (s, a) => [s * (0.17 - 0.05 * a), 1.04 + 0.1 * a, 0.02 + 0.27 * a];
  return {
    hip: [0, 0.765 + 0.03 * bob, 0], hipRot: [lean * 0.5, -9 * sw, 0], chest: [lean, 12 * sw, 0], head: [-lean * 0.6, -6 * sw, 0],
    handL: arm(1, -Math.cos(TAU * ph)), handR: arm(-1, Math.cos(TAU * ph)), elbowL: [0.5, -0.5, -1], elbowR: [-0.5, -0.5, -1], curlL: 0.85, curlR: 0.85,
    footL: [0.075, L.y, L.z], footR: [-0.075, Rr.y, Rr.z], footRotL: [L.pitch, 4, 0], footRotR: [Rr.pitch, -4, 0], kneeL: [0.05, 0.2, 1], kneeR: [-0.05, 0.2, 1],
  };
}
