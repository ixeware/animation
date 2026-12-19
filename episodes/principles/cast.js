// The hook's two people in the channel's style (STYLE_BIBLE rule 81: «так они должны в нашем стиле быть … лица сделай как
// наш фирменный стиль»). Bobby Fischer after the author's reference, the fisherman of `biggerfish` («эталон фишера есть в
// видео про стокфиш и рыбака»): its fischerA design is copied here as it is, so that episode stays untouched. Magnus is
// magnusSuit, as in `nobrilliant`: curls, a short beard, a dark suit, the collar open. The camera ends up behind Magnus, so
// he is also drawn from behind: the back of the curly head, the ears, the nape (magnusBack, in the rig's units: the head's
// centre at 0, 0, about 230 wide at scale 1).
import { rgba, mix, clamp } from '../../engine/js/core.js';
import { CAST, EXPR } from '../../engine/js/characters.js';
import { SKIN2 } from '../../engine/js/look.js';

// ---------- Bobby Fischer (from biggerfish): wavy tousled hair with a lock on the forehead, deep-set eyes under heavy
// brows, a big nose, lips a little full but not puffy, a drawn jaw line and cheekbones ----------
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
// biggerfish's expressions: the cold stare (and the same stare looking down)
export const STARE = { ...EXPR.focus, lid: 0.22, look: [0, 0], curve: -0.08 };

// Fischer from behind: the hook now opens over his shoulder (the author: «в начале нужно также как от лица магнуса сначала
// от лица фишера», rule 83). In the rig's units, the middle of the face at 0, 0, the same head as fischerHair draws from
// the front: his wavy hair combed back over the crown and ending in a soft line above the collar, the ears out from
// under it, a short neck in the head's shadow (a long light neck made the first Magnus look stretched, rule 82).
export function fischerBack(g, { turn = 0, t = 0 } = {}) {
  const S = SKIN2, [fw, fh] = CAST.fischerA.face, w = 100 * fw, h = 125 * fh, dx = -turn * 8;
  const np = new Path2D();
  np.moveTo(-62 + dx, 16); np.bezierCurveTo(-60 + dx, 80, -50 + dx * 0.5, 116, -60, 172);
  np.lineTo(60, 172); np.bezierCurveTo(50 + dx * 0.5, 116, 60 + dx, 80, 62 + dx, 16); np.closePath();
  g.fillStyle = S.base; g.fill(np);
  const ng = g.createLinearGradient(0, 60, 0, 170); ng.addColorStop(0, rgba(S.deep, 0.95)); ng.addColorStop(1, rgba(S.deep, 0.62));
  g.fillStyle = ng; g.fill(np);
  const sh = g.createLinearGradient(0, 100, 0, 160); sh.addColorStop(0, 'rgba(20,10,5,0.55)'); sh.addColorStop(1, 'rgba(20,10,5,0.2)');
  g.fillStyle = sh; g.fill(np);   // the head's shadow on the neck
  g.strokeStyle = rgba(S.deep, 0.45); g.lineWidth = 4; g.lineCap = 'round';   // the dip down the middle of the nape
  g.beginPath(); g.moveTo(dx * 0.6, 116); g.quadraticCurveTo(dx * 0.4, 134, 0, 160); g.stroke();
  for (const sd of [-1, 1]) {   // the ears (the backs of them), the near one showing more as he turns
    const x = sd * (w + 4) - turn * 12, k = 1 - clamp(-sd * turn, 0, 1) * 0.55;
    g.fillStyle = mix(S.base, S.deep, 0.4); g.beginPath(); g.ellipse(x + sd * 4 * k, 14, 16 * k, 30, sd * 0.16, 0, 7); g.fill();
    g.strokeStyle = rgba(S.deep, 0.6); g.lineWidth = 4; g.beginPath(); g.ellipse(x - sd * 6 * k, 16, 8 * k, 23, sd * 0.16, sd > 0 ? 1.9 : -1.2, sd > 0 ? 4.4 : 1.2); g.stroke();
  }
  const hp = new Path2D();   // the outline: the front's crown and sides, then down the back of the head to the nape
  hp.moveTo(-w - 10 + dx, 8);
  hp.bezierCurveTo(-w - 28 + dx, -h * 0.66, -w * 0.72 + dx, -h - 44, dx, -h - 46);
  hp.bezierCurveTo(w * 0.72 + dx, -h - 44, w + 28 + dx, -h * 0.66, w + 10 + dx, 8);
  hp.bezierCurveTo(w + 4 + dx, 44, w * 0.86 + dx, 82, w * 0.6 + dx, 104);
  hp.quadraticCurveTo(w * 0.3 + dx, 120, dx, 114); hp.quadraticCurveTo(-w * 0.3 + dx, 120, -w * 0.6 + dx, 104);
  hp.bezierCurveTo(-w * 0.86 + dx, 82, -w - 4 + dx, 44, -w - 10 + dx, 8);
  hp.closePath();
  g.fillStyle = HAIR; g.fill(hp);
  // the hair from behind as his front draws it: a flat dark mass, the crown catching the light, and long wavy strands
  // combed down and a little to the side, dark ones in the troughs and light ones on the crests. Not a fan out of one
  // point (that read as a melon, then as a spider)
  g.save(); g.clip(hp); g.lineCap = 'round';
  const cg = g.createRadialGradient(dx - 6, -h * 0.95, 8, dx, -h * 0.6, 140);
  cg.addColorStop(0, rgba(HAIR_HI, 0.4)); cg.addColorStop(1, rgba(HAIR_HI, 0));
  g.fillStyle = cg; g.fillRect(-200, -260, 400, 300);
  const sw = Math.sin(t * 0.6) * 0.02;
  const wave = (col, lw, ox, oy, n0) => {
    g.strokeStyle = col; g.lineWidth = lw;
    for (let i = n0; i < 7; i += 2) {
      const x0 = -0.92 + i * 0.3, y0 = -1.02 + Math.abs(i - 3) * 0.06, x1 = x0 + 0.2 + sw, y1 = 0.5 + (i % 3) * 0.12;
      g.beginPath(); g.moveTo(x0 * w + dx + ox, y0 * h + oy);
      g.bezierCurveTo((x0 + 0.42) * w + dx + ox, (y0 + 0.42) * h + oy, (x1 - 0.36) * w + dx + ox, (y1 - 0.5) * h + oy, x1 * w + dx + ox, y1 * h + oy);
      g.stroke();
    }
  };
  wave(rgba(HAIR_LO, 0.8), 7, 0, 0, 0);
  wave(rgba(HAIR_LO, 0.55), 5, 0, 0, 1);
  wave(rgba(HAIR_HI, 0.55), 4, 9, -6, 0);
  g.restore();
  g.strokeStyle = HAIR; g.lineWidth = 6; g.lineCap = 'round';   // a few loose strands at the temples
  for (const [x0, y0, cx, cy, x1, y1] of [[0.96, -0.5, 1.16, -0.5, 1.14, -0.28], [-0.98, -0.38, -1.18, -0.36, -1.12, -0.14]]) {
    g.beginPath(); g.moveTo(x0 * w + dx, y0 * h); g.quadraticCurveTo(cx * w + dx, cy * h, x1 * w + dx, y1 * h); g.stroke();
  }
  return hp;
}

// a standing figure's jacket (biggerfish): the rig's bust narrowed to a standing torso down to the hips
export function jacketClip(g) {
  g.beginPath(); g.moveTo(-700, -900); g.lineTo(700, -900); g.lineTo(700, 198); g.lineTo(160, 212);
  g.bezierCurveTo(156, 300, 150, 380, 148, 446); g.quadraticCurveTo(0, 470, -148, 446);
  g.bezierCurveTo(-150, 380, -156, 300, -160, 212); g.lineTo(-700, 198); g.closePath(); g.clip();
}

// ---------- Magnus, as in nobrilliant ----------
CAST.magnusSuit = { ...CAST.magnus, suit: '#1F242D', suitD: '#151921', shirt: 'open' };

// Magnus from behind, in the rig's units (the middle of the face at 0, 0). turn: -1..1, the head turned a little away
// from straight behind (the hair and the ears slide, the near ear shows more). Not a ball of equal curls on a stalk (the
// author: «почему он как броколли выглядит»): the curls are small and of different sizes along a shaggy edge, the hair
// ends above the ears at the sides, the ears stand out, and the neck is wide and runs into the shoulders. The hair comes
// low on the nape and the neck under it is in the head's shadow: a long light neck made him look stretched (the author:
// «почему они такие растянутые», rule 82).
const MC = () => CAST.magnusSuit;
const [FW, FH] = [0.96, 1.07];
export const BACK_W = 100 * FW, BACK_H = 125 * FH;
const hsh = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// the curls on the edge: over the crown, down the sides to the top of the ears, then small ones along the nape
const BACK_CURLS = (() => {
  const out = [];
  for (let i = 0; i < 21; i++) {
    const a = Math.PI * (1.06 + i / 20 * 0.88) + (hsh(i) - 0.5) * 0.05, k = 0.95 + hsh(i + 40) * 0.05;
    out.push([112 * k * Math.cos(a), -34 + 120 * k * Math.sin(a), 11 + hsh(i + 80) * 10]);
  }
  for (const sd of [-1, 1]) out.push([sd * 108, -24, 15], [sd * 104, -4, 13], [sd * 94, 30, 12], [sd * 84, 62, 11]);
  for (let i = 0; i < 7; i++) out.push([-68 + i * 22.7 + (hsh(i + 9) - 0.5) * 6, 86 + Math.sin(i / 6 * Math.PI) * 18, 9 + hsh(i + 20) * 5]);
  return out;
})();
export function backHair(turn = 0) {
  const p = new Path2D(), dx = -turn * 10;
  p.moveTo(-104 + dx, -8);
  p.bezierCurveTo(-116 + dx, -196, 116 + dx, -196, 104 + dx, -8);   // over the crown
  p.bezierCurveTo(102 + dx, 26, 96 + dx, 56, 80 + dx, 78);           // down behind the right ear
  p.quadraticCurveTo(44 + dx, 108, dx, 108); p.quadraticCurveTo(-44 + dx, 108, -80 + dx, 78);   // the nape, low
  p.bezierCurveTo(-96 + dx, 56, -102 + dx, 26, -104 + dx, -8);
  p.closePath();
  for (const [x, y, r] of BACK_CURLS) { p.moveTo(x + dx + r, y); p.arc(x + dx, y, r, 0, Math.PI * 2); }
  return p;
}
export function magnusBack(g, { turn = 0, t = 0 } = {}) {
  const c = MC(), S = SKIN2, dx = -turn * 6;
  // the neck from behind, wide, running out into the shoulders (the jacket's collar is drawn over its foot), darker
  // under the hair
  const np = new Path2D();
  np.moveTo(-70 + dx, 10); np.bezierCurveTo(-68 + dx, 76, -52 + dx * 0.5, 112, -62, 172);
  np.lineTo(62, 172); np.bezierCurveTo(52 + dx * 0.5, 112, 68 + dx, 76, 70 + dx, 10); np.closePath();
  g.fillStyle = S.base; g.fill(np);
  const ng = g.createLinearGradient(0, 80, 0, 170); ng.addColorStop(0, rgba(S.deep, 0.95)); ng.addColorStop(1, rgba(S.deep, 0.6));
  g.fillStyle = ng; g.fill(np);
  g.strokeStyle = rgba(S.deep, 0.45); g.lineWidth = 4; g.lineCap = 'round';   // the dip down the middle of the nape
  g.beginPath(); g.moveTo(dx * 0.6, 96); g.quadraticCurveTo(dx * 0.4, 130, 0, 158); g.stroke();
  // the ears, out from under the hair at the sides (seen from behind: the back of the ear, a crease where it meets the head)
  for (const sd of [-1, 1]) {
    const x = sd * 104 - turn * 12, k = 1 - clamp(-sd * turn, 0, 1) * 0.55;
    g.fillStyle = mix(S.base, S.deep, 0.4); g.beginPath(); g.ellipse(x + sd * 4 * k, 20, 17 * k, 28, sd * 0.18, 0, 7); g.fill();
    g.strokeStyle = rgba(S.deep, 0.6); g.lineWidth = 4; g.beginPath(); g.ellipse(x - sd * 6 * k, 22, 8 * k, 22, sd * 0.18, sd > 0 ? 1.9 : -1.2, sd > 0 ? 4.4 : 1.2); g.stroke();
  }
  const hp = backHair(turn);
  g.fillStyle = c.hairC; g.fill(hp);
  // the house's V2 strands (light arcs and dark arcs) all over the hair, smaller toward the edge
  g.save(); g.clip(hp); g.lineCap = 'round'; g.lineWidth = 3.5;
  const hi = mix(c.hairC, '#FFFFFF', 0.32);
  for (let i = 0; i < 56; i++) {
    const u = hsh(i + 200), v = hsh(i + 300), x = -100 + u * 200 - turn * 10, y = -160 + v * 240, a0 = i * 1.7 + Math.sin(t * 0.8 + i) * 0.05;
    g.strokeStyle = rgba(i % 2 ? hi : '#000000', i % 2 ? 0.4 : 0.22);
    g.beginPath(); g.arc(x, y, 6 + (i % 4) * 2.5, a0, a0 + 2.4 + hsh(i) * 1.2); g.stroke();
  }
  g.restore();
  return hp;
}
