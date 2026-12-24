// What all chapters of episode 3 share: figures in a place, stairs, somebody on somebody's arm, a count, small hands on small things.
//   const { show, hug, stairs } = actors(K, P);   show(c, T, { x, z, yaw }, pose, face, { wind, tone })
import { paintNote } from '../../engine/mk/notes.js';
import { clasp, nip } from '../../engine/mk/gear.js';
import * as THREE from 'three';
import * as D from '../../engine/mk/draw2d.js';
import { put, act, aim, num, plus, mixP, ring, decay, ez, alive } from '../../engine/mk/act.js';
import { MV, EX, fit, lay, mir } from '../../engine/mk/moves.js';
import { THEO } from '../../engine/mk/theo.js';
import { SIM } from '../../engine/mk/soft.js';
import { W, H, FPS, clamp, lerp, smooth as smooth0, DEG, srand, noise1, overshoot } from '../../engine/util.js';

export const smooth = x => smooth0(clamp(x)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export { THREE, D, put, act, aim, num, plus, mixP, ring, decay, ez, alive, MV, EX, fit, lay, mir, THEO, SIM, W, H, FPS, clamp, lerp, DEG, srand, noise1, overshoot };
// a smooth line through all points (for the pen)
export const spl = (P, n = 7, closed = false) => { const at = i => (closed ? P[(i + P.length) % P.length] : P[clamp(i, 0, P.length - 1)]), out = [], m = closed ? P.length : P.length - 1; for (let i = 0; i < m; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } out.push(closed ? out[0].slice() : P[P.length - 1].slice()); return out; };
// a picture from assets/ on a canvas, for what stands in somebody's eye (reflect.js makes them): await pic('eye_boy', ['#8A82C8', 0.5]) darkens it with a colour
export const pic = (name, tint = null) => new Promise(ok => { const m = new Image(), q = document.createElement('canvas'), g = q.getContext('2d'); q.width = 400; q.height = 560; m.onload = () => { g.drawImage(m, 0, 0, 400, 560); if (tint) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = tint[1]; g.fillStyle = tint[0]; g.fillRect(0, 0, 400, 560); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } ok(q); }; m.onerror = () => { console.error('no picture ' + name); ok(q); }; m.src = new URL(`./assets/${name}.jpg`, import.meta.url).href; });
export const dirOf = yaw => [Math.sin(yaw * DEG), Math.cos(yaw * DEG)];

export function actors(K, P) {
  const A = {};
  // a figure: where it stands, its pose (in Theo's measures), its face. Theo sleeps unless told otherwise
  A.dress = (c, T, face = {}, o = {}) => { if (T.litOwn) { T.lightFrom(null); T.litOwn = 0; } if (T.isTheo) { T.tone(o.tone ?? -0.34); T.face({ ...THEO.asleep, drool: 0, ...face }).apply(c.t, o); } else { T.F?.set({ gaze: [0, 0], ...face }); T.apply(c.t, o); } return T; };
  A.show = (c, T, at, pose, face = {}, o = {}) => { P.on(T); put(T, at, fit(T)(pose)); return A.dress(c, T, face, o); };
  A.flat = (c, T, at, pose = MV.lieB, face = {}, o = {}) => { P.on(T); lay(T, at, pose); return A.dress(c, T, face, o); };
  // a child on somebody's arm, chest to chest, its head over the left shoulder: at = where the grown-up stands. The child is set against her waist by the measures of both bodies: its knees at her
  // sides, one hand of hers under it, one on its back, its arms round her neck. Nothing passes through anything (tools/touch.mjs)
  A.hug = (c, J, B, at, { legs = {}, sway = 0, face = {}, kid = {}, look = 0, o = {}, turn = 58, nod = 0, kidPose = {}, pose = {}, H = {} } = {}) => {
    const s = Math.sin(c.t * 1.7) * sway, u = { ...HUG, ...H, ...(globalThis.HUGX || {}) }, base = { ...MV.stand, hipRot: [-5, 0, 2 * s], chest: [-9, 0, 2 * s], ...legs, ...pose, head: [u.jh[0], look + u.jh[1], u.jh[2]] };
    P.on(J); put(J, at, fit(J)(base)); const q = J.root.quaternion.clone(), W = (p, d) => p.clone().add(V(...d).applyQuaternion(q)), D = d => V(...d).applyQuaternion(q).toArray(), k = B.root.scale.y, st = (B.h || B).rig.dim.stand * k, w = J.at('spine1'), hp = W(w, u.hip), nk = J.at('neck');
    const kp = { ...MV.stand, hipRot: u.lean, chest: u.chest, head: [u.head[0] + nod, turn * 0.55, u.head[1] + nod * 0.4], handRw: W(nk, u.kR).toArray(), handLw: W(nk, u.kL).toArray(), elbowRw: D([1, 0.35, 0.4]), elbowLw: D([-1, 0.1, 0.5]), palmRw: D([-0.6, -0.8, 0]), palmLw: D([0.7, -0.5, 0.3]), fingersRw: D([-0.9, 0.1, -0.3]), fingersLw: D([0.75, 0.1, -0.6]), curlL: 0.35, curlR: 0.35, footRw: W(w, u.fL).toArray(), footLw: W(w, u.fR).toArray(), kneeRw: D([1, 0.25, -0.2]), kneeLw: D([-1, 0.25, -0.2]), footRotL: [46, 8, 0], footRotR: [46, -8, 0], ...kidPose };
    P.on(B); put(B, { x: hp.x, y: hp.y - st, z: hp.z, yaw: (at.yaw || 0) + 180 + (u.yaw || 0), roll: u.roll }, { ...fit(B)(kp), hip: [0, st / k, 0] }); A.dress(c, B, kid, o);
    const hb = B.at('hips'), bk = B.at('spine1'); A.show(c, J, at, { ...base, handLw: W(hb, u.jL).toArray(), handRw: W(bk, u.jR).toArray(), elbowLw: D([0.9, -0.8, -0.35]), elbowRw: D([-1, -0.7, 0.1]), palmLw: D([-0.1, 1, 0.05]), palmRw: D([0.25, 0, -1]), fingersLw: D([-0.75, 0.05, 0.62]), fingersRw: D([0.95, 0.25, 0.1]), curlL: 0.3, curlR: 0.16, thumbL: null, ...pose, head: base.head }, face, o); return base; };
  const HUG = { hip: [0.14, 0.01, 0.3], lean: [4, 0, 0], chest: [-4, 0, 0], head: [10, 20], roll: -3, kR: [0.08, 0.005, -0.16], kL: [-0.115, 0.05, -0.07], fL: [0.208, -0.193, -0.033], fR: [-0.268, -0.155, -0.01], jL: [0.05, -0.115, 0.015], jR: [-0.02, 0.05, 0.13], jh: [4, 0, -8] };
  // the same at her left side: her face stays free for a camera in front of them
  A.SIDE = { hip: [0.24, 0, 0.22], lean: [8, 0, 0], chest: [0, 0, 0], head: [-6.5, 4], roll: -3, yaw: 40, kR: [0.03, 0, -0.12], kL: [-0.09, 0.07, -0.02], fL: [0.24, -0.2, -0.04], fR: [-0.05, -0.193, 0.2], jL: [0.05, -0.115, 0.03], jR: [0, 0.01, 0.08], jh: [6, 0, -5.5] };
  // walking on stairs: L.stair(i) gives the treads (0 the lowest), s runs from step to step (falling: down). Feet on treads in turn, hips over them
  A.stairs = (L, T, s, { down = true, pose = {}, lift = 0.09, yaw = null } = {}) => {
    const q = down ? -s : s, foot = p => { const f = (q - p) / 2, n = Math.floor(f), u = f - n, i0 = n * 2 + p, i1 = i0 + 2, a = L.stair(clamp(down ? -i0 : i0, 0, 16)), b = L.stair(clamp(down ? -i1 : i1, 0, 16)), k = smooth((u - 0.45) / 0.55), P0 = V(...(a.toArray ? a.toArray() : a)).lerp(V(...(b.toArray ? b.toArray() : b)), k); P0.y += lift * Math.sin(k * Math.PI); return { p: P0, r: k > 0 && k < 1 ? (down ? 18 : 8) : 0 }; }, F0 = foot(0), F1 = foot(1), a = L.stair(0), b = L.stair(16), dz = (b.z ?? b[2]) - (a.z ?? a[2]), y = yaw ?? ((dz < 0) === down ? 0 : 180), hx = (F0.p.x + F1.p.x) / 2, hz = (F0.p.z + F1.p.z) / 2, hy = Math.min(F0.p.y, F1.p.y), hi = Math.max(F0.p.y, F1.p.y), an = (T.h || T).rig.dim.ankle, sx = Math.cos(y * DEG) * 0.07;
    return { at: { x: hx, y: lerp(hy, hi, 0.34), z: hz, yaw: y }, legs: { hip: [0, 0.8, 0], footLw: [F0.p.x + sx, F0.p.y + an, F0.p.z], footRw: [F1.p.x - sx, F1.p.y + an, F1.p.z], footRotL: [F0.r, 6, 0], footRotR: [F1.r, -6, 0] }, get pose() { return { ...MV.stand, ...this.legs, ...pose }; } }; };
  // a fist that closes exactly round a place in the world: the wrist is moved until the middle of the grip lies on p. palmRw and fingersRw must be in the pose
  A.grab = (T, at, pose, S, p, out = 0.024) => { const h = p.clone(), n = 'hand' + S + 'w', k = (T.h || T).k * T.root.scale.y, pn = V(...pose['palm' + S + 'w']).normalize(); for (let i = 0; i < 4; i++) { put(T, at, fit(T)({ ...pose, [n]: h.toArray() })); if (i === 3) break; const g = T.at('hand' + S).clone().lerp(T.at('f31' + S), 0.9).addScaledVector(pn, out * k); h.add(p.clone().sub(g)); } return T; };
  // a body in the air: at is the place of its middle, it turns round it (yaw, pitch, roll)
  A.air = (c, T, at, pose, face = {}, o = {}) => { P.on(T); const Q = fit(T)(pose), hy = (Q.hip ? Q.hip[1] : (T.h || T).rig.dim.stand) * T.root.scale.y, q = new THREE.Quaternion().setFromEuler(new THREE.Euler((at.pitch || 0) * DEG, (at.yaw || 0) * DEG, (at.roll || 0) * DEG, 'YXZ')), d = V(0, hy, 0).applyQuaternion(q); put(T, { ...at, x: at.x - d.x, y: at.y - d.y, z: at.z - d.z }, Q); return A.dress(c, T, face, o); };
  // a place on a bone, given at rest, where it is now; the tip of the nose; how the head is turned (a quaternion)
  A.rest = (T, bone, p) => { const r = (T.h || T).rig, i = r.i[bone]; return p.clone().sub(r.H[i]).applyQuaternion(r.R[i]).add(r.P[i]).applyMatrix4(T.root.matrixWorld); };
  A.nose = T => { if (T.skull && !T.hair) { T.skull.updateWorldMatrix(true, false); return V(0, -0.1, 1).applyMatrix4(T.skull.matrixWorld); } if (!T.noseAt) for (let e = -34; e < 14; e += 3) { const h = T.hair.hit(0, e); if (h && (!T.noseAt || h.p.z > T.noseAt.z)) T.noseAt = h.p.clone(); } return A.rest(T, 'head', T.noseAt); };
  // a pose on one knee ('R', 'L') or on both ('LR'), by measure: the hips go up or down until the knee lies on the floor, the foot behind it stands on the ball of its toes. For any size (A.size) and any place
  A.kneel = (T, pose, S = 'R', { knee = 0.058, n = 6 } = {}) => {
    const h = T.h || T, r = h.rig, q = { ...pose, hip: [...pose.hip] }, k = T.root.scale.y, sd = [...S]; T.root.scale.setScalar(1);
    for (let i = 0; i < n; i++) { put(T, {}, fit(T)(q)); const hy = T.at('hips').y / q.hip[1]; let d = 0; for (const s of sd) { const f = q['foot' + s]; d += (T.at('sh' + s).y - knee * h.k) / sd.length; q['foot' + s] = [f[0], f[1] - (T.at('toe' + s).y - r.H[r.i['toe' + s]].y) / hy, f[2]]; } q.hip[1] -= d / hy; }
    T.root.scale.setScalar(k); return q; };
  // hands that really touch: jobs [{ S: 'R', bone: 'f13R', to: T => place }]; the wrists are moved until the bones lie there. Gives the pose for show()
  A.reach = (T, at, pose, jobs, n = 3) => { const q = { ...pose }, h = {}; for (let i = 0; i < n; i++) { put(T, at, fit(T)(q)); for (const j of jobs) { const w = h[j.S] || (h[j.S] = T.at('hand' + j.S).clone()); w.add(j.to(T).clone().sub(T.at(j.bone))); q['hand' + j.S + 'w'] = w.toArray(); } } return q; };
  // a finger on the lips, two hands over the mouth: places in front of the face (up, out in metres from the tip of the nose)
  // the pads of thumb and index finger at a point of the world: gives the pose for A.show
  A.pinch = (T, at, pose, S, to, n = 4) => { const q = { ...pose }, w = 'hand' + S + 'w'; for (let i = 0; i < n; i++) { put(T, at, fit(T)(q)); q[w] = (q[w] ? V(...q[w]) : T.at('hand' + S).clone()).add(to.clone().sub(pinch(T, S))).toArray(); } return q; };
  // a thin thing between thumb and first finger (see nip in gear.js): p: the place where the two tips hold it, along: the way it points from there, over the knuckle of the first finger, palm: where the palm looks
  // A.pen: the same for a pen whose point stands on `tip`; d: from the point to the finger tips
  A.nip = (T, S, pose, { p, along, palm, r = 0.0045, curl = 0, tail = null }) => { const h = T.h || T, g = h.rig, N = nip(T, S, r, curl, tail), e = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); }, v = q => (q.isVector3 ? q.clone() : V(...q)), Q = e(v(along), v(palm)).multiply(e(N.ax, g.rest['pn' + S]).invert()), sc = T.root.scale.y, w = v(p).sub(N.c.clone().multiplyScalar(sc).applyQuaternion(Q)), q = { ...pose, ['hold' + S]: true, ['curl' + S]: N.curl, ['thumb' + S]: N.thumb, ['hand' + S + 'w']: w.toArray(), ['fingers' + S + 'w']: g.rest['fd' + S].clone().applyQuaternion(Q).toArray(), ['palm' + S + 'w']: g.rest['pn' + S].clone().applyQuaternion(Q).toArray() }; for (const n of ['hand', 'fingers', 'palm']) delete q[n + S]; return q; };
  // the hand is posed (A.nip): where a thing of radius r lies between the tips now: { p, along: back over the knuckle, thumb: to the side of the thumb }
  // a coffee cup by its ear: m = middle of its foot (world), side = where the ear points; sets the cup and returns the pose of the hand that holds it
  A.cup = (T, S, pose, cup, m, side, { tilt = 0, ear = [0.094, 0.057, 0], r = 0.0062, o = {} } = {}) => { const s = V(...side).normalize(); cup.at([m.x, m.y, m.z], { yaw: Math.atan2(-s.z, s.x) / DEG, pitch: (S === 'R' ? 1 : -1) * tilt }); cup.group.updateMatrixWorld(true); const q = cup.group.getWorldQuaternion(new THREE.Quaternion()); return A.nip(T, S, pose, { p: cup.group.localToWorld(V(...ear)), along: V(0, 1, 0).applyQuaternion(q), palm: s.clone().negate(), r, ...o }); };
  A.tips = (T, S, r = 0.0045, curl = 0, tail = null) => { const N = nip(T, S, r, curl, tail), Q = A.turned(T, 'hand' + S); return { p: T.at('hand' + S).clone().add(N.c.clone().multiplyScalar(T.root.scale.y).applyQuaternion(Q)), along: N.ax.clone().applyQuaternion(Q), thumb: N.u.clone().applyQuaternion(Q) }; };
  A.pen = (T, S, pose, { tip, along, palm, d = 0.034, ...o }) => { const a = (along.isVector3 ? along.clone() : V(...along)).normalize(); return A.nip(T, S, pose, { p: tip.clone().addScaledVector(a, d * (T.h || T).k * T.root.scale.y), along: a, palm, ...o }); };
  // a fist round a bar (handle, pole, hilt, rope) of radius r. The curl of each finger is reckoned from its own bones, so that the bar lies against the inside of all three joints.
  //   A.clasp(T, S, r)                      in the hand's rest frame: { curl, c: middle of the bar from the wrist, ax: its direction to the thumb }
  //   A.hold(T, S, pose, { p, along, palm, r, thumb })   the bar stands still in the world: the wrist, the turn of the hand and the curls go into the pose. along: to the thumb's end, palm: where the palm looks
  //   A.bar(T, S, r)                        the hand is posed (curl from clasp): { p, along, palm, back } of a bar that lies in it now
  A.clasp = clasp;
  A.hold = (T, S, pose, { p, along, palm, r = 0.014, thumb = null, slide = 0 }) => {
    const h = T.h || T, g = h.rig, K0 = A.clasp(T, S, r), e = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); }, v = q => (q.isVector3 ? q.clone() : V(...q));
    const Q = e(v(along), v(palm)).multiply(e(K0.ax, g.rest['pn' + S]).invert()), sc = T.root.scale.y, w = v(p).addScaledVector(v(along).normalize(), slide).sub(K0.c.clone().multiplyScalar(sc).applyQuaternion(Q)), q = { ...pose, ['hold' + S]: true, ['curl' + S]: [thumb ?? K0.curl[0], ...K0.curl.slice(1)], ['hand' + S + 'w']: w.toArray(), ['fingers' + S + 'w']: g.rest['fd' + S].clone().applyQuaternion(Q).toArray(), ['palm' + S + 'w']: g.rest['pn' + S].clone().applyQuaternion(Q).toArray() }; for (const n of ['hand', 'fingers', 'palm']) delete q[n + S]; return q;
  };
  A.bar = (T, S, r = 0.014) => { const g = (T.h || T).rig, K0 = A.clasp(T, S, r), Q = A.turned(T, 'hand' + S), sc = T.root.scale.y; return { p: T.at('hand' + S).clone().add(K0.c.clone().multiplyScalar(sc).applyQuaternion(Q)), along: K0.ax.clone().applyQuaternion(Q), palm: g.rest['pn' + S].clone().applyQuaternion(Q), back: g.rest['fd' + S].clone().applyQuaternion(Q).negate() }; };
  A.face = (T, up = 0, out = 0, side = 0) => A.nose(T).add(V(side, up, out).applyQuaternion(A.turned(T)));
  // Theo's face is a ball: the place on it in a direction of the world, `out` metres off the skin
  A.cheek = (T, d, out = 0) => { const h = T.headAt(), q = V(...d).normalize(), s = T.skull; s.updateWorldMatrix(true, false); const e = s.matrixWorld, l = q.clone().transformDirection(e.clone().invert()), r = l.applyMatrix4(e).sub(V().setFromMatrixPosition(e)).length(), m = V().setFromMatrixPosition(e); return m.addScaledVector(q, r + out); };
  A.turned = (T, bone = 'head') => { const r = (T.h || T).rig; return T.root.quaternion.clone().multiply(r.R[r.i[bone]]); };
  // Noon: the light falls on him from straight above, by day and by night, and there is no shadow under him; k: as big as the one who looks is afraid
  A.noon = (c, N, at, pose, face = EX.kind, { k = 1, from = [0.05, 1, 0.22], lit = '#FFFFFF', shade = null, shadow = false, ...o } = {}) => { P.on(N); N.root.scale.setScalar(k); N.root.userData.cheat = 1; N.lightFrom(from, { lit, shade }); N.shadow(shadow); put(N, at, fit(N)(pose)); N.F.set({ gaze: [0, 0], ...face }); N.apply(c.t, o); return N; };
  // the same boy a year younger or older: his size
  A.size = (T, k) => { T.root.scale.setScalar(k); T.root.userData.cheat = 1; return T; };
  // moves a figure so that a point of it (its place now) comes to p
  A.pull = (T, q, p) => { T.root.position.add(p.clone().sub(q)); T.root.updateMatrixWorld(true); return T; };
  return A;
}
// the blow in the air, the fist on its way to a face: before (w) and on its way (p). The hook, her last fight in chapter I and the very end are the same picture
export const FLY = { w: { ...MV.wind, hip: [0, 0.8, 0], hipRot: [18, -30, 0], chest: [22, -60, 0], footL: [0.1, 0.42, 0.22], footR: [-0.14, 0.3, -0.42], footRotL: [30, 8, 0], footRotR: [70, -10, 0], kneeL: [0.1, 0, 1], kneeR: [-0.2, 0, 1] }, p: { ...MV.cross, hip: [0, 0.8, 0.05], hipRot: [26, 34, 0], chest: [26, 74, 0], head: [-20, -64, 0], footL: [0.1, 0.5, 0.05], footR: [-0.12, 0.34, -0.62], footRotL: [40, 8, 0], footRotR: [84, -6, 0], kneeL: [0.1, 0, 1], kneeR: [-0.1, 0, 1], handL: [0.3, 1.0, -0.2] } };
// Noon bends over a bed, politely, his hands behind him
export const BOW = { ...MV.stand, hip: [0, 0.82, -0.08], hipRot: [18, 0, 0], chest: [34, 0, 0], head: [16, 0, 0], handL: [0.06, 0.92, -0.2], handR: [-0.06, 0.95, -0.22], elbowL: [1, 0.1, -0.6], elbowR: [-1, 0.1, -0.6], palmL: [0, 0.1, -1], palmR: [0, 0.1, -1], fingersL: [-1, -0.2, 0], fingersR: [1, -0.2, 0], curlL: 0.4, curlR: 0.4 };
// a blade in the fist (foil): which way the hand has to look for the blade to point along B, its edge up U; world: keys that end in w
export const blade = (B, U = [0, 1, 0], S = 'R', w = 'w') => { const b = V(...B).normalize(), u = V(...U).addScaledVector(b, -V(...U).dot(b)).normalize(), f = b.clone().multiplyScalar(0.766).addScaledVector(u, -0.643), s = b.clone().multiplyScalar(0.643).addScaledVector(u, 0.766), p = V().crossVectors(s, f); return { ['fingers' + S + w]: f.toArray(), ['palm' + S + w]: p.toArray() }; };
export const tipOf = T => { const g = T.gear.foil.userData.grip.children[0]; g.updateWorldMatrix(true, false); return g.localToWorld(V(...(g.userData.tip || g.children[0].userData.tip))); };
// notes of a song, modelled (engine/mk/notes.js): kind 1 one, 2 two with a beam; they turn as they swing
export const note = (g, x, y, s, rot = 0, kind = 1, col = '#FFF6DC', a = 1) => paintNote(g, x, y, s, { rot, yaw: 26 + rot * 95, pitch: 12, kind, col, a });
// a woven tag sewn into clothes, with a size on it
export const tag = (g, x, y, text, k = 1, rot = 0, col = '#C8352E') => { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = 'rgba(20,12,30,0.45)'; g.fillRect(-122, -84, 260, 184); g.fillStyle = '#FFF8EA'; g.strokeStyle = '#1C1220'; g.lineWidth = 9; g.beginPath(); g.rect(-134, -96, 260, 184); g.fill(); g.stroke(); g.setLineDash([15, 11]); g.lineWidth = 5; g.strokeStyle = '#A89AB8'; g.strokeRect(-118, -80, 228, 152); g.setLineDash([]); g.font = '132px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, -4, 2); g.restore(); };
// a hand and what it holds, close: fingers round a small flat thing between the thumb and the pointing finger. Returns the point between their tips
export const pinch = (T, S = 'R') => T.at('f13' + S).clone().lerp(T.at('f23' + S), 0.25).lerp(T.at('f12' + S).clone(), 0.12);
// a drawing that grows by strokes: [[start, length, points or fn(g, k), { w, color, ... }], ...]
export const sketch = (g, t, L) => { L.forEach(([t0, d, p, o], i) => { const k = clamp((t - t0) / d); if (k <= 0) return; if (typeof p === 'function') p(g, k); else D.pen(g, p, { w: 11, color: '#2A1E3A', a: 0.06, b: 0.12, wob: 2.2, seed: i + 1, ...o, upto: k }); }); };
// the page of a notebook, drifting a little under the lens
export const page = (g, c, fn, { z0 = 1, z1 = 1.06, r0 = -0.8, r1 = 0.4, x = 0, y = 0 } = {}) => { const u = c.u, z = lerp(z0, z1, u); g.save(); g.translate(W / 2, H / 2); g.scale(z * 1.03, z * 1.03); g.rotate(lerp(r0, r1, u) * DEG); g.translate(-W / 2 - x * u, -H / 2 - y * u); D.paperBg(g, {}); fn(g); g.restore(); };
// drawings on paper: his hair, a brain, words, a fist, an arrow head
export const doodle = {
  ink: '#2A1E3A', red: '#C8352E', blue: '#2E7FA8',
  hair(g, x, y, k = 1, col = '#2A1E3A') { const S = [[-190, 40], [-262, -52], [-172, -66], [-214, -186], [-104, -150], [-66, -276], [6, -178], [92, -270], [112, -156], [206, -176], [168, -72], [196, -30]]; g.fillStyle = col; g.beginPath(); S.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](x + p[0] * k, y + p[1] * k)); g.quadraticCurveTo(x + 60 * k, y - 120 * k, x - 40 * k, y - 108 * k); g.quadraticCurveTo(x - 150 * k, y - 90 * k, x - 190 * k, y + 40 * k); g.fill(); },
  blob: (x, y, a, b) => Array.from({ length: 41 }, (_, i) => { const t = i / 40 * 6.283; return [x + Math.cos(t) * a * (1 + 0.09 * Math.sin(t * 7)), y + Math.sin(t) * b * (1 + 0.12 * Math.cos(t * 6))]; }),
  txt: (g, s, x, y, size, col = '#2A1E3A', o = {}) => D.brushText(g, s, x, y, size, { font: 'Marker', fill: col, line: '#FFF8E8', lw: 0.12, dry: 0, ...o }),
  fist(g, x, y, s = 1, { fill = '#F0C4A2', col = '#2A1E3A', lw = 9 } = {}) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = fill; g.strokeStyle = col; g.lineWidth = lw / s; g.lineJoin = 'round'; g.beginPath(); g.roundRect(-46, 40, 92, 96, 10); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-72, -62, 144, 124, 30); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-72 + i * 36, -76, 37, 66, 16); g.fill(); g.stroke(); } g.beginPath(); g.roundRect(-84, -8, 112, 40, 20); g.fill(); g.stroke(); g.restore(); },
};
// the lights go out: the picture shuts like an old screen, two dark lids, a thin line, a dot. k 0..1 (his fear; in the finale it stops halfway and opens again)
export const lightsOut = (g, k, { dark = '#0B0714' } = {}) => {
  if (k <= 0) return; const a = clamp(k / 0.5), h = lerp(H * 0.66, 5, ez('in', a)), bow = 70 * (1 - a); g.save(); g.fillStyle = dark; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-10, H / 2 + s * (H / 2 + 20)); g.lineTo(-10, H / 2 + s * (h - bow)); g.quadraticCurveTo(W / 2, H / 2 + s * (h + bow), W + 10, H / 2 + s * (h - bow)); g.lineTo(W + 10, H / 2 + s * (H / 2 + 20)); g.closePath(); g.fill(); }
  if (k >= 0.5) { const q = clamp((k - 0.5) / 0.28), w = lerp(W * 0.5, 7, ez('out', q)), al = 1 - clamp((k - 0.82) / 0.18); g.fillRect(0, 0, W, H); const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(60, w)); gr.addColorStop(0, `rgba(200,214,255,${0.5 * al})`); gr.addColorStop(1, 'rgba(200,214,255,0)'); g.save(); g.translate(0, H / 2); g.scale(1, 0.16); g.translate(0, -H / 2); g.fillStyle = gr; g.fillRect(0, -H * 3, W, H * 7); g.restore(); g.globalAlpha = al; g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(W / 2, H / 2, w, lerp(5, 7, q), 0, 0, 7); g.fill(); } g.restore();
};
