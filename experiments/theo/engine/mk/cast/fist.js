// Noon's fist as a frightened man sees it: the same hand, ten times over, with every crease and the old scar.
//   const F = await makeFist({ k: 9 });  F.at([x, y, z], { dir: [0, -1, 0], back: [0, 0, 1] })   the place of its knuckles, where it goes, where its back looks
import * as THREE from 'three';
import { Human, loadHuman } from '../human.js';
import { cut, refine, boneWeight, handInk, fistInk, armInk, limbLine, garment, trim, roundSec } from '../body.js';
import { Surf, Layer } from '../skin.js';
import { taper } from '../ink.js';
import { NC } from './noon.js';
import { DEG, lerp } from '../../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export async function makeFist({ k = 9, side = 'R', C: c0 = {} } = {}) {
  const C = { ...NC, ...c0 }, A = new Human(await loadHuman('noon'), { k, mats: { skin: { color: C.skin, shade: C.shade, at: 0.18 } }, soften: { skin: 2 }, outline: { w: 0.0034 * k, min: 2.4, max: 26, color: C.ink } }), r = A.rig, H = n => r.H[r.i[n]], S = side, FN = [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `f${f}${j}${S}`)), w = boneWeight(A, ['ua2' + S, 'fa' + S, 'fa2' + S, 'hand' + S, ...FN]); cut(A, v => w[v] < 0.5); refine(A, { name: 'fist', levels: 1, soften: 2 });
  const sf = new Surf(A, 'fist'), L = new Layer(A, 'fist', { surf: sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }), pn = r.rest['pn' + S].clone(), back = pn.clone().negate(), J = n => H(n + S), drop = (p, h = 0.05) => sf.ray(p.clone().addScaledVector(back, h * k), pn);
  handInk(L, sf, A, S, { ink: C.line, dark: C.dark, w: 1.1, nail: 0.8, tendon: 1.4 }); fistInk(L, sf, A, S, { ink: '#4A2028', w: 1.25, valley: 1.3 }); armInk(L, sf, A, S, { ink: C.line, dark: C.dark, w: 1.3, veins: 1.2 });
  // creases that run up from between the knuckles, veins, the scar: a cross with small stitches
  const uv = (u, v) => { const a = J('f21').clone().lerp(J('f51'), u), b = J('hand').clone(); return a.lerp(b, v); }, ln = (P, wd, color, press = taper(0.15, 0.6, 0.05)) => L.line(P.map(([u, v]) => drop(uv(u, v))), { w: wd, color, press, soft: 1 });
  for (const [P, wd] of [[[[0.17, 0.02], [0.2, 0.2], [0.17, 0.42]], 2.6], [[[0.34, 0], [0.38, 0.26], [0.36, 0.5]], 3], [[[0.5, 0.05], [0.52, 0.24], [0.49, 0.38]], 2.2], [[[0.66, 0], [0.63, 0.24], [0.66, 0.46]], 3], [[[0.83, 0.03], [0.8, 0.2], [0.82, 0.36]], 2.4], [[[0.08, 0.1], [0.05, 0.28], [0.1, 0.5]], 2], [[[0.93, 0.12], [0.97, 0.3], [0.9, 0.5]], 2.2]]) ln(P, wd * 1.1, '#7A4238'); for (const [P, wd] of [[[[0.3, 0.3], [0.42, 0.5], [0.36, 0.8], [0.44, 1]], 2.4], [[[0.72, 0.36], [0.62, 0.6], [0.7, 0.86]], 2.2]]) ln(P, wd, C.line, taper(0.3, 0.4, 0.2));
  { const sc = '#F6D3BC', sd = '#8A4A44'; for (const [a, b] of [[[0.2, 0.18], [0.74, 0.62]], [[0.66, 0.2], [0.34, 0.6]]]) { const P = [0, 0.25, 0.5, 0.75, 1].map(t => [lerp(a[0], b[0], t) + 0.02 * Math.sin(t * 9), lerp(a[1], b[1], t)]); ln(P, 6.4, sd, taper(0.25, 0.25, 0.1)); ln(P, 3.8, sc, taper(0.25, 0.25, 0.1)); for (let i = 1; i < 5; i++) { const t = i / 5, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), n = [b[1] - a[1], -(b[0] - a[0])]; ln([[x - n[0] * 0.09, y - n[1] * 0.09], [x + n[0] * 0.09, y + n[1] * 0.09]], 1.6, sd, taper(0.3, 0.3, 0.3)); } } }
  L.done(); const F = { h: A, rig: r, root: A.root, k, side: S }; F.len = J('hand').distanceTo(J('f31')) + 0.014 * k; const s = S === 'L' ? 1 : -1;
  // the arm above it: straight along the blow, a little bent at the elbow
  F.at = (p, { dir = [0, -1, 0], back: bk = [0, 0, 1], arm = [0.25, 1, -0.1], curl = 1 } = {}) => { const d = V(...dir).normalize(), P = p.isVector3 ? p : V(...p), wr = P.clone().addScaledVector(d, -F.len), a = V(...arm).normalize(), reach = r.dim.ua + r.dim.fa, sh = wr.clone().addScaledVector(a, reach * 0.93); A.root.position.set(0, 0, 0); A.root.rotation.set(0, 0, 0); A.root.updateMatrixWorld(true); const hp = r.dim.stand, off = sh.clone().sub(V(s * r.dim.shoulderX, r.dim.shoulderY, 0)); A.root.position.copy(off); A.root.updateMatrixWorld(true); const lp = A.root.worldToLocal(wr.clone()); r.solve({ hip: [0, hp, 0], ['hand' + S]: lp.toArray(), ['fingers' + S]: d.toArray(), ['palm' + S]: V(...bk).negate().toArray(), ['elbow' + S]: [s, 0.2, -0.4], ['curl' + S]: curl, footL: [0.1 * k, r.dim.ankle, 0], footR: [-0.1 * k, r.dim.ankle, 0] }); A.apply(); return F; };
  return F;
}
