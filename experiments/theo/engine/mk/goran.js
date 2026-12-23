// Goran, the strongman: two metres, a shaved head, a thick moustache, heavy brows, a scar through one of them, a ring in his ear;
// a crimson singlet, a champion's belt, cream trousers, boots, fists in bandages.
//   const G = await makeGoran();  scene.add(G.root);  G.pose({...});  G.F.set({ browDn: 1, ... });  G.apply()
import * as THREE from 'three';
import { Human, loadHuman } from './human.js';
import { cel, hull, hullMat, rgb, SHADOW_LAYER } from './cel.js';
import { Surf, Layer, curve2 } from './skin.js';
import { Face } from './face.js';
import { Hair } from './hair.js';
import { garment, trim, cut, refine, boneWeight, handInk, fistInk, shut, armInk, limb, limbLine, roundSec } from './body.js';
import { sneakers } from './theo.js';
import { taper } from './ink.js';
import { lerp, clamp, smooth, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), g3 = c => rgb(c).toArray().map(x => x.toFixed(5)).join(', '), f4 = x => x.toFixed(5);
export const GC = { skin: '#DDA077', shade: '#9C5F48', ink: '#26110F', line: '#8E4C38', cloth: '#A8232F', clothS: '#5F1530', gold: '#E9B44C', goldS: '#A36A3A', pants: '#ECE3D2', pantsS: '#A99DB6', belt: '#3A2A2C', beltS: '#221824', wrap: '#F2EADB', wrapS: '#ACA0B8', boot: '#6B4433', bootS: '#3F2832', hair: '#2A222C' };

export async function makeGoran(o = {}) {
  const C = { ...GC, ...(o.colors || {}) }, k = o.k ?? 1.1, asset = await loadHuman(o.asset || 'goran');
  const T = { k, C }, r0 = asset.byName, B = n => asset.bones[r0[n]].h.clone().multiplyScalar(k), sh = B('uaL'), el = B('faL'), u = el.clone().sub(sh).normalize(), hip = B('thL'), cl = B('clavL').y, ch = B('chest').y;
  // the singlet is painted on the skin: a scoop at the neck, straps, arm holes across the shoulders
  const ankY = B('footL').y, dye = `vec3 A = vec3( abs( R.x ), R.y, R.z ), au = vec3( ${[u.x, u.y, u.z].map(f4)} ), ad = A - vec3( ${[sh.x, sh.y, sh.z].map(f4)} ); float s0 = dot( ad, au ), pr = length( ( ad - au * s0 ) * vec3( 1.0, 1.0, 0.75 ) );
    float ga = max( - s0 - ${f4(0.066 * k)}, min( pr - ${f4(0.115 * k)}, ( 0.5 - F.x ) * 0.14 ) ), cy = ${f4(cl + 0.05 * k)}, ry = R.z > 0.0 ? ${f4(0.2 * k)} : ${f4(0.12 * k)}, rx = ${f4(0.128 * k)};
    float e = R.y > cy ? A.x - rx : ( length( vec2( R.x / rx, ( R.y - cy ) / ry ) ) - 1.0 ) * ${f4(0.11 * k)}, g = min( ga, e ); if ( R.y < ${f4(ankY + 0.2 * k)} ) g = -1.0;
    float in0 = stepAA( 0.0, g, 0.0 ), tr = in0 * ( 1.0 - stepAA( ${f4(0.012 * k)}, g, 0.0 ) );
    base = mix( base, vec3( ${g3(C.cloth)} ), in0 ); own = mix( own, vec3( ${g3(C.clothS)} ), in0 ); base = mix( base, vec3( ${g3(C.gold)} ), tr ); own = mix( own, vec3( ${g3(C.goldS)} ), tr );
    float ln = max( pen( g, 0.0032 ), pen( g - ${f4(0.012 * k)}, 0.002 ) ) * step( -0.5, g ); base = mix( base, vec3( ${g3(C.ink)} ), ln ); own = mix( own, vec3( ${g3(C.ink)} ), ln );`;
  const A = new Human(asset, { k, mats: { skin: { color: C.skin, shade: C.shade, dye, at: 0.08 } }, soften: { skin: 2 }, outline: { w: 0.0042, min: 1.4, max: 16, color: C.ink } });
  const r = A.rig, H = n => r.H[r.i[n]], FN = [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `f${f}${j}`)), wArm = boneWeight(A, ['ua', 'ua2', 'fa', 'fa2', 'hand', ...FN]), wTips = boneWeight(A, ['f12', 'f13', 'f22', 'f23', 'f32', 'f33', 'f42', 'f43', 'f52', 'f53']); Object.assign(T, { h: A, rig: r, root: A.root });
  { const a = A.meshes.skin.geometry.attributes.aF.array; for (let i = 0; i < wArm.length; i++) a[i * 2] = wArm[i]; }

  // ---- the face -------------------------------------------------------------------------------------------------------------------------
  const F = T.F = new Face(A, { ink: '#3B1812', dark: '#170C0F', iris: '#5E3A22', ring: '#1E0F0A', brow: { h: 2.35, arch: 0.8, tail: 0.55, y: 0.6, line: 1, color: C.hair }, lines: { fold: 0.9, frown: 1, fore: 2, cheek: 0.5 }, lid: { w: 2.1, wing: 1, low: 1.1, crease: 0 }, bags: 0.5, eyeGrow: 0.95, glint: 0.85, pupil: 1.25, nose: { side: 1, w: 1.25, shade: '#C48664' }, ...(o.face || {}) });
  const K = T.hair = new Hair(F, { color: C.hair, hi: '#6C6078', w: 0.0036 });
  K.stubble({ line: [[0, 47], [26, 46], [46, 35], [58, 16], [70, -2], [80, -6], [88, 4], [98, 13], [114, 6], [130, -13], [180, -25]], color: '#B07E66', shade: '#7B4C48', w: 1.1 });
  K.moustache({ w: 1.72, h: 12.5, t: 9, drop: 17, curl: 6, y: 4, ...(o.moustache || {}) }); K.done();
  // a scar through his left brow down to the cheek; a ring in the ear
  { const L = F.L, S = F.S, L2 = new Layer(A, 'skin', { surf: S, ink: { w: 0.001 * k, min: 0.7, max: 40, fade: 0.8 } }), mm = 0.001 * k, ex = F.eye.L.c.x, ey = F.eye.L.c.y, q = curve2([[ex + 13 * mm, ey + 34 * mm], [ex + 8 * mm, ey + 18 * mm], [ex + 10 * mm, ey + 2 * mm], [ex + 5 * mm, ey - 20 * mm], [ex + 1 * mm, ey - 34 * mm]], 16).map(p => S.front(p[0], p[1])); L2.line(q, { w: 3.4, color: '#F0C3A6', press: taper(0.3, 0.4, 0.1), pull: 0.002 }); L2.line(q, { w: 0.9, color: '#8A3F36', press: taper(0.2, 0.3, 0.2), pull: 0.003 }); for (const u of [0.18, 0.36, 0.62, 0.8]) { const p = q[Math.round(u * 16)]; if (!p) continue; const a = S.front(p.p.x - 4.5 * mm, p.p.y - 1.5 * mm), b = S.front(p.p.x + 4.5 * mm, p.p.y + 1.5 * mm); L2.line([a, p, b], { w: 0.8, color: '#8A3F36', press: taper(0.3, 0.3, 0.2), pull: 0.003 }); }
    // pen on neck, collar bones, chest
    L2.done(); }
  { const S = F.S, ey = F.L.ey, z = H('head').z + 0.004 * k; let q = S.left(ey - 30 * 0.001 * k, z); for (let dz = -0.02; dz < 0.03 && !(q && q.p.x > 0.07 * k); dz += 0.004) q = S.left(ey - 30 * 0.001 * k, z + dz * k); if (q) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.0105 * k, 0.0021 * k, 10, 26), cel({ color: C.gold, shade: C.goldS })); m.position.copy(q.p).add(V(0.001 * k, -0.013 * k, 0)).sub(H('head')); m.rotation.y = 0.5; hull(m, { w: 0.0018, min: 1.1, max: 8, color: C.ink }); m.frustumCulled = false; A.attach('head', m); } }

  // ---- trousers, belt, boots ------------------------------------------------------------------------------------------------------------
  const ank = H('footL').y, wst = hip.y + 0.06 * k, legT = p => clamp((hip.y - p.y) / (hip.y - ank));
  const pants = garment(A, { name: 'pants', keep: (v, p) => p.y < wst && p.y > ank + 0.012 * k && wArm[v] < 0.3, smooth: 16, soften: 3, off: (v, p) => k * lerp(0.014, 0.034, Math.sin(Math.PI * Math.min(1, legT(p) * 0.6 + 0.12))), mat: { color: C.pants, shade: C.pantsS, at: 0.08 } });
  trim(A, pants, (c, l) => (Math.abs(c.x) < 0.05 ? 1 : 0) + c.y, { name: 'belt', sec: roundSec(-0.05 * k, 0.035 * k, -0.006 * k, 0.02 * k), mat: cel({ color: C.belt, shade: C.beltS, at: 0.05, dye: `float e = max( pen( F.y - 0.1, 0.02 ), pen( F.y - 0.4, 0.02 ) ); base *= 1.0 - 0.0 * e;` }), soft: 14, even: 8 });
  { // the champion's plate
    const g = new THREE.Group(), pl = (x, w, h, d = 0.014) => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = 1 + 0.07 * Math.cos(a * 8); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w * rr, Math.sin(a) * h * rr); } const e = new THREE.ExtrudeGeometry(s, { depth: d * k, bevelEnabled: true, bevelThickness: 0.004 * k, bevelSize: 0.004 * k, bevelSegments: 2, curveSegments: 4 }), m = new THREE.Mesh(e, cel({ color: C.gold, shade: C.goldS, at: 0.2 })); m.position.x = x; m.layers.enable(SHADOW_LAYER); m.frustumCulled = false; hull(m, { w: 0.004, min: 1.4, max: 14, color: C.ink, smooth: true }); return m; };
    const main = pl(0, 0.078 * k, 0.062 * k), in1 = new THREE.Mesh(new THREE.TorusGeometry(0.05 * k, 0.003 * k, 6, 40).scale(1, 0.78, 1), cel({ color: '#8A5426', flat: true })), st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI * 2, q = (i % 2 ? 0.013 : 0.031) * k; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const star = new THREE.Mesh(new THREE.ShapeGeometry(st), cel({ color: '#A8232F', flat: true })); in1.position.z = star.position.z = 0.0195 * k; main.add(in1, star); g.add(main);
    const fz = A.meshes.pants.geometry; let zf = -1; { const P = fz.userData.rest; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.02 * k && Math.abs(P[i + 1] - wst) < 0.03 * k) zf = Math.max(zf, P[i + 2]); } g.position.set(0, wst - 0.006 * k, zf + 0.012 * k).sub(H('hips')); A.attach('hips', g); T.plate = g; }
  sneakers(A, { C: { ...C, shoe: C.boot, shade: C.bootS, trim: C.gold }, k, color: C.boot, sole: '#2B2026', soleS: '#1A131C' });

  // ---- bandages: a spiral round the wrist and the palm ----------------------------------------------------------------------------------------
  const ax = S => { const e = H('fa' + S), w = H('hand' + S), t = H('f31' + S); return { e, L: e.distanceTo(w), u: w.clone().sub(e).normalize(), v: V(0, 0, 1) }; }, AX = { L: ax('L'), R: ax('R') }; for (const S of ['L', 'R']) { const a = AX[S]; a.v.addScaledVector(a.u, -a.v.dot(a.u)).normalize(); a.w = V().crossVectors(a.u, a.v); }
  const fld = p => { const a = AX[p.x > 0 ? 'L' : 'R'], d = p.clone().sub(a.e), t = d.dot(a.u); return [t / k, Math.atan2(d.dot(a.w), d.dot(a.v))]; }, w0 = AX.L.L * 0.52;
  garment(A, { name: 'wraps', keep: (v, p) => { const a = AX[p.x > 0 ? 'L' : 'R']; return wArm[v] > 0.9 && p.clone().sub(a.e).dot(a.u) > w0 && wTips[v] < 0.35; }, off: 0.0042 * k, smooth: 2, edge: 10, soften: 3, stiff: 0.9, inset: 0.006, field: (v, p) => fld(p), mat: { color: C.wrap, shade: C.wrapS, at: 0.06, dye: `vec3 k0 = vec3( 0.42, 0.33, 0.42 ); float a = F.y / 6.28318; float q = fract( F.x / 0.03 + a ), l = 0.0; float d = ( abs( q - 0.5 ) - 0.5 ) * 0.03; l = 1.0 - smoothstep( 0.0009, 0.0009 + fwidth( F.x ) * 1.1, abs( d ) ); base = mix( base, k0, l * 0.85 ); own = mix( own, k0 * 0.7, l * 0.85 ); float q2 = fract( F.x / 0.03 + a + 0.16 ); base = mix( base, base * vec3( 0.9, 0.87, 0.9 ), step( q2, 0.16 ) );` } });
  refine(A, { name: 'fingers', keep: (v, p) => wTips[v] > 0.02 || (wArm[v] > 0.9 && p.clone().sub(AX[p.x > 0 ? 'L' : 'R'].e).dot(AX[p.x > 0 ? 'L' : 'R'].u) > w0 + 0.01), levels: 1, mat: cel({ color: C.skin, shade: C.shade, at: 0.08 }) });

  // ---- pen ------------------------------------------------------------------------------------------------------------------------------------
  const sf = T.surf = new Surf(A, 'skin', (i, P) => P[i * 3 + 1] < cl + 0.12 * k), Lb = new Layer(A, 'skin', { surf: sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }), dk = '#5A2720';
  for (const S of ['L', 'R']) armInk(Lb, sf, A, S, { ink: C.line, dark: dk, w: 1.5, fore: 1, upper: 1, veins: 1 });
  const fr = (pts, w, c = dk, p = taper(0.25, 0.5, 0.06)) => Lb.line(curve2(pts, 14).map(q => sf.front(q[0], q[1])), { w, color: c, press: p, soft: 2 }), bk = (pts, w, c = dk) => Lb.line(curve2(pts, 14).map(q => sf.back(q[0], q[1])), { w, color: c, press: taper(0.25, 0.5, 0.06), soft: 2 });
  for (const s of [-1, 1]) { const x = v => s * v * k; fr([[x(0.012), cl + 0.012 * k], [x(0.07), cl + 0.004 * k], [x(0.14), cl + 0.026 * k]], 4.5); fr([[x(0.012), cl + 0.02 * k], [x(0.03), cl + 0.06 * k], [x(0.05), cl + 0.1 * k]], 3.4, C.line); const yp = lerp(ch, cl, 0.12);
    fr([[x(0.17), yp + 0.03 * k], [x(0.1), yp - 0.008 * k], [x(0.012), yp + 0.012 * k]], 5, '#3E0C1E'); fr([[x(0.004), yp + 0.11 * k], [x(0.005), yp + 0.05 * k], [x(0.004), yp]], 3, C.line);
    for (let i = 0; i < 3; i++) { const y = yp - (0.07 + i * 0.062) * k; fr([[x(0.07), y + 0.012 * k], [x(0.035), y], [x(0.006), y + 0.004 * k]], 3.6, '#3E0C1E'); }
    bk([[x(0.03), cl - 0.02 * k], [x(0.09), cl - 0.07 * k], [x(0.1), cl - 0.15 * k]], 4); bk([[x(0.012), cl - 0.06 * k], [x(0.01), cl - 0.2 * k], [x(0.012), cl - 0.34 * k]], 4, '#3E0C1E');
    for (let i = 0; i < 7; i++) { const a = [0.018 + (i % 3) * 0.02, 0.035 + Math.floor(i / 2) * 0.022]; fr([[x(a[0]), cl - a[1] * k - 0.03 * k], [x(a[0] + 0.006), cl - a[1] * k - 0.045 * k], [x(a[0] + 0.004), cl - a[1] * k - 0.058 * k]], 1.7, C.hair, taper(0.2, 0.7, 0.1)); } }
  Lb.done();
  const S2 = new Surf(A, 'fingers'), Lh = new Layer(A, 'fingers', { surf: S2, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }); for (const S of ['L', 'R']) handInk(Lh, S2, A, S, { ink: C.line, dark: C.ink, w: 1.3, tendon: 0, palm: 1, knuckle: 1 }); Lh.done();
  const S3 = new Surf(A, 'wraps'); T.gap = {}; for (const S of ['L', 'R']) { const b = new Layer(A, 'wraps', { surf: S3, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }); fistInk(b, S3, A, S, { ink: '#3A2A3E', w: 1.25, side: 0 }).done(); T.gap[S] = b; }
  { const Pn = new Surf(A, 'pants'), Lp = new Layer(A, 'pants', { surf: Pn, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }), x = 0.001 * k, kn = H('shL').y, tx = H('thL').x, c1 = '#7F6F93', c2 = '#B7A9BC'; for (const s of [-1, 1]) for (const back of [false, true]) { const f = (pts, w, c = c1) => Lp.line(curve2(pts, 14).map(q => (back ? Pn.back(q[0], q[1]) : Pn.front(q[0], q[1]))), { w, color: c, press: taper(0.12, 0.7, 0.05), soft: 2 }), X = s * tx;
      f([[s * 8 * x, hip.y - 60 * x], [s * 46 * x, hip.y - 40 * x], [s * 104 * x, hip.y - 16 * x]], 8); f([[s * 12 * x, hip.y - 92 * x], [s * 54 * x, hip.y - 90 * x], [s * 96 * x, hip.y - 66 * x]], 6, c2); f([[X + s * 66 * x, kn + 34 * x], [X + s * 24 * x, kn + 12 * x], [X - s * 18 * x, kn + 14 * x]], 7); f([[X - s * 62 * x, kn - 10 * x], [X - s * 22 * x, kn - 28 * x], [X + s * 18 * x, kn - 22 * x]], 7); f([[X + s * 10 * x, kn + 180 * x], [X + s * 16 * x, kn + 100 * x], [X + s * 6 * x, kn + 40 * x]], 5, c2); f([[X + s * 56 * x, ank + 100 * x], [X + s * 18 * x, ank + 78 * x], [X - s * 20 * x, ank + 84 * x]], 7); f([[X - s * 50 * x, ank + 150 * x], [X - s * 14 * x, ank + 126 * x], [X + s * 16 * x, ank + 132 * x]], 5, c2); } Lp.done(); }

  // the outer line of the whole figure
  const wide = { w: o.wide ?? 0.0095, min: 2.4, max: 36, color: C.ink, push: 0.3 }, wm = hullMat({ ...wide, smooth: true, wattr: true }), wp = hullMat(wide); T.wide = [wm, wp];
  for (const n of Object.keys(A.meshes)) { const m = A.meshes[n]; if (m.geometry.attributes.aSN) hull(m, { mat: wm }); }
  A.root.traverse(m => { if (m.isMesh && !m.userData.hull && m.layers.isEnabled(SHADOW_LAYER) && !Object.values(A.meshes).includes(m) && (m.userData.shoe || !m.geometry.attributes.aW)) (T.extra ||= []).push(m); }); for (const m of T.extra || []) hull(m, { mat: m.userData.shoe ? wm : wp });
  Object.assign(T, { pose(P) { r.solve(P); for (const S of ['L', 'R']) T.gap[S].visible = shut(P['curl' + S]); return T; }, apply() { A.apply(); return T; }, at: (n, v) => A.at(n, v) });
  return T;
}
