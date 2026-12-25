// People of the Zone and of the night shift. The man in the yellow suit (hood, mask with a glass, dosimeter on a strap), the crews of the tanks, the people of the plant in white.
//   const T = await makeSuitman(); T.dosi.level(0.9, t); T.dosi.group is hung on the strap at his right hip
import * as THREE from 'three';
import { person, pants, top, boots, hands, skirt, pleats, V, f4, vec, Hair, Layer, Surf, limbLine, dark, taper } from '../wear.js';
import { fix, gloves, studs, tank } from '../tailor.js';
import { makeExtra } from '../crowd.js';
import { loadHuman } from '../human.js';
import { under, webbing } from '../body.js';
import { cel, hull } from '../cel.js';
import { piece, merge, cyl, sph, box, lathe, extr, poly } from '../gear.js';
import { lerp, clamp, smooth } from '../../util.js';

const D2 = THREE.DoubleSide, DEG = Math.PI / 180;
const YEL = ['#F9CB30', '#C47C1E'], RUB = ['#3E3B48', '#191720'], STEEL = ['#C9CCD8', '#6F7290'];

// a surface from rows of points (rows[j][i]); closed: the rows are rings
export function sheet(rows, closed = false) {
  const m = rows.length, n = rows[0].length, P = [], U = [], I = []; rows.forEach((r, j) => r.forEach((p, i) => { P.push(p.x, p.y, p.z); U.push(i / (closed ? n : n - 1), j / (m - 1)); }));
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < (closed ? n : n - 1); i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const tube = (pts, r, closed = true, n = 72, m = 9) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n, r, m, closed);

// the hood and the mask, one solid thing on the head. K: a Hair of the face (it knows the skull). Returns the group with its origin between the eyes
function hoodAndMask(T, K, { cloth = YEL, rubber = RUB } = {}) {
  const k = T.k, L = T.F.L, f0 = K.hit(0, 0).p, bk = K.hit(180, 4).p, sd = Math.abs(K.hit(90, 8).p.x), tp = K.hit(0, 86).p.y, ey = L.ey, tip = L.tip.p, C = V(0, ey, lerp(bk.z, f0.z, 0.5)), G = new THREE.Group(), O = V(0, ey, f0.z), at = p => p.clone().sub(O);
  const ax = sd * 1.2, up = (tp - ey) * 1.17, dn = 0.196 * k, zf = (f0.z - C.z) * 1.14, zb = (C.z - bk.z) * 1.24;
  const hood = (th, ph) => { const d = V(Math.sin(ph) * Math.sin(th), Math.sin(ph) * Math.cos(th), Math.cos(ph)), r = 1 / Math.sqrt((d.x / ax) ** 2 + (d.y / (d.y > 0 ? up : dn)) ** 2 + (d.z / (d.z > 0 ? zf : zb)) ** 2); return C.clone().addScaledVector(d, r); };
  const hole = th => (53 + 9 * Math.abs(Math.sin(th)) - 5 * Math.max(0, -Math.cos(th))) * DEG, N = 72, ring = f => Array.from({ length: N }, (_, i) => f(i / N * Math.PI * 2));
  // the hood: rings from the opening to the back of the head; its cloth is gathered a little round the opening
  const M = 20, rows = []; for (let j = 0; j <= M; j++) rows.push(ring(th => { const u = j / M, ph = lerp(hole(th), Math.PI * 0.995, u), g = 1 + 0.018 * Math.exp(-u * 7) * Math.cos(th * 17); return at(hood(th, ph).sub(C).multiplyScalar(g).add(C)); }));
  piece(G, sheet(rows, true), cloth, { w: 0.0036, max: 15, side: D2, dye: `float a = abs( R.x ), se = pen( a, 0.0016 ) * step( R.z, 0.06 ); base = mix( base, own * 0.8, se * 0.85 ); float g = pen( fract( F.x * 17.0 ) - 0.5, 0.045 ) * ( 1.0 - clamp( F.y / 0.13, 0.0, 1.0 ) ); base = mix( base, own, g * 0.8 ); float bk = step( 0.3, F.y ); dark = max( dark, bk * stepAA( 0.064 + 0.009 * sin( R.y * 31.0 + 1.0 ), R.x, 0.0 ) );
    for ( int i = 0; i < 4; i ++ ) { vec4 f = i == 0 ? vec4( 0.026, 0.034, 0.17, 0.021 ) : i == 1 ? vec4( -0.022, -0.022, 0.135, 0.018 ) : i == 2 ? vec4( -0.058, -0.014, 0.105, 0.014 ) : vec4( 0.056, 0.022, 0.115, 0.015 );
      float u = ( R.y + 0.135 ) / f.z, q = clamp( u, 0.0, 1.0 ), d = ( R.x - f.x - f.y * q * q ) * sign( f.y ), on = bk * step( u, 1.0 ), l = pen( d, 0.0036 * ( 1.0 - q ) + 0.0006 ) * on; dark = max( dark, on * stepAA( 0.0, d, 0.0 ) * ( 1.0 - stepAA( f.w * pow( 1.0 - q, 0.8 ), d, 0.0 ) ) ); base = mix( base, ${vec('#8A4E16')}, l ); own = mix( own, ${vec('#5A2E16')}, l ); }
    float yk = R.y - 0.052 + 2.6 * R.x * R.x, sk = max( pen( yk, 0.0018 ), pen( yk + 0.008, 0.0014 ) * step( 0.42, fract( R.x * 105.0 ) ) ) * bk; base = mix( base, ${vec('#8A4E16')}, sk ); own = mix( own, ${vec('#5A2E16')}, sk ); float st = pen( a - 0.0095, 0.0014 ) * step( 0.42, fract( R.y * 105.0 ) ) * bk; base = mix( base, ${vec('#8A4E16')}, st ); own = mix( own, ${vec('#5A2E16')}, st );` });
  piece(G, tube(ring(th => at(hood(th, hole(th)))), 0.0095 * k), cloth, { w: 0.003, max: 12 });
  // the glass: a shield bent round the face, in front of the tip of the nose
  const zg = Math.max(tip.z + 0.004 * k, f0.z + 0.018 * k), W = 0.078 * k, H = 0.054 * k, yc = ey + 0.013 * k, gl = (x, y) => V(x, y, zg - 6.6 / k * x * x - 3.2 / k * (y - yc) ** 2), out = (th, s = 1) => { const c = Math.sin(th), q = Math.cos(th), e = 0.78; return [Math.sign(c) * Math.pow(Math.abs(c), e) * W * s, yc + Math.sign(q) * Math.pow(Math.abs(q), e) * H * s]; };
  const glass = []; for (let j = 0; j <= 8; j++) glass.push(ring(th => at(gl(...out(th, Math.max(0.001, 1 - j / 8))))));
  const pane = new THREE.Mesh(sheet(glass, true), cel({ color: '#DDE6FA', shade: '#C2CDEB', alpha: 0.2, side: D2, soft: true })); pane.renderOrder = 6; pane.frustumCulled = false; pane.userData.nowide = true; G.add(pane);
  // the light on the glass: a wide slanting bar and a thin one beside it
  const shine = (x0, w, lean, y0, y1, a) => { const P = [[x0, y0], [x0 + w, y0], [x0 + w + lean, y1], [x0 + lean, y1]], R = []; for (let j = 0; j <= 8; j++) { const v = j / 8, l = [0, 1].map(e => { const A = P[e ? 1 : 0], B = P[e ? 2 : 3]; return [lerp(A[0], B[0], v), lerp(A[1], B[1], v)]; }); R.push(Array.from({ length: 5 }, (_, i) => at(gl(lerp(l[0][0], l[1][0], i / 4) * k, yc + lerp(l[0][1], l[1][1], i / 4) * k).add(V(0, 0, 0.0012 * k))))); } const m = new THREE.Mesh(sheet(R), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: a, side: D2, depthWrite: false })); m.renderOrder = 7; m.frustumCulled = false; m.userData.nowide = true; G.add(m); };
  shine(0.016, 0.014, 0.018, -0.012, 0.04, 0.5); shine(0.037, 0.0045, 0.0155, -0.012, 0.034, 0.42);
  // the rubber between the glass and the hood, puffed out over the cheeks and the chin
  const F = []; for (let j = 0; j <= 10; j++) F.push(ring(th => { const u = j / 10, a = gl(...out(th)), b = hood(th, hole(th) + 2 * DEG), p = a.lerp(b, u), low = Math.max(0, -Math.cos(th)); p.z += (0.006 + 0.03 * low) * k * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8; return at(p); })); piece(G, sheet(F, true), rubber, { w: 0.0028, max: 11, side: D2, dye: `float l = pen( F.y - 0.42, 0.035 ); base = mix( base, own, l * 0.8 );` });
  piece(G, tube(ring(th => at(gl(...out(th)).add(V(0, 0, 0.001)))), 0.0062 * k), rubber, { w: 0.0024, max: 10 });
  // the snout: from the bridge of the nose down over the mouth, with the filter in front
  const sn = V(0, ey - 0.058 * k, zg - 0.012 * k); piece(G, new THREE.SphereGeometry(1, 26, 18).scale(0.04 * k, 0.05 * k, 0.036 * k), rubber, { w: 0.003, max: 12, p: at(sn).toArray() });
  const can = new THREE.Group(); can.position.copy(at(sn.clone().add(V(0, -0.012 * k, 0.018 * k)))); can.rotation.x = 0.3; G.add(can); const q = [[0.0, 0], [0.034, 0], [0.036, 0.012], [0.032, 0.016], [0.032, 0.022], [0.039, 0.026], [0.0405, 0.05], [0.0385, 0.058], [0.034, 0.061], [0.031, 0.061], [0.0295, 0.053], [0, 0.053]].map(p => p.map(x => x * k));
  piece(can, lathe(q, 34).rotateX(Math.PI / 2), rubber, { w: 0.003, max: 12, dye: `float rr = length( R.xy ), fr = step( ${f4(0.0525 * k)}, R.z ) * ( 1.0 - stepAA( ${f4(0.0295 * k)}, rr, 0.0 ) ); base = mix( base, own * 0.7, fr ); float s = pen( fract( R.y * ${f4(82 / k)} ) - 0.5, 0.16 ) * fr; base = mix( base, ${vec('#6A6678')}, s ); float ed = pen( rr - ${f4(0.036 * k)}, ${f4(0.0016 * k)} ) * step( ${f4(0.05 * k)}, R.z ); base = mix( base, ${vec('#7C788C')}, ed );` });
  for (const s of [-1, 1]) piece(G, merge([sph(0.0125 * k, [0, 0, 0], [1, 1, 0.55], 14)]), ['#5A5668', '#26232F'], { w: 0.0022, max: 8, p: at(V(s * 0.05 * k, ey - 0.057 * k, zg - 0.017 * k)).toArray(), r: [18, s * 42, 0] });
  fix(T, 'head', G, O); return { group: G, O, hood, C };
}

// folds of a sleeve and of the trunk of a loose suit
function creasesOf(T, name, c1, { w = 1 } = {}) {
  const { h: A, k } = T, Sf = new Surf(A, name), L = new Layer(A, name, { surf: Sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } });
  for (const S of ['L', 'R']) for (const [b, t, d, len, turn, lw] of [['ua', 0.9, 60, 0.16, 44, 6], ['ua', 0.72, 85, 0.14, 38, 4.5], ['fa', 0.1, 70, 0.14, -46, 6], ['fa', 0.3, 95, 0.13, -34, 4.5], ['fa', 0.78, 150, 0.1, 40, 5], ['ua', 0.5, 190, 0.18, 30, 4.5], ['fa', 0.62, 240, 0.12, 34, 4.5], ['ua', 0.86, 250, 0.12, 40, 5]]) limbLine(L, Sf, A, S, [[b, t, d - turn / 2], [b, t + len * 0.45, d], [b, t + len, d + turn / 2]], { w: lw * w, color: c1, press: taper(0.1, 0.65, 0.06) });
  L.done();
}

// the dosimeter: a yellow box with a black back, a green glass with figures, a sign, an aerial with a ball. level(0..1, t)
export function makeDosimeter({ k = 1 } = {}) {
  const G = new THREE.Group(), g = new THREE.Group(); g.scale.setScalar(k); G.add(g); const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
  piece(g, extr(rr(0.132, 0.196, 0.026), 0.038, 0.004, 2), RUB, { w: 0.0032, max: 13 }); const f = extr(rr(0.108, 0.172, 0.018), 0.012, 0.003, 2).translate(0, 0.002, 0.024);
  const tre = `vec2 c = R.xy - vec2( 0.0, -0.042 ); float r = length( c ), a = atan( c.x, c.y ), bl = band( r, 0.0105, 0.0285 ) * step( 0.0, cos( a * 3.0 ) - 0.12 ) + ( 1.0 - stepAA( 0.0062, r, 0.0 ) ); base = mix( base, ${vec('#5C1A22')}, min( bl, 1.0 ) ); own = mix( own, ${vec('#33101C')}, min( bl, 1.0 ) );`;
  piece(g, f, YEL, { w: 0.0024, max: 10, dye: tre }); piece(g, box(0.09, 0.062, 0.006, [0, 0.043, 0.034]), ['#2A2730', '#15131A'], { w: 0.0018, max: 7, smooth: false });
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.05), new THREE.MeshBasicMaterial({ map: tx })); face.position.set(0, 0.043, 0.0378); face.userData.nowide = true; g.add(face);
  const an = new THREE.Group(); an.position.set(-0.034, 0.098, 0); an.rotation.z = 0.12; g.add(an); piece(an, merge([cyl(0.0085, 0.0085, 0, 0.022, 12), cyl(0.0052, 0.004, 0.02, 0.12, 10)]), STEEL, { w: 0.0022, max: 8 }); piece(an, sph(0.0098, [0, 0.127, 0], [1, 1, 1], 14), ['#EFE2D2', '#A58E92'], { w: 0.0022, max: 8 });
  let last = ''; const R = { group: G, aerial: an, text(s, hot = 0) { const key = s + hot; if (key === last) return R; last = key; x.fillStyle = hot ? '#FF6A4A' : '#7FF0BE'; x.fillRect(0, 0, 256, 160); x.fillStyle = hot ? '#5A1018' : '#15584A'; x.font = '900 96px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 128, 84); tx.needsUpdate = true; return R; } }; R.text('88.8'); return R;
}

// round eyes that can be read from far through the glass: two white balls pressed flat, a small pupil. eyes.set({ gaze: [x, y], open: 0..1, pupil })
function roundEyes(T, K, { r = 0.0215 } = {}) {
  const k = T.k, G = new THREE.Group(), O = V(0, T.F.L.ey + 0.006 * k, K.hit(0, 0).p.z), E = {}; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.0285 * k, 0, -0.002 * k); g.rotation.y = s * 0.24; G.add(g); piece(g, new THREE.SphereGeometry(r * k, 24, 16).scale(1, 1.06, 0.34), ['#FFFFFF', '#CFCBE6'], { w: 0.0026, max: 9, min: 1.2 }); const p = new THREE.Mesh(new THREE.CircleGeometry(r * k * 0.34, 20), new THREE.MeshBasicMaterial({ color: '#17101A' })); p.position.z = r * k * 0.36; p.userData.nowide = true; g.add(p); E[s] = { g, p }; }
  fix(T, 'head', G, O); const R = { group: G, set({ gaze = [0, 0], open = 1, pupil = 1 } = {}) { for (const s of [-1, 1]) { const { g, p } = E[s]; g.scale.set(1, Math.max(0.06, open), 1); const x = clamp(gaze[0], -1, 1) * 0.5, y = clamp(gaze[1], -1, 1) * 0.5; p.position.set(x * r * k, y * r * k, r * k * 0.36 * Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 0.0012 * k); p.scale.setScalar(pupil); } return R; } }; return R.set();
}

export async function makeSuitman(o = {}) {
  const C = { skin: '#F3C4A8', shade: '#C08A76', ink: '#1C1318', line: '#B0705E', dark: '#5C302C', ...(o.C || {}) }, k = o.k ?? 1;
  const T = await person('suitman', { k, C, wide: o.wide, face: { rest: { browUp: 0.8, wide: 0.9 }, ink: '#3A2420', dark: '#170E10', iris: '#4A3226', ring: '#1E120E', brow: { h: 1.1, in: 0.9, tail: 0.5, arch: 1.1, tilt: -0.2, color: '#3A2A26' }, lid: { w: 1.1, wing: 0, low: 0.5 }, irisSize: 0.8, eyeGrow: 1.12, ...(o.face || {}) } });
  const { y } = T; hands(T, { w: 1 });
  const zip = `float fr = step( 0.0, R.z ) * step( F.x, 0.4 ), l = max( pen( R.x - 0.019, 0.0016 ), pen( R.x + 0.019, 0.0016 ) ) * fr; base = mix( base, own * 0.82, l );`;
  top(T, { name: 'suit', sleeve: 1.86, hem: y.hip + 0.0 * k, neck: { w: 0.07, v: 0.02, back: 0.02 }, off: [0.03, 0.036, 0.03], color: YEL[0], shade: YEL[1], smoothN: 14, dye: zip, end: 0.016, collar: { h: 0.06, t: 0.013, color: YEL[0], shade: YEL[1], dir: c => [c.x * 1.4, 0.9, (c.z - T.J('neck').z) * 1.2] } });
  pants(T, { top: y.waist + 0.02 * k, low: y.ank + 0.055 * k, puff: [0.03, 0.04, 0.038], color: YEL[0], shade: YEL[1], folds: 1.4, smoothN: 14 }); boots(T, { top: y.ank + 0.12 * k, color: RUB[0], shade: RUB[1], sole: '#15131A', off: 0.012 });
  gloves(T, { from: 1.72, color: RUB[0], shade: RUB[1], off: 0.0042, band: { h: 0.02, t: 0.009, color: '#4C4858', shade: '#211E2A' } }); under(T.h, 'pants', 'suit', 1);
  creasesOf(T, 'suit', YEL[1]);
  // the belt: a band round the waist with a buckle
  { const yb = y.waist - 0.012 * k, P = [], S0 = new Surf(T.h, 'suit'); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; P.push(V(Math.sin(a) * 0.2 * k, yb, Math.cos(a) * 0.17 * k + T.J('chest').z)); } const bl = { color: RUB[0], shade: RUB[1], at: 0.06 }; webbing(T.h, 'suit', P, { name: 'belt', w: 0.042 * k, t: 0.006, lift: 0.003, closed: true, n: 80, taut: 4, mat: bl, outline: { w: 0.003, min: 1, max: 12 } });
    const h = S0.front(0, yb), B = new THREE.Group(), s = poly([[-0.03, -0.026], [0.03, -0.026], [0.03, 0.026], [-0.03, 0.026]]); s.holes.push(new THREE.Path([[-0.019, -0.015], [0.019, -0.015], [0.019, 0.015], [-0.019, 0.015]].map(p => new THREE.Vector2(...p)))); piece(B, extr(s, 0.006, 0.0015), STEEL, { w: 0.0024, max: 9, smooth: false }); fix(T, 'spine', B, h.p.clone().add(V(0, 0, 0.012 * k)), h.n); }
  // the strap: from his left shoulder over the chest to the right hip, and the dosimeter on it
  { const S0 = new Surf(T.h, 'suit'), f = (x, yy) => S0.front(x * k, yy)?.p || V(x * k, yy, 0.12), P = [V(0.082 * k, y.cl + 0.035 * k, T.J('clavL').z - 0.02 * k), f(0.075, y.cl - 0.05 * k), f(0.02, y.ch + 0.02 * k), f(-0.06, lerp(y.ch, y.waist, 0.55)), f(-0.115, y.waist + 0.03 * k)]; webbing(T.h, 'suit', P, { name: 'strap', w: 0.032 * k, t: 0.005, lift: 0.004, n: 50, taut: 3, mat: { color: RUB[0], shade: RUB[1], at: 0.06 }, outline: { w: 0.0028, min: 1, max: 11 } });
    // the same strap behind him: over the shoulder, across the back
    { const b = (x, yy) => S0.back(x * k, yy)?.p || V(x * k, yy, -0.12), Q = [V(0.082 * k, y.cl + 0.035 * k, T.J('clavL').z - 0.02 * k), b(0.08, y.cl - 0.02 * k), b(0.045, y.cl - 0.1 * k), b(0.0, y.ch - 0.02 * k), b(-0.07, lerp(y.ch, y.waist, 0.6)), b(-0.12, y.waist + 0.03 * k)]; webbing(T.h, 'suit', Q, { name: 'strapB', w: 0.032 * k, t: 0.005, lift: 0.013, n: 50, taut: 3, mat: { color: RUB[0], shade: RUB[1], at: 0.06 }, outline: { w: 0.0028, min: 1, max: 11 } }); }
    T.dosi = makeDosimeter({ k: 1.12 * k }); const e = P[4]; fix(T, 'hips', T.dosi.group, V(e.x - 0.062 * k, e.y - 0.1 * k, e.z + 0.035 * k), V(-0.5, 0.05, 1), [0.25, 1, 0]); }
  const K = T.hair = new Hair(T.F, { color: '#4A352C' }); T.mask = hoodAndMask(T, K, {}); T.eyes = roundEyes(T, K); K.done?.();
  return T.done();
}

// ---- the crews of the tanks: a private army, blue-grey, without any sign -------------------------------------------------------------------------------------------------
const GR = ['#7C8398', '#454966'], LEA = ['#4A4450', '#211C28'];
// a leather helmet with five padded ribs from the brow to the nape and flaps over the ears
function tankHelmet(T, K) {
  const k = T.k, ey = T.F.L.ey, f0 = K.hit(0, 30).p, bk = K.hit(180, 4).p, sd = Math.abs(K.hit(90, 20).p.x), tp = K.hit(0, 86).p.y, G = new THREE.Group(), O = V(0, ey + 0.03 * k, lerp(bk.z, f0.z, 0.5)), ax = sd * 1.13, up = (tp - O.y) * 1.13, dn = 0.13 * k, z1 = (f0.z - O.z) * 1.12, z0 = (O.z - bk.z) * 1.14;
  const at = (az, el, g = 1) => { const a = az * DEG, e = el * DEG, d = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), r = g / Math.sqrt((d.x / ax) ** 2 + (d.y / (d.y > 0 ? up : dn)) ** 2 + (d.z / (d.z > 0 ? z1 : z0)) ** 2); return d.multiplyScalar(r); };
  const low = az => { const a = Math.abs(az); return a < 52 ? 20 - 6 * smooth(clamp((a - 30) / 22)) : a < 72 ? lerp(14, -58, smooth((a - 52) / 20)) : a < 118 ? -58 : lerp(-58, -34, smooth(clamp((a - 118) / 40))); }, N = 90, rows = []; for (let j = 0; j <= 14; j++) rows.push(Array.from({ length: N }, (_, i) => { const az = i / N * 360 - 180; return at(az, lerp(low(az), 89.5, j / 14)); }));
  piece(G, sheet(rows, true), LEA, { w: 0.0032, max: 13, side: D2 });
  const ribs = []; for (const q of [-0.62, -0.31, 0, 0.31, 0.62]) { const P = []; for (let i = 0; i <= 14; i++) { const t = lerp(22, 158, i / 14) * DEG, d = V(q * 0.9, Math.sin(t), Math.cos(t)).normalize(), az = Math.atan2(d.x, d.z) / DEG, el = Math.asin(d.y) / DEG; P.push(at(az, el, 1.0)); } ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 30, 0.0125 * k, 8)); for (const e of [P[0], P[14]]) ribs.push(sph(0.0125 * k, e.toArray(), [1, 1, 1], 10)); }
  piece(G, merge(ribs), LEA, { w: 0.0026, max: 10 }); for (const s of [-1, 1]) { const p = at(s * 92, -24, 1.03); piece(G, lathe([[0, 0.02], [0.022, 0.018], [0.031, 0.008], [0.033, 0], [0.033, -0.006]].map(a => a.map(x => x * k)), 24).rotateZ(-s * Math.PI / 2), ['#5A5462', '#2A2632'], { w: 0.0026, max: 10, p: p.toArray() }); }
  // goggles pushed up on the brow
  const gg = new THREE.Group(); gg.position.copy(at(0, 33, 1.1)); gg.rotation.x = -0.62; G.add(gg); for (const s of [-1, 1]) { piece(gg, lathe([[0.017, 0], [0.027, 0], [0.027, 0.014], [0.021, 0.018], [0.017, 0.016]].map(a => a.map(x => x * k)), 24).rotateX(Math.PI / 2), STEEL, { w: 0.0022, max: 8, p: [s * 0.029 * k, 0, -0.004 * k] }); piece(gg, new THREE.CircleGeometry(0.019 * k, 20).translate(s * 0.029 * k, 0, 0.007 * k), ['#8FC6D8', '#4E7A98'], { w: 0 }); }
  fix(T, 'head', G, O); return G;
}
const CREW = [
  { body: 'bro1', skin: '#EDBD9A', H: '#3A2C28', iris: '#5A4030' }, { body: 'bro3', skin: '#F0C6A6', H: '#8A6238', iris: '#5E7A8A' }, { body: 'bro5', skin: '#D9A07A', H: '#241C22', iris: '#3A2A22' }, { body: 'bro7', skin: '#EAB892', H: '#5A3A28', iris: '#56704E' }];
export async function makeCrew(i = 0, o = {}) {
  const b = CREW[i % CREW.length], C = { skin: b.skin, shade: '#B27E68', ink: '#1C141A', line: '#A8705C', dark: '#55302C', ...(o.C || {}) }, k = o.k ?? 1;
  const T = await person(b.body, { k, C, wide: o.wide, face: { rest: {}, ink: '#3A2420', dark: '#170E10', iris: b.iris, ring: '#201410', brow: { h: 1.2, in: 1, tail: 0.5, arch: 0.8, color: b.H, line: 0.7 }, lid: { w: 1.2, wing: 0.4 }, nose: { side: i % 2 ? 1 : -1, w: 1.05, shade: '#D09A80' }, mouth: { w: 1.05 }, ...(o.face || {}) } }), { y } = T; hands(T, { w: 1 });
  const zip = `float fr = step( 0.0, R.z ) * step( F.x, 0.4 ), l = pen( R.x, 0.0022 ) * fr; base = mix( base, own * 0.8, l ); vec2 q = vec2( abs( R.x ) - ${f4(0.085 * k)}, R.y - ${f4(y.ch + 0.03 * k)} ); float bx = max( abs( q.x ) - ${f4(0.036 * k)}, abs( q.y ) - ${f4(0.034 * k)} ), e = max( pen( bx, 0.0018 ), pen( q.y - ${f4(0.016 * k)}, 0.0018 ) * step( bx, 0.0 ) ) * fr; base = mix( base, own * 0.85, e );`;
  top(T, { name: 'over', sleeve: 1.84, hem: y.hip + 0.0 * k, neck: { w: 0.05, v: 0.05, back: 0.03 }, off: [0.018, 0.026, 0.02], color: GR[0], shade: GR[1], smoothN: 12, dye: zip, cuffs: { h: 0.034, t: 0.01, color: GR[0], shade: GR[1] }, collar: { h: 0.034, t: 0.008, color: '#69708A', shade: '#3A3E58' } });
  pants(T, { top: y.waist + 0.01 * k, low: y.ank + 0.12 * k, puff: [0.018, 0.034, 0.022], color: GR[0], shade: GR[1], folds: 1.3, smoothN: 14 }); boots(T, { top: y.ank + 0.2 * k, color: LEA[0], shade: LEA[1], sole: '#15131A', off: 0.026 }); under(T.h, 'pants', 'over', 1); creasesOf(T, 'over', GR[1]);
  { const yb = y.waist - 0.01 * k, P = []; for (let j = 0; j < 26; j++) { const a = j / 26 * Math.PI * 2; P.push(V(Math.sin(a) * 0.2 * k, yb, Math.cos(a) * 0.17 * k + T.J('chest').z)); } webbing(T.h, 'over', P, { name: 'belt', w: 0.046 * k, t: 0.006, lift: 0.003, closed: true, n: 80, taut: 4, mat: { color: '#6E4A34', shade: '#3A2428', at: 0.06 }, outline: { w: 0.003, min: 1, max: 12 } }); }
  const K = T.hair = new Hair(T.F, { color: b.H }); K.cap({ line: [[0, 40], [30, 38], [52, 26], [64, 6], [74, -6], [86, 6], [100, 8], [120, -6], [140, -18], [180, -26]], t: 0.004, ticks: 0 }); K.done(); T.gear = { helmet: tankHelmet(T, K) };
  return T.done();
}

// ---- the people of the plant ------------------------------------------------------------------------------------------------------------------------------------------------
const WH = ['#F4F2F9', '#A5A2C6'];
// a soft white cap on a head with hair. tip: degrees back
function whiteCap(T, K, { tip = 8, side = 0, h = 0.078, col = WH } = {}) {
  const k = T.k, b = K.hit(90, 26).p, f = K.hit(0, 40).p, r = K.hit(180, 16).p, rx = Math.abs(b.x) * 1.1, rz = (f.z - r.z) / 2 * 1.1, G = new THREE.Group(), g = new THREE.Group(); G.add(g); g.rotation.set(-tip * DEG, 0, side * DEG);
  const t = lathe([[1.0, -0.006], [1.05, 0.03], [1.1, 0.05], [1.1, 0.064], [1.04, h * 0.98], [0.86, h * 1.1], [0.5, h * 1.17], [0.0, h * 1.19]], 60), P = t.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), v = clamp((P.getY(i) - 0.02) / 0.05), q = 1 + v * (0.02 * Math.sin(a * 5 + 1) + 0.012 * Math.sin(a * 11)); P.setXYZ(i, P.getX(i) * q * rx, (P.getY(i) + v * 0.005 * Math.sin(a * 3 + 2)) * k, P.getZ(i) * q * rz); } t.computeVertexNormals();
  piece(g, t, col, { w: 0.0032, max: 13, side: D2 }); piece(g, lathe([[1.01, -0.012], [1.06, -0.009], [1.075, 0.026], [1.05, 0.031], [1.0, 0.03]], 60).scale(rx, k, rz), col, { w: 0.0026, max: 10 }); fix(T, 'head', G, V(0, f.y - 0.004 * k, (f.z + r.z) / 2)); return G;
}
// the white working clothes of the station: a jacket with buttons and a pocket, trousers (folds and soot: engine/mk/worn.js)
function whites(T, { hem = -0.09, sleeve = 1.82, shoe = ['#4A414C', '#221C28'], seed = 3 } = {}) {
  const { y, k } = T;
  const sew = `float fr = step( 0.0, R.z ) * step( F.x, 0.4 ), l = pen( R.x + ${f4(0.012 * k)}, 0.0016 ) * fr; base = mix( base, own * 0.9, l * 0.8 ); vec2 q = vec2( R.x - ${f4(0.078 * k)}, R.y - ${f4(y.ch + 0.035 * k)} ); float bx = max( abs( q.x ) - ${f4(0.034 * k)}, abs( q.y ) - ${f4(0.036 * k)} ), e = max( pen( bx, 0.0016 ), pen( q.y - ${f4(0.024 * k)}, 0.0014 ) * step( bx, 0.0 ) ) * fr; base = mix( base, own, e * 0.8 );`;
  top(T, { name: 'coat', sleeve, hem: y.hip + hem * k, neck: { w: 0.05, v: 0.075, back: 0.03, pow: 0.9 }, off: [0.016, 0.036, 0.02], color: WH[0], shade: WH[1], smoothN: 12, dye: sew, cuffs: { h: 0.034, t: 0.008, color: WH[0], shade: WH[1] }, collar: { h: 0.036, t: 0.006, color: WH[0], shade: WH[1] } });
  pants(T, { top: y.hip + 0.06 * k, low: y.ank + 0.02 * k, puff: [0.012, 0.03, 0.032], color: WH[0], shade: WH[1], folds: 1.3, smoothN: 14 }); boots(T, { color: shoe[0], shade: shoe[1], sole: '#17131C', off: 0.014 }); under(T.h, 'pants', 'coat', 1);
  studs(T, 'coat', [0, 1, 2, 3].map(j => [0.002, lerp(y.hip + 0.0 * k, y.cl - 0.1 * k, j / 3)]), { r: 0.0072, color: '#DAD4E4', shade: '#7E7898' });
}
// the man under the beam: forty-four, a big moustache, grey at the temples
export async function makeLimper(o = {}) {
  const C = { skin: '#E3AF8E', shade: '#A97763', ink: '#1C141A', line: '#A06A56', dark: '#55302C', ...(o.C || {}) }, k = o.k ?? 1, H = ['#4E4650', '#2A2530'];
  const T = await person('limper', { k, C, wide: o.wide, face: { rest: { browUp: 0.2 }, ink: '#3A2420', dark: '#170E10', iris: '#5A6A7A', ring: '#1C2430', brow: { h: 1.6, in: 1.1, tail: 0.6, arch: 0.7, tilt: 0.1, color: '#3E363E', line: 0.7 }, lid: { w: 1.1, wing: 0.1, low: 0.6 }, lines: { fold: 0.9, fore: 2, frown: 0.6, cheek: 0.5 }, bags: 0.7, crow: 0.6, nose: { side: 1, w: 1.25, shade: '#C98A72' }, mouth: { w: 1.05 }, ...(o.face || {}) } });
  hands(T, { w: 1.2 }); whites(T); const K = T.hair = new Hair(T.F, { color: H[0], shade: H[1], hi: '#9A94A6', ink: C.ink, w: 0.003 }); K.cap({ line: [[0, 50], [28, 46], [50, 30], [62, 8], [74, -8], [86, 4], [100, 10], [120, -4], [140, -16], [180, -26]], t: 0.01, ticks: 26, tickC: '#A8A2B4' }); K.moustache({ w: 1.7, h: 12.5, t: 10, drop: 13, curl: 0 }); K.done(); T.gear = { cap: whiteCap(T, K, { tip: 12, side: 5 }) }; T.capOn = on => { T.gear.cap.visible = !!on; return T; };
  return T.done();
}
// the boy, nineteen: thin, red hair, freckles
export async function makeFreckle(o = {}) {
  const C = { skin: '#F6CFB2', shade: '#C4917C', ink: '#1C141A', line: '#B87A62', dark: '#6A3830', ...(o.C || {}) }, k = o.k ?? 1, H = ['#C9642E', '#7E3430'];
  const dots = `vec2 q = R.xy * 150.0, i = floor( q ); vec2 h = fract( sin( vec2( dot( i, vec2( 127.1, 311.7 ) ), dot( i, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); float r = length( fract( q ) - 0.25 - 0.5 * h ), sz = 0.12 + 0.14 * h.x, on = ( 1.0 - stepAA( sz, r, 0.0 ) ) * step( 0.32, h.y ) * band( R.y, EY - 0.044, EY - 0.008 ) * step( abs( R.x ), 0.054 ) * step( 0.05, R.z ); base = mix( base, ${vec('#D68B62')}, on * 0.9 ); own = mix( own, ${vec('#9A5A48')}, on * 0.9 );`;
  const T = await person('freckle', { k, C, wide: o.wide, dye: dots.replaceAll('EY', f4((await loadHuman('freckle')).eyes.L.c[1] * k)), face: { rest: { browIn: 0.5, wide: 0.2 }, ink: '#4A2820', dark: '#1C1010', iris: '#5E8A6A', ring: '#22382E', brow: { h: 0.9, in: 0.9, tail: 0.4, arch: 1.0, tilt: -0.3, color: '#A2502A', line: 0.6 }, lid: { w: 1.1, wing: 0, low: 0.4 }, nose: { side: -1, w: 0.95, shade: '#E0A080' }, mouth: { w: 0.95 }, eyeGrow: 1.1, irisSize: 1.05, ...(o.face || {}) } });
  T.eyeY = T.F.L.ey; hands(T, { w: 1 }); whites(T); const K = T.hair = new Hair(T.F, { color: H[0], shade: H[1], hi: '#F0A868', ink: C.ink, w: 0.003, seed: 5 }); K.cap({ line: [[0, 36], [30, 32], [50, 20], [62, 0], [78, -12], [90, 0], [112, 4], [130, -16], [180, -32]], t: 0.013, jag: 9, jagN: 22, ticks: 18 }); K.done(); T.gear = { cap: whiteCap(T, K, { tip: 14, side: -7, h: 0.07 }) }; T.capOn = on => { T.gear.cap.visible = !!on; return T; };
  return T.done();
}
// the woman at the telephones: tall hair, headset, a teal dress with a white collar
export async function makeOperator(o = {}) {
  const C = { skin: '#F2C6A8', shade: '#BE8A78', ink: '#1C141A', line: '#B0705E', dark: '#5C302E', ...(o.C || {}) }, k = o.k ?? 1, D = ['#2F8F8C', '#1C4A62'], H = ['#6A3428', '#361A22'];
  const B0 = (await loadHuman('operator')).bones, by = n => B0.find(b => b.n === n).h.y * k;      // where the dress is parted at the waist and over the knees of one who sits, the body under it has the colour of the dress
  const T = await person('operator', { k, C, wide: o.wide, dye: `if ( abs( R.x ) < ${f4(0.25 * k)} && R.y > ${f4(by('shL') - 0.02 * k)} && R.y < ${f4(by('thL') + 0.2 * k)} ) { base = ${vec(D[0])}; own = ${vec(D[1])}; }`, face: { rest: { browUp: 0.3 }, ink: '#3A2024', dark: '#170E10', iris: '#4E7A6A', ring: '#1E302C', brow: { h: 0.75, in: 0.9, tail: 0.3, arch: 1.4, tilt: 0.1, color: '#4A241E', line: 0.6 }, lid: { w: 1.6, wing: 1.1, lash: 3, low: 0.5 }, nose: { side: 1, w: 0.75, shade: '#E0A890' }, mouth: { w: 0.95, lips: '#C2433E', full: 0.8 }, eyeGrow: 1.08, ...(o.face || {}) } }), { y } = T, wst = y.waist; hands(T, { w: 1, nail: '#C2433E' });
  top(T, { name: 'dress', sleeve: 1.2, end: 0.012, hem: wst - 0.02 * k, neck: { w: 0.056, v: 0.06, back: 0.03, pow: 0.9 }, off: [0.01, 0.012, 0.016], color: D[0], shade: D[1], smoothN: 9, dye: `float l = pen( R.x, 0.0018 ) * step( 0.0, R.z ) * step( F.x, 0.4 ); base = mix( base, own * 0.85, l );`, cuffs: { h: 0.034, t: 0.009, color: WH[0], shade: WH[1] }, collar: { h: 0.046, t: 0.006, color: WH[0], shade: WH[1] } }); studs(T, 'dress', [0, 1, 2].map(j => [0.002, lerp(wst + 0.03 * k, y.cl - 0.1 * k, j / 2)]), { r: 0.008, color: WH[0], shade: WH[1] });
  T.skirt = skirt(T, { name: 'dressS', y0: wst + 0.005 * k, y1: y.knee - 0.02 * k, r0: 0.016, r1: [0.26, 0.24], nu: 17, nv: 7, color: D[0], shade: D[1], fold: pleats(9, 0.016, { seed: 7 }), lines: 8, margin: 0.02 }); boots(T, { color: '#3A2A34', shade: '#1C1420', sole: '#120E16', off: 0.01, size: 0.9 });
  const K = T.hair = new Hair(T.F, { color: H[0], shade: H[1], hi: '#B8705A', ink: C.ink, w: 0.0032 }); K.cap({ line: [[0, 46], [20, 43], [40, 32], [54, 12], [66, -8], [78, -14], [90, 0], [100, 8], [114, 2], [130, -18], [180, -34]], t: (a, e, v) => 0.012 + 0.03 * Math.sin(Math.PI * Math.min(1, v * 0.75)), ticks: 36 }); K.petals([{ at: [180, 72], out: 0.05, r: [0.082, 0.082, 0.08], seg: [24, 16] }, { at: [180, 82], out: 0.1, r: [0.062, 0.05, 0.062], seg: [22, 14] }]); K.done();
  { const e = K.hit(90, -4).p, t = K.hit(0, 74).p, G = new THREE.Group(), r = Math.abs(e.x) + 0.018 * k, h = t.y - e.y + 0.05 * k, P = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI; P.push(V(Math.cos(a) * r, Math.sin(a) * h, 0.012 * k * Math.sin(a))); } piece(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, 0.0042 * k, 7), LEA, { w: 0.0024, max: 9 }); for (const s of [-1, 1]) piece(G, lathe([[0, 0.012], [0.024, 0.01], [0.03, 0.002], [0.03, -0.012], [0, -0.012]].map(a => a.map(x => x * k)), 24).rotateZ(-s * Math.PI / 2), LEA, { w: 0.0026, max: 10, p: [s * r, 0, 0] });
    const m = T.F.L.tip.p, Q = [V(r, -0.01 * k, 0.01 * k), V(r * 0.95, -0.05 * k, 0.05 * k), V(0.045 * k, m.y - e.y - 0.045 * k, m.z - e.z + 0.012 * k)]; piece(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q), 24, 0.003 * k, 6), LEA, { w: 0.002, max: 8 }); piece(G, sph(0.011 * k, Q[2].toArray(), [1.2, 0.9, 0.9], 12), LEA, { w: 0.0022, max: 8 }); T.gear = { headset: fix(T, 'head', G, V(0, e.y, e.z)) }; }
  return T.done();
}
// the others of the shift: people of the crowd (crowd.js) in white, each with a cap. For crowds that run
export const SHIFT = ['c1', 'c2', 'c4', 'c5', 'c8', 'c9', 'c3', 'c6', 'c10', 'c7'];
export async function makeWorker(i = 0, o = {}) {
  const body = SHIFT[i % SHIFT.length], E = await makeExtra(body, { hat: 22, pal: { outfit: Array(9).fill(WH[0]), shoes: Array(5).fill('#4A414C') }, clothShade: WH[1], ...o }); E.h.k ||= 1; E.k = E.h.k; E.F.S && 0;
  const K = E.hair, T = { k: E.k, J: n => E.h.rig.H[E.h.rig.i[n]], h: E.h, F: E.F }; E.cap = whiteCap(T, K, { tip: 6 + (i * 5) % 9, side: (i * 7) % 11 - 5, h: 0.07 }); return E;
}
