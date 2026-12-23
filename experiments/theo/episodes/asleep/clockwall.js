// Chapter IV: the wall goes on, and on it hangs a clock two metres in radius. Round it a card for every one of the three hundred, at the hour where it ended for him; two strips of red tape across each.
//   const CW = makeClockWall(PR, CARD, ROMAN);   CARD: [{ h, x, y, k, rot, o }] in centimetres from the middle of the clock (y down), k the portrait, o 0..1 the order in which they come
//   CW.set(t, { hand, dim, slot })   t: seconds since the first card; hand: turn of the minute hand (rad); dim 0..1: all but those of the eleventh hour go into the dark; slot 0..1: the empty place at twelve
import * as THREE from 'three';
import { piece, merge, box, lathe, GOLD } from '../../engine/mk/gear.js';
import { cel, hull, SHADOW_LAYER } from '../../engine/mk/cel.js';
import { canvasTex } from '../../engine/mk/tex.js';
import { mat, builder } from '../../engine/mk/build.js';
import { clamp, lerp, srand } from '../../engine/util.js';

const INK = '#2A1A3A', U = 0.01, fall = (s, k) => Math.exp(-Math.max(0, s) * k);
export function makeClockWall(PR, CARD, ROMAN) {
  const G = new THREE.Group(), O = { group: G }, B = builder(G, { line: '#1C1220', lw: 0.006 }), r = srand(31);
  B.box(80, 52, 0.06, 4, 2, -0.06, mat('#7C5160', '#4A2E4C'), { e: 0 }); for (let i = -54; i <= 64; i++) B.box(0.026, 52, 0.02, i * 0.68, 2, -0.022, mat('#4A2C40', '#2E1C34'), { e: 0 }); B.done();
  // the clock: a brass ring, a face of enamel, two iron hands
  piece(G, lathe([[1.9, 0.02], [2.05, 0.02], [2.13, 0.08], [2.13, 0.17], [2.06, 0.24], [1.97, 0.24], [1.9, 0.18]], 120).rotateX(Math.PI / 2), GOLD, { w: 0.022, max: 9, side: THREE.DoubleSide });
  const face = canvasTex(1536, 1536, g => { const R = 768; g.fillStyle = '#F7EBCB'; g.fillRect(0, 0, 1536, 1536); g.translate(R, R); g.strokeStyle = g.fillStyle = INK; g.lineCap = 'butt'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, R * 0.955, 0, 7); g.stroke(); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.lineWidth = i % 5 ? 8 : 20; g.beginPath(); g.moveTo(Math.sin(a) * R * 0.93, -Math.cos(a) * R * 0.93); g.lineTo(Math.sin(a) * R * (i % 5 ? 0.89 : 0.845), -Math.cos(a) * R * (i % 5 ? 0.89 : 0.845)); g.stroke(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '184px Anton'; for (let h = 1; h <= 12; h++) { const a = h * Math.PI / 6; g.fillText(ROMAN[h], Math.sin(a) * R * 0.69, -Math.cos(a) * R * 0.69 + 10); } });
  const F = new THREE.Mesh(new THREE.CircleGeometry(1.93, 120).translate(0, 0, 0.16), cel({ color: '#ffffff', shade: null, at: -0.1, map: face })); G.add(F);
  const hands = [[0.74, 0.1, 0.2], [1.24, 0.066, 0.225]].map(([l, w, z]) => { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-w * 0.42, -0.2); s.lineTo(w * 0.42, -0.2); s.lineTo(w * 0.62, l * 0.78); s.lineTo(0, l); s.lineTo(-w * 0.62, l * 0.78); s.closePath(); piece(g, new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), ['#3A2A4E', '#1E1430'], { w: 0.008, max: 6 }); g.position.z = z; G.add(g); return g; }); piece(G, new THREE.CylinderGeometry(0.1, 0.11, 0.07, 32).rotateX(Math.PI / 2).translate(0, 0, 0.235), GOLD, { w: 0.008, max: 6 });
  // three hundred cards: one instanced mesh for each of the 24 portraits, one for the tape
  const g0 = new THREE.BoxGeometry(0.46, 0.58, 0.012), kinds = new Map(); CARD.forEach((q, i) => { (kinds.get(q.k) || kinds.set(q.k, []).get(q.k)).push(i); });
  const inst = (geo, m, n, w) => { const o = new THREE.InstancedMesh(geo, m, n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.frustumCulled = false; o.layers.enable(SHADOW_LAYER); hull(o, { w, min: 1.1, max: 6, color: '#1C1026', smooth: true }); G.add(o); return o; };
  const sets = [...kinds].map(([k, L]) => ({ L, m: inst(g0, cel({ color: '#ffffff', shade: null, at: -0.1, map: canvasTex(144, 180, g => g.drawImage(PR.small(k, 144, 180), 0, 0)) }), L.length, 0.008) }));
  const tape = inst(merge([-1, 1].map(s => box(0.062, 0.66, 0.008, [0, 0, 0.004 * s]).rotateZ(s * 0.66))), cel({ color: '#DB3A30', shade: '#8E2038', at: -0.1 }), CARD.length, 0.006);
  const tilt = CARD.map(() => [(r() - 0.5) * 0.16, (r() - 0.5) * 0.2, 0.022 + 0.03 * r()]);
  // chalk round the place where nobody hangs yet
  const chalk = new THREE.Group(); G.add(chalk); { const L = [], w = 0.5, h = 0.62, d = 0.075, step = 0.125; for (const s of [-1, 1]) { for (let x = -w / 2 + d / 2; x <= w / 2 - d / 4; x += (w - d) / 4) L.push(box(d, 0.022, 0.006, [x, s * h / 2, 0])); for (let y = -h / 2 + step; y <= h / 2 - step * 0.9; y += (h - 2 * step) / 3) L.push(box(0.022, d, 0.006, [s * w / 2, y, 0])); } piece(chalk, merge(L), ['#FFF3DC', '#D9C2C6'], { w: 0.004, max: 4 }); chalk.position.set(0, 2.52, 0.004); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0), T = new THREE.Matrix4();
  const place = (i, s) => { const q = CARD[i], [a, b, z] = tilt[i], k = fall(s, 15); return M.compose(P.set(q.x * U, -q.y * U, z + 1.1 * k), Q.setFromEuler(E.set(a - 0.9 * k, b + 0.5 * k, -q.rot)), S.setScalar(1 + 0.25 * k)); };
  O.set = (t, { hand = 0, dim = 0, slot = 0 } = {}) => {
    hands[0].rotation.z = 0.02; hands[1].rotation.z = -hand; chalk.visible = slot > 0; chalk.scale.setScalar(clamp(slot) * (1 + 0.12 * Math.sin(Math.PI * clamp(slot)))); const col = (o, j, i) => { const k = CARD[i].h === 11 ? 1 : lerp(1, 0.42, dim), g = CARD[i].h === 11 ? 1 : lerp(1, 0.32, dim); o.instanceColor.setXYZ(j, k, g, k); };
    for (const { L, m } of sets) { L.forEach((i, j) => { const s = t - CARD[i].o * 0.7; m.setMatrixAt(j, s < 0 ? none : place(i, s)); col(m, j, i); }); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    CARD.forEach((q, i) => { const s = t - q.o * 0.7 - 0.07; if (s < 0) tape.setMatrixAt(i, none); else { const k = fall(s, 20); place(i, s + 0.07); T.makeTranslation(0, 0, 0.014 + 0.5 * k).scale(S.setScalar(1 + 0.7 * k)); tape.setMatrixAt(i, M.multiply(T)); } col(tape, i, i); }); tape.instanceMatrix.needsUpdate = tape.instanceColor.needsUpdate = true; return O;
  };
  // where the two of the eleventh hour hang, and the empty place
  const L = CARD.filter(q => q.h === 11); O.eleven = new THREE.Vector3(L.reduce((s, q) => s + q.x, 0) / L.length * U, -L.reduce((s, q) => s + q.y, 0) / L.length * U, 0.04); O.twelve = new THREE.Vector3(0, 2.52, 0.02); return O.set(-1);
}
