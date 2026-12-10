// What the series draws over the picture, the same way in every episode: the orange ring of a SAVE, the frame folding
// into a point on LOAD, the ticket's ladder of levels, titles, name cards, chalk marks, speech bubbles. All 2D, drawn on
// the frame's canvas after the 3D render; every function is a pure function of its arguments.
import * as THREE from 'three';
import { W, H, TAU, clamp, lerp, smooth, srand, rr, noise1, overshoot, ease } from '../engine/util.js';
import { project } from '../engine/stage.js';
import { grain, burstStar, speedLines } from '../engine/overlay.js';

export const ORANGE = '#F28A1E', INK = '#1B1524', PAPER = '#FBF6EA';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const txt = (g, font, align = 'center', base = 'middle') => { g.font = font; g.textAlign = align; g.textBaseline = base; };
const _p = new THREE.Vector3();

// ---- SAVE: a ring of light running over the ground from a point in the world ------------------------------------------------
export function saveRing(g, cam, center, r, { alpha = 1, width = 11, y = center.y, color = ORANGE } = {}) {
  if (alpha <= 0.004 || r <= 0.01) return;
  const N = 120, pts = [];
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, p = project(_p.set(center.x + Math.cos(a) * r, y, center.z + Math.sin(a) * r), cam); pts.push(p[2] < 1 && p[2] > -1 && Math.abs(p[0]) < 6000 && Math.abs(p[1]) < 6000 ? p : null); }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c, blur] of [[width * 2.2, rgba(color, 0.35 * alpha), 30], [width, rgba(color, alpha), 14], [width * 0.34, `rgba(255,244,214,${alpha})`, 0]]) {
    g.lineWidth = w; g.strokeStyle = c; g.shadowColor = color; g.shadowBlur = blur; g.beginPath(); let pen = false;
    for (const p of pts) { if (!p) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; }
    g.stroke();
  }
  g.restore();
}
// the whole effect on a shot's clock: dt seconds after the word "save"
export function save(g, cam, center, dt, { speed = 9, life = 1.7, tint = 0.16, width = 11 } = {}) {
  if (dt < 0 || dt > life) return;
  const k = dt / life;
  if (tint) { g.fillStyle = rgba(ORANGE, tint * Math.exp(-dt * 7)); g.fillRect(0, 0, W, H); }
  saveRing(g, cam, center, 0.15 + dt * speed, { alpha: (1 - k) ** 1.3, width }); saveRing(g, cam, center, Math.max(0, dt - 0.16) * speed, { alpha: 0.5 * (1 - k) ** 2, width: width * 0.5 });
}

// ---- LOAD: the picture folds into a line, then a point (k 0 -> 1), and opens from it again (k 1 -> 0) --------------------------
let TMP = null;
export function collapse(g, k, at = null) {
  if (k <= 0.002) return;
  const [ax, ay] = at || [W / 2, H / 2], e = smooth(clamp(k)), s = 1 - e;
  if (!TMP) { TMP = document.createElement('canvas'); TMP.width = W; TMP.height = H; }
  TMP.getContext('2d').drawImage(g.canvas, 0, 0);
  g.save(); g.fillStyle = '#0B0710'; g.fillRect(0, 0, W, H);
  if (s > 0.004) {
    const sx = Math.pow(s, 0.5), sy = Math.pow(s, 1.9);
    g.translate(ax, ay); g.scale(sx, sy); g.translate(-ax, -ay); g.drawImage(TMP, 0, 0);
    g.fillStyle = rgba(ORANGE, 0.6 * e); g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,240,210,${0.5 * e * e})`; g.fillRect(0, 0, W, H);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  const glow = (rad, a) => { const gr = g.createRadialGradient(ax, ay, 0, ax, ay, rad); gr.addColorStop(0, `rgba(255,236,200,${a})`); gr.addColorStop(0.25, rgba(ORANGE, 0.8 * a)); gr.addColorStop(1, rgba(ORANGE, 0)); g.fillStyle = gr; g.fillRect(ax - rad, ay - rad, rad * 2, rad * 2); };
  g.globalCompositeOperation = 'lighter';
  const line = W * 1.2 * Math.pow(s, 0.5) + 60 * e, lg = g.createLinearGradient(ax - line, 0, ax + line, 0); lg.addColorStop(0, rgba(ORANGE, 0)); lg.addColorStop(0.5, `rgba(255,226,180,${e})`); lg.addColorStop(1, rgba(ORANGE, 0));
  g.fillStyle = lg; g.fillRect(ax - line, ay - 3 - 5 * e, line * 2, 6 + 10 * e);
  glow(40 + 320 * e * (1 - e) * 2 + 60 * e, e); glow(16 + 10 * e, e);
  g.restore();
}
export const flash = (g, k, color = '#FFFFFF') => { if (k > 0.004) { g.save(); g.globalAlpha = clamp(k); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); } };

// ---- words on the picture ---------------------------------------------------------------------------------------------------
// a title set in the frame (MONDAY): letters land one after another. t: seconds since it began; out: second it leaves at
export function title(g, text, t, { x = W / 2, y = H * 0.3, size = 250, font = 'Anton', color = '#FFFFFF', ink = INK, gap = 0.045, sub = null, out = null, track = 0.06 } = {}) {
  if (t < 0) return;
  const fade = out === null ? 1 : 1 - clamp((t - out) / 0.18);
  if (fade <= 0) return;
  g.save(); txt(g, `${size}px ${font}`, 'left'); g.lineJoin = 'round';
  const ws = [...text].map(ch => g.measureText(ch).width + size * track), total = ws.reduce((a, b) => a + b, 0) - size * track; let cx = x - total / 2;
  [...text].forEach((ch, i) => {
    const u = clamp((t - i * gap) / 0.16), w = ws[i] - size * track;
    if (u > 0 && ch !== ' ') {
      const s = lerp(1.7, 1, overshoot(u, 1.2));
      g.save(); g.translate(cx + w / 2, y); g.scale(s, s); g.globalAlpha = clamp(u * 3) * fade; g.textAlign = 'center';
      g.fillStyle = rgba(ink, 0.55); g.fillText(ch, size * 0.035, size * 0.05); g.strokeStyle = ink; g.lineWidth = size * 0.085; g.strokeText(ch, 0, 0); g.fillStyle = color; g.fillText(ch, 0, 0); g.restore();
    }
    cx += ws[i];
  });
  if (sub) { const u = clamp((t - text.length * gap - 0.05) / 0.2); if (u > 0) { g.globalAlpha = u * fade; txt(g, `${size * 0.26}px Bebas`); const w = g.measureText(sub).width + size * 0.3; g.fillStyle = ink; g.fillRect(x - w / 2, y + size * 0.56, w, size * 0.36); g.fillStyle = ORANGE; g.fillText(sub, x, y + size * 0.75); } }
  g.restore();
}
// a name on a slanted bar, a line under it; slides in from the left
export function nameCard(g, name, sub, t, { x = 110, y = H - 260, color = ORANGE, size = 104, out = null } = {}) {
  if (t < 0) return;
  const k = overshoot(clamp(t / 0.22), 0.9) * (out === null ? 1 : 1 - smooth(clamp((t - out) / 0.16)));
  if (k <= 0.001) return;
  g.save(); txt(g, `${size}px Anton`, 'left'); const w = g.measureText(name).width + size * 0.9;
  g.translate(x - (1 - k) * (w + x + 80), y); g.transform(1, 0, -0.2, 1, 0, 0);
  g.fillStyle = rgba(INK, 0.5); g.fillRect(14, 14, w, size * 1.22); g.fillStyle = color; g.fillRect(0, 0, w, size * 1.22); g.fillStyle = INK; g.fillRect(0, size * 1.22, w * 0.86, size * 0.5);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeText(name, size * 0.42, size * 0.66); g.fillText(name, size * 0.42, size * 0.66);
  if (sub) { txt(g, `${size * 0.36}px Bebas`, 'left'); g.fillStyle = '#FFFFFF'; g.fillText(sub, size * 0.42, size * 1.49); }
  g.restore();
}
// chalk: handwriting with a dry edge. Lines of text are split by \n
export function chalk(g, text, x, y, size = 110, { color = '#FFFFFF', alpha = 1, rot = 0, align = 'center', font = 'Caveat', seed = 3 } = {}) {
  if (alpha <= 0.004) return;
  const r = srand(seed); g.save(); g.translate(x, y); g.rotate(rot); txt(g, `700 ${size}px ${font}`, align);
  text.split('\n').forEach((ln, i) => { for (let k = 0; k < 3; k++) { g.fillStyle = rgba(color, alpha * (k ? 0.4 : 0.92)); g.fillText(ln, rr(r, -2.5, 2.5) * (k ? 1 : 0), i * size * 0.95 + rr(r, -2.5, 2.5) * (k ? 1 : 0)); } });
  g.restore();
}
// a marker label with an ink edge (numbers, stamps, attempt counters)
export function label(g, text, x, y, size = 90, { color = '#FFFFFF', ink = INK, font = 'Anton', rot = 0, alpha = 1, align = 'center', pop = 1 } = {}) {
  if (alpha <= 0.004 || pop <= 0.004) return;
  g.save(); g.translate(x, y); g.rotate(rot); const s = lerp(1.6, 1, overshoot(clamp(pop), 1.2)); g.scale(s, s); g.globalAlpha = clamp(alpha) * clamp(pop * 3); txt(g, `${size}px ${font}`, align); g.lineJoin = 'round';
  text.split('\n').forEach((ln, i) => { const yy = i * size * 1.05; g.strokeStyle = ink; g.lineWidth = size * 0.16; g.strokeText(ln, 0, yy); g.fillStyle = color; g.fillText(ln, 0, yy); });
  g.restore();
}
// a rubber stamp: a tilted frame with text, slammed on (k 0..1). A second line (after \n) is set small under the first
let STAMP = null;
export function stamp(g, text, x, y, k, { size = 92, color = '#D9362F', rot = -0.12, font = 'Anton' } = {}) {
  if (k <= 0.004) return;
  if (!STAMP) { STAMP = document.createElement('canvas'); STAMP.width = 1600; STAMP.height = 520; }      // drawn apart, so the worn spots do not eat the paper under it
  const c = STAMP.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, 1600, 520); c.translate(800, 260); txt(c, `${size}px ${font}`);
  const [a, b] = text.split('\n'); let tw = c.measureText(a).width; if (b) { c.font = `${size * 0.4}px ${font}`; tw = Math.max(tw, c.measureText(b).width); c.font = `${size}px ${font}`; }
  const w = tw + size * 0.7, h = size * (b ? 1.92 : 1.42); c.strokeStyle = color; c.lineWidth = size * 0.1; c.strokeRect(-w / 2, -h / 2, w, h); c.lineWidth = size * 0.035; c.strokeRect(-w / 2 + size * 0.12, -h / 2 + size * 0.12, w - size * 0.24, h - size * 0.24);
  c.fillStyle = color; c.fillText(a, 0, b ? -size * 0.2 : size * 0.04); if (b) { c.font = `${size * 0.4}px ${font}`; c.fillText(b, 0, size * 0.6); }
  c.globalCompositeOperation = 'destination-out'; const r = srand(text.length); for (let i = 0; i < 70; i++) { c.globalAlpha = rr(r, 0.2, 0.7); c.fillRect(rr(r, -w / 2, w / 2), rr(r, -h / 2, h / 2), rr(r, 3, 22), rr(r, 2, 5)); }
  g.save(); g.translate(x, y); g.rotate(rot); const s = lerp(2.6, 1, smooth(clamp(k * 1.4))); g.scale(s, s); g.globalAlpha = clamp(k * 4); g.drawImage(STAMP, -800, -260); g.restore();
}
// a speech bubble with a tail to (tx, ty); k 0..1 pops it in
export function bubble(g, text, x, y, { tx = x, ty = y + 200, k = 1, size = 64, font = 'Caveat', pad = 34, fill = '#FFFFFF', color = INK, shake = 0, seed = 1 } = {}) {
  if (k <= 0.004) return;
  const lines = text.split('\n'); g.save(); txt(g, `700 ${size}px ${font}`);
  const w = Math.max(...lines.map(l => g.measureText(l).width)) + pad * 2, h = lines.length * size * 0.98 + pad * 1.5, s = overshoot(clamp(k), 1.1);
  g.translate(x + noise1(seed * 3.1 + k * 40, 1) * shake, y + noise1(seed * 5.3 + k * 40, 2) * shake); g.scale(s, s); g.globalAlpha = clamp(k * 3);
  const dx = tx - x, dy = ty - y, a = Math.atan2(dy, dx), bx = clamp(dx, -w / 2 + 50, w / 2 - 50) * 0.4, by = dy > 0 ? h / 2 - 4 : -h / 2 + 4;
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = color; g.fillStyle = fill;
  g.beginPath(); g.moveTo(bx - 26, by); g.lineTo(bx + Math.cos(a) * 60 + dx * 0.12, by + Math.sin(a) * 78); g.lineTo(bx + 26, by); g.closePath(); g.stroke();
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.min(46, h / 2)); g.stroke(); g.fill();
  g.beginPath(); g.moveTo(bx - 26, by); g.lineTo(bx + Math.cos(a) * 60 + dx * 0.12, by + Math.sin(a) * 78); g.lineTo(bx + 26, by); g.closePath(); g.fill();
  g.fillStyle = color; lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 0.98 + size * 0.04));
  g.restore();
}
// an impact word (BLUE EIGHTY!): a burst behind it, the letters shaking for a moment
export function bigWord(g, text, x, y, t, { size = 230, color = '#FFFFFF', fill2 = ORANGE, rot = -0.06, seed = 1, f = 0, star = true } = {}) {
  if (t < 0) return;
  const pop = overshoot(clamp(t / 0.12), 1.6), sh = 14 * Math.exp(-t * 9);
  g.save(); g.translate(x + noise1(f * 0.9, seed) * sh, y + noise1(f * 0.9, seed + 3) * sh); g.rotate(rot); g.scale(pop, pop); txt(g, `${size}px Anton`);
  if (star) burstStar(g, 0, 0, g.measureText(text).width * 0.72, seed + (f % 3), { fill: fill2, stroke: INK, lw: 14, points: 17, inner: 0.72 });
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = size * 0.17; g.strokeText(text, 0, 0); g.fillStyle = rgba(INK, 0.6); g.fillText(text, size * 0.04, size * 0.05); g.fillStyle = color; g.fillText(text, 0, 0);
  g.restore();
}

// a level is reached: "LEVEL n" on a slanted bar, then its name lands under it, letter by letter.
// t: seconds since the bar came; at: the second the name lands
export function levelUp(g, n, name, t, { at = 0.5, x = W / 2, y = H * 0.74, size = 210 } = {}) {
  if (t < 0) return;
  const k = overshoot(clamp(t / 0.18), 0.9), bw = 440, bh = 96;
  g.save(); g.translate(x, y - size * 0.66); g.transform(1, 0, -0.14, 1, 0, 0); g.scale(k, k);
  g.fillStyle = rgba(INK, 0.5); g.fillRect(-bw / 2 + 10, -bh / 2 + 12, bw, bh); g.fillStyle = INK; g.fillRect(-bw / 2, -bh / 2, bw, bh); g.fillStyle = ORANGE; g.fillRect(-bw / 2, bh / 2 - 12, bw, 12);
  txt(g, '78px Bebas'); g.fillStyle = '#FFFFFF'; g.fillText(`LEVEL ${n}`, 0, -4);
  g.restore();
  if (t >= at) { const h = t - at; if (h < 0.16) flash(g, 0.5 * (1 - h / 0.16)); title(g, name, h, { x, y: y + size * 0.12, size, gap: 0.035 }); }
}

// ---- the ticket's ladder: a strip of paper at the side of the frame ------------------------------------------------------------
export const LEVELS = ['CHEATER', 'UNTOUCHABLE', 'SMOOTH', 'LEGEND', 'PSYCHIC', 'PERFECT START', 'WITNESS', 'LISTENER', 'DONE RELOADING'];
function strip(g, w, h, seed = 5) {      // torn paper, origin at its centre
  const r = srand(seed), z = 13; g.beginPath(); g.moveTo(-w / 2, -h / 2);
  for (let x = -w / 2; x < w / 2; x += z * 2) { g.lineTo(x + z, -h / 2 + z * rr(r, 0.5, 1)); g.lineTo(Math.min(x + z * 2, w / 2), -h / 2); }
  g.lineTo(w / 2, h / 2); for (let x = w / 2; x > -w / 2; x -= z * 2) { g.lineTo(x - z, h / 2 - z * rr(r, 0.5, 1)); g.lineTo(Math.max(x - z * 2, -w / 2), h / 2); }
  g.closePath();
}
function odo(g, x, y, n, digits = 4, s = 1) {      // counter wheels
  const str = String(Math.max(0, Math.round(n))).padStart(digits, '0'), w = 46 * s, h = 62 * s;
  [...str].forEach((ch, i) => { const cx = x + i * (w + 5 * s); g.fillStyle = INK; g.beginPath(); g.roundRect(cx, y - h / 2, w, h, 6 * s); g.fill(); g.fillStyle = '#FFF6E2'; txt(g, `${46 * s}px Elite`); g.fillText(ch, cx + w / 2, y + 4 * s); });
  return digits * (w + 5 * s);
}
// k: 0..1 slides it in from below. lit: levels printed; fresh: 0..1 typing of the newest one; mask: levels (1-based) printed
// as ink bars; loads: number on the counter or null; stamp: text or null (stampK 0..1 slams it on); hot: orange glow 0..1
export function receipt(g, { k = 1, lit = 0, fresh = 1, mask = [], loads = null, stamp: st = null, stampK = 1, x = W * 0.79, y = H * 0.5, s = 1, rot = -0.04, hot = 0, names = LEVELS, f = 0 } = {}) {
  if (k <= 0.002) return;
  const PW = 560, RH = 64, top = 236, PH = top + 9 * RH + 150;
  g.save(); g.translate(x, y + (1 - overshoot(clamp(k), 0.6)) * H * 1.15); g.rotate(rot + (1 - clamp(k)) * 0.2); g.scale(s, s);
  g.save(); g.translate(16, 22); strip(g, PW, PH); g.fillStyle = 'rgba(20,12,30,0.4)'; g.fill(); g.restore();
  strip(g, PW, PH); const pg = g.createLinearGradient(-PW / 2, 0, PW / 2, 0); pg.addColorStop(0, '#F3ECD9'); pg.addColorStop(0.2, PAPER); pg.addColorStop(1, '#F1E9D6'); g.fillStyle = pg; g.fill();
  if (hot > 0.01) { g.save(); strip(g, PW, PH); g.clip(); const hg = g.createLinearGradient(0, PH / 2, 0, -PH / 2); hg.addColorStop(0, rgba(ORANGE, 0.4 * hot)); hg.addColorStop(0.6, rgba(ORANGE, 0)); g.fillStyle = hg; g.fillRect(-PW / 2, -PH / 2, PW, PH); g.restore(); }
  const y0 = -PH / 2;
  g.fillStyle = '#B0544A'; txt(g, '70px Pacifico'); g.fillText("June's", 0, y0 + 66);
  g.fillStyle = rgba(INK, 0.75); txt(g, '24px Elite'); g.fillText('LAUNDROMAT  ·  TICKET No. 001', 0, y0 + 124);
  g.fillStyle = INK; txt(g, '44px Elite'); g.fillText('1 SAVE SLOT', 0, y0 + 176);
  g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(-PW / 2 + 34, y0 + top - 26); g.lineTo(PW / 2 - 34, y0 + top - 26); g.moveTo(-PW / 2 + 34, y0 + top + 9 * RH + 10); g.lineTo(PW / 2 - 34, y0 + top + 9 * RH + 10); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    const yy = y0 + top + i * RH + RH / 2 - 6, done = i < lit, newest = i === lit - 1, lx = -PW / 2 + 40;
    if (newest && (fresh < 1 || hot > 0.01)) { g.fillStyle = rgba(ORANGE, 0.34 * Math.max(hot, fresh < 1 ? 1 : 0)); g.fillRect(-PW / 2 + 22, yy - RH / 2 + 4, PW - 44, RH - 8); }
    txt(g, '36px Elite', 'left'); g.fillStyle = done ? INK : rgba(INK, 0.3); g.fillText(`LV ${i + 1}`, lx, yy + 3);
    if (done) {
      const nm = names[i], shown = newest ? nm.slice(0, Math.floor(clamp(fresh) * nm.length + 0.001)) : nm;
      if (mask.includes(i + 1)) { g.fillStyle = INK; const r = srand(i + 3); let bx = lx + 118; for (let b = 0; b < 3; b++) { const bw = rr(r, 54, 110); g.fillRect(bx, yy - 15, bw, 30); bx += bw + 12; } }
      else { g.fillStyle = INK; g.fillText(shown, lx + 118, yy + 3); if (newest && fresh < 1 && f % 6 < 4) g.fillRect(lx + 118 + g.measureText(shown).width + 4, yy - 18, 20, 36); }
      if (!newest || fresh >= 1) { g.strokeStyle = ORANGE; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(PW / 2 - 78, yy); g.lineTo(PW / 2 - 64, yy + 14); g.lineTo(PW / 2 - 40, yy - 16); g.stroke(); }
    } else { g.fillStyle = i === 8 ? ORANGE : rgba(INK, 0.3); g.fillText(i === 8 ? '? ? ?' : '· · · · · ·', lx + 118, yy + 3); }
  }
  const fy = y0 + top + 9 * RH + 78;
  if (loads !== null) { g.fillStyle = INK; txt(g, '36px Elite', 'left'); g.fillText('LOADS', -PW / 2 + 40, fy + 4); odo(g, -PW / 2 + 190, fy, loads, 4); }
  g.restore();
  if (st) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); stamp(g, st, 0, 40, stampK, { size: st.includes('\n') ? 128 : 46, rot: -0.1 }); g.restore(); }
}
// the counter alone, as a tab of paper in a corner
export function loads(g, n, { x = W - 400, y = 96, k = 1, s = 1, label: lb = 'LOADS' } = {}) {
  if (k <= 0.002) return;
  g.save(); g.translate(x, y - (1 - overshoot(clamp(k), 0.8)) * 260); g.rotate(0.025); g.scale(s, s);
  g.fillStyle = 'rgba(20,12,30,0.35)'; g.fillRect(8, 12, 360, 104); g.fillStyle = PAPER; g.fillRect(0, 0, 360, 104); g.fillStyle = INK; txt(g, '34px Elite', 'left'); g.fillText(lb, 22, 56); odo(g, 148, 52, n, 4, 0.92);
  g.restore();
}
// a stat sheet: rows of [name, value text, bar 0..1]
export function stats(g, head, rows, t, { x = 1130, y = 250, w = 620, color = ORANGE } = {}) {
  if (t < 0) return;
  const k = overshoot(clamp(t / 0.22), 0.8); g.save(); g.translate(x + (1 - k) * 900, y); g.transform(1, 0, -0.08, 1, 0, 0);
  const h = 150 + rows.length * 104; g.fillStyle = rgba(INK, 0.5); g.fillRect(16, 18, w, h); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.fillRect(0, 0, w, 112);
  g.fillStyle = '#FFFFFF'; txt(g, '78px Anton', 'left'); g.fillText(head[0], 30, 60); g.fillStyle = color; txt(g, '50px Bebas', 'right'); g.fillText(head[1], w - 30, 64);
  rows.forEach(([name, val, bar], i) => {
    const yy = 174 + i * 104, u = smooth(clamp((t - 0.25 - i * 0.16) / 0.3));
    g.fillStyle = INK; txt(g, '50px Bebas', 'left'); g.fillText(name, 30, yy); txt(g, '62px Anton', 'right'); g.globalAlpha = clamp((t - 0.3 - i * 0.16) * 6); g.fillText(val, w - 30, yy + 2); g.globalAlpha = 1;
    g.fillStyle = rgba(INK, 0.14); g.fillRect(30, yy + 34, w - 60, 16); g.fillStyle = color; g.fillRect(30, yy + 34, (w - 60) * bar * u, 16);
  });
  g.restore();
}

// ---- drawn inserts -----------------------------------------------------------------------------------------------------------
// Theo's eye fills the frame; the headlights of the van grow in it (u 0..1), rain crosses the iris
// what: 'van' (two headlights in the rain) | 'ball' (a dodgeball on its way, in a gym)
export function eyeInsert(g, { t, u, f, flash: fl = 0, skin = '#F7ECE4', what = 'van' }) {
  const k = 1.02 + 0.1 * ease.out(u), near = 1 / lerp(3.0, 1.15, Math.pow(u, 1.5));
  g.save(); g.translate(W / 2 + noise1(t * 21, 1) * 5, H / 2 + noise1(t * 25, 2) * 5); g.scale(k, k); g.translate(-W / 2, -H / 2);
  const sk = g.createRadialGradient(1180, 420, 100, 960, 540, 1250); sk.addColorStop(0, '#FCF5EF'); sk.addColorStop(0.6, '#EFE0D8'); sk.addColorStop(1, '#C9B6B8'); g.fillStyle = sk; g.fillRect(-300, -300, W + 600, H + 600);
  const gl = g.createLinearGradient(0, -100, 0, 520); gl.addColorStop(0, 'rgba(70,62,110,0.62)'); gl.addColorStop(1, 'rgba(70,62,110,0)'); g.fillStyle = gl; g.fillRect(-300, -300, W + 600, 900);
  g.strokeStyle = 'rgba(70,62,110,0.5)'; g.lineWidth = 7; g.lineCap = 'round'; const r = srand(4);
  for (let i = 0; i < 44; i++) { const x = (i + r()) / 44 * (W + 300) - 150; g.beginPath(); g.moveTo(x, -120); g.lineTo(x + rr(r, -14, 14), rr(r, 40, 330)); g.stroke(); }
  const ex = 990, ey = 640, rx = 318, ry = 392;
  g.strokeStyle = 'rgba(120,96,128,0.55)'; g.lineWidth = 12; g.beginPath(); g.ellipse(ex, ey + ry + 60, rx * 0.9, 70, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.ellipse(ex, ey, rx - 16, ry - 16, 0, 0, TAU); g.clip();
  if (what === 'ball') {
    const wl = g.createLinearGradient(0, ey - ry, 0, ey + ry); for (const [a, col] of [[0, '#6E6756'], [0.42, '#655D4A'], [0.42, '#16264A'], [0.6, '#111E3C'], [0.6, '#7A5326'], [1, '#4E3414']]) wl.addColorStop(a, col); g.fillStyle = wl; g.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);
    const br = 300 * near, bx = ex - 16 + 30 * near, by = ey + 30 - 50 * near;
    g.fillStyle = 'rgba(20,12,30,0.3)'; g.beginPath(); g.ellipse(bx, ey + ry * 0.66, br * 0.8, br * 0.14, 0, 0, TAU); g.fill();
    const rg = g.createRadialGradient(bx - br * 0.32, by - br * 0.36, br * 0.08, bx, by, br); rg.addColorStop(0, '#FF8470'); rg.addColorStop(0.55, '#E23B30'); rg.addColorStop(1, '#9A1D1B'); g.fillStyle = rg; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, r0 = br + 26, r1 = br + 26 + 70 * near; g.beginPath(); g.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0); g.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1); g.stroke(); }
  } else {
  const sky = g.createLinearGradient(0, ey - ry, 0, ey + ry); sky.addColorStop(0, '#0E1424'); sky.addColorStop(0.52, '#27324C'); sky.addColorStop(0.56, '#10141F'); sky.addColorStop(1, '#05060A'); g.fillStyle = sky; g.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);
  const hy = ey + 26, sep = 520 * near * 0.5, rad = 150 * near * 0.5, cx = ex - 26 + 40 * near;
  g.fillStyle = '#05060A'; g.beginPath(); g.roundRect(cx - sep * 1.45, hy - sep * 2.5, sep * 2.9, sep * 2.9, sep * 0.3); g.fill();
  for (const s of [-1, 1]) {
    const x = cx + s * sep, gr = g.createRadialGradient(x, hy, 0, x, hy, rad * 5.2);
    gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.16, 'rgba(255,196,110,0.95)'); gr.addColorStop(0.45, 'rgba(255,150,60,0.32)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = gr; g.fillRect(x - rad * 6, hy - rad * 6, rad * 12, rad * 12);
    g.fillStyle = 'rgba(255,190,110,0.5)'; g.fillRect(x - rad * 4.4, hy - rad * 0.09, rad * 8.8, rad * 0.18);
    const rf = g.createLinearGradient(0, hy, 0, hy + rad * 9); rf.addColorStop(0, 'rgba(255,190,110,0.5)'); rf.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = rf; g.fillRect(x - rad * 0.55, hy + rad * 0.6, rad * 1.1, rad * 9);
  }
  g.strokeStyle = 'rgba(210,225,255,0.3)'; g.lineWidth = 3; const r2 = srand(9);
  for (let i = 0; i < 40; i++) { const x = ex - rx + r2() * rx * 2, y0 = ((r2() + t * rr(r2, 1.6, 2.6)) % 1) * ry * 2.4 + ey - ry * 1.2, L = rr(r2, 40, 110); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + L * 0.12, y0 + L); g.stroke(); }
  }
  g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex - 118, ey - 196, 74, 92, -0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(ex + 150, ey + 250, 24, 30, 0, 0, TAU); g.fill();
  const bi = 122 - 30 * ease.out(u);
  g.strokeStyle = INK; g.lineWidth = 92; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 560, bi - 28); g.quadraticCurveTo(ex - 60, bi - 190, ex + 620, bi + 118); g.stroke();
  const sy = 300 + 520 * u; g.fillStyle = 'rgba(190,225,255,0.92)'; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.moveTo(1580, sy - 82); g.quadraticCurveTo(1640, sy + 10, 1580, sy + 34); g.quadraticCurveTo(1520, sy + 10, 1580, sy - 82); g.closePath(); g.fill(); g.stroke();
  g.restore();
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(20,12,30,0)'); vg.addColorStop(1, 'rgba(20,12,30,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (fl > 0.01) { g.fillStyle = `rgba(255,220,170,${0.3 * fl})`; g.fillRect(0, 0, W, H); }
  grain(g, f, 0.05);
}
// a plain coloured ground for a drawn insert: two tones, a soft spot, halftone dots in a corner
export function backdrop(g, a = '#F6D9A8', b = '#F2B45E', { dots = true, seed = 1, cx = W / 2, cy = H / 2 } = {}) {
  const gr = g.createRadialGradient(cx, cy, 80, cx, cy, W * 0.75); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (dots) { g.fillStyle = 'rgba(255,255,255,0.16)'; for (let j = 0; j < 14; j++) for (let i = 0; i < 22; i++) { const x = W - i * 44 - (j % 2) * 22, y = H - j * 38, rad = Math.max(0, 15 - (i + j) * 0.75); if (rad > 0.5) { g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); } } }
}
export { speedLines, grain, burstStar };
