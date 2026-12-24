// Small things of the siege (chapter X): a telephone with a drawn screen, a mop that stands in its bucket like a person, a buzzer with its wires, a soda can cut open, a screwdriver.
//   const PH = makePhone();  PH.draw(g => ...)  1080 x 2160, redrawn when called   PH.at(p, { yaw, pitch, roll, k })   PH.in(T, 'R', {...})     the screen looks along +z, the top is +y, origin = its middle
//   makeMop() origin = the floor under the bucket, the strings hang to the front (+z)      makeBuzzer() origin = its back, it looks along +z      makeDriver() along +y, origin = the middle of the handle
import * as THREE from 'three';
import { cel } from './cel.js';
import { piece, merge, lathe, cyl, sph, box, extr, poly, STEEL, IRON, GOLD } from './gear.js';
import { thing } from './wash.js';
import { canvasTex } from './build.js';
import { srand, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2 = THREE.DoubleSide;
const slab = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };

export function makePhone({ case: cs = ['#3A3650', '#1C1930'], w = 0.078, h = 0.158 } = {}) {
  const G = new THREE.Group(), d = 0.0085; piece(G, extr(slab(w, h, 0.012), d, 0.0016, 2, 10), cs, { w: 0.0022, max: 10 });
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 2160; const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; const sg = new THREE.ShapeGeometry(slab(w - 0.007, h - 0.007, 0.0095), 10), p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (w - 0.007) + 0.5, p.getY(i) / (h - 0.007) + 0.5);
  const m = new THREE.Mesh(sg, cel({ color: '#ffffff', map: t, flat: true, glow: 1 })); m.position.z = d / 2 + 0.0022; G.add(m); piece(G, merge([box(0.017, 0.017, 0.003, [-0.022, 0.058, -d / 2 - 0.0022]), box(0.017, 0.017, 0.003, [-0.002, 0.058, -d / 2 - 0.0022])]), ['#5A5574', '#2A2640'], { w: 0.0014, max: 6 });
  const P = thing(G); P.screen = m; P.draw = f => { g.save(); f(g); g.restore(); t.needsUpdate = true; return P; }; P.w = w; P.h = h; return P;
}

// what runs on a phone: a film (clip: a sheet of frames, 4 across, 3 down), a line over who put it there, words and a number under it. Painted into w x h at the origin
export function phoneFilm(g, clip, cell, { w = 1080, h = 2160, count = '', u = 0, words = 'HE ONLY WINS ASLEEP' } = {}) {
  g.save(); g.scale(w / 1080, w / 1080); const h1 = h * 1080 / w, y0 = h1 * 0.5 - 610, S = clip ? clip.width / 4 : 1; g.fillStyle = '#140F22'; g.fillRect(0, 0, 1080, h1); if (clip) g.drawImage(clip, cell % 4 * S, Math.floor(cell / 4) * S, S, S, 0, y0, 1080, 1080);
  g.fillStyle = '#F08A2E'; g.beginPath(); g.arc(120, y0 - 120, 66, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '74px Marker'; g.fillText('ACROSS THE STREET', 216, y0 - 116); g.font = '104px Anton'; g.fillText(words, 60, y0 + 1080 + 120); if (count) { g.fillStyle = '#F6C24A'; g.font = '104px Bebas'; g.fillText(count, 60, y0 + 1080 + 260); }
  g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(60, y0 + 1080 + (count ? 350 : 220), 960, 18); g.fillStyle = '#FF4A3A'; g.fillRect(60, y0 + 1080 + (count ? 350 : 220), 960 * (u % 1), 18); g.restore();
}

// a wall of phones round the one who looks, all with the same film: only the frames move, .play(t). The middle one stands at the origin and looks along +z
export function makePhoneWall({ clip, cols = 25, rows = 11, dx = 0.1, dy = 0.182, R = 1.9, fps = 8, case: cs = ['#8D86BE', '#3C356A'] } = {}) {
  const G = new THREE.Group(), w = 0.078, h = 0.158, d = 0.0085, body = extr(slab(w, h, 0.012), d, 0.0016, 2, 10), face = new THREE.ShapeGeometry(slab(w - 0.007, h - 0.007, 0.0095), 10), cw = 360, ch = Math.round(360 * (h - 0.007) / (w - 0.007)), cv = document.createElement('canvas'), r = srand(8), B = [], P = [], U = [], I = [], AT = []; cv.width = 4 * cw; cv.height = 3 * ch;
  const g = cv.getContext('2d'); for (let i = 0; i < 12; i++) { g.save(); g.translate(i % 4 * cw, Math.floor(i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); phoneFilm(g, clip, i, { w: cw, h: ch, u: (i + 1) / 12 }); g.restore(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  const fp = face.attributes.position, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = i - (cols - 1) / 2, l = j - (rows - 1) / 2, mid = !c && !l, a = c * dx / R, k = mid ? 0 : 1; e.set(0, -a + k * (r() - 0.5) * 0.16, k * (r() - 0.5) * 0.2, 'YXZ'); m.compose(V(R * Math.sin(a), l * dy + (c & 1 ? dy * 0.46 : 0), R - R * Math.cos(a) + k * (r() - 0.5) * 0.04), q.setFromEuler(e), V(1, 1, 1)); B.push(body.clone().applyMatrix4(m)); const n0 = P.length / 3; for (let n = 0; n < fp.count; n++) { v.set(fp.getX(n), fp.getY(n), d / 2 + 0.0022).applyMatrix4(m); P.push(v.x, v.y, v.z); U.push(fp.getX(n) / (w - 0.007) + 0.5, fp.getY(n) / (h - 0.007) + 0.5); } for (let n = 0; n < face.index.count; n++) I.push(n0 + face.index.getX(n)); AT.push(mid ? 0 : Math.floor(r() * 12)); }
  piece(G, merge(B), cs, { w: 0.0022, max: 11 }); const s = new THREE.BufferGeometry(), uv = new THREE.BufferAttribute(new Float32Array(U.length), 2); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); s.setAttribute('uv', uv); s.setIndex(I); const M = new THREE.Mesh(s, cel({ color: '#ffffff', map: t, flat: true, glow: 1 })); M.frustumCulled = false; G.add(M); let was = -1;
  return { group: G, play(time) { const f = Math.floor(time * fps); if (f === was) return this; was = f; AT.forEach((a, i) => { const c = (f + a) % 12, x = c % 4, y = Math.floor(c / 4); for (let n = 0; n < fp.count; n++) { const o = (i * fp.count + n) * 2; uv.array[o] = (x + U[o]) / 4; uv.array[o + 1] = 1 - (y + 1 - U[o + 1]) / 3; } }); uv.needsUpdate = true; return this; } };
}

export function makeMop() {
  const G = new THREE.Group(), r = srand(14), BL = ['#5E8FB8', '#35588E'];
  // the bucket on wheels with its wringer
  piece(G, lathe([[0, 0.05], [0.155, 0.05], [0.165, 0.07], [0.2, 0.33], [0.21, 0.335], [0.212, 0.35], [0.196, 0.352], [0.152, 0.075], [0, 0.07]], 44), BL, { w: 0.005, max: 14, side: D2 }); piece(G, new THREE.TorusGeometry(0.203, 0.007, 8, 40, Math.PI).rotateX(-0.35).translate(0, 0.335, 0), STEEL, { w: 0.003, max: 9 }); for (const a of [0.8, 2.4, 3.9, 5.5]) piece(G, merge([cyl(0.024, 0.024, 0.016, 0.03, 14).rotateZ(Math.PI / 2).translate(Math.cos(a) * 0.13, 0.024, Math.sin(a) * 0.13)]), IRON, { w: 0.003, max: 8 });
  const wt = new THREE.Mesh(new THREE.CircleGeometry(0.183, 34).rotateX(-Math.PI / 2).translate(0, 0.27, 0), cel({ color: '#9FD0E0', shade: '#5E8FB8', at: -0.2 })); G.add(wt);
  // the pole, upside down: the wet head is up, its strings hang like hair with a parting in the middle
  const S = new THREE.Group(); S.position.set(0, 0.075, 0); G.add(S); piece(S, cyl(0.0135, 0.0135, 0, 1.2, 14), ['#E0B070', '#8E6048'], { w: 0.0035, max: 11 }); piece(S, merge([box(0.2, 0.035, 0.05, [0, 1.21, 0]), cyl(0.024, 0.02, 1.14, 1.21, 14)]), ['#C8352E', '#6E1A2E'], { w: 0.0035, max: 11 });
  const L = [], put = (pts, w) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); L.push(new THREE.TubeGeometry(c, 16, w, 6)); L.push(sph(w * 1.05, pts[pts.length - 1], [1, 1.2, 1], 8)); }; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, q = 0.6 + 0.4 * r(), x = Math.cos(a), z = Math.sin(a), front = z > 0.35 && Math.abs(x) < 0.8, len = (front ? 0.2 + 0.24 * Math.abs(x) : 0.42) + 0.07 * r(), R = 0.105 * q; put([[x * 0.02, 1.235 + 0.012 * q, z * 0.02], [x * R * 0.75, 1.262 - 0.01 * q, z * R * 0.65], [x * R * 1.12, 1.2, z * R * 0.95], [x * R * (1.16 + 0.1 * r()), 1.2 - len * 0.55, z * R * 1.0], [x * R * (1.05 + 0.2 * r()), 1.2 - len, z * R * 0.98]], 0.0085); }
  piece(S, merge(L), ['#F2ECDC', '#A79AB6'], { w: 0.003, max: 9 }); const M = thing(G); M.pole = S; M.lean = (x = 0, z = 0) => { S.rotation.set(x * DEG, 0, z * DEG); return M; }; return M;
}

// the buzzer of number seven: a black tin box with a grille and two loose wires (hang: they come out below and hang down)
export function makeBuzzer({ hang = false } = {}) {
  const G = new THREE.Group(), K = 0.05; piece(G, extr(slab(0.13, 0.1, 0.012), 0.045, 0.003, 2, 8).translate(0, 0, 0.026), ['#4A4560', '#201C34'], { w: 0.003, max: 11 }); piece(G, lathe([[0.0, 0], [0.034, 0], [0.036, 0.006], [0.03, 0.01], [0, 0.012]], 30).rotateX(Math.PI / 2).translate(-0.02, 0, K), GOLD, { w: 0.0024, max: 9 }); for (let i = 0; i < 4; i++) piece(G, box(0.028, 0.006, 0.004, [0.036, -0.022 + i * 0.015, K + 0.002]), ['#1A1626', '#0E0B18'], { w: 0.001, max: 4 });
  for (const [s, c] of [[-1, ['#D8402F', '#7A1E2E']], [1, ['#F0C24A', '#8E6A3A']]]) { const y = hang ? -1 : 1, x = hang && s > 0 ? -0.3 : s, q = new THREE.CatmullRomCurve3([V(s * 0.02, y * 0.03, 0.01), V(x * 0.05, y * 0.075, -0.01), V(x * 0.02, y * 0.12, 0.02), V(x * 0.075, y * 0.155, 0.0)]); piece(G, new THREE.TubeGeometry(q, 24, 0.0036, 7), c, { w: 0.0016, max: 7 }); piece(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x * 0.075, y * 0.155, 0), V(x * 0.085, y * 0.166, 0.002), V(x * 0.093, y * 0.178, 0)]), 8, 0.0016, 6), ['#E8A858', '#9A5A3A'], { w: 0.001, max: 5 }); } return thing(G);
}

export function makeDriver() { const G = new THREE.Group(); piece(G, lathe([[0, -0.052], [0.013, -0.05], [0.0165, -0.03], [0.0125, 0.0], [0.0165, 0.03], [0.012, 0.046], [0.007, 0.052], [0, 0.052]], 20), ['#C8352E', '#6E1A2E'], { w: 0.0026, max: 9 }); piece(G, merge([cyl(0.0042, 0.0042, 0.05, 0.15, 10), box(0.011, 0.018, 0.0024, [0, 0.156, 0])]), STEEL, { w: 0.0018, max: 7 }); return thing(G); }

// where the buzzer of number seven was: a hole in the enamel, its paler outline, four holes of screws, two wires that end in nothing. Origin = the middle of the hole, it looks along +z
export function makeBuzzHole({ w = 0.15, h = 0.115 } = {}) {
  const G = new THREE.Group(), t = canvasTex(512, 400, g => { g.clearRect(0, 0, 512, 400); g.fillStyle = '#FFFBEC'; g.beginPath(); g.roundRect(40, 34, 432, 332, 30); g.fill(); g.strokeStyle = '#B79C86'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#1C1326'; g.beginPath(); g.roundRect(120, 96, 272, 208, 24); g.fill(); g.strokeStyle = '#38203A'; g.lineWidth = 12; g.stroke(); for (const [x, y] of [[82, 74], [430, 74], [82, 326], [430, 326]]) { g.fillStyle = '#38203A'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.strokeStyle = '#8E7A78'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 24, y + 18); g.lineTo(x - 8, y + 4); g.stroke(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cel({ color: '#ffffff', map: t, cut: 1, at: -0.1 })); G.add(m);
  for (const [s, c, e] of [[-1, ['#D8402F', '#7A1E2E'], [-0.052, -0.088, 0.046]], [1, ['#F0C24A', '#8E6A3A'], [0.03, -0.112, 0.04]]]) { const q = new THREE.CatmullRomCurve3([V(s * 0.012, 0.004, -0.02), V(s * 0.016, 0.006, 0.02), V(s * 0.03, -0.03, 0.05), V(...e)]), a = q.getPoint(1), d = q.getTangent(1); piece(G, new THREE.TubeGeometry(q, 26, 0.0042, 8), c, { w: 0.0018, max: 8 }); for (const k of [-0.4, 0, 0.4]) piece(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a.clone(), a.clone().addScaledVector(d, 0.009).add(V(k * 0.006, 0, 0)), a.clone().addScaledVector(d, 0.018).add(V(k * 0.02, 0, k * 0.01))]), 6, 0.0011, 5), ['#F0B060', '#9A5A3A'], { w: 0.0008, max: 4 }); }
  return thing(G);
}
