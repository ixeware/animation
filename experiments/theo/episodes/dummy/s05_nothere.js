// V · Not in here (lines 074-083): that afternoon the four of them walk into the Room together, which is not allowed, and nobody stops
// them. "Dance for us, Target." He could end it here: they have had one year, he has had twenty. His right hand comes halfway out of
// the pocket. Then he would be defective by dinner and wiped by morning, and everything Hollis taught him would go with him. The hand
// goes back. He falls half a second early, perfectly. Not in here: out there, where everybody is watching. (The call to subscribe.)
import { V, A, HUD, CH, HR, W, H, DEG, TAU, clamp, lerp, ease, pulse, mixPose, standPose, walkPose, speedLines, burstStar, glint } from './kit.js';
import { fileCard, cctv, wipeLine, hollisKit } from './hollis.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], GOLD = '#FFD33A', RED = '#E0392F', INK = '#2A2C3A';

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// the student handbook, section 12: the rule they break is ringed in red (ring 0..1)
function handbook(g, k, ring) {
  if (k <= 0) return;
  g.save(); g.translate(W * 0.5, H * 0.5 + 40 * (1 - ease.out(clamp(k)))); g.rotate(0.022); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-616, -406, 1240, 820); g.fillStyle = '#F7F3E6'; g.fillRect(-620, -410, 1240, 820);
  g.fillStyle = '#22386E'; g.textAlign = 'left'; g.font = '38px Elite'; g.fillText('HARBOR HILL ACADEMY  ·  STUDENT HANDBOOK', -560, -340); g.fillRect(-560, -318, 1120, 4);
  g.fillStyle = INK; g.font = '84px Anton'; g.fillText('§ 12    ROOM 0', -560, -210);
  const L = [['12.1', 'Each student: one hour a day.'], ['12.2', 'One student in the Room at a time.'], ['12.3', 'A Target that dodges is defective.'], ['12.4', 'Defective Targets are recalibrated.']];
  g.font = '44px Elite'; L.forEach(([n, s], i) => { g.fillStyle = '#6A6E86'; g.fillText(n, -560, -90 + i * 116); g.fillStyle = INK; g.fillText(s, -430, -90 + i * 116); });
  if (ring > 0) {
    const w = g.measureText(L[1][1]).width, cx = (-590 + -430 + w + 30) / 2, cy = -90 + 116 - 16, rx = (w + 190) / 2, ry = 62, n = 70;
    g.strokeStyle = RED; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= n * ring; i++) { const a = -2.8 + i / n * TAU * 1.06, s = 1 + 0.03 * Math.sin(i * 0.8); g.lineTo(cx + rx * s * Math.cos(a), cy + ry * s * Math.sin(a)); }
    g.stroke();
  }
  g.restore();
}
// a red marker ring round a weak spot, with its number (k 0..1 draws it)
function markRing(g, x, y, r, k, n) {
  if (k <= 0) return;
  g.save(); g.lineCap = 'round';
  for (const [c, w] of [['rgba(20,20,30,0.55)', 15], [RED, 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, -1.9, -1.9 + TAU * 1.04 * k); g.stroke(); }
  if (k > 0.6) { const a = clamp((k - 0.6) / 0.3), bx = x + r * 0.8, by = y - r * 0.85; g.globalAlpha = a; g.fillStyle = RED; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(bx, by, 30, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#FFFFFF'; g.font = '40px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), bx, by + 2); }
  g.restore();
}
// the chalk of what Hollis taught him, round the back of his head; k: 0..4 how many are drawn, arrows: 0..1 into his head, loop 0..1
function memories(g, hx, hy, R, k, arrows, loop) {
  const kk = i => clamp(k - i), at = [[1230, 290], [1620, 560], [1180, 850], [1450, 140]];
  if (kk(0) > 0) { const [x, y] = at[0]; CH.loop(g, x, y, 62, 62, { prog: kk(0), w: 8, tilt: 0 }); CH.loop(g, x, y, 20, 20, { prog: kk(0), w: 6, tilt: 0, seed: 3 }); CH.write(g, 'THE TOKEN', x, y + 112, { size: 48, prog: kk(0) }); }
  if (kk(1) > 0) {      // the old man and his mop
    const [x, y] = at[1], p = kk(1);
    CH.stick(g, { head: [x, y - 170], r: 40, neck: [x - 4, y - 125], hip: [x - 10, y + 50], hands: [[x - 80, y - 60], [x - 70, y - 30]], feet: [[x - 50, y + 220], [x + 30, y + 220]] }, { prog: p, w: 8, seed: 5 });
    CH.line(g, [[x - 120, y - 140], [x - 50, y + 225]], { prog: CH.sub(p, 0.5, 1), w: 9, seed: 8 }); CH.line(g, [[x - 100, y + 228], [x + 10, y + 228]], { prog: CH.sub(p, 0.8, 1), w: 14, seed: 9 });
  }
  if (kk(2) > 0) { const [x, y] = at[2]; CH.write(g, '½ SECOND EARLY', x, y, { size: 64, prog: kk(2) }); }
  if (kk(3) > 0) { const [x, y] = at[3]; CH.write(g, '"HANDS REMEMBER"', x, y, { size: 66, prog: kk(3) }); }
  if (arrows > 0) {
    const to = [hx + R * 1.05, hy];
    [[at[0][0] - 80, at[0][1] + 20], [at[1][0] - 150, at[1][1] - 40], [at[2][0] - 260, at[2][1] - 40], [at[3][0] - 300, at[3][1] + 40]].forEach((a, i) => CH.arrow(g, a, [to[0] + 10 * i, to[1] - 60 + 40 * i], { prog: clamp(arrows * 1.6 - i * 0.2), w: 7, bend: 0.18, seed: 11 + i, head: 34 }));
  }
  if (loop > 0) CH.loop(g, hx, hy, R * 1.3, R * 1.32, { prog: loop, w: 11, tilt: -0.1, seed: 7 });
}
// a subscribe button (no logo): red, then grey when pressed; and the pointer that presses it
function subButton(g, x, y, k, press, done) {
  if (k <= 0) return;
  const s = ease.out(clamp(k)) * (1 - 0.08 * press), w = 600, h = 136;
  g.save(); g.translate(x, y); g.scale(s, s); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, h / 2); g.fill();
  g.fillStyle = done ? '#62646F' : '#E5282E'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = '86px Anton'; g.fillText(done ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 5);
  g.restore();
}
function pointer(g, x, y, press) {
  g.save(); g.translate(x, y); g.scale(1 - 0.12 * press, 1 - 0.12 * press);
  g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
  g.moveTo(0, 0); g.lineTo(0, 92); g.lineTo(24, 70); g.lineTo(42, 108); g.lineTo(58, 100); g.lineTo(40, 63); g.lineTo(72, 62); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
// a phone recording in portrait: the frame outside it dark, a red dot and the time, the shutter button
function phoneFrame(g, sec) {
  const w = Math.round(H * 9 / 16), x0 = (W - w) / 2;
  g.save(); g.fillStyle = 'rgba(12,14,22,0.94)'; g.fillRect(0, 0, x0, H); g.fillRect(x0 + w, 0, W - x0 - w, H);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x0 + 6, 6, w - 12, H - 12, 28); g.stroke();
  g.fillStyle = '#E8443A'; g.beginPath(); g.arc(x0 + 54, 64, 13, 0, TAU); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = '40px Bebas'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('REC  00:' + String(Math.floor(sec)).padStart(2, '0'), x0 + 80, 66);
  g.restore();
}
// the Room's clock in fast-forward: minutes:seconds, and the double arrow
function lapseClock(g, sec, k, big) {
  if (k <= 0) return;
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60), txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  g.save(); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(20,22,34,0.82)'; g.beginPath(); g.roundRect(W - 560, 60, 480, 190, 22); g.fill();
  g.fillStyle = big ? GOLD : '#FFFFFF'; g.font = `${big ? 150 : 140}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W - 320, 160);
  g.fillStyle = '#FFFFFF'; g.font = '56px Anton'; g.textAlign = 'left'; g.fillText('▶▶  IN THE ROOM', 80, 110);
  g.restore();
}

export function add(K) {
  const TL = K.TL, L = id => TL.byId.get(id), T = (id, w) => (w ? TL.wordTime(id, w) : L(id).t0);
  const HK = hollisKit(K), { toW } = HK, O = V(0, 0, 0);
  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  const room = (c, o = {}) => K.in(c, 'room', { near: o.near ?? 0.3 });
  const talking = (c, a, b) => (Math.sin(c.t * 16) > 0 ? a : b);
  const faceTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z) / DEG;      // the heading (degrees) that looks from p to q
  const DOOROPEN = { door: 1 };

  // ---- the four: they come through the door one after another and stand round him -----------------------------------------------
  const T74 = T('l074');
  const F4 = { hog: V(-0.1, 0, -1.3), cade: V(1.25, 0, -2.6), sloane: V(-0.95, 0, -1.9), tally: V(0.75, 0, -1.55) };
  const GO = { hog: 0.1, cade: 0.55, sloane: 1.0, tally: 1.45 }, VEL = 1.25, S0 = V(0, 0, -7.75), DOOR = V(0, 0, -6.4);
  // where one of them is at t: on the way from behind the door, through it, to their place (turning to him on the last half metre)
  const route = (n, t) => {
    const f = F4[n], l1 = S0.distanceTo(DOOR), l2 = DOOR.distanceTo(f), s = clamp((t - T74 - GO[n]) * VEL, 0, l1 + l2);
    const p = s < l1 ? S0.clone().lerp(DOOR, s / l1) : DOOR.clone().lerp(f, (s - l1) / l2);
    return { p, h: lerp(s < l1 ? 0 : faceTo(DOOR, f), faceTo(f, O), ease.inOut(clamp((s - l1 - l2 + 0.6) / 0.6))), s, k: clamp((s - l1 - l2 + 0.35) / 0.35) };
  };
  const STANCE = {
    hog: d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: 6 }), handL: [sh.sx + 0.05, d.hipH + 0.04, 0.1], handR: [-sh.sx - 0.05, d.hipH + 0.04, 0.1], elbowL: [1, -0.3, -0.3], elbowR: [-1, -0.3, -0.3], curlL: 1, curlR: 1, head: [8, 0, 0] }; },
    cade: d => A.crossed(d, { lean: -4 }),
    sloane: d => { const y = d.hipH + 0.05; return { ...standPose(d, { lean: -3 }), handL: [0.06, y, -0.14], handR: [-0.06, y, -0.14], elbowL: [1, -0.4, -0.5], elbowR: [-1, -0.4, -0.5], curlL: 0.6, curlR: 0.6, head: [-4, 0, 0] }; },
    tally: d => ({ ...standPose(d, { lean: 2 }), curlL: 0.4, curlR: 0.4 }),
  };
  const FACE4 = { hog: 'grin', cade: 'smug', sloane: 'cold' };
  const one = (n, t, face, pose) => {
    const a = K[n], r = route(n, t), d = a.d;
    return a.at(r.p.x, r.p.z, r.h).face(face || FACE4[n]).pose(pose || (r.k >= 1 ? STANCE[n](d) : mixPose(walkPose(d, r.s / 0.6, {}), STANCE[n](d), ease.inOut(r.k))));
  };
  // Tally: walks in last; at "Heard" she is at his face in a blink, at "Dance" back a step to film him
  const TN = V(0.42, 0, -0.45), TFp = F4.tally, TZ = T('l075') + 0.02, TB = T('l075', 'dance') - 0.3;
  const TTALK = { ...HR.TALLY.smirk, open: 0.08, teeth: 1 };
  const tallyAt = t => {
    if (t < TZ) { const r = route('tally', t); return { ...r, mode: r.k >= 1 ? 'stand' : 'walk' }; }
    if (t < TB) { const z = clamp((t - TZ) / 0.2); return { p: route('tally', TZ).p.lerp(TN, ease.inOut(z)), h: faceTo(TN, O), mode: z < 1 ? 'zip' : 'tease' }; }
    const z = clamp((t - TB) / 0.16); return { p: TN.clone().lerp(TFp, ease.inOut(z)), h: faceTo(TFp, O), mode: z < 1 ? 'zip' : 'film' };
  };
  const runPose = (d, ph) => walkPose(d, ph, { stride: 0.62, swing: 0.42, lean: 20, bob: 0.03 });
  const tally = (t, face) => {
    const tl = K.tally, d = tl.d, st = tallyAt(t); tl.at(st.p.x, st.p.z, st.h).face(face || (st.mode === 'zip' ? 'race' : 'smirk'));
    if (st.mode === 'walk') tl.pose(mixPose(walkPose(d, st.s / 0.6, {}), STANCE.tally(d), ease.inOut(st.k)));
    else if (st.mode === 'stand') tl.pose(STANCE.tally(d));
    else if (st.mode === 'zip') tl.pose(runPose(d, t * 4.2));
    else if (st.mode === 'tease') { const sh = A.dimsOf(d); tl.pose({ ...standPose(d, { lean: 14 }), handL: [sh.sx + 0.09, d.hipH + 0.07, 0.0], handR: [-sh.sx - 0.09, d.hipH + 0.07, 0.0], elbowL: [1, 0, -0.2], elbowR: [-1, 0, -0.2], curlL: 0.6, curlR: 0.6, head: [-6, 0, 8] }); }
    else { tl.pose(A.holdUp(d, 'R', { h: 0.62, out: 0.34, palm: [0, 0, 1], base: standPose(d, { lean: 4 }) })); const w = tl.w('wrR'); K.give('phone', HR.makePhone, K.set.scene, [w.x, w.y + 0.11, w.z], [0, st.h * DEG + Math.PI, 0], 1.35); }
    return tl;
  };
  const four = (t, o = {}) => { for (const n of ['hog', 'cade', 'sloane']) if (!(o.skip || []).includes(n)) one(n, t, o[n]); tally(t, o.tally); };
  // her blur: speed lines round her while she zips
  const zipFx = (g, t) => { if (tallyAt(t).mode !== 'zip') return; const [x, y] = K.px(K.tally.w('chest')); speedLines(g, x, y, { n: 40, inner: 0.22, reach: 0.7, alpha: 0.45, color: '40,150,150', seed: 7 + Math.floor(t * 30) }); };

  // ---- Theo: on his spot, facing the door, hands in his pockets ------------------------------------------------------------------
  const theo = (face = 'deadpan', pose) => K.theo.at(0, 0, 180).tilt(0, 0).face(face).pose(pose || K.pocket({ lean: -1 }));
  // the right hand comes out of the pocket: k 0 in it .. 1 out (it gets halfway)
  const handPose = k => {
    const d = K.theo.d, base = K.pocket({ lean: -1 }); if (k <= 0.01) return base;
    K.theo.raw.pockets(false, 'R');
    const [x0, y0, z0] = base.handR, s = 0.1 * k;      // the wrist comes out of the slit: up, a little forward and out; the fingers stay in
    return { ...base, handR: [x0 - 0.14 * s, y0 + 0.95 * s, z0 + 0.28 * s], elbowR: [-1, -0.2, -0.6], fingersR: [0.25, -1, lerp(-0.5, -0.1, k)], palmR: [0.4, 0, -1], curlR: lerp(0.85, 0.55, k) };
  };
  const T77 = T('l077'), H0 = T77 + 0.2, H1 = T('l077', 'pocket') + 0.25, HB = T('l080', 'goes') - 0.05;
  const handK = t => (t < T('l080') ? 0.55 * ease.inOut(clamp((t - H0) / (H1 - H0))) : 0.55 * (1 - ease.inOut(clamp((t - HB) / 0.6))));

  // ---- 074  That afternoon the four of them walk into the Room together. That is not allowed. Nobody stops them. -------------------
  const DOOR_T = T74 + 0.05, doorK = t => ease.inOut(clamp((t - DOOR_T) / 0.55));
  const doorOpen = c => {
    room(c); theo('deadpan'); four(c.t);
    K.cam(c, [0.8, 1.2, 2.3], [0.05, 1.2, -6.5], 30, { push: 0.05 });
    return K.out(c, {}, g => HUD.title(g, 'THAT AFTERNOON', c.lt - 0.1, { y: H * 0.13, size: 100, out: c.dur - 0.3 }), { set: { door: doorK(c.t) }, key: KEY });
  };
  // low, in front of him: the four of them coming
  const fourWalk = c => {
    room(c); theo('deadpan'); four(c.t);
    K.cam(c, [1.6, 0.6, -2.2], [-0.2, 1.4, -6.2], 44, { to: [[1.5, 0.7, -1.55], [-0.2, 1.6, -5.0]] });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEYR });
  };
  const rule = c => K.flat(c, '#2B2F45', g => handbook(g, clamp(c.lt / 0.2 + 0.2), clamp((c.lt - c.word('allowed') + 0.2) / 0.45)));
  const nobody = c => {
    room(c); theo('deadpan'); four(c.t);
    K.cam(c, [3.4, 3.6, 2.4], [-0.3, 0.6, -3.2], 50, { push: 0.02, hand: 0 });
    return K.out(c, { sat: 0.12, contrast: 1.12, exposure: 0.95 }, g => cctv(g, c.t, 'CAM 01  ROOM 0', '15:02'), { set: DOOROPEN, key: KEY });
  };
  TL.line('l074', doorOpen, 'four', fourWalk, 'that#2', rule, 'nobody', nobody);

  // ---- 075  "Heard the janitor took your wipe. Dance for us, Target." -------------------------------------------------------------
  const heard = c => {
    room(c); theo('deadpan'); four(c.t, { tally: c.t > TZ + 0.25 ? talking(c, TTALK, 'smirk') : null });
    K.cam(c, [-0.95, 1.52, -0.3], [TN.x, 1.48, TN.z], 32, { push: 0.04 });
    return K.out(c, {}, g => zipFx(g, c.t), { set: DOOROPEN, key: KEYR });
  };
  // "Dance for us": what her phone sees, held up in portrait; Hog cracking his knuckles at the edge of it
  const dance = c => {
    room(c); theo('deadpan');
    const hd = K.hog.d, sh = A.dimsOf(hd), cr = 0.5 + 0.5 * Math.sin(c.lt * 9);
    one('hog', c.t, 'grin', { ...STANCE.hog(hd), handL: [0.03, sh.shY - 0.28, 0.3], handR: [-0.03, sh.shY - 0.3 + 0.02 * cr, 0.31], elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], curlL: 0.8, curlR: 0.9 });
    one('cade', c.t); one('sloane', c.t); const tl = tally(c.t, talking(c, TTALK, 'smirk'));
    // the lens sits 0.3 m in front of her phone, so her hand and the phone stay behind the near plane
    const w = tl.w('wrR'), th = V(0, 1.32, 0), ph = V(w.x, w.y + 0.12, w.z), cm = ph.clone().add(th.clone().sub(ph).setLength(0.3));
    K.cam(c, cm.toArray(), th.toArray(), 47, { push: 0.1, hand: 2.5 });
    return K.out(c, {}, g => phoneFrame(g, c.t - T74), { set: DOOROPEN, key: KEYR });
  };
  TL.line('l075', heard, 'dance', dance);

  // ---- 076  You could end it here. They have had one year. You have had twenty. ----------------------------------------------------
  // through his eyes: where each of them is open, one, two, three, four
  const endIt = c => {
    room(c); theo('resolve'); four(c.t);
    K.cam(c, [0.35, 2.05, 1.05], [-0.05, 1.35, -1.6], 48, { push: 0.04, hand: 0.6 });
    return K.out(c, {}, g => {
      const pts = [K.hog.w('headC').add(V(0, -0.15, 0)), K.tally.w('wrR'), K.sloane.w('headC'), K.cade.w('wrR')];
      pts.forEach((p, i) => { const [x, y] = K.px(p); markRing(g, x, y, i === 0 ? 80 : 56, clamp((c.lt - 0.2 - i * 0.24) / 0.2), i + 1); });
    }, { set: DOOROPEN, key: KEY });
  };
  const oneYear = c => {
    room(c); theo('deadpan'); four(c.t);
    K.cam(c, [0.2, 2.2, 2.6], [-0.05, 1.1, -1.8], 36, { push: 0.05 });
    return K.out(c, {}, g => { const [x, y] = K.px(V(0.0, 2.45, -1.9)); HUD.label(g, '1 YEAR', clamp(x, 320, W - 320), clamp(y, 130, H - 130), 130, { pop: clamp(c.lt / 0.15) }); }, { set: DOOROPEN, key: KEYR });
  };
  const twenty = c => {
    room(c); const th = theo('resolve'); four(c.t);
    const hd = th.w('headC'), cam = toW(th, -0.3, 0, 1.0);
    K.cam(c, [cam.x, hd.y + 0.02, cam.z], [hd.x, hd.y - 0.02, hd.z], 30, { push: 0.05 });
    return K.out(c, {}, g => HUD.label(g, '20 YEARS', W * 0.74, H * 0.2, 150, { color: GOLD, pop: clamp((c.lt - c.word('twenty') + 0.1) / 0.15) }), { set: DOOROPEN, key: KEY });
  };
  TL.line('l076', endIt, 'they', oneYear, 'you#2', twenty);

  // ---- 077  Your right hand is halfway out of your pocket. -------------------------------------------------------------------------
  const handA = c => {
    room(c); theo('resolve', handPose(handK(c.t))); four(c.t);
    K.cam(c, [1.25, 1.35, -0.55], [0.0, 1.3, 0.0], 38, { push: 0.05 });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEYR });
  };
  const handClose = (c, push = 0.06) => {
    room(c); theo('resolve', handPose(handK(c.t))); four(c.t);
    K.cam(c, [0.62, 0.98, -0.38], [0.1, 0.93, -0.1], 30, { push });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEYR });
  };
  TL.line('l077', handA, 'halfway', handClose);

  // ---- 078  And then you are defective by dinner, and wiped by morning. --------------------------------------------------------------
  const THEO_FILE = ['NAME:    THEO', 'YEAR:    FRESHMAN', 'ROUNDS:  180,000+', 'STATUS:  ACTIVE'];
  const defective = c => K.flat(c, '#2A2420', g => {
    fileCard(g, clamp(c.lt / 0.25 + 0.2), 4, { lines: THEO_FILE });
    HUD.stamp(g, 'DEFECTIVE', W * 0.5 + 250, H * 0.52 + 190, clamp((c.lt - c.word('defective') - 0.05) / 0.12), { size: 120, rot: -0.08 });
    const dk = clamp((c.lt - c.word('dinner') + 0.1) / 0.15); if (dk > 0) HUD.label(g, 'BY DINNER', W * 0.5, H * 0.11, 96, { color: '#FF6B5B', pop: dk });
  });
  // wiped by morning: the line comes down on him, as it came down on Hollis
  const wipedT = c => {
    room(c); K.theo.at(0, 0, 0).tilt(0, 0).face('deadpan').pose(K.pocket({ lean: -1 }));
    K.cam(c, [0.06, 1.25, 4.2], [0.0, 1.0, 0.0], 34);      // a still camera (the floor shadow once broke into blocks here under a push: the Room's shadow plane, fixed in room.js)
    const k = ease.inOut(clamp((c.lt - 0.1) / (c.dur - 0.2)));
    return K.out(c, {}, g => { wipeLine(g, k); HUD.label(g, 'RECALIBRATING ' + Math.round(k * 100) + '%', W / 2, H * 0.12, 70, { color: '#2E6E9A', ink: '#FFFFFF', pop: clamp(c.lt / 0.15) }); card(g, c, 'THEO', 'THE TARGET'); }, { set: { door: 0, dim: 1, noDoor: true }, key: KEY, shadowBox: 4.5 });
  };
  TL.line('l078', defective, 'wiped', wipedT);

  // ---- 079  Everything he taught you lives in one place now. Erase you, and he is gone twice. -----------------------------------------
  // chalk over the frozen moment: his head in profile, what the old man put in it, a loop round it; then the line wipes it all
  const T79 = T('l079');
  const profile = c => {
    room(c); const th = theo('resolve', handPose(0.55)); four(T79);
    const hd = th.w('headC');
    // 3/4 from his right: the face turns toward the chalk on the right, the head sits in the left third
    K.cam(c, [hd.x + 0.74, hd.y + 0.03, hd.z - 0.81], [hd.x - 0.16, hd.y - 0.01, hd.z - 0.26], 30, { push: 0.03 });
    const [hx, hy] = K.px(hd), [, ht] = K.px(V(hd.x, hd.y + 0.12, hd.z));
    return { hx, hy, R: Math.abs(hy - ht) };
  };
  const lives = c => {
    const p = profile(c), lv = c.word('lives'), one1 = c.word('one');
    return K.out(c, {}, g => { CH.dim(g, clamp(c.lt / 0.2), W, H); memories(g, p.hx, p.hy, p.R, clamp((c.lt - 0.1) / 0.32, 0, 4), clamp((c.lt - lv + 0.1) / 0.5), clamp((c.lt - one1 + 0.1) / 0.45)); }, { set: DOOROPEN, key: KEY, time: T79 });
  };
  const goneTwice = c => {
    const p = profile(c), k = ease.inOut(clamp((c.lt - 0.05) / 0.9));
    return K.out(c, {}, g => {
      CH.dim(g, 1, W, H); memories(g, p.hx, p.hy, p.R, 4, 1, 1); wipeLine(g, k);
      HUD.label(g, 'GONE ×2', W * 0.5, H * 0.5, 170, { color: RED, pop: clamp((c.lt - c.word('twice') + 0.1) / 0.15) });
    }, { set: DOOROPEN, key: KEY, time: T79 });
  };
  TL.line('l079', lives, 'erase', goneTwice);

  // ---- 080  The hand goes back. ----------------------------------------------------------------------------------------------------
  const handBack = c => handClose(c, 0.03);
  TL.line('l080', handBack);

  // ---- 081  You fall. Half a second early. Perfectly. -------------------------------------------------------------------------------
  // Hog's fist goes through the place his face was half a second before; he goes down with his hands still in his pockets
  const T81 = T('l081'), TFALL = T81 + 0.2, THIT = TFALL + 0.5, SL0 = THIT - 0.32;
  const punchPose = (d, k) => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, sh.shY - 0.02, lerp(0.15, sh.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  const hogPunch = (t, hit, face) => {
    const k = ease.in(clamp((t - hit + 0.32) / 0.32)) * (1 - 0.3 * ease.out(clamp((t - hit - 0.25) / 0.5))), st = ease.inOut(clamp((t - hit + 0.4) / 0.4));
    const p = F4.hog.clone().lerp(V(-0.08, 0, -0.85), st);
    return K.hog.at(p.x, p.z, faceTo(F4.hog, O)).face(face || (t < hit ? 'rage' : 'grin')).pose(punchPose(K.hog.d, k));
  };
  const pocketFall = (tau, face = 'deadpan') => {
    const th = K.theo.face(face), d = th.d, sq = ease.inOut(clamp(tau / 0.3)), u = ease.inOut(clamp((tau - 0.22) / 0.45)), dy = -0.28 * sq * (1 - u), dz = 0.06 * sq;
    const base = K.pocket({ lean: 6 * sq });
    th.at(0, 0.55 * u, 180, 0.16 * u).tilt(-86 * u, 0).pose({ ...base, hip: [base.hip[0], base.hip[1] + dy, base.hip[2] + dz], handL: [base.handL[0], base.handL[1] + dy, base.handL[2] + dz], handR: [base.handR[0], base.handR[1] + dy, base.handR[2] + dz],
      kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1], footL: [d.hipW + 0.04, d.ankleH, 0.06 + 0.25 * u], footR: [-d.hipW - 0.04, d.ankleH, 0.06 + 0.25 * u], head: [22 * u, 0, 0] });
    return th;
  };
  const fallWide = c => {
    room(c); four(c.t, { skip: ['hog'] }); hogPunch(c.t, THIT); pocketFall(c.t - TFALL);
    K.cam(c, [-5.0, 1.1, -0.55], [0, 0.95, -0.55], 36, { push: 0.03 });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEYR });
  };
  const halfSec = c => {
    const t = SL0 + c.lt * 0.25; room(c); four(t, { skip: ['hog'] }); const hg = hogPunch(t, THIT); pocketFall(t - TFALL);
    K.cam(c, [-1.75, 1.22, -0.3], [0.0, 1.15, -0.15], 34, { push: 0.03 });
    return K.out(c, {}, g => {
      const w = hg.w('wrR'), [x, y] = K.px(w); if (t > THIT - 0.2) speedLines(g, x, y, { n: 26, inner: 0.15, reach: 0.4, alpha: 0.35, color: '60,64,90', seed: 3 });
      HUD.label(g, '0.5 s EARLY', W * 0.5, H * 0.88, 110, { pop: clamp(c.lt / 0.15) });
    }, { set: DOOROPEN, key: KEYR, time: t });
  };
  const perfect = c => {
    room(c); four(c.t, { skip: ['hog'] }); hogPunch(c.t, THIT); pocketFall(c.t - TFALL);
    K.cam(c, [-3.3, 3.4, 1.1], [0.0, 0.4, 0.2], 46, { push: 0.04 });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEY });
  };
  TL.line('l081', fallWide, 'half', halfSec, 'perfectly', perfect);

  // ---- 082  Not in here. Out there, where everybody is watching. ---------------------------------------------------------------------
  const notHere = c => {
    room(c); four(c.t, { skip: ['hog'] }); hogPunch(c.t, THIT, 'grin'); const th = pocketFall(9, 'resolve'), hd = th.w('headC');
    K.cam(c, [hd.x + 0.28, hd.y + 0.78, hd.z - 0.32], [hd.x, hd.y, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, null, { set: DOOROPEN, key: KEY });
  };
  // the stadium, full: one small figure on the seal in the middle
  const outThere = c => {
    K.in(c, 'stadium', { near: 1.5 }); K.theo.at(0, 0, 90).tilt(0, 0).face('deadpan').pose(K.pocket({ lean: -1 }));
    K.cam(c, [24, 19, 31], [-4, 1, 0], 30, { push: 0.2, lin: true, hand: 2 });
    return K.out(c, {}, null, { key: KEY });
  };
  const watching = c => {
    K.in(c, 'stadium', { near: 0.5 });
    K.cam(c, [4.5, 2.3, 27.6], [1.0, 5.0, 37.0], 32, { push: 0.05, lin: true });
    return K.out(c, {}, null, { key: KEY });
  };
  TL.line('l082', notHere, 'out', outThere, 'watching', watching);

  // ---- 083  Subscribing takes one second. In the Room, that is seventeen minutes of getting hit. -------------------------------------
  const T83 = T('l083'), TF2 = T83 + 0.3, THIT2 = TF2 + 0.5, PRESS = T('l083', 'second') + 0.05;
  const subscribe = c => {
    room(c); four(c.t, { skip: ['hog'] }); hogPunch(c.t, THIT2); pocketFall(c.t - TF2);
    K.cam(c, [3.6, 1.6, 2.6], [0, 0.9, -0.6], 38, { push: 0.03 });
    const pk = pulse(c.t, PRESS, 0.12), done = c.t > PRESS + 0.06;
    return K.out(c, {}, g => {
      subButton(g, W * 0.5, H * 0.8, clamp((c.lt - 0.05) / 0.2), pk, done);
      const mv = ease.inOut(clamp((c.t - PRESS + 0.55) / 0.5)); pointer(g, lerp(W * 0.86, W * 0.5 + 120, mv), lerp(H * 1.05, H * 0.8 + 10, mv), pk);
      if (done) HUD.label(g, '1 SECOND', W * 0.5, H * 0.62, 80, { pop: clamp((c.t - PRESS - 0.06) / 0.15) });
    }, { set: DOOROPEN, key: KEYR });
  };
  // seventeen minutes in four seconds: the four take turns on him, the clock runs, he is back on his feet after every one
  const cadeBeamPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: 2 }), handR: [-sh.sx, sh.shY + 0.02, sh.arm * 0.95], elbowR: [-1, -0.5, 0], fingersR: [-0.1, 0.95, 0.25], palmR: [0, 0, 1], curlR: 0.04, spreadR: 0.8, curlL: 0.4, head: [10, 0, 0] }; };
  const LP = 0.26, AT = { hog: V(-0.1, 0, -0.95), tally: V(1.2, 0, -0.6), cade: V(1.0, 0, -2.6), sloane: V(-2.6, 0, -0.4) };
  const ORDER = ['hog', 'tally', 'cade', 'sloane'];
  const lapse = c => {
    const rm = room(c), END = c.word('hit') + 0.12, lt = Math.min(c.lt, END), i = Math.floor(lt / LP), f = (lt % LP) / LP, who = ORDER[i % 4];
    const hit = c.lt < END ? Math.max(0, Math.sin(Math.PI * clamp((f - 0.35) / 0.5))) : 0;
    for (const n of ORDER) {
      // Hog steps out of Cade's line of fire on Cade's turn
      const a = K[n], p = n === 'hog' && who === 'cade' ? V(-0.55, 0, -1.1) : AT[n], h = faceTo(p, O), d = a.d, on = n === who && c.lt < END;
      if (n === 'hog') { a.at(p.x, p.z, h).face(on ? 'rage' : 'grin').pose(punchPose(d, on ? Math.sin(Math.PI * f) : 0)); continue; }
      if (n === 'tally') { const sw = on ? Math.sin(Math.PI * f) : 0; a.at(lerp(p.x, 0.45, sw), lerp(p.z, -0.2, sw), h).face(on ? 'race' : 'smirk').pose(on ? runPose(d, c.t * 4.2) : STANCE.tally(d)); continue; }
      if (n === 'cade') { a.at(p.x, p.z, h).face(on ? 'aim' : 'smug').pose(on ? cadeBeamPose(d) : STANCE.cade(d)); continue; }
      a.at(p.x, p.z, h).face('cold').pose(STANCE.sloane(d));
    }
    const lift = who === 'sloane' ? 0.45 * hit : 0, tip = who === 'hog' ? -24 * hit : who === 'cade' ? -12 * hit : 0, spin = who === 'tally' ? 70 * hit : 0;
    K.theo.at(0, 0, 180 + spin, lift).tilt(tip, 0).face(hit > 0.3 ? 'scream' : 'deadpan').pose(K.pocket({ lean: -1 }));
    if (who === 'cade' && hit > 0.05) { const w = K.cade.w('wrR'); rm.beam.set(V(w.x, w.y + 0.07, w.z + 0.1), V(0, 1.3, -0.12), { k: 1, t: c.t, hitK: 0.5, r: 0.09, glow: 0.35 }); }
    K.cam(c, [4.3, 2.7, 2.5], [0.0, 0.95, -0.7], 40, { push: 0.04, shake: 0.03 * hit });
    const sec = 17 * 60 * ease.inOut(clamp(c.lt / (c.word('minutes') + 0.1))), big = c.lt > c.word('minutes');
    return K.out(c, {}, g => {
      if (hit > 0.6 && who !== 'cade') { const [x, y] = K.px(V(0, 1.35, -0.1)); burstStar(g, x, y, 120, 9, { fill: '#FFFFFF', stroke: HUD.INK, lw: 6 }); }
      lapseClock(g, sec, clamp(c.lt / 0.15), big);
      HUD.label(g, 'HITS  ' + Math.round(sec / 4).toLocaleString('en-US'), W - 320, 330, 64, { pop: 1 });
    }, { set: DOOROPEN, key: KEY, flash: 0.15 * (hit > 0.9 ? 1 : 0) });
  };
  TL.line('l083', subscribe, 'in', lapse);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const x = TL.shots.find(q => q.name === name && q.id >= 'l074' && q.id <= 'l083'); if (!x) throw new Error('sound: no shot ' + name); return x; };
  const at = (name, dt = 0) => shot(name).t0 + dt, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const OUT = L('l083').cutOut, ROOM1 = at('outThere');
  // the Room by day; the door; their steps
  fx(at('doorOpen'), 'air', { to: ROOM1, gain: 0.5, seed: 201 });
  fx(DOOR_T, 'creak', { gain: 0.6 }); fx(DOOR_T + 0.5, 'thud', { gain: 0.25, seed: 31 });
  for (const n of ['hog', 'cade', 'sloane', 'tally']) {
    const l = S0.distanceTo(DOOR) + DOOR.distanceTo(F4[n]), t0 = T74 + GO[n], t1 = Math.min(t0 + l / VEL, n === 'tally' ? TZ : 1e9);
    for (let t = t0 + 0.2; t < t1; t += 0.48) fx(t, 'step', { gain: n === 'hog' ? 0.42 : 0.26, seed: 500 + Math.round(t * 10) % 60, pan: clamp(F4[n].x * 0.4, -0.6, 0.6) });
  }
  fx(at('fourWalk'), 'drumhum', { to: at('handClose') + 0.4, gain: 0.55 });
  fx(at('rule'), 'paper', { seed: 30, gain: 0.7 }); fx(wd('l074', 'allowed') - 0.15, 'scribble', { dur: 0.45, seed: 31, gain: 0.5 });
  fx(at('nobody'), 'switch', { gain: 0.4 }); fx(at('nobody', 0.05), 'hum7', { to: at('heard'), gain: 0.25 }); fx(at('heard') - 0.02, 'switch', { gain: 0.3 });
  // Tally: there and back
  fx(TZ - 0.03, 'whoosh', { dur: 0.3, f0: 500, f1: 2600, gain: 0.5, seed: 61 }); fx(TB - 0.03, 'whoosh', { dur: 0.25, f0: 2200, f1: 600, gain: 0.4, seed: 62 });
  [0.1, 0.32, 0.5].forEach((d, i) => fx(at('dance', d), 'click', { gain: 0.35 + 0.05 * i }));
  fx(at('dance', 0.1), 'zap', { dur: 0.8, gain: 0.15, seed: 224 });
  // four marks; the years
  for (let i = 0; i < 4; i++) fx(at('endIt', 0.2 + i * 0.24), 'scribble', { dur: 0.2, seed: 40 + i, gain: 0.45 });
  fx(at('oneYear', 0.02), 'thud', { gain: 0.4, seed: 12 }); fx(wd('l076', 'twenty') - 0.08, 'boom', { gain: 0.3 }); fx(wd('l076', 'twenty') - 0.06, 'ding', { gain: 0.25 });
  // the hand: his heart from the moment it moves until it is back
  for (let t = H0 - 0.1; t < HB + 0.8; t += 0.78) fx(t, 'heart', { gain: 0.6 });
  fx(H0, 'swish', { gain: 0.2, seed: 182 }); fx(HB + 0.05, 'swish', { gain: 0.22, seed: 183 });
  // defective, wiped
  fx(at('defective'), 'paper', { seed: 32, gain: 0.7 }); fx(wd('l078', 'defective') + 0.05, 'thud', { gain: 0.9, seed: 14 }); fx(wd('l078', 'defective') + 0.06, 'slap', { gain: 0.6 });
  fx(at('wipedT'), 'rewind', { dur: shot('wipedT').t1 - shot('wipedT').t0, gain: 0.5 }); fx(at('wipedT', 0.1), 'zap', { dur: 0.9, gain: 0.25, seed: 228 });
  // the chalk, and the wipe through it
  fx(at('lives'), 'freeze', { gain: 0.35 }); for (let i = 0; i < 4; i++) fx(at('lives', 0.1 + i * 0.32), 'scribble', { dur: 0.3, seed: 50 + i, gain: 0.5 });
  fx(wd('l079', 'lives') - 0.1, 'scribble', { dur: 0.5, seed: 55, gain: 0.4 }); fx(wd('l079', 'one') - 0.1, 'scribble', { dur: 0.45, seed: 56, gain: 0.55 });
  fx(at('goneTwice', 0.05), 'rewind', { dur: 0.9, gain: 0.45 }); fx(wd('l079', 'twice') - 0.08, 'boom', { gain: 0.35 }); fx(wd('l079', 'twice') - 0.06, 'buzz', { gain: 0.3 });
  // the fall: the fist goes through air; he lands on the cut to "Perfectly"
  fx(THIT - 0.2, 'whoosh', { dur: 0.35, f0: 180, f1: 800, gain: 0.55, seed: 63 }); fx(at('halfSec'), 'freeze', { gain: 0.45 }); fx(at('halfSec', 0.05), 'whoosh', { dur: 1.5, f0: 90, f1: 260, gain: 0.35, seed: 64 });
  fx(at('perfect'), 'thud', { gain: 0.8, seed: 19 }); fx(at('perfect', 0.01), 'slap', { gain: 0.35, seed: 5 });
  fx(at('notHere', 0.1), 'heart', { gain: 0.55 });
  // out there: the crowd
  fx(at('outThere'), 'cheer', { to: at('subscribe') + 0.3, gain: 0.45 });
  // the button; seventeen minutes of getting hit
  fx(at('subscribe'), 'air', { to: OUT, gain: 0.5, seed: 202 }); fx(at('subscribe', 0.05), 'blip', { gain: 0.5 });
  fx(THIT2 - 0.2, 'whoosh', { dur: 0.3, f0: 200, f1: 900, gain: 0.4, seed: 65 }); fx(TF2 + 0.7, 'thud', { gain: 0.5, seed: 20 });
  fx(PRESS, 'click', { gain: 0.8 }); fx(PRESS + 0.06, 'chime', { gain: 0.35 });
  const L0 = at('lapse'), LEND = L0 + (wd('l083', 'hit') + 0.12 - L0);
  for (let t = L0, i = 0; t < LEND; t += LP, i++) {
    const who = ORDER[i % 4], th = t + LP * 0.55;
    if (who === 'hog') fx(th, 'slap', { gain: 0.5, seed: 70 + i % 9 }); else if (who === 'tally') fx(th - 0.06, 'whoosh', { dur: 0.15, f0: 900, f1: 2600, gain: 0.3, seed: 66 + i % 5 });
    else if (who === 'cade') fx(th - 0.05, 'zap', { dur: 0.2, gain: 0.3, seed: 230 + i % 7 }); else fx(th - 0.05, 'whoosh', { dur: 0.2, f0: 300, f1: 1200, gain: 0.25, seed: 69 + i % 5 });
  }
  fx(L0, 'odometer', { gain: 0.35 }); for (let t = L0; t < LEND; t += 0.13) fx(t, 'tick', { gain: 0.3 });
  fx(LEND - 0.1, 'impact', { gain: 0.8, seed: 49 }); fx(LEND - 0.08, 'boom', { gain: 0.4 }); fx(LEND, 'ding', { gain: 0.45 });
  // music: the clock and the pulse from the door until his hand stops; nothing for the fall; the choir for the stadium, to the end
  fx(at('doorOpen'), 'music', { id: 'hook', to: at('defective') + 0.05 });
  fx(at('outThere') - 0.1, 'music', { id: 'after', to: OUT });
}
