// Hand-drawn 2D for the explainer inserts (Miko style: the picture draws itself). Ink strokes that grow along their path,
// wobble a little and change on every third frame (line boil), marker fills laid in with diagonal strokes, handwriting that
// is written left to right, and a few drawn icons. Everything takes prog 0..1; seed = boil seed (use boil(f)).
//   SK.ink(g, pts, { w, prog })      SK.arrow(g, a, b, { prog, bend })      SK.marker(g, pts, '#F2C230', prog)
//   SK.write(g, 'MEMORY', x, y, { size, prog })      SK.eye / SK.ear / SK.loop / SK.check / SK.waves (g, x, y, size, prog)
import { clamp, lerp, TAU } from '../engine/util.js';

export const INK = '#1B1524', PAPER = '#F8F1E4', ORANGE = '#F28A1E', BLUE = '#2F6FB2', RED = '#D9362F', YELLOW = '#F2C230';
export const boil = f => Math.floor(f / 3);      // a new wobble every third frame
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const nz = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + s * 57.3) * (1 - u) + hash(i + 1 + s * 57.3) * u) * 2 - 1; };
// part of a 0..1 progress: sub(p, 0.2, 0.6) runs 0..1 while p runs 0.2..0.6
export const sub = (p, a, b) => clamp((p - a) / (b - a));

// ---- paths ------------------------------------------------------------------------------------------------------------
export const line = (a, b) => [a, b];
export const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
export const curve = (a, c, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y + 0.02]];
function resample(pts, step = 4) {
  const out = [{ x: pts[0][0], y: pts[0][1], s: 0 }]; let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / step));
    for (let k = 1; k <= n; k++) { s += l / n; out.push({ x: lerp(ax, bx, k / n), y: lerp(ay, by, k / n), s }); }
  }
  return out;
}

// ---- ink: a stroke that draws itself, tapered at both ends, wobbling along its normal ---------------------------------------
export function ink(g, pts, { w = 7, color = INK, prog = 1, seed = 1, wob = 2.0, taper = 0.3, alpha = 1 } = {}) {
  if (prog <= 0 || pts.length < 2) return;
  const P = resample(pts), L = P[P.length - 1].s || 1, end = L * clamp(prog), left = [], right = [];
  for (let i = 0; i < P.length && P[i].s <= end + 0.01; i++) {
    const p = P[i], q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)];
    let tx = q.x - r.x, ty = q.y - r.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx, u = p.s / L, v = p.s / Math.max(end, 1);
    const off = nz(p.s / 70, seed) * wob + nz(p.s / 17, seed + 5) * wob * 0.25;
    const tw = w * Math.min(1, 0.35 + u / taper, 0.35 + (1 - u) / taper, 0.5 + (1 - v) * 40) * (0.88 + 0.24 * (nz(p.s / 30, seed + 3) * 0.5 + 0.5));
    const cx = p.x + nx * off, cy = p.y + ny * off;
    left.push([cx + nx * tw / 2, cy + ny * tw / 2]); right.push([cx - nx * tw / 2, cy - ny * tw / 2]);
  }
  if (left.length < 2) return;
  g.save(); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.moveTo(...left[0]);
  for (const p of left) g.lineTo(...p); for (let i = right.length - 1; i >= 0; i--) g.lineTo(...right[i]);
  g.closePath(); g.fill(); g.restore();
}
// several strokes one after another over one progress (each gets an equal share, in order)
export function inks(g, list, o = {}) { const n = list.length; list.forEach((pts, i) => ink(g, pts, { ...o, seed: (o.seed || 1) + i * 7, prog: sub(o.prog ?? 1, i / n, (i + 1) / n) })); }
export function arrow(g, a, b, { prog = 1, bend = 0.15, w = 8, color = INK, seed = 1, head = 34 } = {}) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const pts = curve(a, [mx - dy * bend, my + dx * bend], b);
  ink(g, pts, { w, color, seed, prog: sub(prog, 0, 0.75) });
  const [px, py] = pts[pts.length - 3], ang = Math.atan2(b[1] - py, b[0] - px);
  for (const s of [-1, 1]) ink(g, [b, [b[0] - Math.cos(ang + s * 0.45) * head, b[1] - Math.sin(ang + s * 0.45) * head]], { w: w * 0.9, color, seed: seed + 2 + s, prog: sub(prog, 0.75, 1), taper: 0.5 });
}

// ---- marker: colour laid into a shape with broad diagonal strokes (multiplied onto the paper), a little off the lines ------
export function marker(g, pts, color, prog = 1, { seed = 1, angle = -0.5, alpha = 0.85, shift = 4 } = {}) {
  if (prog <= 0) return;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + shift, y + shift * 0.6) : g.moveTo(x + shift, y + shift * 0.6))); g.closePath(); g.clip();
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.strokeStyle = color; g.lineCap = 'round';
  const span = (x1 - x0) + (y1 - y0), n = Math.max(3, Math.ceil(span / 26)), ca = Math.cos(angle), sa = Math.sin(angle), L = span * 1.2;
  for (let i = 0; i < n; i++) {
    const k = i / n; if (k > prog) break;
    const cx = lerp(x0 - (y1 - y0) * 0.5, x1 + (y1 - y0) * 0.5, k), cy = (y0 + y1) / 2 + nz(i, seed) * 6;
    g.lineWidth = 34 + 8 * hash(i + seed); g.beginPath(); g.moveTo(cx - ca * L, cy - sa * L); g.lineTo(cx + ca * L, cy + sa * L); g.stroke();
  }
  g.restore();
}
export function blob(g, cx, cy, r, color, prog = 1, seed = 1) { marker(g, arc(cx, cy, r, r * 0.92, 0, TAU, 36), color, prog, { seed }); }

// ---- writing: text revealed left to right as if written, slightly rotated, a touch of boil ---------------------------------------
export function write(g, text, x, y, { size = 72, font = 'Caveat', weight = 700, color = INK, prog = 1, align = 'center', rot = -0.03, seed = 1, outline = 0, oc = PAPER } = {}) {
  if (prog <= 0) return;
  g.save(); g.font = `${weight} ${size}px ${font}`; const w = g.measureText(text).width, x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
  g.translate(x + nz(seed, 3) * 1.5, y + nz(seed, 4) * 1.5); g.rotate(rot + nz(seed, 9) * 0.004);
  g.beginPath(); g.rect(x0 - 20, -size * 1.2, (w + 40) * clamp(prog), size * 2.4); g.clip();
  g.textAlign = 'left'; g.textBaseline = 'middle';
  if (outline) { g.lineJoin = 'round'; g.lineWidth = outline; g.strokeStyle = oc; g.strokeText(text, x0, 0); }
  g.fillStyle = color; g.fillText(text, x0, 0); g.restore();
}
// a big brush number that pops in: thick ink outline, fill colour
export function bigNum(g, text, x, y, { size = 200, color = ORANGE, prog = 1, rot = -0.05, seed = 1, align = 'center' } = {}) {
  if (prog <= 0) return;
  const k = prog < 1 ? 0.6 + 0.4 * Math.sin(clamp(prog) * Math.PI / 2) * (1 + 0.12 * Math.sin(clamp(prog) * Math.PI)) : 1;
  g.save(); g.translate(x, y); g.rotate(rot + nz(seed, 2) * 0.006); g.scale(k, k);
  g.font = `${size}px Anton`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * 0.11; g.strokeStyle = INK; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
}

// ---- icons, drawn with the same ink (prog draws them stroke by stroke) ------------------------------------------------------
export function eye(g, x, y, s, prog = 1, seed = 1, { iris = BLUE } = {}) {
  const up = arc(x, y + s * 0.42, s * 1.05, s * 0.95, Math.PI * 1.2, Math.PI * 1.8), lo = arc(x, y - s * 0.5, s * 1.05, s * 0.85, Math.PI * 0.2, Math.PI * 0.8);
  blob(g, x, y, s * 0.36, iris, sub(prog, 0.5, 0.9), seed);
  inks(g, [up, lo, arc(x, y, s * 0.36, s * 0.36, 0, TAU, 30)], { w: s * 0.09, prog: sub(prog, 0, 0.7), seed });
  if (prog > 0.75) { g.save(); g.fillStyle = INK; g.beginPath(); g.arc(x, y, s * 0.15 * sub(prog, 0.75, 0.9), 0, TAU); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(x + s * 0.08, y - s * 0.09, s * 0.05 * sub(prog, 0.85, 1), 0, TAU); g.fill(); g.restore(); }
  inks(g, [-0.5, 0, 0.5].map(k => [[x + k * s * 0.8, y - s * 0.55], [x + k * s * 1.0, y - s * 0.82]]), { w: s * 0.06, prog: sub(prog, 0.8, 1), seed: seed + 9 });
}
export function ear(g, x, y, s, prog = 1, seed = 1, { skin = '#F2B48C' } = {}) {
  const out = [...arc(x, y - s * 0.15, s * 0.62, s * 0.78, Math.PI * 1.05, Math.PI * 2.25, 40), ...curve([x + s * 0.3, y + s * 0.5], [x + s * 0.1, y + s * 0.95], [x - s * 0.3, y + s * 0.85], 12)];
  marker(g, out, skin, sub(prog, 0.45, 0.85), { seed });
  inks(g, [out, arc(x + s * 0.05, y - s * 0.12, s * 0.32, s * 0.42, Math.PI * 1.15, Math.PI * 2.1, 24), curve([x - s * 0.05, y + s * 0.05], [x + s * 0.2, y + s * 0.15], [x + s * 0.02, y + s * 0.35], 10)], { w: s * 0.09, prog: sub(prog, 0, 0.8), seed });
}
export function waves(g, x, y, s, prog = 1, seed = 1, { color = INK, dir = 1 } = {}) {
  inks(g, [1, 2, 3].map(k => arc(x, y, s * 0.35 * k, s * 0.42 * k, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6, 16)), { w: s * 0.08, prog, seed, color });
}
export function loop(g, x, y, r, prog = 1, seed = 1, { color = INK } = {}) {      // a circular "reset" arrow
  const pts = arc(x, y, r, r, -Math.PI * 0.35, Math.PI * 1.45, 34);
  ink(g, pts, { w: r * 0.2, prog: sub(prog, 0, 0.8), seed, color });
  const [ex, ey] = pts[pts.length - 1], ang = -Math.PI * 0.35 + Math.PI * 1.8 + Math.PI / 2;
  for (const s of [-1, 1]) ink(g, [[ex, ey], [ex - Math.cos(ang + s * 0.6) * r * 0.55, ey - Math.sin(ang + s * 0.6) * r * 0.55]], { w: r * 0.18, prog: sub(prog, 0.8, 1), seed: seed + s, color, taper: 0.5 });
}
export function check(g, x, y, s, prog = 1, seed = 1, { color = '#2E9B57' } = {}) { ink(g, [[x - s * 0.5, y], [x - s * 0.12, y + s * 0.4], [x + s * 0.6, y - s * 0.5]], { w: s * 0.2, prog, seed, color }); }
// a rough rectangle for a timing bar: outline, then colour laid in up to `fill` (0..1 of its width)
export function bar(g, x, y, w, h, fill, color, prog = 1, seed = 1) {
  marker(g, rect(x, y, w * clamp(fill), h), color, sub(prog, 0.3, 1), { seed, shift: 3 });
  ink(g, rect(x, y, w, h), { w: 6, prog: sub(prog, 0, 0.5), seed });
}
// paper: a warm sheet with fibres and a soft vignette (for inserts drawn entirely in 2D)
export function paper(g, W, H, { color = PAPER, seed = 3 } = {}) {
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.05; g.strokeStyle = '#6B5A40'; g.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = hash(i + seed) * W, y = hash(i * 3.1 + seed) * H, a = hash(i * 7.7) * TAU, l = 20 + 60 * hash(i * 1.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.75); v.addColorStop(0, 'rgba(90,60,30,0)'); v.addColorStop(1, 'rgba(90,60,30,0.16)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
