// Ten seconds of a flying fight in the reference style (Miko): Theo and a rival charge each other across a sunset sky over a
// city on a bay and meet fist to fist; the clash blows a sphere of fire and a shock wave through the clouds. Staging and the
// cut follow the classic mid-air clash (both fly in from far away, cross-cut close-ups, wind-up, slow motion into the
// contact, impact frames, an extreme wide of the explosion, the shock passing, the two still locked in a hole in the smoke).
// Cuts every 0.5-0.85 s as in Miko's fights; the camera never stops. No narration: effects and music.
//   node render.mjs --ep clash10 --shots          --q dev=brute: the rival turning round in the sky (stills 0,2.5,5,7.5)
import { Timeline } from '../../engine/film.js';
import { makeKit, V, A, HUD, W, H, TAU, DEG, clamp, lerp, smooth, ease, THREE, TF } from '../ep01/kit.js';
import { THEO_BODY } from '../../world/theo.js';
import { drawnOn, decorate, thinInk, softLook } from '../../engine/drawn.js';
import { inkRoot, inkJoints, celLook } from '../../engine/ink.js';
import { U } from '../../engine/toon.js';
import { speedLines, impactFrame } from '../../engine/overlay.js';
import { Streaks } from '../../engine/fx.js';
import { makeSky, SKY, cloudMat, cloudGeo, dayLook } from '../../world/sky.js';
import { makeBrute, BRUTE } from '../../world/brute.js';
import { makeAura, Trail, Boom, BOOM, bolt } from '../../world/clashfx.js';
import { Blast } from '../../world/blast.js';

const C = SKY.C, X = V(1, 0, 0), TI = 6.25, VEL = 60;          // the clash: where, when (world time) and how fast they fly
const Dof = tau => Math.max(0, VEL * (TI - tau));
// the leading fists: Theo from the west climbing out of the haze, the rival from the east diving (D: metres still to fly)
const fistT = D => V(C.x - D - 0.05, C.y - 2.8e-4 * D * D, C.z + 1.5e-4 * D * D);
const fistB = D => V(C.x + D + 0.09, C.y + 2.4e-4 * D * D, C.z - 1.2e-4 * D * D);
const along = (f, D) => f(Math.max(0, D - 0.5)).sub(f(D + 0.5)).normalize();
const lerp3 = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
const FIST = { theo: 0.05, brute: 0.085 };
const SIDE = { theo: 'R', brute: 'L' };                         // both punch with the arm on the +Z side (the near side of the wide)
const POST = { bloom: [0.4, 0.6, 0.9], vig: 0.3, sat: 1.12, contrast: 1.07, tint: [1.03, 1.0, 0.96], shadowTint: [0.02, 0.0, 0.045], dofK: 1.2 };
// Miko's muted daylight: less colour, flatter, cool shadows
const POST_DAY = { bloom: [0.4, 0.55, 1.1], vig: 0.3, sat: 0.9, contrast: 1.0, tint: [0.99, 0.99, 1.02], shadowTint: [0.0, 0.008, 0.028] };
// the drawn look (engine/ink.js, measured on Miko's 0:45 frame): one bold near-black line round each figure and round each arm,
// none where parts meet, two flat tones (the shadow a crescent), a warm band inside the line on the side of the light
const INKP = { K: 21, min: 2, max: 16, thr: 0.004, gap: 0.012, color: '#16141F', rim: { color: '#FFE2B8', K: 13, max: 9, a: 0.75 } };
const CEL = { at: -0.35, soft: 0.015, rim: 0, other: 0.3 };
// the wind-up: drawn back a second before the clash, held, thrown in the last tenth
const cockAt = dt => (dt < -0.12 ? smooth(clamp((dt + 1.0) / 0.35)) : 1 - ease.in(clamp((dt + 0.12) / 0.1)));

// superman flight in the figure's own frame (it is turned to fly along +Y, belly down): the punching fist straight out past
// the head on the body's centre line (cock 0) or drawn back by the shoulder (1), the other arm back along the side, legs trailing
function flyPose(a, cock, { strain = 0, t = 0 } = {}) {
  const d = a.d, m = A.dimsOf(d), side = SIDE[a.name], o = side === 'R' ? 'L' : 'R', s = side === 'R' ? -1 : 1, sh = strain * 0.012;
  // the arm out past the side of the head, not through it (clearance = head + forearm + 3 cm)
  const side_ = a.name === 'brute' ? 0.33 : 0.315;
  const ext = [s * side_, m.shY + m.arm * 0.93, -0.08], back = [s * (m.sx + 0.16), m.shY + 0.03, -0.2];
  return {
    hip: [0, d.hipH, 0], hipRot: [0, 0, 0],
    chest: [-4 + 4 * strain, s * 24 * cock, s * 7 * cock],
    head: [-52 + 8 * cock + 6 * strain, -s * 8 * cock, 0],
    ['hand' + side]: lerp3(ext, back, cock).map((x, i) => x + sh * Math.sin(t * 61 + i * 2)), ['elbow' + side]: lerp3([s * 0.4, 0.1, -1], [s, -0.5, -0.5], cock),
    ['palm' + side]: [s * 0.3 * cock, 0, 1], ['curl' + side]: [0.85, 1, 1, 1, 1],
    ['hand' + o]: lerp3([-s * (m.sx + (a.name === 'brute' ? 0.22 : 0.08)), m.chestY - 0.22, -0.1], [-s * (side_ + (a.name === 'brute' ? 0.1 : 0)), m.shY + m.arm * 0.45, 0.1], cock),       // winding up, the other hand reaches ahead beside the head ['elbow' + o]: [-s * 0.6, -0.3, -1], ['curl' + o]: [0.8, 0.95, 1, 1, 1],
    ['foot' + side]: [s * 0.11, d.ankleH + 0.02, -0.06], ['foot' + o]: [-s * 0.12, d.ankleH + 0.3 * d.hipH / 0.8, -0.34 * d.hipH / 0.8],
    ['knee' + side]: [s * 0.1, 0, 1], ['knee' + o]: [-s * 0.1, -0.2, 1], ['footRot' + side]: [72, 0, 0], ['footRot' + o]: [44, 0, 0],
  };
}

export async function build(S, timing, q) {
  const TL = new Timeline(timing, { lead: 0 }), cues = [], K = makeKit(S, TL, cues, q), dev = q.get('dev');
  drawnOn(true);
  let sky = null; const loc0 = K.loc, day = q.get('look') !== 'sunset'; if (day) { dayLook(); Object.assign(POST, POST_DAY); }
  const cel = q.get('cel') !== '0'; if (cel) POST.ink = INKP;      // --q cel=0: the old modelled look (hull outlines, soft shading)
  K.loc = n => (n === 'sky' ? sky || (sky = makeSky()) : loc0(n));
  K.addCast('brute', () => [makeBrute(), BRUTE, 4.1]);
  if (q.get('body') !== '1') THEO_BODY.v = 2;      // the Miko-like body
  // ---- once: the drawn look, auras, trails, the explosion, speed streaks, the two clouds they burst through ----
  let FX = null;
  const setup = () => {
    if (FX) return FX;
    const th = K.theo, br = K.brute, sc = sky.scene;
    if (cel) {      // Miko's light on the figures (they alone take the scene lights): a strong cool sky over a weaker key, so lit and shadow
      // differ little, and the shadow lavender (the ground's bounce), as on his frames
      // (measured on Theo's face: lit 210/202/199, shadow 150/142/165, as his 143/155/167 over 120/125/148): an even lavender sky
      // light, the key yellow-green so that with it the lit side stays neutral
      sky.hemi.color.set('#' + (q.get('hemiS') || 'B4B0D8')); sky.hemi.groundColor.set('#' + (q.get('hemiG') || 'B4B0D8'));
      sky.hemi.intensity = +(q.get('hemiI') || 2.3); sky.key.intensity = +(q.get('keyI') || 1.35);
      sky.key.color.set('#' + (q.get('keyC') || 'EEF5B8'));
    }
    if (day) softLook();
    decorate(th.raw, { seed: 8 }); decorate(br.raw, { seed: 3, folds: 4 });
    if (cel) for (const a of [th, br]) { inkJoints(a.fig); inkRoot(a.fig.root, { shadows: false }); celLook(a.fig.root, CEL); }
    else if (day) { thinInk(th.fig.root); thinInk(br.fig.root); }
    const auraT = makeAura(th.fig.root, { color: '#4FD2FF', core: '#DDF8FF', w: 13 }), auraB = makeAura(br.fig.root, { color: '#FF6A1E', core: '#FFE0A8', w: 16 });
    const trailT = new Trail('#4FCFFF', { core: '#F2FDFF' }), trailB = new Trail('#FF6A1E', { core: '#FFF0C8' }); sc.add(trailT.mesh, trailB.mesh);
    const boom = new Blast(sc), streaks = new Streaks(170, 9); sc.add(streaks.mesh);
    const cm = cloudMat(), puffT = new THREE.Mesh(cloudGeo(77, { n: 14 }), cm), puffB = new THREE.Mesh(cloudGeo(78, { n: 14 }), cm);
    puffT.position.copy(fistT(Dof(-0.1))).add(V(0, -2, 1)); puffT.scale.setScalar(15); puffB.position.copy(fistB(Dof(1.3))).add(V(0, 1, -2)); puffB.scale.setScalar(13); sc.add(puffT, puffB);
    // where each fist sits from the hip when the arm is out (figure frame), so that the fists meet at C
    const reachOf = a => { const r = a.fig.root; r.position.set(0, 0, 0); r.quaternion.identity(); r.updateMatrixWorld(true); a.fig.pose(flyPose(a, 0)); const J = a.fig.J, sd = SIDE[a.name];
      return J['wr' + sd].clone().addScaledVector(J['wr' + sd].clone().sub(J['el' + sd]).normalize(), FIST[a.name]).sub(V(0, a.d.hipH, 0)); };
    return (FX = { auraT, auraB, trailT, trailB, boom, streaks, puffT, puffB, reach: { theo: reachOf(th), brute: reachOf(br) } });
  };
  // the figure's frame in the world for a body axis Y (feet to head), belly down, rolled about the axis
  const basis = (Y, roll = 0) => { const Z = V(0, -1, 0).addScaledVector(Y, Y.y).normalize().applyAxisAngle(Y, roll * DEG); return [Y.clone().cross(Z).normalize(), Y, Z]; };
  const hipOf = (name, tau, roll = 0) => {
    const f = name === 'theo' ? fistT : fistB, D = Dof(tau), Y = along(f, D).add(V(0, 0.1, 0)).normalize(), [Xa, , Z] = basis(Y, roll), r = FX.reach[name];
    return { hip: f(D).sub(Xa.clone().multiplyScalar(r.x)).sub(Y.clone().multiplyScalar(r.y)).sub(Z.clone().multiplyScalar(r.z)), Xa, Y, Z };
  };
  const place = (a, tau, roll, shake = 0, t = 0) => {
    const { hip, Xa, Y, Z } = hipOf(a.name, tau, roll), r = a.fig.root;
    r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xa, Y, Z));
    r.position.copy(hip).sub(V(0, a.d.hipH, 0).applyQuaternion(r.quaternion)).add(V(Math.sin(t * 53) * shake, Math.sin(t * 47 + 1) * shake, Math.sin(t * 59 + 2) * shake)); r.updateMatrixWorld(true);
  };
  // both fighters at world time tau; o.faces, o.aura (0..), o.trail, o.strain, o.only ('theo' | 'brute')
  const fight = (c, tau, o = {}) => {
    setup(); const dt = tau - TI, cock = cockAt(dt), after = Math.max(0, dt), strain = o.strain ?? smooth(clamp(after / 0.3));
    const out = {};
    for (const [a, face] of [[K.theo, o.faceT || 'shout'], [K.brute, o.faceB || 'roar']]) {
      if (o.only && o.only !== a.name) continue;
      a.at(0, 0, 0, 0).face(face); a.opts = a.name === 'theo' ? { wind: 1.0 } : {};
      a.pose(flyPose(a, cock, { strain, t: c.t })); place(a, tau, a.name === 'theo' ? (o.rollT ?? 0) : (o.rollB ?? 0), strain * 0.006, c.t); out[a.name] = a;
    }
    const k = o.aura ?? 1;
    for (const a of [K.theo, K.brute]) for (const j of ['uaL', 'faL', 'handL', 'uaR', 'faR', 'handR']) a.fig[j].visible = true;
    FX.auraT.set(k * (1 + 0.6 * strain)); FX.auraB.set(k * (1 + 0.6 * strain));
    const tr = o.trail ?? 1, span = 0.55;
    const wide = d => Math.max(1, (o.camD ?? 8) * 0.0065 / d);
    FX.trailT.update(s => hipOf('theo', Math.min(tau, TI) - s).hip, span, { r: 0.55 * wide(0.55), k: (o.only === 'brute' ? 0 : tr) * clamp(1 - after * 1.5) });
    FX.trailB.update(s => hipOf('brute', Math.min(tau, TI) - s).hip, span, { r: 0.8 * wide(0.8), k: (o.only === 'theo' ? 0 : tr) * clamp(1 - after * 1.5) });
    FX.streaks.update(V(0, 0, 0), X, K.camera.position, c.t, { alpha: 0 });
    FX.boom.update(o.boomT ?? -1, K.camera); FX.boom.light.intensity = o.light ?? 0; FX.boom.light.position.copy(o.lightAt || C);
    return { ...out, dt, cock, D: Dof(tau) };
  };
  const sk = c => { K.in(c, 'sky'); return sky; };
  const head = a => a.w('headC'), faceDir = a => V(0, 0, 1).applyQuaternion(a.fig.head.getWorldQuaternion(new THREE.Quaternion()));
  const out = (c, post = {}, overlay = null, o = {}) => K.out(c, { ...POST, ...post, ...(q.get('dofoff') ? { blur: 0 } : {}) }, overlay, o);
  const bars = (g, k = 1) => { const h = 128 * k; g.fillStyle = '#050307'; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h); };      // cinema bars in the fight
  const flare = (g, x, y, col, c, r0 = 46) => {          // a far flyer: a hot core and a long horizontal streak of his colour
    const r = r0 * (1 + 0.12 * Math.sin(c.t * 37)), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, `rgba(${col},0.9)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    const st = g.createLinearGradient(x - r * 5, y, x + r * 5, y); st.addColorStop(0, `rgba(${col},0)`); st.addColorStop(0.5, `rgba(${col},0.55)`); st.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = st; g.fillRect(x - r * 5, y - 2.5, r * 10, 5);
  };
  const lines = (g, x, y, c, a = 0.5, n = 60) => speedLines(g, x, y, { n, inner: 0.38, reach: 0.75, alpha: a, seed: c.f, color: '255,255,255', width: 1.3 });

  // ---- dev: the rival turning round in the sky, Theo beside him for scale --------------------------------------------------------
  const devBrute = c => {
    sk(c); setup(); const br = K.brute.at(0, 0, 0, C.y + 90).face(c.t < 5 ? 'grit' : 'roar'), th = K.theo.at(1.4, 0.3, 0, C.y + 90).face('resolve');
    br.fig.root.position.set(0, C.y + 90, 0); th.fig.root.position.set(1.4, C.y + 90, 0.3);
    br.pose({ ...P_STAND(br.d), curlL: 1, curlR: 1 }); th.pose({ ...P_STAND(th.d) });
    br.fig.root.rotation.set(0, [0, 50, 150, -30][Math.floor(c.t / 2.5)] * DEG, 0); br.fig.root.updateMatrixWorld(true); th.fig.root.updateMatrixWorld(true);
    FX.auraT.set(0); FX.auraB.set(0); FX.trailT.mesh.visible = FX.trailB.mesh.visible = false; FX.boom.update(-1, K.camera);
    const ce = c.t >= 7.5 ? V(0, C.y + 92.1, 0) : V(0.5, C.y + 91.2, 0); K.cam(c, [ce.x + 0.4, ce.y + 0.1, c.t >= 7.5 ? 1.5 : 5.2], [ce.x, ce.y, 0], c.t >= 7.5 ? 22 : 30, { hand: 0 });
    sky.aim(ce, 3); br.raw._drawn.hands(c.t >= 7.5); return out(c, { blur: 0 });
  };
  const P_STAND = d => ({ ...A.stand(d), handL: [A.dimsOf(d).sx + 0.08, d.hipH + 0.05, 0.05], handR: [-A.dimsOf(d).sx - 0.08, d.hipH + 0.05, 0.05] });

  // ---- 1. he punches out of a cloud at us ------------------------------------------------------------------------------------------
  const burst = c => {
    sk(c); const tau = c.t, f = fight(c, tau, { only: 'theo', faceT: 'resolve' }), th = f.theo, hd = head(th);
    const gap = 2.2 + 12 * (1 - smooth(clamp(tau / 0.5))), cam = fistT(Dof(tau) - gap).add(V(0, -0.35 - 0.06 * gap, -0.5 - 0.12 * gap));     // he closes on the lens
    K.cam(c, [cam.x, cam.y, cam.z], [hd.x + 0.25, hd.y + 0.05, hd.z], lerp(22, 34, smooth(clamp(tau / 0.5))), { roll: lerp(-9, 3, c.u), shake: 0.05, hand: 0.6 }); sky.aim(hd);
    return out(c, { focus: K.pos.distanceTo(hd), blur: 3, range: 2 }, g => { const [x, y] = K.px(hd); if (c.lt > 0.25) lines(g, x, y, c, 0.35); bars(g); if (c.lt < 0.1) HUD.flash(g, 1 - c.lt / 0.1); });
  };
  // ---- 2. alongside him: wind, speed, the sun on his face ------------------------------------------------------------------------
  const track = c => {
    sk(c); const tau = c.t, f = fight(c, tau, { only: 'theo', faceT: 'resolve' }), th = f.theo, hd = head(th), T = along(fistT, f.D), side = V(0, 0, 1);
    const p = hd.clone().addScaledVector(T, 2.0).addScaledVector(side, 1.35).add(V(0, 0.3, 0)), t = hd.clone().addScaledVector(T, -0.5);
    K.cam(c, [p.x, p.y, p.z], [t.x, t.y, t.z], 30, { push: 0.12, roll: -6, shake: 0.02, hand: 0.5 }); sky.aim(hd);
    FX.streaks.update(hd, T, K.pos, c.t, { speed: 60, alpha: 0.9, span: 26, spread: 1.6, inner: 1.2, tint: [0.75, 0.92, 1] });
    return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 1.2 }, g => bars(g));
  };
  // ---- 3. the rival dives through a cloud far off, an orange streak ------------------------------------------------------------------
  const reveal = c => {
    sk(c); const tau = c.t, f = fight(c, tau, { only: 'brute', faceB: 'roar' }), br = f.brute, hd = head(br);
    K.cam(c, [250, 158, 20], [hd.x, hd.y, hd.z], lerp(20, 23, c.u), { hand: 0.8 }); sky.aim(hd, 4);
    return out(c, { blur: 0, near: 1 }, g => bars(g));
  };
  // ---- 4. the rival at us, low: the roar, the muscles, the aura --------------------------------------------------------------------
  const bruteClose = c => {
    sk(c); const tau = c.t, f = fight(c, tau, { only: 'brute', faceB: 'roar' }), br = f.brute, hd = head(br), D = Dof(tau);
    const cam = fistB(D - lerp(2.1, 1.3, ease.inOut(c.u))).add(V(0, -0.75, 1.7));
    K.cam(c, [cam.x, cam.y, cam.z], [hd.x + 0.5, hd.y - 0.15, hd.z], 38, { roll: 8, shake: 0.03, hand: 0.6 }); sky.aim(hd);
    return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 1.5 }, g => { const [x, y] = K.px(hd); lines(g, x, y, c, 0.4); bars(g); });
  };
  // ---- 5, 6. eyes ------------------------------------------------------------------------------------------------------------------
  const eyes = (who, face, fov) => c => {
    sk(c); const f = fight(c, c.t, { only: who, faceT: face, faceB: face }), a = f[who], hd = head(a), fd = faceDir(a), up = V(0, 1, 0).applyQuaternion(a.fig.head.getWorldQuaternion(new THREE.Quaternion()));
    const hx = V(1, 0, 0).applyQuaternion(a.fig.head.getWorldQuaternion(new THREE.Quaternion()));
    const e = hd.clone().addScaledVector(up, who === 'theo' ? 0.0 : 0.01).addScaledVector(fd, 0.1), p = e.clone().addScaledVector(fd, who === 'theo' ? 0.92 : 0.85).addScaledVector(up, -0.24).addScaledVector(hx, who === 'theo' ? 0.2 : -0.16);     // from under the chin: the raised arm leaves the frame
    K.cam(c, [p.x, p.y, p.z], [e.x, e.y, e.z], fov, { push: 0.1, shake: 0.004, hand: 0.4 }); sky.aim(hd, 2);
    if (who === 'brute') a.raw._drawn.hands(false);
    for (const j of ['ua', 'fa', 'hand']) a.fig[j + (who === 'theo' ? 'R' : 'L')].visible = false;
    // the key cheated for the close-up (as a drawn shot would be lit): from above and left of the camera, so the face is lit and
    // the shadow is a crescent on its far side, not half the face
    const cq = K.camera.quaternion, kd = V(0, 0, 1).applyQuaternion(cq).multiplyScalar(0.72).addScaledVector(V(0, 1, 0).applyQuaternion(cq), 0.5).addScaledVector(V(1, 0, 0).applyQuaternion(cq), -0.48).normalize();
    if (cel) U.keyDir.copy(kd);
    const r = out(c, { focus: K.pos.distanceTo(e), blur: 6, range: 0.3 }, g => bars(g));
    if (cel) { sky.key.position.copy(sky.key.target.position).addScaledVector(kd, 30); sky.key.updateMatrixWorld(); }
    return r;
  };
  // ---- 7. the wide: two streaks closing over the city ------------------------------------------------------------------------------
  const converge = c => {
    sk(c); const f = fight(c, c.t, { faceT: 'shout', camD: 620, trail: 1.6 }); sky.aim(C, 4);
    K.cam(c, [14, 152, 178], [0, 143, 0], 50, { to: [[-14, 149, 160], [0, 142, 0]], hand: 0.5 });
    return out(c, { blur: 0, near: 5 }, g => {
      for (const [a, col] of [[f.theo, '150,230,255'], [f.brute, '255,170,80']]) {
        const [x, y] = K.px(a.w('hip')), r = 34 + 6 * Math.sin(c.t * 40), gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.25, `rgba(${col},0.8)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      bars(g);
    });
  };
  // ---- 8. over Theo's shoulder: the rival grows ahead; Theo draws his fist back ------------------------------------------------------
  const otsTheo = c => {
    sk(c); const f = fight(c, c.t, { faceT: 'shout', camD: 60 }), th = f.theo, hb = head(f.brute), ht = head(th);
    const p = ht.clone().add(V(-2.4, 0.55, 0.5)), tg = ht.clone().lerp(hb, 0.12); K.cam(c, [p.x, p.y, p.z], [tg.x, tg.y, tg.z], 40, { shake: 0.02, hand: 0.5 }); sky.aim(ht, 3);
    return out(c, { focus: 2.5, blur: 3, range: 3 }, g => { const [x, y] = K.px(f.brute.w('hip')); flare(g, x, y, '255,160,70', c); lines(g, x, y, c, 0.32, 50); bars(g); });
  };
  // ---- 9. over the rival's shoulder: his fist drawn back in front of us, Theo coming ---------------------------------------------------
  const otsBrute = c => {
    sk(c); const f = fight(c, c.t, { faceT: 'shout', faceB: 'roar', camD: 40 }), br = f.brute, ht = head(f.theo), hb = head(br); br.raw._drawn.hands(true);
    const p = hb.clone().add(V(2.7, 0.6, -0.55)), tg = hb.clone().lerp(ht, 0.25); K.cam(c, [p.x, p.y, p.z], [tg.x, tg.y, tg.z], 40, { shake: 0.02, hand: 0.5 }); sky.aim(hb, 4);
    return out(c, { focus: 2.8, blur: 3, range: 3 }, g => { const [x, y] = K.px(f.theo.w('hip')); flare(g, x, y, '140,225,255', c); lines(g, x, y, c, 0.32, 50); bars(g); });
  };
  // ---- 10. slow motion into the contact: lightning between the fists -----------------------------------------------------------------
  const TAUS = u => TI - 0.08 * Math.pow(1 - u, 3.5);
  const clashSlow = c => {
    sk(c); const tau = TAUS(c.u), f = fight(c, tau, { faceT: 'shout', faceB: 'roar', aura: 1 + 0.8 * c.u }); f.brute.raw._drawn.hands(true); f.theo.raw._drawn.hands(true);
    K.cam(c, [C.x + 0.3, C.y - 0.9, C.z + 6.2], [C.x, C.y + 0.35, C.z], 40, { orbit: 8, push: 0.12, hand: 0.3 }); sky.aim(C, 3);
    const fT = f.theo.w('wrR'), fB = f.brute.w('wrL');
    return out(c, { focus: K.pos.distanceTo(C), blur: 4, range: 1.5 }, g => {
      const [ax, ay] = K.px(fT), [bx, by] = K.px(fB), k = smooth(clamp((c.u - 0.5) / 0.3));
      if (k > 0) for (let i = 0; i < 3; i++) bolt(g, ax, ay + (i - 1) * 30, bx, by - (i - 1) * 30, c.f * 7 + i, { w: 3 + 2 * k, color: i % 2 ? '#FFF3D8' : '#E8FBFF', glow: i % 2 ? 'rgba(255,150,60,0.55)' : 'rgba(110,210,255,0.55)', jag: 0.3 });
      lines(g, (ax + bx) / 2, (ay + by) / 2, c, 0.3 + 0.4 * c.u, 70); bars(g);
    });
  };
  // ---- 11. impact frames ----------------------------------------------------------------------------------------------------------
  const impact = c => {
    sk(c); const f = fight(c, TI, { faceT: 'shout', faceB: 'roar', aura: 2.2, strain: 0 }); f.brute.raw._drawn.hands(true); f.theo.raw._drawn.hands(true);
    K.cam(c, [C.x + 1.3, C.y - 1.5, C.z + 3.3], [C.x, C.y + 0.1, C.z], 40, { roll: 14, hand: 0, push: 0.25 }); sky.aim(C, 3);
    const fr = Math.floor(c.lt * 30 + 1e-6);
    return out(c, { blur: 0 }, g => { const [x, y] = K.px(C); if (fr < 4) impactFrame(g, S.glc, x, y, 5 + fr, { invert: fr % 2 === 0 }); else HUD.flash(g, 1); bars(g); });
  };
  // ---- 12. the extreme wide: the explosion over the city ---------------------------------------------------------------------------
  const boomWide = c => {
    sk(c); const bt = c.t - 6.53, f = fight(c, TI + bt, { boomT: bt, aura: 0, trail: 0 });
    K.cam(c, [-120, 108, 600], [0, 150, 0], 44, { to: [[-104, 113, 535], [0, 152, 0]], shake: 8, decay: 2.2, hand: 0.5 }); sky.aim(C, 4);
    return out(c, { blur: 0, near: 10, bloom: [0.35, 0.6, day ? 1.08 : 0.95] }, g => bars(g), { set: { boom: FX.boom.update(bt, K.camera), clear: [K.pos.clone(), C], clearT: [[V(-120, 108, 600), C], [V(-104, 113, 535), C]] } });
  };
  // ---- 13. the shock comes over the rooftops at us ----------------------------------------------------------------------------------
  const shockPass = c => {
    const CAM = V(-400, 40, 430), D = CAM.distanceTo(C);
    sk(c); const bt = c.t - 6.53, f = fight(c, TI + bt, { boomT: bt, aura: 0, trail: 0 }), hit = Math.exp(-Math.abs(BOOM.shock(bt) - D) / 8);
    K.cam(c, CAM.toArray(), [0, 165, 0], 50, { drift: [0, 4, 0], shake: 0.8 + 5 * hit, hand: 0.6 }); sky.aim(C, 4); const b = FX.boom.update(bt, K.camera);
    return out(c, { blur: 0, near: 5, exposure: 1 + 0.25 * hit, bloom: [0.35, 0.6, day ? 1.08 : 0.95] }, g => { if (hit > 0.05) HUD.flash(g, hit * 0.35, '#FFF4E0'); bars(g); }, { set: { boom: { ...b, flash: b.flash + hit * 0.15 } } });
  };
  // ---- 14. the smoke clears: the two still locked, fist to fist --------------------------------------------------------------------
  const locked = c => {
    sk(c); const bt = c.t - 6.53, e = ease.inOut(c.u), f = fight(c, TI + bt, { boomT: bt, faceT: c.u > 0.55 ? { ...TF.grin, mouthO: 0.025, mouthC: 0.1, mouthW: 0.19 } : 'shout', faceB: 'strain', aura: 0.8, trail: 0 });
    f.theo.raw._drawn.hands(true); f.brute.raw._drawn.hands(true);
    // a two-shot in profile, fists in the middle, that swings round onto Theo's face as he starts to grin
    const ht = head(f.theo), piv = V(lerp(C.x, ht.x, e), lerp(C.y + 0.1, ht.y, e), lerp(C.z, ht.z, e));
    const pos = V(C.x + 0.2, C.y - 0.8, C.z + 4.9).lerp(ht.clone().add(V(1.06, -1.18, 1.06)), e);       // ends under his face, looking up at it
    K.cam(c, pos.toArray(), [piv.x + 0.1 * (1 - e), piv.y + 0.12 * (1 - e), piv.z], lerp(34, 30, e), { hand: 0.4, shake: 0.03, decay: 1 }); sky.aim(C, 3);
    FX.boom.light.intensity = 1.0 + 1.4 * Math.exp(-c.lt * 2); FX.boom.light.position.copy(piv).add(V(0.6, -0.5, 1.4));
    const b = FX.boom.update(bt, K.camera), lp = FX.boom.light.position, a0 = piv.clone().project(K.camera), a1 = lp.clone().project(K.camera);
    const ink = cel ? { ...INKP, rim: { color: '#FFA24A', K: 14, max: 10, a: 0.95, dir: [(a1.x - a0.x) * W, (a1.y - a0.y) * H] } } : undefined;      // the fire's light on their edges
    return out(c, { focus: K.pos.distanceTo(piv), blur: +(q.get('lblur') ?? 3), range: 1.2, ink }, g => { bars(g); }, { set: { boom: b } });
  };

  const devBoom = c => {
    sk(c); const bt = c.t, cd = +(q.get('camd') || 600); fight(c, TI + bt, { boomT: bt, aura: 0, trail: 0 });   // stills at t = seconds after the blast
    K.cam(c, C.clone().add(V(-120, -32, 600).normalize().multiplyScalar(cd)).toArray(), [0, 152, 0], 44, { hand: 0 }); sky.aim(C, 4);
    return out(c, { blur: 0, near: 10, bloom: [0.35, 0.6, day ? 1.08 : 0.95] }, null, { set: { boom: FX.boom.update(bt, K.camera), clear: [K.pos.clone(), C], clearT: [[K.pos.clone(), C]] } });
  };
  const devTheo = c => {      // Theo standing: turns every 2.5 s, full figure then the upper body
    sk(c); setup(); const k = Math.min(3, Math.floor(c.t / 2.5)), close = (c.t % 2.5) > 1.25, th = K.theo.at(0, 0, 0, C.y + 90).face('resolve');
    K.brute.fig.root.position.set(0, -500, 0); K.brute.fig.root.updateMatrixWorld(true);
    th.fig.root.position.set(0, C.y + 90, 0); th.pose({ ...P_STAND(th.d) }); th.fig.root.rotation.set(0, [0, 35, 90, 160][k] * DEG, 0); th.fig.root.updateMatrixWorld(true);
    FX.auraT.set(0); FX.auraB.set(0); FX.trailT.mesh.visible = FX.trailB.mesh.visible = false; FX.boom.update(-1, K.camera);
    const ce = V(0, C.y + 90 + (close ? 1.3 : 0.86), 0); K.cam(c, [0.15, ce.y + 0.05, close ? 1.45 : 3.6], ce.toArray(), 30, { hand: 0 });
    sky.aim(ce, 3); th.raw._drawn.hands(true); return out(c, { blur: 0 });
  };
  if (dev === 'brute') TL.line('c1', devBrute);
  else if (dev === 'theo') TL.line('c1', devTheo);
  else if (dev === 'boom') TL.line('c1', devBoom);
  else TL.line('c1', burst, { at: 0.8 }, track, { at: 1.45 }, reveal, { at: 2.2 }, bruteClose, { at: 2.85 }, eyes('theo', 'resolve', 15), { at: 3.4 }, eyes('brute', 'grit', 15), { at: 3.95 },
    converge, { at: 4.8 }, otsTheo, { at: 5.35 }, otsBrute, { at: 5.85 }, clashSlow, { at: 6.33 }, impact, { at: 6.53 }, boomWide, { at: 7.85 }, shockPass, { at: 8.6 }, locked);
  TL.finish();
  // ---- probe: how deep limbs go into heads, bodies and each other in the current frame (run through --eval, see README) -------------
  const SZ = { theo: { head: 0.175, ua: 0.055, fa: 0.036, fist: 0.048, body: 0.13, leg: 0.066 }, brute: { head: 0.17, ua: 0.12, fa: 0.095, fist: 0.09, body: 0.27, leg: 0.12 } };
  const segD = (p, a, b) => { const ab = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq()); return p.distanceTo(a.clone().addScaledVector(ab, u)); };
  const segSeg = (a, b, c2, d) => { let m = 1e9; for (let i = 0; i <= 12; i++) { const p = a.clone().lerp(b, i / 12); m = Math.min(m, segD(p, c2, d)); } return m; };
  globalThis.PROBE = () => {
    const out = [], on = a => a.fig.root.visible && a.fig.root.parent;
    for (const a of [K.theo, K.brute]) {
      if (!on(a)) continue; const z = SZ[a.name], w = j => a.w(j), hc = w('headC'), hip = w('hip'), nk = w('neck');
      for (const sd of ['L', 'R']) {
        const sh = w('sh' + sd), el = w('el' + sd), wr = w('wr' + sd);
        const pu = z.head + z.ua - segD(hc, sh, el), pf = z.head + z.fa - segD(hc, el, wr), ph = z.head + z.fist - hc.distanceTo(wr);
        const pb = z.body + z.fist - segD(wr, hip, nk);
        if (Math.max(pu, pf, ph) > 0.01) out.push(`${a.name} arm${sd} in head ${(100 * Math.max(pu, pf, ph)).toFixed(0)}cm`);
        if (pb > 0.03) out.push(`${a.name} hand${sd} in body ${(100 * pb).toFixed(0)}cm`);
      }
      const lg = 2 * z.leg - segSeg(w('knL'), w('anL'), w('knR'), w('anR')), lt = 2 * z.leg - segSeg(w('hjL'), w('knL'), w('hjR'), w('knR'));
      if (Math.max(lg, lt) > 0.015) out.push(`${a.name} legs cross ${(100 * Math.max(lg, lt)).toFixed(0)}cm`);
    }
    if (on(K.theo) && on(K.brute)) {
      const fT = K.theo.w('wrR'), fB = K.brute.w('wrL'), pf = SZ.theo.fist + SZ.brute.fist - fT.distanceTo(fB);
      const pa = SZ.theo.fa + SZ.brute.fa - segSeg(K.theo.w('elR'), fT, K.brute.w('elL'), fB);
      if (pf > 0.01) out.push(`fists overlap ${(100 * pf).toFixed(0)}cm`); if (pa > 0.01) out.push(`forearms overlap ${(100 * pa).toFixed(0)}cm`);
      for (const [a, b] of [[K.theo, K.brute], [K.brute, K.theo]]) { const z = SZ[b.name], d = SZ[a.name].fist + z.head - a.w(a.name === 'theo' ? 'wrR' : 'wrL').distanceTo(b.w('headC')); if (d > 0) out.push(`${a.name} fist in ${b.name} head`); }
    }
    return out.join('; ');
  };

  // ---- sound: no voice, music and effects carry it ----------------------------------------------------------------------------------
  if (!dev) cues.push(
    { t: 0, sfx: 'music', id: 'clash', gain: 0.7, to: 6.33 }, { t: 7.3, sfx: 'music', id: 'after', gain: 1, to: 10 },
    { t: 0, sfx: 'air', gain: 2.2, to: 6.33 }, { t: 6.53, sfx: 'air', gain: 2.6, to: 10 },
    { t: 0.0, sfx: 'fwump', gain: 0.8 }, { t: 0.08, sfx: 'whoosh', seed: 1, dur: 0.65, f0: 300, f1: 3000, gain: 1.2 },
    { t: 0.8, sfx: 'whoosh', seed: 2, dur: 0.5, gain: 0.8 },
    { t: 1.55, sfx: 'fwump', gain: 0.6 }, { t: 1.6, sfx: 'whoosh', seed: 3, dur: 0.6, f0: 200, f1: 1500, gain: 0.6 }, { t: 1.6, sfx: 'thunder', gain: 0.3 },
    { t: 2.2, sfx: 'whoosh', seed: 4, dur: 0.6, f0: 220, f1: 1800, gain: 1.1 },
    { t: 2.85, sfx: 'shing', f: 2600, gain: 0.8 }, { t: 3.4, sfx: 'shing', f: 1900, gain: 0.8 },
    { t: 3.95, sfx: 'whoosh', seed: 5, dur: 0.85, f0: 300, f1: 2200, gain: 0.8 },
    { t: 4.8, sfx: 'riser', dur: 1.45, gain: 0.8 }, { t: 5.35, sfx: 'whoosh', seed: 6, dur: 0.5, gain: 0.5 },
    { t: 5.85, sfx: 'inhale', dur: 0.45, gain: 0.6 }, { t: 6.05, sfx: 'zap', dur: 0.28, gain: 0.7 },
    { t: 6.33, sfx: 'impact', gain: 1.0 }, { t: 6.33, sfx: 'thud', gain: 1.0 },
    { t: 6.53, sfx: 'boom', gain: 1.0 }, { t: 6.6, sfx: 'thunder', gain: 1.0 }, { t: 7.3, sfx: 'thunder', seed: 62, gain: 0.7 },
    { t: 8.12, sfx: 'impact', seed: 44, gain: 0.55 }, { t: 8.15, sfx: 'thud', gain: 0.7 }, { t: 8.2, sfx: 'clatter', gain: 0.5 },
    { t: 8.6, sfx: 'zap', dur: 1.4, seed: 224, gain: 0.45 });
  return { duration: TL.duration, cues: cues.sort((a, b) => a.t - b.t), shots: TL.shots, frame: (t, f) => TL.frame(t, f) };
}
