// v4 (2.12.2026): the bright sets. The author on v3: «сделай сцены более разнообразными и интересными, а то как по шаблону
// уже приедливые, желательно яркие». Until v3 every line played on the same dark navy stage with a 3D board; now each line
// has its own bright world, and neighbours differ in set, device, framing and camera (rule 77). Here: a 2D camera, a flat
// board with standing pieces, and the 2D sets (the sunny rooms, the classroom whiteboard, the runway, the hydraulic press,
// the news studio, the cork board, the game show, the phone). The 3D sets stay in story.js and story2.js.
import { W, H, clamp, lerp, ease, rgba, rng, mix, makeCanvas, qaRect } from '../../engine/js/core.js';
import { sqXZ } from '../../engine/js/board.js';
import { drawPiece } from '../../engine/js/pieces.js';
import { drawChar, EXPR } from '../../engine/js/characters.js';
import { sans, mono } from '../../engine/js/hud.js';

// a light grade for the bright sets: no shadow tint, a little bloom
export const BRIGHT = { con: 1.04, sat: 1.1, bri: 1.03, tone: ['#FFE2B8', 0.05], lift: null, bloom: 0.18 };
const TXB = new Map();
export function cached(key, w, h, draw) {
  if (!TXB.has(key)) { const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h); TXB.set(key, c); }
  return TXB.get(key);
}
const E = e => (typeof e === 'string' ? EXPR[e] : e);

// ---------- the 2D camera: keys [[lt, [cx, cy, zoom, roll]], ...]; the set's point (cx, cy) goes to the frame's centre ----------
export function cam2(g, lt, keys, e = ease.inOut) {
  let v = keys[0][1];
  if (lt >= keys[keys.length - 1][0]) v = keys[keys.length - 1][1];
  else for (let i = 1; i < keys.length; i++) if (lt < keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b, ek = e] = keys[i], u = ek(clamp((lt - t0) / (t1 - t0)));
    v = a.map((x, j) => lerp(x, b[j] ?? 0, u)); break;
  }
  const [cx, cy, z, r = 0] = v;
  g.translate(W / 2, H / 2); g.scale(z, z); if (r) g.rotate(r); g.translate(-cx, -cy);
  return v;
}

// ---------- a flat board seen from the front, its pieces standing on it (sprites), a1 at the bottom left ----------
export const sqC = (x0, y0, S, sq) => { const q = S / 8, [x, z] = sqXZ(sq); return [x0 + x * q, y0 + (8 - z) * q]; };
export function flatBoard(g, x0, y0, S, pieces, { light = '#F0D9B5', dark = '#B58863', frame = null, fw = 0, fr = 18, coords = null, hl = {},
  under = null, over = null, ph = 0.92, a = 1, shadow = true } = {}) {
  const q = S / 8;
  g.save(); g.globalAlpha *= a;
  if (frame) {
    g.save(); if (shadow) { g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 30; g.shadowOffsetY = 14; }
    g.fillStyle = frame; g.beginPath(); g.roundRect(x0 - fw, y0 - fw, S + 2 * fw, S + 2 * fw, fr); g.fill(); g.restore();
  }
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { g.fillStyle = (f + r) % 2 ? light : dark; g.fillRect(x0 + f * q, y0 + (7 - r) * q, q + 0.6, q + 0.6); }
  for (const [sq, col] of Object.entries(hl)) { const [x, z] = sqXZ(sq); g.fillStyle = col; g.fillRect(x0 + (x - 0.5) * q, y0 + (7.5 - z) * q, q, q); }
  if (coords) {
    g.font = sans(q * 0.2, 800); g.textBaseline = 'alphabetic';
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? dark : light; g.textAlign = 'right'; g.fillText('abcdefgh'[i], x0 + (i + 1) * q - q * 0.07, y0 + S - q * 0.07);
      g.fillStyle = i % 2 ? light : dark; g.textAlign = 'left'; g.fillText(String(8 - i), x0 + q * 0.06, y0 + i * q + q * 0.24);
    }
  }
  if (under) under(g, q);
  const P = [...pieces].sort((A, B) => (B.z - A.z) || ((A.y || 0) - (B.y || 0)));
  for (const p of P) {
    if ((p.alpha ?? 1) <= 0.01) continue;
    const px = x0 + p.x * q, cy = y0 + (8 - p.z) * q, py = cy + 0.36 * q - (p.y || 0) * q * 0.9;
    if (p.halo && p.haloA > 0) {
      const gr = g.createRadialGradient(px, cy, 2, px, cy, q * 0.75); gr.addColorStop(0, rgba(p.halo, 0.75 * p.haloA)); gr.addColorStop(1, rgba(p.halo, 0));
      g.fillStyle = gr; g.fillRect(px - q, cy - q, 2 * q, 2 * q);
    }
    if ((p.y || 0) > 0.05) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.ellipse(px, cy + 0.36 * q, q * 0.3, q * 0.1, 0, 0, 7); g.fill(); }
    drawPiece(g, p.t, p.c, px, py, q * ph * (p.scale || 1), { alpha: p.alpha ?? 1, glow: p.glow || null, rot: p.rot || 0, sx: p.sx || 1, sy: p.sy || 1 });
  }
  if (over) over(g, q);
  g.restore();
}

// ---------- marker, paper and pins ----------
export function arrow2(g, x0, y0, x1, y1, col, { w = 14, u = 1, head = 38, a = 1 } = {}) {
  if (u <= 0 || a <= 0) return;
  const xe = lerp(x0, x1, u), ye = lerp(y0, y1, u), ang = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(xe, ye); g.stroke();
  if (u > 0.8) { const k = (u - 0.8) / 0.2 * head; g.beginPath(); g.moveTo(xe + Math.cos(ang + 2.6) * k, ye + Math.sin(ang + 2.6) * k); g.lineTo(xe, ye); g.lineTo(xe + Math.cos(ang - 2.6) * k, ye + Math.sin(ang - 2.6) * k); g.stroke(); }
  g.restore();
}
// marker letters written left to right (u), a little tilted
export function scrawl(g, text, x, y, { size = 60, color = '#D3262E', u = 1, rot = -0.03, align = 'center', weight = 800, a = 1, qa = true, spacing = 1 } = {}) {
  if (u <= 0 || a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot);
  g.font = sans(size, weight); g.letterSpacing = `${spacing}px`; g.textAlign = align; g.textBaseline = 'middle';
  const w = g.measureText(text).width, x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
  if (u < 1) { g.beginPath(); g.rect(x0 - 10, -size, (w + 20) * u, size * 2); g.clip(); }
  g.fillStyle = color; g.fillText(text, 0, 0);
  if (qa && u >= 1) qaRect(g, x0, -size * 0.55, w, size * 1.1, 'text', text);
  g.restore();
}
// a marker loop drawn round (x, y)
export function loop2(g, x, y, rx, ry, col, { u = 1, w = 9, rot = -0.08 } = {}) {
  if (u <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i <= 60 * u; i++) { const a = -2.2 + i / 60 * 6.9, k = 1 + 0.06 * Math.sin(i * 0.4); const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke(); g.restore();
}
export function pin(g, x, y, col = '#E8322E', s = 1) {
  g.save(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + 6 * s, y + 8 * s, 15 * s, 9 * s, 0.4, 0, 7); g.fill();
  const gr = g.createRadialGradient(x - 5 * s, y - 6 * s, 2, x, y, 17 * s); gr.addColorStop(0, mix(col, '#FFFFFF', 0.55)); gr.addColorStop(0.5, col); gr.addColorStop(1, mix(col, '#000000', 0.35));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16 * s, 0, 7); g.fill(); g.restore();
}
export function string2(g, x0, y0, x1, y1, { col = '#D6202A', sag = 40, u = 1, w = 4, a = 1 } = {}) {
  if (u <= 0 || a <= 0) return;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0);
  const n = 24; for (let i = 1; i <= n * u; i++) { const s = i / n, px = (1 - s) ** 2 * x0 + 2 * (1 - s) * s * mx + s * s * x1, py = (1 - s) ** 2 * y0 + 2 * (1 - s) * s * my + s * s * y1; g.lineTo(px, py); }
  g.stroke(); g.restore();
}
// a sticky note: its centre (x, y), lines of marker on it
export function sticky(g, x, y, w, h, rot, col, lines, { size = 46, ink = '#1A1612', a = 1, scale = 1, inks = [] } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.shadowColor = 'rgba(40,20,0,0.3)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(-w / 2, -h / 2, w, h * 0.16);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((s, i) => { g.font = sans(i === 0 ? size : size * 0.8, 900); g.fillStyle = inks[i] || ink; g.fillText(s, 0, (i - (lines.length - 1) / 2) * size * 1.15 + h * 0.05); });
  qaRect(g, -w / 2, -h / 2, w, h, 'text', lines[0]);
  g.restore();
}
export function polaroid(g, x, y, w, rot, img, caption, { a = 1, scale = 1 } = {}) {
  if (a <= 0) return;
  const h = w * 1.18, ph = w * 0.86;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.shadowColor = 'rgba(40,20,0,0.35)'; g.shadowBlur = 22; g.shadowOffsetY = 12; g.fillStyle = '#FBFAF6'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  g.drawImage(img, -w / 2 + w * 0.07, -h / 2 + w * 0.07, w * 0.86, ph);
  g.font = sans(w * 0.09, 900); g.fillStyle = '#1A1612'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(caption, 0, h / 2 - (h - ph - w * 0.07) / 2);
  g.restore();
}
// hazard stripes
export function hazard(g, x, y, w, h, { off = 0, k = 44, c1 = '#FFC400', c2 = '#17150F' } = {}) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = c1; g.fillRect(x, y, w, h); g.fillStyle = c2;
  for (let i = -h - k * 2 + (off % (k * 2)); i < w + h; i += k * 2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + k, y); g.lineTo(x + i + k, y + h); g.closePath(); g.fill(); }
  g.restore();
}
export function cloud(g, x, y, s, a = 1) {
  g.save(); g.globalAlpha *= a; g.fillStyle = '#FFFFFF';
  for (const [dx, dy, r] of [[-62, 6, 50], [0, -18, 66], [66, 2, 52], [-116, 26, 36], [116, 26, 36]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }
  g.beginPath(); g.roundRect(x - 150 * s, y + 6 * s, 300 * s, 56 * s, 28 * s); g.fill();
  g.fillStyle = 'rgba(150,190,235,0.28)'; g.beginPath(); g.roundRect(x - 140 * s, y + 38 * s, 280 * s, 22 * s, 11 * s); g.fill();
  g.restore();
}
export function skyBox(g, x, y, w, h, t, { top = '#2E9BFF', bot = '#BDE6FF', sun = [0.8, 0.18], n = 3, seed = 3, drift = 16, cs = 1 } = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (sun) {
    const sx = x + w * sun[0], sy = y + h * sun[1], sg = g.createRadialGradient(sx, sy, 10, sx, sy, w * 0.5);
    sg.addColorStop(0, 'rgba(255,250,220,0.95)'); sg.addColorStop(0.12, 'rgba(255,240,190,0.7)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = sg; g.fillRect(x, y, w, h);
  }
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const s = (0.55 + r() * 0.5) * cs, cy = y + h * (0.15 + r() * 0.5), span = w + 600 * s;
    const cx = x - 300 * s + ((r() * span + t * drift * (0.6 + r())) % span);
    cloud(g, cx, cy, s, 0.95);
  }
}
// sunburst rays round (cx, cy), turning slowly
export function sunburst(g, cx, cy, t, { n = 24, c1 = '#FFC83D', c2 = '#FFB01F', spin = 0.08, r = 2600 } = {}) {
  g.save(); g.fillStyle = c1; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.translate(cx, cy); g.rotate(t * spin); g.fillStyle = c2;
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a0, a0 + Math.PI / n); g.closePath(); g.fill(); }
  g.restore();
}
// halftone dots, larger towards the bottom (cached)
export function halftone(g, x, y, w, h, col, { step = 28, r0 = 1.5, r1 = 7 } = {}) {
  const img = cached(`ht:${w}:${h}:${col}:${step}:${r0}:${r1}`, w, h, (c) => {
    c.fillStyle = col;
    for (let j = 0, row = 0; j < h + step; j += step * 0.87, row++) for (let i = (row % 2) * step / 2; i < w + step; i += step) {
      const rr = lerp(r0, r1, j / h); c.beginPath(); c.arc(i, j, rr, 0, 7); c.fill();
    }
  });
  g.drawImage(img, x, y);
}
// a speech bubble; tail: the point its tail reaches
export function bubble(g, x, y, w, h, tail, lines, { fill = '#FFFFFF', ink = '#16120E', size = 46, sub = null, subColor = '#C0281E', a = 1, scale = 1, r = 40, font = null } = {}) {
  if (a <= 0) return;
  const cx = x + w / 2, cy = y + h / 2;
  g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.scale(scale, scale); g.translate(-cx, -cy);
  g.shadowColor = 'rgba(30,10,40,0.28)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = fill;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  if (tail) {
    const bx = clamp(tail[0], x + r + 20, x + w - r - 20), by = tail[1] > y + h ? y + h - 2 : y + 2, sd = tail[1] > y + h ? 1 : -1;
    g.beginPath(); g.moveTo(bx - 34, by); g.lineTo(tail[0], tail[1]); g.lineTo(bx + 30, by); g.closePath(); g.fill();
    void sd;
  }
  g.shadowColor = 'transparent';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
  const n = lines.length + (sub ? 0.7 : 0);
  lines.forEach((s, i) => { g.font = font || sans(size, 900); g.fillText(s, cx, cy + (i - (n - 1) / 2) * size * 1.2); });
  if (sub) { g.font = sans(size * 0.48, 800); g.letterSpacing = '4px'; g.fillStyle = subColor; g.fillText(sub, cx, cy + (lines.length - (n - 1) / 2) * size * 1.2 - size * 0.15); }
  qaRect(g, x, y, w, h, 'text', lines[0]);
  g.restore();
}
// marquee bulbs round a box, chasing
export function bulbFrame(g, x, y, w, h, t, { gap = 52, r = 11, frame = '#C8102E', fw = 40, col = '#FFE8A0', speed = 8, rad = 30 } = {}) {
  g.save(); g.strokeStyle = frame; g.lineWidth = fw; g.beginPath(); g.roundRect(x, y, w, h, rad); g.stroke();
  g.strokeStyle = mix(frame, '#FFFFFF', 0.25); g.lineWidth = 4; g.beginPath(); g.roundRect(x - fw / 2 + 3, y - fw / 2 + 3, w + fw - 6, h + fw - 6, rad + fw / 2); g.stroke();
  const per = 2 * (w + h), n = Math.round(per / gap), step = Math.floor(t * speed);
  for (let i = 0; i < n; i++) {
    let d = i / n * per, px, py;
    if (d < w) { px = x + d; py = y; } else if ((d -= w) < h) { px = x + w; py = y + d; } else if ((d -= h) < w) { px = x + w - d; py = y + h; } else { d -= w; px = x; py = y + h - d; }
    const on = (i + step) % 3 !== 0;
    if (on) { const gr = g.createRadialGradient(px, py, 1, px, py, r * 3); gr.addColorStop(0, rgba(col, 0.8)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(px - r * 3, py - r * 3, r * 6, r * 6); }
    g.fillStyle = on ? '#FFFDF2' : mix(col, '#5A3A10', 0.6); g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
  }
  g.restore();
}
// dot-matrix LED letters (a scoreboard, a ticker), cached per text and colour
export function ledText(g, text, cx, cy, ph, col, { a = 1, rows = 15, align = 'center' } = {}) {
  if (a <= 0) return;
  const key = `led:${text}:${ph}:${col}:${rows}`;
  if (!TXB.has(key)) {
    const m = makeCanvas(8, 8).getContext('2d'); m.font = `900 ${rows}px Rubik`; const tw = Math.ceil(m.measureText(text).width) + 2, th = rows + 4;
    const src = makeCanvas(tw, th), sx = src.getContext('2d'); sx.font = `900 ${rows}px Rubik`; sx.textBaseline = 'middle'; sx.fillStyle = '#FFF'; sx.fillText(text, 1, th / 2 + 1);
    const d = sx.getImageData(0, 0, tw, th).data, out = makeCanvas(Math.ceil(tw * ph + ph * 4), Math.ceil(th * ph + ph * 4)), o = out.getContext('2d');
    const dots = new Path2D();
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) if (d[(j * tw + i) * 4 + 3] > 110) { dots.moveTo(ph * 2 + i * ph + ph * 0.42, ph * 2 + j * ph); dots.arc(ph * 2 + i * ph, ph * 2 + j * ph, ph * 0.42, 0, 7); }
    o.filter = `blur(${ph * 0.9}px)`; o.fillStyle = col; o.globalAlpha = 0.9; o.fill(dots); o.filter = 'none'; o.globalAlpha = 1;
    o.fillStyle = mix(col, '#FFFFFF', 0.45); o.fill(dots);
    TXB.set(key, out);
  }
  const img = TXB.get(key), x = align === 'center' ? cx - img.width / 2 : align === 'right' ? cx - img.width : cx;
  g.save(); g.globalAlpha *= a; g.drawImage(img, x, cy - img.height / 2); g.restore();
  qaRect(g, x + ph * 2, cy - img.height / 2 + ph * 2, img.width - ph * 4, img.height - ph * 4, 'text', text);
}
// a soft light shaft from a window
export function shaft(g, pts, col = '#FFF4D0', a = 0.18) {
  g.save(); const gr = g.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.restore();
}
export function motes(g, t, x, y, w, h, { n = 26, seed = 4, col = '#FFF8E0', a = 0.55 } = {}) {
  const r = rng(seed); g.save(); g.fillStyle = col;
  for (let i = 0; i < n; i++) { const px = x + ((r() * w + t * (8 + r() * 14)) % w), py = y + ((r() * h + Math.sin(t * 0.7 + i) * 18 + t * 6) % h), s = 1.5 + r() * 3.5; g.globalAlpha = a * (0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + i))); g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); }
  g.restore();
}

// ---------- a sunny room behind a person at a desk: the wall, a window with sky and a tree, a plant, the desk ----------
// o.side: the window's side (-1 left, 1 right); o.who drawn as a bust at (o.x, o.y, o.s); o.wall(g) for what hangs on the wall
export function sunnyRoom(g, t, { wall = ['#FF9C78', '#FFC7A4'], stripe = 'rgba(255,255,255,0.12)', side = -1, curtain = '#FFD25A', desk = ['#F7D9A8', '#E2B57A'],
  deskY = 1450, who = null, e = 'neutral', x = 560, y = 840, s = 1.45, onWall = null, onDesk = null, plant = true, tree = '#5CC46A', glow = null } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, wall[0]); gr.addColorStop(1, wall[1]); g.fillStyle = gr; g.fillRect(-200, -200, W + 400, H + 400);
  g.fillStyle = stripe; for (let i = -200; i < W + 200; i += 96) g.fillRect(i, -200, 40, H + 400);
  // the window
  const wx = side < 0 ? 36 : W - 36 - 330, wy = 560, ww = 330, wh = 560;
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  skyBox(g, wx, wy, ww, wh, t, { sun: [side < 0 ? 0.75 : 0.25, 0.22], n: 2, seed: 7, cs: 0.55, drift: 10 });
  g.fillStyle = tree; for (const [dx, dy, r] of [[0.2, 0.86, 120], [0.55, 0.92, 140], [0.9, 0.84, 110]]) { g.beginPath(); g.arc(wx + ww * dx, wy + wh * dy, r, 0, 7); g.fill(); }
  g.fillStyle = mix(tree, '#FFFFFF', 0.25); for (const [dx, dy, r] of [[0.25, 0.8, 50], [0.6, 0.86, 60]]) { g.beginPath(); g.arc(wx + ww * dx, wy + wh * dy, r, 0, 7); g.fill(); }
  g.restore();
  g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 22; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 12; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * 0.45); g.lineTo(wx + ww, wy + wh * 0.45); g.stroke();
  g.fillStyle = '#FFFFFF'; g.fillRect(wx - 30, wy + wh + 6, ww + 60, 22); g.restore();
  // the curtain on the outer side
  const cx0 = side < 0 ? wx - 50 : wx + ww - 60;
  g.save(); const cg = g.createLinearGradient(cx0, 0, cx0 + 110, 0); cg.addColorStop(0, mix(curtain, '#000000', 0.12)); cg.addColorStop(0.5, curtain); cg.addColorStop(1, mix(curtain, '#000000', 0.1));
  g.fillStyle = cg; g.beginPath(); g.moveTo(cx0, wy - 70); g.lineTo(cx0 + 110, wy - 70); g.bezierCurveTo(cx0 + 90, wy + 300, cx0 + 120, wy + 500, cx0 + 104, wy + wh + 80); g.lineTo(cx0 - 6, wy + wh + 80); g.bezierCurveTo(cx0 + 10, wy + 400, cx0 - 10, wy + 200, cx0, wy - 70); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 1; i < 4; i++) g.fillRect(cx0 + i * 26, wy - 70, 6, wh + 150);
  g.fillStyle = '#B08050'; g.fillRect(Math.min(wx, cx0) - 30, wy - 82, ww + 140, 12); g.restore();
  // the light from the window on the wall and down to the desk
  const sx = side < 0 ? wx + ww : wx;
  shaft(g, [[sx, wy], [sx, wy + wh], [sx + side * -1 * 760, deskY + 120], [sx + side * -1 * 980, deskY - 300]], '#FFF2C8', 0.22);
  motes(g, t, side < 0 ? wx + ww : wx - 600, wy, 600, wh + 400);
  if (onWall) onWall(g);
  // a tall plant on the other side
  if (plant) {
    const px = side < 0 ? W - 120 : 140, py = deskY - 30;
    g.save(); const leaves = [[-0.9, 330], [-0.45, 400], [0, 430], [0.45, 380], [0.85, 300], [-0.2, 300], [0.25, 340]];
    leaves.forEach(([ang, L], i) => {
      const sw = Math.sin(t * 1.2 + i) * 0.03; g.save(); g.translate(px, py - 60); g.rotate(ang * 0.55 + sw);
      g.fillStyle = i % 2 ? '#2FA45A' : '#46BE6C'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(60, -L * 0.4, 40, -L * 0.85, 0, -L); g.bezierCurveTo(-40, -L * 0.85, -60, -L * 0.4, 0, 0); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -L * 0.9); g.stroke(); g.restore();
    });
    g.fillStyle = '#F2F2EE'; g.beginPath(); g.moveTo(px - 80, py - 70); g.lineTo(px + 80, py - 70); g.lineTo(px + 62, py + 40); g.lineTo(px - 62, py + 40); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(px - 80, py - 70, 160, 16); g.restore();
  }
  if (who) drawChar(g, who, { x, y, s, e: E(e), t });
  if (glow) glow(g);
  // the desk
  const dg = g.createLinearGradient(0, deskY, 0, deskY + 150); dg.addColorStop(0, desk[0]); dg.addColorStop(1, mix(desk[0], desk[1], 0.6));
  g.fillStyle = dg; g.fillRect(-200, deskY, W + 400, 150);
  g.fillStyle = desk[1]; g.fillRect(-200, deskY + 150, W + 400, H - deskY + 200);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-200, deskY, W + 400, 5);
  g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(-200, deskY + 150, W + 400, 10);
  if (onDesk) onDesk(g);
}
// a mug on the desk
export function mug(g, x, y, col = '#FFFFFF', s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = col; g.lineWidth = 16; g.beginPath(); g.arc(62, -70, 30, -1.2, 1.2); g.stroke();
  g.fillStyle = col; g.beginPath(); g.roundRect(-60, -140, 120, 140, 14); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(30, -140, 30, 140);
  g.fillStyle = mix(col, '#5A3A20', 0.75); g.beginPath(); g.ellipse(0, -138, 56, 10, 0, 0, 7); g.fill();
  g.restore();
}

// ---------- the classroom whiteboard on a yellow wall ----------
export function whiteboard(g, t, { x = 34, y = 110, w = W - 68, h = 1490 } = {}) {
  g.fillStyle = '#FFCB45'; g.fillRect(-200, -200, W + 400, H + 400);
  halftone(g, 0, H - 420, W, 420, 'rgba(230,150,20,0.35)', { step: 30, r0: 1, r1: 6 });
  g.save(); g.shadowColor = 'rgba(90,50,0,0.35)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
  g.fillStyle = '#C9CED6'; g.beginPath(); g.roundRect(x - 16, y - 16, w + 32, h + 32, 12); g.fill(); g.restore();
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#F1F4F8'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  // old wipes
  const r = rng(12); g.save(); g.strokeStyle = 'rgba(120,130,150,0.06)'; g.lineWidth = 40; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const px = x + r() * w, py = y + r() * h; g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + 120, py - 40, px + 200, py + 60, px + 320, py + 10); g.stroke(); }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(x + w * 0.55, y); g.lineTo(x + w * 0.75, y); g.lineTo(x + w * 0.35, y + h); g.lineTo(x + w * 0.15, y + h); g.closePath(); g.fill();
  // the tray and its markers
  g.fillStyle = '#B8BEC8'; g.fillRect(x - 10, y + h + 16, w + 20, 34); g.fillStyle = '#9AA1AD'; g.fillRect(x - 10, y + h + 44, w + 20, 8);
  [['#D3262E', 250], ['#1F5FD0', 420], ['#1A1A1A', 560]].forEach(([c, px]) => { g.fillStyle = '#F4F4F4'; g.beginPath(); g.roundRect(px, y + h + 2, 120, 26, 10); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(px + 92, y + h + 2, 34, 26, 8); g.fill(); });
}

// ---------- the runway: magenta hall, the catwalk running to us, crowds with phones on both sides ----------
export const RUN = { hy: 820, x0: 470, x1: 610, yb: 2100 };
const runX = (u, side) => { const y = lerp(RUN.hy, RUN.yb, u); return [lerp(side < 0 ? RUN.x0 : RUN.x1, side < 0 ? -220 : W + 220, u), y]; };
export const runPt = u => { const k = ease.in(u); return [W / 2, lerp(RUN.hy, RUN.yb, k), lerp(0.08, 1, k)]; };   // u along the walk -> screen x, y, scale
export function runway(g, t, { flashes = 0, neon = null } = {}) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6A1BD8'); gr.addColorStop(0.42, '#C21FB4'); gr.addColorStop(1, '#FF4FA3'); g.fillStyle = gr; g.fillRect(-200, -200, W + 400, H + 400);
  // the back wall: light panels
  for (let i = 0; i < 9; i++) { const x = 60 + i * 120, a = 0.12 + 0.08 * Math.sin(t * 2 + i); g.fillStyle = `rgba(255,220,255,${a})`; g.fillRect(x, 120, 56, RUN.hy - 140); }
  if (neon) neon(g);
  // spot cones
  for (const [x, c] of [[200, '#FFE9FF'], [880, '#FFF4D8']]) { const cg = g.createLinearGradient(x, -100, W / 2, RUN.hy + 300); cg.addColorStop(0, rgba(c, 0.32)); cg.addColorStop(1, rgba(c, 0));
    g.fillStyle = cg; g.beginPath(); g.moveTo(x - 30, -100); g.lineTo(x + 30, -100); g.lineTo(W / 2 + 220, RUN.hy + 420); g.lineTo(W / 2 - 220, RUN.hy + 420); g.closePath(); g.fill(); }
  // the floor either side, then the catwalk
  g.fillStyle = '#3A0E5E'; g.fillRect(-200, RUN.hy, W + 400, H);
  const [lx, ly] = runX(1, -1), [rx] = runX(1, 1);
  const cw = g.createLinearGradient(0, RUN.hy, 0, H); cw.addColorStop(0, '#FFD6F0'); cw.addColorStop(1, '#FFF4FB');
  g.fillStyle = cw; g.beginPath(); g.moveTo(RUN.x0, RUN.hy); g.lineTo(RUN.x1, RUN.hy); g.lineTo(rx, ly); g.lineTo(lx, ly); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(W / 2 - 8, RUN.hy); g.lineTo(W / 2 + 8, RUN.hy); g.lineTo(W / 2 + 120, ly); g.lineTo(W / 2 - 120, ly); g.closePath(); g.fill();
  // bulbs along both edges
  for (const side of [-1, 1]) for (let i = 0; i < 18; i++) {
    const u = (i / 18) ** 1.6, [x, y] = runX(u, side), r = lerp(2, 16, u), on = (i + Math.floor(t * 10)) % 4 !== 0;
    if (on) { const bg = g.createRadialGradient(x, y, 0, x, y, r * 4); bg.addColorStop(0, 'rgba(255,240,200,0.7)'); bg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = bg; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); }
    g.fillStyle = on ? '#FFFBEA' : '#C58AB8'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
}
// the crowd either side of the catwalk, near rows big; phones up, flashes going off (flashes: 0..1 how many)
export function crowd(g, t, { flashes = 0.2, seed = 5 } = {}) {
  const r = rng(seed);
  for (let row = 0; row < 4; row++) {
    const u = 0.25 + row * 0.24, y = lerp(RUN.hy, RUN.yb, u) - 40, s = lerp(0.35, 1.3, u);
    for (const side of [-1, 1]) {
      const [ex] = runX(u, side);
      for (let k = 0; k < 6; k++) {
        const x = ex + side * (70 + k * 150) * s, hue = ['#2A0A44', '#3A0F57', '#240838'][(k + row) % 3];
        g.fillStyle = hue; g.beginPath(); g.ellipse(x, y + 120 * s, 80 * s, 90 * s, 0, Math.PI, 0); g.fill();
        g.beginPath(); g.arc(x, y + 10 * s, 42 * s, 0, 7); g.fill();
        if (r() < 0.6) {   // a phone up
          const px = x - side * 46 * s, py = y - 40 * s;
          g.fillStyle = '#16101E'; g.fillRect(px - 16 * s, py - 28 * s, 32 * s, 56 * s);
          const f = r(), on = flashes > 0 && f < flashes && ((t * 7 + f * 37) % 1) < 0.18;
          g.fillStyle = on ? '#FFFFFF' : '#7FD0FF'; g.fillRect(px - 12 * s, py - 24 * s, 24 * s, 46 * s);
          if (on) {
            const fg = g.createRadialGradient(px, py, 0, px, py, 160 * s); fg.addColorStop(0, 'rgba(255,255,255,0.95)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = fg; g.fillRect(px - 160 * s, py - 160 * s, 320 * s, 320 * s);
            g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(px - 90 * s, py); g.lineTo(px + 90 * s, py); g.moveTo(px, py - 90 * s); g.lineTo(px, py + 90 * s); g.stroke();
          }
        }
      }
    }
  }
}
// a neon word: a dark tube when off, then lit with a glow (on 0..1, flickering in)
export function neonWord(g, text, x, y, size, col, on, t, { rot = 0, font = null } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = font || sans(size, 900); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fl = on <= 0 ? 0 : on >= 1 ? 1 : (Math.sin(t * 90) > 0 ? 1 : 0.25) * on;
  g.lineWidth = size * 0.09; g.lineJoin = 'round';
  g.strokeStyle = fl > 0 ? col : 'rgba(255,255,255,0.18)'; if (fl > 0) { g.shadowColor = col; g.shadowBlur = size * 0.5 * fl; }
  g.globalAlpha *= 0.4 + 0.6 * fl; g.strokeText(text, 0, 0);
  if (fl > 0) { g.shadowBlur = size * 0.25; g.strokeStyle = mix(col, '#FFFFFF', 0.6); g.lineWidth = size * 0.035; g.strokeText(text, 0, 0); }
  const m = g.measureText(text); qaRect(g, -m.width / 2, -size * 0.55, m.width, size * 1.1, 'text', text);
  g.restore();
}

// ---------- the hydraulic press on a yellow wall ----------
export const PRESS = { x0: 170, x1: 910, top: 300, base: 1180, king: 400 };
export function press(g, t, { ramY, led = null, quake = 0 } = {}) {
  const P = PRESS;
  g.fillStyle = '#FFD23F'; g.fillRect(-200, -200, W + 400, H + 400);
  halftone(g, 0, 0, W, H, 'rgba(255,150,30,0.4)', { step: 34, r0: 1, r1: 9 });
  g.fillStyle = '#2B3A67'; g.fillRect(-200, P.base + 120, W + 400, H);   // the floor
  g.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 8; i++) g.fillRect(-200, P.base + 160 + i * 90, W + 400, 4);
  const sh = quake * Math.sin(t * 90) * 8;
  g.save(); g.translate(sh, 0);
  // the columns and the crossbeam
  const steel = (x, y, w, h) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#5D6A7E'); gr.addColorStop(0.4, '#A9B6C8'); gr.addColorStop(1, '#4A5566'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  steel(P.x0, P.top, 90, P.base - P.top + 120); steel(P.x1 - 90, P.top, 90, P.base - P.top + 120);
  g.fillStyle = '#3C4A63'; g.beginPath(); g.roundRect(P.x0 - 40, P.top - 160, P.x1 - P.x0 + 80, 200, 16); g.fill();
  hazard(g, P.x0 - 40, P.top + 10, P.x1 - P.x0 + 80, 30, { k: 30 });
  if (led) led(g);
  // the piston and the ram
  steel(W / 2 - 60, P.top + 40, 120, Math.max(0, ramY - P.top - 40));
  g.fillStyle = '#3C4A63'; g.beginPath(); g.roundRect(P.x0 + 100, ramY, P.x1 - P.x0 - 200, 120, 10); g.fill();
  hazard(g, P.x0 + 100, ramY + 86, P.x1 - P.x0 - 200, 34, { k: 26 });
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(P.x0 + 110, ramY + 8, P.x1 - P.x0 - 220, 8);
  // the base
  g.fillStyle = '#3C4A63'; g.beginPath(); g.roundRect(P.x0 + 60, P.base, P.x1 - P.x0 - 120, 120, 10); g.fill();
  hazard(g, P.x0 + 60, P.base + 76, P.x1 - P.x0 - 120, 30, { k: 26 });
  g.restore();
}

// ---------- the TV studio: blue light panels, a video wall, a desk, a ticker ----------
export function studio2(g, t) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0B5CDB'); gr.addColorStop(0.55, '#2C8CFF'); gr.addColorStop(1, '#8FD3FF'); g.fillStyle = gr; g.fillRect(-200, -200, W + 400, H + 400);
  for (let i = 0; i < 7; i++) { const x = -40 + i * 190; const pg = g.createLinearGradient(x, 0, x + 70, 0); pg.addColorStop(0, 'rgba(255,255,255,0)'); pg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); pg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = pg; g.fillRect(x, 0, 70, 1500); }
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W / 2, 1500, 300 + i * 160, Math.PI, 0); g.stroke(); } g.restore();
  // the desk
  const dg = g.createLinearGradient(0, 1500, 0, 1800); dg.addColorStop(0, '#FFFFFF'); dg.addColorStop(1, '#C9DDF2'); g.fillStyle = dg;
  g.beginPath(); g.moveTo(60, 1520); g.lineTo(W - 60, 1520); g.lineTo(W + 40, 1820); g.lineTo(-40, 1820); g.closePath(); g.fill();
  g.fillStyle = '#E23B3B'; g.fillRect(-40, 1700, W + 80, 14);
}
export function ticker(g, t, text, y = 1830, { a = 1 } = {}) {
  g.save(); g.globalAlpha *= a; g.fillStyle = '#FFFFFF'; g.fillRect(0, y, W, 74); g.fillStyle = '#E23B3B'; g.fillRect(0, y, 210, 74);
  g.font = sans(34, 900); g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText('LIVE', 105, y + 38);
  g.beginPath(); g.rect(220, y, W - 220, 74); g.clip(); g.fillStyle = '#10203A'; g.textAlign = 'left'; g.font = sans(36, 800); g.letterSpacing = '2px';
  const w = g.measureText(text).width + 80, x = 240 - ((t * 180) % w); for (let k = 0; k < 4; k++) g.fillText(text, x + k * w, y + 39);
  g.restore();
}
export function liveBar(g, text, y, { a = 1, scale = 1, dot = true, col = '#E23B3B', bg = '#FFFFFF', ink = '#10203A', size = 34 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(W / 2, y); g.scale(scale, scale);
  g.font = sans(size, 900); g.letterSpacing = '3px'; const tw = g.measureText(text).width, pw = 150, w = tw + pw + 70, h = size * 1.9;
  g.shadowColor = 'rgba(0,20,60,0.3)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 8, pw - 16, h - 16, (h - 16) / 2); g.fill();
  g.fillStyle = '#FFFFFF'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = sans(size * 0.8, 900); g.fillText(dot ? 'LIVE' : 'NEW', -w / 2 + pw / 2 + 8, 2);
  g.fillStyle = ink; g.font = sans(size, 900); g.textAlign = 'left'; g.fillText(text, -w / 2 + pw + 16, 2);
  qaRect(g, -w / 2, -h / 2, w, h, 'text', text);
  g.restore();
}

// ---------- the cork board ----------
export function cork(g) {
  const img = cached('cork', W + 200, H + 200, (c, w, h) => {
    c.fillStyle = '#C98F55'; c.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 3.5; c.fillStyle = r() < 0.5 ? 'rgba(110,60,20,0.35)' : 'rgba(255,220,170,0.3)'; c.fillRect(x, y, s, s * (0.6 + r())); }
  });
  g.drawImage(img, -100, -100);
  g.save(); g.lineWidth = 50; g.strokeStyle = '#8A5A2E'; g.strokeRect(-10, -10, W + 20, H + 20); g.restore();
}
export function paperSheet(g, x, y, w, h, rot = 0) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.shadowColor = 'rgba(60,30,0,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 12;
  g.fillStyle = '#FFFDF7'; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
}

// ---------- the game show: purple sunburst, a bulb-framed display, a podium ----------
export function gameShow(g, t) {
  sunburst(g, W / 2, 620, t, { c1: '#7B2FF7', c2: '#9B4DFF', n: 26, spin: 0.12 });
  const fl = g.createLinearGradient(0, 1300, 0, H); fl.addColorStop(0, '#2A0C5C'); fl.addColorStop(1, '#14062E'); g.fillStyle = fl; g.fillRect(-200, 1300, W + 400, H);
  g.fillStyle = 'rgba(255,200,80,0.25)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(W / 2, 1340 + i * 120, 600 + i * 200, 30 + i * 18, 0, 0, 7); g.fill(); }
}
export function podium(g, x, y, name, col = '#FFC83D') {
  g.save(); const w = 360, h = 420;
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, mix(col, '#000000', 0.25)); gr.addColorStop(0.5, col); gr.addColorStop(1, mix(col, '#000000', 0.3));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2 - 30, y + h); g.lineTo(x - w / 2 + 30, y + h); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.fillRect(x - w / 2 - 10, y - 18, w + 20, 26);
  g.fillStyle = '#1A0B36'; g.beginPath(); g.roundRect(x - 140, y + 60, 280, 84, 12); g.fill();
  g.font = sans(46, 900); g.letterSpacing = '4px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFE9A8'; g.fillText(name, x, y + 104);
  g.restore();
}

// ---------- the phone in your hand (2D): the body, the screen rect it gives back, the hand round it ----------
export const PHONE2 = { x: 150, y: 250, w: 780, h: 1500, r: 96, bez: 26 };
export function phoneBody(g) {
  const P = PHONE2;
  g.save(); g.shadowColor = 'rgba(40,10,60,0.45)'; g.shadowBlur = 60; g.shadowOffsetY = 30;
  g.fillStyle = '#1B1C22'; g.beginPath(); g.roundRect(P.x, P.y, P.w, P.h, P.r); g.fill(); g.restore();
  g.strokeStyle = '#3A3C46'; g.lineWidth = 6; g.beginPath(); g.roundRect(P.x + 3, P.y + 3, P.w - 6, P.h - 6, P.r - 3); g.stroke();
  return [P.x + P.bez, P.y + P.bez, P.w - 2 * P.bez, P.h - 2 * P.bez];
}
export function phoneHand(g, sk, sleeve = '#4A3AA8') {
  const P = PHONE2;
  g.save();
  // the sleeve and the wrist from the bottom right
  g.fillStyle = sleeve; g.beginPath(); g.moveTo(P.x + P.w * 0.55, H + 60); g.bezierCurveTo(P.x + P.w * 0.6, P.y + P.h + 80, P.x + P.w + 60, P.y + P.h - 40, P.x + P.w + 260, P.y + P.h - 120); g.lineTo(W + 300, H + 60); g.closePath(); g.fill();
  const sg = g.createLinearGradient(P.x, 0, P.x + P.w + 200, 0); sg.addColorStop(0, sk.base); sg.addColorStop(1, sk.shade); g.fillStyle = sg;
  // the palm under the phone's lower right, the thumb up the left edge, three fingers round the right edge
  g.beginPath(); g.ellipse(P.x + P.w * 0.86, P.y + P.h + 10, 230, 130, -0.4, 0, 7); g.fill();
  g.beginPath(); g.roundRect(P.x - 46, P.y + P.h * 0.6, 92, 360, 46); g.fill();
  g.fillStyle = sk.hi; g.beginPath(); g.ellipse(P.x - 6, P.y + P.h * 0.6 + 50, 34, 46, 0, 0, 7); g.fill();
  g.fillStyle = sk.base; for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(P.x + P.w - 38, P.y + P.h * (0.52 + i * 0.1), 96, 118, 48); g.fill(); }
  g.strokeStyle = rgba(sk.deep, 0.5); g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(P.x + P.w - 6, P.y + P.h * (0.52 + i * 0.1) + 110); g.lineTo(P.x + P.w + 40, P.y + P.h * (0.52 + i * 0.1) + 110); g.stroke(); }
  g.restore();
}
// a chess app on the phone's screen (orange theme): the opponent's bar, the board, your bar under the captions' place
export const appBoard = ([x, y, w]) => ({ x, y: y + 200, S: w });
export function appScreen(g, scr, t, pieces, { hl = {}, under = null, over = null, me = 'YOU', them = 'OPPONENT', clock = ['9:58', '10:00'] } = {}) {
  const [x, y, w, h] = scr, bd = appBoard(scr);
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, PHONE2.r - PHONE2.bez); g.clip();
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#2B2440'); bg.addColorStop(1, '#1D1830'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  g.fillStyle = '#000000'; g.beginPath(); g.roundRect(x + w / 2 - 90, y + 22, 180, 46, 23); g.fill();   // the island
  const bar = (yy, name, rating, clk, mine) => {
    g.fillStyle = mine ? '#FF8A3D' : '#6C5CE7'; g.beginPath(); g.roundRect(x + 30, yy, 86, 86, 18); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = sans(42, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name[0], x + 73, yy + 45);
    g.textAlign = 'left'; g.font = sans(40, 900); g.fillText(name, x + 140, yy + 30); g.font = sans(28, 700); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText(rating, x + 140, yy + 68);
    g.fillStyle = mine ? '#FFFFFF' : '#3A3254'; g.beginPath(); g.roundRect(x + w - 200, yy + 10, 170, 66, 12); g.fill();
    g.fillStyle = mine ? '#1D1830' : '#FFFFFF'; g.font = mono(40, 800); g.textAlign = 'center'; g.fillText(clk, x + w - 115, yy + 45);
  };
  bar(bd.y - 110, them, '1180', clock[1], false);
  bar(bd.y + bd.S + 176, me, '1150', clock[0], true);
  flatBoard(g, bd.x, bd.y, bd.S, pieces, { light: '#FFE7C2', dark: '#F08A4B', hl, under, over, ph: 0.9 });
  g.restore();
  return bd;
}
