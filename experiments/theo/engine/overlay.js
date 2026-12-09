// Hand-drawn anime inserts over the 3D frame: focus lines, the black-and-white impact frame, hit sparks, dread
// hatching, film grain. Everything is seeded by the frame number, so it boils like drawn animation but renders
// the same every time.
import { W, H, TAU, srand, rr, clamp, lerp } from './util.js';

// wedges from the rim towards (cx, cy); inner = how close to the centre the tips may come (0..1 of the frame)
export function speedLines(g, cx, cy, { n = 80, inner = 0.45, reach = 0.75, alpha = 0.85, seed = 1, color = '255,255,255', width = 1 } = {}) {
  if (alpha <= 0.003) return;
  const r = srand(seed), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.06;
  g.save(); g.fillStyle = `rgba(${color},${alpha})`;
  for (let i = 0; i < n; i++) {
    const a = (i + r()) / n * TAU, wd = rr(r, 0.003, 0.017) * width, r0 = R * lerp(inner, 1, Math.pow(r(), 0.7) * reach);
    g.beginPath();
    g.moveTo(cx + Math.cos(a - wd) * R, cy + Math.sin(a - wd) * R);
    g.lineTo(cx + Math.cos(a + wd) * R, cy + Math.sin(a + wd) * R);
    g.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.closePath(); g.fill();
  }
  g.restore();
}

export function burstStar(g, cx, cy, r, seed, { points = 13, fill = '#fff', stroke = null, lw = 0, inner = 0.42, rot = 0, alpha = 1 } = {}) {
  if (r <= 0.5 || alpha <= 0.003) return;
  const rnd = srand(seed);
  g.save(); g.globalAlpha = alpha; g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * TAU, rad = r * (i % 2 ? inner * rr(rnd, 0.75, 1.2) : rr(rnd, 0.7, 1.3));
    i ? g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad) : g.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'miter'; g.stroke(); }
  g.restore();
}

// one drawn frame at the moment of contact: the picture turns to ink, lines explode from the hit
export function impactFrame(g, src, cx, cy, seed, { invert = true } = {}) {
  g.save();
  g.filter = invert ? 'grayscale(1) contrast(3.2) invert(1)' : 'grayscale(1) contrast(3.2)';
  g.drawImage(src, 0, 0);
  g.filter = 'none';
  g.restore();
  const ink = '14,10,20', pap = '255,255,255';
  speedLines(g, cx, cy, { n: 54, inner: 0.1, reach: 0.5, alpha: 1, seed, color: invert ? pap : ink, width: 2.6 });
  speedLines(g, cx, cy, { n: 34, inner: 0.22, reach: 0.6, alpha: 1, seed: seed + 5, color: invert ? ink : pap, width: 1.3 });
  burstStar(g, cx, cy, 250, seed + 2, { fill: invert ? '#fff' : '#0E0A14', points: 15, inner: 0.36 });
  burstStar(g, cx, cy, 150, seed + 3, { fill: invert ? '#0E0A14' : '#fff', points: 11, inner: 0.4, rot: 0.3 });
}

// four-point glint (a tooth, a blade of light)
export function glint(g, x, y, r, a = 1, rot = 0) {
  if (a <= 0.003 || r <= 0.5) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = clamp(a); g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,250,230,0.95)'; g.shadowBlur = r * 0.5;
  g.beginPath();
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rad = i % 2 ? r * 0.13 : r * (i % 4 === 0 ? 1 : 0.62); i ? g.lineTo(Math.cos(an) * rad, Math.sin(an) * rad) : g.moveTo(Math.cos(an) * rad, Math.sin(an) * rad); }
  g.closePath(); g.fill(); g.restore();
}

// dread: violet shade and hatching hanging from the top of the frame
export function dread(g, k, seed = 1) {
  if (k <= 0.01) return;
  g.save();
  const gr = g.createLinearGradient(0, 0, 0, H * 0.8); gr.addColorStop(0, `rgba(34,26,78,${0.66 * k})`); gr.addColorStop(1, 'rgba(34,26,78,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = `rgba(24,18,56,${0.55 * k})`; g.lineCap = 'round';
  const r = srand(seed);
  for (let i = 0; i < 52; i++) { const x = (i + r() * 0.8) / 52 * W, l = H * rr(r, 0.1, 0.4) * k; g.lineWidth = rr(r, 3, 7); g.beginPath(); g.moveTo(x, -10); g.lineTo(x + rr(r, -6, 6), l); g.stroke(); }
  g.restore();
}

let GR = null;
export function grain(g, f, alpha = 0.045) {
  if (!GR) GR = [0, 1, 2].map(k => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 540;
    const x = c.getContext('2d'), im = x.createImageData(960, 540), r = srand(91 + k);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 220; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0); return c;
  });
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'overlay';
  g.drawImage(GR[f % 3], -((f * 37) % 64), -((f * 53) % 64), W + 64, H + 64);
  g.restore();
}

// short ink strokes flying out of a point (debris read at a glance)
export function inkBurst(g, cx, cy, r0, r1, seed, { n = 18, alpha = 1, color = '#fff', lw = 7 } = {}) {
  if (alpha <= 0.003) return;
  const r = srand(seed); g.save(); g.globalAlpha = clamp(alpha); g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i + r()) / n * TAU, a0 = lerp(r0, r1, r() * 0.35), a1 = lerp(r0, r1, 0.55 + r() * 0.45);
    g.lineWidth = lw * rr(r, 0.5, 1.2); g.beginPath(); g.moveTo(cx + Math.cos(a) * a0, cy + Math.sin(a) * a0); g.lineTo(cx + Math.cos(a) * a1, cy + Math.sin(a) * a1); g.stroke();
  }
  g.restore();
}
