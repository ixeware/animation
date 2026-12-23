// The pictures that stand in somebody's eye: rendered once from the same people and places, cut to 400 x 560 and kept in assets/ (tools: see the end of this file).
//   node render.mjs --ep asleep --q part=reflect --stills 0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5 --dir reflect      then  python3 episodes/asleep/make_reflect.py
import { actors, V, D, aim, MV, EX, THEO, W, H, DEG } from './kit.js';
import { loadBones, skeletonOf, glass } from '../../engine/mk/bones.js';
import { makePhone } from '../../engine/mk/siege.js';
import { loadHuman } from '../../engine/mk/human.js';
import { refineHands } from '../../engine/mk/refine.js';

export default async K => {
  const VO = await K.place('void'), P = await K.place('laundry'), { L } = P, cam = K.cam, A = actors(K, P), AV = actors(K, VO), T = await K.cast('theo'), N = await K.cast('noon'), B = await K.cast('boxer'), at7 = L.dryer(7).at, base = { scene: K.worlds.void.scene, glow: null, vig: null, blur: 0 };
  const WIDE = { shut: 0, sleep: 0, drool: 0, eye: 1.12, eyeS: 0.8, lid: 0, big: 0.5, shine: 1, bags: 0.6, browIn: 0.44, browOut: 0.4, browY: 0.03, mouthW: 0.07, mouthO: 0.035, sweat: 1, gloom: 0.4 };
  const head = (dx, dy, dz, fov) => { const h = V(0, 0, 0).applyMatrix4(T.skull.matrixWorld); P.sun(h.x, h.y, h.z, 1.2); aim(cam, [h.x + dx, h.y + dy, h.z + dz, h.x, h.y - 0.03, h.z, fov, 0], [h.x + dx, h.y + dy, h.z + dz, h.x, h.y - 0.03, h.z, fov, 0], 0, { sway: 0 }); return { focus: dz, blur: 3, range: 0.4 }; };
  K.in('laundry');
  // Theo asleep on his feet, at night
  K.shot('sleep', 1, c => { P.light('dark', { key: [-0.35, 0.6, 0.75], lit: '#C9C3EE', shade: '#6C62AE' }); A.show(c, T, { x: 0, z: 1.0, yaw: 0 }, { ...MV.stand, head: [6, 0, 3] }, { ...THEO.asleep, drool: 0 }, { tone: -0.1 }); return head(0, 0.02, 1.32, 26); }, { sim: false });
  // number seven, standing still
  K.shot('seven', 1, c => { P.light('dark', { key: [0.3, 0.6, 0.75], lit: '#B9B2E2', shade: '#5A509E' }); L.dryer(7).set({ on: 0, open: 0 }); P.sun(at7.x, at7.y, at7.z, 2); aim(cam, [at7.x + 0.18, at7.y + 0.24, at7.z + 2.5, at7.x, at7.y + 0.24, at7.z, 31, 0], [at7.x + 0.18, at7.y + 0.24, at7.z + 2.5, at7.x, at7.y + 0.24, at7.z, 31, 0], 0, { sway: 0 }); void c; return { focus: 2.5, blur: 0 }; }, { sim: false });
  // Theo awake, and not ready for it
  K.shot('boy', 1, c => { P.light('dark', { key: [-0.35, 0.6, 0.75], lit: '#D6CFF6', shade: '#7268B4' }); A.show(c, T, { x: 0, z: 1.0, yaw: 0 }, { ...MV.stand, chest: [-4, 0, 0], head: [-3, 0, 2] }, WIDE, { tone: -0.1 }); return head(0, 0.0, 1.4, 26); }, { sim: false });
  // Noon bends over the counter
  K.shot('lean', 1, c => { P.light('day', { key: [-0.2, 0.7, -0.65], lit: '#E8DCEA', shade: '#8E7EB6' }); A.noon(c, N, { x: 0, z: 1.6, yaw: 180 }, { ...MV.stand, hip: [0, 0.8, -0.05], hipRot: [30, 0, 0], chest: [34, 0, 0], head: [-34, 0, 4], handL: [0.42, 0.9, 0.44], handR: [-0.42, 0.9, 0.44], palmL: [0, -1, 0], palmR: [0, -1, 0], curlL: 0.1, curlR: 0.1 }, { ...EX.smile, wide: 0.5, slit: 0, gaze: [0, -4] }, { k: 1.1, shade: '#8E80C0' }); L.jar.group.visible = false; const h = N.at('head'); P.sun(h.x, h.y - 0.2, h.z, 1.6); aim(cam, [h.x + 0.02, h.y - 0.08, h.z - 1.55, h.x, h.y + 0.09, h.z, 27, 0], [h.x + 0.02, h.y - 0.08, h.z - 1.55, h.x, h.y + 0.09, h.z, 27, 0], 0, { sway: 0 }); return { focus: 1.5, blur: 3, range: 0.6 }; }, { sim: false });
  // what a man who reads people sees: a rib, an elbow, a knee
  const SK = skeletonOf(B, await loadBones()), XR = glass(), ring = (g, x, y, r) => { D.pen(g, D.arc(x, y, r, r * 0.9, -1.1, 5.5), { w: 26, color: '#FF4A38', seed: 5, lo: 0.6 }); }, night = g => { const q = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 900); q.addColorStop(0, '#24427A'); q.addColorStop(1, '#0B1430'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  const bone = (name, pose, look, mark) => K.shot(name, 1, c => { AV.show(c, B, { x: 0, z: 0, yaw: 0 }, pose, EX.calm); B.root.visible = false; const p = look(); aim(cam, p, p, 0, { sway: 0 }); const m = K.px(mark()); return { ...base, bg: '#101C3C', overlay: g => { night(g); XR.draw(g, cam, [SK], { far: [cam.position.distanceTo(V(p[3], p[4], p[5])) + 0.05, cam.position.distanceTo(V(p[3], p[4], p[5])) + 0.5] }); ring(g, m[0], m[1], 190); } }; }, { w: 'void', sim: false });
  bone('rib', { ...MV.stand, handL: [0.5, 1.2, 0], handR: [-0.5, 1.2, 0] }, () => { const p = B.at('chest').add(V(0, 0.2, 0)); return [p.x + 0.4, p.y + 0.02, p.z + 0.8, p.x + 0.07, p.y, p.z, 28, 0]; }, () => B.at('chest').add(V(0.1, 0.17, 0.1)));
  bone('elbow', { ...MV.stand, handR: [-0.2, 1.34, 0.36], elbowR: [-1, -0.5, 0] }, () => { const p = B.at('faR'); return [p.x - 0.5, p.y + 0.1, p.z + 0.6, p.x + 0.02, p.y + 0.02, p.z, 28, 0]; }, () => B.at('faR'));
  bone('knee', { ...MV.stand, footL: [0.12, 0.071, 0.02] }, () => { const p = B.at('shL'); return [p.x + 0.36, p.y + 0.06, p.z + 0.72, p.x, p.y, p.z, 28, 0]; }, () => B.at('shL'));
  // a fist on its way, and the smile behind it
  const PS = await K.place('street'), AS = actors(K, PS), BR = await K.cast('brick');
  K.shot('fist', 1, c => { PS.light('day', { key: [-0.3, 0.7, 0.5] }); AS.show(c, BR, { x: 12.0, y: 0.16, z: 6, yaw: -90 }, { ...MV.stand, hip: [0, 0.81, 0], hipRot: [0, -20, 0], chest: [4, -22, 0], head: [6, 40, 4], handR: [-0.2, 1.44, 0.46], elbowR: [-1, -0.45, 0.1], palmR: [0.5, -0.4, 0.4], fingersR: [0.05, 0.6, 0.8], curlR: 1, shrugR: 12, handL: [0.27, 0.86, 0.03], curlL: 0.6, footL: [0.16, 0.071, 0.1], footR: [-0.15, 0.071, -0.13] }, { ...EX.smug, gaze: [0, -8] }); const h = BR.at('head'), f = BR.at('f21R'); PS.sun(h.x, h.y - 0.1, h.z, 1.3); const p = [h.x - 1.5, h.y - 0.06, 6.02, h.x, h.y + 0.11, (h.z + f.z) / 2, 31, 0]; aim(cam, p, p, 0, { sway: 0 }); return { focus: 1.4, blur: 3, range: 0.7 }; }, { w: 'street', sim: false });
  // two hands with a phone, seen by the one who films: once with a black and once with a white screen. What differs between the two is the window (assets/hands.png)
  refineHands(await loadHuman('c5'), 2); const FM = await K.cast('tourist'), PF = makePhone({ w: 0.0991, h: 0.158 }), VAR = [[0.1, -0.064, -0.048, -1, -0.15, 0, 0.93, 0.1]];
  for (const [name, col] of [['handsB', '#000000'], ['handsW', '#FFFFFF']]) K.shot(name, 1, c => {
    const v = VAR[0], Y = 1.62, S = V(0, Y, 0); K.M.light({ key: [0.25, 0.6, 0.75], lit: '#D9D0F2', shade: '#6A5EA6', rim: 0, fog: 0, bg: '#17122A' }); VO.on(PF); PF.draw(g => { g.fillStyle = col; g.fillRect(0, 0, 1080, 2160); }); PF.at(S.toArray(), { roll: 90, k: 1 });
    const hand = (n, x) => ({ [`hand${n}w`]: [x * v[0], Y + v[1], v[2]], [`palm${n}w`]: [x * v[3], 0, v[4]], [`fingers${n}w`]: [x * v[5], v[6], -0.25], [`elbow${n}w`]: [x, -0.9, 0.2], [`curl${n}`]: [v[7], 0.45, 0.45, 0.5, 0.5] }); AV.show(c, FM, { x: 0, z: 0.37, yaw: 180 }, { ...MV.stand, ...hand('L', -1), ...hand('R', 1) }, EX.calm); K.M.sun({ center: S.toArray(), size: 0.5 });
    const p = [0, Y, 0.22 + 0.0064, 0, Y, 0, 27.3, 0]; aim(cam, p, p, 0, { sway: 0 }); return { ...base, bg: '#17122A', focus: 0.3 };
  }, { w: 'void', sim: false });
  void DEG;
};
