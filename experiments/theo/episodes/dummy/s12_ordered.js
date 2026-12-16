// XII · What you ordered (lines 151-162). The floodlights are out and the dust comes down. Crane is on his knees in the glass a few
// metres from the boy and asks him what he is. The helicopter pulls back until the frame is the oracle's photograph, to the inch: the
// print is in Crane's hands, he built it himself. Under the school the Room's door has its schedule, in his own hand, and now he is the
// one on the spot in the bib; the door shuts on him. Evening: Hollis mops the same corner first; the token goes over his shoulder and he
// catches it without looking, and keeps mopping. Theo walks away down the hall with his hands in his pockets.
//
// The field is photo.js aftermath() (all 997 where the photograph has them, the XI marks, Crane kneeling at KNEEL), with the smoke's
// clock running so that it is the photograph's frozen moment exactly when the pull-back arrives at the helicopter's lens.
import { V, THREE, A, HUD, HR, W, H, DEG, TAU, clamp, lerp, ease, standPose, walkPose, glint, RM } from './kit.js';
import { PHOTO, BOY, BOYH, usePhoto, photoShot, makePrint, oracle, PRINT_W, aftermath, KNEEL, KNEELH, BROKEN, kneelPose, lerpAngle } from './photo.js';
import { ticket } from './s01_nine.js';
import { hollisKit } from './hollis.js';
import { GOLD, INK, canvasTex } from './four.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55];
// the hall at the end of the day: warm, low, a little faded
const EVE = { exposure: 0.86, tint: [1.12, 0.97, 0.84], sat: 0.93, contrast: 1.06, vig: 0.44, bloom: [0.55, 0.5, 1.2] };

// the bib the Room's Target wears (Theo's, the same print): front with the roundel, back with TARGET and his number
const INKC = '#1B1A2A';
const bibTex = back => canvasTex(512, 560, (g, w, h) => {
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.strokeStyle = INKC; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36);
  g.fillStyle = INKC; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (back) { g.font = `${h * 0.13}px Anton`; g.fillText('TARGET', w / 2, h * 0.17, w * 0.7); g.font = `${h * 0.6}px Anton`; g.fillText('13', w / 2, h * 0.6); }
  else {
    const cx = w / 2, cy = h * 0.38, R = w * 0.26;
    for (const [k, c] of [[1, INKC], [0.8, '#FFFFFF'], [0.6, INKC], [0.4, '#FFFFFF'], [0.2, '#FF7A1A']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, R * k, 0, TAU); g.fill(); }
    g.fillStyle = INKC; g.font = `${h * 0.2}px Anton`; g.fillText('TARGET', cx, h * 0.8, w * 0.8);
  }
  g.fillStyle = '#9AA0B4'; for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
});
function makeBib() {
  const grp = new THREE.Group();
  for (const [back, z, ry] of [[0, 1, 0], [1, -1, Math.PI]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.32), new THREE.MeshBasicMaterial({ map: bibTex(back), color: new THREE.Color(0.95, 0.95, 0.95) }));
    m.position.z = z; m.rotation.y = ry; grp.add(m); m.userData.side = z;
  }
  return grp;
}

// the schedule on the Room's door: TARGET, his name, and the signature under it all (he wrote it four years ago)
function craneSheet(g, w, h) {
  g.fillStyle = '#FFFDF6'; g.fillRect(40, 838, w - 80, 96);
  g.fillStyle = '#1B1A2A'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '30px Elite'; g.fillText('TARGET:', 70, 862);
  g.fillStyle = '#B8322A'; g.font = '50px Caveat'; g.fillText('A. Crane', 230, 860);
  g.fillStyle = '#1B1A2A'; g.font = '26px Elite'; g.fillText('APPROVED:', 70, 910);
  g.strokeStyle = '#22386E'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(250, 920);
  g.bezierCurveTo(270, 870, 300, 870, 296, 906); g.bezierCurveTo(300, 930, 330, 880, 350, 898); g.bezierCurveTo(372, 918, 392, 878, 420, 900);
  g.bezierCurveTo(440, 916, 470, 890, 520, 896); g.bezierCurveTo(560, 900, 600, 884, 640, 890); g.stroke();
  g.fillStyle = '#22386E'; g.font = '44px Caveat'; g.fillText('A. Crane', 470, 876);
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  usePhoto(K);
  if (!K.faceOn) { K.faceOn = true; K.preps.push(snap => {      // the face from the photo, for the ticket (chapter IX makes the same one)
    if (K.photoFace) return; const c0 = { lt: 0, dur: 1, u: 0, t: PHOTO.time, f: 0 }; photoShot(K, c0, BOY.clone().setY(1.6), 1); const hd = K.theo.w('headC');
    K.photoFace = snap(photoShot(K, c0, hd.clone().add(V(0, -0.06, 0)), 0.55, null, { focus: [BOY.x, BOY.z], shadowBox: 8 }), 520, 520, [(W - H) / 2, 0, H, H]); }); }
  const HK = hollisKit(K), { toW } = HK;
  const fwd = h => V(Math.sin(h * DEG), 0, Math.cos(h * DEG)), leftOf = h => V(Math.cos(h * DEG), 0, -Math.sin(h * DEG));
  const talking = (t, a, b, f = 15) => (Math.sin(t * f) > -0.1 ? a : b);

  // ---- the field --------------------------------------------------------------------------------------------------------------------------
  const TOC = Math.atan2(KNEEL.x - BOY.x, KNEEL.z - BOY.z) / DEG;                      // Theo facing Crane
  const CF = fwd(KNEELH), CR_ = leftOf(KNEELH).negate();                                // Crane's front and right
  const HELI0 = T('l154'), HELI1 = T('l154', 'boy') + 0.05;                             // the pull-back: from his face to the photograph's lens
  const DAWN0 = T('l151') - 0.1;                                                        // the lights are out: the picture comes back up over two shots
  const dawn = t => ease.inOut(clamp((t - DAWN0) / 2.4));
  const dim = t => { const k = dawn(t); return { exposure: lerp(0.52, 1, k), vig: lerp(0.78, 0.3, k), sat: lerp(0.62, 1.04, k) }; };
  const field = (c, o = {}) => ({ ...aftermath(K, c, { near: o.near ?? 0.3, time: PHOTO.time + Math.min(0, c.t - HELI1), clear: o.clear }), dusk: 1 - dawn(c.t) });      // the sky comes back with the picture
  const theoAt = (h, face = 'deadpan', head = [10, 0, 0], fo) => K.theo.at(BOY.x, BOY.z, h).tilt(0, 0).face(face, fo).pose({ ...K.pocket({ lean: -1 }), head });
  const crane = (face = BROKEN, o = {}) => K.crane.at(KNEEL.x, KNEEL.z, KNEELH).tilt(0, 0).face(face, o.fo).pose(kneelPose(K.crane.d, o));
  const talk = (t, f, open = 0.06) => ({ ...f, open: Math.sin(t * 15) > -0.1 ? open : 0.01 });

  // ---- 151  He is on his knees in the glass. -----------------------------------------------------------------------------------------------
  // low, in front of him and to his right: the glass round his knees, the lane running back to the burning bus
  const kneesGlass = c => {
    const cam = KNEEL.clone().addScaledVector(CF, 2.0).addScaledVector(CR_, -1.35);      // his front left, looking down on the glass round his knees: west of the trench, its mound would hide him
    const set = field(c, { clear: [[cam.x, cam.z, 1.4]] }); crane(BROKEN, { slump: 1 }); theoAt(TOC);
    K.cam(c, [cam.x, 1.25, cam.z], [KNEEL.x, 0.6, KNEEL.z], 36, { push: 0.07 });
    return K.out(c, dim(c.t), null, { set, key: KEYR, focus: [KNEEL.x, KNEEL.z], shadowBox: 10 });
  };
  // from behind him: his back in the bottom left, the boy he came down on standing in the middle of the frame, hands in his pockets
  const kneelWide = c => {
    const cam = KNEEL.clone().addScaledVector(CF, -2.4).addScaledVector(CR_, 0.75);
    const set = field(c, { clear: [[cam.x, cam.z, 1.5]] }); crane(BROKEN, { slump: 1, look: -6 }); theoAt(TOC, 'deadpan', [12, 0, 0]);
    K.cam(c, [cam.x, 1.05, cam.z], [BOY.x, 1.0, BOY.z], 32, { push: 0.05 });
    return K.out(c, { ...dim(c.t), blur: 2.5, range: 0.25 }, null, { set, key: KEY, focus: [BOY.x, BOY.z], shadowBox: 14 });
  };
  TL.line('l151', kneesGlass, 'in', kneelWide);

  // ---- 152  "I did it to save them. What are you?" --------------------------------------------------------------------------------------------
  const saveThem = c => {
    const set = field(c); const cr = crane(talk(c.t, BROKEN, 0.05), { slump: 0.7, look: -26 }), hd = cr.w('headC'); theoAt(TOC);
    const cam = hd.clone().addScaledVector(CF, 1.25).addScaledVector(CR_, 0.25); cam.y += 0.42;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.08, hd.z], 30, { push: 0.05 });
    return K.out(c, { blur: 3, range: 0.3 }, null, { set, key: KEYR, focus: [KNEEL.x, KNEEL.z], shadowBox: 8 });
  };
  // past the boy's right shoulder, down to him: small, looking up
  const whatAreYou = c => {
    const set = field(c); const cr = crane(talk(c.t, { ...BROKEN, eyeH: 0.1, lidDrop: 0.2, browIn: 0.56 }, 0.07), { slump: 0.5, look: -34 }), hd = cr.w('headC');
    const th = theoAt(TOC, 'deadpan', [14, 0, 0]), cam = toW(th, -0.38, 1.78, -0.95);
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.2, hd.z], 24, { push: 0.04 });
    return K.out(c, { blur: 2.5, range: 0.3 }, null, { set, key: KEY, focus: [KNEEL.x, KNEEL.z], shadowBox: 10 });
  };
  TL.line('l152', saveThem, 'what', whatAreYou);

  // ---- 153  "What you ordered." ------------------------------------------------------------------------------------------------------------
  // from down where Crane is: the boy against the smoke, deadpan; he says it and holds
  const SAY1 = L('l153').t1;
  const ordered = c => {
    const set = field(c); crane(BROKEN, { slump: 0.6, look: -30 });
    const th = theoAt(TOC, c.t < SAY1 ? talking(c.t, 'say', 'deadpan') : 'deadpan', [16, 0, 0]), hd = th.w('headC');
    const toC = KNEEL.clone().sub(BOY).normalize(), cam = BOY.clone().addScaledVector(toC, 1.45).addScaledVector(leftOf(TOC), -0.12); cam.y = 1.08;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.12, hd.z], 30, { push: 0.07 });
    return K.out(c, { blur: 2, range: 0.3 }, null, { set, key: KEY, focus: [BOY.x, BOY.z], shadowBox: 8 });
  };
  TL.line('l153', ordered);

  // ---- 154  The helicopter pulls back. A stadium. A thousand heroes on the ground. One boy standing. ------------------------------------
  // one move: from his face (he turns and looks up at the noise) straight back along the line to the helicopter, until the frame is the
  // photograph's: its lens, its aim, its field of view; then it holds
  const HEAD = BOY.clone().setY(1.6), UPL = PHOTO.pos.clone().sub(HEAD), DL = UPL.length(); UPL.normalize();
  const heliBack = c => {
    const u = clamp((c.t - HELI0 - 0.35) / (HELI1 - HELI0 - 0.35)), e = ease.inOut(u), turn = ease.inOut(clamp((c.t - HELI0 + 0.1) / 1.0));
    const d = 1.4 * Math.pow(DL / 1.4, e), near = Math.min(PHOTO.near, Math.max(0.3, d * 0.06));
    const set = field(c, { near }); crane(BROKEN, { slump: 1 });
    K.theo.at(BOY.x, BOY.z, lerpAngle(TOC * DEG, BOYH * DEG, turn) / DEG).tilt(0, 0).face('deadpan', u >= 1 ? { blink: 0 } : undefined).pose({ ...K.pocket({ lean: -1 }), head: [lerp(12, -30, turn), 0, 0] });
    const cam = HEAD.clone().addScaledVector(UPL, d), tg = HEAD.clone().lerp(PHOTO.tgt, Math.pow(e, 2.2));
    K.cam(c, cam.toArray(), tg.toArray(), lerp(32, PHOTO.fov, e), { hand: 1 - e });
    return K.out(c, {}, null, { set, key: KEY, focus: [lerp(BOY.x, -6, e), lerp(BOY.z, -2, e)], shadowBox: lerp(10, 64, e) });
  };
  TL.line('l154', heliBack);

  // ---- 155  It is the photograph, to the inch. He spent four years building it himself. -----------------------------------------------------
  // the frame becomes the print: it is in his hands, the picture where the frame's picture was; back up over his shoulder
  const PICW = PRINT_W * 1620 / 1728, DFILL = PICW / (2 * Math.tan(15 * DEG) * (W / H) * (1620 / W));
  const held = (cr, lift = 0.1) => {
    const p = cr.w('wrL').lerp(cr.w('wrR'), 0.5).add(V(0, lift, 0)), hd = cr.w('headC'), m = K.give('print', () => makePrint(K), K.set.scene, p.toArray());
    m.lookAt(hd); return { m, p, n: hd.clone().sub(p).normalize(), hd };
  };
  const toInch = c => {
    const k = ease.inOut(clamp((c.lt - 0.35) / (c.dur - 0.35))), set = field(c, { near: lerp(0.03, 0.25, k) });
    theoAt(BOYH, 'deadpan', [-30, 0, 0]); const cr = crane({ ...BROKEN, lidDrop: 0.5 }, { slump: 0.8, hands: 1, look: 14 }), { p, n, hd } = held(cr);
    const a = p.clone().addScaledVector(n, DFILL), b = hd.clone().addScaledVector(CR_, 0.42).addScaledVector(CF, -0.42).add(V(0, 0.3, 0));
    const cam = a.clone().lerp(b, k), tg = p.clone().lerp(p.clone().lerp(hd, 0.25), k);
    K.cam(c, cam.toArray(), tg.toArray(), 30, { hand: k });
    return K.out(c, { blur: 3 * k, range: 0.25 }, null, { set, key: KEYR, flash: 0.75 * (1 - clamp(c.lt / 0.16)), focus: [KNEEL.x, KNEEL.z], shadowBox: 6 });
  };
  // his face over it, from below the print: the back of it to us, the oracle's violet hand on it
  const fourYears = c => {
    const set = field(c); theoAt(BOYH, 'deadpan', [-30, 0, 0]);
    const cr = crane({ ...BROKEN, lidDrop: 0.52, browIn: 0.55 }, { slump: 0.8, hands: 1, look: 14 }), { hd } = held(cr);
    const cam = KNEEL.clone().addScaledVector(CF, 0.95).addScaledVector(CR_, -0.18); cam.y = 0.98;
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.12, hd.z], 30, { push: 0.06 });
    return K.out(c, { blur: 3, range: 0.25 }, null, { set, key: KEYR, focus: [KNEEL.x, KNEEL.z], shadowBox: 6 });
  };
  TL.line('l155', toInch, 'he', fourYears);

  // ---- 156  The oracle was right. She never said who made you. -------------------------------------------------------------------------------
  const oracleRight = c => K.flat(c, '#000', g => {
    const s = lerp(1, 1.05, c.u); g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
    oracle(g, c.t, K.photo, { eyes: 1, reach: 1, take: 0 }); g.restore();
    HUD.flash(g, 1 - clamp(c.lt / 0.14), '#F4EEFF');
  });
  // who made him: the ticket from dryer No. 7, his face clipped to it, HIRED; and the name of whoever wrote it, signed at the foot
  const whoMadeYou = c => K.flat(c, '#2A2733', g => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5B4A3C'); bg.addColorStop(1, '#3A2E25'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const s = lerp(1, 1.07, ease.inOut(c.u)); g.save(); g.translate(W * 0.47, H * 0.5); g.scale(s, s); g.translate(-W * 0.47, -H * 0.5);
    ticket(g, W * 0.42, H * 0.5 - 430, 0.6, { hand: [1, 1], rot: -0.04 });
    if (K.photoFace) { g.save(); g.translate(W * 0.66, H * 0.42); g.rotate(0.07);
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = '#F3EEE2'; g.fillRect(-190, -190, 380, 380); g.shadowColor = 'transparent';
      g.drawImage(K.photoFace, -170, -170, 340, 340); g.fillStyle = '#9AA0B4'; g.fillRect(-26, -214, 52, 70); g.restore(); }
    HUD.stamp(g, 'HIRED', W * 0.5, H * 0.56, 1, { size: 170, rot: -0.14 });
    const k = clamp((c.lt - c.word('made') + 0.2) / 0.5);
    if (k > 0) { g.save(); g.fillStyle = '#22386E'; g.font = '92px Caveat'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.translate(W * 0.28, H * 0.86); g.rotate(-0.05);
      g.beginPath(); g.rect(-10, -80, 560 * k, 160); g.clip(); g.fillText('— A. Crane', 0, 0); g.restore(); }
    g.restore();
  });
  TL.line('l156', oracleRight, 'she', whoMadeYou);

  // ---- 157  Under the school there is a white room, and a schedule on its door. A thousand students. One hour each. -------------------------
  // the Room by day; on the spot facing the door, in the bib: Crane
  const SH = V(0, 1.5, RM.door[2] + 0.03);
  const roomIn = (c, o = {}) => { const rm = K.in(c, 'room', { near: o.near ?? 0.3 }); K.sheet('crane', craneSheet); return rm; };
  const bibOn = cr => K.give('bib13', makeBib, cr.fig.chest, [0, -0.25, 0]);
  const fitBib = cr => {      // the two halves of the bib against his chest and his back (measured on his figure: half the chest's depth)
    const b = bibOn(cr); for (const m of b.children) m.position.z = m.userData.side * 0.16; return b;
  };
  const standCrane = (x = 0, z = 0, h = 180, face = { ...BROKEN, lidDrop: 0.36 }) => { const cr = K.crane.at(x, z, h).tilt(0, 0).face(face); cr.pose({ ...standPose(cr.d, { lean: 4 }), head: [10, 0, 0] }); fitBib(cr); return cr; };
  const underSchool = c => {
    roomIn(c); standCrane();
    K.cam(c, [1.7, 2.8, 4.6], [0, 1.0, -6.6], 34, { push: 0.06 });
    return K.out(c, {}, g => HUD.label(g, 'THE ROOM', 210, 110, 64, { pop: ease.out(clamp(c.lt / 0.2)) }), { set: { door: 0, dim: 0 }, key: KEY });
  };
  const scheduleDoor = c => {
    roomIn(c); standCrane();
    K.cam(c, [0.05, 1.5, SH.z + 1.25], [0, 1.47, SH.z], 30, { push: 0.15 });
    return K.out(c, {}, null, { set: { door: 0, dim: 0 }, key: KEY });
  };
  // Crane from the front, on the spot in the bib; the arithmetic of chapter I over him, his this time
  const thousandHours = c => {
    roomIn(c); const cr = standCrane(), hd = cr.w('headC');
    K.cam(c, [0.35, 1.25, -2.5], [0.5, hd.y - 0.32, 0], 34, { push: 0.06 });      // he stands in the right third, the sum on the left
    return K.out(c, {}, g => {
      HUD.label(g, '1,000 STUDENTS', W * 0.3, H * 0.3, 92, { pop: ease.out(clamp(c.lt / 0.2)) });
      HUD.label(g, '× 1 HOUR EACH', W * 0.3, H * 0.43, 80, { pop: ease.out(clamp((c.lt - c.word('one') + 0.1) / 0.2)) });
      HUD.label(g, '= 41 DAYS', W * 0.3, H * 0.62, 140, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('each') - 0.15) / 0.2)) });
    }, { set: { door: 0, dim: 0 }, key: KEYR });
  };
  TL.line('l157', underSchool, 'schedule', scheduleDoor, 'thousand', thousandHours);

  // ---- 158  "It's only one school day. You wrote the schedule yourself." ---------------------------------------------------------------------
  // the boy in the open door, no bib (it is on Crane), past Crane's right shoulder; then he steps back into the dark and the door shuts,
  // the schedule comes round to face the spot, and we go up to the name at its foot
  const SAY2 = L('l158').t1, BACK = T('l158', 'you') + 0.25, SHUT0 = T('l158', 'wrote') + 0.2, SHUT1 = SHUT0 + 0.55;
  const doorTheo = c => {
    const z = -6.82 - 0.75 * ease.inOut(clamp((c.t - BACK) / 0.6));
    const th = K.theo.at(0, z, 0).tilt(0, 0).face(c.t < SAY2 ? talking(c.t, 'say', 'deadpan') : 'deadpan'); th.pose({ ...K.pocket({ lean: -1 }), head: [6, 0, 0] }); K.bibOn = false; return th;
  };
  const shut = t => 1 - ease.in(clamp((t - SHUT0) / (SHUT1 - SHUT0)));
  const oneDay = c => {
    roomIn(c); standCrane(0, 0, 180, { ...BROKEN, lidDrop: 0.3 }); const th = doorTheo(c), hd = th.w('headC');
    K.cam(c, [0.42, 1.78, 0.95], [hd.x, hd.y - 0.12, hd.z], 15, { push: 0.04 });
    return K.out(c, { blur: 4, range: 0.12 }, null, { set: { door: 1, dim: 0 }, key: KEY });
  };
  const wroteIt = c => {
    roomIn(c, { near: 0.1 }); standCrane(0, 0, 180, { ...BROKEN, lidDrop: 0.3 }); doorTheo(c);
    const m = ease.inOut(clamp((c.t - BACK) / (T('l158', 'yourself') + 0.3 - BACK))), sig = V(0.08, 1.27, SH.z);
    const a = V(0.75, 1.75, 1.05), b = V(sig.x + 0.02, sig.y + 0.02, sig.z + 0.62), cam = a.clone().lerp(b, m), tg = V(0, 1.2, -7).lerp(sig, Math.pow(m, 0.7));
    K.cam(c, cam.toArray(), tg.toArray(), lerp(28, 30, m), { hand: 1 - m });
    const end = L('l159').t0 - 0.05, fade = clamp((c.t - (end - 0.55)) / 0.5);
    return K.out(c, { exposure: 1 - 0.95 * fade }, null, { set: { door: shut(c.t), dim: 0 }, key: KEY, flash: 0 });
  };
  TL.line('l158', oneDay, 'you', wroteIt);

  // ---- 159  Evening. An old man mops a hallway, the same corner first. ----------------------------------------------------------------------
  // chapter IV's corner (-1.3, 15.9), a little further off the lockers so that a camera fits behind his right shoulder
  const CRN = V(-1.0, 0, 15.7), CRNH = 332, HF = fwd(CRNH), HLft = leftOf(CRNH);
  const BEHIND = CRN.clone().addScaledVector(HF, -1.3);            // where Theo stops: right behind him
  const BK = CRN.clone().addScaledVector(HLft, 0.62).addScaledVector(HF, 0.22);
  const bucketOn = () => K.give('bucket', HR.makeBucket, K.set.scene, [BK.x, 0, BK.z], [0, 2.7, 0]);
  const hallIn = c => { const h = K.in(c, 'hall', { near: 0.15 }); return h; };
  const evening = c => {
    hallIn(c); HK.hollis(c.t, { at: CRN, h: CRNH, face: 'kind', bucket: false }); bucketOn();
    K.cam(c, [0.9, 1.55, 3.2], [-1.0, 1.05, 15.6], 34, { push: 0.05 });
    return K.out(c, EVE, g => { HK.sheen(g, c.t, { alpha: 0.22 }); HUD.title(g, 'EVENING', c.lt - 0.1, { x: W * 0.26, y: H * 0.15, size: 120 }); }, { key: KEYR });
  };
  const sameCorner = c => {
    hallIn(c); HK.hollis(c.t, { at: CRN, h: CRNH, face: 'kind', bucket: false }); bucketOn();
    K.cam(c, [0.55, 1.95, 12.9], [-1.55, 0.55, 16.4], 44, { push: 0.05 });
    return K.out(c, EVE, g => HK.sheen(g, c.t), { key: KEY });
  };
  TL.line('l159', evening, 'same', sameCorner);

  // ---- 160  You flick a token over his shoulder. He catches it without looking, and keeps mopping. ------------------------------------------
  // Theo comes up the hall behind him and stops; the right hand out of the pocket, a flick of the thumb; the token goes over Hollis's right
  // shoulder, his right hand comes off the mop and takes it out of the air beside his ear, his head never turns; into his pocket, back
  // to the mop. Theo's hand goes back in his pocket and he turns for the doors.
  const ARRIVE = T('l160') + 0.15, STOP = T('l160', 'token') + 0.1, CATCH = T('l160', 'catches') + 0.1, FLICK = CATCH - 0.6;
  const FROM = BEHIND.clone().addScaledVector(HF, -3.2);
  const theoWalkIn = t => { const u = clamp((t - ARRIVE) / (STOP - ARRIVE)), s = u * u * (3 - 2 * u); return { p: FROM.clone().lerp(BEHIND, s), ph: (s * 3.2) / 1.2 }; };
  const LEAVE = T('l160', 'keeps') + 0.1, TURNED = LEAVE + 0.55;
  const theoHall = t => {
    const th = K.theo, d = th.d, sh = A.dimsOf(d);
    if (t < STOP) { const { p, ph } = theoWalkIn(t), wp = walkPose(d, ph, { stride: 0.36, swing: 0.12, lean: 3 }); th.at(p.x, p.z, CRNH).tilt(0, 0).face('deadpan');
      th.pose({ ...wp, ...K.pocket({ lean: 1 }), footL: wp.footL, footR: wp.footR, hip: wp.hip, kneeL: wp.kneeL, kneeR: wp.kneeR }); th.raw.pockets(true); return th; }
    if (t < LEAVE) {      // the hand out with the token, the flick, the hand back
      const out = ease.inOut(clamp((t - STOP) / 0.45)) * (1 - ease.inOut(clamp((t - CATCH - 0.25) / 0.45))), fl = clamp((t - FLICK + 0.06) / 0.08);
      th.at(BEHIND.x, BEHIND.z, CRNH).tilt(0, 0).face(t < CATCH + 0.3 ? 'deadpan' : 'deadpan');
      const base = K.pocket({ lean: 1, head: [12, 0, 0] });
      th.pose({ ...base, handR: [lerp(-sh.sx + 0.02, -sh.sx + 0.08, out), lerp(d.hipH - 0.02, sh.shY - 0.32 + 0.05 * fl, out), lerp(0.04, 0.24, out)], elbowR: [-1, -0.6, 0],
        fingersR: [0, 0.4, 1], palmR: [0.3, 1, 0], curlR: lerp(0.8, 0.55, fl), head: [12, 0, 0] });
      th.raw.pockets(out < 0.05, 'R'); if (out >= 0.05) th.raw.pockets(true, 'L'); return th;
    }
    const k = ease.inOut(clamp((t - LEAVE) / (TURNED - LEAVE))), s = Math.max(0, t - TURNED) * 1.05;      // turns round and walks off down the middle
    const dx = lerp(BEHIND.x, -0.3, clamp(s / 3.5)) - BEHIND.x, p = V(BEHIND.x + dx, 0, BEHIND.z - s), h = s > 0 ? 180 : lerp(CRNH, 180, k);
    const wp = walkPose(d, s / 1.2, { stride: 0.36, swing: 0.12, lean: 3 }), still = K.pocket({ lean: 1 });
    th.at(p.x, p.z, h).tilt(0, 0).face('deadpan'); th.pose(s > 0 ? { ...wp, ...still, footL: wp.footL, footR: wp.footR, hip: wp.hip, kneeL: wp.kneeL, kneeR: wp.kneeR } : still); th.raw.pockets(true); return th;
  };
  // Hollis through all of it: the stroke goes on; the right hand goes up, closes, down into the pocket, back on the mop
  const UP0 = CATCH - 0.22, POCK = CATCH + 0.5, OVER = () => { const s = A.dimsOf(K.hollis.d); return [-s.sx - 0.2, s.shY + 0.18, -0.02]; };      // beside his right ear
  const MOP = { ...HR.HOLLIS.kind, lookY: -0.03, lidDrop: 0.5 };      // his eyes on the floor
  const hollisHall = (t, face = MOP) => {
    const up = clamp((t - UP0) / 0.2) * 0.5, gr = ease.out(clamp((t - CATCH) / 0.07)), fist = ease.inOut(clamp((t - CATCH - 0.12) / 0.35)) * (1 - ease.inOut(clamp((t - LEAVE + 0.1) / 0.5)));
    const pocket = ease.inOut(clamp((t - POCK) / 0.3)) * (1 - ease.inOut(clamp((t - LEAVE + 0.45) / 0.3)));
    return HK.hollis(t, { at: CRN, h: CRNH, face, bucket: false, amp: t > UP0 && t < LEAVE ? 0.55 : 1, toss: t < POCK ? up : 0, grab: t < POCK ? gr : 0, fist, pocket, over: OVER() });
  };
  const tokenFly = t => {      // { p, R, F }: where it is (null: not in the air or in a hand we see), from Theo's thumb to over Hollis's shoulder
    const R = K.theo.w('wrR').add(V(0, 0.05, 0)), F = toW(K.hollis, OVER()[0] - 0.03, OVER()[1] + 0.05, OVER()[2]);
    const p = t < FLICK || t > POCK + 0.1 ? null : HK.token(t, R, F, FLICK, CATCH, { arc: 0.22, stick: () => K.hollis.w('wrR').add(V(0, 0.02, 0)), scale: 1.8 });
    return { p, R, F };
  };
  const flick = c => {
    hallIn(c); hollisHall(c.t); bucketOn(); theoHall(c.t); const { p, R, F } = tokenFly(c.t);
    const mid = CRN.clone().lerp(BEHIND, 0.5), cam = mid.clone().addScaledVector(HLft, 2.35);      // side on: both at the same distance
    K.cam(c, [cam.x, 1.45, cam.z], [mid.x, 1.25, mid.z], 36, { push: 0.04 });
    return K.out(c, EVE, g => { if (p) { HK.tokTrail(g, c.t, R, F, FLICK, CATCH, { arc: 0.22 }); HK.tokGlint(g, p, 22, 0.8); } }, { key: KEY });
  };
  // from the corner in front of him: his eyes stay down on the mop, the boy behind him, the hand comes up beside his ear and closes on it
  const catches = c => {
    K.in(c, 'hall', { near: 0.05 }); const { hl } = hollisHall(c.t); bucketOn(); theoHall(c.t); const { p } = tokenFly(c.t);
    const cam = toW(hl, 0.18, 1.38, 1.02), tg = toW(hl, -0.12, 1.45, 0.1);      // at the height of his face (from below the white moustache reads as bared teeth), his eyes on the floor
    K.cam(c, cam.toArray(), tg.toArray(), 44, { push: 0.04 });
    return K.out(c, EVE, g => { if (p && c.t < CATCH + 0.12) HK.tokGlint(g, p, 30, 0.9); if (c.t > CATCH - 0.02 && c.t < CATCH + 0.2) { const [x, y] = K.px(p || hl.w('wrR')); glint(g, x, y, 60, 1 - clamp((c.t - CATCH) / 0.2)); } }, { key: KEYR });
  };
  const keepsMopping = c => {
    hallIn(c); hollisHall(c.t); bucketOn(); theoHall(c.t);
    const mid = CRN.clone().lerp(BEHIND, 0.5);
    K.cam(c, [1.5, 1.5, mid.z - 1.7], [mid.x - 0.3, 1.15, mid.z + 0.1], 44, { push: 0.03 });
    return K.out(c, EVE, g => HK.sheen(g, c.t, { alpha: 0.25 }), { key: KEY });
  };
  TL.line('l160', flick, 'he', catches, 'and', keepsMopping);

  // ---- 161  He taught you everything you are. He does not know your name. -----------------------------------------------------------------
  const taughtYou = c => {
    hallIn(c); const { hl } = hollisHall(c.t); bucketOn(); theoHall(c.t); const hd = hl.w('headC');
    const cam = toW(hl, 1.59, 1.42, 0.4);      // his profile from the left at the height of his head: from above the cap hides the face, from below it grimaces
    K.cam(c, cam.toArray(), [hd.x, hd.y - 0.04, hd.z], 26, { push: 0.05 });
    return K.out(c, EVE, null, { key: KEYR });
  };
  // the boy walking at us down the hall; behind him Hollis looks up after him for a moment, then back to the floor
  const LOOK = T('l161', 'know') - 0.3;
  const noName = c => {
    hallIn(c); const look = Math.sin(Math.PI * clamp((c.t - LOOK) / 1.3)) ** 0.7;
    HK.hollis(c.t, { at: CRN, h: CRNH, face: look > 0.3 ? 'blank' : 'kind', bucket: false, amp: 1 - 0.8 * look, look: 70 * look }); bucketOn(); theoHall(c.t);
    K.cam(c, [-1.1, 1.45, 7.0], [-0.03, 1.3, 15.7], 26, { push: 0.03 });
    return K.out(c, EVE, null, { key: KEY, focus: [-0.5, 12.5] });
  };
  TL.line('l161', taughtYou, 'he#2', noName);

  // ---- 162  Seven hundred and twenty thousand rounds. How many would you have lasted? -----------------------------------------------------
  // down the whole hall: Hollis small at the corner, the boy walking away into the light of the doors, hands in his pockets
  const END = L('l162').cutOut, HIT = L('l162').t1 + 0.4;      // cut to black on the last chord, which rings out over the black (the script's last gap is 3.6 s)
  const walkAway = c => {
    hallIn(c); HK.hollis(c.t, { at: CRN, h: CRNH, face: 'kind', bucket: false }); bucketOn(); theoHall(c.t);
    K.cam(c, [0.3, 1.55, 16.6], [-0.1, 1.15, 0], 32, { push: 0.04 });
    return K.out(c, EVE, g => HUD.label(g, '720,000', W * 0.5, H * 0.2, 150, { color: GOLD, ink: INK, pop: ease.out(clamp((c.lt - c.word('rounds') + 0.25) / 0.25)), alpha: 0.92 }), { key: KEY });
  };
  const howMany = c => {
    if (c.t >= HIT) return K.flat(c, '#000000', () => {});
    hallIn(c); HK.hollis(c.t, { at: CRN, h: CRNH, face: 'kind', bucket: false }); bucketOn(); const th = theoHall(c.t), ch = th.w('chest');
    K.cam(c, [ch.x + 0.25, 1.25, ch.z + 2.6], [ch.x, 1.1, ch.z - 3], 34, { hand: 0.6 });
    const dip = clamp((c.t - (HIT - 0.15)) / 0.15);      // a breath of dark into the cut
    return K.out(c, { ...EVE, exposure: EVE.exposure * (1 - 0.6 * dip) }, null, { key: KEY });
  };
  TL.line('l162', walkAway, 'how', howMany);

  // ---- sound: effects on the shots' own moments, the music on the chapter's marks (tools/sound.py music_ordered) -----------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l151' && q.id <= 'l162'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const st0 = (name, dt = 0) => shot(name).t0 + dt;
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const T0 = st0('kneesGlass'), rel0 = t => +(t - T0).toFixed(3);
  fx(T0, 'music', { id: 'ordered', to: END, marks: {
    say: rel0(T('l152')), ordered: rel0(T('l153', 'ordered')), heli: rel0(st0('heliBack')), match: rel0(st0('toInch')), oracle: rel0(st0('oracleRight')),
    made: rel0(T('l156', 'made')), room: rel0(st0('underSchool')), shut: rel0(SHUT1), sig: rel0(SHUT1 + 0.6), eve: rel0(st0('evening')),
    taught: rel0(T('l161', 'taught')), he2: rel0(T('l161', 'he#2')), name: rel0(T('l161', 'name')), rounds: rel0(st0('walkAway')), rword: rel0(T('l162', 'rounds')),
    how: rel0(T('l162', 'how')), hit: rel0(HIT) } });
  // 151-153: the stadium holding its breath, new glass ticking under his knees, small fires in the smoke
  fx(T0, 'air', { to: st0('heliBack'), gain: 0.5, seed: 400 }); fx(T0 + 0.1, 'glass', { dur: 2.2, gain: 0.45, seed: 401 });
  fx(st0('kneelWide'), 'flame', { dur: st0('heliBack') - st0('kneelWide'), gain: 0.12, seed: 402 });
  // 154-155: the rotor grows as we climb to the helicopter; the shutter on the photograph; the print in his hand
  fx(st0('heliBack'), 'rotor', { to: st0('toInch'), gain: 0.9, seed: 403 }); fx(st0('heliBack'), 'air', { to: st0('toInch') + 0.3, gain: 0.6, seed: 404 });
  fx(st0('toInch') - 0.02, 'click', { gain: 0.9 }); fx(st0('toInch', 0.25), 'paper', { gain: 0.6, seed: 405 });
  // 156: into the oracle's dark; the signature written in under HIRED
  fx(st0('oracleRight') - 0.1, 'whoosh', { dur: 0.6, f0: 2200, f1: 500, gain: 0.35, seed: 406 }); fx(T('l156', 'made') - 0.05, 'scribble', { dur: 0.7, gain: 0.9 });
  // 157-158: the Room's hum; the sum; he steps back, the door swings shut and locks, and the hum is gone
  fx(st0('underSchool') - 0.15, 'whoosh', { dur: 0.5, f0: 1800, f1: 400, gain: 0.35, seed: 407 }); fx(st0('underSchool'), 'room', { to: SHUT1, gain: 0.6, seed: 408 });
  fx(st0('thousandHours'), 'blip', { gain: 0.5 }); fx(T('l157', 'one') - 0.1, 'blip', { gain: 0.5 }); fx(T('l157', 'each') + 0.15, 'thud', { gain: 0.5, seed: 409 });
  fx(BACK, 'step', { gain: 0.5, seed: 410 }); fx(BACK + 0.32, 'step', { gain: 0.45, seed: 411 });
  fx(SHUT0, 'creak', { gain: 0.5 }); fx(SHUT1, 'lock', { gain: 0.9 }); fx(SHUT1, 'boom', { gain: 0.55 }); fx(SHUT1, 'thud', { gain: 0.8, seed: 412 });
  // 159-162: the hall at evening: the tubes, the mop on the tiles (one stroke each way of hollis()'s clock), his steps, the token, the catch
  fx(st0('evening'), 'neon', { to: HIT, gain: 0.45, seed: 413 });
  const mopG = t => t < st0('sameCorner') ? 0.25 : t < st0('taughtYou') ? (t > CATCH - 0.3 && t < LEAVE ? 0.35 : 0.55) : t < st0('noName') ? 0.6 : t < st0('walkAway') ? 0.3 : t < st0('howMany') ? 0.15 : 0.07;
  for (let k = Math.ceil(st0('evening') * 1.1); k / 1.1 < HIT - 0.4; k++) fx(k / 1.1 - 0.25, 'mop', { gain: mopG(k / 1.1), seed: 420 + (k % 7) });
  for (let t = ARRIVE + 0.1; t < STOP - 0.15; t += 0.5) fx(t, 'step', { gain: 0.4, seed: 430 + Math.round(t * 10) % 9 });
  const stepG = t => t < st0('taughtYou') ? 0.45 : t < st0('noName') ? 0.3 : t < st0('walkAway') ? lerp(0.35, 0.6, (t - st0('noName')) / (st0('walkAway') - st0('noName'))) : t < st0('howMany') ? 0.2 : 0.45;
  for (let t = TURNED + 0.1; t < HIT - 0.2; t += 0.571) fx(t, 'step', { gain: stepG(t), seed: 440 + Math.round(t * 10) % 9 });
  fx(FLICK, 'coin', { gain: 0.8 }); fx(FLICK + 0.02, 'whoosh', { dur: 0.5, f0: 2500, f1: 4200, gain: 0.12, seed: 450 }); fx(CATCH, 'pat', { gain: 0.9 });
  fx(HIT, 'boom', { gain: 0.6 });
}
