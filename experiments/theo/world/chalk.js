// Chalk over a frozen 3D frame (Miko's explainers): rough white strokes that draw themselves, grainy like chalk on a board,
// with dust along their edges; handwriting revealed left to right; dashed paths, loops round things, arrows, stick figures.
// Everything takes prog 0..1. Strokes do not boil: chalk stays where it was put.
import { clamp, lerp, TAU } from '../engine/util.js';

export const CHALK = '#F6F2E8';
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const nz = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + s * 57.3) * (1 - u) + hash(i + 1 + s * 57.3) * u) * 2 - 1; };
export const sub = (p, a, b) => clamp((p - a) / (b - a));
let PAT = null;
function pattern(g) {      // white grain: mostly solid, with holes where the chalk skipped over the grain of the board
  if (PAT) return PAT;
  const c = new OffscreenCanvas(512, 512), x = c.getContext('2d'), im = x.createImageData(512, 512), d = im.data;
  for (let y = 0; y < 512; y++) for (let i = 0; i < 512; i++) {
    const k = (y * 512 + i) * 4, a = 0.5 + 0.5 * Math.sin(i * 0.9 + Math.sin(y * 0.37) * 2.1) * Math.sin(y * 1.31 + i * 0.07), r = hash(y * 977 + i * 13.1);
    const v = r < 0.05 ? 0.1 : r < 0.15 ? 0.62 : 0.94 + 0.06 * a; d[k] = 246; d[k + 1] = 242; d[k + 2] = 232; d[k + 3] = 255 * v;
  }
  x.putImageData(im, 0, 0); PAT = g.createPattern(c, 'repeat'); return PAT;
}
function resample(pts, step = 3) {
  const out = [{ x: pts[0][0], y: pts[0][1], s: 0 }]; let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / step));
    for (let k = 1; k <= n; k++) { s += l / n; out.push({ x: lerp(ax, bx, k / n), y: lerp(ay, by, k / n), s }); }
  }
  return out;
}
// one chalk stroke along pts ([[x, y], ...] in pixels)
export function line(g, pts, { w = 9, prog = 1, seed = 1, wob = 2.2, alpha = 0.95, taper = 0.12 } = {}) {
  if (prog <= 0 || pts.length < 2) return;
  const P = resample(pts), L = P[P.length - 1].s || 1, end = L * clamp(prog);
  const edge = (k, grow) => {
    const left = [], right = [];
    for (let i = 0; i < P.length && P[i].s <= end + 0.01; i++) {
      const p = P[i], q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)];
      let tx = q.x - r.x, ty = q.y - r.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx, u = p.s / L, off = nz(p.s / 60, seed) * wob + nz(p.s / 9, seed + 4) * wob * 0.35;
      const tw = (w * Math.min(1, 0.45 + u / taper, 0.45 + (1 - u) / taper) * (0.85 + 0.3 * (nz(p.s / 25, seed + 2) * 0.5 + 0.5)) + grow) * k;
      left.push([p.x + nx * (off + tw / 2), p.y + ny * (off + tw / 2)]); right.push([p.x + nx * (off - tw / 2), p.y + ny * (off - tw / 2)]);
    }
    return left.concat(right.reverse());
  };
  g.save(); g.fillStyle = pattern(g);
  const draw = poly => { if (poly.length < 3) return; g.beginPath(); g.moveTo(...poly[0]); for (const p of poly) g.lineTo(...p); g.closePath(); g.fill(); };
  g.globalAlpha = alpha * 0.18; draw(edge(1, w * 0.9));      // dust
  g.globalAlpha = alpha; draw(edge(1, 0));
  g.restore();
}
export function lines(g, list, o = {}) { const n = list.length; list.forEach((pts, i) => line(g, pts, { ...o, seed: (o.seed || 1) + i * 7, prog: sub(o.prog ?? 1, i / n, (i + 1) / n) })); }
// paths
export const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
export const curve = (a, c, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
// a loop drawn round something by hand: it starts at the top left and overshoots its start
export function loop(g, cx, cy, rx, ry, { prog = 1, seed = 1, w = 9, tilt = -0.12 } = {}) {
  const pts = Array.from({ length: 61 }, (_, i) => { const t = i / 60, a = -2.2 + t * (TAU + 0.7), r = 1 + 0.05 * nz(t * 4, seed) + 0.04 * t; const x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r; return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]; });
  line(g, pts, { prog, seed, w });
}
// a dashed path: dashes appear one after another along it
export function dashes(g, pts, { prog = 1, seed = 1, w = 9, dash = 34, gap = 26 } = {}) {
  const P = resample(pts, 2), L = P[P.length - 1].s, end = L * clamp(prog);
  for (let s0 = 0, k = 0; s0 < end; s0 += dash + gap, k++) {
    const seg = P.filter(p => p.s >= s0 && p.s <= Math.min(s0 + dash, end)).map(p => [p.x, p.y]);
    if (seg.length > 1) line(g, seg, { w, seed: seed + k * 3, taper: 0.3, wob: 1.2 });
  }
}
export function arrow(g, a, b, { prog = 1, bend = 0.15, w = 9, seed = 1, head = 40 } = {}) {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend, pts = curve(a, [mx, my], b);
  line(g, pts, { w, seed, prog: sub(prog, 0, 0.75) });
  const hp = sub(prog, 0.75, 1); if (hp <= 0) return;
  const [px, py] = pts[pts.length - 4], ang = Math.atan2(b[1] - py, b[0] - px);
  for (const s of [-1, 1]) line(g, [b, [b[0] - Math.cos(ang + s * 0.5) * head, b[1] - Math.sin(ang + s * 0.5) * head]], { w, seed: seed + s * 5, prog: hp, taper: 0.4 });
}
// handwriting in chalk, written left to right
export function write(g, text, x, y, { size = 90, font = 'Marker', weight = 400, prog = 1, align = 'center', rot = -0.04, alpha = 0.96 } = {}) {
  if (prog <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  const wd = g.measureText(text).width, x0 = align === 'center' ? -wd / 2 : align === 'right' ? -wd : 0;
  g.beginPath(); g.rect(x0 - 10, -size, (wd + 20) * clamp(prog), size * 2); g.clip();
  g.fillStyle = pattern(g); g.globalAlpha = alpha * 0.2; g.lineWidth = size * 0.07; g.strokeStyle = pattern(g); g.strokeText(text, 0, 0);
  g.globalAlpha = alpha; g.fillText(text, 0, 0); g.restore();
}
// a stick figure: head circle and limbs from a few points (pixels), drawn head first
export function stick(g, f, { prog = 1, seed = 1, w = 8 } = {}) {
  const { head, r, neck, hip, hands, feet } = f;
  loop(g, head[0], head[1], r, r, { prog: sub(prog, 0, 0.3), seed, w, tilt: 0 });
  lines(g, [[neck, hip], [neck, hands[0]], [neck, hands[1]], [hip, feet[0]], [hip, feet[1]]], { prog: sub(prog, 0.3, 1), seed: seed + 3, w });
}
// the frame under the chalk: a little darker and greyer, so white reads on it
export function dim(g, k, W, H) { if (k <= 0) return; g.save(); g.fillStyle = `rgba(12,10,22,${0.3 * k})`; g.fillRect(0, 0, W, H); g.restore(); }
