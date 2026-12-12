// The cast of `amochiroom`. Bobby Fischer is the house-style design of `biggerfish` (copied here, as `principles` does,
// so this film does not depend on another episode's file); Spassky comes from the engine's CAST; Efim Geller, the two
// Icelandic scientists and "you" are added below.
import { rgba } from '../../engine/js/core.js';
import { EXPR, CAST } from '../../engine/js/characters.js';

// ---------- Bobby Fischer: wavy tousled hair with a lock on the forehead, deep-set eyes under heavy brows, a big nose,
// lips a little full but not puffy, a drawn jaw line and cheekbones (the author's brief, after the young portrait) ----------
const HAIR = '#3A2A1E', HAIR_LO = '#21170F', HAIR_HI = '#6E5442', LIP = '#9A5E54';
function fischerHair(g, phase, { fw, fh = 1 }) {
  const w = 100 * fw, h = 125 * fh;
  g.fillStyle = HAIR;
  if (phase === 'back') {  // the volume behind the head, tousled bumps along the crown
    g.beginPath(); g.ellipse(0, -44, 118 * fw, 110, 0, 0, 7); g.fill();
    return;
  }
  const p = new Path2D();  // the top, a wavy hairline, and the lock that falls onto the forehead
  p.moveTo(-w - 8, 6);
  p.bezierCurveTo(-w - 26, -h * 0.62, -w - 12, -h * 0.98, -w * 0.62, -h - 22);
  p.quadraticCurveTo(-w * 0.42, -h - 46, -w * 0.12, -h - 36);  // a gently waved crown
  p.quadraticCurveTo(w * 0.16, -h - 50, w * 0.42, -h - 32);
  p.quadraticCurveTo(w * 0.8, -h - 30, w + 10, -h * 0.66);
  p.bezierCurveTo(w + 24, -h * 0.4, w + 14, -20, w + 8, 2);
  p.bezierCurveTo(w + 2, -40, w - 8, -70, w * 0.62, -86);
  p.quadraticCurveTo(w * 0.36, -100, w * 0.12, -92);
  p.quadraticCurveTo(-w * 0.02, -100, -w * 0.12, -92);
  p.bezierCurveTo(-w * 0.04, -80, -w * 0.12, -68, -w * 0.24, -62);  // the lock: an S that falls onto the forehead
  p.bezierCurveTo(-w * 0.3, -72, -w * 0.3, -84, -w * 0.4, -90);
  p.bezierCurveTo(-w * 0.7, -86, -w - 2, -56, -w - 8, 6);
  p.closePath();
  g.fill(p);
  g.save(); g.clip(p); g.lineCap = 'round';
  const strands = (col, lw, dx, dy) => {
    g.strokeStyle = col; g.lineWidth = lw;
    for (const [x0, y0, cx, cy, x1, y1] of [
      [-0.86, -0.42, -0.72, -0.98, -0.1, -1.0], [-0.56, -0.7, -0.2, -1.0, 0.36, -0.98], [0.0, -0.74, 0.42, -0.96, 0.84, -0.64],
      [-0.08, -0.8, -0.06, -0.62, -0.22, -0.52], [0.46, -0.72, 0.7, -0.82, 0.88, -0.48], [-0.8, -0.6, -0.62, -0.76, -0.42, -0.72]]) {
      g.beginPath(); g.moveTo(x0 * w + dx, y0 * h + dy); g.quadraticCurveTo(cx * w + dx, cy * h + dy, x1 * w + dx, y1 * h + dy); g.stroke();
    }
  };
  strands(rgba(HAIR_LO, 0.8), 6, 0, 0);
  strands(rgba(HAIR_HI, 0.7), 4, 4, -6);
  g.restore();
  // the lock: a thick wavy strand that falls from the crown onto the forehead, with a light along it
  const lk = new Path2D();
  lk.moveTo(-w * 0.02, -h * 0.8); lk.bezierCurveTo(-w * 0.04, -70, -w * 0.3, -76, -w * 0.32, -48);
  lk.bezierCurveTo(-w * 0.22, -62, -w * 0.12, -64, w * 0.14, -h * 0.76); lk.closePath();
  g.fillStyle = HAIR; g.fill(lk);
  g.strokeStyle = rgba(HAIR_HI, 0.75); g.lineWidth = 3.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-w * 0.02, -h * 0.74); g.bezierCurveTo(-w * 0.06, -70, -w * 0.22, -70, -w * 0.28, -54); g.stroke();
  // loose strands at the crown and the temples: tousled, not combed
  g.strokeStyle = HAIR; g.lineWidth = 6;
  for (const [x0, y0, cx, cy, x1, y1] of [[0.92, -0.62, 1.12, -0.66, 1.16, -0.46], [-0.96, -0.5, -1.16, -0.52, -1.14, -0.3], [-0.98, -0.2, -1.1, -0.12, -1.06, 0.02]]) {
    g.beginPath(); g.moveTo(x0 * w, y0 * h); g.quadraticCurveTo(cx * w, cy * h, x1 * w, y1 * h); g.stroke();
  }
}
function softSpot(g, x, y, rx, ry, col, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.55)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
}
function fischerFace(c) {
  return (g, phase, { e, fw, fh, jaw, S, hp }) => {
    const w = 100 * fw, h = 125 * fh, k = c.young ? 0.45 : 1;
    if (phase === 'head') {
      g.save(); g.clip(hp);
      for (const sd of [-1, 1]) {  // the hollow under each cheekbone and a light on the bone
        softSpot(g, sd * 70, 60, 38, 22, S.deep, 0.34 * k);
        softSpot(g, sd * 64, 20, 26, 12, S.hi, 0.4 * k);
      }
      g.strokeStyle = rgba(S.deep, 0.5 * k); g.lineWidth = 4; g.lineCap = 'round';  // the jaw line, just inside the edge
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * w * 0.95, h * 0.26); g.bezierCurveTo(sd * w * 0.95, h * 0.5, sd * w * jaw * 0.88, h * 0.68, sd * w * 0.44, h * 0.85); g.quadraticCurveTo(sd * w * 0.2, h * 0.93, 0, h * 0.94); g.stroke(); }
      const ch = g.createRadialGradient(0, 100, 2, 0, 100, 22); ch.addColorStop(0, rgba(S.deep, 0.2)); ch.addColorStop(1, rgba(S.deep, 0));  // under the lower lip
      g.fillStyle = ch; g.beginPath(); g.ellipse(0, 100, 22, 9, 0, 0, 7); g.fill();
      g.restore();
    } else if (phase === 'eyes') {  // deep-set: dark sockets under the brow ridge, a crease over each lid
      softSpot(g, 0, -24, 96, 26, S.deep, 0.3 * k);  // the brow ridge's shadow across both eyes
      for (const sd of [-1, 1]) {
        softSpot(g, sd * 38, -10, 50, 32, S.deep, 0.62 * k);
        g.strokeStyle = rgba(S.deep, 0.55 * k); g.lineWidth = 3.5; g.beginPath(); g.arc(sd * 38, -1, 24, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      }
    } else if (phase === 'mouth') {
      g.save(); g.translate(0, -2);  // a big, defined nose: a shaded side, a round tip, the wings and nostrils
      g.fillStyle = rgba(S.deep, 0.3); g.beginPath(); g.moveTo(-5, -16); g.quadraticCurveTo(-19, 18, -19, 36); g.quadraticCurveTo(-10, 30, -5, 8); g.closePath(); g.fill();
      g.fillStyle = rgba(S.deep, 0.32); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 16, 41, 9, 8, sd * 0.4, 0, 7); g.fill(); }
      g.fillStyle = S.base; g.beginPath(); g.ellipse(0, 37, 17, 13, 0, 0, 7); g.fill();
      g.fillStyle = rgba(S.deep, 0.22); g.beginPath(); g.ellipse(0, 46, 15, 5, 0, 0, 7); g.fill();
      g.fillStyle = rgba(S.deep, 0.34); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 7, 47, 4.5, 2.2, sd * 0.3, 0, 7); g.fill(); }
      g.strokeStyle = rgba(S.hi, 0.55); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, -10); g.lineTo(3, 26); g.stroke();
      g.fillStyle = rgba(S.hi, 0.7); g.beginPath(); g.ellipse(-3, 32, 6, 4, -0.3, 0, 7); g.fill();
      g.restore();
      g.fillStyle = c.brow;  // heavy brows, a little lower than the default ones
      for (const sd of [-1, 1]) {
        g.save(); g.translate(sd * 40, -42 - (e.browY || 0) + (e.brow || 0) * 4);
        g.rotate(-sd * (e.brow || 0) * 0.34 - (sd < 0 ? (e.browTilt || 0) * 0.25 : 0));
        g.beginPath(); g.roundRect(-35, -10, 70, 20, 10); g.fill(); g.restore();
      }
      if ((e.mouth ?? 'line') === 'line' && (e.open ?? 0) < 0.2) {  // a hint of the lower lip: a thin muted crescent, not a puffy one
        const cy = 71 - (e.curve ?? 0) * 3;
        g.fillStyle = rgba(LIP, 0.34); g.beginPath(); g.ellipse(0, cy, 15, 4.2, 0, 0, Math.PI); g.fill();
      }
    }
  };
}
const fischer = (o = {}) => { const c = { face: [0.95, 1.02, 0.87], hair: 'custom', hairC: HAIR, brow: '#251910', iris: '#4A3527', nose: 1.38, ears: 1.04, lids: 0.08,
  skin: { blush: '#D9AE98' },
  suit: '#2C313C', suitD: '#1D2129', shirt: 'tie', tie: '#1E222B', hairFx: fischerHair, ...o }; c.faceFx = fischerFace(c); return c; };
CAST.fischerA = fischer();
CAST.fischerB = fischer({ face: [0.98, 0.98, 0.91] });
CAST.fischerC = fischer({ face: [0.93, 1.06, 0.84] });
CAST.fischerShirt = fischer({ suit: '#D8D3C8', suitD: '#B9B3A7', shirt: 'open' });
CAST.fischer13 = fischer({ face: [0.99, 0.95, 0.93], nose: 1.12, lids: 0, young: true, suit: '#7FA6C4', suitD: '#5E86A6', shirt: 'polo' });

CAST.fischer14 = fischer({ face: [0.98, 0.97, 0.91], nose: 1.18, lids: 0, young: true, suit: '#4E5866', suitD: '#39414C', shirt: 'tie', tie: '#2A2F38' });
// Reykjavik 1972: a lighter blue-grey suit, so that he reads against his black leather chair
CAST.fischer72 = fischer({ suit: '#4A5A72', suitD: '#36435A', tie: '#1B2030' });

// Efim Geller, Spassky's second (47 in 1972): dark receding hair, a broad face, heavy brows, a dark suit
CAST.geller = { face: [1.05, 0.97, 0.97], hair: 'receding', hairC: '#2E2622', brow: '#1E1612', suit: '#3A3F47', suitD: '#2A2E34', shirt: 'tie', tie: '#6A2A30', ears: 1.06 };
// the two Icelandic scientists in white coats (unnamed on screen): the chemist with glasses, the engineer
CAST.chemist = { face: [0.96, 1.05, 0.9], hair: 'receding', hairC: '#CDB892', brow: '#9E8A6A', suit: '#F2F2EE', suitD: '#CDD4D8', shirt: 'tie', tie: '#2C4A63', glasses: true, ears: 1.0 };
CAST.engineer = { face: [1.0, 1.0, 0.93], hair: 'swept', hairC: '#B07E4C', brow: '#86603A', suit: '#F2F2EE', suitD: '#CDD4D8', shirt: 'tie', tie: '#7A2E2E', ears: 1.03 };
// "you": the viewer in a dark hoodie (as in `nobrilliant`)
CAST.you = { face: [0.95, 1.05, 0.88], hair: 'messy', hairC: '#2C2219', brow: '#221A15', suit: '#2A2D36', suitD: '#1C1E25', shirt: 'hoodie', ears: 1.02 };

// expressions: the cold stare, the smirk, the stare across the board
export const STARE = { ...EXPR.focus, lid: 0.22, look: [0, 0], curve: -0.08 };
export const SMIRK = { ...EXPR.smug, lid: 0.28, look: [0, 0], curve: 0.4 };
export const COLD = { ...EXPR.neutral, brow: 0.45, browY: 4, lid: 0.26, look: [0.25, 0.35], curve: -0.15 };
