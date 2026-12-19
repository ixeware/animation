// The hook's two people as cards for Blender (hook.py). Every frame each is drawn by our rig (rule 81: the house style)
// on a transparent canvas and handed over as three pictures: the colours, carried a little past the outline so that the
// edge does not darken when Blender filters the picture; the outline as a mask; and a normal map that rounds the head and
// the body off toward their outlines, so Blender's lights model the flat drawing: a lit top, a darker side, an edge.
// Both turn with the camera: the face slides as the rig turns it, then past the shoulder the drawing becomes the back of
// the head and the suit from behind, and the shoulders narrow while we pass the side.
import { clamp, mix, smooth } from '../../../engine/js/core.js';
import { drawChar, CAST } from '../../../engine/js/characters.js';
import { useLookV2, SKIN2 } from '../../../engine/js/look.js';
import { magnusBack, fischerBack, jacketClip } from '../cast.js';
import { DUR, CARD, camAt, eyeOf, magnusK, magnusView, fischerView, magnusFace, fischerFace } from '../hook.js';

useLookV2();
const Q = new URLSearchParams(location.search);
const K = +Q.get('dens') || 1;
const DENS = { magnus: 1.2 * K, fischer: 1.2 * K };   // pixels per rig unit (Fischer is near in shot A)
const FPS = 30;
const TM = 2.5;   // Magnus's rig clock runs ahead: his one blink falls at 1.2 s, before he glances away

const plain = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function sheet(who) {
  const [x0, y0, x1, y1] = CARD[who].box, d = DENS[who];
  const c = plain(Math.round((x1 - x0) * d), Math.round((y1 - y0) * d)), g = c.getContext('2d');
  g.setTransform(d, 0, 0, d, -x0 * d, -y0 * d);
  return { c, g };
}

// ---------------------------------------------------------------- the bodies, front and back
// Our body is a bust to the chest. Carried down to a whole figure as it is, it made them narrow and long (the author:
// «почему они такие растянутые», rule 82), so the whole body is drawn larger from the collar (B): the shoulders twice
// the head's width, the chest and the waist in proportion, the neck as short as before. Both now stand whole in one of
// the shots (Magnus far off in shot A), so both have a jacket to the hips, trousers and shoes on the floor.
const B = 1.45;
const bodyFrame = g => { g.translate(0, 150); g.scale(B, B); g.translate(0, -150); };
const toBody = y => 150 + (y - 150) / B;   // rig units below the face -> the larger body's units
const HEM = 540;                            // Magnus's jacket hem, in the larger body's units
// the rig's bust outline (characters.js body), carried on down to the jacket's hem; sx narrows the shoulders
function torso(sx) {
  const p = new Path2D(), X = x => x * sx;
  p.moveTo(X(-210), 520); p.bezierCurveTo(X(-205), 260, X(-170), 170, X(-60), 150);
  p.lineTo(X(60), 150); p.bezierCurveTo(X(170), 170, X(205), 260, X(210), 520);
  p.quadraticCurveTo(X(210), HEM - 8, X(203), HEM); p.lineTo(X(-203), HEM);
  p.quadraticCurveTo(X(-210), HEM - 8, X(-210), 520); p.closePath();
  return p;
}
// biggerfish's shoe and trouser leg (a standing figure), down to the floor fb (larger body's units)
function shoe(g, cx, ty, s) {
  const hw = s * 0.4, h = s * 0.3, top = ty - s * 0.06;
  const gr = g.createLinearGradient(cx - hw, 0, cx + hw, 0); gr.addColorStop(0, '#1A0F09'); gr.addColorStop(0.45, '#4A2C1A'); gr.addColorStop(1, '#1A0F09');
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - hw * 0.82, top); g.lineTo(cx + hw * 0.82, top);
  g.quadraticCurveTo(cx + hw * 1.12, top + h * 0.5, cx + hw * 1.02, top + h * 0.84); g.lineTo(cx - hw * 1.02, top + h * 0.84);
  g.quadraticCurveTo(cx - hw * 1.12, top + h * 0.5, cx - hw * 0.82, top); g.closePath(); g.fill();
  g.fillStyle = '#0C0705'; g.beginPath(); g.roundRect(cx - hw * 1.06, top + h * 0.8, hw * 2.12, h * 0.22, h * 0.08); g.fill();
}
function legs(g, c, fb, sx) {
  const col = [mix(c.suit, '#000000', 0.1), mix(c.suitD, '#000000', 0.35)], ay = fb - 34, ky = (440 + ay) / 2;
  for (const sd of [-1, 1]) {
    const X = x => sd * x * sx;
    shoe(g, X(72), ay + 4, 112);
    const gr = g.createLinearGradient(X(150), 0, 0, 0); gr.addColorStop(0, col[1]); gr.addColorStop(0.42, col[0]); gr.addColorStop(1, mix(col[1], '#000000', 0.25));
    g.fillStyle = gr; g.beginPath(); g.moveTo(X(2), 396); g.lineTo(X(147), 396);
    g.bezierCurveTo(X(148), 480, X(124), ky, X(112), ay);
    g.lineTo(X(32), ay); g.bezierCurveTo(X(28), ky + 20, X(14), 520, X(4), 478); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 4;   // the crease
    g.beginPath(); g.moveTo(X(74), 470); g.lineTo(X(72), ay - 10); g.stroke();
  }
}
function suit(g, c, sx, back) {
  const p = torso(sx), gr = g.createLinearGradient(-200 * sx, 0, 200 * sx, 0);
  gr.addColorStop(0, back ? c.suitD : c.suit); gr.addColorStop(1, back ? c.suit : c.suitD);
  g.fillStyle = gr; g.fill(p);
  g.save(); g.clip(p);
  g.strokeStyle = 'rgba(0,0,0,0.24)'; g.lineWidth = 5; g.lineCap = 'round';   // the sleeves' seams
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 114 * sx, 236); g.quadraticCurveTo(sd * 122 * sx, 420, sd * 118 * sx, HEM); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-220 * sx, HEM - 14, 440 * sx, 14);   // the hem's edge
  g.restore();
}
function suitFront(g, c, S, sx, fb) {
  g.fillStyle = S.shade; g.fillRect(-24, 90, 48, 70);   // neck
  g.save(); bodyFrame(g);
  legs(g, c, fb, sx);
  suit(g, c, sx, false);
  // the open shirt and the lapels, as the rig draws shirt 'open'; then the jacket closed below them, one button
  g.fillStyle = '#F4F2EE'; g.beginPath(); g.moveTo(-40, 148); g.lineTo(40, 148); g.lineTo(0, 260); g.closePath(); g.fill();
  g.fillStyle = c.suitD;
  g.beginPath(); g.moveTo(-62 * sx, 150); g.lineTo(-8, 300); g.lineTo(-70 * sx, 230); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(62 * sx, 150); g.lineTo(8, 300); g.lineTo(70 * sx, 230); g.closePath(); g.fill();
  g.fillStyle = '#D8D2C8'; g.beginPath(); g.moveTo(-30, 150); g.lineTo(30, 150); g.lineTo(0, 200); g.closePath(); g.fill();
  g.strokeStyle = c.suitD; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 300); g.lineTo(-4, HEM); g.stroke();
  g.fillStyle = mix(c.suitD, '#000000', 0.3); g.beginPath(); g.arc(-2, 440, 9, 0, 7); g.fill();
  g.restore();   // hands in his pockets: far off, two hands at the hem read as two white dots
  const [fw, fh] = c.face;   // the head's shadow on the neck (the rig's, which it leaves out with noBody)
  g.fillStyle = 'rgba(40,20,10,0.22)'; g.beginPath(); g.ellipse(0, 114 * fh, 52 * fw, 18, 0, 0, 7); g.fill();
}
function suitBack(g, c, S, sx, fb) {
  g.save(); bodyFrame(g);
  legs(g, c, fb, sx);
  suit(g, c, sx, true);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 176); g.lineTo(0, HEM); g.stroke();   // the back seam
  g.restore();   // no hands from behind: near, at the foot of the slide's frame, they read as two balls
}
// the shirt's collar, then the jacket's collar round the neck (over the nape). The shirt's is in the shadow of the head
// and the jacket: a white band there sat right under the start of Magnus's caption and swallowed its '"I' (rule 83: the
// picture changes, not the caption)
const SHIRT_BACK = '#57534D';
function collarBack(g, c, sx) {
  g.save(); bodyFrame(g);
  g.fillStyle = SHIRT_BACK; g.beginPath(); g.moveTo(-46, 150); g.quadraticCurveTo(0, 132, 46, 150); g.lineTo(46, 160); g.quadraticCurveTo(0, 142, -46, 160); g.closePath(); g.fill();
  g.fillStyle = c.suitD; g.beginPath(); g.moveTo(-72 * sx, 164); g.quadraticCurveTo(0, 138, 72 * sx, 164); g.lineTo(68 * sx, 188); g.quadraticCurveTo(0, 162, -68 * sx, 188); g.closePath(); g.fill();
  g.restore();
}
// how the drawing turns with the camera: u 1 the front drawing, 0 the back one (crossfaded past the shoulder), and the
// shoulders narrowing while we pass the side
const blendOf = v => ({ u: smooth(clamp((v.front + 0.14) / 0.28)), sx: 0.6 + 0.4 * Math.abs(v.front) });

// lt: story time. Two layers come back: all of him, and the head alone (for the normal map)
function drawMagnus(lt) {
  const cam = camAt(lt), v = magnusView(cam), e = magnusFace(lt), c = CAST.magnusSuit, S = SKIN2, t = lt + TM;
  const { u, sx } = blendOf(v), fb = toBody(CARD.magnus.at[1] / magnusK(lt));   // his floor, at this frame's size
  const turn = clamp(v.turn * 0.85 + (e.turn || 0), -1, 1);
  const bob = Math.sin(t * 1.7 + 17) * 4, tilt = Math.sin(t * 0.8 + 17) * 0.018;   // the rig's idle, for the back view
  const layers = {};
  for (const part of ['all', 'head']) {
    const { c: cv, g } = sheet('magnus');
    if (u < 1) {
      g.save();
      if (part === 'all') suitBack(g, c, S, sx, fb);
      g.save(); g.translate(0, bob); g.rotate(tilt); magnusBack(g, { turn, t }); g.restore();
      if (part === 'all') collarBack(g, c, sx);
      else { g.globalCompositeOperation = 'destination-out'; collarBack(g, c, sx); }   // the collar is the body's
      g.restore();
    }
    if (u > 0) {
      g.save(); g.globalAlpha = u;
      if (part === 'all') suitFront(g, c, S, sx, fb);
      drawChar(g, 'magnusSuit', { e: { ...e, turn }, t, noBody: true });
      g.restore();
    }
    layers[part] = cv;
  }
  return { ...layers, view: { ...v, u, sx, turn } };
}

// ---------------------------------------------------------------- Fischer, standing (biggerfish's fisherman)
// The body larger from the collar like Magnus's (rule 82), narrowed below the shoulders to a standing jacket (jacketClip);
// the table covers him below the jacket's hem from Magnus's side. From behind (shot A) we see his back to the knees.
const FLOOR = toBody(CARD.fischer.box[3]);
function drawFischer(lt) {
  const cam = camAt(lt), v = fischerView(cam), e = fischerFace(lt), c = CAST.fischerA, S = SKIN2;
  const { u, sx } = blendOf(v);
  const turn = clamp(v.turn * 0.85 + (e.turn || 0), -1, 1), ee = { ...e, turn };
  const body = (g, back) => {   // below the collar only, at the larger size
    g.save(); g.beginPath(); g.rect(-900, 140, 1800, 3000); g.clip();
    bodyFrame(g); g.scale(sx, 1);
    legs(g, c, FLOOR, 1);
    jacketClip(g);
    if (back) {
      const p = torso(1), gr = g.createLinearGradient(-200, 0, 200, 0); gr.addColorStop(0, c.suitD); gr.addColorStop(1, c.suit);
      g.fillStyle = gr; g.fill(p);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 176); g.lineTo(0, 470); g.stroke();   // the back seam
    } else drawChar(g, 'fischerA', { e: ee, t: lt });   // its head is cut away above the collar
    g.strokeStyle = 'rgba(0,0,0,0.24)'; g.lineWidth = 5;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 114, 236); g.quadraticCurveTo(sd * 120, 340, sd * 112, 444); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(-150, 436); g.quadraticCurveTo(0, 460, 150, 436); g.lineTo(150, 480); g.lineTo(-150, 480); g.closePath(); g.fill();
    g.restore();
  };
  const layers = {};
  for (const part of ['all', 'head']) {
    const { c: cv, g } = sheet('fischer');
    if (u < 1) {
      g.save();
      if (part === 'all') { body(g, true); g.fillStyle = S.shade; g.fillRect(-24, 90, 48, 70); }
      fischerBack(g, { turn, t: lt });
      if (part === 'all') collarBack(g, c, sx);
      else { g.globalCompositeOperation = 'destination-out'; collarBack(g, c, sx); }
      g.restore();
    }
    if (u > 0) {
      g.save(); g.globalAlpha = u;
      if (part === 'all') {
        g.fillStyle = S.shade; g.fillRect(-24, 90, 48, 70);   // the neck, at the head's size
        body(g, false);
        const [fw, fh] = c.face;   // the head's shadow on the neck, under the head (as the rig draws it)
        g.fillStyle = 'rgba(40,20,10,0.22)'; g.beginPath(); g.ellipse(0, 114 * fh, 52 * fw, 18, 0, 0, 7); g.fill();
      }
      drawChar(g, 'fischerA', { e: ee, t: lt, noBody: true });
      g.restore();
    }
    layers[part] = cv;
  }
  return { ...layers, view: { ...v, u, sx, turn } };
}

// ---------------------------------------------------------------- the pictures
// distance from every pixel inside the mask to the nearest one outside (Felzenszwalb and Huttenlocher's exact transform)
function edt(inside, w, h) {
  const INF = 1e12, n = Math.max(w, h), g = new Float64Array(w * h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = len => {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let i = 0; i < w * h; i++) g[i] = inside[i] ? INF : 0;
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; pass(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = g[o + x]; pass(w); for (let x = 0; x < w; x++) out[o + x] = Math.sqrt(d[x]); }
  return out;
}
// a rounded edge of radius R pixels: a quarter circle in profile, flat inside it; then smoothed (box blurs a little
// wider as R grows), so the pixel steps of the distance field do not show as ribs in the light
function boxBlur(a, w, h, r) {
  const t = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const o = y * w; let s = 0;
    for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { t[o + x] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
  }
  return a;
}
function dome(alpha, w, h, R, soft = 0) {
  const inside = new Uint8Array(w * h);
  if (soft) {   // round the outline first (curls, tufts): the volume follows the head's shape, not each bump
    const a = Float32Array.from(alpha);
    for (let k = 0; k < 3; k++) boxBlur(a, w, h, soft);
    for (let i = 0; i < w * h; i++) inside[i] = a[i] > 80 ? 1 : 0;
  } else for (let i = 0; i < w * h; i++) inside[i] = alpha[i] > 127 ? 1 : 0;
  const dist = edt(inside, w, h), hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const u = Math.min(dist[i], R) / R; hgt[i] = inside[i] ? R * Math.sqrt(1 - (1 - u) * (1 - u)) : 0; }
  const r = Math.max(1, Math.round(R / (soft ? 8 : 22)));   // a rounded head: no crease down its middle
  return boxBlur(boxBlur(hgt, w, h, r), w, h, r);
}
function alphaOf(cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, a = new Uint8Array(cv.width * cv.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; }
// the normal map: the body's dome, and the head's own dome over it where the head is. The head's volume comes from its
// rounded outline (the author 29.11 on the back of the head: «почему он как броколли выглядит» — every curl domed on
// its own made petals in the light); a thin edge along the real outline gives the curls their rim.
function normals(all, head, Rb, Rh, d) {
  const w = all.width, h = all.height, aA = alphaOf(all), aH = alphaOf(head);
  // the head's volume is measured to the figure's outline (head and body together), so the neck runs on into the
  // collar as a cylinder instead of ending in a crease where the collar covers it
  const aU = aH.map((v, i) => Math.max(v, aA[i]));
  const hb = dome(aA, w, h, Rb), hh = dome(aU, w, h, Rh, Math.max(1, Math.round(12 * d))), he = dome(aH, w, h, 9 * d);
  for (let i = 0; i < w * h; i++) hh[i] += he[i] * 0.5;
  const cv = plain(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), px = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, xl = x > 0 ? i - 1 : i, xr = x < w - 1 ? i + 1 : i, yu = y > 0 ? i - w : i, yd = y < h - 1 ? i + w : i;
    const k = aH[i] / 255;
    // tangent space: x right, y up (the picture's rows run down), z toward the camera
    let nx = -(hb[xr] - hb[xl]) / 2 * (1 - k) - (hh[xr] - hh[xl]) / 2 * k;
    let ny = (hb[yd] - hb[yu]) / 2 * (1 - k) + (hh[yd] - hh[yu]) / 2 * k;
    let nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    px[i * 4] = Math.round((nx * 0.5 + 0.5) * 255); px[i * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255); px[i * 4 + 2] = Math.round((nz * 0.5 + 0.5) * 255); px[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}
function mask(all) {
  const w = all.width, h = all.height, a = alphaOf(all), cv = plain(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < a.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = a[i]; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  return cv;
}
// the colours, opaque: blurred copies under the drawing carry its colours outward (read back unpremultiplied)
function colours(all) {
  const w = all.width, h = all.height, b = plain(w, h), bg = b.getContext('2d');
  for (const r of [48, 16, 5]) { bg.filter = `blur(${r}px)`; bg.drawImage(all, 0, 0); bg.drawImage(all, 0, 0); }
  bg.filter = 'none';
  const im = bg.getImageData(0, 0, w, h);
  for (let i = 0; i < im.data.length; i += 4) { if (im.data[i + 3] < 6) im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = 255; }
  const cv = plain(w, h), g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.putImageData(im, 0, 0); g.drawImage(all, 0, 0);
  return cv;
}

window.cards = f => {
  const lt = f / FPS, out = {};
  const m = drawMagnus(lt), fi = drawFischer(lt);
  for (const [who, L, Rb, Rh] of [['magnus', m, 110, 70], ['fischer', fi, 120, 75]]) {
    const d = DENS[who];
    out[who + '_c'] = colours(L.all).toDataURL('image/png');
    out[who + '_m'] = mask(L.all).toDataURL('image/png');
    out[who + '_n'] = normals(L.all, L.head, Rb * d, Rh * d, d).toDataURL('image/png');
  }
  return { images: out, view: { magnus: m.view, fischer: fi.view } };
};
// the camera, every quarter of a frame from a frame before the start to a frame after the end (Blender keys these)
window.cameras = () => {
  const out = [];
  for (let i = -4; i <= Math.round(DUR * FPS) * 4 + 4; i++) {
    const t = i / 4 / FPS, c = camAt(t);
    out.push({ i, t, E: eyeOf(c), T: c.target, fov: c.fov, cx: c.cx, cy: c.cy, mk: magnusK(t) });
  }
  return out;
};
window.META = { DUR, FPS, CARD, DENS };
window.READY = true;
