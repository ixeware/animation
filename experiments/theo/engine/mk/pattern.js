// Embroidery and lace: patterns drawn once on a canvas, blurred a little, cut at one half by the shader (cel({ mask, dye: 'mask(uv).r' })),
// so a small picture gives clean edges at any distance. R, G, B hold three separate drawings.
import * as THREE from 'three';
import { srand, lerp } from '../util.js';

// draw: [r, g, b] functions (g, w, h) that paint white on black; blur: px
export function maskTex(w, h, draws, { blur = 3, wrap = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const D = new Uint8Array(w * h * 4), t = document.createElement('canvas'); t.width = w * (wrap ? 3 : 1); t.height = h * (wrap ? 3 : 1);
  draws.forEach((fn, c) => {
    if (!fn) return; const a = document.createElement('canvas'); a.width = w; a.height = h; const g = a.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; fn(g, w, h);
    const q = t.getContext('2d'); q.filter = `blur(${blur}px)`; if (wrap) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) q.drawImage(a, x * w, y * h); else q.drawImage(a, 0, 0); q.filter = 'none';
    const I = q.getImageData(wrap ? w : 0, wrap ? h : 0, w, h).data; for (let i = 0; i < w * h; i++) D[i * 4 + c] = I[i * 4];
  });
  const T = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); T.flipY = false; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; T.anisotropy = 4; T.needsUpdate = true; return T;
}
const leaf = (g, x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 0.75, -w * 0.8, l, 0); g.bezierCurveTo(l * 0.75, w * 0.8, l * 0.3, w, 0, 0); g.fill(); g.restore(); };
// a laurel branch along y: one pair of leaves per tile, a tile is as long as `pitch` of its width. R: the leaves, G: their ribs and the gaps between them (cut out)
export const laurel = ({ pitch = 0.5, len = 0.5, fat = 0.13, lean = 0.95 } = {}) => {
  const all = (g, w, h, f) => { g.save(); g.scale(1, h / (w * pitch)); for (let j = -3; j <= 3; j++) for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + s * w * 0.02, w * pitch * (0.5 - j + (s > 0 ? 0.12 : -0.12))); g.rotate(s > 0 ? -lean : Math.PI + lean); f(g, w); g.restore(); } g.restore(); };
  return maskTex(256, 256, [(g, w, h) => { g.lineWidth = w * 0.04; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); all(g, w, h, (q, W) => leaf(q, 0, 0, 0, W * len, W * fat)); },
    (g, w, h) => { g.lineWidth = w * 0.022; all(g, w, h, (q, W) => { q.beginPath(); q.moveTo(W * len * 0.16, 0); q.lineTo(W * len * 0.82, 0); q.stroke(); }); }], { blur: 2.4 });
};
// a scroll: spirals growing out of a wavy stem, along x. n: turns of the wave
export const scroll = ({ w = 512, h = 256, n = 2, lw = 15, seed = 3, curls = 2 } = {}) => maskTex(w, h, [(g) => {
  const sp = (x, y, r, a0, dir, turns = 1.35, t0 = lw) => { let px = null; for (let i = 0; i <= 60; i++) { const u = i / 60, a = a0 + dir * u * turns * Math.PI * 2, q = r * (1 - u * 0.86), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (px) { g.lineWidth = lerp(t0, t0 * 0.55, u); g.beginPath(); g.moveTo(...px); g.lineTo(X, Y); g.stroke(); } px = [X, Y]; } g.beginPath(); g.arc(px[0], px[1], t0 * 0.62, 0, 7); g.fill(); };
  const A = h * 0.2, yy = x => h / 2 + A * Math.sin(x / w * n * Math.PI * 2); g.lineWidth = lw; g.beginPath(); for (let x = -8; x <= w + 8; x += 4) g[x < 0 ? 'moveTo' : 'lineTo'](x, yy(x)); g.stroke();
  for (let i = 0; i < n * curls; i++) { const s = i % 2 ? 1 : -1, x = (i + 0.5) / (n * curls) * w, cy = yy(x) + s * h * 0.2; for (const o of [-w, 0, w]) sp(x + o, cy, h * 0.19, s > 0 ? -Math.PI / 2 : Math.PI / 2, i % 4 < 2 ? 1 : -1); for (const o of [-w, 0, w]) leaf(g, x + o + w * 0.06, yy(x) - s * 8, s > 0 ? -0.8 : 0.8, h * 0.2, h * 0.05); }
}], { blur: 3 });
// lace: a net with flowers in it
export const lace = ({ s = 256 } = {}) => maskTex(s, s, [(g) => { g.lineWidth = 4; const n = 8, q = s / n; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(0, i * q); g.lineTo(s, i * q + s); g.moveTo(0, i * q - s); g.lineTo(s, i * q); g.moveTo(0, i * q); g.lineTo(s, i * q - s); g.moveTo(0, i * q + s); g.lineTo(s, i * q); g.stroke(); } const r = srand(4); for (const [x, y, R] of [[0.25, 0.25, 0.17], [0.75, 0.75, 0.17], [0.75, 0.25, 0.09], [0.25, 0.75, 0.09]]) for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) { const cx = (x + ox) * s, cy = (y + oy) * s, m = R > 0.1 ? 6 : 5; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * R * s * 0.58, cy + Math.sin(a) * R * s * 0.58, R * s * 0.46, R * s * 0.27, a, 0, 7); g.fill(); } } }], { blur: 1.6 });
// knitting: cables along y. R: the dark valleys
export const knit = () => maskTex(256, 256, [(g, w, h) => { g.lineWidth = 10; for (const x0 of [0.25, 0.75]) for (const s of [-1, 1]) { g.beginPath(); for (let y = -4; y <= h + 4; y += 4) { const x = (x0 + s * 0.085 * Math.sin(y / h * Math.PI * 2)) * w; g[y < 0 ? 'moveTo' : 'lineTo'](x, y); } g.stroke(); } g.lineWidth = 7; for (const x of [0, 0.5, 1]) { g.beginPath(); g.moveTo(x * w, 0); g.lineTo(x * w, h); g.stroke(); } }], { blur: 3 });

// folds of linen as a brush draws them: long wedges with a point at both ends, some forked. L: [[points (0..1)], width, side of its ink line]. R: shade, G: ink
export const linen = (L, { s = 1024 } = {}) => { const run = (P, n = 26) => { const q = []; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; q.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f) * s)); } return q; };
  const wide = (u, m) => (u < m ? Math.pow(u / m, 1.25) : Math.pow((1 - u) / (1 - m), 0.8)), sides = ([P, w, sd = 1, m = 0.62]) => { const q = run(P), a = [], b = []; q.forEach((p, i) => { const o = q[Math.max(0, i - 1)], e = q[Math.min(q.length - 1, i + 1)], dx = e[0] - o[0], dy = e[1] - o[1], l = Math.hypot(dx, dy) || 1, k = wide(i / (q.length - 1), m) * w * s; a.push([p[0] - dy / l * k * 0.28 * sd, p[1] + dx / l * k * 0.28 * sd]); b.push([p[0] + dy / l * k * 0.72 * sd, p[1] - dx / l * k * 0.72 * sd]); }); return [a, b]; };
  return maskTex(s, s, [g => { for (const f of L) { const [a, b] = sides(f); g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); b.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); } }, g => { for (const f of L) { const [a] = sides(f); a.forEach((p, i) => { if (!i) return; const u = i / (a.length - 1); g.lineWidth = s * 0.0052 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.6 + 0.6; g.beginPath(); g.moveTo(...a[i - 1]); g.lineTo(...p); g.stroke(); }); } }], { blur: 1.6, wrap: false }); };
