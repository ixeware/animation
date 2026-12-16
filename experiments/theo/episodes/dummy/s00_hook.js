// 0 · One order (lines 001-013): the hook. The thousand attack and the three blows land, then he is standing one step to the left
// with his hands in his pockets. Cut before he moves.
import { V, THREE, A, HUD, CH, FX, HR, W, H, DEG, TAU, clamp, lerp, smooth, noise1, ease, pulse, SD, POSES, SPOT, standPose, speedLines, burstStar, inkBurst } from './kit.js';
import { hash } from '../../engine/util.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];
// the fire: from the palms of a student at the west 10-yard line to the spot
const FIRE_A = V(SPOT.fire[0] + 0.7, 1.32, 0), FIRE_B = V(1.6, 1.0, 0), FIRE_V = 46, FIRE_L = FIRE_A.distanceTo(FIRE_B);
// the bus: thrown from the east end, it comes down nose first on the spot and tumbles on west along the lane of glass
const LIFT = { x: 37, z: 0.35, rot: -90 }, BUS0 = V(LIFT.x - 1.5, 3.4, LIFT.z), BUS1 = V(0.5, 1.5, 0.35), APEX = 12, WRECK = V(-12.5, 1.25, 0.45);
// the light: from Cade's palm, over the spot at head height, into the scoreboard
const PALM = V(SPOT.cade[0] - 0.62, 1.4, SPOT.cade[1] - 0.2);
const CRATER = V(0.25, 0, 0.2);

// a bolt of lightning between two points of the screen, redrawn on twos
function bolt(g, x0, y0, x1, y1, seed, { w = 5, color = '#BDF3FF', jag = 0.16, n = 7 } = {}) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const u = i / n, o = (hash(seed * 7.1 + i * 3.3) - 0.5) * 2 * jag * L * Math.sin(u * Math.PI + 0.3); pts.push([x0 + dx * u - dy / L * o, y0 + dy * u + dx / L * o]); }
  pts.push([x1, y1]);
  g.save(); g.lineJoin = 'miter'; g.lineCap = 'round';
  for (const [col, lw, al] of [[color, w * 3.2, 0.35], [color, w * 1.7, 0.9], ['#FFFFFF', w * 0.75, 1]]) { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  g.restore();
}

export function add(K) {
  const TL = K.TL;
  const risen = (p, t, o) => POSES.rise(p, t, o, 1, 1);
  const firePose = (d, k = 1) => { const sh = A.dimsOf(d), z = lerp(0.2, sh.arm * 0.93, k);
    return { ...standPose(d, { lean: 10 }), hip: [0, d.hipH - 0.06, 0.02], handL: [0.1, sh.shY - 0.05, z], handR: [-0.1, sh.shY - 0.05, z], elbowL: [1, -0.4, 0], elbowR: [-1, -0.4, 0], fingersL: [0.2, 0.9, 0.3], fingersR: [-0.2, 0.9, 0.3], palmL: [0, 0, 1], palmR: [0, 0, 1],
      curlL: 0.05, curlR: 0.05, spreadL: 1, spreadR: 1, footL: [d.hipW + 0.04, d.ankleH, 0.2], footR: [-d.hipW - 0.04, d.ankleH, -0.24], head: [-4, 0, 0] }; };
  // the bus on its way: u 0..1 along the arc, nose along the path, rolled by `roll` radians. Returns its centre
  const busAt = (st, u, roll = 0) => {
    const b = st.bus.root, p = BUS0.clone().lerp(BUS1, u), v = BUS1.clone().sub(BUS0); b.visible = true; p.y += APEX * 4 * u * (1 - u); v.y += APEX * 4 * (1 - 2 * u); v.normalize();
    b.scale.set(1, 1, 1); b.quaternion.setFromUnitVectors(V(0, 0, 1), v); b.rotateZ(roll); b.position.copy(p).addScaledVector(V(0, 1, 0).applyQuaternion(b.quaternion), -1.6); return p;
  };
  // the wreck where it came to rest: on its side across the lane, its front crushed
  const wreck = st => { const b = st.bus.root; b.visible = true; b.scale.set(1, 1, 0.78); b.rotation.set(0, -1.25, Math.PI / 2 - 0.08, 'YXZ'); b.position.copy(WRECK); };
  // smoke that has been rising for a while: from the spot, the wreck, the stump of the scoreboard
  const smoke = (st, t, { spot = 1, bus = 1, board = 1 } = {}) => {
    const cl = st.cloud, T = t + 20;
    if (spot) FX.column(cl, T, V(0.3, 0.1, 0.2), { rate: 7, rise: 4.2, spread: 1.1, size: 1.7 * spot, life: 5.5, seed: 11, lean: [0.1, 0.05] });
    if (bus) { FX.column(cl, T, V(WRECK.x, 1.6, WRECK.z), { rate: 6, rise: 3.8, spread: 2.2, size: 2.1 * bus, life: 6, seed: 23, lean: [0.12, 0.03], tone: FX.TONES.dark, tone2: FX.TONES.soot }); FX.column(cl, T, V(WRECK.x + 2, 1.2, WRECK.z + 0.3), { rate: 5, rise: 1.6, spread: 1.0, size: 0.8, life: 0.9, seed: 29, heat: 1.1, ink: 0, cool: 1.2 }); }
    if (board) FX.column(cl, T, V(SD.board.x + 1, 6.5, 2), { rate: 5, rise: 4.5, spread: 3.5, size: 3.2 * board, life: 7, seed: 37, lean: [0.1, 0.06], tone: FX.TONES.dark });
  };
  // everything the three blows left behind; returns the stadium's options
  const after = (st, t, o = {}) => { st.crater.group.visible = true; st.crater.group.position.copy(CRATER); wreck(st); smoke(st, t, o); return { glass: 1, heat: o.heat ?? 0.08, cut: 1, cutGlow: 0 }; };
  // the spot still burning after the fire, thick enough at the ground to hide a man
  const burning = (st, c, k = 1) => {
    FX.column(st.cloud, c.t + 9, V(0.5, 0.2, 0), { rate: 8, rise: 4, spread: 1.3, size: 1.8 * k, life: 4.5, seed: 7, tone: FX.TONES.dark, tone2: FX.TONES.soot });
    FX.column(st.cloud, c.t + 9, V(0.4, 0.5, 0), { rate: 7, rise: 0.7, spread: 1.5, size: 1.25 * k, life: 2.6, seed: 9, tone: FX.TONES.smoke, tone2: FX.TONES.dark, grow: 0.7 });
    FX.column(st.cloud, c.t + 9, V(0.5, 0.3, 0), { rate: 10, rise: 2.4, spread: 1.0, size: 1.0 * k, life: 0.8, seed: 8, heat: 1.15, ink: 0, cool: 1.3 });
  };

  // ---- 001  A thousand superheroes. One order. And you. ---------------------------------------------------------------------------
  // the north block gets to its feet in a wave, every hand lit
  const SPARKS = [503, 511, 519, 532, 540, 548, 561, 570, 583, 591, 604, 612, 627, 638, 655, 668, 689, 702], BOLTS = [507, 536, 566, 595, 620, 649];
  const rise = c => {
    const st = K.in(c, 'stadium', { near: 2 });
    const when = se => 0.04 + 0.016 * (se.x - 1) + 0.2 * (se.row / 9) * 0.4;
    K.crowd((p, t, o, se) => { const k = clamp((c.lt - when(se) - 0.16 * p.ph) / 0.26); POSES.rise(p, t, o, k, k); });
    for (const i of SPARKS) { const se = st.seats[i], t0 = when(se) + 0.3; if (c.lt > t0) FX.column(st.cloud, c.lt, V(se.x + 0.1, se.y + 2.25, se.z + 0.25), { t0, rate: 20, rise: 3.2, spread: 0.1, size: 0.42, life: 0.4, heat: 1.25, ink: 0, cool: 1.15, seed: i, lean: [0, 0], grow: 0.5 }); }
    K.cam(c, [-7, 2.7, -14.5], [8, 5.5, -38], 24, { push: 0.07, ease: ease.out, shake: 0.03 * clamp(c.lt / 0.5) });
    return K.out(c, { bloom: [0.5, 0.5, 1.15] }, g => {
      for (const i of BOLTS) { const se = st.seats[i], t0 = when(se) + 0.32, ph = Math.floor((c.lt - t0) * 15); if (c.lt < t0 || (ph + i) % 3 === 0) continue;
        const a = K.px(V(se.x, se.y + 2.2, se.z + 0.2)), b = K.px(V(se.x + (hash(i) - 0.5) * 3, se.y + 5.5 + hash(i * 3) * 2.5, se.z)); bolt(g, a[0], a[1], b[0], b[1], i + ph, { w: 4 }); }
    }, { set: { cheer: 0 } });
  };
  // over their shoulders: the one they are all looking at
  const wide = c => {
    K.in(c, 'stadium', { near: 2.5 });
    K.theo.at(SPOT.x, SPOT.z, SPOT.rot).pose(K.pocket()).face('deadpan');
    K.crowd(risen);
    K.cam(c, [9, 9.4, 46.5], [-1.5, 0.4, -4], 37, { push: 0.06, ease: ease.out });
    return K.out(c, { bloom: [0.5, 0.5, 1.15] }, null, { set: { cheer: 0 }, focus: [0, 0], shadowBox: 16 });
  };
  const order = c => {
    K.in(c, 'stadium');
    const cr = K.crane.at(13, 1.5, -90).face('order'), d = cr.d, hy = A.dimsOf(d).headY, k = ease.out(clamp(c.lt / 0.14));
    cr.pose({ ...A.point(d, 'L', [0.12, lerp(-0.5, -0.02, k), 1]), handR: [-0.05, hy - 0.215, 0.15], elbowR: [-1, -0.7, 0.1], fingersR: [0.9, 0.15, 0.3], palmR: [0.2, 0, -1], curlR: [0, 0.46, 0.5, 0.47, 0.39], head: [-5, 0, 0], chest: [-5, 0, 0] });
    K.give('mic', HR.makeMic, cr.fig.handR, [0.04, 0.066, 0.05]);
    K.crowd(risen);
    const hd = cr.w('headC');
    K.cam(c, [10.5, 1.0, 0.15], [hd.x, hd.y - 0.07, hd.z], 27, { push: 0.14, ease: ease.out });
    return K.out(c, { blur: 4, range: 0.3 }, null, { key: KEYR });
  };
  const you = c => {
    K.in(c, 'stadium');
    const th = K.theo.at(SPOT.x, SPOT.z, SPOT.rot).pose(K.pocket()).face('deadpan');
    K.crowd(risen);
    const hd = th.w('headC');
    K.cam(c, [8.2, 0.8, 1.6], [0, 1.2, 0], 30, { to: [[3.0, 1.3, 0.6], [hd.x, hd.y - 0.04, hd.z]], ease: ease.out });
    return K.out(c, { blur: 3, range: 0.35 }, null, { key: KEY });
  };
  TL.line('l001', rise, 'superheroes', wide, 'one', order, 'and', you);

  // ---- 002  First, the fire. It turns forty yards of grass to glass. -------------------------------------------------------------
  const ignite = c => {
    const st = K.in(c, 'stadium');
    const s = K.s0.at(SPOT.fire[0], SPOT.fire[1], 90).face('fierce').pose(firePose(K.s0.d, ease.out(clamp(c.lt / 0.16))));
    FX.stream(st.cloud, c.lt, FIRE_A, FIRE_B, { t0: 0.14, speed: FIRE_V, n: 190, size: [0.3, 2.3] });
    K.crowd(risen);
    const hd = s.w('headC');
    K.cam(c, [-34.3, 1.05, 3.5], [hd.x + 0.5, hd.y - 0.16, hd.z], 30, { push: 0.1, shake: 0.035, from: 0.14 });
    return K.out(c, { bloom: [0.4, 0.5, 1.25] }, null, { key: [0.8, 0.25, 0.45], flash: 0.5 * pulse(c.lt, 0.14, 0.12), flashColor: '#FFE9B8', set: { glass: clamp((c.lt - 0.2) * FIRE_V / FIRE_L), heat: 1 } });
  };
  const torrent = c => {
    const st = K.in(c, 'stadium', { near: 2 });
    K.theo.at(SPOT.x, SPOT.z, SPOT.rot).pose(K.pocket()).face('deadpan');
    K.s0.at(SPOT.fire[0], SPOT.fire[1], 90).pose(firePose(K.s0.d, 1)).face('fierce');
    const tf = c.lt + 0.3, head = clamp(tf * FIRE_V / FIRE_L), hit = FIRE_L / FIRE_V;
    FX.stream(st.cloud, tf, FIRE_A, FIRE_B, { t0: 0, speed: FIRE_V, n: 300, size: [0.35, 2.4] });
    FX.burst(st.cloud, tf, V(0.6, 1.2, 0), { t0: hit, n: 46, speed: 16, size: 1.9, life: 1.2, up: 0.9, heat: 1.25, cool: 1.6, tone: FX.TONES.soot, ink: 0 });
    K.crowd(risen);
    K.cam(c, [-17, 6.5, 31], [-15, 1.2, 0], 34, { to: [[-5, 4.6, 22], [-2.5, 1.3, 0]], lin: true, shake: 0.06 });
    return K.out(c, { bloom: [0.4, 0.5, 1.25] }, null, { set: { glass: head * 0.98, heat: 1 }, flash: 0.6 * pulse(tf, hit, 0.16), flashColor: '#FFE9B8' });
  };
  // from behind the boy who did it: the lane of glass he left, cooling, and what is burning at its end
  const glass = c => {
    const st = K.in(c, 'stadium', { near: 1 });
    const k = ease.out(clamp(c.lt / 0.5)), d = K.s0.d, sh = A.dimsOf(d);
    K.s0.at(SPOT.fire[0], SPOT.fire[1], 90).face('grin').pose({ ...standPose(d, { lean: lerp(10, 2, k) }), handL: [0.16, lerp(sh.shY - 0.05, sh.shY - 0.42, k), lerp(sh.arm * 0.93, 0.36, k)], handR: [-0.16, lerp(sh.shY - 0.05, sh.shY - 0.42, k), lerp(sh.arm * 0.93, 0.36, k)], elbowL: [1, -0.6, 0], elbowR: [-1, -0.6, 0], fingersL: [0.1, 0.8, 0.5], fingersR: [-0.1, 0.8, 0.5], palmL: [0, 0.3, 1], palmR: [0, 0.3, 1], curlL: 0.1, curlR: 0.1 });
    const wl = K.s0.w('wrL'), wr = K.s0.w('wrR');
    FX.wisp(st.cloud, c.lt + 2, V(wl.x + 0.1, wl.y + 0.1, wl.z), { seed: 3, size: 0.09, rise: 0.8 }); FX.wisp(st.cloud, c.lt + 2, V(wr.x + 0.1, wr.y + 0.1, wr.z), { seed: 5, size: 0.09, rise: 0.8 });
    FX.burst(st.cloud, c.lt + 0.35, V(0.6, 1.0, 0), { t0: 0, n: 60, speed: 12, size: 2.2, life: 2.8, up: 1, heat: 1.2, cool: 1.0, tone: FX.TONES.soot, tone2: FX.TONES.dark, ink: 0.6, rise: 1.3 });
    FX.column(st.cloud, c.lt + 6, V(0.5, 0.2, 0), { rate: 8, rise: 4.5, spread: 1.3, size: 2.0, life: 4.5, seed: 7, tone: FX.TONES.dark, tone2: FX.TONES.soot });
    for (let i = 0; i < 6; i++) FX.column(st.cloud, c.lt + 3, V(-27 + i * 4.4, 0.1, (i % 2 ? 0.45 : -0.45)), { rate: 5, rise: 1.3, spread: 0.3, size: 0.3, life: 1.5, seed: 50 + i, tone: FX.TONES.pale, tone2: FX.TONES.steam, ink: 0.7 });
    K.crowd(risen);
    K.cam(c, [-43.5, 5.6, 3.6], [-14, 0.2, -0.6], 36, { push: 0.05, lin: true });
    return K.out(c, { bloom: [0.4, 0.5, 1.25] }, g => {
      const p = clamp((c.lt - 0.2) / 0.45); if (p <= 0) return;      // the measure beside the lane
      const P = x => K.px(V(x, 0.02, 2.6)), a = P(-36.6), b = P(lerp(-36.6, 0, ease.out(p)));
      g.save(); g.lineCap = 'round';
      for (const [col, w] of [[HUD.INK, 17], ['#FFFFFF', 8]]) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash([30, 26]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); for (const q of [a, b]) { g.beginPath(); g.moveTo(q[0] - 26, q[1] + 4); g.lineTo(q[0] + 26, q[1] - 4); g.stroke(); } }
      g.restore();
      HUD.label(g, '40 YARDS', W * 0.71, H * 0.66, 170, { pop: ease.out(clamp((c.lt - 0.42) / 0.18)), rot: -0.05 });
    }, { key: KEYR, set: { glass: 1, heat: lerp(0.85, 0.12, ease.out(c.u)) } });
  };
  TL.line('l002', ignite, 'fire', torrent, 'yards', glass);

  // ---- 003  Then the team bus. Somebody throws it. ----------------------------------------------------------------------------------
  const lift = c => {
    const st = K.in(c, 'stadium');
    const s = K.s1.at(LIFT.x, LIFT.z, LIFT.rot).face('strain'), d = s.d, bob = 0.02 * Math.sin(c.lt * 10), wd = clamp((c.lt - (c.dur - 0.42)) / 0.42), dip = 0.2 * Math.sin(wd * Math.PI) - 0.05 * wd;
    s.pose({ ...A.armsUp(d, { spread: 0.36, k: 0.97, lean: -5 + 16 * wd, head: -12 }), hip: [0, d.hipH - 0.09 + bob - dip, 0], footL: [d.hipW + 0.17, d.ankleH, 0.1], footR: [-d.hipW - 0.17, d.ankleH, -0.1], curlL: 0.12, curlR: 0.12 });
    const b = st.bus.root; b.visible = true; b.scale.set(1, 1, 1); b.rotation.set(-0.08 - 0.12 * Math.sin(wd * Math.PI), LIFT.rot * DEG, 0.025 * Math.sin(c.lt * 7), 'YXZ'); b.position.set(LIFT.x - 1.6 * ease.in(wd), 1.72 + bob - dip + 0.9 * ease.in(wd), LIFT.z);
    K.crowd(risen); burning(st, c);
    K.cam(c, [28.6, 0.75, 10.2], [35.6, 2.9, 0.3], 44, { push: 0.07, shake: 0.02 });
    return K.out(c, {}, null, { key: KEY, set: { glass: 1, heat: 0.3 }, shadowBox: 22 });
  };
  // from the air above the field: it is coming this way
  const fly = c => {
    const st = K.in(c, 'stadium', { near: 0.6 });
    const u = lerp(0.3, 0.61, ease.in(c.u) * 0.35 + c.u * 0.65), p = busAt(st, u, lerp(-0.55, 0.3, c.u));
    K.crowd(risen); burning(st, c);
    K.cam(c, [9.6, 12.4, -2.4], [p.x, p.y + 0.2, p.z], 46, { hand: 2, roll: 0.1 });
    return K.out(c, {}, g => { const [x, y] = K.px(p); speedLines(g, x, y, { n: 80, inner: 0.34, reach: 0.9, alpha: 0.8, seed: 3 + (c.f >> 1) }); }, { set: { glass: 1, heat: 0.28 }, focus: [p.x, p.z], shadowBox: 22 });
  };
  const HIT = 0.2;      // seconds into the shot the bus lands
  const impact = c => {
    const st = K.in(c, 'stadium', { near: 1 });
    const tau = c.lt - HIT, at = V(0.4, 0.3, 0.3);
    burning(st, c, tau < 0 ? 1 : Math.max(0, 1 - tau / 0.15));
    if (tau < 0) busAt(st, lerp(0.84, 1, c.lt / HIT), 0.42);
    else {      // nose in the ground, the tail goes over, then it rolls on west
      const b = st.bus.root, e = clamp(tau / 1.3), x = lerp(BUS1.x, WRECK.x, ease.out(e)); b.visible = true; b.scale.set(1, 1, lerp(1, 0.78, clamp(tau / 0.08)));
      b.rotation.set(lerp(0.62, 0.62 + 4.1, ease.out(e)), -Math.PI / 2, 0.42 + 0.5 * e, 'YXZ'); b.position.set(x, 1.6 + 2.6 * Math.abs(Math.sin(e * Math.PI * 1.5)) * (1 - e), 0.4);
      st.crater.group.visible = true; st.crater.group.position.copy(CRATER);
      FX.burst(st.cloud, tau, at, { n: 64, speed: 24, size: 1.9, life: 1.8, up: 0.32, tone: FX.TONES.dust, tone2: FX.TONES.pale, rise: 0.9, drag: 2.6, seed: 12 });      // the ring of dust along the ground
      FX.burst(st.cloud, tau, V(0.4, 1.0, 0.3), { n: 30, speed: 13, size: 2.1, life: 2.0, up: 1, tone: FX.TONES.smoke, tone2: FX.TONES.dark, rise: 2.2, seed: 15 });      // what goes up
      FX.burst(st.cloud, tau, V(0.4, 1.2, 0.3), { n: 16, speed: 9, size: 1.5, life: 0.7, up: 1, heat: 1.3, cool: 3.5, tone: FX.TONES.soot, ink: 0, seed: 17 });         // a core of fire
      st.turf.update(tau, V(0.4, 0.2, 0.3), { speed: 19, up: 1, g: 16 });
    }
    K.crowd(risen);
    K.cam(c, [7.5, 1.3, 9.5], [-1.5, 2.4, 0], 42, { shake: 0.24, decay: 4.2, from: HIT });
    return K.out(c, {}, g => { if (tau >= 0 && tau < 0.2) { const [x, y] = K.px(V(0.4, 0.6, 0.3)); inkBurst(g, x, y, 120 + tau * 2600, 320 + tau * 4200, 5, { n: 22, alpha: 1 - tau / 0.2, lw: 9 }); } },
      { set: { glass: 1, heat: 0.25 }, flash: pulse(c.lt, HIT, 0.1), shadowBox: 18 });
  };
  TL.line('l003', lift, 'somebody', fly, { at: 2.01 }, impact);

  // ---- 004  Then the light that has won every final this school ever held. It cuts the scoreboard in half. ----------------------------
  // Cade: his speech in his left hand, his eyes on it; the right palm comes up (k 0..1) towards the spot
  const cadePose = (d, k = 1) => { const sh = A.dimsOf(d), z = lerp(0.12, sh.arm * 0.95, k), y = lerp(sh.shY - 0.52, sh.shY + 0.02, k);
    return { ...standPose(d, { lean: 1 }), handR: [-sh.sx - 0.02, y, z], elbowR: [-1, -0.5, 0], fingersR: [-0.1, 0.95, 0.25], palmR: [0, 0, 1], curlR: 0.04, spreadR: 0.8,
      handL: [0.2, sh.shY - 0.24, 0.3], elbowL: [1, -0.8, -0.1], fingersL: [-0.35, 0.8, 0.35], palmL: [-0.5, 0.25, -0.8], curlL: [0.1, 0.5, 0.55, 0.6, 0.6], head: [17, 16, 0], chest: [0, 5, 0] }; };
  const cadeIn = (c, k = 1, face = 'smug') => { const cd = K.cade.at(SPOT.cade[0], SPOT.cade[1], -90).face({ ...HR.CADE[face], lookY: -0.6, lookX: 0.25, lidDrop: 0.45 }).pose(cadePose(K.cade.d, k)); K.give('cards', HR.makeCards, cd.fig.handL, [-0.02, 0.085, 0.03], [0.2, 0, 1.2]); return cd; };
  const palmAt = cd => { const p = cd.w('wrR'); return V(p.x - 0.1, p.y + 0.07, p.z); };
  // the spot after the bus: crater, the wreck on the lane, smoke (no scoreboard yet)
  const spotB = (st, c) => { st.crater.group.visible = true; st.crater.group.position.copy(CRATER); wreck(st); smoke(st, c.t, { board: 0 }); return { glass: 1, heat: 0.15 }; };
  const cade = c => {
    const st = K.in(c, 'stadium');
    const cd = cadeIn(c, ease.inOut(clamp((c.lt - 0.3) / 0.6))), sp = spotB(st, c);
    K.crowd(risen);
    K.cam(c, [5.7, 1.4, 3.5], [6.2, 1.36, -0.25], 26, { push: 0.08 });
    return K.out(c, { blur: 3.5, range: 0.3 }, null, { key: [-0.75, 0.4, 0.5], set: sp });
  };
  const charge = c => {
    const st = K.in(c, 'stadium');
    const cd = cadeIn(c, 1), p = palmAt(cd), fire = c.lt > c.dur - 0.1, ch = ease.in(clamp(c.lt / (c.dur - 0.1)));
    st.beam.set(p, V(p.x - 60, p.y + 7.3, p.z + 9.5), { k: fire ? 1 : 0, t: c.t, charge: ch, hitK: 0, r: 0.11 });
    K.crowd(risen);
    K.cam(c, [4.2, 1.34, -1.25], [p.x + 0.35, p.y + 0.07, p.z + 0.1], 30, { push: 0.14, shake: 0.012 * ch });
    return K.out(c, { blur: 5, range: 0.22, bloom: [0.45, 0.45, 1.3] }, null, { key: KEYR, flash: fire ? 0.85 : 0, flashColor: '#FFF4C8' });
  };
  const beamgo = c => {
    const st = K.in(c, 'stadium', { near: 0.5 });
    const cd = cadeIn(c, 1, 'aim'), p = palmAt(cd), hit = st.board.cutPoint(0.02), sp = spotB(st, c);
    st.beam.set(p, hit, { k: 1, t: c.t, charge: 1, hitK: 3, r: 0.17 });
    K.crowd(risen);
    K.cam(c, [10.4, 2.0, 5.6], [-22, 4.6, 1.5], 38, { push: 0.02, shake: 0.03 });
    return K.out(c, { bloom: [0.45, 0.45, 1.3] }, null, { key: KEY, set: sp, flash: 0.5 * pulse(c.lt, 0, 0.12), flashColor: '#FFF4C8' });
  };
  const cut = c => {
    const st = K.in(c, 'stadium', { near: 2 });
    const sw = ease.inOut(clamp((c.lt - 0.05) / (c.dur * 0.75))), hit = st.board.cutPoint(lerp(0.02, 0.98, sw)), sp = spotB(st, c);
    st.beam.set(V(PALM.x, PALM.y, PALM.z), hit, { k: sw < 1 ? 1 : 0, t: c.t, charge: 0, hitK: 1.8, r: 0.3 });
    K.crowd(risen);
    K.cam(c, [-33, 10.4, 0.6], [SD.board.x, SD.board.y - 0.3, 0], 34, { push: 0.05, shake: 0.03 });
    return K.out(c, { bloom: [0.45, 0.45, 1.3] }, null, { set: { ...sp, cut: 0.02 * sw, cutGlow: 1, cutSweep: sw } });
  };
  const slide = c => {
    const st = K.in(c, 'stadium', { near: 2 });
    const k = ease.in(clamp(c.lt / (c.dur * 0.82))), land = c.dur * 0.72, sp = spotB(st, c);
    st.shards.update(c.lt - 0.1, st.board.cutPoint(0.5), { speed: 9, up: 0.5, g: 12, dir: V(1, 0, 0), spread: 0.9 });
    if (c.lt > land) FX.burst(st.cloud, c.lt - land, V(SD.board.x + 6, 0.5, 2), { n: 50, speed: 15, size: 2.6, life: 2.0, up: 0.7, tone: FX.TONES.dust, tone2: FX.TONES.smoke });
    K.crowd(risen);
    K.cam(c, [-37, 2.6, 15], [SD.board.x + 2, 8.2, 0], 38, { push: 0.04, shake: 0.14, decay: 3, from: land });
    return K.out(c, {}, null, { set: { ...sp, cut: 0.02 + 0.98 * k, cutGlow: 1 - 0.7 * k } });
  };
  TL.line('l004', cade, 'won', charge, 'school', beamgo, 'it', cut, 'scoreboard', slide);

  // ---- 005  Thirty thousand people watch the smoke. Live. -----------------------------------------------------------------------------
  const stands = c => {
    const st = K.in(c, 'stadium', { near: 1 });
    const sp = after(st, c.t);
    K.crowd(risen);
    K.cam(c, [9, 1.5, 21], [-6, 9, -34], 36, { push: 0.03, drift: [1.2, 0, 0], lin: true });
    return K.out(c, {}, null, { set: { ...sp, cheer: 0 } });
  };
  const live = c => {
    const st = K.in(c, 'stadium', { near: 3 });
    const sp = after(st, c.t);
    K.crowd(risen);
    K.cam(c, [34, 27, 44], [-7, 1, 0], 30, { push: 0.05, lin: true, hand: 2.5 });
    return K.out(c, { sat: 0.92 }, g => {      // the broadcast's frame
      g.save(); g.fillStyle = 'rgba(8,10,24,0.82)'; g.fillRect(0, H - 150, W, 150); g.fillStyle = '#F2B92E'; g.fillRect(0, H - 150, W, 8);
      g.fillStyle = '#D9362F'; g.beginPath(); g.roundRect(70, 64, 190, 84, 10); g.fill(); g.fillStyle = '#FFFFFF'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '62px Anton'; g.fillText('LIVE', 178, 110);
      if ((c.f >> 3) & 1) { g.beginPath(); g.arc(92, 106, 9, 0, TAU); g.fill(); }
      g.textAlign = 'left'; g.font = '54px Anton'; g.fillStyle = '#F2B92E'; g.fillText('HH NEWS 7', 70, H - 78); g.fillStyle = '#FFFFFF'; g.font = '50px Bebas'; g.fillText('GRADUATION DAY  ·  HARBOR HILL ACADEMY  ·  30,000 IN THE STANDS', 350, H - 76);
      g.fillStyle = 'rgba(8,10,24,0.82)'; g.beginPath(); g.roundRect(W - 290, 64, 220, 84, 10); g.fill(); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.font = '46px Elite'; g.fillText('4:07 PM', W - 180, 108); g.restore();
    }, { set: { ...sp, cheer: 0 } });
  };
  TL.line('l005', stands, 'live', live);
}
