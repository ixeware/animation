// Theo's face for the sticker look: every stroke as heavy as the line round him, a glint that sits under the lid, and more of a drawing the closer the camera comes.
//   sticker() puts it on him; the numbers are those of THEO (world/theo.js), and two more:
//   macro  0..1   0 the plain signs of a middle shot, 1 a face that fills the frame: an iris with rings, a lid with lashes, a feathered brow, creases, pores
//   glint  0..1   the white spot in the eye
//   mirror 0..1   what he sees stands in his pupils and grows: a wrecking ball on its chain (MIRROR.draw may be another drawing: (g, x, y, r) in head units; MIRROR.scene(g, { ex, ey, rx, ry, m }) a whole picture for the one deep eye instead of the arena, y up)
//   deep   0..1   one eye fills the frame (with zoom: [x, y, half] in head units, the part of the face that gets all the pixels; his eyes stand at x = -0.305 and 0.305):
//          fibres, the rings of the floor and the arches mirrored in it, what flies at him with its bolts and its tail of speed, a wet edge, more lashes
//   marks  [[kind, x, y, size, turn (rad), strength 0..1], ...]   what the blows leave on him (head units, 1 = radius of the head): 'bolt' the print of a bolt,
//          'dirt' a grey smear, 'hand' the grey print of a hand, 'scar' a thin lavender cut
import { drawTheoFace, LOOK } from '../../world/theo.js';
import { drop } from '../faces.js';
import { clamp, lerp, smooth, TAU, DEG, srand } from '../util.js';

const INK = '#1A1526', EYE = '#17142B', VIO = '#9C93C0';
// a stroke that swells and thins: pts [[x, y], ...] through which it runs, w(u) its width
function brush(g, pts, w, color) {
  const n = 26, P = [], at = u => { const k = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i, p = j => pts[Math.max(0, Math.min(pts.length - 1, j))]; return [0, 1].map(q => { const [a, b, c, d] = [p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q]]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }); };
  for (let i = 0; i <= n; i++) P.push(at(i / n)); const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = w(i / n) / 2; L.push([p[0] - dy / d * h, p[1] + dx / d * h]); R.push([p[0] + dy / d * h, p[1] - dx / d * h]); });
  g.fillStyle = color; g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); R.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill();
}
const line = (g, x0, y0, x1, y1, w, color = INK) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

export const MIRROR = { draw(g, x, y, r, near = false) {
  g.lineCap = 'butt'; line(g, x, y + r, x + r * 0.5, y + r * 9, Math.max(0.004, r * 0.16), '#8D93B4'); g.fillStyle = '#D5DAE8'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(x, y, r * 0.98, 0, TAU); g.clip(); g.fillStyle = '#F5B62F'; g.fillRect(x - r, y - r * 0.34, r * 2, r * 0.68); g.fillStyle = '#241C3E'; for (let i = -3; i < 4; i++) { g.beginPath(); const u = x + i * r * 0.46; g.moveTo(u, y - r * 0.34); g.lineTo(u + r * 0.22, y - r * 0.34); g.lineTo(u + r * 0.5, y + r * 0.34); g.lineTo(u + r * 0.28, y + r * 0.34); g.fill(); } g.fillStyle = 'rgba(86,78,140,0.62)'; g.beginPath(); g.arc(x, y, r * 1.02, 0, TAU); g.arc(x - r * 0.24, y + r * 0.26, r * 0.98, 0, TAU, true); g.fill('evenodd'); g.restore(); g.strokeStyle = '#0E0B1A'; g.lineWidth = Math.max(0.003, r * 0.1); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineCap = 'round';
  if (near) {      // from very near: the edge of the belt, the bolts, scratches, a hard light on its shoulder
    g.save(); g.beginPath(); g.arc(x, y, r * 0.98, 0, TAU); g.clip(); g.strokeStyle = INK; g.lineWidth = r * 0.035; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x, y + s * r * 0.34, r * 1.02, r * 0.05, 0, 0, TAU); g.stroke(); }
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { const u = i / 4.6, bx = x + Math.sin(u * 1.45) * r * 0.97, by = y + s * r * 0.47 * (0.9 + 0.1 * Math.cos(u)), q = r * 0.058 * (0.45 + 0.55 * Math.cos(u * 1.4)); g.fillStyle = '#EEF1F8'; g.beginPath(); g.ellipse(bx, by, q, r * 0.058, 0, 0, TAU); g.fill(); g.lineWidth = r * 0.022; g.stroke(); }
    brush(g, [[x - r * 0.2, y + r * 0.86], [x + r * 0.3, y + r * 0.8], [x + r * 0.66, y + r * 0.56]], u => r * 0.07 * Math.sin(Math.PI * clamp(u, 0.03, 0.97)), '#FFFFFF'); g.restore(); g.strokeStyle = INK; g.lineWidth = r * 0.06; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  }
} };
// traces, each in a square of its own size; drawn under the eyes and brows
const HEXA = Array.from({ length: 7 }, (_, i) => [Math.cos(i * Math.PI / 3 + 0.26), Math.sin(i * Math.PI / 3 + 0.26)]), way = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
export const TRACE = {
  bolt(g) { way(g, HEXA); g.closePath(); g.fillStyle = 'rgba(158,146,198,0.42)'; g.fill(); g.strokeStyle = '#8E83B6'; g.lineWidth = 0.2; g.stroke(); way(g, HEXA.slice(3, 6).map(([x, y]) => [x * 0.62, y * 0.62])); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.13; g.stroke(); },
  dirt(g) { const r = srand(17); for (let i = 0; i < 7; i++) { const y = lerp(-0.62, 0.62, i / 6) + 0.1 * (r() - 0.5), l = Math.sqrt(1 - y * y * 0.9), a = -l * (0.6 + 0.4 * r()), b = l * (0.5 + 0.6 * r()); brush(g, [[a, y - 0.04], [(a + b) / 2, y + 0.05], [b, y + 0.02]], u => 0.26 * Math.pow(1 - u, 0.6) * Math.min(1, 0.5 + 5 * u) + 0.01, 'rgba(132,128,150,0.62)'); } },
  hand(g) { g.fillStyle = g.strokeStyle = 'rgba(128,124,146,0.72)'; g.beginPath(); g.ellipse(0, -0.3, 0.42, 0.44, 0, 0, TAU); g.fill(); for (const [x, a, l, w] of [[-0.34, 0.34, 0.52, 0.15], [-0.12, 0.1, 0.68, 0.17], [0.11, -0.08, 0.66, 0.17], [0.32, -0.27, 0.5, 0.15], [0.42, -1.05, 0.36, 0.17]]) { const y = x > 0.4 ? -0.3 : 0.12; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.sin(a) * l, y + Math.cos(a) * l); g.stroke(); } },
  soot(g) { g.fillStyle = 'rgba(92,80,112,0.5)'; g.beginPath(); g.moveTo(-0.95, 0.1); g.bezierCurveTo(-0.7, 0.62, 0.1, 0.5, 0.8, 0.36); g.bezierCurveTo(1.1, 0.2, 0.7, -0.1, 0.9, -0.3); g.bezierCurveTo(0.2, -0.2, -0.5, -0.62, -0.95, 0.1); g.fill(); for (const [x0, y0, x1, y1, w] of [[-0.8, 0.05, 0.5, 0.2, 0.1], [-0.5, -0.22, 0.75, -0.06, 0.08], [-0.3, 0.3, 0.7, 0.32, 0.06]]) brush(g, [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 0.05], [x1, y1]], u => w * Math.sin(Math.PI * clamp(u, 0.05, 0.95)), 'rgba(62,50,82,0.75)'); },      // a smear of ash
  scar(g) { brush(g, [[-1, -0.1], [-0.3, 0.06], [0.3, 0.02], [1, 0.14]], u => 0.11 * Math.sin(Math.PI * clamp(u, 0.04, 0.96)), '#9C93C0'); },
};
// an eye from very near, inside the black oval that is already there: ex, ey its middle, rx, ry its half axes, D 0..1, m how far the thing in it has come
function deepEye(g, ex, ey, rx, ry, D, m) {
  const E2 = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); }; g.save(); g.globalAlpha = D; E2(ex, ey, rx, ry); g.clip();
  const q = g.createLinearGradient(0, ey + ry, 0, ey - ry); q.addColorStop(0, '#0B0816'); q.addColorStop(0.42, '#1B1538'); q.addColorStop(0.72, '#43367E'); q.addColorStop(1, '#8172C4'); g.fillStyle = q; g.fillRect(ex - rx, ey - ry, 2 * rx, 2 * ry);
  const r = srand(12); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + 0.05 * r(), k0 = lerp(0.5, 0.66, r()), k1 = lerp(0.8, 0.97, r()); brush(g, [[ex + Math.cos(a) * rx * k0, ey + Math.sin(a) * ry * k0], [ex + Math.cos(a + 0.02) * rx * (k0 + k1) / 2, ey + Math.sin(a + 0.02) * ry * (k0 + k1) / 2], [ex + Math.cos(a) * rx * k1, ey + Math.sin(a) * ry * k1]], u => 0.0021 * Math.sin(Math.PI * clamp(u, 0.05, 0.95)), r() < 0.5 ? 'rgba(150,136,214,0.5)' : 'rgba(18,14,36,0.6)'); }
  if (MIRROR.scene) MIRROR.scene(g, { ex, ey, rx, ry, m, D }); else {
  // the square in it: the arches on the horizon, the rings of the floor
  const hy = ey - ry * 0.2; g.strokeStyle = 'rgba(206,196,244,0.5)'; g.lineWidth = 0.0015; for (let i = -3; i <= 3; i++) { const x = ex + i * rx * 0.27, w = rx * 0.1; g.beginPath(); g.moveTo(x - w, hy); g.lineTo(x - w, hy + ry * 0.1); g.arc(x, hy + ry * 0.1, w, Math.PI, 0, true); g.lineTo(x + w, hy); g.stroke(); } g.beginPath(); g.moveTo(ex - rx, hy); g.lineTo(ex + rx, hy); g.stroke();
  for (const [k, w, c] of [[0.92, 0.0042, 'rgba(255,190,150,0.42)'], [0.66, 0.0022, 'rgba(236,228,255,0.5)'], [0.4, 0.0036, 'rgba(255,190,150,0.5)'], [0.18, 0.002, 'rgba(236,228,255,0.6)']]) { g.strokeStyle = c; g.lineWidth = w; E2(ex, ey - ry * 0.6, rx * k, ry * k * 0.24); g.stroke(); }
  }
  g.strokeStyle = '#9A8CD6'; g.lineWidth = 0.0045; E2(ex, ey, rx * 0.965, ry * 0.965); g.stroke(); g.strokeStyle = 'rgba(16,12,34,0.9)'; g.lineWidth = 0.0035; E2(ex, ey, rx * 0.9, ry * 0.9); g.stroke();
  g.fillStyle = '#FF9A3C'; for (let i = 0; i < 9; i++) { const a = lerp(2.62, 3.9, i / 8); E2(ex + Math.cos(a) * rx * 0.8, ey + Math.sin(a) * ry * 0.8, 0.0021, 0.0021); g.fill(); }
  // the thing: lines of speed that run to it from the horizon, then the ball
  if (m > 0.01 && !MIRROR.scene) { const R = rx * lerp(0.1, 0.98, m), bx = ex - rx * 0.1 * (1 - m), by = ey + ry * lerp(0.02, -0.06, m); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.3 * r(), l = R * lerp(1.25, 2.3, r()); brush(g, [[bx + Math.cos(a) * R * 1.08, by + Math.sin(a) * R * 1.08], [bx + Math.cos(a) * (R + l) / 2, by + Math.sin(a) * (R + l) / 2], [bx + Math.cos(a) * l, by + Math.sin(a) * l]], u => R * 0.06 * Math.sin(Math.PI * clamp(u, 0.04, 0.96)), 'rgba(255,255,255,0.8)'); } MIRROR.draw(g, bx, by, R, true); }
  // the shadow of the lid, a wet edge below
  const sh = g.createLinearGradient(0, ey + ry, 0, ey + ry * 0.1); sh.addColorStop(0, 'rgba(10,7,22,0.85)'); sh.addColorStop(1, 'rgba(10,7,22,0)'); g.fillStyle = sh; g.fillRect(ex - rx, ey, 2 * rx, ry); brush(g, [[ex - rx * 0.72, ey - ry * 0.68], [ex - rx * 0.3, ey - ry * 0.92], [ex + rx * 0.3, ey - ry * 0.93]], u => 0.0055 * Math.sin(Math.PI * clamp(u, 0.03, 0.97)), 'rgba(236,240,255,0.85)');
  g.restore();
}
export function drawFace2(g, E) {
  if ((E.sleep || 0) > 0.01 || (E.hurt || 0) > 0.01 || (E.stare || 0) > 0.01 || (E.veil || 0) > 0.01 || (E.ring || 0) > 0.01 || (E.tired || 0) > 0.01) return drawTheoFace(g, E);      // rarer faces keep their old drawing
  const near = u => Math.min(1, 2 * u), M = clamp(E.macro ?? 0), blink = clamp(E.blink ?? 0), shut = clamp(E.shut || 0), gl = E.glint ?? 1; g.lineCap = g.lineJoin = 'round';
  for (const [kind, x, y, size = 0.1, turn = 0, a = 1] of E.marks || []) if (a > 0.01) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.globalAlpha = a; TRACE[kind](g); g.restore(); }
  for (const s of [-1, 1]) {
    const k = E.eyeS * 1.06, ex = s * 0.305 + E.lookX * 0.036, ey = 0.02 + E.lookY * 0.034, open = (1 - smooth(blink)) * (1 - shut), rx = 0.087 * k * lerp(1, 1.14, 1 - open), ry0 = 0.136 * E.eye * k, ry = ry0 * open, lid = clamp(E.lid), lidY = ey + ry - 2 * ry * lid, cx = s * 0.305 + E.lookX * 0.014;
    if (E.bags > 0.01) { const y = ey - ry0 - 0.03; brush(g, [[cx - rx * 0.95, y + 0.012], [cx, y - 0.016], [cx + rx * 0.95, y + 0.012]], u => 0.016 * Math.sin(Math.PI * clamp(u, 0.06, 0.94)), `rgba(150,132,184,${0.62 * E.bags})`); }
    if (M > 0.02) {      // the hollow of the eye, a crease over the lid, a fine line under it
      if (E.deep > 0.02) {      // from very near: a leaf of shade between the fold and the lid, one line under the eye
        const yc = lerp(ey + ry0, lidY, 0.7) + 0.05, side = (x, y) => [cx + s * x, y]; g.globalAlpha = clamp(E.deep); g.fillStyle = 'rgba(112,98,160,0.36)'; g.beginPath(); g.moveTo(...side(rx + 0.06, lidY - 0.028)); g.quadraticCurveTo(...side(rx * 0.3, yc + 0.075), ...side(-rx - 0.06, lidY - 0.03)); g.quadraticCurveTo(...side(0, lidY + 0.055), ...side(rx + 0.06, lidY - 0.028)); g.closePath(); g.fill();
        brush(g, [side(-rx * 0.8, ey - ry0 * 0.9), side(-rx * 0.1, ey - ry0 - 0.02), side(rx * 0.8, ey - ry0 * 0.8)], u => 0.0085 * Math.sin(Math.PI * clamp(u, 0.03, 0.97)), '#574A84'); g.globalAlpha = 1; }
      const a = M; g.fillStyle = `rgba(176,166,206,${0.26 * a})`; g.beginPath(); g.ellipse(cx, ey, rx + 0.036, ry0 + 0.034, 0, 0, TAU); g.fill(); const yc = lerp(ey + ry0, lidY, 0.7) + 0.052; brush(g, [[cx - rx - 0.045, yc - 0.03], [cx, yc + 0.012], [cx + rx + 0.045, yc - 0.03]], u => 0.009 * a * Math.sin(Math.PI * clamp(u, 0.05, 0.95)), '#6A5E94'); if (!(E.deep > 0.02)) brush(g, [[cx - rx * 0.7, ey - ry0 - 0.012], [cx + rx * 0.1, ey - ry0 - 0.03], [cx + rx * 0.9, ey - ry0 - 0.008]], u => 0.007 * a * Math.sin(Math.PI * clamp(u, 0.05, 0.95)), '#7E72A8');
    }
    if (ry > 0.02) {
      g.save(); g.beginPath(); g.rect(ex - 0.4, ey - 0.5, 0.8, lidY - ey + 0.5); g.clip(); g.fillStyle = EYE; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill();
      if (M > 0.02) {      // the iris: a violet floor of light, two fine rings, a row of orange specks
        g.save(); g.beginPath(); g.ellipse(ex, ey, rx * 0.95, ry * 0.95, 0, 0, TAU); g.clip(); g.globalAlpha = M; const q = g.createLinearGradient(0, ey - ry, 0, ey + ry * 0.5); q.addColorStop(0, '#5A4C96'); q.addColorStop(0.55, '#2C2452'); q.addColorStop(1, 'rgba(23,20,43,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(ex, ey, rx * 0.93, ry * 0.93, 0, 0, TAU); g.fill(); g.fillStyle = '#0E0B1A'; g.beginPath(); g.ellipse(ex, ey + ry * 0.04, rx * 0.5, ry * 0.52, 0, 0, TAU); g.fill();
        for (const [r, w, c] of [[0.52, 0.0055, '#8C7FC4'], [0.8, 0.0035, '#6F63A6']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(ex, ey + ry * 0.04, rx * r, ry * r, 0, 0, TAU); g.stroke(); } g.fillStyle = '#FF9A3C'; for (let i = 0; i < 11; i++) { const a = lerp(2.5, 4.3, i / 10); g.beginPath(); g.arc(ex + Math.cos(a) * rx * 0.68, ey + ry * 0.04 + Math.sin(a) * ry * 0.68, 0.0032 * k, 0, TAU); g.fill(); } if (E.mirror > 0.01 && !(E.deep > 0.02)) MIRROR.draw(g, ex - rx * 0.12 * (1 - E.mirror), ey - ry * 0.06, rx * lerp(0.08, 0.86, E.mirror)); g.restore();
      }
      if (E.deep > 0.02) deepEye(g, ex, ey, rx, ry, clamp(E.deep), clamp(E.mirror || 0));
      if (gl > 0.02 && ry > 0.05) { const small = 1 - 0.45 * clamp(E.mirror || 0), gy = Math.min(ey + ry * 0.42, lidY - 0.044 * k), gx = ex + 0.024 * k + rx * 0.34 * clamp(E.mirror || 0); g.fillStyle = `rgba(255,255,255,${gl})`; g.beginPath(); g.ellipse(gx, gy, 0.0245 * k * small, 0.029 * k * small, 0, 0, TAU); g.fill(); if (M > 0.3) { g.fillStyle = `rgba(233,226,250,${M})`; g.beginPath(); g.ellipse(ex - rx * 0.42, ey - ry * 0.46, 0.011 * k, 0.013 * k, 0, 0, TAU); g.fill(); } }
      g.restore();
      if (lid > 0.02 || blink > 0.02) {      // the lid: a flat heavy line that reaches past the eye on both sides; from near a black leaf with lashes at its outer corner
        const half = Math.sqrt(Math.max(0, 1 - Math.pow((lidY - ey) / Math.max(ry, 1e-3), 2))) * rx + 0.03, d = s * 0.004; if (M < 0.98) { g.globalAlpha = near(1 - smooth(clamp(M * 1.6 - 0.3))); line(g, ex - half, lidY - d, ex + half, lidY + d, 0.044); g.globalAlpha = 1; }
        if (M > 0.2) { g.globalAlpha = near(smooth(clamp(M * 1.6 - 0.3))); const bow = u => lidY + 0.02 - 0.05 * Math.pow(Math.abs(2 * u - 1), 2.2), at = u => lerp(ex - half - 0.03, ex + half + 0.03, u); brush(g, [0, 0.2, 0.5, 0.8, 1].map(u => [at(u), bow(u)]), u => { const a = 0.056 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 3)), 0.8) + 0.004, q = s > 0 ? u : 1 - u; return lerp(a, 0.045 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(q, 0.001, 1), 1.55))), 0.62) + 0.002, clamp(E.deep || 0)); }, INK); const o = s > 0 ? 1 : 0; for (const [u, l, a] of E.deep > 0.02 ? [[0.975, 0.07, -0.05], [0.9, 0.062, 0.34], [0.81, 0.052, 0.62], [0.71, 0.042, 0.86], [0.6, 0.032, 1.06]] : [[0.97, 0.034, -0.1], [0.88, 0.026, 0.35]]) { const q = o ? u : 1 - u, x = at(q), y = bow(q), an = o ? a : Math.PI - a; brush(g, [[x - Math.cos(an) * 0.02, y - Math.sin(an) * 0.02], [x + Math.cos(an) * l * 0.5, y + Math.sin(an) * l * 0.5 - 0.004], [x + Math.cos(an) * l, y + Math.sin(an) * l + 0.01]], v => 0.014 * (1 - v) + 0.001, INK); } g.globalAlpha = 1; }
      }
    } else { const c = (E.shutCurve ?? -0.6) * 0.06, w = 0.112 * k, y = ey - 0.02; brush(g, [[ex - w, y - c * 0.5], [ex - w * 0.5, y + c * 0.35], [ex, y + c * 0.7], [ex + w * 0.5, y + c * 0.35], [ex + w, y - c * 0.5]], u => lerp(0.046, 0.05 * Math.pow(Math.max(0.02, Math.sin(Math.PI * u)), 0.5), M), INK); g.fillStyle = INK; if (M < 0.5) for (const q of [-1, 1]) { g.beginPath(); g.arc(ex + q * w, y - c * 0.5, 0.023, 0, TAU); g.fill(); } }
    if (E.tear > 0.01 && s > 0) drop(g, ex + 0.135, ey - 0.07, 0.034, E.tear);
    // the brow: a bar with round ends; from near a feather, thick and torn towards the nose, with a violet shade under it
    const lift = s > 0 ? E.browL : E.browR, bi = E.browIn + E.browY + lift * 0.75, bo = E.browOut + E.browY + lift, md = (bi + bo) / 2 + 0.018 + lift * 0.35, B = [[s * 0.125, bi], [s * 0.3, md], [s * 0.47, bo]], fe = smooth(clamp(M * 1.6 - 0.3));
    if (fe < 0.98) { g.globalAlpha = near(1 - fe); g.strokeStyle = INK; g.lineWidth = 0.068; g.beginPath(); g.moveTo(...B[0]); g.quadraticCurveTo(...B[1], ...B[2]); g.stroke(); g.globalAlpha = 1; }
    if (fe > 0.02) { g.globalAlpha = near(fe); const w = u => 0.07 * Math.pow(1 - u, 0.55) * Math.min(1, 0.55 + u * 6) + 0.002, C = [B[0], [s * 0.24, lerp(bi, md, 0.75)], [s * 0.36, lerp(md, bo, 0.35) + 0.008], [s * 0.5, bo - 0.008]]; brush(g, C.map(([x, y]) => [x + s * 0.012, y - 0.03]), w, 'rgba(156,147,192,0.85)'); brush(g, C, w, INK); for (const [dy, l] of [[0.022, 0.05], [0.004, 0.034], [-0.014, 0.046]]) brush(g, [[s * 0.15, bi + dy], [s * 0.125 - s * l * 0.4, bi + dy + 0.004], [s * 0.125 - s * l, bi + dy * 1.5 + 0.012]], v => 0.022 * (1 - v) + 0.001, INK); g.globalAlpha = 1; }
  }
  if (E.gloom > 0.01) { for (let i = 0; i < 13; i++) { const x = -0.6 + i * 0.1, y = 0.9 - Math.abs(x) * 0.35; line(g, x, y, x, y - (0.1 + 0.11 * Math.abs(Math.sin(i * 2.3))) * E.gloom - 0.22, 0.018, `rgba(70,62,110,${0.6 * E.gloom})`); } }
  // the mouth
  const my = -0.37 + E.mouthY, w = E.mouthW, o = E.mouthO, mx = E.mouthX || 0;
  if (o > 0.02) {
    const path = () => { g.beginPath(); g.moveTo(-w, my + o * 0.55); g.bezierCurveTo(-w * 0.9, my + o * 1.12, w * 0.9, my + o * 1.12, w, my + o * 0.55); g.bezierCurveTo(w * 1.12, my - o * 0.9, w * 0.5, my - o * 1.05, 0, my - o * 1.05); g.bezierCurveTo(-w * 0.5, my - o * 1.05, -w * 1.12, my - o * 0.9, -w, my + o * 0.55); g.closePath(); };
    g.save(); path(); g.fillStyle = '#4A1826'; g.fill(); g.clip(); if (E.tongue > 0.01) { g.fillStyle = '#E2707A'; g.beginPath(); g.ellipse(0.01, my - o * 0.95, w * 0.62, o * 0.55 * E.tongue, 0, 0, TAU); g.fill(); } if (E.teeth > 0.01) { g.fillStyle = '#FBF7EE'; g.fillRect(-w * 1.2, my + o * (1.15 - 0.42 * E.teeth), w * 2.4, o * 0.6); } g.restore(); g.strokeStyle = INK; g.lineWidth = 0.046; path(); g.stroke();
  } else {
    const P = [[mx - w + 0.01, my + E.mouthC * 0.5], [mx - w * 0.45, my - E.mouthC * 0.25], [mx + 0.01, my - E.mouthC * 0.5], [mx + w * 0.47, my - E.mouthC * 0.25], [mx + w + 0.01, my + E.mouthC * 0.5]]; if (M < 0.98) { g.globalAlpha = near(1 - M); g.strokeStyle = INK; g.lineWidth = 0.048; g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(mx + 0.01, my - E.mouthC * 1.5, ...P[4]); g.stroke(); g.globalAlpha = 1; }
    if (M > 0.02) { g.globalAlpha = near(M); brush(g, P, u => 0.036 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(u, 0.01, 0.99))), 0.42) * lerp(1.1, 0.8, u), INK); brush(g, [[mx - w * 0.42, my - 0.066], [mx, my - 0.078], [mx + w * 0.42, my - 0.066]], u => 0.011 * Math.sin(Math.PI * u), VIO); for (const s of [-1, 1]) brush(g, [[mx + s * (w + 0.036), my + 0.03], [mx + s * (w + 0.052), my], [mx + s * (w + 0.038), my - 0.032]], u => 0.01 * Math.sin(Math.PI * u), VIO); g.globalAlpha = 1; }
  }
  if (M > 0.02) { const r = srand(9); g.fillStyle = `rgba(150,140,190,${0.7 * M})`; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.35 + 0.5 * r(), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.7 - 0.12; if (Math.abs(Math.abs(x) - 0.305) < 0.17 && y > -0.2) continue; g.beginPath(); g.ellipse(x, y, 0.0035 + 0.004 * r(), 0.003 + 0.003 * r(), 0, 0, TAU); g.fill(); } }
  if (LOOK.plaster) {      // the plaster on his left cheek
    g.save(); g.translate(0.56, -0.2); g.rotate(-24 * DEG); g.fillStyle = '#E9C9A0'; g.strokeStyle = '#7A5648'; g.lineWidth = lerp(0.016, 0.011, M); g.beginPath(); g.roundRect(-0.135, -0.05, 0.27, 0.1, 0.045); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(176,130,110,0.55)'; g.fillRect(-0.2, -0.06, 0.4, 0.034); g.restore(); g.stroke(); g.fillStyle = '#F6E6CA'; g.beginPath(); g.roundRect(-0.05, -0.05, 0.1, 0.1, 0.01); g.fill(); g.lineWidth *= 0.7; g.stroke(); g.fillStyle = '#A97A5C'; for (const dx of [-0.1, -0.075, 0.075, 0.1]) for (const dy of [-0.02, 0.02]) { g.beginPath(); g.arc(dx, dy, 0.0065, 0, TAU); g.fill(); } g.restore();
  }
  if (E.blush > 0.01) { g.fillStyle = `rgba(240,140,160,${0.42 * E.blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.5, -0.17, 0.12, 0.062, 0, 0, TAU); g.fill(); } }
  if (E.sweat > 0.01) drop(g, -0.62, 0.3 - E.sweat * 0.12, 0.07, E.sweat);
}
