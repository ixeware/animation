// IX · The picture (lines 120-129): Principal Crane comes down out of the sky onto the field, and he is not surprised. Before he ran the
// school he was Paragon. Four years ago an oracle handed him a photograph: a stadium, a thousand heroes on the ground, one boy
// standing in a jacket with a stripe. He hired the face, and gave a thousand heroes seven hundred hours each to learn to stop it.
// He lifts the microphone: all of you, now. You know the rest: the hook's own frames come back, the fire, the bus, the light, the step.
//
// The field after chapter VIII: the stands silent, the board on FINAL. Theo stands on the seal (the spot of the hook), facing east;
// Crane lands 4.6 m east of him. The photograph is a frame of this film (photo.js): the same field after the last blow of chapter XI,
// from a helicopter. Every page renders it once into a texture for the print in Crane's hand; the full-screen photo shots film it
// through the same lens.
import { V, THREE, A, HUD, HR, FX, W, H, DEG, TAU, clamp, lerp, ease, pulse, srand, rr, mixPose, standPose, speedLines, inkBurst, SPOT, POSES } from './kit.js';
import { RED, GOLD, INK, bump, canvasTex, punchPose } from './four.js';
import { PHOTO, BOY, BOYH, POST, fillFov, photoShot, usePhoto, makePrint, drawPrint, oracle, PRINT_W } from './photo.js';
import { ticket } from './s01_nine.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];

// ---- 2D ---------------------------------------------------------------------------------------------------------------------------
// a vintage hero poster round the frame: cream edge, halftone, the name and the line
let DOTS = null;
function posterFrame(g, lt, kName, kLine) {
  if (!DOTS) { DOTS = document.createElement('canvas'); DOTS.width = DOTS.height = 12; const d = DOTS.getContext('2d'); d.fillStyle = 'rgba(60,30,20,0.55)'; d.beginPath(); d.arc(6, 6, 2.4, 0, TAU); d.fill(); }
  g.save(); g.globalAlpha = 0.16; g.fillStyle = g.createPattern(DOTS, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const b = 46; g.fillStyle = '#F1E6CC'; g.beginPath(); g.rect(0, 0, W, H); g.rect(b, b, W - 2 * b, H - 2 * b); g.fill('evenodd');
  g.strokeStyle = '#B8312B'; g.lineWidth = 6; g.strokeRect(b + 14, b + 14, W - 2 * b - 28, H - 2 * b - 28);
  if (kLine > 0) { g.globalAlpha = clamp(kLine * 4); HUD.label(g, 'THE STRONGEST HERO ALIVE', W / 2, 190, 84, { color: '#F7EEDC', ink: '#3A1A14', pop: ease.out(clamp(kLine * 3)) }); g.globalAlpha = 1; }
  if (kName > 0) {
    const s = 1 + 0.25 * (1 - ease.out(clamp(kName * 3)));
    g.save(); g.translate(W / 2, H - 200); g.scale(s, s); g.rotate(-0.03); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '260px Anton';
    g.lineJoin = 'round'; g.fillStyle = '#B8312B'; g.fillText('PARAGON', 12, 14); g.strokeStyle = '#2A1410'; g.lineWidth = 22; g.strokeText('PARAGON', 0, 0); g.fillStyle = '#F2B92E'; g.fillText('PARAGON', 0, 0);
    g.restore();
  }
  g.restore();
}
// a marker ring drawn round a point, and the words under it
function markerRing(g, x, y, r, k, color = RED) {
  if (k <= 0) return; const n = 48, rs = srand(4);
  g.save(); g.strokeStyle = color; g.lineWidth = 11; g.lineCap = 'round'; g.globalAlpha = 0.92; g.beginPath();
  for (let i = 0; i <= n * clamp(k); i++) { const a = -2.4 + i / n * TAU * 1.08, w = 1 + 0.06 * Math.sin(i * 0.8) + 0.03 * (rs() - 0.5); const px = x + r * w * Math.cos(a), py = y + r * 0.82 * w * Math.sin(a); i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke(); g.restore();
}

// ---- add ----------------------------------------------------------------------------------------------------------------------------
export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const faceTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z) / DEG;
  const fwd = h => V(Math.sin(h * DEG), 0, Math.cos(h * DEG)), leftOf = h => V(Math.cos(h * DEG), 0, -Math.sin(h * DEG));
  usePhoto(K);
  const O = V(SPOT.x, 0, SPOT.z), CR = V(4.6, 0, 0.5), CRH = faceTo(CR, O), THH = faceTo(O, CR), F = fwd(CRH), R = leftOf(CRH);
  const card = (g, c, name, sub, at = 0.3) => HUD.nameCard(g, name, sub, c.lt - at, { y: H - 300 });
  const board = { top: 'HARBOR HILL ACADEMY · GRADUATION DAY', left: 'HONOR ROLL', right: 'TARGET', a: '4', b: '1', clock: '0:11', note: 'FINAL' };
  // the field as chapter VIII left it, quiet: Theo on the seal, the board on FINAL
  const field = (c, o = {}) => { const st = K.in(c, 'stadium', { near: o.near ?? 0.3, key: o.key }); K.board(board); return st; };
  const theo = (face = 'deadpan', o = {}) => K.theo.at(O.x, O.z, o.h ?? THH).tilt(0, 0).face(face, o.fo).pose(o.pose || K.pocket({ lean: -1 }));

  // ---- Crane: down from the sky, the landing, up ----------------------------------------------------------------------------------
  const LAND = () => TL.at('lands', 0.14), VFALL = 32;
  const landPose = (d, k) => {
    const s = A.dimsOf(d), C = { ...standPose(d, {}), hip: [0, 0.56, -0.12], chest: [36, 0, 0], head: [-40, 0, 0], footL: [d.hipW + 0.1, d.ankleH, 0.4], footR: [-d.hipW - 0.04, d.ankleH + 0.03, -0.55], footRotR: [55, -8, 0],
      kneeL: [0.25, 0.3, 1], kneeR: [-0.05, -0.6, 1], handR: [-0.18, 0.08, 0.5], elbowR: [-1, -0.3, 0], curlR: 1, fingersR: [0, -1, 0.25], palmR: [0, -1, 0], handL: [0.6, 0.74, -0.3], elbowL: [1, 0.2, 0], curlL: 0.3, spreadL: 0.8 };
    return k >= 1 ? C : k <= 0 ? standPose(d, {}) : mixPose(standPose(d, {}), C, k);
  };
  const fallPose = d => { const s = A.dimsOf(d); return { ...standPose(d, { lean: -4 }), handL: [0.62, s.shY - 0.05, 0.05], handR: [-0.62, s.shY - 0.05, 0.05], elbowL: [1, 0.3, 0], elbowR: [-1, 0.3, 0], curlL: 0.3, curlR: 0.3, footL: [d.hipW + 0.05, d.ankleH + 0.12, 0.12], head: [30, 0, 0] }; };
  // t: the absolute time; k: how far he is back up (0 crouched .. 1 standing)
  const crane = (t, face = 'stern', P = null) => {
    const d = K.crane.d, tau = t - LAND();
    if (tau < 0) return K.crane.at(CR.x, CR.z, CRH, -tau * VFALL).tilt(0, 0).face(face).pose(fallPose(d));
    return K.crane.at(CR.x, CR.z, CRH).tilt(0, 0).face(face).pose(P || landPose(d, 1));
  };
  const impact = (st, t) => {
    const tau = t - LAND(); if (tau < 0) return;
    st.crater.group.visible = true; st.crater.group.position.set(CR.x, 0, CR.z); st.crater.group.scale.setScalar(0.38);
    st.clods.update(tau, V(CR.x, 0.1, CR.z), { speed: 7, up: 1, g: 14 });
    FX.burst(st.cloud, tau, V(CR.x, 0.1, CR.z), { n: 28, speed: 17, size: 0.3, life: 0.75, up: 0.1, tone: FX.TONES.dust, tone2: FX.TONES.pale, rise: 0.3, drag: 3.2, seed: 21 });      // a ring along the grass: it must not hide him
  };
  const skyDrop = c => {
    const st = field(c, { near: 0.5 }); theo(); const cr = crane(c.t), hd = cr.w('headC');
    K.cam(c, [CR.x + 3.5, 0.3, CR.z + 5.5], [CR.x, 6.5, CR.z], 64, { push: 0.03 });      // from the grass, up: the rim of the stands below, him coming down out of the sky
    return K.out(c, { bloom: [0.45, 0.5, 1.15] }, g => { const [x, y] = K.px(hd); speedLines(g, x, y, { n: 70, inner: 0.22, reach: 0.95, alpha: 0.7, seed: 5 + (c.f >> 1) }); }, { set: { cheer: 0 } });
  };
  const lands = c => {
    const st = field(c, { near: 0.3 }); theo('deadpan', { fo: { wind: 0.12 + 0.5 * bump(c.t, LAND() + 0.05, 0.6) } }); crane(c.t); impact(st, c.t);
    const tau = c.t - LAND();
    K.cam(c, [-2.3, 1.45, 1.05], [CR.x, 0.6, CR.z - 0.1], 40, { shake: 0.09, from: LAND() - (c.t - c.lt), decay: 5 });      // over the ring of dust, not into it
    return K.out(c, { blur: 3, range: 0.4 }, g => { if (tau >= 0 && tau < 0.2) { const [x, y] = K.px(V(CR.x, 0.25, CR.z)); inkBurst(g, x, y, 90 + tau * 1700, 220 + tau * 2600, 5, { n: 18, alpha: 1 - tau / 0.2, lw: 8 }); } },
      { set: { cheer: 0 }, key: KEYR, flash: 0.3 * bump(c.t, LAND(), 0.09) });
  };
  const craneName = c => {
    const st = field(c); theo(); impact(st, c.t);
    const k = 1 - ease.inOut(clamp((c.lt - 0.25) / 0.95)), cr = crane(c.t, 'stern', landPose(K.crane.d, k)), hd = cr.w('headC');
    const cam = CR.clone().addScaledVector(F, 2.7).addScaledVector(R, -1.0);
    K.cam(c, [cam.x, lerp(0.75, 1.55, 1 - k), cam.z], [hd.x, hd.y - lerp(0.25, 0.12, 1 - k), hd.z], 34, { ease: ease.out });
    return K.out(c, { blur: 3, range: 0.35 }, g => card(g, c, 'PRINCIPAL CRANE', 'HARBOR HILL ACADEMY', 0.35), { set: { cheer: 0 }, key: KEY });
  };
  // ---- Paragon: the poster -------------------------------------------------------------------------------------------------------
  const PG = V(12, 0, -14), PGH = 14;
  const heroPose = d => ({ ...standPose(d, { lean: -7 }), handL: [d.hipW + 0.16, d.hipH + 0.05, 0.03], handR: [-d.hipW - 0.16, d.hipH + 0.05, 0.03], elbowL: [1, 0.15, -0.35], elbowR: [-1, 0.15, -0.35], curlL: 1, curlR: 1,
    palmL: [-1, 0, 0], palmR: [1, 0, 0], footL: [d.hipW + 0.13, d.ankleH, 0.05], footR: [-d.hipW - 0.13, d.ankleH, -0.03], footRotL: [0, 18, 0], footRotR: [0, -18, 0], head: [-12, -14, 0] });
  const paragonPoster = c => {
    K.in(c, 'stadium', { near: 0.2 }); const p = K.paragon.at(PG.x, PG.z, PGH).face('calm').pose(heroPose(K.paragon.d)), hd = p.w('headC'), f = fwd(PGH);
    K.cam(c, [PG.x + f.x * 3.1 + 0.2, 0.55, PG.z + f.z * 3.1], [hd.x, hd.y - 0.4, hd.z], 40, { push: 0.06 });      // low, but his whole top half: the name goes over his legs
    return K.out(c, { sat: 0.55, tint: [1.14, 1.0, 0.78], contrast: 1.15, vig: 0.4, bloom: [0.45, 0.5, 1.05] }, g => posterFrame(g, c.lt, clamp((c.lt - 0.42) / 0.3), clamp((c.lt - 1.12) / 0.3)), { set: { cheer: 0 }, key: KEY });
  };
  TL.line('l120', skyDrop, 'lands', lands, 'principal', craneName, 'he#2', paragonPoster);

  // ---- 121  He is not surprised. He takes a photograph out of his jacket. -----------------------------------------------------------
  // the print in his right hand, held out: its picture to `look` (a world direction), centre `ahead` m past the wrist along his facing
  const hold = (cr, look, ahead = 0.1, up = 0.13) => {      // above his fist and a little in front of it: the fingers must not cover it
    const wr = cr.w('wrR'), p = wr.clone().addScaledVector(F, ahead).add(V(0, up, 0)), m = K.give('print', () => makePrint(K), K.set.scene, p.toArray());
    m.lookAt(p.clone().add(look)); return { m, p };
  };
  const holdPose = (d, k, hi = 0) => {      // k 0: the hand at his side .. 1: the print out in front of him (hi 1: up by his face)
    const s = A.dimsOf(d), P = { ...standPose(d, {}), handR: [lerp(-0.08, -0.12, hi), lerp(s.shY - 0.14, s.shY + 0.12, hi), lerp(s.arm * 0.82, s.arm * 0.6, hi)], elbowR: [-1, -0.6, 0], fingersR: [0, 0.25, 1], palmR: [1, 0, 0], curlR: [0.15, 0.55, 0.6, 0.65, 0.65] };
    return k >= 1 ? P : mixPose(standPose(d, {}), P, k);
  };
  const notSurprised = c => {
    field(c); theo(); const cr = crane(c.t, 'calm', standPose(K.crane.d, {})), hd = cr.w('headC');
    const cam = hd.clone().addScaledVector(F, 1.25).addScaledVector(R, -0.32); cam.y -= 0.06;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.04, hd.z], 30, { push: 0.07 });
    return K.out(c, { blur: 4, range: 0.3 }, null, { set: { cheer: 0 }, key: KEY });
  };
  // the hand goes inside the jacket (his left breast), comes out with the print and holds it out to Theo
  const pullPose = (d, lt) => {
    const s = A.dimsOf(d), inK = ease.inOut(clamp((lt - 0.1) / 0.4)), outK = ease.inOut(clamp((lt - 0.75) / 0.6));
    const P0 = standPose(d, {}), P1 = { ...P0, handR: [0.06, s.shY - 0.2, 0.13], elbowR: [-1, -0.5, 0.3], fingersR: [1, 0.5, 0.2], palmR: [0, 0, -1], curlR: 0.5 };
    return outK > 0 ? mixPose(P1, holdPose(d, 1), outK) : mixPose(P0, P1, inK);
  };
  const photoOut = c => {
    field(c); theo(); const cr = crane(c.t, 'calm', pullPose(K.crane.d, c.lt));
    if (c.lt > 0.72) hold(cr, F.clone().add(V(0, 0.15, 0)).normalize());
    const ob = O.clone().addScaledVector(fwd(THH), -1.6).addScaledVector(leftOf(THH), -0.95); K.cam(c, [ob.x, 1.6, ob.z], [CR.x, 1.3, CR.z], 22, { push: 0.04 });      // past his right shoulder
    return K.out(c, {}, null, { set: { cheer: 0 }, key: KEYR, shadowBox: 9 });
  };
  TL.line('l121', notSurprised, 'takes', photoOut);

  // ---- 122  "Four years ago an oracle handed me this. A date. A place. The worst day this city will ever have." ------------------------
  const flash = (g, lt, d = 0.12) => HUD.flash(g, 1 - clamp(lt / d), '#F4EEFF');
  const fourYearsAgo = c => K.flat(c, '#000', g => {
    oracle(g, c.t, K.photo, { eyes: ease.out(clamp((c.lt - 0.35) / 0.35)), reach: 0 });
    const n = Math.floor(clamp((c.lt - 0.15) / 0.5) * 12); g.fillStyle = '#E9DDFF'; g.font = '64px Elite'; g.textAlign = 'left'; g.fillText('4 YEARS AGO'.slice(0, n), 90, 130);
    flash(g, c.lt, 0.2);
  });
  const handed = c => K.flat(c, '#000', g => {
    oracle(g, c.t, K.photo, { eyes: 1, reach: ease.inOut(clamp(c.lt / 0.5)), take: ease.out(clamp((c.lt - 0.35) / 0.45)) });
    g.fillStyle = '#E9DDFF'; g.font = '64px Elite'; g.textAlign = 'left'; g.fillText('4 YEARS AGO', 90, 130);
  });
  // the back of it: a date, a place, in her hand
  const dateAndPlace = c => K.flat(c, '#120B1C', g => {
    const bg = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7); bg.addColorStop(0, '#2E1C46'); bg.addColorStop(1, '#0A0612'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const s = lerp(1.0, 1.06, c.u);
    drawPrint(g, K.photo, W / 2, H / 2, 1240 * s, -0.03, { back: 1, kDate: clamp((c.lt - 0.12) / 0.32), kPlace: clamp((c.lt - 0.6) / 0.38) });
  });
  // now: he holds it up between them; we go into it
  const worstDay = c => {
    const k = ease.in(clamp((c.lt - 0.9) / (c.dur - 0.9))), st = field(c, { near: lerp(0.3, 0.06, k) }); theo();
    const cr = crane(c.t, 'stern', holdPose(K.crane.d, 1, 0.45)), hd = cr.w('headC');      // the print under his eyes
    const camEnd = (p, n) => p.clone().addScaledVector(n, (PRINT_W * 1620 / 1728) / (2 * Math.tan(30 * DEG / 2) * W / H));
    const look = F.clone().addScaledVector(R, -0.25).normalize(), { p } = hold(cr, look, 0.1, 0.1);
    const a = hd.clone().addScaledVector(F, 1.9).addScaledVector(R, -0.45), b = camEnd(p, look), tgt = hd.clone().lerp(p, 0.55).lerp(p, k);
    K.cam(c, a.clone().lerp(b, k).toArray(), tgt.toArray(), 30, { hand: 1 - k });
    return K.out(c, { blur: 3 * (1 - k), range: 0.3 }, null, { set: { cheer: 0 }, key: KEY });
  };
  TL.line('l122', fourYearsAgo, 'handed', handed, 'a', dateAndPlace, 'the', worstDay);

  // ---- 123  A stadium. A thousand heroes on the ground. One boy standing, in a jacket with a stripe. ---------------------------------
  const HEAD = BOY.clone().setY(1.6), CHEST = BOY.clone().setY(1.22), PACK = V(-15.5, 0, 8.6);
  const photoStadium = c => photoShot(K, c, PHOTO.tgt, lerp(fillFov(1), fillFov(1.06), ease.out(c.u)));
  const photoThousand = c => {
    const e = ease.inOut(c.u), aim = PHOTO.tgt.clone().lerp(PACK, e);
    return photoShot(K, c, aim, lerp(fillFov(1.06), 15, e), g => HUD.label(g, '1,000', W * 0.5, H * 0.78, 200, { pop: ease.out(clamp((c.lt - 0.1) / 0.2)), color: GOLD }));
  };
  const photoBoy = c => { const e = ease.inOut(clamp(c.lt / (c.dur * 0.9))); return photoShot(K, c, PACK.clone().lerp(BOY.clone().setY(0.9), e), lerp(15, 4.2, e), null, { focus: [BOY.x, BOY.z], shadowBox: 30 }); };
  const photoStripe = c => { const e = ease.inOut(c.u); return photoShot(K, c, BOY.clone().setY(lerp(0.9, 1.22, e)), lerp(4.2, 1.45, e), null, { focus: [BOY.x, BOY.z], shadowBox: 12 }); };
  // the same view of his chest, now: the photo's lens turned with him from the photo's heading to his own
  const realStripe = c => {
    field(c, { near: 0.2 }); const th = theo(), ch = th.w('chest'), rel = PHOTO.pos.clone().sub(CHEST).applyAxisAngle(V(0, 1, 0), (THH - BOYH) * DEG).normalize();
    const half = PHOTO.pos.distanceTo(CHEST) * Math.tan(1.45 * DEG / 2), d0 = half / Math.tan(13 * DEG), cam = ch.clone().addScaledVector(rel, d0);      // framed as the photo left him
    K.cam(c, cam.toArray(), [ch.x, ch.y + 0.04, ch.z], 26, { push: 0.55, ease: ease.out });
    return K.out(c, { blur: 4, range: 0.3 }, null, { set: { cheer: 0 }, key: KEY, flash: 0.35 * (1 - clamp(c.lt / 0.12)) });
  };
  TL.line('l123', photoStadium, 'thousand', photoThousand, 'one', photoBoy, 'in', photoStripe, 'stripe', realStripe);

  // ---- 124  "I had four years and a face. So I hired the face." -----------------------------------------------------------------------
  const fourYearsFace = c => {
    field(c); theo(); const talk = Math.sin(c.t * 15) > -0.2, cr = crane(c.t, talk ? 'talk' : 'stern', holdPose(K.crane.d, 0.55)), hd = cr.w('headC');
    hold(cr, F.clone().add(V(0, 0.6, 0)).normalize());
    const cam = hd.clone().addScaledVector(F, 1.7).addScaledVector(R, 0.55); cam.y -= 0.2;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.22, hd.z], 32, { push: 0.06 });
    return K.out(c, { blur: 4, range: 0.3 }, null, { set: { cheer: 0 }, key: KEYR });
  };
  // the dryer ticket from chapter I, the face clipped to it, HIRED
  const hiredFace = c => K.flat(c, '#2A2733', g => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5B4A3C'); bg.addColorStop(1, '#3A2E25'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    ticket(g, W * 0.42, H * 0.5 - 430, 0.6, { hand: [1, 1], rot: -0.04 });
    const k = ease.out(clamp(c.lt / 0.25)); if (K.photoFace) { g.save(); g.translate(W * 0.66, lerp(H * 0.9, H * 0.42, k)); g.rotate(0.07);
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = '#F3EEE2'; g.fillRect(-190, -190, 380, 380); g.shadowColor = 'transparent';
      g.drawImage(K.photoFace, -170, -170, 340, 340); g.fillStyle = '#9AA0B4'; g.fillRect(-26, -214, 52, 70); g.restore(); }
    HUD.stamp(g, 'HIRED', W * 0.5, H * 0.56, clamp((c.lt - 0.38) / 0.12), { size: 170, rot: -0.14 });
  });
  TL.line('l124', fourYearsFace, 'so', hiredFace);

  // ---- 125  "And I gave a thousand heroes seven hundred hours each to learn how to stop it." ---------------------------------------------
  const gaveThousand = c => {
    field(c, { near: 1 }); theo();
    K.cam(c, [-3, 1.9, 9], [4, 8.5, 40], 44, { push: 0.06 });
    return K.out(c, {}, g => HUD.label(g, '1,000 HEROES', W * 0.5, H * 0.8, 150, { pop: ease.out(clamp(c.lt / 0.2)), color: GOLD }), { set: { cheer: 0 } });
  };
  // the Room: one hero after another, an hour each, and the count
  const WHO = ['s0', 's1', 's2', 's3', 's4', 's5'], BEAT = 0.2;
  const sevenHundred = c => {
    K.in(c, 'room', { near: 0.3 }); const i = Math.floor(c.lt / BEAT), f = (c.lt % BEAT) / BEAT, n = WHO[i % WHO.length], a = K[n], hit = Math.sin(Math.PI * clamp((f - 0.3) / 0.55));
    a.at(0.05, -0.95, 0).face(f > 0.3 ? 'fierce' : 'grin').pose(punchPose(a.d, Math.sin(Math.PI * f)));
    K.theo.at(0, 0, 180).tilt(-10 * hit, 3 * hit).face(hit > 0.4 ? 'scream' : 'deadpan').pose(K.pocket({ lean: -1 }));
    K.cam(c, [2.5, 1.35, -0.5], [0, 1.15, -0.5], 36);
    const hours = Math.min(700, Math.round(700 * ease.in(clamp(c.lt / (c.dur - 0.15)))) || 1);
    return K.out(c, {}, g => { HUD.label(g, `HOUR ${hours}`, W * 0.2, H * 0.86, 110, { color: '#FFFFFF' }); HUD.label(g, '× 1,000', W * 0.8, H * 0.82, 120, { color: GOLD, pop: ease.out(clamp((c.lt - 0.5) / 0.2)) }); }, { key: KEY });
  };
  // the photo again, the boy ringed in red: what they were trained to stop
  const toStop = c => photoShot(K, c, BOY.clone().setY(0.9), 3.4, g => { const [x, y] = K.px(BOY.clone().setY(0.9)); markerRing(g, x, y, 190, clamp((c.lt - 0.55) / 0.35)); }, { focus: [BOY.x, BOY.z], shadowBox: 20 });
  TL.line('l125', gaveThousand, 'seven', sevenHundred, 'learn', toStop);

  // ---- 126  He lifts the microphone. 127  "All of you. Now." ---------------------------------------------------------------------------
  const micPose = (d, k) => {
    const s = A.dimsOf(d), hy = A.dimsOf(d).headY, P0 = { ...standPose(d, {}), handR: [-0.2, d.hipH + 0.02, 0.12], elbowR: [-1, -0.5, 0], fingersR: [0.9, 0.15, 0.3], palmR: [0.2, 0, -1], curlR: [0, 0.46, 0.5, 0.47, 0.39] };
    const P1 = { ...P0, handR: [-0.09, hy - 0.3, 0.19], elbowR: [-1, -0.7, 0.1], head: [-5, 0, 0], chest: [-5, 0, 0] };      // the mic under his chin: higher, it masks his mouth
    return mixPose(P0, P1, k);
  };
  const liftsMic = c => {
    field(c); theo(); const k = ease.inOut(clamp((c.lt - 0.25) / 0.6)), cr = crane(c.t, k > 0.7 ? 'stern' : 'calm', micPose(K.crane.d, k)), hd = cr.w('headC');
    K.give('mic', HR.makeMic, cr.fig.handR, [0.04, 0.066, 0.05]);
    const cam = hd.clone().addScaledVector(F, 2.4).addScaledVector(R, 0.9); cam.y = 1.15;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.35, hd.z], 34, { push: 0.05 });
    return K.out(c, { blur: 3, range: 0.35 }, null, { set: { cheer: 0 }, key: KEYR });
  };
  TL.line('l126', liftsMic);
  const allOfYou = c => {
    field(c, { near: 0.5 }); theo(); const cr = crane(c.t, 'order', micPose(K.crane.d, 1)), hd = cr.w('headC');
    K.give('mic', HR.makeMic, cr.fig.handR, [0.04, 0.066, 0.05]);
    const cam = hd.clone().addScaledVector(F, 1.3).addScaledVector(R, 0.38); cam.y -= 0.18;      // from his left: the mic is in his right hand
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.06, hd.z], 28, { push: 0.12, ease: ease.out });
    return K.out(c, { blur: 4, range: 0.3 }, null, { set: { cheer: 0 }, key: KEY });
  };
  // the hook's own frames: the thousand on their feet, and the rest
  const replay = (name, n, a = 0, speed = 1, o = {}) => {
    const fn = c => {
      const s = TL.shots.find(x => x.name === name && x.id < 'l014'); if (!s) throw new Error('replay: no hook shot ' + name);
      const r = TL.frame(Math.min(s.t0 + a + c.lt * speed, s.t1 - 0.01), c.f), ov = r.overlay, fl = (o.flash ?? 0.55) * (1 - clamp(c.lt / 0.1));
      if (r.post && o.post) Object.assign(r.post, o.post);
      r.overlay = g => { if (ov) ov(g); if (fl > 0) HUD.flash(g, fl, '#FFFFFF'); };
      return r;
    };
    Object.defineProperty(fn, 'name', { value: n }); return fn;
  };
  const nowRise = replay('rise', 'nowRise', 0, 0.96, { flash: 0 });
  TL.line('l127', allOfYou, 'now', nowRise);
  // ---- 128  You know the rest. 129  The fire. The bus. The light. One step to the left. -----------------------------------------------
  const knowRest = replay('you', 'knowRest', 0, 0.66, { flash: 0 });
  TL.line('l128', knowRest);
  TL.line('l129', replay('torrent', 'rFire', 0.05), 'bus', replay('impact', 'rBus', 0.12), 'light', replay('beamgo', 'rLight', 0.12), 'one', replay('step', 'rStep', 0, 0.5));

  // ---- the face from the photo, for the ticket ---------------------------------------------------------------------------------------
  K.preps.push(snap => {
    const c0 = { lt: 0, dur: 1, u: 0, t: PHOTO.time, f: 0 }; photoShot(K, c0, HEAD, 1); const hd = K.theo.w('headC');
    K.photoFace = snap(photoShot(K, c0, hd.clone().add(V(0, -0.06, 0)), 0.55, null, { focus: [BOY.x, BOY.z], shadowBox: 8 }), 520, 520, [(W - H) / 2, 0, H, H]);
  });

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l120' && q.id <= 'l129'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0;
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = L('l129').cutOut, LT = LAND();
  // the silence the stadium was left in; something coming down out of the sky; the landing
  fx(at('skyDrop'), 'air', { to: at('nowRise'), gain: 0.35, seed: 198 });
  fx(at('skyDrop'), 'whoosh', { dur: LT - at('skyDrop'), f0: 200, f1: 1800, gain: 0.6, seed: 61 });
  fx(LT, 'impact', { gain: 0.9 }); fx(LT, 'boom', { gain: 0.7 }); fx(LT + 0.04, 'clatter', { gain: 0.4, seed: 194 });
  fx(at('paragonPoster', 0.42), 'shing', { f: 1500, gain: 0.35 });
  // the photograph: paper, the flashback, the pen, the push into it
  fx(at('photoOut', 0.75), 'paper', { gain: 0.5, seed: 15 });
  fx(at('fourYearsAgo'), 'rewind', { dur: 0.5, gain: 0.4 }); fx(at('fourYearsAgo', 0.1), 'ghosts', { dur: len('fourYearsAgo') + len('handed'), gain: 0.25 });
  fx(at('handed', 0.4), 'paper', { gain: 0.45, seed: 16 }); fx(at('dateAndPlace', 0.12), 'scribble', { dur: 0.35, gain: 0.35 }); fx(at('dateAndPlace', 0.6), 'scribble', { dur: 0.4, gain: 0.35 });
  fx(at('worstDay', 0.9), 'riser', { dur: len('worstDay') - 0.9, gain: 0.3 });
  fx(at('photoStadium'), 'freeze', { gain: 0.3 }); fx(at('photoBoy'), 'whoosh', { dur: 0.4, f0: 300, f1: 1200, gain: 0.3, seed: 62 }); fx(at('photoStripe'), 'whoosh', { dur: 0.4, f0: 300, f1: 1400, gain: 0.3, seed: 63 });
  fx(at('realStripe'), 'swish', { gain: 0.35, seed: 191 });
  fx(at('hiredFace', 0.05), 'paper', { gain: 0.45, seed: 17 }); fx(at('hiredFace', 0.38), 'thud', { gain: 0.9, seed: 14 }); fx(at('hiredFace', 0.39), 'slap', { gain: 0.6 });
  for (let t = at('sevenHundred'); t < at('toStop') - 0.05; t += BEAT) fx(t + BEAT * 0.45, 'slap', { gain: 0.4, seed: 30 + Math.round(t * 10) % 9 });
  fx(at('sevenHundred'), 'odometer', { dur: len('sevenHundred'), gain: 0.3 });
  fx(at('toStop', 0.55), 'scribble', { dur: 0.35, gain: 0.4 });
  // the microphone: a squeal of feedback, then the order, then the thousand
  fx(at('liftsMic', 0.75), 'shing', { f: 3200, gain: 0.25 }); fx(at('liftsMic', 0.8), 'tap', { gain: 0.4 });
  fx(at('nowRise', 0.25), 'riser', { dur: 1.1, gain: 0.6 }); fx(at('nowRise', 0.4), 'zap', { dur: 0.8, gain: 0.7 }); fx(at('nowRise', 0.48), 'thunder', { gain: 0.7 });
  fx(at('nowRise'), 'cheer', { to: at('knowRest'), gain: 0.5 });
  // you know the rest: the hook's sounds, in full
  fx(at('rFire'), 'flame', { dur: len('rFire') + 0.3, seed: 230 }); fx(at('rFire', 0.46), 'boom', { gain: 0.8 });
  fx(at('rBus', 0.08), 'crash'); fx(at('rBus', 0.08), 'boom'); fx(at('rBus', 0.3), 'clatter', { gain: 0.7 });
  fx(at('rLight'), 'beam', { dur: len('rLight') + 0.1 }); fx(at('rLight'), 'boom', { gain: 0.6 });
  fx(at('rStep', 0.1), 'scribble', { dur: 0.9 }); fx(at('rStep', 1.1), 'scribble', { dur: 0.7 });
  // music: the mystery from the landing to the photo in red; the drop for the order; the hook's clash for the rest
  fx(at('craneName'), 'music', { id: 'mystery', to: at('liftsMic') });
  fx(at('nowRise'), 'music', { id: 'clash', to: END });
}
