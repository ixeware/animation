// Chapter I, "1:23" (lines 006-015): his first night at work. The hub of the wheel becomes the lid of the reactor; the test, the button, half a second without a sound, the lid that flips
// like a coin, and three people who are carried out. Everybody here is invented. Nobody is hurt in the picture, nobody is seen to die; all that breaks runs on one number and can run backwards.
import * as kit from './kit.js';
import { makeFx } from '../../engine/mk/fx.js';
import { makeFire } from '../../engine/mk/fire.js';
import { makeNotes, face as facing } from '../../engine/mk/explain.js';
import { sparks, makeInkRays } from '../../engine/mk/blast.js';
import { MIRROR } from '../../engine/mk/face2.js';
import { box } from '../../engine/mk/gear.js';
import { makeCorridor } from '../../engine/mk/plant.js';
import { makeTurbineHall, makeGallery } from '../../engine/mk/halls.js';
import { makeReactorHall } from '../../engine/mk/hall4.js';
import { makeBlock } from '../../engine/mk/station.js';
import { makeLid, makeSwitchboard, beam, LIGHTS } from '../../engine/mk/reactor.js';
import { makeControlRoom, makeDial } from '../../engine/mk/control.js';

const { THREE, V, put, alive, MV, EX, fit, THEO, clamp, lerp, DEG, W, H, srand, film, frame, up, ease, stage, blinks, gaze, mixP, ez, lay } = kit;
export default async K => {
  const { M, cam } = K, T0 = K.now(), T = await K.cast('trainee'), LM = await K.cast('limper'), CH = await K.cast('limper', { dirt: 0 }, 'chief'), OP = await K.cast('operator'), BOY = await K.cast('freckle'), WK = []; for (let i = 0; i < 10; i++) WK.push(await K.cast('worker', { i }, 'worker' + i));
  const N = makeNotes(), X = makeFx({ puffs: 3200, shards: 420, rings: 6, cam }), F = makeFire({ max: 420 }), HR = makeReactorHall(), L = makeLid(), L2 = makeLid({ seed: 9 }), B = makeBlock(), C = makeCorridor(), TH = makeTurbineHall(), GY = makeGallery(), R = makeControlRoom(), Q = makeSwitchboard(), D = makeDial(), BEAM = beam({ L: 4.6 }), stars = B.sky.clone();
  const w = (id, x, k = 0) => K.word(id, x, k), now = c => c.t - T0;      // the chapter's own clock

  // soot on his clothes: none before the explosion, then more from shot to shot (it never changes inside one)
  const CLK = { blast: 1e9 }, soot = c => { const s = now(c) - c.lt; return s < CLK.blast ? 0 : clamp(0.3 + (s - CLK.blast) / 44); };
  // ---- the places: each is lit anew at every cut, the effects go where the shot is ---------------------------------------------------------------------------------------------------
  const place = (name, light, things, reset) => { const scene = new THREE.Scene(), st = stage(K, name, { scene, things, light: () => light(M), reset: (c, P) => { N.begin(); X.begin(); F.begin(); scene.add(X.group, F.mesh); X.group.visible = true; T.capOn(true); T.stick.crescent = 0.13; T.stick.k = 1; T.spikes.forEach(s => s.m.scale.setScalar(1)); cap(0); T.grime(soot(c)); reset?.(c, P); }, end: () => { X.end(); F.end(); } }); return st; };
  // slip 0..1: the cap slides over his eyes; lift: how high (head units) it hangs over him
  let SCALP = null; T.skull.traverse(o => { if (!SCALP && o.isMesh && o.geometry === T.spikes.cap) SCALP = o; });
  const cap = (slip = 0, lift = 0, tilt = 0) => { const G = T.cap; G.position.set(0, 0.42 - 0.02 * slip + lift, -0.03 + 0.07 * slip); G.rotation.set(-0.2 + 0.6 * slip, 0, tilt); G.scale.setScalar(1 + 0.03 * slip); SCALP.visible = slip < 0.12; };
  const hall = place('hall', LIGHTS.hall, [HR.group, L.group, stars], () => { HR.group.visible = L.group.visible = true; HR.show().broken(false).glow(0).crane(20).pools(true); HR.lamps.visible = HR.loader.visible = HR.craneG.visible = true; L.turn(0); L.jump(null).flip(0); });
  const room = place('room', LIGHTS.room, [R.group, D.group], () => { R.group.visible = true; R.clock('1:23:04').press(0).alarm(0).dials((i, a, b) => 0.3 + 0.25 * a + 0.012 * Math.sin(K.t * (7 + 5 * b) + i)); });
  const block = place('block', LIGHTS.night, [B.group, L2.group], () => { B.group.visible = true; B.set(0).column(0).trucks(false).letters().water(K.t); });
  const corr = place('corridor', LIGHTS.corridor, [C.group, BEAM.group], () => { C.group.visible = true; C.light(1).beacon(0, false).rim(1); });
  const turb = place('turbine', M => TH.light(M), [TH.group], () => { TH.group.visible = true; }), gall = place('gallery', M => GY.light(M), [GY.group], () => { GY.group.visible = true; });
  const phones = place('phones', LIGHTS.room, [Q.group], () => { Q.group.visible = true; Q.rec(true).reels(K.t * 4.4).lights(i => (Math.floor(K.t * 5 + i * 1.7) % 3) !== 0); });

  // what is written at the bottom of the picture for two seconds
  const caption = (g, s) => { const a = ease(up(s, 0.3, 0.5)) * (1 - ease(up(s, 2.45, 2.65))); if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = '82px Bebas'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.letterSpacing = '3px'; const y = H - 92; g.shadowColor = 'rgba(8,8,30,0.9)'; g.shadowBlur = 18; g.lineWidth = 9; g.strokeStyle = 'rgba(14,14,40,0.85)'; g.strokeText('THE CHARACTERS ARE INVENTED. THE NIGHT IS NOT.', W / 2, y); g.shadowBlur = 0; g.fillStyle = '#FFF8EA'; g.fillText('THE CHARACTERS ARE INVENTED. THE NIGHT IS NOT.', W / 2, y); g.restore(); };
  // wrists are moved until a bone lies where it should: jobs [[side, bone, place], ...]
  const reach = (A, at, E, jobs, n = 4) => { const q = { ...E }, h = {}; for (let i = 0; i < n; i++) { put(A, at, q); for (const [S, bone, goal] of jobs) { const p = h[S] ||= A.at('hand' + S).clone(); p.add(goal.clone().sub(A.at(bone))); q['hand' + S + 'w'] = p.toArray(); } } put(A, at, q); return q; };
  const drops = (g, p, R, t, { n = 7, seed = 1, from = -2.6, to = -0.5, out = 1, r0 = 1.12 } = {}) => { const r = srand(seed); for (let i = 0; i < n; i++) { const a = lerp(from, to, (i + 0.5 + 0.5 * (r() - 0.5)) / n), u = clamp((t - 0.05 * r()) / 0.3), d = R * lerp(r0, r0 + out * lerp(0.35, 0.8, r()), ez('out', u)), l = R * lerp(0.1, 0.2, r()) * Math.sin(Math.PI * clamp(0.22 + 0.7 * u)); if (l < 1) continue; g.save(); g.translate(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, l * 1.25); g.bezierCurveTo(-l * 0.62, l * 0.1, -l * 0.6, -l * 0.8, 0, -l * 0.85); g.bezierCurveTo(l * 0.6, -l * 0.8, l * 0.62, l * 0.1, 0, l * 1.25); g.fillStyle = '#FFFFFF'; g.strokeStyle = '#4A2A3A'; g.lineWidth = Math.max(2.5, l * 0.16); g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); } };
  // a head in pixels: its middle, its radius
  const headPx = (A, h = 0.11, up1 = 0.05) => { const p = A.headAt ? A.headAt(V()) : A.at('head').clone().add(V(0, up1, 0)), a = K.px(p), b = K.px(p.clone().addScaledVector(V().setFromMatrixColumn(cam.matrixWorld, 1), h)); return [[a[0], a[1]], Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  const mask = (A, face, c, o = {}) => { A.F.set({ gaze: [0, 0], ...face }); A.apply(c.t, o); return A; };

  // ---- the balcony: a railing, two hands on it -------------------------------------------------------------------------------------------------------------------------------------------
  const BY = HR.balcony.y, RZ = HR.balcony.z + 1.4, ON = { x: 0, y: BY, z: RZ - 0.36, yaw: 0 };
  const RAIL = { ...MV.stand, chest: [10, 0, 0], head: [12, 0, 0], elbowL: [1, -0.4, -0.6], elbowR: [-1, -0.4, -0.6], handLw: [0.3, BY + 1.19, RZ - 0.075], handRw: [-0.3, BY + 1.19, RZ - 0.075], palmLw: [0, -1, 0.1], palmRw: [0, -1, 0.1], fingersLw: [-0.06, -0.3, 1], fingersRw: [0.06, -0.3, 1], curlL: [0.4, 0.8, 0.85, 0.85, 0.85], curlR: [0.4, 0.8, 0.85, 0.85, 0.85] };
  const onRail = (c, pose = {}, face = THEO.curious, { k = 0.6, at = ON, ...o } = {}) => { hall.on(T); const E = alive({ ...RAIL, ...pose }, c.t, { k }); put(T, at, E); T.face(face).apply(c.t, o); return E; };

  // 1 ---- the hub was the lid all along ------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('hall');
  K.shot('lid', 1.6, c => {
    const t = c.lt, u = 1 - Math.pow(1 - clamp(t / 1.5), 3), h = lerp(19.4, 34.5, u), d = h / 2 / Math.tan(22 * DEG), z = lerp(0, -4.6, u); onRail(c, {}, THEO.curious, { k: 0.4 }); HR.show(1, 1, 1, 1, 0); HR.lamps.visible = false; HR.craneG.visible = false; L.turn(1.5 * (1 - u)); M.sun({ center: [0, 0, -4], size: 19 });
    film(cam, c, [0, d, z + 0.02, 0, 0, z, 44, -30 * (1 - u)], { breath: 0.4, seed: 51 }); const n = 1 - ease(up(t, 0, 0.4)); return { focus: d, blur: 0.5, range: 1, zoomBlur: [0.5, 0.5, 0.24 * Math.pow(1 - up(t, 0, 0.26), 2)], overlay: g => { if (n > 0) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${lerp(255, 104, n)},${lerp(255, 116, n)},${lerp(255, 190, n)})`; g.fillRect(0, 0, W, H); g.restore(); } caption(g, now(c)); } };
  }).cue(0, 'lid');

  // 2 ---- the new one: the cap is two sizes too large ----------------------------------------------------------------------------------------------------------------------------------------
  K.shot('trainee', 1.1, c => {
    const t = c.lt, s = ease(up(t, 0.2, 0.33)) * (1 - ease(up(t, 0.62, 0.76))), k = ease(up(t, 0.36, 0.58)) * (1 - ease(up(t, 0.88, 1.06))); HR.craneG.visible = false; cap(s, 0, 0.04 * s);
    const E = onRail(c, { head: [lerp(16, 1, ease(up(t, 0.6, 0.8))), lerp(4, -3, ease(up(t, 0.6, 0.8))), lerp(0, 5, s)] }); if (k > 0) { const g = V(-0.3, 0.6 - 0.62 * s, 1.17).applyMatrix4(T.skull.matrixWorld), a = V(...RAIL.handRw), q = reach(T, ON, { ...E, palmRw: [0.5, 0.2, -0.8], fingersRw: [0.25, 1, 0.05], elbowRw: [-1, -0.7, 0.2], curlR: [0.8, 0.05, 1, 1, 1] }, [['R', 'f23R', g]]); if (k < 1) put(T, ON, { ...mixP(E, q, k), handRw: a.lerp(V(...q.handRw), k).toArray() }); }
    T.face({ ...THEO.curious, lookX: lerp(0, 0.15, up(t, 0.6, 0.7)), lookY: lerp(-0.9, -0.45, up(t, 0.66, 0.76)), lid: 0.02, eye: 1.06, browIn: 0.41, browOut: 0.38 }).apply(c.t, { blink: blinks(t, [0.26, 0.92]) });
    M.sun({ center: [0, BY + 1.2, ON.z], size: 2.4 }); film(cam, c, frame([0.02, BY + 1.37, ON.z], 1.04, 14, 1, 27), { enter: [0.22, 0.14], seed: 53 }); return { focus: 2.0, blur: 9, range: 0.3, overlay: g => caption(g, now(c)) };
  }).say('a006', 0.15).cue(0.2, 'cap').cue(0.62, 'cap up');

  // 3 ---- what he has been given to look after -------------------------------------------------------------------------------------------------------------------------------------------------
  const W26 = N.word('APRIL 26', { size: 2.5 }), W86 = N.word('1986', { size: 4.0 });
  K.shot('over', 1.35, c => {
    const t = c.lt; onRail(c, { head: [16, -10, 0], chest: [14, 0, 0] }, THEO.curious); HR.crane(lerp(14, 11, up(t, 0, 1.35))); M.sun({ center: [0, 4, -6], size: 20 });
    film(cam, c, [1.15, BY + 2.05, -20.0, 0.75, BY - 1.5, -8, 56, 0], { creep: 0.04, enter: [0.24, 0.16], lens: 1, seed: 55 }); facing(W26, cam, { yaw: 12, roll: -2 }).show(t + 0.05, { each: 0.018 }); W26.group.position.set(6.2, 10.2, 3); facing(W86, cam, { yaw: 12, roll: -2 }).show(t - 0.12, { each: 0.04 }); W86.group.position.set(6.4, 6.3, 3); return { notes: N.scene, focus: 14, blur: 4, range: 0.7 };
  }).cue(0, 'whoosh').cue(0.12, 'letters');

  // 4 ---- one twenty-three --------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const DESK = { ...MV.stand, hipRot: [6, 0, 0], chest: [14, 0, 0], head: [-8, 0, 0], handL: [0.27, 0.99, 0.36], handR: [-0.27, 0.99, 0.36], palmL: [0, -1, 0.2], palmR: [0, -1, 0.2], fingersL: [0, -0.2, 1], fingersR: [0, -0.2, 1], elbowL: [1, -0.2, -0.4], elbowR: [-1, -0.2, -0.4], curlL: 0.25, curlR: 0.25 };
  const crew = (c, { x = 0.78, face = EX.calm, head = [0, 0], pose = {} } = {}) => { [[CH, x, 0.72, 180], [WK[1], -1.3, 0.76, 184], [WK[4], 2.5, 0.78, 174]].forEach(([A, x, z, yaw], i) => { room.on(A); A.grime(0); put(A, { x, z, yaw }, alive(fit(A)({ ...DESK, head: [-6 + head[1], head[0] * (i === 1 ? -1 : 1), 0], ...pose }), c.t, { k: 0.8, seed: i * 2 })); mask(A, face, c); }); };
  K.in('room');
  K.shot('clock', 1.6, c => {
    const t = c.lt; crew(c, { head: [0, -8] }); R.clock(t < 0.95 ? '1:23:04' : '1:23:05'); M.sun({ center: [0, 1.4, -1], size: 5 });
    film(cam, c, [0.95, 2.15, 4.7, 0.1, 2.3, -4.8, 46, 0], { to: [0.12, 0.72, [0.45, 3.5, -1.55, 0.0, 3.83, -4.85, 34, -2]], seed: 57 }); return { focus: lerp(5, 3.2, ease(up(t, 0.2, 0.7))), blur: 7, range: 0.5 };
  }).cue(0, 'room').cue(0.14, 'zoom').cue(0.95, 'tick');

  // 5 ---- the plant -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.in('block');
  K.shot('block', 1.15, c => { M.sun({ center: [0, 20, -10], size: 90 }); film(cam, c, [47, 3.4, 99, -7, 23.5, -20, 50, 0], { creep: 0.07, enter: [0.3, -0.12], seed: 59 }); return { focus: 100, blur: 0.5, range: 1 }; }).cue(0, 'plant');

  // 6 ---- a safety test: the cubes jump like the keys of a piano ------------------------------------------------------------------------------------------------------------------------------
  const keys = (t, k = 1) => (x, z, i, q) => { const p = 0.27, s = t / p + q.b, n = Math.floor(s), u = s - n, on = Math.sin(n * 12.9898 + i * 4.1414 + Math.floor((x + 9) / 1.2) * 2.3) > 0.25 ? 1 : 0.06; return k * on * lerp(0.35, 0.95, q.a) * 4 * u * (1 - u) * 0.62; };
  K.in('hall');
  K.shot('cubes', 0.85, c => {
    const t = c.lt, k = ease(up(t, -0.1, 0.35)); L.jump(keys(t, k)); M.sun({ center: [0, 0.5, 1], size: 8 }); const r = srand(5); for (let i = 0; i < 26; i++) { const q = L.cubes[Math.floor(r() * L.cubes.length)], v = ((t / 0.27 + r()) % 1) * 0.27; X.dust(v, { at: [q.x, L.H * 0 + 0.25, q.z], n: 2, r: [0.05, 0.16], speed: [0.3, 1.1], life: 0.26, pal: 'taupe', lobes: 3, seed: i }); }
    film(cam, c, [2.6, 1.75, 6.9, -0.7, 0.05, -1.2, 42, -4], { hit: [[0.02, 0.35], [0.27, 0.3], [0.54, 0.4]], creep: 0.06, seed: 61 }); return { focus: 6.2, blur: 4, range: 0.5 };
  }).cue(0, 'cubes');

  // 7 ---- the railing hums -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('rail', 0.65, c => {
    const t = c.lt, q = 0.006 * Math.sin(t * 190), b = Math.abs(Math.sin(t * 15)); cap(0.18 + 0.1 * b, 0.05 * b, 0.03 * Math.sin(t * 30)); onRail(c, { head: [lerp(12, 3, ease(up(t, 0.2, 0.36))), lerp(6, -10, ease(up(t, 0.2, 0.36))), 2], shrugL: 12, shrugR: 12 }, { ...THEO.dread, lookX: lerp(0, -0.5, up(t, 0.14, 0.24)), lookY: lerp(-0.9, 0.05, up(t, 0.14, 0.24)), ringK: 1 }, { at: { ...ON, x: q, y: BY + 0.004 * Math.sin(t * 160) }, k: 0.2 }); T.apply(c.t, { blink: blinks(t, [0.17]) });
    M.sun({ center: [0, BY + 1.2, ON.z], size: 2.4 }); film(cam, c, frame([0.02, BY + 1.36, ON.z], 0.78, -24, -5, 27, -4), { enter: [0.18, 0.16], hit: [[0.02, 0.35], [0.2, 0.3], [0.4, 0.35]], seed: 63 }); return { focus: 1.62, blur: 9, range: 0.3 };
  }).cue(0, 'rattle');

  // 8 ---- somebody presses the button ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const PRESS = { palmLw: [0.1, -0.55, 0.83], fingersLw: [-0.16, -0.83, -0.53], elbowLw: [-0.3, 0.55, 0.7], curlL: [0.9, 0.04, 0.95, 1, 1] };
  // high: how far (m) the tip of the finger is above the button; k: how far the button is in
  const button = (c, high, k, wob = 0) => { R.press(k); crew(c, { head: [10, 10] }); const g = R.button([0, 0.063 + high, 0]).add(V(wob, 0, -0.4 * high)), at = { x: 0.74, z: 0.66, yaw: 180 }, E = alive(fit(CH)({ ...DESK, chest: [22, 0, 0] }), c.t, { k: 0.3 }); reach(CH, at, { ...E, ...PRESS }, [['L', 'f23L', g]]); mask(CH, EX.stern, c); return g; };
  K.in('room');
  K.shot('desk', 0.82, c => {
    const t = c.lt, p = R.button([0, 0.03, 0]); R.clock(t < 0.6 ? '1:23:39' : '1:23:40'); button(c, lerp(0.2, 0.062, ease(up(t, 0.04, 0.42))) + 0.006 * Math.sin(t * 13) + 0.03 * ease(up(t, 0.62, 0.8)), 0, 0.004 * Math.sin(t * 7)); M.sun({ center: p.toArray(), size: 1.2 });
    film(cam, c, [p.x - 0.25, p.y + 0.33, p.z + 0.5, p.x + 0.035, p.y + 0.012, p.z + 0.045, 35, 3], { creep: 0.1, enter: [0.2, 0.2], seed: 65 }); return { focus: 0.62, blur: 10, range: 0.25 };
  }).say('a007', 0.05);
  K.shot('press', 0.83, c => {
    const t = c.lt, p = R.button([0, 0.03, 0]), k = ease(up(t, 0.13, 0.18)); button(c, 0.03 * (1 - ez('in', up(t, 0.02, 0.13))) , k); M.sun({ center: p.toArray(), size: 0.5 });
    film(cam, c, [p.x - 0.215, p.y + 0.085, p.z + 0.16, p.x + 0.01, p.y + 0.022, p.z + 0.0, 31, -5], { hit: [[0.17, 1]], creep: 0.06, seed: 67 }); const v = t - 0.17; return { focus: 0.27, blur: 12, range: 0.14, zoomBlur: [0.52, 0.5, 0.12 * Math.exp(-Math.abs(t - 0.18) * 30)], lift: ['#FF3A1E', v > 0 ? 0.05 + 0.2 * Math.exp(-v * 9) : 0], overlay: g => { if (v <= 0 || v > 0.2) return; const q = K.px(p), r = srand(5), u = v / 0.2; g.save(); g.fillStyle = '#FFFFFF'; g.globalAlpha = 1 - u * u; for (let i = 0; i < 34; i++) { const a = (i + r() * 0.8) / 34 * 6.283, l0 = lerp(430, 900, ez('out', u)) * lerp(0.9, 1.2, r()), l1 = l0 + lerp(180, 520, r()), w = lerp(5, 15, r()) * (1 - 0.6 * u), nx = -Math.sin(a) * w, ny = Math.cos(a) * w; g.beginPath(); g.moveTo(q[0] + Math.cos(a) * l0, q[1] + Math.sin(a) * l0 * 0.7); g.lineTo(q[0] + Math.cos(a) * l1 + nx, q[1] + Math.sin(a) * l1 * 0.7 + ny); g.lineTo(q[0] + Math.cos(a) * l1 - nx, q[1] + Math.sin(a) * l1 * 0.7 - ny); g.fill(); } g.restore(); } };
  }).cue(0.17, 'button');

  // 9 ---- everything goes down, as it should ---------------------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('down', 1.15, c => {
    const t = c.lt, off = up(t, 0.2, 0.62); R.clock('1:23:41').press(0.3).dials((i, a, b) => { const v = 0.3 + 0.25 * a, s = clamp((t - 0.16 - 0.32 * b) / 0.2); return Math.max(0, v * (1 - ez('in', s)) + 0.03 * Math.exp(-Math.max(0, t - 0.5) * 9) * Math.abs(Math.sin(t * 40 + i)) * (s >= 1)); }); const rel = ease(up(t, 0.72, 0.98)); crew(c, { head: [0, -4], pose: { chest: [lerp(10, 16, rel), 0, 0], shrugL: lerp(9, -5, rel), shrugR: lerp(9, -5, rel) } }); M.sun({ center: [0, 1.4, -1.5], size: 5 });
    M.light({ key: [-0.35, 0.9, 0.55], lit: '#FFF6E4', shade: '#8C82BC', rim: 0, fog: { color: '#39406E', from: 9, len: 30, k: 0.3 }, bg: '#1A2150' }); film(cam, c, [-0.35, 1.95, 3.5, 0.5, 1.86, -4.8, 48, 0], { glide: [[0.1, 1.0, 1.22]], seed: 69 }); return { focus: 7.2, blur: 6, range: 0.6, lift: ['#10163E', 0.22 * ease(off)] };
  }).cue(0.18, 'power down');

  // 10 ---- and one needle that does not stay there ---------------------------------------------------------------------------------------------------------------------------------------------------------
  K.shot('dial', 1.0, c => {
    const t = c.lt, v = t < 0.36 ? 0.012 * Math.abs(Math.sin(t * 34)) : 0.02 + 1.1 * Math.pow(up(t, 0.36, 0.86), 2.2) + (t > 0.86 ? 0.03 * Math.sin((t - 0.86) * 160) : 0); room.on(D); D.group.position.set(2.7, 1.66, -4.5); D.group.rotation.set(0, 0, 0); D.set(v, t > 0.86 ? 1 : 0); R.dials(0); M.sun({ center: [2.7, 1.6, -4.5], size: 0.8 }); const k = up(t, 0.4, 0.9);
    film(cam, c, [2.76, 1.64, -3.6, 2.7, 1.66, -4.5, 25, lerp(0, -5, k)], { creep: 0.12, glide: [[0.36, 0.5, 1.16]], hit: [[0.86, 1.3]], seed: 71 }); return { focus: 0.88, blur: 9, range: 0.2, lift: ['#FF3A1E', 0.2 * k * k], overlay: g => { if (t > 0.86 && t < 0.98) { const p = K.px(V(2.82, 1.62, -4.45)); sparks(g, p[0], p[1], { n: 16, r: [60, 300], w: 12, seed: 4, k: 1, out: up(t, 0.86, 0.98) }); } } };
  }).say('a008', 0.05).cue(0.36, 'needle').cue(0.86, 'crack');
  // both hands up, away from the desk
  const OFF = k => ({ chest: [lerp(14, -16, k), 0, 0], hip: [0, 0.833, lerp(0, -0.12, k)], handL: [lerp(0.27, 0.34, k), lerp(0.99, 1.24, k), 0.34], handR: [lerp(-0.27, -0.34, k), lerp(0.99, 1.24, k), 0.34], palmL: [0, lerp(-1, 0, k), lerp(0.2, 1, k)], palmR: [0, lerp(-1, 0, k), lerp(0.2, 1, k)], fingersL: [0, lerp(-0.2, 1, k), lerp(1, 0, k)], fingersR: [0, lerp(-0.2, 1, k), lerp(1, 0, k)], shrugL: 12 * k, shrugR: 12 * k }), RED = { lit: '#FF8468', shade: '#7A2444', rim: 0, fog: { color: '#6A1E3C', from: 5, len: 24, k: 0.5 }, bg: '#3A0E26' };
  K.shot('wallred', 0.4, c => {
    const t = c.lt, k = ease(up(t, 0.12, 0.24)); R.clock('1:23:43').press(0.3).alarm(ease(up(t, 0.02, 0.08)), c.t).dials((i, a, b) => ease(up(t, 0.02 + 0.08 * b, 0.1 + 0.1 * b)) * (1.1 + 0.05 * Math.sin(t * 90 + i))); crew(c, { head: [0, -8], pose: OFF(k) });
    M.light({ key: [-0.3, 0.6, 0.75], ...RED }); M.sun({ center: [0, 1.4, -1.5], size: 5 }); film(cam, c, [0.4, 1.7, 2.7, 0.0, 2.2, -4.8, 50, 5], { crash: [0.05, 0.3, 1.45], hit: [[0.06, 0.8]], seed: 73 }); return { focus: 5.6, blur: 6, range: 0.6, zoomBlur: [0.5, 0.5, 0.2 * Math.exp(-Math.max(0, t - 0.05) * 13) * (t > 0.05)], lift: ['#FF2A1A', 0.12 + 0.1 * Math.sin(t * 30)] };
  }).cue(0.02, 'alarm');
  K.shot('faces', 0.5, c => {
    const t = c.lt, k = ease(up(t, -0.05, 0.12)), who = [[CH, 0.98, 0.58, 196, EX.shock, [-0.3, 0.25], 0], [WK[1], 0.42, 0.92, 184, EX.fear, [0, 0.3], 1], [WK[4], 0.0, 1.3, 176, EX.shock, [0.2, 0.2], 1]]; R.press(0.3).clock('1:23:43');
    who.forEach(([A, x, z, yaw, f, gz, up2], i) => { room.on(A); A.grime(0); put(A, { x, z: z + 0.04 * k, yaw }, alive(fit(A)({ ...DESK, chest: [lerp(4, -10, k), 0, 0], head: [lerp(6, -3, k), 4 * (i - 1), 3 * (i - 1)], shrugL: 14 * k, shrugR: 14 * k, handL: [0.3, up2 ? lerp(1.0, 1.3, k) : 1.0, 0.24], handR: [-0.3, up2 ? lerp(1.0, 1.26, k) : 1.0, 0.24], palmL: [0, up2 ? 0 : -1, 1], palmR: [0, up2 ? 0 : -1, 1], fingersL: [0, up2 ? 1 : 0, up2 ? 0 : 1], fingersR: [0, up2 ? 1 : 0, up2 ? 0 : 1], curlL: 0.1, curlR: 0.1 }), c.t, { k: 1.4, seed: i * 2 })); mask(A, { ...f, wide: 1.5, iris: 0.72, pupil: 0.7, open: (f.open || 0.5) * lerp(0.4, 1.1, k), gaze: gz }, c); });
    const h = CH.at('head').clone(), q = WK[1].at('head').clone(), m = h.clone().lerp(q, 0.42); M.light({ key: [-0.42, 0.3, -0.86], ...RED, lit: '#FF9C7C', shade: '#6A1F48' }); M.sun({ center: m.toArray(), size: 1.6 }); film(cam, c, frame([m.x, m.y + 0.02, m.z], 0.6, 160, 3, 30, -4), { creep: 0.12, enter: [0.16, 0.2], seed: 74 });
    return { focus: cam.position.distanceTo(h), blur: 7, range: 0.45, lift: ['#FF2A1A', 0.05 + 0.07 * Math.sin(c.t * 30)], overlay: g => { who.slice(0, 2).forEach(([A], i) => { const [p, q] = headPx(A, 0.13); drops(g, p, q, t - 0.04, { n: 5, seed: 3 + i * 5, from: -2.75, to: -0.35 }); }); } };
  });

  // 11 ---- half a second without any sound: what lay on him hangs in the air ------------------------------------------------------------------------------------------------------------------------------
  const BELOW = { key: [0.05, -0.32, 0.94], lit: '#FFD9A4', shade: '#6A4A8E', rim: 0, fog: { color: '#5A3A6E', from: 6, len: 30, k: 0.5 }, bg: '#2A1A48' };
  K.in('hall');
  K.shot('hush', 0.4, c => {
    const t = c.lt, u = up(t, 0, 0.5); M.light(BELOW); HR.pools(false); cap(0, 0.42 + 0.34 * ease(u), 0.16 * u); T.spikes.forEach((s, i) => { s.m.visible = true; if (i < 8 || i === 10) s.m.scale.setScalar(lerp(0.02, 1, ease(up(t, 0.14, 0.38)))); });      // (his hair stands up when the cap has left it: under a low cap two spikes look like the ears of a cat)
    onRail(c, { head: [8 - 4 * u, 0, 0], chest: [6, 0, 0], hip: [0, 0.86, 0], shrugL: 14, shrugR: 14 }, { ...THEO.dread, eye: 1.16, lookX: 0, lookY: lerp(-0.8, -0.5, u), browIn: 0.45, browOut: 0.4, mouthO: 0.05, sweat: 0 }, { k: 0.1 });
    const r = srand(11); for (let i = 0; i < 30; i++) X.piece(i % 3 ? 'rock' : 'steel', i, [lerp(-0.95, 0.95, r()), BY + lerp(0.85, 2.0, r()) + 0.12 * u * (0.5 + r()), RZ + lerp(-0.5, 0.75, r())], [r() * 6 + t * (r() - 0.5), r() * 6 + t * (r() - 0.5), r() * 6], lerp(0.008, 0.03, r() ** 2)); X.motes({ at: [0, BY + 1.4, RZ], box: [2.4, 1.6, 1.4], n: 90, size: 0.006, t: t * 0.4, drift: [0, 0.4, 0], colors: ['#FFE2A8', '#FFFFFF'] });
    M.sun({ center: [0, BY + 1.2, ON.z], size: 2.4 }); film(cam, c, frame([0.0, BY + 1.47, ON.z], 0.92, 4, -7, 25), { creep: 0.16, seed: 75 }); return { focus: 2.05, blur: 9, range: 0.3, lift: ['#FF9A3C', 0.1 * u] };
  }).cue(0, 'silence');
  // the hall, small and round in it: the lid with its atom, fire all round it, and it comes nearer
  const PU = { t: 0 }, lidSeen = (g, { ex, ey, rx, ry }) => {
    const r = srand(9), u = clamp(PU.t / 0.44), k = ez('in', u), hot = ease(up(PU.t, 0.06, 0.4)), hy = ey + ry * 0.24, cy = ey - ry * lerp(0.34, 0.02, k), R = rx * lerp(0.4, 1.12, k), q = 0.44; let S = g.createLinearGradient(0, ey + ry, 0, hy); S.addColorStop(0, '#0C1036'); S.addColorStop(1, '#3A4A9A'); g.fillStyle = S; g.fillRect(ex - rx, hy, 2 * rx, ey + ry - hy); S = g.createLinearGradient(0, hy, 0, ey - ry); S.addColorStop(0, '#7A5E94'); S.addColorStop(1, '#2A1C4C'); g.fillStyle = S; g.fillRect(ex - rx, ey - ry, 2 * rx, hy - ey + ry);
    for (let i = -3; i <= 3; i++) { const x = ex + i * rx * 0.3, w = rx * 0.17; g.fillStyle = '#5E9BE8'; g.fillRect(x - w / 2, hy + ry * 0.16, w, ry * 0.5); g.strokeStyle = '#1A1E4E'; g.lineWidth = 0.0016; for (const a of [-0.17, 0.17]) { g.beginPath(); g.moveTo(x + a * w, hy + ry * 0.16); g.lineTo(x + a * w, hy + ry * 0.66); g.stroke(); } for (const b of [0.33, 0.5]) { g.beginPath(); g.moveTo(x - w / 2, hy + ry * b); g.lineTo(x + w / 2, hy + ry * b); g.stroke(); } } g.strokeStyle = 'rgba(28,18,56,0.6)'; g.lineWidth = 0.0014; for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(ex + i * rx * 0.16, hy); g.lineTo(ex + i * rx * 0.5, ey - ry); g.stroke(); }
    const G = g.createRadialGradient(ex, cy, 0, ex, cy, R * 2.1); G.addColorStop(0, `rgba(255,214,130,${0.95 * hot})`); G.addColorStop(0.5, `rgba(255,140,50,${0.75 * hot})`); G.addColorStop(1, 'rgba(255,80,30,0)'); g.fillStyle = G; g.fillRect(ex - rx, ey - ry, 2 * rx, 2 * ry);
    g.save(); g.translate(ex, cy); g.scale(1, q); for (const [a, c, o] of [[1.62, '#D8401E', 0], [1.4, '#FF8A28', 0.07], [1.2, '#FFE9A4', 0.13]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 64; i++) { const b = i / 64 * 6.2832 + o, l = R * lerp(1.0, a, hot * (i % 2 ? 0.35 : 0.7 + 0.5 * r())); g[i ? 'lineTo' : 'moveTo'](Math.cos(b) * l, Math.sin(b) * l); } g.closePath(); g.fill(); }
    // the drum under the plate, the plate with its squares, the atom, the yellow middle
    g.fillStyle = '#33355E'; g.beginPath(); g.arc(0, -R * 0.4, R * 0.99, 0, 7); g.fill(); g.fillStyle = '#AEB6C8'; g.beginPath(); g.arc(0, 0, R * 1.02, 0, 7); g.fill(); g.lineWidth = R * 0.035; g.strokeStyle = '#1D1838'; g.stroke(); g.save(); g.beginPath(); g.arc(0, 0, R * 0.9, 0, 7); g.clip(); g.fillStyle = '#2F8E95'; g.fillRect(-R, -R, 2 * R, 2 * R); const n = 9; for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const v = r(); if (v < 0.5) continue; g.fillStyle = v > 0.86 ? '#58C0BC' : v > 0.68 ? '#3FA6A6' : '#23757F'; g.fillRect(i / n * R, j / n * R, R / n, R / n); } g.strokeStyle = '#17405E'; g.lineWidth = R * 0.013; for (let i = -n; i <= n; i++) { g.beginPath(); g.moveTo(i / n * R, -R); g.lineTo(i / n * R, R); g.moveTo(-R, i / n * R); g.lineTo(R, i / n * R); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 1.0472 + 0.5236); g.strokeStyle = '#F7EDD2'; g.lineWidth = R * 0.062; g.beginPath(); g.ellipse(0, 0, R * 0.74, R * 0.27, 0, 0, 7); g.stroke(); g.fillStyle = '#E8512F'; g.beginPath(); g.arc(R * 0.64 * (i === 1 ? -1 : 1), R * 0.14 * (i === 2 ? -1 : 1), R * 0.075, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#F9C62B'; g.beginPath(); g.arc(0, 0, R * 0.17, 0, 7); g.fill(); g.strokeStyle = '#1D2A4A'; g.lineWidth = R * 0.03; g.stroke(); g.restore(); g.restore();
    // cubes that have already left it
    for (let i = 0; i < 12; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()) * 0.8, h = R * lerp(0.2, 0.9, r()) * hot, s = R * 0.085, x = ex + Math.cos(a) * d, y = cy + Math.sin(a) * d * q + h; g.fillStyle = '#7ED6CE'; g.fillRect(x - s / 2, y, s, s * 0.5); g.fillStyle = '#23607A'; g.fillRect(x - s / 2, y - s * 0.8, s, s * 0.8); g.strokeStyle = '#161230'; g.lineWidth = s * 0.12; g.strokeRect(x - s / 2, y - s * 0.8, s, s * 1.3); } };
  K.shot('pupil', 0.44, c => {
    const t = c.lt, u = up(t, 0, 0.44); PU.t = t; M.light(BELOW); HR.pools(false); T.capOn(false); MIRROR.scene = lidSeen; onRail(c, { head: [4, 0, 0], chest: [6, 0, 0], hip: [0, 0.86, 0], shrugL: 14, shrugR: 14 }, { ...THEO.dread, macro: 1, deep: 1, bags: 0, zoom: [-0.305, 0.03, 0.3], eye: 1.1, lookX: -0.03, lookY: 0, lid: 0.0, mirror: 0, glint: 0.7, tick: t }, { k: 0.05 }); MIRROR.scene = null; const e = V(-0.305, 0.03, 0.952).applyMatrix4(T.skull.matrixWorld), n = V(-0.305, 0.03, 0.952).transformDirection(T.skull.matrixWorld);
    M.sun({ center: e.toArray(), size: 0.6 }); film(cam, c, frame(e.toArray(), 0.05, Math.atan2(n.x, n.z) / DEG, Math.asin(n.y) / DEG, 20, -3), { creep: 1.0, seed: 76 }); return { focus: cam.position.distanceTo(e), blur: 6, range: 0.6, hero: false, lift: ['#FF9A3C', 0.18 * u] };
  });
  CLK.blast = K.now() - T0 - 0.01;
  await (await import('./c01b_night.js')).default(K, { T, LM, CH, OP, BOY, WK, N, X, F, HR, L, L2, B, C, R, Q, TH, GY, BEAM, stars, drops, headPx, RY: makeInkRays(), hall, room, block, corr, turb, gall, phones, place, reach, mask, cap, onRail, ON, BY, RZ, RAIL, BELOW, w, now, T0 });
};
