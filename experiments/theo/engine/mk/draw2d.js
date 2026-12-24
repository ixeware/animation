// What is drawn on the picture itself: focus wedges, dry brush, stars, lettering, cards, measures, the paper of the diagrams, an eye
// in full frame. All of it boils: the seed changes every third frame, as if each drawing had been made three times.
import { W, H, FPS, TAU, srand, rr, clamp, lerp, smooth, overshoot } from '../util.js';

export const C2 = { ink: '#17101F', paper: '#F6ECD6', cream: '#FFFBF0', orange: '#F28A1E', red: '#D8392F', violet: '#9C93C0', night: '#120C1C', gold: '#F6C24A' };
export const boil = (f, k = 3) => Math.floor(f * 30 / FPS / k) % 997;

// a pen line through points, swelling and thinning, a little unsure of itself
export function pen(g, pts, { w = 6, color = C2.ink, seed = 1, wob = 1.6, a = 0.15, b = 0.3, lo = 0.25, upto = 1, rough = 1 } = {}) {
  const r = srand(seed), P = []; let L = 0; const D = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); D.push(L); }
  const n = Math.max(6, Math.min(90, Math.round(L / 14))), at = s => { let i = 1; while (i < D.length - 1 && D[i] < s) i++; const u = clamp((s - D[i - 1]) / (D[i] - D[i - 1] || 1)); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
  const ph = r() * 9, f1 = 0.012 + 0.01 * r(); for (let i = 0; i <= n * upto; i++) { const s = i / n * L, q = at(s); P.push([q[0] + Math.sin(s * f1 + ph) * wob, q[1] + Math.cos(s * f1 * 1.3 + ph * 2) * wob, i / n]); } if (P.length < 2) return;
  const l = [], m = []; for (let i = 0; i < P.length; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, u = P[i][2] / upto, k = w / 2 * Math.max(lo, Math.min(1, a ? u / a : 1, b ? (1 - u) / b : 1)) * (0.92 + rough * (0.08 * Math.sin(i * 0.9 + ph) + 0.05 * Math.sin(i * 2.3 + ph * 3))); l.push([P[i][0] - dy / d * k, P[i][1] + dx / d * k]); m.push([P[i][0] + dy / d * k, P[i][1] - dx / d * k]); }
  g.fillStyle = color; g.beginPath(); l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); m.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill();
}
export const arc = (cx, cy, rx, ry, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

// heavy wedges from the rim of the frame towards a point; their inner ends are torn like a brush that runs dry
export function wedges(g, cx, cy, { n = 44, r0 = [0.34, 0.72], w = [0.35, 1.25], color = C2.ink, seed = 1, alpha = 1, from = 0, to = TAU, teeth = 4 } = {}) {
  const r = srand(seed), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.08; g.save(); g.globalAlpha = alpha; g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = lerp(from, to, (i + r() * 0.8) / n), hw = (to - from) / n * 0.5 * rr(r, w[0], w[1]), i0 = R * rr(r, r0[0], r0[1]); g.beginPath(); g.moveTo(cx + Math.cos(a - hw) * R, cy + Math.sin(a - hw) * R); g.lineTo(cx + Math.cos(a + hw) * R, cy + Math.sin(a + hw) * R);
    for (let t = 0; t <= teeth * 2; t++) { const b = lerp(a + hw * 0.92, a - hw * 0.92, t / (teeth * 2)), q = i0 * (t % 2 ? rr(r, 0.86, 1.0) : rr(r, 1.02, 1.3)); g.lineTo(cx + Math.cos(b) * q, cy + Math.sin(b) * q); } g.closePath(); g.fill();
  } g.restore();
}
// thin lines towards a point (the air is torn), white by default
export function rays(g, cx, cy, { n = 70, r0 = [0.3, 0.8], len = [0.15, 0.5], w = [2, 9], color = C2.cream, seed = 1, alpha = 1 } = {}) {
  const r = srand(seed), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)); g.save(); g.globalAlpha = alpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const a = (i + r()) / n * TAU, q0 = R * rr(r, ...r0), q1 = q0 + R * rr(r, ...len), h = rr(r, ...w), c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(cx + c * q0, cy + s * q0); g.lineTo(cx + c * lerp(q0, q1, 0.7) - s * h / 2, cy + s * lerp(q0, q1, 0.7) + c * h / 2); g.lineTo(cx + c * q1, cy + s * q1); g.lineTo(cx + c * lerp(q0, q1, 0.7) + s * h / 2, cy + s * lerp(q0, q1, 0.7) - c * h / 2); g.closePath(); g.fill(); } g.restore();
}
// a dry brush pulled across: many thin slivers side by side; x, y: the middle; ang: which way
export function dryBrush(g, x, y, len, thick, { n = 26, color = C2.cream, seed = 1, ang = 0, alpha = 1, solid = 0.5 } = {}) {
  const r = srand(seed); g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = alpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const u = (i + r()) / n * 2 - 1, k = 1 - Math.abs(u) * 0.6, l = len * (0.35 + 0.65 * r()) * k, x0 = (r() - 0.5) * len * 0.3 - l / 2, h = thick / n * rr(r, solid, 1.9); g.beginPath(); g.moveTo(x0, u * thick / 2); g.quadraticCurveTo(x0 + l * 0.3, u * thick / 2 - h, x0 + l, u * thick / 2 + (r() - 0.5) * h); g.quadraticCurveTo(x0 + l * 0.4, u * thick / 2 + h, x0, u * thick / 2); g.fill(); } g.restore();
}
export function star(g, cx, cy, R, { points = 11, inner = 0.42, fill = C2.cream, line = C2.ink, lw = 0, seed = 1, rot = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
  if (R < 1) return; const r = srand(seed); g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sx, sy); g.globalAlpha = alpha; g.beginPath(); for (let i = 0; i < points * 2; i++) { const a = i / (points * 2) * TAU + (r() - 0.5) * 0.12, q = R * (i % 2 ? inner * rr(r, 0.8, 1.15) : rr(r, 0.66, 1.25)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'miter'; g.miterLimit = 6; g.stroke(); } g.fillStyle = fill; g.fill(); g.restore();
}
// a glint: four long points and a round heart
export function glint(g, x, y, R, { color = '#FFFFFF', rot = 0.12, thin = 0.05, alpha = 1, halo = 0.5, halo2 = '255,240,200' } = {}) {
  if (R < 1 || alpha <= 0) return; g.save(); g.translate(x, y); if (halo) { const q = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.8); q.addColorStop(0, `rgba(${halo2},${0.75 * halo * alpha})`); q.addColorStop(1, `rgba(${halo2},0)`); g.fillStyle = q; g.fillRect(-R, -R, 2 * R, 2 * R); } g.rotate(rot); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? R * thin * 1.4 : R * (i % 4 ? 0.62 : 1); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.beginPath(); g.arc(0, 0, R * 0.09, 0, TAU); g.fill(); g.restore();
}
// brush letters: white with a thick black line round them and dry places
const TX = new Map();
export function brushText(g, text, x, y, size, { font = 'Marker', fill = '#FFFFFF', line = C2.ink, lw = 0.2, rot = 0, seed = 1, dry = 1, alpha = 1, scale = 1, track = 0, align = 'center', shadow = 0 } = {}) {
  const key = [text, size, font, fill, line, lw, seed, dry, track].join('|'); let c = TX.get(key);
  if (!c) {
    if (TX.size > 160) TX.clear(); c = document.createElement('canvas'); let q = c.getContext('2d'); const f = `${font === 'Caveat' ? '700 ' : ''}${size}px ${font}`; q.font = f; const ws = [...text].map(ch => q.measureText(ch).width + track * size), tw = ws.reduce((a, b) => a + b, 0); c.width = Math.ceil(tw + size * 1.2); c.height = Math.ceil(size * 1.9); q = c.getContext('2d'); q.font = f; q.textBaseline = 'middle'; const r = srand(seed), pos = []; let px = size * 0.6; for (let i = 0; i < text.length; i++) { pos.push([px, c.height / 2 + (r() - 0.5) * size * 0.06, (r() - 0.5) * 0.07]); px += ws[i]; }
    const each = fn => pos.forEach(([a, b, t], i) => { q.save(); q.translate(a + ws[i] / 2, b); q.rotate(t); fn(text[i], -ws[i] / 2 + track * size / 2); q.restore(); });
    if (dry) { q.fillStyle = fill; each((ch, o) => q.fillText(ch, o, 0)); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46 * dry * text.length / 4; i++) { const a = r() * c.width, b = c.height * (0.2 + 0.6 * r()), l = size * rr(r, 0.05, 0.3), an = -0.9 + (r() - 0.5) * 0.5, h = size * 0.006 * rr(r, 0.5, 2); q.beginPath(); q.moveTo(a, b); q.lineTo(a + Math.cos(an) * l, b + Math.sin(an) * l); q.lineTo(a + Math.cos(an) * l - Math.sin(an) * h, b + Math.sin(an) * l + Math.cos(an) * h); q.closePath(); q.fill(); } q.globalCompositeOperation = 'destination-over'; } else { q.fillStyle = fill; }
    if (line && lw) { q.strokeStyle = line; q.lineWidth = size * lw; q.lineJoin = 'round'; each((ch, o) => q.strokeText(ch, o, 0)); } if (!dry) each((ch, o) => q.fillText(ch, o, 0)); TX.set(key, c);
  }
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha = alpha; if (shadow) { g.shadowColor = 'rgba(10,6,20,0.45)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow * 0.4; } g.drawImage(c, align === 'left' ? -size * 0.6 : -c.width / 2, -c.height / 2); g.restore(); return c.width;
}
// a paper card with a name, bottom left; k: 0..1 in, then stays; out: 0..1
export function card(g, { name, sub, x = 96, y = 842, k = 1, out = 0, color = '#A8232F', w = null, seed = 1 } = {}) {
  const u = overshoot(clamp(k), 1) * (1 - smooth(clamp(out))); if (u <= 0.001) return; g.save(); g.font = '78px Marker'; const n = g.measureText(name).width; g.font = '700 46px Caveat'; const s = sub ? g.measureText(sub).width : 0, cw = w || Math.max(n, s) + 120, ch = sub ? 168 : 116; g.translate(x - (1 - u) * (cw + 140), y); g.rotate(-0.022);
  const r = srand(seed), edge = (o) => { g.beginPath(); const P = [[-8, 0], [cw * 0.5, -6], [cw + 6, 2], [cw + 14, ch * 0.5], [cw - 2, ch + 4], [cw * 0.45, ch - 2], [-2, ch + 6], [-12, ch * 0.45]]; P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + o + (r() - 0.5) * 4, p[1] + o + (r() - 0.5) * 4)); g.closePath(); }; g.fillStyle = 'rgba(23,14,32,0.55)'; edge(11); g.fill(); g.fillStyle = C2.paper; edge(0); g.fill(); g.strokeStyle = C2.ink; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = color; g.fillRect(16, 20, 13, ch - 40); g.fillStyle = C2.ink; g.textBaseline = 'middle'; g.font = '78px Marker'; g.fillText(name, 52, sub ? 58 : ch / 2 + 2); if (sub) { g.font = '700 46px Caveat'; g.fillStyle = '#5B4348'; g.fillText(sub, 54, 126); } g.restore();
}
// a hand-drawn measure: two ticks, a line, a word
export function measure(g, a, b, text, { k = 1, color = '#FFFFFF', size = 58, w = 6, seed = 1, off = 46, side = 1, back = 'rgba(20,12,30,0.55)', line = C2.ink, lw = 0.16 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * side, ny = dx / l * side, u = smooth(clamp(k * 1.6)), e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; for (const [c, o, z] of [[back, 4, w + 5], [color, 0, w]]) { pen(g, [[a[0] + o, a[1] + o], [e[0] + o, e[1] + o]], { w: z, color: c, seed, a: 0.02, b: 0.02 }); for (const p of [a, ...(u > 0.98 ? [b] : [])]) pen(g, [[p[0] - nx * 20 + o, p[1] - ny * 20 + o], [p[0] + nx * 20 + o, p[1] + ny * 20 + o]], { w: z, color: c, seed: seed + 3, a: 0.05, b: 0.05 }); }
  const t = clamp((k - 0.45) / 0.3); if (t > 0) brushText(g, text, (a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + ny * off, size, { font: 'Marker', fill: color, line, lw, dry: 0, scale: overshoot(t, 1.2), rot: Math.abs(dx) > Math.abs(dy) ? Math.atan2(dy, dx) * (dx < 0 ? -1 : 1) : 0 });
}
// the paper the diagrams are drawn on
let PB = null;
export function paperBg(g, { tone = '#F4E8CE', line = 'rgba(120,150,170,0.22)', grid = 54 } = {}) {
  if (!PB) { PB = document.createElement('canvas'); PB.width = W; PB.height = H; const q = PB.getContext('2d'), r = srand(77); q.fillStyle = tone; q.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { q.globalAlpha = 0.12 + 0.2 * r(); q.fillStyle = r() < 0.6 ? '#C9B189' : '#FFFDF2'; const x = r() * W, y = r() * H, a = r() * 6.28, l = 8 + 26 * r(); q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); q.lineTo(x + 2, y + 2); q.fill(); } q.globalAlpha = 1; if (grid) { q.strokeStyle = line; q.lineWidth = 2; for (let x = grid / 2; x < W; x += grid) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, H); q.stroke(); } for (let y = grid / 2; y < H; y += grid) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); } } const v = q.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(150,100,60,0)'); v.addColorStop(1, 'rgba(120,70,50,0.35)'); q.fillStyle = v; q.fillRect(0, 0, W, H); }
  g.drawImage(PB, 0, 0);
}
// the air darkens from the corners: dull wedges, for dread
export function dreadFrame(g, k, { seed = 1, color = '24,12,34' } = {}) { if (k <= 0.01) return; const v = g.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H / 2, H * 1.02); v.addColorStop(0, `rgba(${color},0)`); v.addColorStop(1, `rgba(${color},${0.8 * k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); wedges(g, W / 2, H * 0.48, { n: 40, r0: [0.62, 0.96], w: [0.2, 1], color: `rgb(${color})`, seed, alpha: 0.5 * k }); }

// an old man's white brow over a drawn eye: one full shape, thick towards the nose, thin at its outer end, a violet shade along its lower edge. m: -1 its outer end is on the left, 1 on the right
export function whiteBrow(g, cx, y, m, { s = 1, seed = 60, w = 456 } = {}) {
  const N = 30, th = u => 27 * s * Math.sqrt(clamp(u / 0.09)) * (1 - 0.9 * Math.pow(u, 1.8)), c = u => [cx + m * (-0.52 + u) * w * s, y + (-56 * Math.sin(Math.PI * (0.1 + 0.8 * u)) + 40 * u) * s], up = [], lo = [], md = []; for (let i = 0; i <= N; i++) { const u = i / N, [a, b] = c(u), h = th(u); up.push([a, b - h]); lo.push([a, b + h]); md.push([a, b + 0.16 * h]); }
  const fill = (A, B, f) => { g.fillStyle = f; g.beginPath(); A.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); [...B].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); }; fill(up, lo, '#F6F3FA'); fill(md, lo, '#C9C1E0');
  for (const [u, l] of [[0.1, 0.13], [0.24, 0.15], [0.4, 0.15], [0.57, 0.14]]) { const [a, b] = c(u), [d, e] = c(u + l), h = th(u), h1 = th(u + l); pen(g, [[a, b + 0.55 * h], [(a + d) / 2, (b + e) / 2 - 0.05 * h], [d, e - 0.62 * h1]], { w: 6 * s, color: '#A096C4', seed: seed + u * 90, a: 0.3, b: 0.6, lo: 0.05, wob: 0.6 }); }
  pen(g, up, { w: 9 * s, color: C2.ink, seed, a: 0.2, b: 0.35, lo: 0.2, wob: 0.6 }); pen(g, lo, { w: 9 * s, color: C2.ink, seed: seed + 1, a: 0.2, b: 0.35, lo: 0.2, wob: 0.6 });
}

// Both eyes over the whole frame, drawn flat: the light skin ends in one wavy edge between them, the lid is a black bow with pointed
// ends, violet over it, a picture of what he sees in the iris. x, y, s: the eye on the left; the other one stands `gap` widths to the right.
// o: open (0..1), ring (0..1: the light that wakes in the iris), refl (canvas: what he sees), look [x, y], glow, blush, brow
export function eyeMacro(g, f, { open = 0.86, ring = 0, refl = null, look = [0, 0], skin = '#FAEFE0', shade = '#CDBBC9', ringC = '#FF9A2E', x = W * 0.34, y = H * 0.5, s = 1, glow = 0, gap = 5.7, reflK = 1, hi = 1, brow = 0, blush = 1 } = {}) {
  const b = boil(f), rx0 = 186 * s, ry = 258 * s, ex = x + gap * rx0 * 0.5, sm = { rough: 0.25, wob: 0.8 };
  const bow = (x0, y0, x1, y1, h) => Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [lerp(x0, x1, u), lerp(y0, y1, u) - 4 * h * u * (1 - u)]; });
  g.fillStyle = skin; g.fillRect(0, 0, W, H);
  { const E = [[14, -1.9], [-4, -1.1], [10, -0.3], [52, 0.7], [44, 1.5], [10, 2.2]].map(([a, v]) => [ex + a * s, y + v * 250 * s]); g.fillStyle = shade; g.beginPath(); g.moveTo(E[0][0], -20); g.lineTo(...E[0]); for (let i = 1; i < E.length - 1; i++) g.quadraticCurveTo(...E[i], (E[i][0] + E[i + 1][0]) / 2, (E[i][1] + E[i + 1][1]) / 2); g.lineTo(...E[E.length - 1]); g.lineTo(E[E.length - 1][0], H + 20); g.lineTo(W + 20, H + 20); g.lineTo(W + 20, -20); g.closePath(); if (ex < W + 60) g.fill(); }
  if (glow > 0) { const q = g.createRadialGradient(x, y, 100 * s, x, y, 900 * s); q.addColorStop(0, `rgba(255,164,66,${0.72 * glow})`); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  const eye = (cx, k, m) => {
    if (cx - rx0 * 2 > W || cx + rx0 * 2 < 0) return; // shut (0..1): the lid comes down to a line a little under the middle and bends the other way
    const rx = rx0 * k, shut = clamp(1 - open / 0.8), lid = lerp(y - ry + 2 * ry * (1 - Math.max(open, 0.8)), y + 0.42 * ry, shut), lx = Math.max(rx * Math.sqrt(Math.max(0.05, 1 - Math.pow(clamp((lid - y) / ry, -0.99, 0.99), 2))), rx * 0.9 * smooth(shut * 2)), X0 = cx - lx - 52 * s, X1 = cx + lx + 52 * s, drop = lerp(Math.min(0.34, 0.75 * (1 - Math.abs((lid - y) / ry)) + 0.12), -0.2, shut) * ry;
    const base = u => lid + drop * Math.pow(Math.abs(2 * u - 1), 2.2), at = u => lerp(X0, X1, u), N = 32, curve = (fn, back) => { for (let i = 0; i <= N; i++) { const u = back ? 1 - i / N : i / N; g.lineTo(at(u), fn(u)); } };
    g.fillStyle = `rgba(134,110,164,${0.2 * (1 - shut)})`; g.beginPath(); g.ellipse(cx, y, rx + 24 * s, ry + 26 * s, 0, 0, TAU); g.fill();
    if (blush) { g.fillStyle = m ? 'rgba(212,140,172,0.42)' : 'rgba(248,170,178,0.44)'; g.beginPath(); g.ellipse(cx - 0.2 * rx * (m ? -1 : 1), y + 1.52 * ry, 1.1 * rx, 0.33 * ry, 0, 0, TAU); g.fill(); }
    // the iris, only what is under the lid
    g.save(); g.beginPath(); g.moveTo(cx - rx * 2, base(0)); curve(base); g.lineTo(cx + rx * 2, base(1)); g.lineTo(cx + rx * 2, H * 3); g.lineTo(cx - rx * 2, H * 3); g.closePath(); g.clip(); if (shut > 0) { const yc = y + 0.42 * ry; g.translate(0, yc); g.scale(1, Math.max(0.02, 1 - shut)); g.translate(0, -yc); }
    g.fillStyle = C2.ink; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.fill(); g.save(); g.beginPath(); g.ellipse(cx, y, rx * 0.94, ry * 0.957, 0, 0, TAU); g.clip(); g.fillStyle = '#241826'; g.fillRect(cx - rx, y - ry, rx * 2, ry * 2);
    if (refl) { const h = ry * 2.02 * reflK, w = h * refl.width / refl.height; g.drawImage(refl, cx - w / 2 + look[0] * 60 * s, y - h / 2 + look[1] * 60 * s, w, h); }
    { const v = g.createRadialGradient(cx, y + ry * 0.1, rx * 0.42, cx, y + ry * 0.1, ry * 1.02); v.addColorStop(0, 'rgba(30,14,26,0)'); v.addColorStop(1, 'rgba(30,14,26,0.72)'); g.fillStyle = v; g.fillRect(cx - rx, y - ry, rx * 2, ry * 2); const q = g.createLinearGradient(0, lid, 0, lid + 0.62 * ry); q.addColorStop(0, 'rgba(20,10,24,0.82)'); q.addColorStop(1, 'rgba(20,10,24,0)'); g.fillStyle = q; g.fillRect(cx - rx, lid, rx * 2, 0.62 * ry); }
    if (ring > 0) { const q = g.createRadialGradient(cx, y + ry * 0.2, rx * 0.3, cx, y, ry); q.addColorStop(0, `rgba(255,190,90,${0.06 * ring})`); q.addColorStop(0.7, `rgba(255,130,40,${0.26 * ring})`); q.addColorStop(1, `rgba(255,120,30,${0.8 * ring})`); g.fillStyle = q; g.fillRect(cx - rx, y - ry, rx * 2, ry * 2); const r = srand(b + 5); g.strokeStyle = `rgba(255,214,140,${0.75 * ring})`; for (let i = 0; i < 46; i++) { const a = (i + r()) / 46 * TAU, u0 = rr(r, 0.72, 0.84), u1 = u0 + rr(r, 0.04, 0.12); g.lineWidth = rr(r, 2, 5) * s; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx * u0, y + Math.sin(a) * ry * u0); g.lineTo(cx + Math.cos(a) * rx * u1, y + Math.sin(a) * ry * u1); g.stroke(); } g.globalAlpha = ring; for (const [w, c] of [[17, ringC], [5, '#FFE9B8']]) { g.lineWidth = w * s; g.strokeStyle = c; g.beginPath(); g.ellipse(cx, y, rx * 0.89, ry * 0.915, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
    g.restore(); pen(g, arc(cx, y, rx * 0.93, ry * 0.945, Math.PI * 0.08, Math.PI * 0.86), { w: 10 * s, color: '#DCE4FF', seed: 3, a: 0.4, b: 0.5, lo: 0.1, ...sm });
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(cx - rx * 0.34, y - ry * 0.4, 35 * s * hi, 33 * s * hi, 0.3, 0, TAU); g.fill(); g.fillStyle = '#EAE2FA'; g.beginPath(); g.ellipse(cx + rx * 0.44, y + ry * 0.47, 15 * s * hi, 13 * s * hi, 0, 0, TAU); g.fill(); g.restore();
    // violet on the lid, its crease, the black bow with pointed ends
    const th = u => 40 * s * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.4)), 0.8), up = u => base(u) - th(u) - 46 * s * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2)), 0.7); g.fillStyle = m ? 'rgba(146,116,176,0.75)' : 'rgba(168,142,200,0.8)'; g.beginPath(); g.moveTo(at(0.04), base(0.04)); for (let i = 0; i <= N; i++) { const u = lerp(0.04, 0.96, i / N); g.lineTo(at(u), up(u)); } for (let i = 0; i <= N; i++) { const u = lerp(0.96, 0.04, i / N); g.lineTo(at(u), base(u)); } g.closePath(); g.fill();
    pen(g, Array.from({ length: 21 }, (_, i) => { const u = i / 20, q = lerp(-0.06, 0.98, u); return [at(q), up(clamp(q, 0.02, 0.98)) - 16 * s + 26 * s * Math.pow(Math.abs(2 * q - 1), 3)]; }), { w: 7 * s, color: '#5E5090', seed: b + 3, a: 0.4, b: 0.4, lo: 0.1, ...sm });
    const jt = srand(b + 11), jx = (jt() - 0.5) * 3 * s; g.fillStyle = C2.ink; g.beginPath(); g.moveTo(at(0) + jx, base(0) + 14 * s); curve(u => base(u) - th(u)); g.lineTo(at(1) - jx, base(1) + 14 * s); curve(u => base(u) + 7 * s * Math.sin(Math.PI * u), true); g.closePath(); g.fill();
    pen(g, bow(cx - 0.55 * rx, y + 1.2 * ry, cx + 0.75 * rx, y + 1.13 * ry, -12 * s), { w: 6 * s, color: m ? '#8476A8' : '#A79BC2', seed: b + 4, a: 0.4, b: 0.4, lo: 0.1, ...sm });
    // the brow: his even bar, swelling towards the nose, a violet shade under it
    if (brow !== null) { const q = m ? -1 : 1, by = y - (1.86 - 0.16 * brow) * ry, B = o => bow(cx - q * 1.5 * rx, by + (46 + o) * s, cx + q * 1.16 * rx, by + (16 + o) * s, 46 * s); pen(g, B(40), { w: 58 * s, color: m ? '#B49FC6' : '#D2C0DE', seed: b + 6, a: 0.5, b: 0.04, lo: 0.1, ...sm }); pen(g, B(0), { w: 50 * s, color: C2.ink, seed: b + 7, a: 0.5, b: 0.05, lo: 0.12, ...sm }); for (let i = 0; i < 3; i++) { const ix = cx + q * 1.16 * rx, iy = by + (16 + (i - 1) * 15) * s; pen(g, [[ix - q * 26 * s, iy - 2 * s], [ix + q * (20 + 9 * (i % 2)) * s, iy + (i - 1) * 7 * s]], { w: 17 * s, color: C2.ink, seed: b + 8 + i, a: 0.01, b: 0.95, lo: 0.06, ...sm }); } }
  };
  eye(x + gap * rx0, 0.86, true); eye(x, 1, false);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.15); v.addColorStop(0, 'rgba(84,48,92,0)'); v.addColorStop(1, 'rgba(84,48,92,0.3)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
