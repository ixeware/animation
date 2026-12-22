// Painted surfaces: planks, plaster with straw, tiles, paper, a chalkboard. Canvas textures in display colours; every stroke is
// placed by a seeded random, so a wall looks the same in every frame.
import * as THREE from 'three';
import { rgb, hexOf } from './cel.js';
import { srand, lerp, clamp } from '../util.js';

export function canvasTex(w, h, draw, { repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (repeat) t.repeat.set(...repeat); t.userData = { canvas: c, g }; return t;
}
export const tint = (c, k) => { const v = rgb(c); return hexOf(v.multiplyScalar(k)); };
export const mixh = (a, b, k) => hexOf(rgb(a).lerp(rgb(b), k));
// a pen stroke: a filled sliver, thin at both ends
export function sliver(g, x0, y0, x1, y1, w, bend = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); g.fill(); }
export function blot(g, r, x, y, a, b, n = 7) { g.beginPath(); for (let i = 0; i < n; i++) { const t = (i + r() * 0.6) / n * Math.PI * 2, k = 0.6 + 0.5 * r(); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); } g.closePath(); g.fill(); }

// boards that run along x; n of them over the height
export function boards(w, h, { n = 8, base = '#D8B98A', line = '#7A5644', vary = 0.09, warm = '#E9C68F', cool = '#C6A07C', grain = 14, seed = 1, joints = [0.28, 0.75], gap = 5, light = 0.16, nail = '#6A4A3E', knots = 0.35, scratch = 26 } = {}) {
  return canvasTex(w, h, g => {
    const r = srand(seed), bh = h / n; g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const y = i * bh, cuts = [0, ...joints.map(j => (j + (r() - 0.5) * 0.36) * w).sort((a, b) => a - b), w];
      for (let j = 0; j < cuts.length - 1; j++) {
        const x0 = cuts[j], x1 = cuts[j + 1], c = mixh(tint(base, 1 + (r() - 0.5) * 2 * vary), r() < 0.5 ? warm : cool, r() * 0.5); g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, bh); g.clip(); g.fillStyle = c; g.fillRect(x0, y, x1 - x0, bh);
        const dk = tint(c, 0.84), lt = tint(c, 1.1); for (let k = 0; k < grain; k++) { const yy = y + bh * (0.08 + 0.84 * r()), xx = x0 + (x1 - x0) * (r() * 1.1 - 0.1), l = (x1 - x0) * (0.12 + 0.5 * r()); g.fillStyle = r() < 0.72 ? dk : lt; g.globalAlpha = 0.45 + 0.4 * r(); sliver(g, xx, yy, xx + l, yy + (r() - 0.5) * bh * 0.08, 0.8 + 1.7 * r(), (r() - 0.5) * bh * 0.12); }
        g.globalAlpha = 1; if (r() < knots) { const kx = lerp(x0, x1, 0.15 + 0.7 * r()), ky = y + bh * (0.3 + 0.4 * r()), a = bh * (0.09 + 0.07 * r()); g.strokeStyle = tint(c, 0.7); for (let q = 0; q < 3; q++) { g.lineWidth = 1.6; g.beginPath(); g.ellipse(kx, ky, a * (1.7 + q * 0.9), a * (0.7 + q * 0.42), 0, 0.2 * q, Math.PI * (1.8 + 0.2 * r())); g.stroke(); } g.fillStyle = tint(c, 0.62); g.beginPath(); g.ellipse(kx, ky, a, a * 0.5, 0, 0, 7); g.fill(); }
        g.restore(); for (const nx of [x0 + 16, x1 - 16]) for (const ny of [0.26, 0.74]) { g.fillStyle = nail; g.beginPath(); g.arc(nx, y + bh * ny, 3.2, 0, 7); g.fill(); g.fillStyle = tint(c, 1.18); g.beginPath(); g.arc(nx - 1, y + bh * ny - 1.2, 1, 0, 7); g.fill(); }
        g.strokeStyle = line; g.lineWidth = gap * 0.7; g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 + (r() - 0.5) * 3, y + bh); g.stroke();
      }
      // the gap between two boards: a pen line that swells, with a pale edge below it
      g.fillStyle = line; g.beginPath(); g.moveTo(0, y - gap / 2); for (let x = 0; x <= w; x += 64) g.lineTo(x, y - gap * (0.3 + 0.35 * r())); for (let x = w; x >= 0; x -= 64) g.lineTo(x, y + gap * (0.3 + 0.35 * r())); g.closePath(); g.fill(); g.fillStyle = tint(base, 1.16); g.globalAlpha = 0.5; g.fillRect(0, y + gap * 0.8, w, 2); g.globalAlpha = 1;
    }
    g.fillStyle = '#FFF2CE'; g.globalAlpha = light; for (let i = 0; i < 5; i++) blot(g, r, r() * w, r() * h, w * (0.08 + 0.1 * r()), h * (0.06 + 0.12 * r()), 5 + Math.floor(r() * 3)); g.globalAlpha = 0.5;
    g.fillStyle = tint(base, 0.8); for (let i = 0; i < scratch; i++) { const x = r() * w, y = r() * h, a = (r() - 0.5) * 1.4; sliver(g, x, y, x + Math.cos(a) * (12 + 40 * r()), y + Math.sin(a) * (12 + 30 * r()), 1.2); } g.globalAlpha = 1;
  });
}
// clay plaster with bits of straw in it, faint cracks, a few flat patches of light
export function plaster(w, h, { base = '#EADAB8', dark = '#C9AE84', pale = '#F8ECD0', seed = 5, straw = 1500, patches = 9, cracks = 6 } = {}) {
  return canvasTex(w, h, g => {
    const r = srand(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < patches * 2; i++) { g.fillStyle = i % 2 ? tint(base, 0.965) : pale; g.globalAlpha = i % 2 ? 0.8 : 0.55; blot(g, r, r() * w, r() * h, w * (0.03 + 0.09 * r()), h * (0.03 + 0.09 * r()), 5 + Math.floor(r() * 4)); }
    for (let i = 0; i < straw; i++) { const x = r() * w, y = r() * h, a = r() * Math.PI, l = 6 + 20 * r() * r(); g.globalAlpha = 0.35 + 0.5 * r(); g.fillStyle = r() < 0.68 ? dark : pale; sliver(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1.1 + 0.8 * r(), (r() - 0.5) * 4); }
    g.globalAlpha = 0.8; g.strokeStyle = tint(dark, 0.9); for (let i = 0; i < cracks; i++) { let x = r() * w, y = r() * h, a = r() * 6.28; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * (18 + 40 * r()); y += Math.sin(a) * (18 + 40 * r()); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  });
}
// a window of small panes: bright paper or glass, thin bars
export function lattice(w, h, { nx = 4, ny = 6, glass = '#FFF6DE', glass2 = '#FBE8BE', bar = '#5B3C32', frame = 16, thin = 7, seed = 2, sky = null } = {}) {
  return canvasTex(w, h, g => {
    const r = srand(seed); g.fillStyle = glass; g.fillRect(0, 0, w, h); if (sky) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.fillStyle = glass2; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w, h * 0.3); g.lineTo(w, h * 0.55); g.lineTo(0, h * 0.9); g.fill(); g.globalAlpha = 1;
    g.fillStyle = bar; for (let i = 1; i < nx; i++) g.fillRect(i / nx * w - thin / 2, 0, thin, h); for (let i = 1; i < ny; i++) g.fillRect(0, i / ny * h - thin / 2, w, thin); g.fillRect(0, 0, w, frame); g.fillRect(0, h - frame, w, frame); g.fillRect(0, 0, frame, h); g.fillRect(w - frame, 0, frame, h);
  }, { aniso: 4 });
}
