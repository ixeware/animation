// Drawn people: the side characters in the look of the reference style ("detailed, almost comic-book faces", see
// style/README.md). A body built by makePerson (world/people.js) becomes a painted cel figure like Theo (engine/cel.js): two
// flat tones per colour, taken from a palette and split along one key direction, no light of the scene. On it sits a new head:
//   * a smaller, angular skull: a jaw with a corner, a chin, cheekbones, a brow ridge, eye sockets (comicShape);
//   * a nose of flat planes, so that one side of it and its underside fall into shadow as whole shapes;
//   * ears with a dark inner patch; hair as a cap with a hard, cut edge and chunky locks on it;
//   * the face drawn on the skull (drawComic): small almond eyes with whites and a heavy upper lid, thick angular brows that
//     come down over the eyes, a mouth with teeth, lines of age; whites and teeth go dark with the half of the face in shadow.
// The same expression sets as world/people.js drive it (browIn, eyeH, mw, open, ...).
//   const p = comicPerson({ ...makePerson options, comic: { shape, nose, look, ears, map } });  p.cap(hairline, thick);  p.lock(pts, r);
//   p.ink();  p.palette(CAST_DAY);  per frame: p.setFace(F); p.update(t, { blink });  p.light(camera, [x, y, z] | null);  p.shade(camera)
import * as THREE from 'three';
import { celRig, celMat, celPart, paint, tone } from '../engine/cel.js';
import { inkRoot, inkJoints } from '../engine/ink.js';
import { sculpt, tube, ellipsoid, prof, bump } from '../engine/geo.js';
import { FaceDecal, decalGeo, headTex, drop } from '../engine/faces.js';
import { lerp, clamp, smooth, TAU, DEG } from '../engine/util.js';
import { makePerson } from './people.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hex2 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mulHex = (h, k) => toHex(hex2(h).map((v, i) => v * k[i]));
const hx = c => '#' + new THREE.Color(c).getHexString();

// ---- palettes: how every colour of a figure splits into its lit and its shadow tone (multipliers in sRGB) ----------------------
// all: tones of every material (engine/cel.js tone()); per kind (skin, hair, cloth): sh (shadow = colour x sh) or shD..shL (by
// how light the colour is), at (where the step sits: higher = more shadow); headDrop: the head's shadow on neck and shoulders
export const CAST_DAY = {
  all: { key: [-0.36, 0.74, 0.57], at: 0.1, soft: 0.003, warmK: 0 }, lit: [1, 1, 1], sh: [0.62, 0.62, 0.76],
  skin: { sh: [0.74, 0.71, 0.9], at: 0.16 }, hair: { sh: [0.66, 0.63, 0.8], at: 0.18 }, cloth: { shD: [0.58, 0.57, 0.7], shL: [0.7, 0.71, 0.87], at: 0.1 },
  ink: '#15121C', headDrop: [0.3, -0.5],
};
// the Room: white light from everywhere, pale shadows that sit low
export const CAST_ROOM = {
  all: { key: [-0.3, 0.85, 0.45], at: 0.0, soft: 0.003, warmK: 0 }, lit: [1.02, 1.02, 1.03], sh: [0.74, 0.74, 0.86],
  skin: { sh: [0.82, 0.8, 0.93], at: 0.06 }, hair: { sh: [0.72, 0.7, 0.84], at: 0.1 }, cloth: { shD: [0.7, 0.7, 0.8], shL: [0.8, 0.81, 0.92], at: 0.0 },
  ink: '#15121C', headDrop: [0.2, -0.36],
};

// ---- the skull ----------------------------------------------------------------------------------------------------------------------
// head units: y from -1 (the chin) to 0.92 (the crown), half-width about 0.72 at the cheekbones, the face's front near z = 0.8
const WK = [[-1, 0], [-0.985, 0.19], [-0.95, 0.29], [-0.86, 0.375], [-0.74, 0.47], [-0.62, 0.565], [-0.52, 0.63], [-0.4, 0.665], [-0.22, 0.69], [0, 0.715], [0.25, 0.725], [0.5, 0.71], [0.7, 0.63], [0.86, 0.47], [0.95, 0.28], [1, 0]];      // a straight line from the jaw's corner to the chin
const ZF = [[-1, 0], [-0.985, 0.5], [-0.94, 0.73], [-0.86, 0.805], [-0.76, 0.775], [-0.66, 0.78], [-0.56, 0.825], [-0.46, 0.815], [-0.36, 0.79], [-0.2, 0.775], [0, 0.765], [0.1, 0.78], [0.2, 0.835], [0.3, 0.85], [0.5, 0.82], [0.7, 0.7], [0.86, 0.5], [0.95, 0.3], [1, 0]];
const ZB = [[-1, 0], [-0.97, 0.22], [-0.9, 0.32], [-0.7, 0.44], [-0.45, 0.6], [-0.2, 0.78], [0.1, 0.88], [0.4, 0.88], [0.65, 0.76], [0.85, 0.52], [0.95, 0.3], [1, 0]];
// o: jaw (> 0 wider and squarer under the cheeks, < 0 narrow), chin (its width), chinOut (forward), cheek (cheekbones), brow (the
// ridge), round (a softer jaw: 0..1), wide (the whole head), sock (how deep the eyes sit)
export function comicShape(o = {}) {
  const { jaw = 0, chin = 0, cheek = 0, brow = 0, chinOut = 0, round = 0, wide = 1, sock = 1, deep = 1 } = o;
  const Wf = t => prof(WK, t) * (1 + jaw * bump(t, -0.6, 0.25) + chin * bump(t, -0.93, 0.09) + cheek * bump(t, -0.1, 0.22)) * wide;
  const Zf = t => prof(ZF, t) + 0.03 * brow * bump(t, 0.24, 0.08) + 0.04 * chinOut * bump(t, -0.88, 0.09), Zb = t => prof(ZB, t) * deep;
  const pOf = t => lerp(3.0 - round * 0.6, 2.3, smooth(clamp((t + 0.35) / 0.9)));      // a boxy jaw, a round cranium
  const yOf = t => (t > 0.6 ? 0.6 + (t - 0.6) * 0.8 : t), tOf = y => (y > 0.6 ? 0.6 + (y - 0.6) / 0.8 : y);
  const dz = (x, y) => -0.04 * sock * Math.exp(-(((Math.abs(x) - 0.3) / 0.16) ** 2 + ((y - 0.02) / 0.09) ** 2)) + 0.018 * Math.exp(-(((Math.abs(x) - 0.47) / 0.13) ** 2 + ((y + 0.17) / 0.1) ** 2));
  const pos = d => {
    const t = clamp(d.y, -1, 1), th = Math.atan2(d.x, d.z), s = Math.sin(th), c = Math.cos(th), e = 2 / pOf(t);
    const x = Wf(t) * Math.sign(s) * Math.pow(Math.abs(s), e); let z = (c >= 0 ? Zf(t) : Zb(t)) * Math.sign(c) * Math.pow(Math.abs(c), e), y = yOf(t);
    if (c > 0) z += dz(x, y) * smooth(clamp(c / 0.35));
    y += 0.2 * smooth(clamp((0.62 - z) / 0.7)) * smooth(clamp((-0.6 - y) / 0.35));      // under the jaw the head rises from the chin to the neck
    return V(x, y, z);
  };
  // the face's surface at (x, y) (front of the head, above the jaw's underside)
  const zAt = (x, y) => { const t = tOf(y), e = 2 / pOf(t), sn = Math.pow(clamp(Math.abs(x) / Math.max(1e-4, Wf(t))), 1 / e), cs = Math.sqrt(Math.max(0, 1 - sn * sn)); return Zf(t) * Math.pow(cs, e) + dz(x, y) * smooth(clamp(cs / 0.35)); };
  const on = (x, y, lift = 0) => V(x, y, zAt(x, y) + lift);
  return { pos, zAt, on, W: Wf, Zf, Zb, yOf, tOf };
}

// the nose: flat planes (two sides, the ridge, the underside), so that light and shadow fall on it as whole shapes.
// n: len, w, out (how far it stands off the face), hook (a bump on the ridge), tip (> 0 drooping, < 0 turned up), top (y of its root)
function noseGeo(S, n = {}) {
  const { len = 1, w = 1, out = 1, hook = 0, tip = 0, top = 0.1 } = n;
  // sections from the root down: [y, half-width on the face, half-width of the ridge, the ridge's height over the face]
  const sec = [
    [top, 0.066, 0.032, 0.0], [top - 0.15 * len, 0.08, 0.04, 0.068 + 0.04 * hook], [top - 0.29 * len, 0.11, 0.054, 0.165 + 0.02 * hook],
    [top - (0.395 + 0.03 * tip) * len, 0.156, 0.072, 0.26], [top - (0.445 + 0.015 * tip) * len, 0.126, 0.056, 0.13 - 0.03 * tip], [top - 0.485 * len, 0.078, 0.03, -0.012],
  ].map(([y, hb, hr, o]) => { const zc = S.zAt(0, y); return [V(-hb * w, y, S.zAt(hb * w, y) - 0.014), V(-hr * w, y, zc + o * out), V(hr * w, y, zc + o * out), V(hb * w, y, S.zAt(hb * w, y) - 0.014)]; });
  const P = [], tri = (a, b, c) => {
    const n3 = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)), cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    const ref = V(0, cen.y, S.zAt(0, clamp(cen.y, -0.5, 0.3)) - 0.08);
    if (n3.dot(cen.sub(ref)) < 0) P.push(a, c, b); else P.push(a, b, c);
  };
  for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < 3; k++) { const a = sec[i][k], b = sec[i][k + 1], c = sec[i + 1][k + 1], d = sec[i + 1][k]; tri(a, b, c); tri(a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(v => [v.x, v.y, v.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length * 2), 2)); g.computeVertexNormals();
  return g;
}

// hair as a cap over the skull: from the crown down to the hairline the surface stands off the head by `thick` (a number or
// fn(lat, az) -> factor); its rows end exactly on the hairline, so the cut edge is clean, and a wall goes from there into the
// skull. line(az deg, 0 = front, + his left) -> latitude (deg) where the hair ends
function capGeo(S, line, thick, { NR = 40, NS = 180, edge = 0.84 } = {}) {
  const th = typeof thick === 'function' ? thick : () => thick, pos = [], uv = [], idx = [], NC = NS + 1;      // a doubled column at the back: the seam of the uv
  const at = (lat, az, k) => { const cl = Math.cos(lat * DEG); return S.pos(V(cl * Math.sin(az * DEG), Math.sin(lat * DEG), cl * Math.cos(az * DEG))).multiplyScalar(k); };
  for (let i = 0; i <= NR + 2; i++) for (let j = 0; j < NC; j++) {      // rows NR and NR + 1 lie on the hairline (two rows: a hard edge), NR + 2 inside the skull
    const az = (j / NS) * 360 - 180, lat = 90 - Math.min(1, i / NR) * (90 - line(az)), p = at(lat, az, i <= NR + 1 ? th(lat, az) : edge); pos.push(p.x, p.y, p.z); uv.push(j / NS, 1 - Math.min(1, i / NR));
  }
  for (let i = 0; i <= NR + 1; i++) { if (i === NR) continue; for (let j = 0; j < NS; j++) { const a = i * NC + j, b = a + 1, c = a + NC, d = b + NC; idx.push(a, c, b, b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the two columns of the seam share their normals, or the light would step there
  const nr = g.attributes.normal; for (let i = 0; i <= NR + 2; i++) { const a = i * NC, b = a + NS, x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// strands drawn on a cap of hair: each a line along one azimuth. strokes: [az (deg, 0 = the front), v0, v1, width = 1, bend (deg) = 0];
// v runs from 0 at the crown to 1 at the hairline
function strandTex(strokes, ink = '#15121C', { w = 1024, h = 512 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [az, v0, v1, k = 1, bend = 0] of strokes) for (const off of [-w, 0, w]) {
    // a tapered stroke: thin where it starts in the hair, full at the edge
    const N = 18, L = [], R = [];
    for (let i = 0; i <= N; i++) { const u = i / N, x = ((az + bend * Math.sin(u * Math.PI) + 180) / 360) * w + off, y = lerp(v0, v1, u) * h, hw = 4.6 * k * (0.25 + 0.75 * Math.pow(u, 0.7)); L.push([x - hw, y]); R.push([x + hw, y]); }
    g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); R.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// the drawn face goes dark with the skin under it: the same step of light as the head's, as a tint over the drawing
function faceMat(rig, tex) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uKey: { value: new THREE.Vector3(0, 1, 0) }, uTone: { value: new THREE.Vector2(0, 0.003) }, uTint: { value: new THREE.Color(1, 1, 1) }, uMul: rig.U.uMul, uFlat: rig.U.uFlat },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vN; void main() { vUv = uv; vN = normalize( ( vec4( normalize( normalMatrix * normal ), 0.0 ) * viewMatrix ).xyz ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: /* glsl */`uniform sampler2D map; uniform vec3 uKey; uniform vec2 uTone; uniform vec3 uTint; uniform vec3 uMul; uniform vec4 uFlat; varying vec2 vUv; varying vec3 vN;
      void main() {
        vec4 t = texture2D( map, vUv ); float ndl = dot( normalize( vN ), uKey ), w = fwidth( ndl ) * 0.75 + uTone.y, lit = smoothstep( uTone.x - w, uTone.x + w, ndl );
        vec3 c = t.rgb * mix( uTint, vec3( 1.0 ), lit ); gl_FragColor = vec4( mix( c * uMul, uFlat.rgb, uFlat.a ), t.a );
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
}

// ---- the face, drawn in head units (x: his left, y up). look: iris, irisRim, brow, browW, browY, lash, lips, age (0..1: lines),
// scar, cheek (hollow cheeks), cleft (chin), eyeX, eyeY, eyeS (eye size), tilt, noseW, noseY (where the wings sit), mouthY ----------
export const drawComic = look => (g, E) => {
  const INKC = look.ink || '#1E1722', blink = clamp(E.blink ?? 0), t = E.time ?? 0, wob = E.wob || 0;
  const EX = look.eyeX ?? 0.265, EY = look.eyeY ?? 0.015, kS = look.eyeS ?? 1, age = look.age ?? 0;
  const line = (w, a = 1) => { g.strokeStyle = INKC; g.globalAlpha = a; g.lineWidth = w; };
  if (E.gloom > 0.01) {      // dread: a cold shade and hatching over the upper face
    const gr = g.createLinearGradient(0, 0.85, 0, -0.05);
    gr.addColorStop(0, `rgba(52,60,120,${0.5 * E.gloom})`); gr.addColorStop(1, 'rgba(52,60,120,0)');
    g.fillStyle = gr; g.fillRect(-1.1, -0.05, 2.2, 1.0);
    g.strokeStyle = `rgba(38,44,96,${0.55 * E.gloom})`; g.lineWidth = 0.012;
    for (let i = 0; i < 12; i++) { const x = -0.5 + i * 0.09 + (i % 2) * 0.02, l = 0.18 + ((i * 37) % 10) * 0.02; g.beginPath(); g.moveTo(x, 0.66); g.lineTo(x, 0.66 - l * E.gloom); g.stroke(); }
  }
  const by = look.browY ?? 0, bi = 0.165 + ((E.browIn ?? 0.4) - 0.4) * 0.5 + by, bo = 0.185 + ((E.browOut ?? 0.4) - 0.4) * 0.5 + by;
  for (const s of [-1, 1]) {
    const ex = s * EX, ey = EY, w = (E.eyeW ?? 0.13) * 0.88 * kS, h = Math.max(0.003, (E.eyeH ?? 0.09) * 0.5 * kS * (1 - blink * 0.95));
    const tilt = (E.tilt ?? 0) + (look.tilt ?? 0.014), lid = E.lidDrop ?? 0;
    const xi = ex - s * w, yi = ey - tilt * 0.6 - 0.004, xo = ex + s * w, yo = ey + tilt, tH = h * (1.9 - lid * 1.1), bH = h;
    const up = new Path2D(); up.moveTo(xi, yi); up.bezierCurveTo(ex - s * w * 0.5, ey + tH, ex + s * w * 0.4, ey + tH * 1.02, xo, yo);
    const eye = new Path2D(up); eye.bezierCurveTo(ex + s * w * 0.5, ey - bH * 1.05, ex - s * w * 0.35, ey - bH, xi, yi); eye.closePath();
    g.save(); g.clip(eye);
    g.fillStyle = look.white || '#F4F0E8'; g.fillRect(ex - 0.3, ey - 0.3, 0.6, 0.6);
    const ir = (E.iris ?? 0.074) * 0.72 * kS, ix = ex + (E.lookX ?? 0) * 0.07, iy = ey + h * 0.3 + (E.lookY ?? 0) * 0.8 + (wob ? Math.sin(t * 46 + s) * 0.003 * wob : 0);
    g.fillStyle = look.iris || '#6F8CA8'; g.beginPath(); g.arc(ix, iy, ir, 0, TAU); g.fill();
    g.strokeStyle = look.irisRim || '#2A3A4E'; g.lineWidth = 0.011; g.stroke();
    g.fillStyle = '#120E18'; g.beginPath(); g.arc(ix, iy, (E.pupil ?? 0.034) * 0.72 * kS, 0, TAU); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ix - 0.017, iy + 0.019, 0.0105, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(48,34,64,0.32)'; g.lineWidth = 0.05; g.stroke(up);      // the lid's shadow on the eyeball
    g.restore();
    // the upper lid: one heavy line with a flick at the outer corner; the lower lid: a thin line from the outer corner
    line(look.lash ? 0.036 : 0.029); const lidP = new Path2D(up); lidP.lineTo(xo + s * (look.lash ? 0.032 : 0.012), yo + (look.lash ? 0.03 : 0.008)); g.stroke(lidP);
    line(0.0105); g.beginPath(); g.moveTo(xo, yo); g.bezierCurveTo(ex + s * w * 0.5, ey - bH * 1.05, ex - s * w * 0.1, ey - bH * 1.02, ex - s * w * 0.45, ey - bH * 0.62); g.stroke();
    const gap = Math.min(bi, bo) - 0.03 * (look.browW ?? 1) - (ey + tH * 0.75);      // room between the lid and the brow
    if (gap > 0.045 && h > 0.02) { line(0.0095, 0.75); g.beginPath(); g.moveTo(ex - s * w * 0.7, ey + tH * 0.5 + 0.03); g.quadraticCurveTo(ex - s * w * 0.05, ey + tH * 0.86 + 0.034, ex + s * w * 0.85, ey + tH * 0.4 + 0.03); g.stroke(); }
    if (age > 0.4) { line(0.009, 0.6); g.beginPath(); g.moveTo(ex - s * w * 0.75, ey - bH - 0.03); g.quadraticCurveTo(ex, ey - bH - 0.062, ex + s * w * 0.7, ey - bH - 0.028); g.stroke(); }
    g.globalAlpha = 1;
    // the brow: an angular block, heavy at the nose, a point at the temple; it comes down over the eye
    const bw = look.browW ?? 1, x0 = s * (EX - 0.19), x1 = s * (EX + 0.02), x2 = s * (EX + 0.185), ya = lerp(bi, bo, 0.55) + 0.03 + Math.max(0, bo - bi) * 0.15, t0 = 0.036 * bw, t1 = 0.03 * bw, t2 = 0.009 * bw;
    g.fillStyle = look.brow || '#3A2A1E'; g.beginPath(); g.moveTo(x0, bi + t0); g.lineTo(x1, ya + t1); g.lineTo(x2, bo + t2); g.lineTo(x2, bo - t2); g.lineTo(x1, ya - t1); g.lineTo(x0 + s * 0.012, bi - t0); g.closePath(); g.fill();
    line(0.008, 0.5); g.stroke(); g.globalAlpha = 1;
    if (s > 0 && look.scar) { g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(x1 + 0.05, ya + 0.1); g.lineTo(x1 + 0.09, ya - 0.1); g.stroke(); g.restore(); line(0.008, 0.6); g.strokeStyle = '#A8605A'; g.beginPath(); g.moveTo(x1 + 0.045, ya + 0.12); g.lineTo(x1 + 0.1, ya - 0.14); g.stroke(); g.globalAlpha = 1; }
  }
  if (bi < 0.11) { line(0.0105, clamp((0.11 - bi) / 0.06)); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.04, bi + 0.045); g.lineTo(s * 0.055, bi + 0.13); g.stroke(); } g.globalAlpha = 1; }      // a frown
  // the nose's wings beside the modelled nose
  const nw = look.noseW ?? 1, ny = look.noseY ?? -0.31; line(0.012, 0.9);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.158 * nw, ny + 0.04); g.quadraticCurveTo(s * 0.208 * nw, ny + 0.012, s * 0.18 * nw, ny - 0.045); g.stroke(); }
  g.globalAlpha = 1;
  // the mouth
  const mw = (E.mw ?? 0.16) * 0.82, my = (E.my ?? -0.58) + 0.02 + (look.mouthY ?? 0) + (wob ? Math.sin(t * 38) * 0.005 * wob : 0), cl = (E.smile ?? 0) - (E.skew ?? 0), cr = (E.smile ?? 0) + (E.skew ?? 0), op = E.open ?? 0;
  if (look.lips) {
    g.fillStyle = look.lips; g.beginPath(); g.moveTo(-mw, my + cl); g.quadraticCurveTo(-mw * 0.32, my + 0.05, 0, my + 0.026); g.quadraticCurveTo(mw * 0.32, my + 0.05, mw, my + cr);
    g.quadraticCurveTo(0, my - op * 1.5 - 0.085, -mw, my + cl); g.closePath(); g.fill();
  }
  if (op > 0.02) {
    const lip = new Path2D(); lip.moveTo(-mw, my + cl); lip.bezierCurveTo(-mw * 0.45, my + cl * 0.3 + 0.022, mw * 0.45, my + cr * 0.3 + 0.022, mw, my + cr);
    lip.bezierCurveTo(mw * 0.7, my - op * 1.5 + cr * 0.3, -mw * 0.7, my - op * 1.5 + cl * 0.3, -mw, my + cl); lip.closePath();
    g.save(); g.clip(lip); g.fillStyle = '#3A1019'; g.fillRect(-1, my - 0.7, 2, 1.4);
    if (op > 0.1) { g.fillStyle = '#B8505C'; g.beginPath(); g.ellipse(0, my - op * 1.02, mw * 0.56, op * 0.42, 0, 0, TAU); g.fill(); }      // the tongue
    const tk = E.teeth ?? 0;
    if (tk > 0.05) {
      const th = op * 0.62 * tk; g.fillStyle = '#FBF7EE'; g.fillRect(-mw, my + 0.012 - th, 2 * mw, th + 0.12);
      if (op > 0.12 && tk > 0.7) g.fillRect(-mw * 0.7, my - op * 1.5 - 0.05, mw * 1.4, 0.05 + op * 0.6);
      g.strokeStyle = 'rgba(70,50,70,0.5)'; g.lineWidth = 0.007; for (let i = -4; i <= 4; i++) { const x = i * mw / 4.4 + 0.008; g.beginPath(); g.moveTo(x, my + 0.06); g.lineTo(x, my + 0.012 - th); g.stroke(); }
    }
    g.restore(); line(0.021); g.stroke(lip);
  } else {
    line(0.022); g.beginPath(); g.moveTo(-mw, my + cl); g.bezierCurveTo(-mw * 0.4, my - cl * 0.35 - 0.004, mw * 0.4, my - cr * 0.35 - 0.004, mw, my + cr); g.stroke();
  }
  line(0.012); for (const s of [-1, 1]) { const c = s < 0 ? cl : cr; g.beginPath(); g.moveTo(s * mw, my + c); g.lineTo(s * (mw + 0.02), my + c + (c > 0.02 ? 0.016 : c < -0.015 ? -0.014 : 0.002)); g.stroke(); }      // the corners
  line(0.011, 0.7); g.beginPath(); g.moveTo(-mw * 0.4, my - op * 1.15 - 0.06); g.quadraticCurveTo(0, my - op * 1.15 - 0.082, mw * 0.4, my - op * 1.15 - 0.06); g.stroke(); g.globalAlpha = 1;      // under the lower lip
  // lines: from the nose to the mouth's corners, across the forehead, hollow cheeks, a cleft chin
  const cre = Math.max(E.crease ?? 0, age * 0.9);
  if (cre > 0.45) { line(0.0105, clamp((cre - 0.45) / 0.35) * 0.85); for (const s of [-1, 1]) { const c = s < 0 ? cl : cr; g.beginPath(); g.moveTo(s * 0.205 * nw, ny + 0.0); g.quadraticCurveTo(s * (mw + 0.15), ny - 0.1, s * (mw + 0.08), my + c - 0.045); g.stroke(); } g.globalAlpha = 1; }
  if (age > 0.6) { line(0.009, 0.55); const lift = (bi + bo) / 2 - 0.175 - by; for (const [y, w2] of [[0.42, 0.3], [0.52, 0.23]]) { g.beginPath(); g.moveTo(-w2, y + lift * 0.3); g.quadraticCurveTo(0, y + 0.018 + lift, w2, y + lift * 0.3); g.stroke(); } g.globalAlpha = 1; }
  if (look.cheek) { line(0.01, 0.7); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.5, -0.2); g.quadraticCurveTo(s * 0.47, -0.34, s * 0.4, -0.46); g.stroke(); } g.globalAlpha = 1; }
  if (look.cleft) { line(0.01, 0.75); g.beginPath(); g.moveTo(0, -0.83); g.lineTo(0.004, -0.92); g.stroke(); g.globalAlpha = 1; }
  if (E.sweat > 0.01) { drop(g, 0.5, 0.42 - E.sweat * 0.2, 0.05, E.sweat); drop(g, -0.52, 0.16 - E.sweat * 0.15, 0.04, E.sweat * 0.9); drop(g, 0.44, -0.2 - E.sweat * 0.1, 0.03, E.sweat * 0.8); }
};

// ---- the figure ---------------------------------------------------------------------------------------------------------------------
// o: the options of makePerson (dims, HS, skin, hair, torso, arms, ...) and comic: { shape, nose, look, ears: { k, y, out }, faceSize,
//    map: { line (a hairline of stubble painted on the skull), color, jaw (colour of a shadow of stubble on the jaw) } }
export function comicPerson(o) {
  const C = o.comic || {}, base = makePerson({ ...o, bare: true }), f = base.fig, rig = celRig(), S = comicShape(C.shape);
  const ents = [], byToon = new Map(), skinHex = hx(o.skin), hairHex = hx(o.hair), _v = new THREE.Vector3();
  // a material that follows the palette. kind: skin | hair | cloth; e: { flat: always its shadow tone, at, sh }
  const mat = (kind, baseHex, oo = {}, e = {}) => { const m = celMat(rig, { lit: baseHex, shade: baseHex, headShadow: 0, ...oo }); ents.push({ m, kind, base: hx(baseHex), ...e }); return m; };
  const conv = tm => {
    if (!(tm && tm.userData && tm.userData.u && tm.userData.u.uToon)) return tm;
    if (byToon.has(tm)) return byToon.get(tm);
    const b = tm.map ? '#ffffff' : '#' + tm.color.getHexString(), m = mat(tm.map ? 'cloth' : b === skinHex ? 'skin' : b === hairHex ? 'hair' : 'cloth', b, { map: tm.map || null, side: tm.side });
    byToon.set(tm, m); return m;
  };
  // every toon part under root is painted from the palette (call again after adding parts built with toonMat)
  const celify = (root = f.root) => {
    const meshes = []; root.traverse(ob => { if (ob.isMesh) meshes.push(ob); });
    for (const ob of meshes) { if (ob.userData.outline) { ob.parent.remove(ob); continue; } ob.material = Array.isArray(ob.material) ? ob.material.map(conv) : conv(ob.material); ob.receiveShadow = false; }
  };
  celify();
  const M = { skin: mat('skin', skinHex), neck: mat('skin', skinHex, { headShadow: 1 }), hair: mat('hair', hairHex), earIn: mat('skin', skinHex, {}, { flat: true }) };
  base.neck.material = M.neck; tone(base.torso.material, { headShadow: 1 });
  // ---- the head ----
  const skull = base.skull, HS = base.HS, headGeo = sculpt(S.pos, 96, 72), mp = C.map || {};
  const ratio = c => toHex(hex2(hx(c)).map((v, i) => Math.min(255, 255 * v / Math.max(1, hex2(skinHex)[i]))));
  const tex = headTex('#ffffff', mp.line ? ratio(mp.color || o.hair) : '#ffffff', mp.line || (() => 200), { w: 1024, h: 512, extra: mp.jaw ? (g, w, h, X, Yl) => {
    g.fillStyle = ratio(mp.jaw);      // a shadow of stubble: the jaw, the chin, up to the ears (drawn twice: the texture's seam runs through it)
    for (const off of [0, w]) {
      const Xc = az => (0.25 + az / 360) * w + off; g.beginPath(); g.moveTo(Xc(-112), h);
      for (let az = -112; az <= 112; az += 2) { const a = Math.abs(az); g.lineTo(Xc(az), Yl(a > 104 ? lerp(-4, -90, (a - 104) / 8) : lerp(-25, -4, smooth(clamp((a - 28) / 64))))); }
      g.lineTo(Xc(112), h); g.closePath(); g.fill();
    }
  } : null });
  M.head = mat('skin', skinHex, { map: tex });
  const head = celPart(headGeo, M.head); skull.add(head);
  const look = { ...(C.look || {}) };
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.1, push: 0.005, ext: 1.1 }), drawComic(look), { size: C.faceSize || 1536, ext: 1.1 });
  face.mesh.geometry.computeVertexNormals(); face.mesh.material.dispose(); const fm = face.mesh.material = face.mat = faceMat(rig, face.tex); skull.add(face.mesh);
  const nose = celPart(noseGeo(S, C.nose), M.skin); skull.add(nose);
  const er = C.ears || {}, ears = [];
  for (const s of er.hide ? [] : [-1, 1]) {
    const k = er.k ?? 1, ear = celPart(ellipsoid(0.05, 0.21, 0.14), M.skin), y = er.y ?? -0.07; ear.position.set(s * (S.W(S.tOf(y)) + 0.065), y, -0.06); ear.rotation.set(-0.12, -s * (er.out ?? 0.95), s * 0.1); ear.scale.setScalar(k); ear.userData.inkEdge = true; skull.add(ear);
    const inn = celPart(ellipsoid(0.03, 0.13, 0.08), M.earIn, { cast: false }); inn.position.set(s * 0.032, -0.008, 0.02); inn.userData.inkSkip = true; ear.add(inn); ears.push(ear);
  }
  let E = { ...(o.face || {}) }, pal = null, capM = null, side = -1;
  const P = {
    ...base, fig: f, rig, M, S, face, look, skull, HS, head, nose, ears, ents, mat, celify,
    // hair: a cap with a cut edge (line(az) -> latitude, thick: number | fn(lat, az), oo.strands: lines drawn on it, see strandTex), and
    // chunky locks on it (points in head units)
    cap(line, thick = 1.08, oo = {}) { capM = celPart(capGeo(S, line, thick, oo), oo.mat || (oo.strands ? mat('hair', hairHex, { map: strandTex(oo.strands, oo.ink) }) : M.hair)); capM.userData.inkEdge = true; skull.add(capM); P.hairCap = capM; return capM; },
    lock(pts, r0, { taper = 0.7, seg = 10, tipR = 0.02, mat: mm = null, flat = 1 } = {}) {
      const m = celPart(tube(pts.map(q => V(...q)), u => r0 * Math.pow(1 - u, taper) + tipR, { seg, cap: [true, true], capSteps: 3, sz: flat }), mm || M.hair);
      if (capM) m.userData.inkWith = capM; else m.userData.inkEdge = true; skull.add(m); return m;
    },
    // something on the head or the body in its own colour (a cap, a moustache): a mesh painted from the palette
    piece(geo, kind, color, parent = skull, oo = {}) { const m = celPart(geo, typeof color === 'string' ? mat(kind, color, oo) : color); parent.add(m); return m; },
    ink() { inkJoints(f); inkRoot(f.root, { shadows: false }); return P; },
    setFace(e) { E = e; }, E: () => E,
    palette(pl) {
      pal = pl;
      for (const e of ents) {
        const K = pl[e.kind] || {}, b = hex2(e.base), luma = (0.3 * b[0] + 0.59 * b[1] + 0.11 * b[2]) / 255, lit = K.lit || pl.lit || [1, 1, 1];
        const sh = (e.sh || (K.shD ? K.shD.map((v, i) => lerp(v, K.shL[i], luma)) : K.sh || pl.sh)).map((v, i) => v * lit[i]);
        paint(e.m, e.flat ? mulHex(e.base, sh) : mulHex(e.base, lit), mulHex(e.base, sh));
        tone(e.m, { warmK: 0, warm2K: 0, wave: [0, 0, 0, 0], at: 0, soft: 0.003, ...(pl.all || {}), ...(K.at != null ? { at: K.at } : {}), ...(e.at != null ? { at: e.at } : {}) });
      }
      const sk = (pl.skin && pl.skin.sh) || pl.sh; fm.uniforms.uTint.value.setRGB(sk[0], sk[1], sk[2], THREE.SRGBColorSpace);
      fm.uniforms.uTone.value.set(M.head.uniforms.uTone.value.x, 0.003); fm.uniforms.uKey.value.copy(M.head.uniforms.uKey.value);
      P.pal = pl; return pl;
    },
    // the painter's light of a shot: v in the camera's frame (x right, y up, z towards the camera); null: the palette's (world)
    light(camera, v = null) {
      camera.updateMatrixWorld(true);
      if (v) _v.set(v[0], v[1], v[2]).normalize().transformDirection(camera.matrixWorld); else _v.set(...((pal && pal.all && pal.all.key) || [0, 1, 0])).normalize();
      for (const e of ents) e.m.uniforms.uKey.value.copy(_v); fm.uniforms.uKey.value.copy(_v);
      side = Math.sign(_v.transformDirection(camera.matrixWorldInverse).x) || 1;      // the head's shadow falls away from the light
    },
    // per frame, once the camera stands: the head's shadow on the neck and the shoulders
    shade(camera) { camera.updateMatrixWorld(true); const hd = (pal && pal.headDrop) ?? null; rig.headDrop(camera, f.world('headC'), HS * 0.86, hd ? [-side * hd[0], hd[1]] : null, 0.012, 1.5); },
    update(t = 0, { blink = 0 } = {}) { face.update({ ...E, blink, ...(E.wob ? { time: Math.round(t * 30) / 30 } : {}) }); },
  };
  return P;
}
