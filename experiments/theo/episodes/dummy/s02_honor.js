// II · The Honor Roll (lines 028-041): the Four, one blow and one line each; day one ends, the school has had one night; next morning
// in the hallway a senior swings out of habit, Theo reads the shoulder, the fist meets a locker and every phone catches it.
import { V, A, HUD, CH, FX, HR, W, H, DEG, TAU, clamp, lerp, smooth, ease, pulse, srand, rr, ST, HALL, standPose, walkPose, speedLines, burstStar, glint } from './kit.js';

const KEY = [-0.7, 0.45, 0.55], KEYR = [0.7, 0.45, 0.55], BOARD = '#27332F';

// ---- 2D pieces --------------------------------------------------------------------------------------------------------------------
// floor cracks out of P (screen points of the floor, given by proj): k grows them
function cracks(g, proj, P, k, seed = 3) {
  if (k <= 0) return;
  const r = srand(seed); g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * TAU + rr(r, -0.3, 0.3), L = rr(r, 0.8, 1.9) * k, pts = [proj(P.x, P.z)];
    let x = P.x, z = P.z;
    for (let j = 1; j <= 6; j++) { const a = a0 + rr(r, -0.35, 0.35); x += Math.cos(a) * L / 6; z += Math.sin(a) * L / 6; pts.push(proj(x, z)); }
    for (const [w, col] of [[9, 'rgba(40,44,70,0.35)'], [4, '#2C3150']]) { g.strokeStyle = col; g.lineWidth = w * (1 - 0.4 * (i % 2)); g.beginPath(); pts.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); }
  }
  g.restore();
}
// a soft violet ring round what Sloane holds (normal blend: an additive glow vanishes on the white Room)
function tkRing(g, x, y, r, k) {
  if (k <= 0.01) return;
  g.save(); const gr = g.createRadialGradient(x, y, r * 0.45, x, y, r); gr.addColorStop(0, 'rgba(160,130,255,0)'); gr.addColorStop(0.72, `rgba(140,110,255,${0.42 * k})`); gr.addColorStop(1, 'rgba(140,110,255,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// the photo Tally's camera took: a white frame and nothing in it but a teal streak
function blurPhoto(g, x, y, k) {
  if (k <= 0) return;
  const s = lerp(0.6, 1, ease.out(clamp(k))); g.save(); g.translate(x, y); g.rotate(0.06); g.scale(s, s); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-196, -146, 400, 330); g.fillStyle = '#FBFAF4'; g.fillRect(-200, -150, 400, 330);
  g.fillStyle = '#E9ECF3'; g.fillRect(-176, -126, 352, 240);
  const gr = g.createLinearGradient(-176, 0, 176, 0); gr.addColorStop(0, 'rgba(23,179,166,0)'); gr.addColorStop(0.55, 'rgba(23,179,166,0.75)'); gr.addColorStop(1, 'rgba(23,179,166,0.1)');
  g.fillStyle = gr; g.fillRect(-176, -40, 352, 46); g.fillStyle = 'rgba(23,179,166,0.35)'; g.fillRect(-150, 10, 300, 18);
  g.fillStyle = '#5A6078'; g.font = '34px Marker'; g.textAlign = 'center'; g.fillText('?', 0, 158); g.restore();
}
// the phone's screen round a selfie: bezel, shutter, the focus brackets
function phoneUI(g, flash) {
  g.save(); const m = 40; g.fillStyle = '#121218'; g.fillRect(0, 0, W, m); g.fillRect(0, H - m, W, m); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; for (const [x, y, sx, sy] of [[W * 0.36, H * 0.22, 1, 1], [W * 0.64, H * 0.22, -1, 1], [W * 0.36, H * 0.62, 1, -1], [W * 0.64, H * 0.62, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 46); g.lineTo(x, y); g.lineTo(x + sx * 46, y); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.arc(W / 2, H - 130, 54, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(W / 2, H - 130, 41, 0, TAU); g.fill();
  g.fillStyle = '#FFD33A'; g.font = '40px Anton'; g.textAlign = 'center'; g.fillText('PHOTO', W / 2, H - 222);
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); }
  g.restore();
}
// Cade's speech card, held up to the screen
function speechCard(g, x, y, k, typed) {
  if (k <= 0) return;
  g.save(); g.translate(x, y + 40 * (1 - ease.out(clamp(k)))); g.rotate(-0.05); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-326, -186, 660, 390); g.fillStyle = '#FBF8EE'; g.fillRect(-330, -190, 660, 390);
  g.strokeStyle = 'rgba(214,80,80,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-330, -112); g.lineTo(330, -112); g.stroke();
  g.strokeStyle = 'rgba(120,150,210,0.35)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-330, -62 + i * 50); g.lineTo(330, -62 + i * 50); g.stroke(); }
  g.fillStyle = '#22386E'; g.font = '54px Anton'; g.textAlign = 'left'; g.fillText('GRADUATION SPEECH', -300, -130);
  const L = ['Thank you, Harbor Hill.', 'I never forget a face.'];
  g.fillStyle = '#2A2C3A'; g.font = '46px Marker';
  L.forEach((ln, i) => { const n = Math.floor(ln.length * clamp(typed - i)); if (n > 0) g.fillText(ln.slice(0, n), -300, -72 + i * 100); });
  g.restore();
}

export function add(K) {
  const TL = K.TL;
  const roomIn = c => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(true); return rm; };
  const dummy = (hit = 0, face = 'deadpan', o = {}) => { const th = K.theo.at(o.x ?? 0, o.z ?? 0, 180, o.y ?? 0).face(face), d = th.d; th.pose({ ...standPose(d, { lean: -2 }), head: [8 * hit, 0, 0], curlL: 0.3, curlR: 0.3 }); th.tilt(-12 * hit, o.roll ?? 0); return th; };
  const punchPose = (d, k) => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, sh.shY - 0.02, lerp(0.15, sh.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  const flungPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: -10 }), handL: [sh.sx + 0.32, sh.shY + 0.22, -0.1], handR: [-sh.sx - 0.32, sh.shY + 0.28, -0.06], elbowL: [1, 0.2, -0.4], elbowR: [-1, 0.2, -0.4], curlL: 0.2, curlR: 0.2, footL: [d.hipW + 0.08, d.ankleH + 0.25, 0.28], footR: [-d.hipW - 0.06, d.ankleH + 0.1, 0.12], kneeL: [0, 0.3, 1], kneeR: [0, 0.3, 1], head: [-14, 0, 0] }; };
  const card = (g, c, name, sub) => HUD.nameCard(g, name, sub, c.lt - 0.05, { y: H - 300 });
  const floorPx = (x, z) => K.px(V(x, 0.004, z));

  // ---- 028  Four freshmen already win everything here. -------------------------------------------------------------------------------
  // Theo's eyes: the Four come through the door abreast, toward him
  const four = c => {
    roomIn(c);
    for (const [n, x, f, ph] of [['tally', -1.6, 'smirk', 0.15], ['hog', -0.52, 'grin', 0.6], ['sloane', 0.52, 'cold', 0.35], ['cade', 1.6, 'smug', 0.85]]) {
      const a = K[n], cyc = c.lt * 1.3 + ph; a.at(x, -7.2 + 0.6 * c.lt * 1.3, 0).face(f).pose(walkPose(a.d, cyc, {}));
    }
    K.give('cards', HR.makeCards, K.cade.fig.handL, [-0.02, 0.085, 0.03], [0.2, 0, 1.2]);
    K.cam(c, [0, 0.42, -1.4], [0, 1.4, -6.4], 40, { push: 0.05 });
    return K.out(c, {}, g => HUD.title(g, 'THE HONOR ROLL', c.lt - c.word('win') + 0.15, { y: H * 0.15, size: 140 }), { set: { door: 1 }, key: KEY });
  };
  TL.line('l028', four);

  // ---- 029-030  Hog. He hits the ground, and the ground loses. "It resets, right?" -------------------------------------------------
  const HOG0 = V(0, 0, -1.75), SLAM = V(0, 0, -0.98);
  const slamPose = (d, k) => {
    const sh = A.dimsOf(d), dip = 0.45 * k, top = sh.shY + 0.55, low = d.ankleH + 0.06;
    return { ...standPose(d, { lean: lerp(-12, 40, k) }), hip: [0, d.hipH - dip, lerp(-0.1, 0.08, k)], handL: [0.06, lerp(top, low, k), lerp(0.02, 0.8, k)], handR: [-0.06, lerp(top, low, k), lerp(0.02, 0.8, k)],
      elbowL: [1, 0.2, 0], elbowR: [-1, 0.2, 0], curlL: 1, curlR: 1, footL: [d.hipW + 0.14, d.ankleH, 0.28], footR: [-d.hipW - 0.14, d.ankleH, -0.18], kneeL: [0.4, 0, 1], kneeR: [-0.4, 0, 1], head: [lerp(-18, 24, k), 0, 0] };
  };
  // Theo thrown off the floor by the blow: up, back, down on his back
  const thrown = (th, tau) => {
    const T1 = 0.82, u = clamp(tau / T1), y = tau < 0 ? 0 : tau < T1 ? 4.0 * tau - 4.9 * tau * tau : 0.16, rx = tau < 0 ? 0 : lerp(0, -88, ease.inOut(u));
    th.at(0, 0.7 * ease.out(u), 180, Math.max(y, 0.16 * u)).tilt(rx, 0).pose(tau < 0 ? { ...standPose(th.d, { lean: -2 }), curlL: 0.3, curlR: 0.3 } : flungPose(th.d)).face(tau < 0 ? 'deadpan' : 'scream');
  };
  const hogSlam = c => {
    const rm = roomIn(c), HT = c.word('hits') + 0.12, k = c.lt < HT ? ease.in(clamp((c.lt - HT + 0.3) / 0.3)) : 1 - 0.15 * ease.out(clamp((c.lt - HT - 0.5) / 0.6));
    K.hog.at(HOG0.x, HOG0.z, 0).face(c.lt < HT ? 'rage' : 'grin').pose(slamPose(K.hog.d, k));
    thrown(K.theo, c.lt - HT - 0.04);
    FX.burst(rm.cloud, c.lt, SLAM, { t0: HT, n: 26, speed: 6, size: 0.42, life: 1.1, up: 0.35, flat: 0.7, seed: 5 });
    rm.chunks.update(c.lt - HT, V(SLAM.x, 0.05, SLAM.z), { speed: 6.5, up: 1.4, g: 15, floor: 0.03 });
    K.cam(c, [5.4, 1.05, -0.8], [0, 0.85, -0.8], 36, { shake: 0.08, decay: 4, from: HT });
    return K.out(c, {}, g => {
      cracks(g, floorPx, SLAM, ease.out(clamp((c.lt - HT) / 0.25)) * lerp(0.75, 1.25, ease.out(clamp((c.lt - c.word('loses') + 0.1) / 0.35))), 7);
      if (c.lt >= HT && c.lt < HT + 0.12) { const [x, y] = K.px(SLAM); burstStar(g, x, y - 30, 280, 5, { fill: '#FFFFFF', stroke: HUD.INK, lw: 8 }); }
      card(g, c, 'HOG', 'STRENGTH');
    }, { flash: 0.55 * pulse(c.lt, HT, 0.08), key: KEYR });
  };
  // "It resets, right?": from the floor, up at Hog
  const resets = c => {
    roomIn(c);
    const hd0 = K.hog.d; K.hog.at(HOG0.x, HOG0.z, 0).face({ ...HR.HOG.grin, lookY: -0.45 }).pose({ ...standPose(hd0, { lean: 22 }), hip: [0, hd0.hipH - 0.1, -0.06], head: [24, 0, 0], handL: [0.2, hd0.hipH - 0.02, 0.32], handR: [-0.2, hd0.hipH - 0.02, 0.32], elbowL: [1, 0, -0.3], elbowR: [-1, 0, -0.3], curlL: 0.6, curlR: 0.6 });
    K.theo.at(0, 0.7, 180, 0.16).tilt(-88, 0).pose(flungPose(K.theo.d)).face('sleepy');
    const hd = K.hog.w('headC');
    K.cam(c, [0.3, 0.3, -0.4], [hd.x, hd.y - 0.1, hd.z], 36, { push: 0.04 });
    return K.out(c, {}, g => cracks(g, floorPx, SLAM, 1.25, 7), { key: KEY });
  };
  TL.line('l029', hogSlam);
  TL.line('l030', resets);

  // ---- 031-032  Tally. Faster than her own camera. "Smile, Target." ------------------------------------------------------------------
  const runPose = (d, ph) => walkPose(d, ph, { stride: 0.62, swing: 0.42, lean: 20, bob: 0.03 });
  const tallyZip = c => {
    roomIn(c);
    const a = c.lt * TAU * 1.75, R = 1.45;
    K.tally.at(Math.sin(a) * R, Math.cos(a) * R, (a + Math.PI / 2) / DEG).face('race').pose(runPose(K.tally.d, c.lt * 4.2));
    const jolt = Math.sin(c.lt * 41) * 0.5 + 0.5;
    dummy(0.35 + 0.5 * jolt, 'sleepy', { roll: 6 * Math.sin(c.lt * 23) });
    K.cam(c, [2.7, 1.75, -2.5], [0, 1.0, -0.2], 40, { push: 0.06 });
    return K.out(c, {}, g => {
      const [x, y] = K.px(V(0, 1.1, 0)); speedLines(g, x, y, { n: 54, inner: 0.32, reach: 0.95, alpha: 0.5, seed: 11 + (c.f >> 1) });
      blurPhoto(g, W * 0.79, H * 0.66, clamp((c.lt - c.word('camera') + 0.1) / 0.3));
      card(g, c, 'TALLY', 'SPEED');
    }, { key: KEY });
  };
  // the selfie: her phone's eye, Theo behind her
  const smile = c => {
    roomIn(c);
    const tl = K.tally, d = tl.d, sh = A.dimsOf(d), fl = c.word('smile') + 0.05;
    tl.at(0.42, -0.35, 186).face(c.lt < fl ? 'smirk' : 'laugh').pose({ ...standPose(d, { lean: 4 }), handR: [-0.34, sh.shY + 0.34, sh.arm * 0.68], elbowR: [-1, -0.4, 0], palmR: [0, 0, 1], curlR: 0.5, handL: [0.14, sh.shY - 0.3, 0.12], elbowL: [1, -0.5, 0], curlL: 0.4, head: [0, 0, 8] });
    dummy(0.2, 'sleepy', { roll: 9, x: -0.55, z: 0.15 });
    const a = tl.w('headC');      // the phone's eye: a forearm's length in front of her face, a little high; Theo over her shoulder
    K.cam(c, [a.x + 0.05, a.y + 0.16, a.z - 1.02], [a.x - 0.42, a.y - 0.04, a.z + 0.3], 54, { hand: 3 });      // her hand stays a hand's breadth off the lens
    return K.out(c, {}, g => phoneUI(g, 0.9 * pulse(c.lt, fl, 0.1)), { key: KEYR });
  };
  TL.line('l031', tallyZip);
  TL.line('l032', smile);

  // ---- 033-034  Sloane lifts whatever she is looking at. Today it is you. "Say please." --------------------------------------------
  const SL = V(1.1, 0, -2.75), SLH = -22;
  const sloanePose = d => A.holdUp(d, 'R', { h: 0.42, out: 0.36, x: 0.1, palm: [0, 1, 0.2], base: standPose(d, { lean: 2 }) });
  const sloaneLift = c => {
    roomIn(c);
    const k = ease.inOut(clamp((c.lt - 0.25) / 1.9)), y = 1.15 * k;
    K.sloane.at(SL.x, SL.z, SLH).face({ ...HR.SLOANE.cold, lookY: 0.25 * k }).pose(sloanePose(K.sloane.d));
    const th = K.theo.at(0, 0, 180 - 70 * k, y).face('deadpan'); th.pose({ ...standPose(th.d, { lean: -4 }), curlL: 0.2, curlR: 0.2, handL: [0.24, A.dimsOf(th.d).shY - 0.6, 0.0], handR: [-0.24, A.dimsOf(th.d).shY - 0.62, 0.02] }).tilt(-10 * k, 6 * k);      // he turns as he rises, to a 3/4 face for the camera
    K.cam(c, [3.9, 1.6, 1.6], [0.55, 1.5 + 0.3 * k, -1.3], 40, { push: 0.06 });      // in front of her, a 3/4 face; Theo screen-left
    return K.out(c, {}, g => {
      const p = th.w('chest'), [x, y2] = K.px(p), [, yt] = K.px(V(p.x, p.y + 1.0, p.z)); tkRing(g, x, y2, Math.abs(y2 - yt) * 0.85, k);
      const hw = K.sloane.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 90, 0.8);
      card(g, c, 'SLOANE', 'TELEKINESIS');
    }, { key: KEY });
  };
  const lifted = c => {
    roomIn(c);
    const th = K.theo.at(0, 0, 8 * Math.sin(c.lt * 1.3), 2.75).face('deadpan'); th.pose({ ...standPose(th.d, { lean: 0 }), curlL: 0.2, curlR: 0.2 }).tilt(180, 0);
    K.sloane.at(SL.x, SL.z, SLH).face('cold').pose(sloanePose(K.sloane.d));
    const hd = th.w('headC');
    K.cam(c, [hd.x + 0.6, hd.y + 0.1, hd.z - 1.6], [hd.x, hd.y + 0.12, hd.z], 34, { push: 0.05 });
    return K.out(c, {}, g => { const p = th.w('chest'), [x, y] = K.px(p), [, yt] = K.px(V(p.x, p.y + 1.0, p.z)); tkRing(g, x, y, Math.abs(y - yt) * 1.2, 1); }, { key: KEY });
  };
  const please = c => {
    roomIn(c);
    const sl = K.sloane.at(SL.x, SL.z, SLH).face({ ...HR.SLOANE.say, lookY: 0.35 }).pose(sloanePose(K.sloane.d)), hd = sl.w('headC'), f = V(Math.sin(SLH * DEG), 0, Math.cos(SLH * DEG));
    K.cam(c, [hd.x + f.x * 1.15 + 0.3, hd.y - 0.14, hd.z + f.z * 1.15], [hd.x, hd.y - 0.04, hd.z], 32, { push: 0.04 });
    return K.out(c, {}, g => { const hw = sl.w('wrR'), [hx, hy] = K.px(V(hw.x, hw.y + 0.08, hw.z)); tkRing(g, hx, hy, 150, 0.9); }, { key: KEYR });
  };
  TL.line('l033', sloaneLift, 'today', lifted);
  TL.line('l034', please);

  // ---- 035  And Cade. The light. He never looks at your face. He is practising his graduation speech. -----------------------------
  const CD = V(0.45, 0, -3.6);
  const cadeBeamPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: 2 }), handR: [-sh.sx, sh.shY + 0.02, sh.arm * 0.95], elbowR: [-1, -0.5, 0], fingersR: [-0.1, 0.95, 0.25], palmR: [0, 0, 1], curlR: 0.04, spreadR: 0.8, handL: [0.07, sh.shY - 0.3, 0.3], elbowL: [1, -0.7, 0], palmL: [0, 1, 0.3], curlL: 0.35, head: [24, -8, 0] }; };
  const cadeAt = (face, lt) => {
    const cd = K.cade.at(CD.x, CD.z, 0).face({ ...HR.CADE[face], lookY: -0.65, lookX: 0.15, lidDrop: 0.4 }).pose(cadeBeamPose(K.cade.d));
    K.give('cards', HR.makeCards, cd.fig.handL, [-0.02, 0.085, 0.03], [0.2, 0, 1.2]);
    return cd;
  };
  const beamOn = (rm, cd, c, HT = 0.15, r = 0.1) => { const w = cd.w('wrR'); rm.beam.set(V(w.x, w.y + 0.07, w.z + 0.1), V(0, 1.42, -0.1), { k: c.lt > HT ? 1 : 0, t: c.t, charge: clamp(c.lt / HT), hitK: 0.5, r, glow: 0.35 }); };
  const cadeBeam = c => {
    const rm = roomIn(c), cd = cadeAt('aim');
    beamOn(rm, cd, c);
    dummy(c.lt > 0.15 ? 0.8 : 0, 'deadpan');
    K.cam(c, [5.6, 1.55, -1.9], [0, 1.2, -1.9], 34, { shake: 0.03, from: 0.15 });
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, g => { if (c.lt >= 0.15 && c.lt < 0.25) { const [x, y] = K.px(V(0, 1.42, -0.1)); burstStar(g, x, y, 190, 11, { fill: '#FFE7A8', stroke: HUD.INK, lw: 8 }); } card(g, c, 'CADE', 'LIGHT'); }, { flash: 0.25 * pulse(c.lt, 0.15, 0.08), flashColor: '#FFE2A0', key: KEY });
  };
  // his eyes on the cards, the light still pouring out of his other hand
  const cadeCards = c => {
    const rm = roomIn(c), talk = Math.sin(c.lt * 15) > 0 ? 'speech' : 'smug', cd = cadeAt(talk);
    beamOn(rm, cd, { ...c, lt: 1 }, 0.15, 0.1);
    dummy(0.8, 'deadpan');
    const hd = cd.w('headC');
    K.cam(c, [hd.x + 0.75, hd.y - 0.25, hd.z + 1.1], [hd.x + 0.05, hd.y - 0.32, hd.z + 0.15], 38, { push: 0.04 });
    return K.out(c, { bloom: [0.35, 0.4, 1.1] }, g => speechCard(g, W * 0.72, H * 0.6, clamp((c.lt - c.word('practising') + 0.1) / 0.25), clamp((c.lt - c.word('graduation')) / 0.55) * 2), { key: KEYR });
  };
  TL.line('l035', cadeBeam, 'never', cadeCards);

  // ---- 036  Day one ends. For the school, one night passes. -------------------------------------------------------------------------
  const night1 = c => {
    K.in(c, 'street', { near: 0.3, night: true });
    const th = K.theo.face('deadpan'), d = th.d, ph = c.lt * 1.35;
    th.at(1.7 - 0.6 * ph, 5.3, -90, ST.CURB).pose({ ...walkPose(d, ph, {}), ...K.pocket({ lean: 3 }), footL: walkPose(d, ph, {}).footL, footR: walkPose(d, ph, {}).footR, hip: walkPose(d, ph, {}).hip });
    K.cam(c, [0.6, 1.6, -1.2], [0.4, 1.8, 5.5], 46, { drift: [-0.7, 0, 0] });
    return K.out(c, { bloom: [0.3, 0.5, 1.45] }, g => {
      HUD.stamp(g, 'DAY 1', W * 0.2, H * 0.2, clamp((c.lt - c.word('ends') + 0.15) / 0.15), { size: 110, rot: -0.08 });
      HUD.label(g, 'FOR THE SCHOOL: 1 NIGHT', W * 0.5, H * 0.86, 76, { pop: clamp((c.lt - c.word('night') + 0.15) / 0.2) });
    });
  };
  TL.line('l036', night1);

  // ---- 037-041  The hallway: one clock (tau) for the swing across five shots ------------------------------------------------------------
  // The senior stands at the lockers facing them (+X); Theo walks toward -Z between him and the lockers, stops, ducks; the fist goes
  // over his head into the locker that sticks (jam). tau: 0 he winds up .. 0.35 the punch starts .. 1 the fist in the door
  const SN = V(0.9, 0, HALL.jamZ), TZ = HALL.jamZ + 0.12, LOCK = V(HALL.face - 0.02, 1.58, HALL.jamZ);
  const theoAt = (tau, face = 'deadpan') => {
    const th = K.theo.face(face), d = th.d, walking = tau < 0.32 || tau > 1.2, z = TZ + 1.44 * Math.max(0, 0.32 - tau) - 1.44 * Math.max(0, tau - 1.2);
    const dk = ease.inOut(clamp((tau - 0.38) / 0.22)) * (1 - ease.inOut(clamp((tau - 1.05) / 0.25)));
    const base = K.pocket({ lean: 3 }), wp = walkPose(d, tau * 2.4, {});
    const legs = walking ? { hip: wp.hip, footL: wp.footL, footR: wp.footR, footRotL: wp.footRotL, footRotR: wp.footRotR, kneeL: wp.kneeL, kneeR: wp.kneeR } : {};
    th.at(1.44, z, 180).pose({ ...A.dodge(d, { dir: 0.3 * dk, duck: 0.8 * dk, base }), ...legs });
    return th;
  };
  const seniorAt = (tau, face) => {
    const sn = K.senior, d = sn.d, k = tau < 0.35 ? -0.3 * ease.inOut(clamp(tau / 0.35)) : tau < 1 ? lerp(-0.3, 1.05, clamp((tau - 0.35) / 0.65)) : 1.05 - 0.4 * ease.out(clamp((tau - 1) / 0.4));
    const hurt = ease.inOut(clamp((tau - 1.15) / 0.3));
    sn.at(SN.x, SN.z, 90).face(face || (tau < 1 ? 'grin' : tau < 1.15 ? 'shock' : 'strain')).pose(hurt > 0 ? A.clutch(d, 'R', { base: standPose(d, { lean: 12 }) }) : punchPose(d, k));
    return sn;
  };
  // the others: at their lockers, walking, or (from the hit) filming it
  const STU = [['s2', -1.5, -0.6, -90], ['s4', -1.45, 2.6, -90], ['s0', -1.35, 0.9, 90], ['s3', -1.3, 4.1, 90], ['s5', -1.42, -2.2, -90]];
  const others = (tau, film = 0) => {
    const flashes = [];
    for (const [n, x, z, rot] of STU) {
      const a = K[n], d = a.d, f = film > 0 ? clamp(film * 3 - STU.findIndex(s => s[0] === n) * 0.35) : 0;
      if (f > 0) {
        const r = Math.atan2(1.4 - x, HALL.jamZ - z) / DEG;
        a.at(x, z, r).face('grin').pose(A.holdUp(d, 'R', { h: lerp(0.1, 0.62, ease.out(f)), out: 0.34, palm: [0, 0, 1], base: standPose(d) }));
        const w = a.w('wrR'), ph = K.give('phone_' + n, HR.makePhone, K.set.scene, [w.x, w.y + 0.11, w.z], [0, r * DEG + Math.PI, 0], 1.35), fk = f >= 1 ? pulse((tau * 1.7 + z * 0.37) % 1, 0.5, 0.05) : 0;
        ph.flash(fk); if (fk > 0.05) flashes.push([V(w.x - 0.012 * Math.sin(r * DEG), w.y + 0.19, w.z - 0.012 * Math.cos(r * DEG)), fk]);
      } else a.at(x, z, rot).face('idle').pose(standPose(d, { lean: 2 }));
    }
    return flashes;
  };
  const glints = (g, fl) => { for (const [p, k] of fl) { const [x, y] = K.px(p); glint(g, x, y, 70 * k, k); } };
  const hallIn = c => { const h = K.in(c, 'hall', { near: 0.2 }); K.hands(false); return h; };
  const morning = c => {
    hallIn(c);
    theoAt(-0.6 + 0.5 * c.u);
    K.senior.at(0.3, 0.95, -100).face('grin').pose(standPose(K.senior.d, { lean: 2 }));      // talking to the boy across the hall; he steps up in the next shot
    others(0);
    K.cam(c, [-0.55, 1.72, -4.2], [1.0, 1.3, 3.2], 40, { push: 0.08 });
    return K.out(c, {}, g => HUD.title(g, 'NEXT MORNING', c.lt - 0.1, { x: W * 0.3, y: H * 0.13, size: 100 }), { key: KEY });
  };
  const SWCAM = [[0.15, 1.58, -1.55], [1.3, 1.42, 1.45]];
  const swing = c => {
    hallIn(c);
    const tau = -0.1 + 0.55 * c.u; theoAt(tau); seniorAt(tau); others(0);
    K.cam(c, ...SWCAM, 34, { push: 0.06 });
    return K.out(c, {}, null, { key: KEY });
  };
  TL.line('l037', morning, 'senior', swing);

  // ---- 038  A body needs a fifth of a second just to start moving. ----------------------------------------------------------------------
  const fifth = c => K.flat(c, BOARD, g => {
    const cx = W * 0.25, cy = H * 0.52, p = clamp(c.lt / 0.6);
    CH.stick(g, { head: [cx, cy - 210], r: 52, neck: [cx, cy - 155], hip: [cx, cy + 50], hands: [[cx - 70, cy + 10], [cx + 75, cy + 5]], feet: [[cx - 60, cy + 250], [cx + 60, cy + 250]] }, { prog: p, w: 10 });
    const tw = c.word('fifth') - 0.1, k = clamp((c.lt - tw) / 0.35);
    // a stopwatch, its hand sweeping to a fifth
    const sx = W * 0.62, sy = H * 0.5; CH.loop(g, sx, sy, 210, 210, { prog: clamp((c.lt - 0.35) / 0.45), w: 9, tilt: 0 }); CH.line(g, [[sx - 30, sy - 238], [sx + 30, sy - 238]], { prog: clamp((c.lt - 0.7) / 0.2), w: 9 });
    const ang = -Math.PI / 2 + TAU * 0.2 * ease.inOut(k); if (k > 0) CH.line(g, [[sx, sy], [sx + Math.cos(ang) * 170, sy + Math.sin(ang) * 170]], { w: 10, seed: 4 });
    if (k > 0) { g.save(); g.fillStyle = 'rgba(255,214,90,0.28)'; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, 196, -Math.PI / 2, ang); g.closePath(); g.fill(); g.restore(); }
    CH.write(g, '0.2 s', sx + 420, sy - 60, { size: 150, prog: clamp((c.lt - tw - 0.2) / 0.35) });
    CH.write(g, 'BEFORE ANYTHING MOVES', W * 0.5, H * 0.9, { size: 64, prog: clamp((c.lt - c.word('moving') + 0.3) / 0.5) });
  });
  TL.line('l038', fifth);

  // ---- 039  So you were never watching the fist. You were watching the shoulder. For forty-one days. ------------------------------------
  const shoulder = c => {
    hallIn(c);
    const tau = 0.45 + 0.3 * c.u, sn = seniorAt(tau); theoAt(tau); others(0);
    K.cam(c, ...SWCAM, 34, { push: 0.1 });
    return K.out(c, { sat: 0.86 }, g => {
      const fw = sn.w('wrR'), [fx, fy] = K.px(fw), kf = clamp((c.lt - c.word('fist') + 0.1) / 0.2), ks = clamp((c.lt - c.word('shoulder') + 0.1) / 0.2);
      if (kf > 0) { g.save(); g.globalAlpha = kf * (ks > 0 ? 0.45 : 1); g.strokeStyle = '#E8443A'; g.lineWidth = 9; g.beginPath(); g.arc(fx, fy, 70, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(fx - 50, fy - 50); g.lineTo(fx + 50, fy + 50); g.stroke(); g.restore(); HUD.label(g, 'FIST', fx, fy - 105, 70, { color: '#FF6B5B', pop: kf, alpha: ks > 0 ? 0.45 : 1 }); }
      const sp = sn.w('shR'), [sx, sy] = K.px(sp);
      if (ks > 0) { g.save(); g.strokeStyle = '#5BE08A'; g.lineWidth = 10; g.beginPath(); g.arc(sx, sy, 80 * lerp(1.5, 1, ease.out(ks)), 0, TAU * ks); g.stroke(); g.restore(); HUD.label(g, 'SHOULDER', sx, sy - 120, 80, { color: '#7CFFB0', pop: ks }); }
    }, { key: KEY });
  };
  const eyes = c => {
    hallIn(c);
    const tau = 0.75 + 0.05 * c.u; seniorAt(tau); const th = theoAt(tau, { ...K.theo.faces.deadpan, lookX: -0.35 }); others(0);
    const hd = th.w('headC');
    K.cam(c, [hd.x - 0.3, hd.y + 0.02, hd.z - 0.95], [hd.x, hd.y + 0.04, hd.z], 30, { push: 0.05 });
    return K.out(c, { sat: 0.86 }, g => HUD.label(g, '41 DAYS', W * 0.78, H * 0.2, 96, { pop: clamp((c.lt - 0.1) / 0.2), color: '#FFD33A' }), { key: KEY });
  };
  TL.line('l039', shoulder, 'forty', eyes);

  // ---- 040  He hits the locker. Every phone in the hallway catches it. --------------------------------------------------------------------
  const HIT = 0.32;
  const locker = c => {
    const h = hallIn(c), tau = c.lt < HIT ? lerp(0.8, 1, c.lt / HIT) : 1 + (c.lt - HIT);
    seniorAt(tau); theoAt(Math.min(tau, 1.2)); others(0);
    h.jam(ease.out(clamp((c.lt - HIT) / 0.14)));
    FX.burst(h.cloud, c.lt, LOCK, { t0: HIT, n: 16, speed: 3.5, size: 0.22, life: 0.8, up: 0.2, seed: 9 });
    K.cam(c, [0.3, 1.5, -1.9], [1.35, 1.42, 1.3], 36, { shake: 0.06, decay: 5, from: HIT });
    return K.out(c, {}, g => { if (c.lt >= HIT && c.lt < HIT + 0.12) { const [x, y] = K.px(LOCK); burstStar(g, x, y, 230, 9, { fill: '#FFFFFF', stroke: HUD.INK, lw: 8 }); } }, { flash: 0.5 * pulse(c.lt, HIT, 0.07), key: KEY });
  };
  const phones = c => {
    const h = hallIn(c), tau = 1.9 + c.lt; h.jam(1);
    seniorAt(tau); theoAt(1.2); const fl = others(tau, clamp(c.lt / 0.6));
    K.cam(c, [1.35, 1.6, -0.3], [-1.35, 1.55, 1.3], 46, { push: 0.05 });
    return K.out(c, {}, g => glints(g, fl), { key: KEYR });
  };
  TL.line('l040', locker, 'every', phones);

  // ---- 041  He has had one night. You have had six weeks. ------------------------------------------------------------------------------------
  const split = c => {
    const h = hallIn(c); h.jam(1);
    const sn = seniorAt(2.4 + c.lt), th = theoAt(1.25 + 0.72 * c.lt), fl = others(3 + c.lt, 1);
    K.cam(c, [0.55, 1.55, -4.6], [1.15, 1.35, 0.6], 38, { push: 0.04 });
    return K.out(c, {}, g => {
      glints(g, fl);
      const a = sn.w('headC'), [ax, ay] = K.px(V(a.x, a.y + 0.42, a.z)), b = th.w('headC'), [bx, by] = K.px(V(b.x, b.y + 0.42, b.z));
      HUD.label(g, '1 NIGHT', clamp(ax, 220, W - 220), Math.max(ay, 110), 84, { pop: clamp((c.lt - c.word('night') + 0.15) / 0.2) });
      HUD.label(g, '6 WEEKS', clamp(bx, 220, W - 220), Math.max(by, 110), 84, { pop: clamp((c.lt - c.word('weeks') + 0.15) / 0.2), color: '#FFD33A' });
    }, { key: KEY });
  };
  TL.line('l041', split);

  // ---- sound ------------------------------------------------------------------------------------------------------------------------
  const shot = name => { const s = TL.shots.find(x => x.name === name && x.id >= 'l028' && x.id <= 'l041'); if (!s) throw new Error('sound: no shot ' + name); return s; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = TL.byId.get('l041').cutOut, HTS = wd('l029', 'hits') + 0.12, HITL = at('locker', HIT);
  // the Room: the Four walk in
  fx(at('four'), 'air', { to: at('night1'), seed: 196 });
  for (let i = 0; i < 6; i++) fx(at('four', 0.15 + i * 0.38), 'step', { gain: 0.5, seed: 150 + i });
  fx(wd('l028', 'win') - 0.12, 'thud', { gain: 0.6, seed: 8 }); fx(wd('l028', 'win') - 0.1, 'shing', { f: 1600, gain: 0.6 });
  // Hog: the floor loses
  fx(HTS - 0.32, 'whoosh', { dur: 0.35, f0: 150, f1: 900, seed: 30 }); fx(HTS, 'crash', { seed: 243 }); fx(HTS, 'boom'); fx(HTS + 0.12, 'clatter', { gain: 0.6, seed: 192 });
  fx(HTS + 0.9, 'thud', { seed: 9 }); fx(wd('l029', 'loses') - 0.12, 'creak', { seed: 104, gain: 0.8 });
  // Tally: laps, blows, a photo of nothing; then the selfie
  for (let i = 0; i < 7; i++) fx(at('tallyZip', 0.05 + i * 0.29), 'whoosh', { dur: 0.3, f0: 500, f1: 3000, seed: 31 + i, gain: 0.55, pan: i % 2 ? 0.5 : -0.5 });
  for (const dt of [0.3, 0.9, 1.5]) fx(at('tallyZip', dt), 'impact', { gain: 0.35, seed: 45 + Math.round(dt * 10) });
  fx(wd('l031', 'camera') - 0.1, 'click'); fx(wd('l031', 'camera'), 'paper', { seed: 19, gain: 0.7 });
  fx(wd('l032', 'smile') + 0.05, 'click'); fx(wd('l032', 'smile') + 0.06, 'blip', { gain: 0.6 });
  // Sloane: a hum that lifts him
  fx(at('sloaneLift', 0.2), 'riser', { dur: 2.0, gain: 0.4 }); fx(at('sloaneLift', 0.2), 'zap', { dur: len('sloaneLift') + len('lifted') + len('please') - 0.2, gain: 0.3, seed: 225 });
  // Cade: the light, and the speech
  fx(at('cadeBeam'), 'zap', { dur: 0.3, gain: 0.6 }); fx(at('cadeBeam', 0.15), 'beam', { dur: len('cadeBeam') + len('cadeCards') - 0.15, seed: 235, gain: 0.8 }); fx(at('cadeBeam', 0.15), 'boom', { gain: 0.4 });
  fx(wd('l035', 'practising') - 0.1, 'paper', { seed: 21, gain: 0.8 }); fx(wd('l035', 'graduation'), 'scribble', { dur: 1.0, gain: 0.4 });
  // night on Gull Street
  fx(at('night1'), 'night', { to: at('morning') }); fx(at('night1'), 'neon', { to: at('morning'), gain: 0.5 });
  for (let i = 0; i < 8; i++) fx(at('night1', 0.2 + i * 0.37), 'step', { gain: 0.3, seed: 160 + i });
  fx(wd('l036', 'ends') - 0.12, 'thud', { gain: 0.7, seed: 10 });
  // the hallway
  fx(at('morning'), 'murmur', { to: at('fifth'), gain: 0.55 }); fx(at('morning', 0.05), 'bell', { dur: 1.2, gain: 0.35 });
  for (let i = 0; i < 4; i++) fx(at('morning', 0.2 + i * 0.37), 'step', { gain: 0.35, seed: 170 + i });
  fx(at('swing', 0.6), 'inhale', { dur: 0.8, gain: 0.5 });
  // slow time: a fifth of a second, the fist and the shoulder
  fx(at('fifth'), 'dark', { to: HITL, gain: 0.45 });
  fx(at('fifth', 0.05), 'scribble', { dur: 0.6 }); fx(at('fifth', 0.4), 'scribble', { dur: 0.5, seed: 2 });
  for (let i = 0; i < 5; i++) fx(wd('l038', 'fifth') - 0.1 + i * 0.07, 'tick', { gain: 0.8 });
  fx(wd('l038', 'fifth') + 0.15, 'scribble', { dur: 0.5, seed: 3 }); fx(wd('l038', 'moving') - 0.3, 'scribble', { dur: 0.6, seed: 4 });
  for (let i = 0; i < 6; i++) fx(at('shoulder', 0.1 + i * 0.95), 'heart', { gain: 0.7 });
  fx(wd('l039', 'fist') - 0.1, 'buzz', { gain: 0.5 }); fx(wd('l039', 'shoulder') - 0.1, 'chime', { gain: 0.6 });
  fx(at('eyes', 0.05), 'shing', { f: 2200, gain: 0.7 });
  // real time again: the locker, the phones
  fx(at('locker'), 'whoosh', { dur: 0.35, f0: 200, f1: 1400, seed: 36 }); fx(HITL, 'crash', { seed: 244 }); fx(HITL, 'boom', { gain: 0.6 }); fx(HITL + 0.04, 'clatter', { gain: 0.5, seed: 193 }); fx(HITL + 0.06, 'creak', { seed: 105, gain: 0.7 });
  fx(at('phones'), 'gasp', { gain: 0.6 }); fx(at('phones'), 'murmur', { to: END, gain: 0.7, seed: 110 });
  for (let i = 0; i < 9; i++) fx(at('phones', 0.35 + i * 0.27 + 0.05 * Math.sin(i * 3.1)), 'click', { gain: 0.55, pan: Math.sin(i * 2.3) * 0.7 });
  fx(wd('l041', 'night') - 0.12, 'thud', { gain: 0.5, seed: 11 }); fx(wd('l041', 'weeks') - 0.12, 'thud', { gain: 0.6, seed: 12 });
  // music: the Four strut; Gull Street at night; nothing in slow time; drums for the locker
  fx(at('four'), 'music', { id: 'pep', to: at('night1', 0.3) });
  fx(at('night1'), 'music', { id: 'lofi', to: at('swing', 0.4) });
  fx(HITL - 0.05, 'music', { id: 'clash', to: END });
}
