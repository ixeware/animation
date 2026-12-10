// 0 · Cold open (lines 001-009): the ladder in thirty seconds. A save and a load at the pep rally, three levels in a
// flash, then the rain, the ticket's stamp and a white frame. "It starts on a Monday."
import { V, A, HUD, W, H, DEG, TAU, clamp, lerp, smooth, noise1, ease, pulse, mixPose, GYM, ROOM, LOOP, srand, rr, lensRain } from './kit.js';

export function add(K) {
  const { TL, cam } = K, C = K.camera;
  const rally = (o = {}) => ({ crowd: { cheer: 0.8, face: 'cheer', ...o }, confetti: 1 });
  const badge = (g, n, t) => HUD.nameCard(g, `LEVEL ${n}`, null, t, { x: 80, y: 64, size: 88 });
  // a streak behind something fast: from where it was to where it is
  const streak = (g, a, b, px, color = '255,90,70') => { const p = K.px(a), q = K.px(b); if (p[2] > 1 || q[2] > 1) return; const gr = g.createLinearGradient(p[0], p[1], q[0], q[1]); gr.addColorStop(0, `rgba(${color},0)`); gr.addColorStop(1, `rgba(${color},0.75)`); g.save(); g.strokeStyle = gr; g.lineWidth = px; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.restore(); };

  // ---- 001 "One save slot." -----------------------------------------------------------------------------------------------------
  const up = (th, h = 0.7) => ({ ...A.holdUp(th.d, 'L', { h, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, 10, 0], chest: [-2, 5, 0] });
  TL.line('l001', c => {
    K.in(c, 'gym'); const th = K.theo.at(0, 0, 0).face('proud'); th.pose(up(th)); K.hold(th, 'L', {}, { glow: 0.3 });
    const tk = th.w('wrL').add(V(0, 0.12, 0.04)), aim = tk.clone().lerp(th.w('headC'), 0.42);
    cam(c, [0.75, 1.6, 1.55], [aim.x, aim.y, aim.z], 30, { to: [[0.5, 1.64, 1.1], [aim.x, aim.y + 0.02, aim.z]], ease: ease.out });
    return K.out(c, { focus: K.pos.distanceTo(tk), blur: 5, range: 0.45, bloom: [0.5, 0.7, 0.88] }, g => HUD.flash(g, 1 - c.lt / 0.2), { set: rally({ look: V(0, 1.5, 0) }) });
  });

  // ---- 002 "Say save ... say load, and you're back in it." -----------------------------------------------------------------------
  // a dodgeball finds his head after the save; after the load it finds nothing
  const tS = K.time('l002', 'save'), tHit = K.time('l002', 'say#2') + 0.1, HITP = V(-0.17, 1.47, 0.03), DIR = V(1, -0.06, 0.02).normalize();
  const ballAt = (t, miss) => { const tt = t - tHit; return tt < 0 || miss ? HITP.clone().addScaledVector(DIR, 9 * tt) : HITP.clone().add(V(0.5 * tt * 3, 3.2 * tt - 4.9 * tt * tt, 0.6 * tt)); };
  const ball = (gym, t, miss = false) => { const b = gym.balls[0], p = ballAt(t, miss); b.visible = p.x > -16 && p.x < 16; b.position.copy(p); return p; };
  TL.line('l002',
    c => {      // "Save."
      const gym = K.in(c, 'gym'), th = K.theo.at(0, 0, 0), sv = c.t - tS;
      th.face(sv > 0 && sv < 0.4 ? 'say' : 'proud').pose(up(th, 0.62)); K.hold(th, 'L', {}, { glow: 0.24 + 0.16 * pulse(sv, 0, 0.5) });
      cam(c, [0.12, 1.5, 1.5], [0.08, 1.44, 0], 26, { push: 0.1 });
      return K.out(c, { focus: 1.5, blur: 6, range: 0.25 }, g => HUD.save(g, C, V(0, 0.02, 0), sv), { set: rally() });
    }, 'and',
    c => {      // the ring runs over the court
      const gym = K.in(c, 'gym'), th = K.theo.at(0, 0, 0).face('proud'); th.pose(up(th, 0.62)); K.hold(th, 'L', {}, { glow: 0.3 }); ball(gym, c.t);
      cam(c, [0.5, 8.8, 13], [0, 0.6, -2.2], 34, { push: 0.07 });
      return K.out(c, {}, g => HUD.save(g, C, V(0, 0.02, 0), c.lt + 0.1, { width: 9, speed: 7.5, life: 1.9, tint: 0 }), { set: rally() });
    }, 'say#2',
    c => {      // bonk. "Load."
      const gym = K.in(c, 'gym'), th = K.theo.at(0, 0, 0), h = c.t - tHit, ld = c.word('load'), k = h > 0 ? Math.exp(-h * 5) : 0;
      th.face(h < 0 ? 'proud' : c.lt > ld && c.lt < ld + 0.3 ? 'say' : 'ouch').pose({ ...up(th, 0.62 - 0.2 * (h > 0 ? 1 - k : 0)), head: [-3 + 6 * k, 10, -24 * k], chest: [-2, 5, -12 * k], hip: [0.05 * k, 0.795, 0] }); K.hold(th, 'L', {}, { glow: 0.3 });
      const bp = ball(gym, c.t); cam(c, [0.75, 1.52, 2.1], [0.1, 1.42, 0], 27, { shake: 0.05, decay: 9, from: Math.max(0, tHit - c.shot.t0) });
      const m = th.w('headC');
      return K.out(c, { focus: 2.1, blur: 5, range: 0.3 }, g => { if (h < 0) streak(g, ballAt(c.t - 0.05), bp, 60); const [x, y] = K.px(HITP); if (h >= 0 && h < 0.09) HUD.burstStar(g, x, y, 190, c.f, { fill: '#FFFFFF', stroke: HUD.INK, lw: 10 }); else if (h >= 0.09 && h < 0.4) HUD.burstStar(g, x, y, 150 * (1 - (h - 0.09) / 0.31), 3, { fill: '#FFE08A', stroke: HUD.INK, lw: 8, alpha: 1 - (h - 0.09) / 0.31 }); },
        { set: rally(), loadOut: 0.26, loadAt: K.px(m).slice(0, 2) });
    }, 'and#2',
    c => {      // the same second again: this time he is not there
      const gym = K.in(c, 'gym'), th = K.theo.at(0, 0, 0), t2 = tHit - 0.5 + c.lt, h = t2 - tHit, d = smooth(clamp((h + 0.32) / 0.2)) * (1 - smooth(clamp((h - 0.25) / 0.35)));
      th.face(h > 0.2 ? 'grin' : 'smirk').pose(mixPose(up(th, 0.62), { ...A.dodge(th.d, { duck: 0.65, base: up(th, 0.4) }), head: [4, 10, 0] }, d)); K.hold(th, 'L', {}, { glow: 0.3 });
      const bp = ball(gym, t2, true); cam(c, [0.75, 1.46, 2.2], [0.1, 1.2, 0.05], 32, { push: 0.06 });
      return K.out(c, { focus: 2.1, blur: 5, range: 0.3 }, g => { streak(g, ballAt(t2 - 0.05, true), bp, 60); }, { set: rally(), loadIn: 0.22, loadAt: [W * 0.47, H * 0.45] });
    });

  // ---- 003 "Level one: you ace a test you never studied for." ---------------------------------------------------------------------
  const desk = room => V(room.theoSeat.x, ROOM.deskY + 0.02, room.theoSeat.z - 0.5);
  TL.line('l003',
    c => {      // the paper lands on his desk: his own view of it, between his hands
      const room = K.in(c, 'room'), s = room.theoSeat, th = K.theo.at(s.x, s.z, 180).face('smirk'), d = desk(room), e = ease.in(clamp(c.lt / 0.16));
      th.pose({ ...A.sit(th.d, { seat: ROOM.seatY, table: ROOM.deskY, lean: -3, reach: 0.36 }), handL: [0.23, ROOM.deskY + 0.03, 0.36], handR: [-0.23, ROOM.deskY + 0.03, 0.36] });
      const p = K.show('paper', d.x + 0.01, d.y + 0.004 + 0.3 * (1 - e), d.z + 0.02, 0.1 - 0.5 * (1 - e)); p.draw('100'); p.root.rotation.x = -0.5 * (1 - e);
      cam(c, [d.x + 0.02, 1.34, d.z + 0.21], [d.x + 0.01, d.y, d.z - 0.02], 42, { shake: 0.012, decay: 10, from: 0.16, push: 0.08, hand: 0 });
      return K.out(c, {}, g => { const [x, y] = K.px(d), h = c.lt - 0.16; if (h >= 0 && h < 0.3) HUD.speedLines(g, x, y, { n: 46, inner: 0.42, reach: 0.5, alpha: 0.8 * (1 - h / 0.3), seed: c.f }); badge(g, 1, c.lt - 0.1); });
    }, 'you#2',
    c => {      // everyone is looking at him; the teacher is looking at the paper
      const room = K.in(c, 'room'), s = room.theoSeat, th = K.theo.at(s.x, s.z, 180).face('proud'), hy = A.dimsOf(th.d).headY - 0.34;
      th.pose({ ...A.sit(th.d, { seat: ROOM.seatY, table: null, lean: -16 }), handL: [0.13, hy, -0.16], handR: [-0.13, hy, -0.16], elbowL: [1, 0.2, 0.1], elbowR: [-1, 0.2, 0.1], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [-1, 0.2, 0], fingersR: [1, 0.2, 0], head: [-6, 0, 0] });
      const d = desk(room); K.show('paper', d.x + 0.01, d.y + 0.004, d.z + 0.02, 0.1).draw('100');
      const tc = K.teacher.at(s.x - 0.85, s.z + 0.55, 141).face('stunned'); tc.pose({ ...A.stand(tc.d, { lean: 8 }), head: tc.eyes(d, 0) });
      cam(c, [-3.4, 1.3, 1.0], [s.x + 0.1, 1.1, s.z], 36, { push: 0.06 });
      return K.out(c, { focus: 2.8, blur: 3, range: 1.3 }, g => badge(g, 1, 9), { set: { crowd: { look: th.w('headC'), face: 'shock' } } });
    });

  // ---- 004 "Level two: you dodge fourteen dodgeballs without blinking." -----------------------------------------------------------
  const PASS = [[0.27, 1.5], [-0.25, 1.22], [0.02, 1.84], [0.3, 0.95], [-0.29, 1.52], [0.24, 1.3], [-0.03, 1.86], [-0.26, 1.0], [0.3, 1.56], [-0.3, 1.34], [0.05, 1.88], [0.27, 1.1], [-0.27, 1.5], [0.26, 1.38]];
  const TX = 4, BX = -8, SPEED = 17, GAP = 0.15;
  function volley(c, lt0 = 0) {      // Brick throws, Theo is in the way of nothing; returns the balls' positions now and a moment ago
    const gym = K.in(c, 'gym', { fill: 'class' }), th = K.theo.at(TX, 0, -90).face('deadpan'), lt = c.lt + lt0, out = [];
    let best = 0, lean = A.pockets(th.d);
    PASS.forEach(([z, y], i) => {
      const t0 = i * GAP - 0.3, x = BX + SPEED * (lt - t0), b = gym.balls[i]; b.visible = x > BX && x < 17; b.position.set(x, y + 0.1 * Math.sin(i * 1.7) - 0.0009 * (x - TX) ** 2, z);
      if (b.visible) out.push([b.position.clone(), V(x - SPEED * 0.03, b.position.y, z)]);
      const w = Math.exp(-(((lt - t0 - (TX - BX) / SPEED) / 0.1) ** 2)); if (w > best) { best = w; lean = y > 1.75 ? A.dodge(th.d, { duck: 0.55 }) : A.dodge(th.d, { dir: -Math.sign(z) * 0.9 }); }
    });
    th.pose(mixPose(A.pockets(th.d), lean, smooth(best)));
    return { gym, th, out };
  }
  TL.line('l004',
    c => { const { out } = volley(c); cam(c, [0.2, 1.15, 3.6], [TX - 0.4, 1.05, 0], 32, { push: 0.08 }); return K.out(c, {}, g => { out.forEach(([a, b]) => streak(g, b, a, 34)); badge(g, 2, c.lt - 0.1); }, { set: { crowd: { look: K.theo.w('headC'), cheer: 0.25 } } }); }, 'dodgeballs',
    c => { const { out, th } = volley(c, 0.9); th.face({ ...th.faces.deadpan, lid: 0.1 }, { blink: 0 }); const hd = th.w('headC'); cam(c, [TX - 1.25, hd.y + 0.02, 0.5], [TX, hd.y + 0.02, 0], 17, { hand: 0.3 }); return K.out(c, { focus: 1.3, blur: 5, range: 0.2 }, g => { out.forEach(([a, b]) => streak(g, b, a, 150)); badge(g, 2, 9); }); }, 'without',
    c => { const { out } = volley(c, 1.6); cam(c, [3.2, 1.5, 0.8], [-0.5, 1.75, -10.4], 30, { push: 0.05 }); return K.out(c, {}, g => { out.forEach(([a, b]) => streak(g, b, a, 30)); badge(g, 2, 9); }, { set: { crowd: { cheer: 1, face: 'cheer' } } }); });

  // ---- 005 "Level four: a blindfolded half-court shot in front of the whole school." ----------------------------------------------
  const RIM = V(GYM.hoopX - 0.18, GYM.rimY, 0), REL = V(0.32, 2.12, 0.0), FLY = 1.25, VY = (RIM.y - REL.y + 4.9 * FLY * FLY) / FLY;
  const arc = t => (t <= 0 ? null : t < FLY ? V(lerp(REL.x, RIM.x, t / FLY), REL.y + VY * t - 4.9 * t * t, 0) : V(RIM.x + 0.02, RIM.y - 0.1 - 5.5 * (t - FLY) - 4.9 * (t - FLY) ** 2 * 0.5, 0));
  function halfCourt(c, u, fly) {      // u: his shot 0..1; fly: seconds since the ball left his hands
    const gym = K.in(c, 'gym'), th = K.theo.at(0, 0, 90).face('calm'); th.pose(A.shoot(th.d, u)); K.blind();
    const p = arc(fly), b = gym.bball; b.visible = true;
    if (p) b.position.copy(p).setY(Math.max(0.12, p.y)); else b.position.copy(th.w('wrR')).lerp(th.w('wrL'), 0.45).add(V(0.02, 0.13, 0));
    b.rotation.set(0, 0, -(fly > 0 ? fly * 9 : 0));
    if (fly > FLY) { const n = gym.hoops[1].net, k = Math.exp(-(fly - FLY) * 7); n.scale.set(1 - 0.25 * k, 1 + 0.5 * k, 1 - 0.25 * k); } else gym.hoops[1].net.scale.set(1, 1, 1);
    return { gym, th, p: b.position };
  }
  const tSwish = K.time('l005', 'whole');
  const trail = (g, fly) => { g.save(); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let t = 0.06; t < Math.min(fly, FLY) - 0.03; t += 0.06) { const q = K.px(arc(t)); if (q[2] < 1) { g.beginPath(); g.arc(q[0], q[1], 5.5, 0, TAU); g.fill(); } } g.restore(); };
  TL.line('l005',
    c => { const { th } = halfCourt(c, 0.3 * c.u, -1), hd = th.w('headC'); cam(c, [1.9, 1.2, 1.9], [0.15, hd.y - 0.04, 0], 24, { push: 0.1, orbit: 8 }); return K.out(c, { focus: 2.5, blur: 6, range: 0.25 }, g => badge(g, 4, c.lt - 0.1), { set: { crowd: { look: hd, cheer: 0.05 } } }); }, 'half',
    c => { const fly = c.t - (tSwish - FLY), { p } = halfCourt(c, clamp(A.SHOT_AT + fly / 0.9), fly); cam(c, [-2.2, 2.25, 2.6], [8, 2.6, -2.5], 40, { push: 0.04 }); return K.out(c, {}, g => { trail(g, fly); badge(g, 4, 9); }, { set: { crowd: { look: p, cheer: 0.1 } } }); }, { at: tSwish - 0.25 - TL.byId.get('l005').t0 },
    c => { const fly = c.t - (tSwish - FLY), sw = c.t - tSwish, { p } = halfCourt(c, 1, fly); cam(c, [10.1, 2.3, 3.3], [RIM.x - 0.1, 2.85, 0], 30, { shake: 0.03, decay: 3, from: Math.max(0, tSwish - c.shot.t0) }); return K.out(c, {}, g => { trail(g, fly); if (sw > 0) HUD.flash(g, 0.5 * Math.exp(-sw * 10)); badge(g, 4, 9); }, { set: { crowd: { cheer: sw > 0 ? 1 : 0.1, face: sw > 0 ? 'cheer' : 'shock', look: sw > 0 ? null : p }, confetti: sw > 0 ? 1 : 0.4 } }); });

  // ---- 006 "And level nine?" -----------------------------------------------------------------------------------------------------
  TL.line('l006', c => K.flat(c, '#15101C', g => {
    const k = ease.inOut(c.u), z = lerp(1, 1.55, k); HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
    g.save(); g.translate(W / 2, H / 2 + 305 - 240 * k); g.scale(z, z); g.translate(-W / 2, -(H / 2 + 305));      // towards the last row
    HUD.receipt(g, { k: 1, lit: 8, mask: [5, 6, 7, 8], x: W / 2, y: H / 2, s: 1.04, rot: -0.02 + 0.02 * k, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
    g.restore();
  }));

  // ---- 007 "At level nine, you'd trade them all for three more seconds." -----------------------------------------------------------
  TL.line('l007',
    c => K.flat(c, '#F7ECE4', g => HUD.eyeInsert(g, { t: c.t, u: c.u, f: c.f, flash: pulse(c.lt, 0, 0.3) }), { grain: 0 }), 'for',
    c => {      // the street from a lamp post's height: he is here, Dev is there, a chalk clock on the frame
      const tau = 0.2 + 0.35 * c.lt; K.loop(c, { tau });
      cam(c, [-14, 6.5, 0.8], [10.9, 0.7, 3.0], 34, { push: 0.03, hand: 0 });
      const a = K.px(K.theo.w('headC')), b = K.px(K.dev.w('headC'));
      return K.out(c, {}, g => { lensRain(g, c.t, { alpha: 0.1 });
        g.save(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([26, 22]); g.beginPath(); g.moveTo(a[0] + 40, a[1] - 20); g.lineTo(b[0] - 40, b[1] + 20); g.stroke(); g.restore();
        let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;
        HUD.chalk(g, '25 m', (a[0] + b[0]) / 2 + 70 * Math.sin(ang), (a[1] + b[1]) / 2 - 70 * Math.cos(ang), 120, { rot: ang, seed: c.f >> 2 });
        HUD.chalk(g, (3 - tau).toFixed(1), W * 0.5, 190, 330, { seed: c.f >> 2 }); HUD.chalk(g, 'seconds', W * 0.5 + 330, 250, 110, { seed: 4 + (c.f >> 2) });
      });
    });

  // ---- 008 "Because you're about to save at the worst second of your life." ------------------------------------------------------
  TL.line('l008',
    c => K.flat(c, '#1A2030', g => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2B3550'); gr.addColorStop(1, '#10141F'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const sv = c.lt - c.word('save'), wr = c.lt - c.word('worst'), near = clamp(wr / 1.6);
      for (const s of [-1, 1]) { const x = W / 2 + s * (200 + 520 * near), y = H * 0.56, rad = 120 + 900 * near * near, hg = g.createRadialGradient(x, y, 0, x, y, rad); hg.addColorStop(0, 'rgba(255,244,214,0.95)'); hg.addColorStop(0.2, 'rgba(255,190,110,0.6)'); hg.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = hg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
      lensRain(g, c.t, { alpha: 0.2 });
      HUD.receipt(g, { k: clamp(c.lt / 0.3), lit: 8, mask: [5, 6, 7, 8], x: W / 2, y: H / 2 + 20, s: 1.0, rot: -0.03, stamp: sv > 0 ? 'SAVED\nFRI  4:07:31 PM' : null, stampK: clamp(sv / 0.14), f: c.f, loads: 0 });
      if (sv > 0 && sv < 0.25) { g.save(); g.translate(noise1(c.t * 40, 1) * 10, 0); g.restore(); }
      HUD.flash(g, smooth(clamp((wr - 0.5) / 1.1)));
    }), { after: 0.02 },
    c => K.flat(c, '#FFFFFF', g => {}, { grain: 0 }));

  // ---- 009 "It starts on a Monday." ----------------------------------------------------------------------------------------------
  TL.line('l009', c => {
    K.in(c, 'yard'); cam(c, [4.5, 1.55, 9.4], [-0.6, 4.3, -10], 44, { push: 0.05 });
    return K.out(c, {}, g => { HUD.flash(g, 1 - c.lt / 0.45); HUD.title(g, 'MONDAY', c.lt - c.word('monday') + 0.12, { y: H * 0.52, size: 300 }); });
  });

  // ---- sound -------------------------------------------------------------------------------------------------------------------
  const s = K.sfx;
  s('l001', { at: 0 }, 'music', { id: 'pep', to: K.time('l005', 'whole') + 2.6 }); s('l007', 0, 'music', { id: 'hook', to: K.time('l009', 0) - 0.15 });
  s('l001', { at: -0.3 }, 'cheer', { to: K.time('l003', 0) - 0.15, gain: 0.8 }); s('l002', 'save', 'save'); s('l002', 'say#2', 'bonk', { dt: 0.1 }); s('l002', 'load', 'load', { dt: 0.12 }); s('l002', 'and#2', 'whoosh', { dt: 0.45 });
  s('l003', { at: 0.1 }, 'slap'); s('l003', 'you', 'gasp'); s('l004', 0, 'squeak'); for (let i = 0; i < 9; i++) s('l004', { at: i * 0.3 }, 'whoosh', { gain: 0.5, dur: 0.25 }); s('l004', 'without', 'cheer', { dur: 1.6, gain: 0.7 });
  s('l005', 0, 'air', { dur: 2.4 }); s('l005', 'whole', 'swish'); s('l005', 'whole', 'cheer', { dur: 1.6, dt: 0.1 }); s('l006', 0, 'key'); s('l006', 0.3, 'key'); s('l006', 0.6, 'riser', { dur: 0.8 });
  s('l007', 0, 'rain', { to: K.time('l009', 0) - 0.3 }); s('l007', 0, 'heart'); s('l007', 'for', 'heart'); s('l007', 'three', 'tick'); s('l007', 'more', 'tick'); s('l007', 'seconds', 'tick');
  s('l008', 'save', 'thud'); s('l008', 'worst', 'horn'); s('l008', 'worst', 'van', { dur: 1.9 }); s('l009', 0, 'bell'); s('l009', 0, 'birds', { dur: 3 });
}
