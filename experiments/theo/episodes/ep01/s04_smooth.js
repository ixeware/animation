// IV · Level 3: Smooth (lines 051-056): Mia, by the school sign. Attempt one, attempt nine, Wednesday - and the count of
// first conversations she does not know she has had.
import { lerpE } from '../../engine/faces.js';
import { glint } from '../../engine/overlay.js';
import { V, A, HUD, TF, W, H, TAU, clamp, lerp, smooth, ease, pulse, mixPose, srand, rr } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
// The spot is the east end of the sign on the lawn: a group of three stands at (-10.1, 9.1), so nothing here goes west of x = -8.5 at z > 8.3
const MP = [-8.9, 6.9], MR = 76, TP = [-7.5, 7.2], TR = -72;           // Mia by the sign and where he stops in front of her: x, z; heading (both turned a little to the camera)
const SM = [-8.75, 7.35, 14], SI = [-7.95, 7.4, -12];                  // Wednesday, sitting on the grass: Mia, Theo (x, z, heading)
const STOP = [4.3, 3.418];                                             // where he stops on the walk when he sees her

export function add(K) {
  const { TL, cam } = K, MF = K.mia.faces;
  const yard = c => K.in(c, 'yard');
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };
  const attempt = (g, n, t) => HUD.nameCard(g, `ATTEMPT ${n}`, null, t, { x: 80, y: 64, size: 88 });
  // light in the air around her
  const sparkle = (g, c, k = 1) => { const r = srand(31); for (let i = 0; i < 16; i++) { const x = rr(r, 0.06, 0.94) * W, y0 = rr(r, 0.12, 0.92) * H, ph = r(), sz = rr(r, 14, 36), u = (c.t * rr(r, 0.35, 0.6) + ph) % 1; glint(g, x + 30 * Math.sin(u * TAU + i), y0 - 90 * u, sz * Math.sin(u * Math.PI), k * Math.sin(u * Math.PI), u * 2); } };
  const heart = (g, x, y, s, a = 1, color = '#F0688C') => { if (a <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a; g.fillStyle = color; g.strokeStyle = HUD.INK; g.lineWidth = 0.14; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 0.9); g.bezierCurveTo(-1.5, -0.2, -0.8, -1.2, 0, -0.45); g.bezierCurveTo(0.8, -1.2, 1.5, -0.2, 0, 0.9); g.closePath(); g.stroke(); g.fill(); g.restore(); };
  // Mia with her book: reading (read 1) or with the book lowered, looking at `look`
  const mia = (face, { read = 1, look = null } = {}) => {
    const m = K.mia.at(MP[0], MP[1], MR).face(face), sh = A.dimsOf(m.d).shY, low = 0.11 * (1 - read);
    m.pose({ ...A.stand(m.d, { lean: 1 }), handL: [0.11, sh - 0.31 - low, 0.2], handR: [-0.11, sh - 0.31 - low, 0.2], elbowL: [1, -0.8, -0.2], elbowR: [-1, -0.8, -0.2], fingersL: [-0.15, 0.3, 1], fingersR: [0.15, 0.3, 1], palmL: [0, 1, 0], palmR: [0, 1, 0], curlL: 0.25, curlR: 0.25, head: look ? m.eyes(look) : [24 * read, 0, 0] });
    K.read(m, { drop: 0.26 + low, tilt: lerp(0.5, 0.95, read) }); return m;
  };
  const theoAt = (face, pose = null) => { const th = K.theo.at(TP[0], TP[1], TR).face(face); th.pose(pose || { ...A.stand(th.d, { lean: 1 }), ...pk(th.d) }); return th; };
  const two = (c, o = {}) => cam(c, [-8.41, 1.36, 9.11], [-8.2, 1.47, 7.05], 44, { push: 0.06, hand: 0.5, ...o });
  // Wednesday: the two of them on the grass, her book beside her
  const sat = (mf, tf, { talk = 0, t = 0 } = {}) => {
    const th = K.theo.at(SI[0], SI[1], SI[2]).face(tf); th.pose({ ...A.sitLow(th.d, { seat: 0.02, lean: 12 }), head: [-2, -30, 0] });
    const m = K.mia.at(SM[0], SM[1], SM[2]).face(mf), g = 0.05 * Math.sin(t * 7) * talk;
    m.pose({ ...A.sitLow(m.d, { seat: 0.02, lean: 9 }), head: [-4, 36, 0], ...(talk ? { handL: [0.27, 0.6 + g, 0.34], elbowL: [1, -0.6, 0], fingersL: [0.3, 1, 0.3], palmL: [-0.3, 0.2, 1], curlL: 0.15 } : {}) });
    K.show('book', SM[0] - 0.5, 0.03, SM[1] + 0.22, 0.5); return { th, m };
  };
  // one of the Theos she has already met: a head in the air behind him
  const ghost = (g, x, y, s, a, n = null) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,0.34)'; g.strokeStyle = '#FFFFFF'; g.lineWidth = Math.max(3, s * 0.07); g.lineJoin = 'round';
    g.beginPath(); for (let i = 0; i <= 8; i++) { const ang = Math.PI * (1.02 + 0.96 * i / 8), r = (i % 2 ? 1.62 : 1.02) * s; g.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r); } g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.stroke(); g.restore();
    if (n) HUD.label(g, String(n), x, y + s * 0.08, s * 0.9, { alpha: a, color: '#FFD23A' });
  };

  // ---- 051 "And then there's Mia." ------------------------------------------------------------------------------------------------
  TL.line('l051',
    c => {      // on his way out, and he stops
      yard(c); const stop = smooth(clamp((c.lt - 0.28) / 0.2)), z = 3.0 + 1.1 * Math.min(c.lt, 0.38), th = K.theo.at(4.3, z, 0).face(lerpE(TF.deadpan, TF.curious, stop)); th.opts.blink = 0;
      th.pose({ ...mixPose(A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.25, swing: 0.08, lean: 3 }), A.stand(th.d, { lean: 0 }), stop), ...pk(th.d), head: [0, -42 * stop, 0] });
      const hd = th.w('headC'); cam(c, [4.55, 1.5, z + 1.9], [hd.x, hd.y, hd.z], 32, { hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => { const p = K.px(hd); HUD.label(g, '!', p[0] + 230, p[1] - 170, 250, { color: HUD.ORANGE, rot: 0.14, pop: (c.lt - 0.42) / 0.1 }); });
    }, "there's",
    c => {      // Mia
      yard(c); const m = mia(MF.read), hd = m.w('headC');
      cam(c, [-7.2, 1.42, 7.75], [hd.x, hd.y - 0.1, hd.z], 30, { push: 0.1, orbit: 6, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.5, bloom: [0.5, 0.65, 0.95] }, g => { sparkle(g, c); HUD.nameCard(g, 'MIA', 'JUNIOR  ·  ALWAYS HAS A BOOK', c.lt - 0.3); });
    });

  // ---- 052 "You've wanted to talk to her for two years. Now you can't fail." ---------------------------------------------------
  TL.line('l052',
    c => {      // two years of standing there
      yard(c); const th = K.theo.at(STOP[0], STOP[1], -14).face({ ...TF.curious, sweat: 1 }); th.pose({ ...A.stand(th.d, { lean: 0 }), ...pk(th.d), head: [0, -30, 0] }); th.opts.blink = 0;
      const hd = th.w('headC'); cam(c, [4.6, 1.52, STOP[1] + 1.75], [hd.x + 0.3, hd.y - 0.02, hd.z], 30, { push: 0.07, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => HUD.stats(g, ['MIA', '2 YEARS'], [['TIMES YOU SAID HI', '0', 0.02], ['TIMES YOU ALMOST DID', '412', 0.92]], c.lt - 0.2, { x: 1130, y: 250 }));
    }, 'now',
    c => {      // not any more
      yard(c); const ct = c.word("can't"), sm = c.lt > ct - 0.1, th = K.theo.at(STOP[0], STOP[1], 0).face(sm ? 'smirk' : 'resolve');
      th.pose({ ...A.holdUp(th.d, 'L', { h: 0.6, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: sm ? [-2, -30, 0] : [-3, 12, 0], chest: [-2, 5, 0] }); K.hold(th, 'L', { rev: ALL, loads: 38 }, { glow: 0.2 + 0.25 * pulse(c.lt, 0.5, 0.5) });
      const hd = th.w('headC'); cam(c, [4.5, 1.5, STOP[1] + 1.7], [hd.x + 0.06, hd.y - 0.06, hd.z], 28, { push: 0.08, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => HUD.bigWord(g, "CAN'T FAIL", W * 0.5, H * 0.86, c.lt - ct, { size: 150, f: c.f }));
    });

  // ---- 053 "Attempt one: you call her "Maya."" ----------------------------------------------------------------------------------
  TL.line('l053',
    c => {      // attempt one: up to her with a wave
      yard(c); const k = ease.out(clamp(c.lt / 0.7)), th = K.theo.at(lerp(TP[0] + 0.9, TP[0], k), lerp(TP[1] - 0.3, TP[1], k), TR).face('grin');
      th.pose(k < 1 ? A.walk(th.d, (0.96 * k / 1.0) % 1, { stride: 0.26, swing: 0.2, lean: 4 }) : A.wave(th.d, 'R', c.t)); mia(MF.read);
      two(c); return K.out(c, {}, g => attempt(g, 1, c.lt - 0.05));
    }, 'you',
    c => {      // "Hi, Maya"
      yard(c); const hi = c.word('call') - 0.04, no = c.word('maya') + 0.2, bad = c.lt > no, up = clamp((c.lt - hi - 0.18) / 0.15);
      const th = theoAt(bad ? 'dread' : 'grin', bad ? null : A.wave(K.theo.d, 'R', c.t)), m = mia(bad ? MF.flat : up > 0.5 ? MF.ask : MF.read, { read: 1 - up, look: up > 0.5 ? th.w('headC') : null });
      two(c, { push: 0.14 });
      return K.out(c, {}, g => {
        attempt(g, 1, 1); const a = K.px(th.w('headC')), b = K.px(m.w('headC'));
        HUD.bubble(g, 'Hi, Maya!', a[0] + 70, a[1] - 270, { tx: a[0] + 10, ty: a[1] - 120, k: (c.lt - hi) / 0.12, size: 84 });
        if (bad) HUD.bubble(g, "…it's Mia.", b[0] - 60, b[1] - 280, { tx: b[0], ty: b[1] - 130, k: (c.lt - no) / 0.12, size: 84, seed: 2 });
      }, { loadOut: 0.2 });
    });

  // ---- 054 "Attempt nine: she laughs. You keep attempt nine." -------------------------------------------------------------------
  // nine tries on a strip: eight crossed out, one kept
  const strip = (g, lt, kp) => {
    HUD.backdrop(g, '#3A2440', '#120C18', { dots: false }); const x0 = W / 2 - 660, dx = 165, y = H * 0.47;
    HUD.label(g, 'ATTEMPTS', W / 2, y - 250, 110, { pop: lt / 0.12 });
    for (let i = 0; i < 9; i++) {
      const k = ease.out(clamp((lt - 0.06 - i * 0.04) / 0.1)); if (k <= 0) continue; const x = x0 + i * dx, last = i === 8;
      g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.04 * Math.sin(i * 2.3)); g.fillStyle = last ? HUD.ORANGE : HUD.PAPER; g.strokeStyle = HUD.INK; g.lineWidth = 9; g.beginPath(); g.roundRect(-64, -86, 128, 172, 16); g.fill(); g.stroke();
      g.fillStyle = HUD.INK; g.font = '96px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 4);
      if (!last && lt > 0.34 + i * 0.03) { g.strokeStyle = '#D9362F'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-50, -68); g.lineTo(50, 68); g.moveTo(50, -68); g.lineTo(-50, 68); g.stroke(); }
      g.restore();
    }
    HUD.stamp(g, 'KEEP', x0 + 8 * dx - 40, y + 230, clamp((lt - kp) / 0.09), { size: 170, rot: -0.1, color: '#2E9B4F' });
  };
  TL.line('l054',
    c => {      // attempt nine
      yard(c); const th = theoAt('smirk'), sh = A.dimsOf(th.d).shY; th.pose({ ...A.stand(th.d, { lean: 2 }), ...pk(th.d), handR: [-0.24, sh - 0.3, 0.3], elbowR: [-1, -0.6, 0], fingersR: [0, 0.5, 1], palmR: [0.2, 1, 0], curlR: 0.2 });
      const m = mia(MF.ask, { read: 0, look: th.w('headC') }); two(c);
      return K.out(c, {}, g => { attempt(g, 9, c.lt - 0.26); const a = K.px(th.w('headC')); HUD.bubble(g, '( joke #9 )', a[0] + 60, a[1] - 270, { tx: a[0] + 10, ty: a[1] - 120, k: (c.lt - c.word('nine') - 0.05) / 0.12, size: 84 }); HUD.loads(g, 46, { k: (c.lt - 0.25) / 0.25 }); }, { loadIn: 0.22, loadAt: [W * 0.5, H * 0.45] });
    }, 'she',
    c => {      // she laughs
      yard(c); const th = theoAt('smirk'), m = mia(MF.laugh, { read: 0, look: th.w('headC') }), hd = m.w('headC'), bob = 0.012 * Math.sin(c.t * 19);
      cam(c, [-7.35, 1.42 + bob * 0.2, 7.9], [hd.x, hd.y - 0.07 + bob, hd.z], 26, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.4, bloom: [0.5, 0.65, 0.95] }, g => { sparkle(g, c); const p = K.px(hd); for (let i = 0; i < 3; i++) { const u = clamp((c.lt - 0.1 - i * 0.2) / 0.7); if (u > 0 && u < 1) HUD.label(g, 'ha', p[0] - 330 - 60 * i + 40 * u, p[1] - 120 - 150 * i * 0.6 - 70 * u, 120 - 14 * i, { font: 'Caveat', rot: -0.2 + 0.1 * i, alpha: 1 - clamp((u - 0.7) / 0.3), pop: u / 0.12 }); } });
    }, 'you',
    c => K.flat(c, '#15101C', g => strip(g, c.lt, c.word('keep'))));

  // ---- 055 "By Wednesday, she thinks nobody has ever gotten her like this." -----------------------------------------------------
  TL.line('l055',
    c => {      // the next morning
      yard(c); cam(c, [4.85, 0.42, 2.6], [3.6, 2.7, -7], 44, { push: 0.05, hand: 0.3 });
      return K.out(c, {}, g => HUD.title(g, 'WEDNESDAY', c.lt - 0.04, { y: H * 0.5, size: 270 }));
    }, 'she',
    c => {      // she talks, he listens
      yard(c); const { m } = sat({ ...MF.talk, open: 0.03 + 0.07 * Math.max(0, Math.sin(c.t * 15)) }, { ...TF.neutral, mouthC: 0.04, lid: 0.12 }, { talk: 1, t: c.t });
      cam(c, [-8.35, 0.66, 9.05], [-8.35, 0.62, 7.4], 44, { push: 0.07, hand: 0.5 });
      return K.out(c, {}, g => { const p = K.px(m.w('headC')); for (let i = 0; i < 3; i++) { const u = ((c.lt * 0.9 + i / 3) % 1); HUD.label(g, ['!', '…', '?'][i], p[0] - 150 + 90 * i, p[1] - 190 - 60 * u, 90, { font: 'Caveat', alpha: Math.sin(u * Math.PI), pop: u / 0.15 }); } });
    }, 'ever',
    c => {      // how she looks at him now
      yard(c); const { m } = sat({ ...MF.warm, lookX: 0.02 }, 'calm'), hd = m.w('headC');
      cam(c, [-8.0, 0.74, 8.55], [hd.x, hd.y - 0.03, hd.z], 26, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.4, bloom: [0.5, 0.65, 0.95] }, g => { sparkle(g, c, 0.8); const p = K.px(hd); for (let i = 0; i < 4; i++) { const u = clamp((c.lt - 0.25 - i * 0.28) / 1.0); if (u > 0 && u < 1) heart(g, p[0] + 250 + 70 * Math.sin(i * 2 + u * 3), p[1] - 60 - 260 * u - 30 * i, 34 + 6 * i, Math.sin(u * Math.PI)); } });
    });

  // ---- 056 "She's met you thirty-one times. Level three: Smooth." --------------------------------------------------------------
  TL.line('l056',
    c => {      // every one of them
      yard(c); const { th } = sat(MF.warm, 'proud'), n = 1 + Math.floor(30 * ease.out(clamp((c.lt - 0.3) / 1.1)));
      cam(c, [-8.0, 0.78, 9.25], [-8.05, 0.7, 7.4], 46, { push: 0.05, hand: 0.4 });
      return K.out(c, {}, g => {
        const p = K.px(th.w('headC'));
        for (let i = 29; i >= 0; i--) { if (i + 2 > n) continue; const col = Math.floor(i / 3), row = i % 3, s = 62 - col * 2.6; ghost(g, p[0] + 190 + col * 92 + row * 34, p[1] - 30 - row * 138 - col * 9, s, (0.95 - col * 0.055) * clamp((c.lt - 0.3 - i * 0.034) / 0.1), i + 2 === n || i === 29 ? i + 2 : null); }
        HUD.label(g, String(n), W - 420, H - 300, 300, { color: HUD.ORANGE }); HUD.label(g, 'FIRST CONVERSATIONS', W - 420, H - 120, 76);
      });
    }, 'times',
    c => {      // and one of him
      yard(c); const { th } = sat(MF.warm, { ...TF.proud, sweat: 1 }); th.pose({ ...A.sitLow(th.d, { seat: 0.02, lean: 12 }), head: [-2, 6, 0] }); th.opts.blink = 0;
      const hd = th.w('headC'); cam(c, [-7.75, 0.8, 8.5], [hd.x, hd.y - 0.02, hd.z], 24, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.4 });
    }, 'level',
    c => K.flat(c, '#15101C', g => {      // the third line
      HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
      g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 - 151 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 3, fresh: clamp((c.lt - 0.06) / 0.42), loads: 68, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 3.3 },
    c => {      // level three: out of school together
      yard(c); const z = 4.6 + 1.1 * c.lt, th = K.theo.at(4.15, z, 0).face('smirk'), m = K.mia.at(4.8, z - 0.08, 0).face(MF.laugh);
      th.pose({ ...A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.25, swing: 0.08, lean: 3 }), ...pk(th.d) }); m.pose({ ...A.walk(m.d, ((z / 0.95) % 1 + 1) % 1, { stride: 0.22, swing: 0.2, lean: 2 }), head: [-4, -34, 0] });
      const hd = th.w('headC'); cam(c, [4.5, 1.2, z + 3.0], [4.47, hd.y - 0.32, z], 36, { hand: 0.5 });
      return K.out(c, { focus: 3.0, blur: 3, range: 1.2 }, g => HUD.levelUp(g, 3, 'SMOOTH', c.lt - 0.02, { at: c.word('smooth') - 0.03, y: H * 0.8 }));
    });

  // ---- sound --------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l051', 0, 'birds', { to: T('l057', 0) }); s('l051', 0, 'murmur', { to: T('l057', 0), gain: 0.4 });
  s('l051', 0, 'step'); s('l051', 0, 'step', { dt: 0.3 }); s('l051', 0, 'blip', { dt: 0.5 });
  s('l051', "there's", 'chime', { gain: 0.6 }); s('l051', "there's", 'music', { id: 'lofi', to: T('l056', 'level') - 0.06 });
  s('l052', 0, 'tick', { dt: 0.35, gain: 1.6 }); s('l052', 0, 'tick', { dt: 0.6, gain: 1.6 }); s('l052', 'now', 'hum7', { gain: 0.5 }); s('l052', "can't", 'impact', { gain: 0.25 });
  s('l053', 0, 'blip'); s('l053', 0, 'step', { dt: 0.15 }); s('l053', 0, 'step', { dt: 0.45 }); s('l053', 'call', 'pluck'); s('l053', 'maya', 'buzz', { dt: 0.2 }); s('l053', 'maya', 'load', { dt: 0.5, gain: 0.7 });
  s('l054', 0, 'blip', { dt: 0.26 }); s('l054', 'nine', 'pluck'); s('l054', 'she', 'chime', { dt: 0.1, gain: 0.6 });
  for (let i = 0; i < 9; i++) s('l054', 'you', 'tick', { dt: 0.06 + i * 0.04, gain: 1.2 }); s('l054', 'keep', 'thud', { gain: 0.6 }); s('l054', 'keep', 'ding', { gain: 0.35 });
  s('l055', 0, 'whoosh'); s('l055', 'ever', 'chime', { gain: 0.5 });
  for (let i = 0; i < 30; i += 2) s('l056', 0, 'tick', { dt: 0.38 + i * 0.034, gain: 1.4 }); s('l056', 'times', 'heart', { gain: 0.6 });
  for (let i = 0; i < 6; i++) s('l056', 'level', 'key', { dt: 0.06 + i * 0.06, v: i % 4 }); s('l056', 'smooth', 'levelup', { dt: -0.22, gain: 0.7 }); s('l056', 'smooth', 'impact', { gain: 0.4 });
  s('l056', 'level', 'music', { id: 'hook', to: T('l057', 0) - 0.05 });
}
