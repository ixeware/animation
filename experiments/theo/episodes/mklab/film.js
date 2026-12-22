// Lab of the drawn look (engine/mk): bodies, faces, hands, sets, effects, one per second.
//   node render.mjs --ep mklab --stills 0,1,2 --q set=wear
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { cel, hull, part, rgb, LIGHT, SHADOW_LAYER } from '../../engine/mk/cel.js';
import { Human, loadHuman } from '../../engine/mk/human.js';
import { Face } from '../../engine/mk/face.js';
import { Hair } from '../../engine/mk/hair.js';
import { makeTheo, THEO } from '../../engine/mk/theo.js';
import { makeGoran } from '../../engine/mk/goran.js';
import { makeCrowd, makeExtra, FOLK, FEEL, pose as seatPose } from '../../engine/mk/crowd.js';
import { makeHall } from '../../engine/mk/hall.js';
import { makeFx, makeCrater } from '../../engine/mk/fx.js';
import * as D from '../../engine/mk/draw2d.js';
import { makeTown } from '../../engine/mk/town.js';
import { look, project } from '../../engine/stage.js';
import { W, H, clamp } from '../../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function build(S, timing, q) {
  const M = mkStage(S), set = q.get('set') || 'wear', sets = {}, num = (k, d) => (q.has(k) ? +q.get(k) : d), vec = (k, d) => (q.has(k) ? q.get(k).split(';').map(Number) : d);

  sets.wear = async () => {
    const scene = new THREE.Scene(), names = (q.get('names') || 'lab_m1;lab_m2;lab_m3;lab_m4;lab_m5;lab_m6;lab_m7;lab_m8;lab_m9;lab_m0;lab_m10;lab_f1;lab_f2;lab_f3;lab_f4;lab_f5;lab_f6;lab_f7').split(';');
    const ground = part(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), cel({ color: '#C9B8A6' })); scene.add(ground);
    const men = []; for (const n of names) { const A = new Human(await loadHuman(n, q.get('dir') || 'build/lab_assets/'), { mats: { skin: { color: '#E8B894', shade: '#B4837E' }, outfit: { color: '#8FA6C4' }, shoes: { color: '#6A4B3E' } } }); scene.add(A.root); men.push(A); }
    M.light({ key: vec('key', [0.5, 0.75, 0.55]), shade: '#9F8FC4', fog: { color: '#C9D6EA', from: 20, len: 60, k: 0.8 }, bg: '#C9D6EA' }); M.sun({ center: [0, 1, 0], size: 3 });
    return t => {
      const i = Math.floor(t) % men.length; men.forEach((m, j) => { m.root.visible = j === i; }); const m = men[i], yaw = num('yaw', 25);
      m.root.rotation.y = yaw * Math.PI / 180; if (q.get('pose') === 'rest') m.rig.rest0().fk(); else m.pose({ hip: [0, m.rig.dim.stand, 0], handL: [0.36, 0.86, 0.06], handR: [-0.36, 0.86, 0.06], footL: [0.11, m.rig.dim.ankle, 0.02], footR: [-0.11, m.rig.dim.ankle, 0], footRotL: [0, 10, 0], footRotR: [0, -10, 0] }); m.apply();
      const c = vec('cam', [0, 1.1, 5.2, 0, 0.92, 0, 24]); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]);
      return { scene, near: 0.1 };
    };
  };

  sets.head = async () => {      // bare heads close up: names x yaws
    const scene = new THREE.Scene(), names = (q.get('names') || 'lab_m0;lab_f4').split(';'), yaws = (q.get('yaws') || '0;35;88').split(';').map(Number), men = [];
    for (const n of names) { const A = new Human(await loadHuman(n, q.get('dir') || 'build/lab_assets/'), { mats: { skin: { color: '#E8B08A', shade: '#A96B4E' }, outfit: { color: '#8FA6C4' } }, soften: { skin: num('soft', 0) }, outline: { w: 0.004, min: 2, max: 9, color: '#3A1A12' } }); scene.add(A.root); men.push(A); }
    M.light({ key: vec('key', [0.5, 0.55, 0.65]), shade: '#9F8FC4', bg: '#C9D6EA' }); M.sun({ center: [0, 1.6, 0], size: 0.6 });
    return t => { const k = Math.floor(t), i = Math.floor(k / yaws.length) % men.length, yw = yaws[k % yaws.length]; men.forEach((m, j) => { m.root.visible = j === i; }); const m = men[i]; m.root.rotation.y = yw * Math.PI / 180; m.rig.rest0().fk(); m.apply(); const h = m.rig.dim, y = m.rig.T[m.rig.i.head].y; look(S.camera, V(0, y - 0.06, 1.7), V(0, y - 0.09, 0), num('fov', 12)); return { scene, near: 0.1 }; };
  };

  // faces close up: people x views, expression by --q e=name
  const EX = { calm: {}, rage: { browDn: 1, slit: 0.35, sneer: 0.8, teeth: 0.8, grim: 0.4, flare: 1 }, shock: { browUp: 1, wide: 1, open: 0.9 }, smile: { smile: 0.8, slit: 0.2, browUp: 0.2 }, shout: { browDn: 0.8, open: 1, sneer: 0.5, wide: 0.3 }, fear: { browIn: 1, wide: 0.8, open: 0.35, grim: 0.4 }, grin: { smile: 1, teeth: 0.7, browDn: 0.5, slit: 0.3 }, shut: { blink: 1 }, fury: { browDn: 2, browOut: 0.7, slit: 0.15, sneer: 1, teeth: 1, grim: 0.7, flare: 1.2 }, roar: { browDn: 2.2, browOut: 0.8, wide: 0.6, open: 1.1, sneer: 1, flare: 1.4 }, stun: { browUp: 1.8, browIn: 0.6, wide: 1.5, open: 0.55, iris: 0.62, pupil: 0.8 }, smug: { browUpL: 1.2, browDnR: 1, slit: 0.3, smile: 0.7 }, dread: { browIn: 1.8, browUp: 0.5, wide: 1.4, open: 0.35, grim: 0.8, iris: 0.55, pupil: 0.7 } };
  const HL = [[0, 33], [34, 32], [50, 24], [58, 8], [72, 2], [80, -14], [88, -12], [92, 12], [112, 14], [128, -14], [180, -30]];
  const HAIR = {
    face_a: F => new Hair(F, { color: '#33303C', hi: '#5A566A' }).flatTop({ line: HL, h: 0.03 }),
    face_b: F => { const K = new Hair(F, { color: '#23202C', hi: '#6A6478' }), P = []; for (let i = 0; i < 9; i++) P.push({ at: [i < 5 ? 0 : 180, i < 5 ? 38 + i * 13 : 90 - (i - 4) * 14], out: 0.012, r: [0.017, 0.03, 0.013], taper: 0.55, lean: [-18, 0, (i % 2 ? 9 : -9)] }); K.petals(P); return K; },
    face_c: F => { const K = new Hair(F, { color: '#2A2230', hi: '#6B5F78' }); K.cap({ line: [[0, 42], [20, 40], [44, 26], [60, 10], [74, -4], [88, 2], [96, 10], [112, 6], [126, -20], [180, -36]], t: (az, el, v) => 0.011 + 0.006 * Math.sin(Math.PI * v), ticks: 34 }); K.petals([{ at: [180, 62], out: 0.026, r: [0.034, 0.03, 0.034], seg: [18, 12] }]); return K; },
    face_d: F => { const K = new Hair(F, { color: '#E4E0DC', shade: '#A9A5BE', ink: '#2A2028', hi: '#B9B3C4' }); K.cap({ line: [[0, 60], [30, 56], [52, 30], [62, 6], [78, -12], [88, -8], [94, 12], [112, 12], [128, -16], [180, -30]], t: 0.007 }); K.moustache({ w: 1.25, h: 8, t: 6 }); K.beard({ t: 7, chin: 10, low: 6 }); return K; },
  };
  sets.face = async () => {
    const scene = new THREE.Scene(), names = (q.get('names') || 'face_a;face_b;face_c;face_d').split(';'), yaws = (q.get('yaws') || '0;35;80').split(';').map(Number), men = [], es = (q.get('e') || 'calm').split(';');
    const SP = { face_a: { skin: ['#E3AC84', '#A9704F'], brow: { h: 1.5, arch: 0.9, tail: 0.6 }, iris: '#5A3A26', lines: { fold: 0.8, frown: 0.7 }, lid: { w: 1 } }, face_b: { skin: ['#A8674A', '#7A4433'], brow: { h: 0.62, tail: 0.4 }, iris: '#4B2E22', ink: '#2A110C' }, face_c: { skin: ['#F0C6A2', '#C48E77'], brow: { h: 0.5, tail: 0.3, arch: 1.2, line: 0 }, iris: '#3E2A20', lid: { w: 1.25, lash: 3 }, mouth: { lips: '#C96F69', tick: 0.5 }, nose: { side: 0, wings: 0.7 }, irisSize: 1.12 }, face_d: { skin: ['#EBC2A4', '#B98673'], brow: { h: 1.3, color: '#D8D3CE', line: 0.8 }, iris: '#6A8296', lines: { fold: 1, fore: 3, frown: 1, cheek: 0.9 }, bags: 1, crow: 1 } };
    for (const n of names) { const s = SP[n] || SP.face_a, A = new Human(await loadHuman(n, q.get('dir') || 'build/lab_assets/'), { mats: { skin: { color: s.skin[0], shade: s.skin[1] }, outfit: { color: '#8FA6C4' } }, soften: { skin: num('soft', 2) }, outline: { w: 0.0032, min: 1.6, max: 14, color: s.ink || '#2A120E' } }); scene.add(A.root); A.F = new Face(A, s); if (q.get('hair') !== '0') { const K = HAIR[n](A.F); (K.done ? K : A.F.lastHair || K).done?.(); } men.push(A); }
    M.light({ key: vec('key', [0.5, 0.55, 0.65]), shade: '#9F8FC4', bg: q.has('bg') ? '#' + q.get('bg') : '#D9C2A0' }); M.sun({ center: [0, 1.6, 0], size: 0.6 });
    return t => { const kk = Math.floor(t), i = Math.floor(kk / yaws.length) % men.length, yw = yaws[kk % yaws.length], ei = es[Math.floor(kk / (yaws.length * men.length)) % es.length]; men.forEach((m, j) => { m.root.visible = j === i; }); const m = men[i]; m.root.rotation.y = yw * Math.PI / 180; m.F.set({ ...EX[ei], gaze: vec('gaze', [0, 0]) }); m.rig.rest0().fk(); m.apply(); const y = m.F.eye.L.c.y; look(S.camera, V(num('cx', 0), y + num('cy', -0.02), 1.7), V(num('cx', 0), y + num('cy', -0.02), 0), num('fov', 10)); return { scene, near: 0.1 }; };
  };

  // Theo: whole figure and close-ups; --q set=theo,cams=x;y;z;tx;ty;tz;fov|...
  sets.theo = async () => {
    const scene = new THREE.Scene(), T = await makeTheo(); scene.add(T.root); scene.add(part(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), cel({ color: '#D8C3A0' })));
    M.light({ key: vec('key', [0.45, 0.75, 0.6]), shade: '#9F8FC4', fog: { color: '#E9DCC4', from: 20, len: 60, k: 0.8 }, bg: q.has('bg') ? '#' + q.get('bg') : '#E9DCC4' }); M.sun({ center: [0, 1, 0], size: 2.5 });
    const d = T.rig.dim, POSES = {
      rest: null, pocket: { hip: [0, d.stand - 0.004, 0], hipRot: [-2, 0, 0], chest: [-4, 0, 0], head: [2, 0, 0], handL: [0.156, 0.812, 0.062], handR: [-0.156, 0.812, 0.062], elbowL: [0.9, -0.1, -0.9], elbowR: [-0.9, -0.1, -0.9], palmL: [-1, 0, -0.4], palmR: [1, 0, -0.4], fingersL: [-0.34, -1, 0.12], fingersR: [0.34, -1, 0.12], curlL: 0.35, curlR: 0.35, footL: [0.13, d.ankle, 0.03], footR: [-0.13, d.ankle, -0.01], footRotL: [0, 16, 0], footRotR: [0, -16, 0], shrugL: 6, shrugR: 6 },
      stand: { hip: [0, d.stand, 0], handL: [0.3, 0.8, 0.05], handR: [-0.3, 0.8, 0.05], footL: [0.1, d.ankle, 0.02], footR: [-0.1, d.ankle, 0], footRotL: [0, 14, 0], footRotR: [0, -14, 0], curlL: 0.35, curlR: 0.35 },
      guard: { hip: [0, d.stand - 0.12, 0], hipRot: [6, 25, 0], chest: [10, 20, 0], head: [-4, -18, 0], handL: [0.16, 1.28, 0.42], handR: [-0.14, 1.2, 0.28], elbowL: [0.5, -1, 0], elbowR: [-0.5, -1, 0], palmL: [-1, 0, -0.2], palmR: [1, 0, -0.2], fingersL: [-0.2, 0.3, 1], fingersR: [0.2, 0.3, 1], curlL: 1, curlR: 1, footL: [0.16, d.ankle, 0.34], footR: [-0.18, d.ankle, -0.3], footRotL: [0, 15, 0], footRotR: [0, -40, 0] },
      open: { hip: [0, d.stand, 0], handL: [0.12, 1.3, 0.46], handR: [-0.3, 0.8, 0.05], elbowL: [0.7, -1, 0], palmL: [0, 0.1, 1], fingersL: [-0.1, 1, 0.1], curlL: [0, 0.05, 0, 0.05, 0.1], spreadL: 1, footL: [0.1, d.ankle, 0.02], footR: [-0.1, d.ankle, 0] },
      fist: { hip: [0, d.stand, 0], handL: [0.1, 1.3, 0.46], handR: [-0.3, 0.8, 0.05], elbowL: [0.7, -1, 0], palmL: [0, -1, -0.1], fingersL: [0, 0.05, 1], curlL: 1, curlR: 1, footL: [0.1, d.ankle, 0.02], footR: [-0.1, d.ankle, 0] },
      back: { hip: [0, d.stand, 0], handL: [0.12, 1.3, 0.46], handR: [-0.3, 0.8, 0.05], elbowL: [0.7, -1, 0], palmL: [0, -0.1, -1], fingersL: [-0.1, 1, 0.1], curlL: [0, 0.05, 0, 0.05, 0.1], spreadL: 0.4, footL: [0.1, d.ankle, 0.02], footR: [-0.1, d.ankle, 0] } };
    const cams = (q.get('cams') || '0;1.15;5;0;0.92;0;24').split('|').map(c => c.split(';').map(Number)), yaws = (q.get('yaws') || '20').split(';').map(Number), ps = (q.get('p') || 'stand').split(';'), es = (q.get('e') || 'neutral').split(';');
    return t => { const i = Math.floor(t), c = cams[i % cams.length], yw = yaws[Math.floor(i / cams.length) % yaws.length], pn = ps[Math.floor(i / cams.length / yaws.length) % ps.length]; T.root.rotation.y = yw * Math.PI / 180; const P = POSES[pn], th = q.has('ths') ? q.get('ths').split('|').map(x => x.split(';').map(Number)) : null; T.pocket(pn === 'pocket' ? 1 : 0); if (q.has('dent')) { const D = vec('dent'); T.dent(D.slice(0, 3), D[3], D[4] ?? 0.9); } if (P) T.pose(th ? { ...P, thumbL: th[Math.floor(i / cams.length) % th.length] } : P); else T.rig.rest0().fk(); T.face(THEO[es[i % es.length]]).apply(t); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.05 }; };
  };

  sets.goran = async () => {
    const scene = new THREE.Scene(), T = await makeGoran(); scene.add(T.root); scene.add(part(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), cel({ color: '#D8C3A0' })));
    M.light({ key: vec('key', [0.45, 0.75, 0.6]), shade: '#9F8FC4', fog: { color: '#E9DCC4', from: 20, len: 60, k: 0.8 }, bg: q.has('bg') ? '#' + q.get('bg') : '#E9DCC4' }); M.sun({ center: [0, 1.2, 0], size: num('sun', 2.5) });
    const d = T.rig.dim, POSES = {
      stand: { hip: [0, d.stand, 0], handL: [0.46, 0.92, 0.08], handR: [-0.46, 0.92, 0.08], footL: [0.18, d.ankle, 0.02], footR: [-0.18, d.ankle, 0], footRotL: [0, 18, 0], footRotR: [0, -18, 0], curlL: 0.6, curlR: 0.6 },
      fist: { hip: [0, d.stand, 0], handL: [0.14, 1.62, 0.62], handR: [-0.46, 0.92, 0.08], elbowL: [0.7, -1, 0], palmL: [0, -1, -0.1], fingersL: [0, 0.05, 1], curlL: 1, curlR: 1, footL: [0.18, d.ankle, 0.02], footR: [-0.18, d.ankle, 0] },
      cross: { hip: [0, d.stand, 0], handL: [-0.17, 1.42, 0.3], handR: [0.17, 1.36, 0.33], elbowL: [0.9, -0.5, 0.2], elbowR: [-0.9, -0.5, 0.2], palmL: [0, 0.2, -1], palmR: [0, 0.2, -1], fingersL: [-1, 0.2, 0], fingersR: [1, 0.2, 0], curlL: 0.3, curlR: 0.3, footL: [0.22, d.ankle, 0.02], footR: [-0.22, d.ankle, 0], footRotL: [0, 20, 0], footRotR: [0, -20, 0] } };
    const cams = (q.get('cams') || '0;1.3;5.6;0;1.05;0;24').split('|').map(c => c.split(';').map(Number)), yaws = (q.get('yaws') || '20').split(';').map(Number), ps = (q.get('p') || 'stand').split(';'), es = (q.get('e') || 'calm').split(';');
    return t => { const i = Math.floor(t), c = cams[i % cams.length], yw = yaws[Math.floor(i / cams.length) % yaws.length], pn = ps[Math.floor(i / cams.length / yaws.length) % ps.length]; T.root.rotation.y = yw * Math.PI / 180; T.pose(POSES[pn]); T.F.set({ ...(es[i % es.length].includes(':') ? Object.fromEntries(es[i % es.length].split('~').map(x => x.split(':')).map(([a, b]) => [a, Number(b)])) : EX[es[i % es.length]]), gaze: vec('gaze', [0, 0]) }); T.apply(); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.05 }; };
  };

  sets.crowd = async () => {      // everybody in a row, frozen; p, e: pose and face
    const scene = new THREE.Scene(), C = await makeCrowd({ who: (q.get('names') || Object.keys(FOLK).join(';')).split(';') }); scene.add(C.group); scene.add(part(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), cel({ color: '#D8C3A0' })));
    const ps = (q.get('p') || 'sit').split(';'), es = (q.get('e') || 'calm').split(';'), n = C.who.length, rows = num('rows', 1); ps.forEach((p, i) => C.seat(p + i, Array.from({ length: n * rows }, (_, j) => ({ x: ((j % n) - (n - 1) / 2) * 0.62, y: Math.floor(j / n) * 0.4, z: -Math.floor(j / n) * 0.9, yaw: num('yaw', 0), who: j + Math.floor(j / n) * 3, pose: p, feel: es[i % es.length], r: ((j * 7) % 5) / 4 }))));
    M.light({ key: vec('key', [0.45, 0.75, 0.6]), shade: '#9F8FC4', fog: { color: '#E9DCC4', from: 20, len: 60, k: 0.8 }, bg: '#E9DCC4' }); M.sun({ center: [0, 0.8, -1], size: 4 });
    const c = vec('cam', [0, 1.3, 7.5, 0, 0.85, 0, 26]); return t => { const i = Math.floor(t) % ps.length; C.show(ps[i] + i); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.05 }; };
  };

  sets.hall = async () => {
    const scene = new THREE.Scene(), H = makeHall(); scene.add(H.group); let T = null, G = null, C = null; if (q.get('people') !== '0') { T = await makeTheo(); G = await makeGoran(); scene.add(T.root, G.root); C = await makeCrowd({}); scene.add(C.group); C.seat('calm', [...H.seats('back', { sd: 3, pose: (a, k) => (a < 0.5 ? ['sit', 'calm'] : a < 0.8 ? ['arms', 'stern'] : ['lean', 'amused']) }), ...H.seats('left', { sd: 5, pose: a => (a < 0.6 ? ['sit', 'calm'] : ['arms', 'stern']) }), ...H.seats('right', { sd: 6, pose: a => (a < 0.6 ? ['sit', 'calm'] : ['arms', 'stern']) })]); }
    globalThis.LAB = { T, G }; M.light({ key: vec('key', [-0.5, 0.75, 0.55]), shade: '#A492C6', fog: { color: '#F3E2BC', from: 9, len: 40, k: 0.55 }, bg: '#F3E2BC' }); M.sun({ center: [0, 1, -2], size: 9 });
    const cams = (q.get('cams') || '0;1.5;5.4;0;1.35;0;42').split('|').map(c => c.split(';').map(Number));
    return t => { const i = Math.floor(t), c = cams[i % cams.length]; if (T) { const d = T.rig.dim, e = G.rig.dim; T.root.position.set(-1.1, 0, 0); T.root.rotation.y = 60 * Math.PI / 180; T.pose({ hip: [0, d.stand, 0], head: [0, 0, 0], handL: [0.3, 0.8, 0.05], handR: [-0.3, 0.8, 0.05], footL: [0.1, d.ankle, 0.02], footR: [-0.1, d.ankle, 0], footRotL: [0, 14, 0], footRotR: [0, -14, 0], curlL: 0.35, curlR: 0.35 }); T.face(THEO.deadpan).apply(t);
        G.root.position.set(1.0, 0, 0.1); G.root.rotation.y = -65 * Math.PI / 180; G.pose({ hip: [0, e.stand - 0.1, 0], hipRot: [4, 20, 0], chest: [10, 16, 0], head: [-6, -14, 0], handL: [0.24, 1.62, 0.52], handR: [-0.2, 1.5, 0.36], elbowL: [0.6, -1, 0], elbowR: [-0.6, -1, 0], palmL: [-1, 0, -0.2], palmR: [1, 0, -0.2], fingersL: [-0.2, 0.3, 1], fingersR: [0.2, 0.3, 1], curlL: 1, curlR: 1, footL: [0.24, e.ankle, 0.36], footR: [-0.26, e.ankle, -0.3], footRotL: [0, 15, 0], footRotR: [0, -40, 0] }); G.F.set(EX.rage); G.apply(); C.show('calm'); }
      const md = (q.get('mode') || '0').split(';').map(Number)[Math.floor(i / cams.length) % (q.get('mode') || '0').split(';').length]; LIGHT.uMode.value.x = md; H.update(t); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.1, focus: c[7] || 5, blur: c[8] ?? 0, range: 0.1, glow: md ? null : [0.35, 0.9], vig: md ? null : [0.22, '#3A1E30'], bg: md === 1 ? '#FBF8F0' : md === 2 ? '#0E0A16' : undefined }; };
  };

  sets.fx = async () => {      // effects at a few moments: k = what, dt = seconds since the burst
    const scene = new THREE.Scene(), X = makeFx({ cam: S.camera }), Cr = makeCrater({ r: 0.9 }); scene.add(X.group, Cr); scene.add(part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), cel({ color: '#DDBE8E' })));
    M.light({ key: vec('key', [-0.5, 0.75, 0.55]), shade: '#A492C6', fog: { color: '#F3E2BC', from: 9, len: 40, k: 0.55 }, bg: '#F3E2BC' }); M.sun({ center: [0, 0, 0], size: 5 });
    const cams = (q.get('cams') || '0;1.5;6;0;0.8;0;40').split('|').map(c => c.split(';').map(Number)), ks = (q.get('k') || 'taupe;cream;pieces;air').split(';'), dts = (q.get('dt') || '0.12;0.4;1').split(';').map(Number);
    return t => { const i = Math.floor(t), k = ks[Math.floor(i / dts.length) % ks.length], dt = dts[i % dts.length], c = cams[i % cams.length]; X.begin(); Cr.userData.set(k === 'pieces' ? clamp(dt * 6) : 0); LIGHT.uMode.value.x = k === 'manga' ? 1 : k === 'night' ? 2 : 0;
      if (k === 'taupe') { X.dust(dt, { at: [0, 0.1, 0], n: 16, r: 0.42, speed: 5, pal: 'taupe', lobes: 8, life: 2.4, seed: 4, flat: 0.3, up: 0.5 }).shards(dt, { kind: 'rock', at: [0, 0.2, 0], n: 22, size: [0.05, 0.22], speed: [1, 5], up: [2, 6] }); }
      if (k === 'cream' || k === 'manga' || k === 'night') { X.dust(dt, { at: [0, 0.15, 0], n: 20, r: 0.36, speed: 6, pal: 'cream', lobes: 8, life: 2.2, seed: 7, flat: 0.75 }).ring(dt, { at: [0, 0.06, 0], r1: 5, time: 0.9 }).shards(dt, { kind: 'splinter', n: 40, size: [0.08, 0.34], speed: [2, 8], up: [1, 6] }).shards(dt, { kind: 'board', n: 9, size: [0.3, 0.7], speed: [1, 4], up: [2, 6], spin: 5, seed: 5 }); }
      if (k === 'pieces') { X.shards(dt, { kind: 'board', n: 8, size: [0.3, 0.7], speed: [1, 3], up: [2, 5], spin: 5 }).shards(dt, { kind: 'timber', at: [-2, 1, 0], n: 7, size: [0.3, 0.9], speed: [0.5, 2], up: [1, 4], spin: 5, seed: 2 }).shards(dt, { kind: 'glass', at: [2, 1.6, 0], n: 30, size: [0.06, 0.24], speed: [0.5, 3], up: [0, 3], seed: 8 }); }
      if (k === 'air') { X.streaks({ at: [0, 1.2, 0], dir: [1, 0, -0.1], n: 60, t: dt, r: [0.2, 1.6], len: [0.8, 3.2], w: [0.006, 0.03] }).shards(dt + 0.2, { kind: 'paper', at: [-2, 1, 0], n: 16, size: [0.12, 0.26], dir: [1, 0.2, 0], speed: [2, 6], up: [1, 3], g: 2, floor: null, spin: 6 }).motes({ at: [0, 1, 0], box: [6, 2.4, 3], t: dt, n: 90, size: 0.02 }).ring(dt, { at: [0, 1.2, -0.5], normal: [0.2, 0, 1], r1: 1.8, time: 1.2, width: 0.2 }); }
      X.end(); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.1, bg: k === 'manga' ? '#FBF8F0' : k === 'night' ? '#0E0A16' : undefined }; };
  };

  sets.town = async () => {
    const scene = new THREE.Scene(), T = makeTown(); scene.add(T.group); M.light({ key: vec('key', [-0.5, 0.75, 0.45]), shade: '#9A8CC8', fog: { color: '#CFE0F2', from: 40, len: 260, k: 0.75 }, bg: '#CFE0F2' }); M.sun({ center: [0, 0, num('sz', 30)], size: num('sun', 60) });
    const cams = (q.get('cams') || '6;1.4;13;-0.5;3.4;0;50').split('|').map(c => c.split(';').map(Number)), op = (q.get('open') || '0').split(';').map(Number);
    return t => { const i = Math.floor(t), c = cams[i % cams.length]; T.update(0, { open: op[i % op.length], breach: num('breach', 1) }); look(S.camera, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return { scene, near: 0.3, far: 700, glow: [0.35, 0.92] }; };
  };
  sets.d2 = async () => {      // the drawn layer alone
    const scene = new THREE.Scene(); return t => { const i = Math.floor(t), f = Math.round(t * 30); return { scene, near: 0.1, bg: '#8FA6C4', overlay: g => {
      if (i === 0) D.eyeMacro(g, f, { open: 0.66 }); if (i === 1) D.eyeMacro(g, f, { open: 0.8, ring: 1, glow: 0.5 });
      if (i === 2) { g.fillStyle = '#FBF8F0'; g.fillRect(0, 0, W, H); D.wedges(g, W / 2, H / 2, { seed: 3 }); D.brushText(g, '9,000', W / 2, H / 2, 420, { rot: -0.05 }); }
      if (i === 3) { D.paperBg(g); D.card(g, { name: 'GORAN', sub: 'bends train rails for fun' }); D.measure(g, [1200, 900], [1200, 200], '2.2 m', { side: -1, off: 130 }); D.pen(g, D.arc(700, 420, 200, 160, 0, 6.2), { w: 12 }); }
      if (i === 4) { g.fillStyle = '#120C1C'; g.fillRect(0, 0, W, H); D.glint(g, W / 2, H / 2, 420); D.rays(g, W / 2, H / 2, { seed: 4 }); }
      if (i === 5) { D.dryBrush(g, W / 2, 300, 1500, 160, { seed: 2 }); D.star(g, 700, 700, 220, { lw: 16, seed: 4 }); D.dreadFrame(g, 1); } } }; };
  };

  if (q.get('dbg')) globalThis.o_dbg = true;
  const run = await sets[set]();
  return { duration: timing.duration, shots: [], cues: [], frame: t => { const p = run(t); M.use(p.scene); return { post: p, overlay: p.overlay }; } };
}
