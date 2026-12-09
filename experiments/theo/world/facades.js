// Painted building fronts. Every facade is drawn on a canvas in metres (ink lines, stains, lit and dark windows),
// with a second canvas for what glows, so windows and signs light up through the bloom.
import * as THREE from 'three';
import { srand, rr, pick, TAU } from '../engine/util.js';

const INKA = a => `rgba(22,18,30,${a})`;

export function paint(wm, hm, px, draw) {
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(wm * px); c.height = Math.round(hm * px); return c; };
  const c = mk(), e = mk(), g = c.getContext('2d'), ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, e.width, e.height);
  for (const k of [g, ge]) { k.setTransform(px, 0, 0, -px, 0, c.height); k.lineJoin = 'round'; k.lineCap = 'round'; }   // metres, y up
  draw(g, ge);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(c), emissiveMap: tex(e) };
}
// text drawn upright in the y-up metre space
export function label(g, txt, x, y, size, font, color, { align = 'center', stroke = null, lw = 0.02, spacing = 0, rot = 0, base = 'middle' } = {}) {
  const k = size / 100;   // draw with a 100 px font and scale: tiny font sizes do not rasterise well
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, -k); g.font = `100px ${font}`; g.textAlign = align; g.textBaseline = base;
  if (spacing) g.letterSpacing = spacing + 'px';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw / k; g.strokeText(txt, 0, 0); }
  g.fillStyle = color; g.fillText(txt, 0, 0); g.restore();
}

export function wall(g, w, h, color, { style = 'brick', seed = 1, line = 0.16, wet = 0.25 } = {}) {
  const r = srand(seed);
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  if (style === 'brick') {
    g.strokeStyle = INKA(line); g.lineWidth = 0.012;
    for (let y = 0.09, k = 0; y < h; y += 0.09, k++) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (k % 2) * 0.13; x < w; x += 0.26) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 0.09); g.stroke(); } }
    for (let i = 0; i < w * h * 1.6; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : INKA(0.1); g.fillRect(Math.floor(r() * w / 0.26) * 0.26 + (Math.floor(r() * 2) * 0.13), Math.floor(r() * h / 0.09) * 0.09, 0.26, 0.09); }
  } else if (style === 'siding') {
    g.strokeStyle = INKA(line); g.lineWidth = 0.014;
    for (let y = 0.18; y < h; y += 0.18) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  } else if (style === 'panel') {
    g.strokeStyle = INKA(line); g.lineWidth = 0.02;
    for (let x = 1.2; x < w; x += 1.2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  } else {   // plaster: soft blotches
    for (let i = 0; i < w * h * 0.5; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.045)' : INKA(0.05); g.beginPath(); g.ellipse(r() * w, r() * h, rr(r, 0.2, 0.9), rr(r, 0.1, 0.4), 0, 0, TAU); g.fill(); }
  }
  // rain: dark streaks running down from the top and from ledges, darker at the foot of the wall
  for (let i = 0; i < w * 2.2; i++) { const x = r() * w, y0 = h - r() * h * 0.5, l = rr(r, 0.4, 2.4); const gr = g.createLinearGradient(0, y0, 0, y0 - l); gr.addColorStop(0, INKA(0.2 * wet / 0.25)); gr.addColorStop(1, INKA(0)); g.fillStyle = gr; g.fillRect(x, y0 - l, rr(r, 0.03, 0.12), l); }
  const gr = g.createLinearGradient(0, 0, 0, 1.3); gr.addColorStop(0, INKA(wet)); gr.addColorStop(1, INKA(0)); g.fillStyle = gr; g.fillRect(0, 0, w, 1.3);
}

// a window; lit: null (dark) or a colour; kind: 'sash' | 'plain'
export function win(g, ge, x, y, w, h, { lit = null, frame = '#D9D4C6', seed = 1, blind = 0, sill = true, glow = 1 } = {}) {
  const r = srand(seed);
  g.fillStyle = INKA(0.9); g.fillRect(x - 0.07, y - 0.07, w + 0.14, h + 0.14);
  g.fillStyle = frame; g.fillRect(x - 0.05, y - 0.05, w + 0.1, h + 0.1);
  if (lit) {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, lit); gr.addColorStop(1, '#FFF4D2');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    ge.globalAlpha = glow; ge.fillStyle = lit; ge.fillRect(x, y, w, h); ge.globalAlpha = 1;
    // curtains and a shadow of something inside
    for (const k of [g, ge]) {
      k.fillStyle = 'rgba(120,60,30,0.35)'; k.fillRect(x, y, w * rr(r, 0.12, 0.3), h); k.fillRect(x + w * (1 - rr(r, 0.1, 0.28)), y, w * 0.3, h);
      if (r() < 0.6) { k.fillStyle = 'rgba(60,30,20,0.5)'; k.beginPath(); k.ellipse(x + w * rr(r, 0.35, 0.65), y + h * 0.12, w * 0.12, h * 0.2, 0, 0, TAU); k.fill(); }
    }
  } else {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#232A3A'); gr.addColorStop(1, '#3B4558');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(190,205,230,0.16)'; g.beginPath(); g.moveTo(x, y + h * 0.55); g.lineTo(x + w * 0.45, y + h); g.lineTo(x + w * 0.75, y + h); g.lineTo(x, y + h * 0.2); g.closePath(); g.fill();
  }
  if (blind > 0) { for (const k of [g, ge]) { k.fillStyle = lit ? 'rgba(250,236,200,0.85)' : '#586072'; k.fillRect(x, y + h * (1 - blind), w, h * blind); k.strokeStyle = INKA(0.25); k.lineWidth = 0.012; for (let yy = y + h * (1 - blind) + 0.06; yy < y + h; yy += 0.08) { k.beginPath(); k.moveTo(x, yy); k.lineTo(x + w, yy); k.stroke(); } } }
  g.strokeStyle = frame; g.lineWidth = 0.045; g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
  ge.strokeStyle = '#000'; ge.lineWidth = 0.05; ge.beginPath(); ge.moveTo(x, y + h / 2); ge.lineTo(x + w, y + h / 2); ge.moveTo(x + w / 2, y); ge.lineTo(x + w / 2, y + h); ge.stroke();
  if (sill) { g.fillStyle = INKA(0.9); g.fillRect(x - 0.14, y - 0.15, w + 0.28, 0.1); g.fillStyle = frame; g.fillRect(x - 0.12, y - 0.13, w + 0.24, 0.07); }
}

// generic town building: a shop on the ground floor, windows above
// o: { w, h, wall, style, trim, sign, signBg, signFg, font, shopLit, lit (chance), seed, awning }
export function townFront(o) {
  const { w, h, wall: wc = '#7A4B45', style = 'brick', trim = '#C9C2B2', sign = '', signBg = '#27313F', signFg = '#F1E6C8', font = 'Bebas', shopLit = null, lit = 0.25, seed = 1, awning = null, px = 110 } = o;
  const r = srand(seed);
  return paint(w, h, px, (g, ge) => {
    wall(g, w, h, wc, { style, seed });
    const gf = 3.5;
    // upper floors
    const floors = Math.max(1, Math.round((h - gf - 0.6) / 3.0)), fh = (h - gf - 0.6) / floors, n = Math.max(1, Math.round(w / 2.6)), ww = Math.min(1.25, w / n * 0.5), wh = Math.min(1.7, fh * 0.6);
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * w - ww / 2, y = gf + 0.5 + f * fh + (fh - wh) * 0.4;
      win(g, ge, x, y, ww, wh, { lit: r() < lit ? pick(r, ['#FFD489', '#FFC872', '#FFE3A6', '#F7B86A']) : null, frame: trim, seed: seed * 31 + f * 7 + i, blind: r() < 0.4 ? rr(r, 0.2, 0.7) : 0, glow: rr(r, 0.6, 1) });
    }
    // cornice and the band over the shop
    g.fillStyle = INKA(0.85); g.fillRect(0, h - 0.5, w, 0.5); g.fillStyle = trim; g.fillRect(0, h - 0.46, w, 0.42);
    g.fillStyle = INKA(0.3); g.fillRect(0, h - 0.46, w, 0.1);
    // ground floor: sign band, shop window, door
    g.fillStyle = INKA(0.9); g.fillRect(0, gf - 0.86, w, 0.9); g.fillStyle = signBg; g.fillRect(0.04, gf - 0.82, w - 0.08, 0.82);
    if (sign) { label(g, sign, w / 2, gf - 0.44, 0.52, font, signFg, { spacing: 6 }); label(ge, sign, w / 2, gf - 0.44, 0.52, font, 'rgba(255,255,255,0.22)', { spacing: 6 }); }
    const dw = 1.0, dx = r() < 0.5 ? 0.5 : w - 0.5 - dw, sx0 = dx < w / 2 ? dx + dw + 0.4 : 0.5, sx1 = dx < w / 2 ? w - 0.5 : dx - 0.4;
    g.fillStyle = INKA(0.9); g.fillRect(sx0 - 0.08, 0.5, sx1 - sx0 + 0.16, gf - 1.5); g.fillStyle = trim; g.fillRect(sx0 - 0.05, 0.53, sx1 - sx0 + 0.1, gf - 1.56);
    if (shopLit) {
      const gr = g.createLinearGradient(0, 0.6, 0, gf - 1.1); gr.addColorStop(0, shopLit); gr.addColorStop(1, '#FFF1CC'); g.fillStyle = gr; g.fillRect(sx0, 0.6, sx1 - sx0, gf - 1.7);
      ge.fillStyle = shopLit; ge.globalAlpha = 0.9; ge.fillRect(sx0, 0.6, sx1 - sx0, gf - 1.7); ge.globalAlpha = 1;
      for (const k of [g, ge]) { k.fillStyle = 'rgba(70,40,30,0.55)'; for (let i = 0; i < 5; i++) { const bx = sx0 + (sx1 - sx0) * (i + 0.5) / 5; k.fillRect(bx - 0.25, 0.6, 0.5, rr(r, 0.4, 1.1)); } k.fillRect(sx0, 1.75, sx1 - sx0, 0.05); }
    } else {
      const gr = g.createLinearGradient(0, 0.6, 0, gf - 1.1); gr.addColorStop(0, '#1E2533'); gr.addColorStop(1, '#374052'); g.fillStyle = gr; g.fillRect(sx0, 0.6, sx1 - sx0, gf - 1.7);
      g.fillStyle = 'rgba(190,205,230,0.13)'; g.beginPath(); g.moveTo(sx0, 1.4); g.lineTo(sx0 + 1.3, gf - 1.1); g.lineTo(sx0 + 2.0, gf - 1.1); g.lineTo(sx0, 0.9); g.closePath(); g.fill();
    }
    g.fillStyle = INKA(0.9); g.fillRect(dx - 0.07, 0, dw + 0.14, 2.45); g.fillStyle = signBg; g.fillRect(dx, 0, dw, 2.38);
    g.fillStyle = shopLit ? '#FFDFA0' : '#2A3242'; g.fillRect(dx + 0.14, 0.9, dw - 0.28, 1.3); if (shopLit) { ge.fillStyle = shopLit; ge.globalAlpha = 0.7; ge.fillRect(dx + 0.14, 0.9, dw - 0.28, 1.3); ge.globalAlpha = 1; }
    if (awning) { g.fillStyle = INKA(0.9); g.fillRect(sx0 - 0.3, gf - 1.5, sx1 - sx0 + 0.6, 0.62); for (let x = sx0 - 0.26, k = 0; x < sx1 + 0.26; x += 0.4, k++) { g.fillStyle = k % 2 ? awning : '#E9E2D0'; g.fillRect(x, gf - 1.46, Math.min(0.4, sx1 + 0.26 - x), 0.54); } }
    // drainpipe
    const px0 = r() < 0.5 ? 0.12 : w - 0.22; g.fillStyle = INKA(0.8); g.fillRect(px0 - 0.02, 0, 0.14, h - 0.5); g.fillStyle = '#5B6270'; g.fillRect(px0, 0, 0.1, h - 0.5);
  });
}
