// 2D anime layer drawn over the 3D frame: speed lines, focus lines, impact strokes, surprise marks.
// Lines "boil" (re-randomise every 2 frames) like hand-drawn animation on twos.
import { rng, clamp, lerp } from './util.js';

export function clear(g, W, H) { g.clearRect(0, 0, W, H); }

// tapered radial streaks between radius r0 and r1 around (cx, cy)
export function radialLines(g, W, H, o) {
  const { cx, cy, n = 90, seed = 1, r0 = 200, r1 = 1600, wMax = 10, color = '255,255,255', alpha = 0.8, jitter = 0.5, gapAngle = null } = o;
  const r = rng(seed * 977 + 13);
  g.save();
  for (let i = 0; i < n; i++) {
    let a = r() * Math.PI * 2;
    if (gapAngle && Math.abs(((a - gapAngle[0] + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gapAngle[1]) continue;
    const ri = r0 * (1 + r() * jitter * 1.5), ro = r1 * (0.7 + r() * 0.5), w = wMax * (0.25 + r() * 0.75);
    const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
    g.fillStyle = `rgba(${color},${alpha * (0.45 + r() * 0.55)})`;
    g.beginPath();
    g.moveTo(cx + ca * ri, cy + sa * ri);
    g.lineTo(cx + ca * ro + px * w, cy + sa * ro + py * w);
    g.lineTo(cx + ca * ro - px * w, cy + sa * ro - py * w);
    g.closePath(); g.fill();
  }
  g.restore();
}

// manga focus lines: black wedges from the frame edge inward, leaving an oval clear in the middle
export function focusLines(g, W, H, o) {
  const { cx = W / 2, cy = H / 2, seed = 1, n = 140, inner = 0.62, alpha = 0.9, color = '18,14,24' } = o;
  const r = rng(seed * 331 + 7);
  const R = Math.hypot(W, H);
  g.save();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const ri = inner * (0.85 + r() * 0.35);
    const ex = W * 0.5 * ri, ey = H * 0.5 * ri;
    const x0 = cx + ca * ex, y0 = cy + sa * ey;
    const w = 4 + r() * 16;
    g.fillStyle = `rgba(${color},${alpha * (0.5 + r() * 0.5)})`;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(cx + ca * R - sa * w, cy + sa * R + ca * w); g.lineTo(cx + ca * R + sa * w, cy + sa * R - ca * w); g.closePath(); g.fill();
  }
  g.restore();
}

// white impact strokes hugging the frame edges, pointing at the hit
export function impactStrokes(g, W, H, o) {
  const { cx, cy, seed = 1, n = 26, k = 1, alpha = 1 } = o;
  const r = rng(seed * 101 + 3);
  g.save();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    // a point on an oval near the frame edge
    const ex = W * (0.42 + r() * 0.12), ey = H * (0.4 + r() * 0.14);
    const x = cx + ca * ex, y = cy + sa * ey;
    const len = (60 + r() * 140) * (0.6 + 0.4 * k), w = 6 + r() * 12;
    const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
    g.fillStyle = `rgba(255,255,255,${alpha * (0.7 + r() * 0.3)})`;
    g.strokeStyle = `rgba(30,24,36,${alpha * 0.8})`; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + ux * len, y + uy * len);
    g.lineTo(x - uy * w, y + ux * w);
    g.lineTo(x - ux * len * 0.25, y - uy * len * 0.25);
    g.lineTo(x + uy * w, y - ux * w);
    g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
}

// three short "!" strokes beside a head (manga surprise)
export function surpriseMarks(g, x, y, s, k, side = 1) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(side, 1);
  g.strokeStyle = `rgba(25,18,30,${0.95 * clamp(k * 3)})`; g.lineCap = 'round'; g.lineWidth = s * 0.09;
  const L = s * (0.35 + 0.25 * Math.min(1, k * 2));
  for (const [a, d] of [[-0.9, 1.0], [-0.45, 1.15], [0.0, 1.0]]) {
    const ca = Math.cos(a - Math.PI / 2 + 0.6), sa = Math.sin(a - Math.PI / 2 + 0.6);
    g.beginPath(); g.moveTo(ca * s * d, sa * s * d); g.lineTo(ca * (s * d + L), sa * (s * d + L)); g.stroke();
  }
  g.restore();
}

// soft white streaks across the frame in one direction (wind / speed)
export function streaks(g, W, H, o) {
  const { seed = 1, n = 40, angle = 0, alpha = 0.5, wMax = 4, len = 500 } = o;
  const r = rng(seed * 59 + 1);
  const ca = Math.cos(angle), sa = Math.sin(angle);
  g.save();
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, l = len * (0.4 + r()), w = wMax * (0.3 + r() * 0.7);
    const gr = g.createLinearGradient(x, y, x + ca * l, y + sa * l);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${alpha * (0.4 + r() * 0.6)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + ca * l, y + sa * l); g.stroke();
  }
  g.restore();
}

// anime impact burst: a jagged white star with an ink outline and a hot core, shrinking away
export function burstStar(g, x, y, R, seed, k) {
  const r = rng(seed * 17 + 5), n = 14;
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + r() * 0.12;
    const rr = (i % 2 ? 0.38 + r() * 0.15 : 0.8 + r() * 0.45) * R;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.82]);
  }
  const a = clamp(1 - k);
  g.save();
  g.globalAlpha = a;
  g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath();
  g.fillStyle = '#FFFDF4'; g.fill();
  g.lineWidth = 7; g.strokeStyle = '#1B1524'; g.stroke();
  g.beginPath(); pts.forEach(([px, py], i) => { const qx = x + (px - x) * 0.55, qy = y + (py - y) * 0.55; i ? g.lineTo(qx, qy) : g.moveTo(qx, qy); }); g.closePath();
  g.fillStyle = '#FFE9A8'; g.fill();
  g.restore();
}
