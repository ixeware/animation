// Drawn fight effects shared by the dummy finale (chapters X and XI): impact frames, a power aura round a whole figure, lightning,
// sparks, dust where a body lands. Built on a kit K (K.px, K.ppm, K.impactFrame). Chapter XI keeps its own copies (rendered with them).
import { W, H, TAU, clamp, srand, rr } from './kit.js';

export function fight2D(K) {
  // two drawn frames at a hit (negative ink, then positive) with lines bursting from P (a world point); true while it draws
  const impact = (g, t, t0, P, seed = 1) => {
    const f = Math.floor((t - t0) * 30 + 1e-3); if (f < 0 || f > 1) return false;
    const p = P ? K.px(P) : [W / 2, H / 2, 0]; K.impactFrame(g, p[2] < 1 ? p[0] : W / 2, p[2] < 1 ? p[1] : H / 2, seed + f, f === 0); return true;
  };
  // a jagged arc of lightning from p along angle ang (screen), len px
  const bolt = (g, p, ang, len, rnd, style, lw) => {
    g.strokeStyle = style; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0], p[1]);
    for (let q = 1; q <= 6; q++) { const u = q / 6, j = (rnd() - 0.5) * 0.36 * len * (1 - u * 0.3); g.lineTo(p[0] + Math.cos(ang) * len * u - Math.sin(ang) * j, p[1] + Math.sin(ang) * len * u + Math.cos(ang) * j); }
    g.stroke();
  };
  // light round a whole figure, flame tongues off its outline (redrawn on twos) and a bolt or two; up: the screen direction they stream to
  const AJ = ['headC', 'neck', 'chest', 'hip', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'knL', 'knR', 'anL', 'anR'], EXT = [0, 4, 5, 8, 9, 10, 11, 12, 13];
  const aura = (g, a, t, k = 1, { col = '255,190,70', hot = '255,246,220', up = null, n = 24 } = {}) => {
    if (k <= 0.01) return;
    const pts = AJ.map(j => K.px(a.w(j))); if (pts.some(p => p[2] >= 1)) return;
    const ch = K.px(a.w('chest')), s0 = K.ppm(a.w('chest')); if (s0 < 3) return;
    const s = clamp(s0, 45, 240), kk = k * (s0 > 240 ? 0.85 : 1);      // close up the drawn fire keeps the size it has at about 6 m
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of pts) { const r = 0.42 * s, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(${col},${0.17 * kk})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }
    const rnd = srand(Math.floor(t * 15) * 13 + 5); let ux = 0, uy = -1; if (up) { const m = Math.hypot(up[0], up[1]) || 1; ux = up[0] / m; uy = up[1] / m; }
    for (let i = 0; i < n; i++) {
      const p = pts[EXT[Math.floor(rnd() * EXT.length)]], ox = p[0] - ch[0], oy = p[1] - ch[1], om = Math.hypot(ox, oy) || 1;
      let dx = 0.55 * ox / om + 0.85 * ux, dy = 0.55 * oy / om + 0.85 * uy; const sw = rr(rnd, -0.45, 0.45), dm = Math.hypot(dx, dy) || 1; dx /= dm; dy /= dm;
      const cx = dx * Math.cos(sw) - dy * Math.sin(sw), cy = dx * Math.sin(sw) + dy * Math.cos(sw); dx = cx; dy = cy;
      const L = s * rr(rnd, 0.25, 0.7), w = s * rr(rnd, 0.035, 0.08), bx = p[0] + dx * 0.08 * s, by = p[1] + dy * 0.08 * s;
      g.fillStyle = `rgba(${i % 4 ? col : hot},${(0.38 + 0.3 * rnd()) * kk})`; g.beginPath(); g.moveTo(bx - dy * w, by + dx * w);
      g.quadraticCurveTo(bx + dx * L * 0.5 + dy * w * 1.5, by + dy * L * 0.5 - dx * w * 1.5, bx + dx * L, by + dy * L); g.quadraticCurveTo(bx + dx * L * 0.45, by + dy * L * 0.45, bx + dy * w, by - dx * w); g.closePath(); g.fill();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let j = 0; j < 2; j++) { if (rnd() < 0.45) continue; const p = pts[EXT[Math.floor(rnd() * EXT.length)]]; bolt(g, p, rnd() * TAU, s * rr(rnd, 0.4, 0.9), rnd, `rgba(${hot},${0.85 * kk})`, Math.max(1.5, s * 0.012)); }
    g.restore();
  };
  // a crackle of power round a point: short bolts out of it, redrawn on twos
  const crackle = (g, P, t, k = 1, { col = '255,170,70', n = 5, size = 0.35 } = {}) => {
    if (k <= 0.01) return; const p = K.px(P); if (p[2] >= 1) return; const s = K.ppm(P), rnd = srand(Math.floor(t * 15) * 7 + 11);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const r = size * s * 0.9, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(${col},${0.5 * k})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
    for (let i = 0; i < n; i++) bolt(g, p, rnd() * TAU, size * s * rr(rnd, 0.5, 1.1), rnd, `rgba(255,236,200,${0.9 * k})`, Math.max(1.2, s * 0.012));
    g.restore();
  };
  // sparks thrown out and falling (age in seconds) at screen point p
  const sparks = (g, p, age, seed, { n = 30, v = 520, life = 0.9 } = {}) => {
    if (age < 0 || age > life) return; const r = srand(seed); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = r() * TAU, sp = v * (0.3 + 0.7 * r()), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - 120, lf = life * (0.5 + 0.5 * r()); if (age > lf) continue;
      const x = p[0] + vx * age, y = p[1] + vy * age + 700 * age * age, k = 1 - age / lf; g.strokeStyle = `rgba(255,${190 + Math.floor(60 * r())},120,${k})`; g.lineWidth = 2 + 2.5 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - vx * 0.03, y - (vy + 1400 * age) * 0.03); g.stroke(); }
    g.restore();
  };
  // a ring of white thrown out of screen point p (a touch, a shove): age in seconds
  const ring = (g, p, age, { r0 = 30, r1 = 260, life = 0.3, lw = 10 } = {}) => {
    if (age < 0 || age > life || !p || p[2] >= 1) return; const u = age / life;
    g.save(); g.strokeStyle = `rgba(255,255,255,${(1 - u) ** 1.5})`; g.lineWidth = lw * (1 - 0.6 * u); g.beginPath(); g.arc(p[0], p[1], r0 + (r1 - r0) * (1 - (1 - u) ** 2), 0, TAU); g.stroke(); g.restore();
  };
  // the screen direction behind a mover going along dir
  const behind = (P, dir) => { const a = K.px(P), b = K.px(P.clone().addScaledVector(dir, -1)); return [b[0] - a[0], b[1] - a[1]]; };
  return { impact, bolt, aura, crackle, sparks, ring, behind };
}
