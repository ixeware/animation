// XII · Not Perfect (lines 135-143): a minute after the hit. Dev on the kerb with a broken wrist, Brick with a dislocated
// shoulder, the burritos gone down the street on the van's windshield. One more load would make it clean - and June's hand lands on his shoulder.
// Everyone is on the far pavement by the bus stop; the van stands further down the street. Still raining.
import { lerpE } from '../../engine/faces.js';
import { V, A, P, HUD, TF, W, H, TAU, DEG, ST, LOOP, THREE, clamp, lerp, smooth, ease, mixPose, srand, rr, runPose } from './kit.js';

const GOLD = '#FFD23F', RED = '#FF5A4A', ICE = '#7FD8FF', NIGHT = '#17131F', N = 612;
const DS = [23.2, -3.92], BS = [26.0, -3.92], TS = [23.62, -2.95], JS = [23.85, -2.55];      // Dev and Brick on the kerb, Theo in front of Dev, June behind his right shoulder
const OUCH = { ...P.DEV.look, eyeH: 0.025, lidDrop: 0.55, open: 0.22, mw: 0.2, smile: -0.09, teeth: 0.6, browIn: 0.62, browOut: 0.3, sweat: 0.8, crease: 1 };
const HURT = { ...P.BRICK.strain, lidDrop: 0.5, eyeH: 0.05, open: 0.07, smile: -0.07, mw: 0.26, browIn: 0.42, sweat: 0.5 };
const TEMPT = { ...TF.neutral, lid: 0.42, mouthW: 0.08, mouthO: 0.035, bags: 0.6, browIn: 0.36 };
const VAN_X = 15.25;      // where the van came to a stop in section XI (its vanAt after braking)
const GLASS = new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)), _tq = new THREE.Quaternion();      // on the windshield, in the van body's frame

export function add(K) {
  const { TL, cam } = K, T = K.time, tag = K.loadTag, rain = K.rainFx;

  // ================================================== the street a minute later ====================================================
  // o.tau: time since the hit, for small motions; o.june: June behind him with the umbrella; o.theo: his pose
  const after = (c, o = {}) => {
    const st = K.in(c, 'street', {}); st.shelterL.intensity = o.shelter ?? 2;
    const van = K.put('van'); van.root.position.set(VAN_X, 0, ST.vanZ); van.root.rotation.set(0, -Math.PI / 2, 0); van.update(c.t, { dist: 0, speed: 0, lights: o.lights ?? 1, brake: 1 });
    for (const [name, zl, tilt] of [['burA', 0.05, 0.5], ['burB', -0.55, -0.35]]) {      // still on its glass, where XI left them
      const b = K.put(name, van.body); b.root.position.set(zl, 1.42, 2.455); b.root.scale.set(1, 0.62, 1); b.root.quaternion.setFromRotationMatrix(GLASS).premultiply(_tq.setFromAxisAngle(V(0, 0, 1), -tilt));
    }
    const dev = K.dev.at(DS[0], DS[1], 4).face(o.devFace || OUCH).pose(devSit(K.dev.d, o.wrist ?? 0));
    const brick = K.brick.at(BS[0], BS[1], -18).face(o.brickFace || HURT).pose(brickSit(K.brick.d));
    const th = K.theo.at(...(o.at || TS), o.rot ?? 184).face(o.face || 'dread').pose(o.theo || K.firm);
    if (o.june) {
      const j = K.june.at(JS[0], JS[1], 194).face(o.juneFace || 'warm'); j.pose(juneArms(j, o.hand ?? 1));
      const u = K.put('umbrella'); u.set(1); u.root.position.copy(j.w('wrR')).add(V(0, -0.03, 0)); u.root.rotation.set(-0.2, 0, 0.15);      // leaning over him
    }
    return { st, dev, brick, th, van };
  };
  // ================================================== people ======================================================================
  // on the kerb, the hurt wrist held in the other hand; up: the wrist lifted to show it
  const devSit = (d, up = 0) => {
    const S = A.sitLow(d, { lean: 14 }), C = A.clutch(d, 'R', { base: A.stand(d, { lean: 14 }) }), dy = S.hip[1] - C.hip[1] + 0.06, lift = (h, k) => [h[0] - 0.08 * k, h[1] + dy + 0.12 * k, h[2] + 0.05 + 0.16 * k];
    return { ...S, handL: lift(C.handL, up), handR: lift(C.handR, up), elbowL: C.elbowL, elbowR: C.elbowR, palmL: C.palmL, palmR: C.palmR, fingersL: C.fingersL, fingersR: [-0.6, -0.8, 0.2], curlL: C.curlL, curlR: 0.2 };
  };
  // on the kerb, one hand on the shoulder that went, the other arm hanging
  const brickSit = d => { const S = A.sitLow(d, { lean: 10 }), C = A.clutch(d, 'L', { shoulder: true }), dy = S.hip[1] - C.hip[1] + 0.04;
    return { ...S, handL: [C.handL[0], C.handL[1] + dy, C.handL[2]], elbowL: C.elbowL, palmL: C.palmL, fingersL: C.fingersL, curlL: C.curlL, handR: [-0.27, S.hip[1] + 0.08, 0.12], elbowR: [-1, 0, 0.2], fingersR: [0, -1, 0.2], palmR: [-1, 0, 0], curlR: 0.5, head: [-6, 12, -6] }; };
  // bent over, hands on his knees, after twenty-five metres flat out
  const winded = (lean = 34) => ({ ...K.firm, hip: [0, 0.75, -0.05], chest: [lean, 0, 0], head: [-lean * 0.75, 0, 0], handL: [0.13, 0.52, 0.2], handR: [-0.13, 0.52, 0.2], elbowL: [1, 0, -0.4], elbowR: [-1, 0, -0.4], curlL: 0.6, curlR: 0.6, kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1], footL: [0.12, 0.065, 0.06], footR: [-0.12, 0.065, -0.04] });
  // June: the umbrella up in her right hand, over him; her left hand on his right shoulder (k: how far it has come down)
  const juneArms = (j, k) => {
    const d = j.d, base = { ...A.stand(d, { lean: 4 }), handR: [-0.34, A.dimsOf(d).shY + 0.06, 0.1], elbowR: [-1, -0.7, 0], fingersR: [0.3, 0.2, 1], palmR: [1, 0, 0], curlR: 0.95 };      // held up beside her head, clear of her face
    j.pose(base); const s = j.fig.root.worldToLocal(K.theo.w('shR').add(V(0, 0.05, 0))), rest = [0.2, A.dimsOf(d).shY - 0.5, 0.05];
    return { ...base, handL: [lerp(rest[0], s.x, k), lerp(rest[1], s.y + 0.04, k) + 0.1 * Math.sin(Math.PI * k), lerp(rest[2], s.z, k)], elbowL: [1, -0.4, -0.3], fingersL: [0, -0.3, 1], palmL: [0, -1, 0.2], curlL: 0.35 };
  };
  // the mouth of a line said by the narrator for someone: open and shut on the beat of the words
  const talk = (face, c, from, to, k = 1) => { const on = c.lt > from && c.lt < to ? Math.abs(Math.sin((c.lt - from) * 15)) : 0; return { ...face, open: (face.open || 0) + 0.11 * on * k }; };
  const tagAfter = (g, c, clock, o = {}) => tag(g, o.n ?? N, { clock, ...o });

  // ================================================== drawings ====================================================================
  const status = (g, text, x, y, k, color = ICE) => {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = '64px Pixel'; const w = g.measureText(text).width + 90;
    g.fillStyle = 'rgba(20,14,30,0.85)'; g.beginPath(); g.roundRect(-w / 2, -56, w, 112, 18); g.fill(); g.strokeStyle = color; g.lineWidth = 6; g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4); g.restore();
  };
  // an X-ray of the wrist, and the crack in it
  const xray = (g, t) => {
    HUD.backdrop(g, '#14406F', '#071730', { dots: false });
    g.save(); g.translate(W * 0.4, H * 0.7); g.rotate(-0.32); g.scale(1.05, 1.05);
    const bone = (x, y, w, h, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w / 2); g.fill(); g.stroke(); g.restore(); };
    const ray = (x, y, a, lens, w) => { let px = x, py = y; lens.forEach((L, i) => { const dx = Math.sin(a), dy = -Math.cos(a), ww = w * (1 - 0.14 * i); bone(px + dx * L / 2, py + dy * L / 2, ww, L, a); px += dx * (L + 10); py += dy * (L + 10); }); };
    g.fillStyle = 'rgba(226,238,255,0.9)'; g.strokeStyle = 'rgba(140,186,255,0.95)'; g.lineWidth = 7; g.shadowColor = 'rgba(160,200,255,0.8)'; g.shadowBlur = 30;
    bone(-62, 330, 72, 520); bone(58, 340, 54, 520);
    for (const [x, y] of [[-92, 28], [-36, 20], [20, 22], [76, 34], [-72, -32], [-20, -40], [32, -38], [84, -26]]) bone(x, y, 52, 46);
    [-0.2, -0.07, 0.05, 0.17].forEach((a, i) => ray(-62 + i * 50, -70, a, [i === 3 ? 160 : 190, i === 3 ? 100 : 118, 78, 58], 40));
    ray(-118, -30, -0.8, [120, 92, 70], 42);
    g.shadowBlur = 0;
    const kc = clamp((t - 0.25) / 0.35), pts = [[-104, 112], [-86, 92], [-70, 120], [-52, 96], [-36, 118], [-22, 100]];
    if (kc > 0) { g.strokeStyle = RED; g.lineWidth = 13; g.lineJoin = 'round'; g.lineCap = 'round'; g.shadowColor = RED; g.shadowBlur = 24; g.beginPath(); const m = 1 + (pts.length - 1) * kc;
      pts.forEach(([x, y], i) => { if (i < m) i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.shadowBlur = 0; }
    g.restore();
    HUD.label(g, 'BROKEN WRIST', W * 0.72, H * 0.3, 150, { color: RED, pop: ease.out(clamp((t - 0.45) / 0.14)) });
  };
  // six weeks crossed off a calendar
  const weeks = (g, t, tn) => {
    HUD.backdrop(g, '#F6D9A8', '#F2B45E', { dots: true, seed: 4 });
    const cw = 150, ch = 92, x0 = W / 2 - 3.5 * cw, y0 = H * 0.36;
    g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(x0 - 26, y0 - 104, 7 * cw + 52, 6 * ch + 130, 26); g.fill();
    g.fillStyle = '#FFF8EA'; g.beginPath(); g.roundRect(x0 - 12, y0 - 90, 7 * cw + 24, 6 * ch + 102, 16); g.fill();
    g.fillStyle = RED; g.fillRect(x0 - 12, y0 - 90, 7 * cw + 24, 74); g.fillStyle = '#FFFFFF'; g.font = '56px Bebas'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => g.fillText(d, x0 + cw * (i + 0.5), y0 - 52));
    const n = Math.floor(42 * clamp(t / tn));
    for (let i = 0; i < 42; i++) {
      const x = x0 + (i % 7) * cw, y = y0 + Math.floor(i / 7) * ch; g.strokeStyle = 'rgba(27,21,36,0.25)'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
      g.fillStyle = '#6F6485'; g.font = '40px Bebas'; g.fillText(String(i + 1), x + 26, y + 26);
      if (i < n) { g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 40, y + 22); g.lineTo(x + cw - 34, y + ch - 18); g.moveTo(x + cw - 34, y + 22); g.lineTo(x + 40, y + ch - 18); g.stroke(); }
    }
    HUD.label(g, '6 WEEKS', W / 2, H * 0.13, 150, { pop: ease.out(clamp(t / 0.14)) }); HUD.label(g, 'IN A CAST', W / 2, H * 0.92, 90, { font: 'Bebas', pop: ease.out(clamp((t - 0.5) / 0.14)) });
  };
  // a shirt in a front-loader, washed thinner every turn until only threads go round
  let shirtC = null;
  const washer = (g, t, wear) => {
    HUD.backdrop(g, '#DCE6F2', '#A9BCD3', { dots: false });
    const cx = W / 2, cy = H / 2 + 10, R = 360;
    g.fillStyle = '#F4F6FA'; g.beginPath(); g.roundRect(cx - 560, cy - 520, 1120, 1100, 60); g.fill(); g.strokeStyle = HUD.INK; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#5A6070'; g.beginPath(); g.arc(cx, cy, R + 66, 0, TAU); g.fill(); g.fillStyle = '#C9CED8'; g.beginPath(); g.arc(cx, cy, R + 40, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); g.fillStyle = '#26324A'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.fillStyle = 'rgba(120,170,230,0.45)'; g.beginPath(); g.moveTo(cx - R, cy + R); for (let x = -R; x <= R; x += 20) g.lineTo(cx + x, cy + 140 + 22 * Math.sin(x / 60 + t * 6)); g.lineTo(cx + R, cy + R); g.fill();
    if (!shirtC) { shirtC = document.createElement('canvas'); shirtC.width = shirtC.height = 520; }
    const s = shirtC.getContext('2d'); s.clearRect(0, 0, 520, 520); s.save(); s.translate(260, 260);
    s.fillStyle = '#E8742A'; s.strokeStyle = '#B4521A'; s.lineWidth = 8; s.beginPath();
    s.moveTo(-70, -170); s.quadraticCurveTo(0, -130, 70, -170); s.lineTo(190, -110); s.lineTo(150, -30); s.lineTo(105, -60); s.lineTo(110, 170); s.lineTo(-110, 170); s.lineTo(-105, -60); s.lineTo(-150, -30); s.lineTo(-190, -110); s.closePath(); s.fill(); s.stroke();
    s.globalCompositeOperation = 'destination-out'; const r = srand(11), holes = Math.floor(60 * wear);
    for (let i = 0; i < holes; i++) { const x = rr(r, -150, 150), y = rr(r, -150, 160), rad = rr(r, 14, 46) * (0.4 + 1.6 * wear); s.beginPath(); s.ellipse(x, y, rad, rad * 0.8, r() * 3, 0, TAU); s.fill(); }
    if (wear > 0.85) { s.fillRect(-260, -260, 520, 520); }
    s.globalCompositeOperation = 'source-over';
    if (wear > 0.6) { s.strokeStyle = `rgba(232,116,42,${clamp((wear - 0.6) / 0.2)})`; s.lineWidth = 5; for (let i = 0; i < 7; i++) { s.beginPath(); s.moveTo(rr(r, -140, 140), rr(r, -150, 150)); s.bezierCurveTo(rr(r, -160, 160), rr(r, -160, 160), rr(r, -160, 160), rr(r, -160, 160), rr(r, -140, 140), rr(r, -150, 150)); s.stroke(); } }
    s.restore();
    g.translate(cx, cy); g.rotate(t * 2.6); g.drawImage(shirtC, -230, -230, 460, 460); g.restore();
    g.save(); g.globalAlpha = 0.35; g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(cx - 140, cy - 170, 170, 70, -0.6, 0, TAU); g.fill(); g.restore();
  };

  // ---- 135 "Dev is on the sidewalk, yelling. Yelling is good." ----------------------------------------------------------------------
  TL.line('l135',
    c => {      // he gets there a long five seconds later. Dev is making a lot of noise
      const k = clamp(c.lt / 1.25), run = k < 1, p = V(19.9, 0, -1.5).lerp(V(TS[0], 0, TS[1]), ease.out(k)), head = Math.atan2(TS[0] - 19.9, TS[1] + 1.5) / DEG;
      const { dev } = after(c, { at: [p.x, p.z], rot: run ? head : 184, face: 'dread', theo: run ? runPose(c.lt * 2.3, { lean: 16 }) : winded(lerp(10, 34, smooth(clamp((c.lt - 1.25) / 0.3)))) });
      dev.face(talk(OUCH, c, 0.1, c.dur, 1));
      cam(c, [21.6, 1.35, -0.9], [24.2, 0.75, -3.7], 38, { push: 0.06 });
      return K.out(c, { focus: 3.4, blur: 3, range: 1.6 }, g => {
        rain(g, c, 0.1); const [x, y] = K.px(dev.w('headC'));
        HUD.bubble(g, 'AAAAGH!', x - 300, y - 110, { tx: x - 60, ty: y - 10, k: clamp((c.lt - 0.15) / 0.12), size: 110, shake: 8, seed: c.f >> 1 }); tagAfter(g, c, 'FRI  4:07:58 PM');
      }, { focus: [23.5, -3.4] });
    }, 'yelling#2',
    c => {      // which means he is breathing
      const { dev } = after(c, { theo: winded(34) }); dev.face(talk(OUCH, c, 0, c.dur));
      const hd = dev.w('headC'); cam(c, [23.85, 0.92, -2.55], [hd.x, hd.y - 0.04, hd.z], 26, { push: 0.08 }); K.theo.off();
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.25 }, g => { rain(g, c, 0.1); HUD.stats(g, ['DEV', 'STATUS'], [['BREATHING', 'YES', 0.03], ['YELLING', 'VERY', 0.03]], c.lt - 0.15, { x: 1280, y: 300, w: 560, color: GOLD }); tagAfter(g, c, 'FRI  4:08:01 PM'); }, { focus: [DS[0], DS[1]] });
    });

  // ---- 136 ""My WRIST! Also my BURRITOS!"" -----------------------------------------------------------------------------------------------
  TL.line('l136',
    c => {      // the wrist, held up for the whole street to see
      const k = ease.out(clamp(c.lt / 0.3)), { dev } = after(c, { wrist: k }); dev.face(talk({ ...OUCH, sweat: 1 }, c, 0, c.dur)); K.theo.off();
      const hd = dev.w('headC'); cam(c, [22.45, 0.98, -2.75], [hd.x + 0.12, hd.y - 0.12, hd.z], 30, { push: 0.08, shake: 0.012 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.1); HUD.bubble(g, 'MY WRIST!', x + 420, y - 170, { tx: x + 150, ty: y - 20, k: clamp(c.lt / 0.12), size: 96, shake: 6, seed: c.f >> 1 }); tagAfter(g, c, 'FRI  4:08:04 PM'); }, { focus: [DS[0], DS[1]] });
    }, 'also',
    c => {      // the other loss: down the street, on the windshield of a van that stopped too late
      after(c, { lights: 0.5 }); K.theo.off(); const gx = VAN_X - 2.38;
      cam(c, [gx - 2.0, 1.52, ST.vanZ - 0.55], [gx, 1.45, ST.vanZ - 0.25], 25, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: 2.0, blur: 4, range: 0.4, bloom: [0.25, 0.5, 0.95], exposure: 0.9 }, g => { rain(g, c, 0.12); HUD.bubble(g, 'ALSO MY BURRITOS!', W * 0.36, H * 0.2, { tx: -40, ty: H * 0.05, k: clamp(c.lt / 0.12), size: 90, shake: 5, seed: c.f >> 1 }); }, { focus: [gx, ST.vanZ] });
    });

  // ---- 137 "Broken wrist. Six weeks in a cast. Brick's shoulder is dislocated. He'll miss the playoffs." ---------------------------------
  TL.line('l137',
    c => K.flat(c, '#071730', g => { xray(g, c.lt); HUD.flash(g, 0.7 * (1 - c.lt / 0.15)); }), 'six',
    c => K.flat(c, '#F2B45E', g => weeks(g, c.lt, c.word('cast') + 0.25)), "brick's",
    c => {      // the other one
      const { brick } = after(c, { shelter: 1.2 }); K.theo.off(); const hd = brick.w('headC');
      cam(c, [25.35, 1.02, -2.7], [hd.x - 0.04, hd.y - 0.08, hd.z], 30, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => { const [x, y] = K.px(brick.w('shR')); status(g, 'SHOULDER: DISLOCATED', W * 0.5, H * 0.86, ease.out(clamp((c.lt - c.word('dislocated') + 0.1) / 0.14)), RED);
        g.save(); g.strokeStyle = RED; g.lineWidth = 10; g.setLineDash([22, 16]); g.beginPath(); g.arc(x, y, 90, 0, TAU); g.stroke(); g.restore(); rain(g, c, 0.1); }, { focus: [BS[0], BS[1]] });
    }, "he'll",
    c => {      // and the poster behind him
      const { brick } = after(c, { shelter: 1.5 }); K.theo.off(); K.dev.off();      // his head would sit by the lens
      cam(c, [22.7, 1.02, -3.2], [26.6, 1.32, -4.9], 30, { push: 0.08 });
      return K.out(c, { focus: 4.3, blur: 4, range: 1.2 }, g => { const [x, y] = K.px(V(27.0, 1.55, -5.4)); rain(g, c, 0.1); HUD.stamp(g, 'WITHOUT BRICK', x, y + 40, ease.out(clamp((c.lt - c.word('playoffs') + 0.05) / 0.16)), { size: 84, rot: -0.14 }); }, { focus: [26, -4.6] });
    });

  // ---- 138 "You can feel the word in your mouth. One more load. A cleaner run." -----------------------------------------------------------
  // in front of him, from the kerb: his face, and the word on its way
  const temptCam = (c, th, fov = 24, push = 0.12) => { K.set.shelterL.intensity = 5; const hd = th.w('headC'); cam(c, [hd.x + 0.42, hd.y - 0.05, hd.z - 1.6], [hd.x, hd.y - 0.06, hd.z], fov, { push }); return hd; };
  TL.line('l138',
    c => {      // the L is already there
      const k = smooth(clamp((c.lt - c.word('word')) / 0.5)), { th } = after(c, { face: lerpE(TF.dread, TEMPT, k), theo: { ...K.firm, head: [6, 0, 0] } }); K.dev.off();
      const hd = temptCam(c, th);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.9 }, g => {
        rain(g, c, 0.1); const [x, y] = K.px(hd.clone().add(V(0, -0.1, -0.2))), kl = clamp((c.lt - c.word('mouth')) / 0.3);
        if (kl > 0) HUD.label(g, 'L...', x + 400, y + 60, 150, { color: HUD.ORANGE, pop: ease.out(kl), alpha: 0.6 + 0.4 * Math.sin(c.t * 9) ** 2 });
        tagAfter(g, c, 'FRI  4:08:20 PM');
      }, { load: 0.05 * k });
    }, 'one',
    c => {      // the run it would buy: everyone whole, the van stopped at the line
      const k = smooth(clamp(c.lt / 0.4)), { st, dev, brick, van } = K.fri(c, { tau: 3.9 + 0.3 * c.lt, turn: 1 }); K.theo.off(); K.mia.off(); van.root.position.x = 26.9 + LOOP.vanFront; van.update(c.t, { dist: 0, speed: 0, lights: 0, brake: 1 });
      dev.face('happy'); brick.face('bored');
      cam(c, [18.6, 1.75, 4.7], [23.4, 0.7, -1.2], 30, { push: 0.05, hand: 0.3 });
      return K.out(c, { focus: 7.0, blur: 4, range: 2, exposure: 1.18, sat: 1.25, bloom: [0.7, 0.62, 0.8] }, g => {
        const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 1.0); gr.addColorStop(0, 'rgba(255,248,230,0)'); gr.addColorStop(1, `rgba(255,248,230,${0.75 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const items = [['NO CAST', c.word('one') - 0.1], ['NO SLING', c.word('load') - 0.1], ['2 BURRITOS', c.word('cleaner') - 0.15]];
        items.forEach(([s, t0], i) => { const kk = ease.out(clamp((c.lt - t0 + c.word('one')) / 0.14)), y = H * (0.42 + 0.13 * i); if (kk > 0) { HUD.label(g, s, W * 0.94, y, 96, { align: 'right', color: GOLD, pop: kk }); tick(g, W * 0.975, y, kk); } });
        tag(g, '613?', { clock: 'FRI  4:07:33 PM', alpha: 0.85 });
      }, { set: { rainAmt: 0, wet: 0.4 }, focus: [23, -1] });
    });

  // ---- 139 "You've done six hundred. What's one more?" -----------------------------------------------------------------------------------
  TL.line('l139',
    c => K.flat(c, NIGHT, g => {      // the number is right there, and it wants to roll
      HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed: 5 }); const k = ease.out(clamp(c.lt / 0.16)), sh = c.lt * c.lt * 1.4, y0 = H * 0.5;
      g.font = '120px Pixel'; const tw = g.measureText('LOAD 612').width, cw = tw + 160, x0 = -cw / 2 + 80;
      g.save(); g.translate(W / 2, y0); g.scale(k * 1.15, k * 1.15); g.fillStyle = 'rgba(20,14,30,0.9)'; g.beginPath(); g.roundRect(-cw / 2, -130, cw, 260, 26); g.fill(); g.fillStyle = HUD.ORANGE; g.fillRect(-cw / 2, -130, 18, 260);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.fillText('LOAD 61', x0, 8); const dx = x0 + g.measureText('LOAD 61').width;
      g.save(); g.beginPath(); g.rect(dx - 6, -110, 130, 220); g.clip(); const roll = clamp(0.18 * Math.abs(Math.sin(c.t * 31)) * sh + 0.08 * sh); g.fillStyle = HUD.ORANGE; g.fillText('2', dx, 8 - roll * 160); g.fillStyle = '#FFE08A'; g.fillText('3', dx, 168 - roll * 160); g.restore();
      g.restore(); HUD.label(g, 'ONE MORE?', W / 2, H * 0.83, 130, { color: GOLD, pop: ease.out(clamp((c.lt - 0.3) / 0.14)) });
    }), "what's",
    c => {      // he can feel the shape of it
      const k = smooth(clamp(c.lt / 0.5)), { th } = after(c, { face: { ...TEMPT, mouthO: 0.05 + 0.02 * k, lid: 0.45 }, theo: { ...K.firm, head: [8, 0, 0] } }); K.dev.off();
      const hd = temptCam(c, th, 20, 0.16);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.8 }, g => { rain(g, c, 0.1); const [x, y] = K.px(hd); HUD.label(g, 'LO...', x + 420, y + 90, 170, { color: HUD.ORANGE, alpha: 0.7 + 0.3 * Math.sin(c.t * 11) ** 2 }); tagAfter(g, c, 'FRI  4:08:24 PM'); }, { load: 0.06 + 0.06 * k });
    });

  // ---- 140 "Then a hand lands on your shoulder. June." -------------------------------------------------------------------------------
  TL.line('l140',
    c => {      // the word is halfway out
      const { th } = after(c, { face: { ...TEMPT, mouthO: 0.08, mouthW: 0.1, lid: 0.4 }, theo: { ...K.firm, head: [8, 0, 0] } }); K.dev.off();
      const hd = temptCam(c, th, 17, 0.1);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.75 }, g => { rain(g, c, 0.1); const [x, y] = K.px(hd); HUD.label(g, 'LOA...', x + 430, y + 90, 170, { color: HUD.ORANGE, alpha: 0.8 + 0.2 * Math.sin(c.t * 13) ** 2 }); tagAfter(g, c, 'FRI  4:08:25 PM'); }, { load: 0.14 });
    }, 'hand',
    c => {      // a hand on his shoulder
      const k = smooth(clamp((c.lt - 0.1) / 0.55)), { th } = after(c, { june: true, hand: k, theo: { ...K.firm, head: [4, 0, 0] } }); K.dev.off(); K.brick.off();
      const s = th.w('shR'), hd = th.w('headC'), m = s.clone().lerp(hd, 0.45); cam(c, [m.x + 0.55, m.y + 0.05, m.z - 1.45], [m.x, m.y, m.z], 30, { push: 0.06 });
      return K.out(c, { focus: K.pos.distanceTo(m), blur: 5, range: 0.3 }, g => rain(g, c, 0.08), { load: 0.14 * (1 - k) });
    }, 'june',
    c => {      // June, under the laundromat's umbrella
      const { th } = after(c, { june: true, face: 'dread', theo: { ...K.firm, head: [2, -25, 0] } }); K.brick.off();
      cam(c, [24.75, 1.42, -4.45], [23.78, 1.5, -2.45], 30, { push: 0.08 });
      return K.out(c, { focus: 2.0, blur: 4, range: 0.6 }, g => { rain(g, c, 0.1); HUD.nameCard(g, 'JUNE', 'GRANDMA. OWNS THE UMBRELLA', c.lt - 0.1); }, { focus: [23.8, -2.5] });
    });

  // ---- 141 ""Clean enough," she says." ---------------------------------------------------------------------------------------------------
  TL.line('l141',
    c => {      // she has seen a lot of laundry
      const { th } = after(c, { june: true, juneFace: talk(P.JUNE.talk, c, 0.05, c.word('she')), theo: { ...K.firm, head: [2, -25, 0] } }); K.dev.off();
      const hd = K.june.w('headC'); cam(c, [24.35, 1.42, -3.62], [hd.x, hd.y - 0.04, hd.z], 24, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.25 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.08); HUD.bubble(g, 'Clean enough.', x - 420, y - 200, { tx: x - 120, ty: y - 10, k: clamp(c.lt / 0.12), size: 92 }); }, { focus: [JS[0], JS[1]] });
    });

  // ---- 142 ""You wash a shirt forever, there's no shirt left."" --------------------------------------------------------------------------
  TL.line('l142',
    c => K.flat(c, '#A9BCD3', g => { washer(g, c.lt, 0.75 * smooth(clamp(c.lt / c.dur))); HUD.label(g, 'FOREVER', W * 0.84, H * 0.86, 120, { color: HUD.ORANGE, pop: ease.out(clamp((c.lt - c.word('forever')) / 0.14)) }); }), "there's",
    c => K.flat(c, '#A9BCD3', g => { washer(g, 3 + c.lt, lerp(0.8, 1, clamp(c.lt / 0.5))); HUD.label(g, 'NO SHIRT LEFT', W * 0.5, H * 0.88, 130, { pop: ease.out(clamp((c.lt - c.word('no') + 0.05) / 0.14)) }); }));

  // ---- 143 "She has no idea what she's talking about. She's exactly right." ---------------------------------------------------------------
  TL.line('l143',
    c => {      // a laundry thing, says the boy who has lived the same three seconds six hundred times
      const { th } = after(c, { june: true, juneFace: 'wink', face: lerpE(TF.dread, TF.skeptic, smooth(clamp(c.lt / 0.6))), theo: { ...K.firm, head: [0, -30, 0] } }); K.brick.off();
      cam(c, [24.5, 1.45, -4.4], [23.75, 1.45, -2.6], 28, { push: 0.08 });
      return K.out(c, { focus: 2.0, blur: 4, range: 0.6, bloom: [0.3, 0.5, 0.95], exposure: 0.95 }, g => { rain(g, c, 0.08); HUD.label(g, 'NO IDEA', W * 0.22, H * 0.84, 120, { color: GOLD, rot: -0.05, pop: ease.out(clamp((c.lt - c.word('idea')) / 0.14)) }); }, { focus: [23.8, -2.6] });
    }, "she's#2",
    c => {      // he shuts his mouth on the word. The game's notice goes out
      const k = smooth(clamp((c.lt - 0.2) / 0.6)), { th } = after(c, { june: true, face: lerpE(TEMPT, { ...TF.calm, mouthO: 0 }, k), theo: { ...K.firm, head: [6 - 6 * k, 0, 0] } }); K.dev.off();
      const hd = temptCam(c, th, 22, 0.08);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: lerp(0.8, 1.05, k) }, g => { rain(g, c, 0.08); const [x, y] = K.px(hd); if (k < 1) HUD.label(g, 'L...', x + 400, y + 90, 150, { color: HUD.ORANGE, alpha: 1 - k }); tag(g, N, { clock: 'FRI  4:08:34 PM', alpha: 1 - smooth(clamp((c.lt - 0.9) / 0.6)) }); });
    });

  // ---- sound ---------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, cuesAt = (t, sfx, o = {}) => K.cues.push({ t: +t.toFixed(3), sfx, ...o });
  s('l135', { at: -0.1 }, 'rain', { to: T('l144', 0) - 0.1, gain: 1.6 }); s('l135', { at: 0.3 }, 'music', { id: 'mystery', to: T('l137', 0) - 0.1, gain: 0.85 });
  s('l137', 'brick\'s', 'music', { id: 'pizz', to: T('l138', 0) - 0.1, gain: 0.9 }); s('l138', { at: 0.2 }, 'music', { id: 'mystery', to: T('l140', 'hand') - 0.05, gain: 0.95 }); s('l140', 'june', 'music', { id: 'lofi', to: T('l144', 0) - 0.3, gain: 0.8 });
  for (let i = 0; i < 6; i++) s('l135', { at: 0.05 + i * 0.2 }, 'step', { gain: 0.6 }); s('l135', 'yelling', 'gasp', { gain: 0.5 }); s('l135', 'good', 'ding', { gain: 0.5 });
  s('l136', 'wrist', 'bonk', { gain: 0.6 }); s('l136', 'burritos', 'foil', { gain: 0.8 }); s('l136', 'burritos', 'drops', { dt: 0.1 });
  s('l137', 'broken', 'switch'); s('l137', 'wrist', 'thud', { gain: 0.55 }); for (let i = 0; i < 6; i++) s('l137', 'six', 'tick', { dt: 0.05 + i * 0.16 }); s('l137', "brick's", 'whoosh', { gain: 0.4 });
  s('l137', 'dislocated', 'thud', { dt: 0.1, gain: 0.6 }); s('l137', 'playoffs', 'lock', { dt: 0.05 }); s('l137', 'playoffs', 'thud', { dt: 0.12, gain: 0.6 });
  s('l138', 'word', 'riser', { dur: 1.2, gain: 0.3 }); s('l138', 'one', 'chime', { gain: 0.4 }); s('l138', 'load', 'blip', { dt: 0.1 }); s('l138', 'cleaner', 'blip', { dt: 0.05 });
  s('l139', 'six', 'odometer', { dur: 1.1, gain: 0.5 }); s('l139', "what's", 'heart'); s('l139', 'more', 'heart', { dt: 0.3 });
  s('l140', 'then', 'riser', { dur: 0.6, gain: 0.3 }); s('l140', 'lands', 'pat', { dt: 0.08 }); s('l140', 'lands', 'freeze', { dt: 0.1, gain: 0.5 }); s('l140', 'june', 'chime', { gain: 0.4 });
  s('l141', 'says', 'blip', { gain: 0.6 }); s('l142', 'wash', 'room', { to: T('l143', 0) - 0.1, gain: 0.5 }); s('l142', 'forever', 'drumhum', { dur: 1.3, gain: 0.5 }); s('l142', 'left', 'drops', { gain: 0.7 });
  s('l143', 'idea', 'blip'); s('l143', 'exactly', 'chime', { gain: 0.45 }); s('l143', 'right', 'rewind', { dt: 0.4, dur: 0.6, gain: 0.4 });
}

// a check mark, drawn (the fonts have no glyph for it)
function tick(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, w] of [['#1B1524', 26], ['#FFD23F', 13]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-6, 22); g.lineTo(30, -26); g.stroke(); }
  g.restore();
}
