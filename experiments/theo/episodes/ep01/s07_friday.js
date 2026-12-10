// VII · Friday, 4:07 PM (lines 082-092): the first rain all week. Mia under the awning, a bag of clean towels and a question;
// the save; a horn; Dev on the crosswalk with two burritos; the van. Loop time tau runs from the save (0) to the hit (3 s).
import { lerpE } from '../../engine/faces.js';
import { V, A, P, HUD, TF, W, H, TAU, ST, LOOP, DEG, clamp, lerp, smooth, ease, pulse, mixPose, lensRain } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
const TX = ST.theo[0], TZ = ST.theo[2], CY = ST.CURB, MX = -2.2, TO_MIA = -72;
const NERV = { ...TF.curious, mouthW: 0.14, mouthC: 0.03, mouthO: 0.02, sweat: 1, bags: 0.3 };      // he has a question
const AWK = { ...TF.grin, lid: 0.05, sweat: 1 };                                                     // "nothing!"
const SAD = { ...P.DEV.look, browIn: 0.5, browOut: 0.4, lidDrop: 0.22, mw: 0.12, smile: -0.05, open: 0 };

export function add(K) {
  const { TL, cam } = K, C = K.camera, T = K.time;
  const rainFx = (g, c, a = 0.12) => lensRain(g, c.t, { alpha: a });
  // Gull Street on Friday at loop time tau. Before the save (tau < 0) Dev and the van are not in the street yet.
  // turn: 0 = Theo faces Mia, 1 = he has turned round to the crosswalk (by way of the street)
  const fri = (c, { tau = -1, turn = 0, face = NERV } = {}) => {
    const L = K.loop(c, { tau: Math.max(0, tau) });
    if (tau < 0) { K.dev.off(); K.van.root.visible = false; }
    const th = K.theo.at(TX, TZ, TO_MIA - (360 + TO_MIA - LOOP.run / DEG) * turn, CY).face(face).pose(K.firm); th.raw.holdBag('R'); th.opts = { wind: 0.12 };
    return { ...L, th, mia: K.mia, dev: K.dev };
  };
  const up = (th, h = 0.5, side = 'L') => ({ ...A.holdUp(th.d, side, { h, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, side === 'L' ? 10 : -10, 0], chest: [-2, side === 'L' ? 5 : -5, 0] });
  const upF = (th, h = 0.5) => ({ ...up(th, h), head: [-3, -8, 0], chest: [-2, 0, 0] });      // the ticket up, his face to the street side
  // Mia at the edge of the dry with her book; k: she looks up at the rain
  const alone = (c, k = 0) => { fri(c); K.theo.off(); const mia = K.mia.at(MX, 5.55, 176, CY).face(lerpE({ ...P.MIA.calm, lookY: -0.09, lidDrop: 0.42 }, P.MIA.warm, k)); mia.pose({ ...K.miaWait(mia.d), head: [lerp(16, -8, k), lerp(0, 8, k), 0] }); return mia; };
  // a hand-lettered tag with a tick to the thing it names
  const tag = (g, text, x, y, ax, ay, t, size = 62) => {
    if (t < 0) return; const k = ease.out(clamp(t / 0.16));
    g.save(); g.globalAlpha = k; g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 22, y); g.lineTo(lerp(x - 22, ax, 0.85 * k), lerp(y, ay, 0.85 * k)); g.stroke(); g.restore();
    HUD.label(g, text, x, y, size, { align: 'left', pop: k, rot: -0.03 });
  };
  // what he is thinking: a cloud, and in it the flyer
  const think = (g, x, y, tx, ty, t, t2) => {
    if (t < 0) return; const k = ease.out(clamp(t / 0.2));
    g.save(); g.lineJoin = 'round';
    [[0.0, 13], [0.36, 21], [0.7, 31]].forEach(([u, r], i) => { const a = clamp(t / 0.09 - i * 0.7); if (a <= 0) return; g.beginPath(); g.arc(lerp(tx, x - 210, u), lerp(ty, y + 150, u), r * a, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 7; g.strokeStyle = HUD.INK; g.stroke(); });
    g.translate(x, y); g.scale(k, k);
    const blobs = [[-200, 14, 118], [-76, -78, 128], [92, -70, 132], [206, 12, 114], [100, 90, 118], [-84, 94, 120]];
    g.fillStyle = HUD.INK; blobs.forEach(([bx, by, r]) => { g.beginPath(); g.arc(bx, by, r + 8, 0, TAU); g.fill(); });
    g.fillStyle = '#FFFFFF'; blobs.forEach(([bx, by, r]) => { g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); });
    const s = t2 > 0 ? ease.out(clamp(t2 / 0.16)) : 0, qk = ease.out(clamp((t - 0.14) / 0.14));
    if (s > 0) {      // the flyer drops in beside the question mark
      const z = s * (1 + 0.12 * pulse(t2, 0.16, 0.2));
      g.save(); g.translate(-62, 6); g.rotate(-0.07); g.scale(z, z); g.fillStyle = '#F7C7D9'; g.strokeStyle = '#8A2F5B'; g.lineWidth = 6; g.beginPath(); g.roundRect(-140, -98, 280, 196, 10); g.fill(); g.stroke();
      g.fillStyle = '#8A2F5B'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '78px Anton'; g.fillText('SPRING', 0, -38); g.fillText('DANCE', 0, 44); g.restore();
    }
    if (qk > 0) { const q = qk * (1 + 0.08 * Math.sin(t * 9)); g.fillStyle = HUD.ORANGE; g.strokeStyle = HUD.INK; g.lineWidth = 10; g.font = '190px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(170 * s, 8); g.scale(q, q); g.strokeText('?', 0, 0); g.fillText('?', 0, 0); g.restore(); }
    g.restore();
  };
  // the game's own notice, bottom left
  const saved = (g, t) => {
    if (t < 0) return; const k = ease.out(clamp(t / 0.14));
    g.save(); g.translate(96 - 40 * (1 - k), H - 250); g.globalAlpha = k; g.fillStyle = 'rgba(20,14,30,0.78)'; g.beginPath(); g.roundRect(0, 0, 520, 150, 14); g.fill(); g.fillStyle = HUD.ORANGE; g.fillRect(0, 0, 12, 150);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '58px Pixel'; g.fillText('SAVED', 40, 50); g.fillStyle = '#FFFFFF'; g.font = '40px Elite'; g.fillText('FRI  4:07:31 PM', 40, 108); g.restore();
  };

  // ---- 082 "Friday. The first rain all week." -----------------------------------------------------------------------------------
  TL.line('l082',
    c => {      // the laundromat from across the street: the neon is on early, the rain has just found Gull Street
      alone(c); cam(c, [2.6, 2.3, -4.7], [0.2, 2.5, 6.7], 44, { push: 0.07 });
      return K.out(c, { bloom: [0.5, 0.65, 0.88] }, g => { rainFx(g, c, 0.14); HUD.title(g, 'FRIDAY', c.lt - 0.04, { y: H * 0.72, size: 260 }); }, { set: { rainAmt: lerp(0.35, 1, smooth(c.u)) } });
    }, 'the',
    c => {      // from the gutter: rings on the road, the hydrant, the warm light under the awning
      alone(c); cam(c, [6.4, 0.3, 2.9], [0.5, 1.5, 6.3], 38, { push: 0.06 });
      return K.out(c, { focus: 7, blur: 3, range: 0.6 }, g => rainFx(g, c, 0.2), { set: { sheen: 0.2 } });
    });

  // ---- 083 "Mia is waiting under the laundromat awning." ---------------------------------------------------------------------------
  TL.line('l083', c => {
    const mia = alone(c, smooth(clamp((c.lt - 0.45) / 0.7))), hd = mia.w('headC');
    cam(c, [-1.25, 1.42, 2.9], [hd.x + 0.1, hd.y - 0.12, hd.z], 30, { push: 0.1, orbit: -6 });
    return K.out(c, { focus: 2.7, blur: 4, range: 0.5 }, g => rainFx(g, c, 0.14));
  });

  // ---- 084 "You're holding a bag of clean towels and a question about the spring dance." -------------------------------------------
  TL.line('l084',
    c => {      // the two of them under the awning; the bag is on the street side of him
      const { th, mia } = fri(c); mia.face('warm'); th.pose({ ...K.firm, head: [4, 0, 0] });
      cam(c, [-1.3, 1.2, 1.9], [-1.35, 1.12, 5.7], 33, { push: 0.06 });
      const b = K.px(th.w('wrR').add(V(0, -0.3, 0)));
      return K.out(c, { focus: 3.3, blur: 3, range: 0.8 }, g => { rainFx(g, c, 0.12); tag(g, 'CLEAN TOWELS', b[0] + 210, b[1] + 90, b[0] + 60, b[1] + 30, c.lt - c.word('bag')); });
    }, 'and',
    c => {      // over her shoulder: what he came out to ask
      const { th, mia } = fri(c); mia.face('warm'); th.pose({ ...K.firm, head: [6, 8, 0], chest: [4, 0, 0] });
      const hd = th.w('headC'); cam(c, [-3.1, 1.6, 5.6], [hd.x, hd.y - 0.05, hd.z], 26, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => { const [x, y] = K.px(hd); think(g, x - 520, y - 190, x - 150, y - 90, c.lt - c.word('question'), c.lt - c.word('spring')); });
    });

  // ---- 085 "So you do what you always do before something scary." ------------------------------------------------------------------
  // the saves of the week, a blink each
  const flash = which => c => {
    let th, day, side = 'L';
    if (which === 'room') { K.in(c, 'room'); th = K.theo.at(3.95, -2.85, -58); th.pose({ ...A.holdUp(th.d, 'L', { h: 0.16, out: 0.24, x: 0.2, palm: [0, 0, 1] }), head: [3, 0, 0] }); const hd = th.w('headC'); cam(c, [2.35, 1.42, -1.3], [hd.x, hd.y - 0.13, hd.z], 30, { push: 0.1 }); day = 'MON'; }
    else if (which === 'class') { K.in(c, 'gym', { fill: 'class' }); side = 'R'; th = K.theo.at(4, 0, -90); th.pose(up(th, 0.5, 'R')); const hd = th.w('headC'); cam(c, [1.9, 1.45, 1.5], [hd.x, hd.y - 0.1, hd.z - 0.1], 30, { push: 0.1 }); day = 'TUE'; }
    else { K.in(c, 'gym'); th = K.theo.at(0, 0, 0); th.pose(up(th, 0.62)); const hd = th.w('headC'); cam(c, [0.75, 1.6, 1.55], [hd.x + 0.1, hd.y - 0.05, hd.z], 30, { push: 0.1 }); day = 'THU'; }
    th.face(c.lt > 0.08 && c.lt < 0.4 ? 'say' : 'resolve'); K.hold(th, side, { rev: ALL }, { glow: 0.3 });
    const p = th.fig.root.position.clone();
    return K.out(c, {}, g => { HUD.save(g, C, V(p.x, 0.02, p.z), c.lt - 0.08, { speed: 7 }); HUD.flash(g, 0.6 * (1 - c.lt / 0.12)); HUD.label(g, day, 120, 150, 130, { align: 'left' }); HUD.label(g, 'SAVE.', 120, 268, 78, { align: 'left', color: HUD.ORANGE }); },
      which === 'rally' ? { set: { crowd: { cheer: 0.5, face: 'cheer' }, confetti: 1 } } : {});
  };
  TL.line('l085',
    c => {      // the ticket comes out of his pocket
      const k = ease.out(clamp((c.lt - 0.3) / 0.6)), { th } = fri(c); th.pose(mixPose({ ...K.firm, head: [6, 8, 0] }, upF(th), k)); K.hold(th, 'L', { rev: ALL, loads: 273 }, { glow: 0.14 + 0.2 * k });
      const hd = th.w('headC'); cam(c, [-2.3, 1.5, 4.9], [hd.x, hd.y - 0.1, hd.z + 0.12], 30, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 });
    }, 'always', flash('room'), { at: 1.65 }, flash('class'), { at: 2.31 }, flash('rally'));

  // ---- 086 "Save." -----------------------------------------------------------------------------------------------------------------
  const tSave = T('l086', 'save');
  TL.line('l086',
    c => {
      const sv = c.t - tSave, { th } = fri(c, { tau: 0, face: sv > 0 && sv < 0.36 ? 'say' : NERV });
      th.pose(upF(th)); K.hold(th, 'L', { rev: ALL, loads: 273, stamp: clamp(sv / 0.14) }, { glow: 0.24 + 0.3 * pulse(sv, 0, 0.5) });
      const hd = th.w('headC'); cam(c, [-2.3, 1.5, 4.9], [hd.x, hd.y - 0.1, hd.z + 0.12], 25, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => HUD.save(g, C, V(TX, CY + 0.02, TZ), sv));
    }, { at: 0.5 },
    c => {      // the ring runs down the wet street. Far up it, two lights
      const sv = c.t - tSave, { th } = fri(c, { tau: sv }); th.pose(upF(th)); K.hold(th, 'L', { rev: ALL, loads: 273, stamp: 1 }, { glow: 0.3 });
      cam(c, [-14, 6.5, 0.8], [10.9, 0.7, 3.0], 34, { push: 0.03, hand: 0 });
      return K.out(c, {}, g => { rainFx(g, c, 0.1); HUD.save(g, C, V(TX, CY + 0.02, TZ), sv + 0.1, { width: 9, speed: 16, life: 2.2, tint: 0 }); saved(g, c.lt - 0.08); });
    });

  // ---- 087 "Save what?" says Mia. ---------------------------------------------------------------------------------------------------
  const hides = th => th.pose({ ...K.firm, handL: [0.1, 0.86, -0.17], elbowL: [1, -0.1, -0.8], head: [2, 6, 0] });      // the ticket is behind his back
  TL.line('l087',
    c => {
      const { mia } = fri(c, { tau: 0.3 + 0.2 * c.lt }), k = c.lt - c.word('save');
      mia.face(k > 0 && k < 0.75 ? 'talk' : 'ask').pose({ ...K.miaWait(mia.d), head: [-2, 6, 4] });
      const hd = mia.w('headC'); cam(c, [-0.95, 1.5, 5.2], [hd.x, hd.y - 0.04, hd.z], 22, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.25 }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'Save what?', x + 430, y - 210, { tx: x + 150, ty: y + 40, k: clamp(k / 0.12), size: 84 }); });
    }, 'says',
    c => {      // nothing. Nothing!
      const { th } = fri(c, { tau: 0.5 + 0.2 * c.lt, face: AWK }); hides(th);
      const hd = th.w('headC'); cam(c, [-3.1, 1.6, 5.6], [hd.x, hd.y - 0.05, hd.z], 22, { push: 0.06 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.25 });
    });

  // ---- 088 "And behind you, a horn." ------------------------------------------------------------------------------------------------
  const tHorn = T('l088', 'horn') - 0.1;
  TL.line('l088',
    c => {      // behind him, far up the street, two lights come into focus
      const k = smooth(clamp((c.lt - 0.15) / 0.75)), { th } = fri(c, { tau: 0.9 + 0.15 * c.lt, face: lerpE(AWK, NERV, k) }); hides(th);
      const hd = th.w('headC'); cam(c, [-3.1, 1.6, 5.6], [hd.x, hd.y - 0.05, hd.z], 20, { push: 0.08 });
      return K.out(c, { focus: lerp(K.pos.distanceTo(hd), 45, k), blur: 7, range: 0.25 });
    }, 'a',
    c => {      // the horn: he turns round by way of the street
      const h = c.t - tHorn, k = ease.inOut(clamp((h - 0.02) / 0.45)), { th, mia } = fri(c, { tau: 1.05 + 0.2 * c.lt, turn: k, face: h > 0 ? lerpE(TF.panic, TF.dread, k) : NERV });
      th.pose({ ...K.firm, head: [lerp(2, -4, k), -30 * pulse(k, 0.5, 0.5), 0] }); mia.face({ ...P.MIA.ask, eyeH: 0.15, lidDrop: 0 }).pose({ ...K.miaWait(mia.d), head: mia.eyes(V(24, 1.5, -2)) });
      cam(c, [1.5, 1.1, 3.9], [TX - 0.1, 1.45, TZ], 32, { shake: 0.05, decay: 5, from: Math.max(0, tHorn - c.shot.t0), push: 0.06 });
      return K.out(c, { focus: 3.1, blur: 4, range: 0.5 }, g => { if (h > 0) HUD.speedLines(g, W * 0.5, H * 0.45, { n: 50, inner: 0.7, reach: 0.4, alpha: 0.6 * Math.exp(-h * 3), seed: 3 + (c.f >> 1) }); rainFx(g, c, 0.14); });
    });

  // ---- 089 "Across the street. The crosswalk. Dev." ----------------------------------------------------------------------------------
  TL.line('l089',
    c => {      // where the horn was aimed
      fri(c, { tau: 1.3 + 0.12 * c.lt, turn: 1, face: 'dread' });
      cam(c, [0.6, 1.66, 5.2], [24.3, 1.1, -3.9], 15, { push: 0.04 });
      return K.out(c, { focus: 25, blur: 3, range: 0.6 }, g => rainFx(g, c, 0.12));
    }, 'the#2',
    c => {      // from over the paint: the rain on it, and a pair of sneakers at the kerb
      fri(c, { tau: 1.62 + 0.14 * c.lt, turn: 1, face: 'dread' });
      cam(c, [24.25, 5.6, -0.6], [24.25, 0, -2.6], 34, { push: 0.05, hand: 0.3 });
      return K.out(c, {}, g => rainFx(g, c, 0.08), { set: { sheen: 0.2 } });
    }, 'dev',
    c => {      // Dev
      const { dz } = fri(c, { tau: 1.9 + 0.1 * c.lt, turn: 1, face: 'dread' });
      cam(c, [23.75, 1.36, dz + 2.3], [24.3, 1.32, dz], 27, { push: 0.06 });
      return K.out(c, { focus: 2.3, blur: 5, range: 0.3 }, g => rainFx(g, c, 0.12));
    });

  // ---- 090 "He's carrying two burritos. One is for you." -----------------------------------------------------------------------------
  TL.line('l090',
    c => {      // two burritos in foil
      const { dev } = fri(c, { tau: 2.05 + 0.08 * c.lt, turn: 1, face: 'dread' });
      const m = dev.w('wrR').lerp(dev.w('wrL'), 0.5).add(V(0, 0.05, 0.04));
      cam(c, [m.x + 0.22, m.y + 0.1, m.z + 0.8], [m.x, m.y, m.z], 30, { push: 0.1, hand: 0.5 });
      return K.out(c, { focus: 0.78, blur: 8, range: 0.08 }, g => rainFx(g, c, 0.1));
    }, 'one',
    c => {      // the one in his left hand has a name on it
      const { dev, dz } = fri(c, { tau: 2.2 + 0.06 * c.lt, turn: 1, face: 'dread' }), y = dev.d.hipH + dev.d.spine;
      dev.face('happy').pose({ ...K.carry(dev.d, (((dz / 1.0) % 1) + 1) % 1, 0), handL: [0.1, y + 0.02, 0.3], fingersL: [-0.2, 0, 1], palmL: [0, 1, 0], curlL: [0.3, 0.45, 0.45, 0.45, 0.45], head: [24, -10, 0] });
      const b = dev.w('wrL').add(V(-0.02, 0.07, 0.06));
      cam(c, [b.x - 0.1, b.y + 0.34, b.z + 0.36], [b.x, b.y, b.z], 28, { push: 0.12, hand: 0.5 });
      return K.out(c, { focus: 0.5, blur: 9, range: 0.05 }, g => rainFx(g, c, 0.08));
    });

  // ---- 091 "He was coming to make up." -----------------------------------------------------------------------------------------------
  TL.line('l091',
    c => {      // yesterday, in the hall
      K.in(c, 'hall'); const dv = K.dev.at(0.9, -0.2, 8).face(SAD); dv.pose({ ...A.stand(dv.d, { lean: 3 }), head: [10, -8, 0] });
      const hd = dv.w('headC'); cam(c, [0.55, 1.42, 1.9], [hd.x, hd.y - 0.03, hd.z], 24, { push: 0.1 });
      return K.out(c, { sat: 0.4, vig: 0.5, focus: 2.1, blur: 5, range: 0.3 }, g => { HUD.flash(g, 0.6 * (1 - c.lt / 0.14)); const [x, y] = K.px(hd); HUD.bubble(g, "Can't. Thursday.", x - 480, y - 230, { tx: x - 760, ty: y - 40, k: 1, size: 66, fill: '#E9E6F0' }); }, { set: { empty: true } });
    }, { at: 0.5 },
    c => {      // and today he bought two
      const { dz, dev } = fri(c, { tau: 2.3 + 0.1 * c.lt, turn: 1, face: 'dread' }); dev.face(lerpE(P.DEV.hum, P.DEV.happy, smooth(c.u)));
      const hd = dev.w('headC'); cam(c, [24.0, 1.4, dz + 1.45], [hd.x, hd.y - 0.06, hd.z], 26, { push: 0.1 });
      return K.out(c, { focus: 1.45, blur: 7, range: 0.15 }, g => rainFx(g, c, 0.1));
    });

  // ---- 092 "The van doesn't stop." ---------------------------------------------------------------------------------------------------
  const tStop = T('l092', 'stop');
  TL.line('l092',
    c => {      // the grille, from the road in front of it
      const { vx } = fri(c, { tau: 2.4 + 0.25 * c.u, turn: 1, face: 'dread' }); K.dev.off();
      const gx = vx - LOOP.vanFront, d = lerp(2.3, 1.15, ease.in(c.u));
      cam(c, [gx - d, 0.62, ST.vanZ + 0.32], [gx, 0.98, ST.vanZ - 0.02], 38, { roll: 4, shake: 0.014, hand: 0 });
      return K.out(c, { focus: d, blur: 5, range: 0.2, bloom: [0.6, 0.7, 0.84], exposure: 0.95, vig: 0.45 }, g => { HUD.speedLines(g, W * 0.5, H * 0.52, { n: 60, inner: 0.62, reach: 0.6, alpha: 0.55, seed: 3 + (c.f >> 1), color: '240,244,255' }); rainFx(g, c, 0.22); }, { focus: [vx - 6, -2] });
    }, "doesn't",
    c => {      // the light reaches him: he starts to look
      const { dz, dev, van } = fri(c, { tau: lerp(2.62, 2.86, c.u), turn: 1, face: 'dread' }), n = smooth(clamp((c.u - 0.15) / 0.5)); van.update(c.t, { dist: 30, speed: LOOP.vanV, lights: 0.45 });
      dev.face(lerpE(P.DEV.hum, P.DEV.look, n)); const p0 = K.carry(dev.d, (((dz / 1.0) % 1) + 1) % 1, 0.3 * (1 - n)); p0.head = [lerp(12, 0, n), lerp(4, 44, n), 0]; dev.pose(p0);
      cam(c, [LOOP.hit[0] - 0.55, 1.42, dz + lerp(2.1, 1.75, ease.out(c.u))], [LOOP.hit[0] + 0.1, 1.39, dz], 30, { roll: 1.5 });
      return K.out(c, { focus: 1.95, blur: 7, range: 0.08, bloom: [0.5, 0.7, 0.86], vig: 0.4 }, g => {
        const gr = g.createLinearGradient(W, 0, W * 0.35, 0); gr.addColorStop(0, `rgba(255,196,120,${0.2 + 0.4 * n})`); gr.addColorStop(1, 'rgba(255,196,120,0)'); g.save(); g.fillStyle = gr; g.globalCompositeOperation = 'screen'; g.fillRect(0, 0, W, H); g.restore();
        rainFx(g, c, 0.12);
      }, { focus: [24, -2] });
    }, 'stop',
    c => K.flat(c, '#F7ECE4', g => { HUD.eyeInsert(g, { t: c.t, u: 0.45 + 0.55 * clamp(c.lt / 0.62), f: c.f, flash: 0 }); HUD.flash(g, smooth(clamp((c.lt - 0.5) / 0.22))); }, { grain: 0 }));

  // ---- sound -------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx;
  s('l082', { at: -0.05 }, 'rain', { to: tStop + 0.05, gain: 1.6 }); s('l082', { at: 0 }, 'thunder', { gain: 0.3 }); s('l082', 'the', 'drops');
  s('l083', { at: 0 }, 'music', { id: 'lofi', to: tHorn, gain: 0.7 });
  s('l084', 'bag', 'pat'); s('l084', 'question', 'pluck', { gain: 0.6 }); s('l084', 'spring', 'blip');
  s('l085', { at: 0.3 }, 'paper'); for (const at of [0.99, 1.65, 2.31]) { s('l085', { at }, 'whoosh', { gain: 0.5, dur: 0.25 }); s('l085', { at: at + 0.1 }, 'tick'); }
  s('l086', 'save', 'save', { gain: 0.9 }); s('l087', 'save', 'pluck', { gain: 0.5 });
  s('l088', 'horn', 'horn', { dt: -0.1 }); s('l088', 'horn', 'van', { dt: -0.1, dur: T('l092', 0) - tHorn, gain: 0.45 });
  s('l089', { at: 0 }, 'music', { id: 'hook', to: tStop, gain: 0.9 }); s('l089', { at: 0 }, 'heart'); s('l089', 'the#2', 'heart'); s('l089', 'dev', 'heart');
  s('l090', { at: 0.1 }, 'foil'); s('l091', { at: 0 }, 'whoosh', { gain: 0.5 });
  s('l092', { at: 0 }, 'van', { dur: tStop - T('l092', 0), gain: 0.6, close: 1 }); s('l092', { at: 0.04 }, 'horn', { gain: 0.55 }); s('l092', { at: 0 }, 'riser', { dur: tStop - T('l092', 0), gain: 0.6 });
  s('l092', 'stop', 'impact', { gain: 0.7 }); s('l092', 'stop', 'freeze', { dt: 0.12 });
}
