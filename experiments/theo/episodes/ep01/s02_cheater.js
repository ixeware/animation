// II · Level 1: Cheater (lines 030-038): what gamers call it, and its first use: a pop quiz taken twice.
import { lerpE } from '../../engine/faces.js';
import * as RG from '../../world/retro.js';
import { V, A, HUD, TF, W, H, clamp, lerp, smooth, noise1, ease, pulse, ROOM } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];

export function add(K) {
  const { TL, cam } = K, C = K.camera;

  // ================================================== the game ==================================================================
  // the corridor at second m of its story: he walks in (0-0.55), the question (0.6), YES (1.3), saved (1.45)
  const saving = (g, m, t) => {
    const k = clamp(m / 0.55);
    RG.hall(g, t, { hero: lerp(4, 87, k), walk: k < 1 ? m * 4 + 0.01 : 0, glow: m > 1.45 ? 2 - clamp((m - 1.45) / 0.6) : 1, saved: m > 1.45 });
    if (m > 0.6 && m < 1.45) RG.dialog(g, (m - 0.6) / 0.1, { sel: 0, hit: m > 1.3, t });
    if (m > 1.45) { RG.sparks(g, 96, 62, m - 1.45); RG.band(g, 'SAVED!', 24, { s: 3, color: '#7CF3FF', k: (m - 1.45) / 0.1, dark: 0.45 }); }
  };
  // a slanted orange bar across the frame, for a word to stand on
  const bar = (g, y, h, k, rot = -0.06) => { if (k <= 0) return; g.save(); g.translate(W / 2, y); g.rotate(rot); g.fillStyle = HUD.INK; g.fillRect(-W, -h * k / 2 - 14, 2 * W, h * k + 28); g.fillStyle = HUD.ORANGE; g.fillRect(-W, -h * k / 2, 2 * W, h * k); g.restore(); };
  // the boss room: four deaths before `win` (a second of the shot), then the one that worked
  const TRIES = [2, 9, 23, 38];
  const won = (g, w, t) => {
    RG.boss(g, t, { hero: 100, up: true, jump: 10 * Math.abs(Math.sin(w * 9)), attempt: 47, dead: clamp(w / 0.45), hit: w < 0.07 });
    for (let b = 0; b < 7; b++) { const wb = w - b * 0.42; if (wb > 0) RG.confetti(g, 50 + (b * 67) % 140, 66, wb, 5 + b); }
    RG.band(g, 'YOU WIN!', 22, { s: 4, color: '#FFD84A', k: w / 0.08, dark: 0.5 });
  };
  const scum = (g, lt, t, f, win) => {
    if (lt >= win) { won(g, lt - win, t); HUD.flash(g, 0.8 * (1 - (lt - win) / 0.12)); return; }
    const a = lt / win * TRIES.length, i = Math.min(TRIES.length - 1, Math.floor(a)), u = a - i;
    if (u < 0.42) { RG.boss(g, t, { hero: lerp(24, 100, u / 0.42), walk: u * 9 + 0.01, attempt: TRIES[i], lunge: smooth(clamp((u - 0.2) / 0.22)) }); return; }
    RG.boss(g, t, { hero: 92, lie: true, attempt: TRIES[i], lunge: 1, hearts: 0 });
    if (u < 0.86) { g.fillStyle = 'rgba(200,20,30,0.32)'; g.fillRect(0, 0, W, H); RG.band(g, 'YOU DIED', 46, { s: 4 }); } else RG.rewind(g, f);
  };

  // ---- 030 "Gamers have a name for this. Save scumming." -----------------------------------------------------------------------
  TL.line('l030',
    c => K.flat(c, '#1B1630', g => { saving(g, c.lt, c.t); RG.crt(g); }, { grain: 0.02 }), 'save',
    c => K.flat(c, '#1B1630', g => {      // the name for it
      saving(g, 1.92 + c.lt, c.t); RG.crt(g); g.fillStyle = 'rgba(12,8,24,0.6)'; g.fillRect(0, 0, W, H);
      const t = c.lt - 0.03; bar(g, H / 2 + 10, 330, ease.out(clamp(t / 0.1)));
      HUD.bigWord(g, 'SAVE SCUMMING', W / 2, H / 2 + 14, t, { size: 250, star: false, f: c.f });
    }, { grain: 0.02 }));

  // ---- 031 "Save before every risk. Reload until you win." -----------------------------------------------------------------------
  TL.line('l031',
    c => K.flat(c, '#1B1630', g => {      // saved; on to the door
      const m = c.lt, k = smooth(clamp(m / 1.45));
      RG.hall(g, c.t, { hero: lerp(87, 168, k), walk: k < 1 ? m * 4 + 0.01 : 0, saved: true, risk: m > c.word('every') ? 1 : 0, open: (m - 1.5) / 0.2 });
      RG.crt(g); HUD.flash(g, (m - (c.dur - 0.1)) / 0.1, '#FF3028');
    }, { grain: 0.02 }), 'reload',
    c => K.flat(c, '#221022', g => { scum(g, c.lt, c.t, c.f, c.word('win')); RG.crt(g); }, { grain: 0.02 }));

  // ---- 032 "In a game, it's cheating. In high school, it's a superpower." ---------------------------------------------------------
  const HX = 4.3, HZ = -2.6;      // beside the stream to the doors
  const up = (th, h = 0.6) => ({ ...A.holdUp(th.d, 'L', { h, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, 10, 0], chest: [-2, 5, 0] });
  TL.line('l032',
    c => K.flat(c, '#221022', g => {      // the win, and what it is called
      const st = c.lt - c.word('cheating'), sh = st > 0 ? 18 * Math.exp(-st * 10) : 0;
      g.save(); g.translate(Math.round(noise1(c.t * 40, 1) * sh), Math.round(noise1(c.t * 40, 2) * sh)); won(g, 0.75 + c.lt, c.t); g.restore(); RG.crt(g);
      if (st > 0) { g.fillStyle = `rgba(12,8,24,${0.4 * clamp(st / 0.1)})`; g.fillRect(0, 0, W, H); HUD.stamp(g, 'CHEATING', W / 2, H / 2 + 20, clamp(st / 0.09), { size: 270, rot: -0.11 }); }
    }, { grain: 0.02 }), 'in#2',
    c => {      // the same trick, here
      K.in(c, 'yard'); const th = K.theo.at(HX, HZ, 0).face('smirk'); th.pose({ ...A.pockets(th.d), head: [-3, 0, 0] });
      cam(c, [4.85, 0.42, 2.6], [3.6, 2.7, -7], 44, { push: 0.07, hand: 0.4 });      // between the stream and the benches
      return K.out(c, {});
    }, 'superpower',
    c => {
      K.in(c, 'yard'); const th = K.theo.at(HX, HZ, 0).face('proud'); th.pose(up(th)); K.hold(th, 'L', { rev: ALL, loads: 10 }, { glow: 0.3 });
      const hd = th.w('headC'); cam(c, [hd.x + 0.5, hd.y - 0.5, hd.z + 1.5], [hd.x + 0.14, hd.y, hd.z], 34, { push: 0.1 });
      return K.out(c, { focus: 1.6, blur: 4, range: 0.5 }, g => { HUD.flash(g, 0.7 * (1 - c.lt / 0.14)); HUD.bigWord(g, 'SUPERPOWER', W / 2, H * 0.83, c.lt - 0.04, { size: 200, star: false, f: c.f }); });
    });

  // ================================================== fifth period ================================================================
  const QUIZ = ['quiz', (g, w, h) => {
    HUD.chalk(g, 'POP QUIZ', w * 0.4, h * 0.42, 330); HUD.chalk(g, '10 questions  ·  5 minutes', w * 0.4, h * 0.82, 96, { alpha: 0.85, seed: 7 });
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.17, h * 0.65); g.quadraticCurveTo(w * 0.4, h * 0.7, w * 0.63, h * 0.64); g.stroke();
  }];
  const TP = [1.45, -3.05], DOOR = [3.95, -2.85], DOWN = V(0, -60, -40);      // the teacher's place by the board; inside the door; where eyes on a paper look
  const ANS = ['1. B', '2. D', '3. A', '4. C', '5. B', '6. A', '7. D', '8. C', '9. B', '10. A'];
  // the room this period. quiz: the papers are out
  const cls = (c, quiz = false) => { const room = K.in(c, 'room', { board: QUIZ }); K.set0 = { quiz, crowd: quiz ? { look: DOWN, lookK: 0.9 } : {} }; return { room, s: room.theoSeat, d: room.desk(9) }; };
  // the teacher by the board with the stack of quizzes on her hand; o.point: her other hand shows the board
  const front = (face = 'strict', o = {}) => {
    const tc = K.teacher.at(TP[0], TP[1], 6).face(face), sh = A.dimsOf(tc.d).shY, hy = sh - 0.3, pt = o.point ? A.point(tc.d, 'R', [-1, 0.42, -0.3]) : null;
    tc.pose({ ...A.stand(tc.d, { lean: 2 }), handL: [0.16, hy, 0.25], elbowL: [1, -0.7, -0.4], fingersL: [-0.2, 0.05, 1], palmL: [0, 1, 0], curlL: 0.12, ...(pt ? { handR: pt.handR, elbowR: pt.elbowR, fingersR: pt.fingersR, palmR: pt.palmR, curlR: pt.curlR, head: [0, 12, 0] } : {}) });
    const p = tc.fig.root.localToWorld(V(0.15, hy + 0.04, 0.3)); K.show('stack', p.x, p.y, p.z, tc.rot); return tc;
  };
  // the teacher in front of the rows, reading the answer sheet she holds up
  const reading = () => {
    const tc = K.teacher.at(0.9, -2.5, -8).face('read'), sh = A.dimsOf(tc.d).shY, hy = sh - 0.2;
    tc.pose({ ...A.stand(tc.d, { lean: 3 }), handL: [0.12, hy, 0.27], handR: [-0.12, hy, 0.27], elbowL: [1, -0.8, -0.2], elbowR: [-1, -0.8, -0.2], fingersL: [-0.5, 0.6, 0.6], fingersR: [0.5, 0.6, 0.6], palmL: [-0.6, 0.3, -0.7], palmR: [0.6, 0.3, -0.7], curlL: 0.5, curlR: 0.5, head: [16, 0, 0] });
    const p = tc.fig.root.localToWorld(V(0, hy + 0.07, 0.3)), st = K.show('stack', p.x, p.y, p.z, tc.rot); st.root.rotation.x = -1.0; return tc;
  };
  const sitP = (th, lean = 12, extra = {}) => ({ ...A.sit(th.d, { seat: ROOM.seatY, table: ROOM.deskY, lean, reach: 0.34 }), ...extra });
  const atDesk = (s, face) => K.theo.at(s.x, s.z, 180).face(face);
  const paper = (d, grade = null) => { const p = K.show('paper', d.x + 0.01, d.y + 0.004, d.z + 0.02, 0.1); p.draw(grade); p.root.rotation.x = 0; return p; };
  const tryCard = (g, n, t) => HUD.nameCard(g, `TRY ${n}`, null, t, { x: 80, y: 64, size: 88 });
  // an answer said aloud: it pops where it is said and floats off (dx: screen widths a second, to the left)
  const said = (g, text, x, y, age, dx = 0.05) => { if (age < 0 || age > 1.3) return; HUD.label(g, text, x - dx * W * age, y - 120 * age, 124, { font: 'Caveat', rot: 0.07 * Math.sin(age * 5 + x), alpha: 1 - clamp((age - 0.9) / 0.4), pop: age / 0.14 }); };
  // the graded paper comes down on his desk, as he sees it
  const graded = (c, grade, face, color) => {
    const { s, d } = cls(c, true), th = atDesk(s, face), e = ease.in(clamp(c.lt / 0.14));
    th.pose(sitP(th, -3, { handL: [0.23, ROOM.deskY + 0.03, 0.36], handR: [-0.23, ROOM.deskY + 0.03, 0.36] }));
    const p = paper(d, grade); p.root.position.y += 0.3 * (1 - e); p.root.rotation.set(-0.5 * (1 - e), 0.1 - 0.5 * (1 - e), 0);
    cam(c, [d.x + 0.02, 1.34, d.z + 0.21], [d.x + 0.01, d.y, d.z - 0.02], 42, { shake: 0.012, decay: 10, from: 0.14, push: 0.08, hand: 0 });
    return g => { const [x, y] = K.px(d), h = c.lt - 0.14; if (h >= 0 && h < 0.3) HUD.speedLines(g, x, y, { n: 46, inner: 0.42, reach: 0.5, alpha: 0.8 * (1 - h / 0.3), seed: c.f, color }); };
  };

  // ---- 033 "Fifth period. Pop quiz. You save at the door." -----------------------------------------------------------------------
  TL.line('l033',
    c => {      // fifth period
      cls(c); front('strict');
      cam(c, [-3.75, 2.3, 3.35], [1.0, 0.95, -1.8], 46, { push: 0.05, hand: 0.3 });
      return K.out(c, {}, g => HUD.nameCard(g, '5TH PERIOD', 'U.S. HISTORY  ·  ROOM 12', c.lt - 0.08));
    }, 'pop',
    c => {      // the board, and the stack on her hand
      cls(c); front('strict', { point: true });
      cam(c, [0, 1.32, 1.9], [-0.15, 1.6, -3.9], 44, { push: 0.1, shake: 0.016, decay: 7, hand: 0.3 });
      return K.out(c, { focus: 5.2, blur: 3, range: 2.4 }, g => { const h = c.lt - 0.02; if (h >= 0 && h < 0.3) HUD.speedLines(g, W * 0.42, H * 0.4, { n: 44, inner: 0.5, reach: 0.5, alpha: 0.7 * (1 - h / 0.3), seed: c.f }); }, { set: { crowd: { face: 'shock' } } });
    }, 'you',
    c => {      // at the door: the save
      cls(c); front('strict');
      const sv = c.word('save'), th = K.theo.at(DOOR[0], DOOR[1], -58).face(c.lt > sv + 0.02 && c.lt < sv + 0.34 ? 'say' : 'resolve');
      th.pose({ ...A.holdUp(th.d, 'L', { h: 0.16, out: 0.24, x: 0.2, palm: [0, 0, 1] }), head: [3, 0, 0] }); K.hold(th, 'L', { rev: ALL, loads: 10 }, { glow: 0.2 + 0.2 * pulse(c.lt, sv, 0.4) });
      const hd = th.w('headC'); cam(c, [2.35, 1.42, -1.3], [hd.x, hd.y - 0.13, hd.z], 32, { push: 0.07 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => HUD.save(g, C, V(DOOR[0], 0.02, DOOR[1]), c.lt - sv - 0.04));
    });

  // ---- 034 "First try: forty percent." -------------------------------------------------------------------------------------------
  TL.line('l034',
    c => {      // nothing he knows is on it
      const { s, d } = cls(c, true), th = atDesk(s, 'panic');
      th.pose(sitP(th, 13, { handR: [-0.07 + 0.025 * Math.sin(c.lt * 34), ROOM.deskY + 0.035, 0.37 + 0.012 * Math.sin(c.lt * 23)], head: [9, 7 * Math.sin(c.lt * 5), 0] })); paper(d);
      const hd = th.w('headC'); cam(c, [-1.68, 1.16, 0.98], [hd.x, hd.y - 0.14, hd.z], 34, { push: 0.07, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => tryCard(g, 1, c.lt - 0.05));
    }, 'forty',
    c => { const fx = graded(c, '40', 'panic', '217,54,47'); return K.out(c, { sat: 0.9 }, g => { fx(g); tryCard(g, 1, 9); }); });

  // ---- 035 "But she reads the answers out loud. You listen. Then: load." ---------------------------------------------------------
  TL.line('l035',
    c => {      // she reads the answers
      cls(c, true); const tc = reading(), hd = tc.w('headC');
      cam(c, [-0.25, 1.3, -0.75], [hd.x - 0.25, hd.y - 0.1, hd.z], 30, { push: 0.07, hand: 0.4 });
      const m = K.px(V(hd.x, hd.y - 0.07, hd.z + 0.15));
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.7 }, g => { said(g, ANS[0], m[0] - 340, m[1] - 70, c.lt - 0.3); said(g, ANS[1], m[0] - 340, m[1] - 70, c.lt - 0.85); });
    }, 'out',
    c => {      // out loud, to a room of bent heads; one of them is up
      const { s, d } = cls(c, true), tc = reading(), th = atDesk(s, 'curious'); th.pose(sitP(th, 3, { head: th.eyes(tc.w('headC')) })); paper(d, '40');
      cam(c, [-2.7, 1.95, -3.1], [0.0, 0.9, 1.6], 44, { push: 0.05, hand: 0.3 });
      return K.out(c, {}, g => { said(g, ANS[2], W * 0.86, H * 0.3, c.lt - 0.05, 0.55); said(g, ANS[3], W * 0.9, H * 0.42, c.lt - 0.45, 0.55); });
    }, 'you',
    c => {      // you listen
      const { s, d } = cls(c, true), tc = reading(), th = atDesk(s, lerpE(TF.curious, TF.smirk, smooth(clamp((c.lt - 0.3) / 0.4)))); th.pose(sitP(th, 3, { head: th.eyes(tc.w('headC')) })); paper(d, '40');
      const hd = th.w('headC'); cam(c, [0.05, hd.y + 0.03, 0.95], [hd.x + 0.16, hd.y - 0.02, hd.z + 0.12], 24, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        for (let i = 0; i < 10; i++) { const a = c.lt - 0.08 - i * 0.075, x = 130 + Math.floor(i / 5) * 330, y = 270 + (i % 5) * 124; if (a < 0) break; HUD.label(g, ANS[i], x, y, 100, { font: 'Caveat', align: 'left', pop: a / 0.1 }); }
      });
    }, 'then',
    c => {      // then: load
      const { s, d } = cls(c, true); reading();
      const ld = c.word('load'), sp = c.lt > ld + 0.02 && c.lt < ld + 0.36, th = atDesk(s, { ...TF.proud, shut: c.lt > ld - 0.3 ? 1 : 0, mouthO: sp ? 0.07 : 0, mouthW: sp ? 0.1 : TF.proud.mouthW }), sh = A.dimsOf(th.d).shY;
      th.pose(sitP(th, 4, { handL: [0.12, sh - 0.1, 0.3], elbowL: [1, -0.8, 0], fingersL: [0, 1, 0.1], palmL: [0, 0, 1], curlL: [0.55, 0.5, 0.55, 0.6, 0.65], head: [4, 0, 0] })); paper(d, '40');
      K.hold(th, 'L', { rev: ALL, loads: 10 }, { glow: 0.2 + 0.25 * pulse(c.lt, ld, 0.4) });
      const hd = th.w('headC'); cam(c, [s.x + 0.22, hd.y - 0.05, 1.3], [hd.x + 0.04, hd.y - 0.06, hd.z], 38, { push: 0.1, hand: 0.4 });
      const p = K.px(hd);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, null, { blink: 0, load: clamp((c.lt - ld - 0.3) / 0.26), loadAt: [p[0], p[1] + 30] });
    });

  // ---- 036 "Second try: one hundred." --------------------------------------------------------------------------------------------
  TL.line('l036',
    c => {      // the door again; this time he knows what is on the paper
      cls(c); front('strict');
      const dz = 1.2 * c.lt, th = K.theo.at(DOOR[0] - 0.375 * dz, DOOR[1] + 0.927 * dz, -22).face('smirk');
      th.pose({ ...A.walk(th.d, (dz / 1.08 + 0.2) % 1, { stride: 0.27, swing: 0.1, lean: 4 }), head: [0, -16, 0] });
      const hd = th.w('headC'); cam(c, [2.35, 1.42, -1.3], [hd.x, hd.y - 0.13, hd.z], 32, { hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => { tryCard(g, 2, c.lt - 0.2); HUD.loads(g, 11, { k: (c.lt - 0.3) / 0.25 }); }, { loadIn: 0.26, loadAt: [W * 0.55, H * 0.4] });
    }, 'one',
    c => { const fx = graded(c, '100', 'smirk', '255,255,255'); return K.out(c, {}, g => { fx(g); tryCard(g, 2, 9); HUD.loads(g, 11); }); });

  // ---- 037 "The ticket prints a new line by itself. Level one: Cheater." -----------------------------------------------------------
  TL.line('l037',
    c => {      // it is warm in his hand
      const { s, d } = cls(c, true), th = atDesk(s, 'curious'), sh = A.dimsOf(th.d).shY, k = smooth(clamp(c.lt / 0.6));
      th.pose(sitP(th, 6, { handL: [0.1, sh - 0.16, 0.3], elbowL: [1, -0.8, 0], fingersL: [0, 1, 0.1], palmL: [0, 0, 1], curlL: [0.55, 0.5, 0.55, 0.6, 0.65], head: [20, 6, 0] })); paper(d, '100');
      K.hold(th, 'L', { rev: ALL, loads: 11, hot: k }, { glow: 0.25 + 0.6 * k }); th.tint([1, 1 - 0.1 * k, 1 - 0.24 * k]);
      const hd = th.w('headC'); cam(c, [s.x + 0.22, hd.y - 0.12, 1.3], [hd.x + 0.05, hd.y - 0.14, hd.z], 38, { push: 0.12, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3, bloom: [0.55, 0.7, 0.86] }, null, { set: { crowd: {} } });
    }, 'new',
    c => K.flat(c, '#15101C', g => {      // a line that was not there
      HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
      g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 - 262 + 36 * c.u));
      HUD.receipt(g, { k: 1, lit: 1, fresh: clamp((c.lt - 0.2) / 0.75), loads: 11, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), 'level',
    c => {      // level one
      const { s, d } = cls(c, true), th = atDesk(s, 'proud'), hy = A.dimsOf(th.d).headY - 0.34;
      th.pose({ ...A.sit(th.d, { seat: ROOM.seatY, table: null, lean: -16 }), handL: [0.13, hy, -0.16], handR: [-0.13, hy, -0.16], elbowL: [1, 0.2, 0.1], elbowR: [-1, 0.2, 0.1], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [-1, 0.2, 0], fingersR: [1, 0.2, 0], head: [-6, 0, 0] });
      paper(d, '100'); const tc = K.teacher.at(s.x + 0.85, s.z + 0.5, -140).face('stunned'); tc.pose({ ...A.stand(tc.d, { lean: 8 }), head: tc.eyes(d, 0) });
      cam(c, [-1.7, 1.0, 0.8], [s.x + 0.25, 0.95, s.z], 40, { push: 0.06, hand: 0.4 });
      return K.out(c, { focus: 1.7, blur: 3, range: 1.2 }, g => HUD.levelUp(g, 1, 'CHEATER', c.lt - 0.04, { at: c.word('cheater') - 0.04, y: H * 0.8 }), { set: { crowd: { look: th.w('headC'), face: 'shock' } } });
    });

  // ---- 038 "Eight to go. How far would you take it?" ------------------------------------------------------------------------------
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };
  TL.line('l038',
    c => K.flat(c, '#15101C', g => {      // the rest of the ladder
      HUD.backdrop(g, '#3A2440', '#120C18', { dots: false }); const RX = W * 0.64, sc = 1.04, n = clamp(Math.floor(c.lt / 0.085), 0, 8);
      HUD.receipt(g, { k: 1, lit: 1, loads: 11, x: RX, y: H / 2 + 6, s: sc, rot: 0, f: c.f });
      // rows two to nine light up one after another; a bracket and the count beside them
      const row = i => H / 2 + 6 + (-481 + 236 + i * 64 + 26) * sc;
      g.fillStyle = 'rgba(242,138,30,0.3)'; for (let i = 1; i <= n; i++) g.fillRect(RX - 258 * sc, row(i) - 28 * sc, 516 * sc, 56 * sc);
      const y0 = row(1) - 30, y1 = row(8) + 30, bx = RX - 330, k = ease.out(clamp(c.lt / 0.2));
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(bx, y0); g.lineTo(bx - 36, y0); g.lineTo(bx - 36, lerp(y0, y1, k)); if (k >= 1) g.lineTo(bx, y1); g.stroke();
      HUD.label(g, `${Math.max(1, n)}`, bx - 300, (y0 + y1) / 2 - 20, 330, { color: HUD.ORANGE, pop: c.lt / 0.12 }); HUD.label(g, 'TO GO', bx - 300, (y0 + y1) / 2 + 170, 120, { pop: (c.lt - 0.15) / 0.12 });
    }), 'how',
    c => {      // and you?
      K.in(c, 'yard'); const z = -5.4 + 1.15 * c.lt, ask = smooth(clamp((c.lt - 0.35) / 0.3)), th = K.theo.at(HX, z, 0).face(lerpE(TF.smirk, { ...TF.skeptic, mouthC: 0.03 }, ask), { blink: 0 });
      th.pose({ ...A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.27, swing: 0.1, lean: 4 }), ...pk(th.d), head: [2, 4, 0] });
      const hd = th.w('headC'); cam(c, [HX + 0.3, hd.y - 0.04, z + 2.15 - 0.3 * c.lt], [hd.x - 0.02, hd.y - 0.05, hd.z], 30, { hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.5 }, g => HUD.label(g, 'HOW FAR WOULD YOU TAKE IT?', W / 2, H * 0.86, 104, { pop: (c.lt - 0.08) / 0.15 }));
    });

  // ---- sound --------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l030', { at: -0.05 }, 'music', { id: 'chip8', to: T('l032', 'in#2') - 0.04 });
  s('l030', { at: 0.6 }, 'blip'); s('l030', { at: 1.3 }, 'blip', { gain: 1.3 }); s('l030', { at: 1.45 }, 'win8', { gain: 0.6 }); s('l030', 'save', 'impact', { gain: 0.4 }); s('l030', 'save', 'whoosh');
  s('l031', 'every', 'blip'); s('l031', { at: 1.52 }, 'creak');
  const r0 = T('l031', 'reload') - 0.05 - T('l031', 0), wn = T('l031', 'win') - 0.05 - T('l031', 0) - r0;
  for (let i = 0; i < 4; i++) { s('l031', { at: r0 + (i + 0.42) * wn / 4 }, 'die8'); s('l031', { at: r0 + (i + 0.86) * wn / 4 }, 'rewind', { dur: 0.06, gain: 0.4 }); }
  s('l031', 'win', 'win8'); s('l032', 'cheating', 'thud'); s('l032', 'cheating', 'slap', { gain: 0.8 });
  s('l032', 'in#2', 'birds', { to: T('l033', 0) - 0.05, gain: 0.6 }); s('l032', 'in#2', 'whoosh'); s('l032', 'in#2', 'music', { id: 'pizz', to: T('l035', 'then') + 0.1 }); s('l032', 'superpower', 'boom', { gain: 0.7 }); s('l032', 'superpower', 'save', { gain: 0.5 });
  s('l033', 0, 'bell', { gain: 0.7 }); s('l033', 0, 'air', { to: T('l037', 'new') }); s('l033', 0, 'murmur', { to: T('l033', 'pop'), gain: 0.5 });
  s('l033', 'pop', 'slap'); s('l033', 'pop', 'gasp', { dt: 0.18 }); s('l033', 'save', 'save', { dt: 0.02 });
  s('l034', 0, 'scribble', { dur: 0.8 }); s('l034', 'forty', 'slap', { dt: 0.14 }); s('l034', 'forty', 'buzz', { dt: 0.2 });
  s('l035', { at: 0.3 }, 'blip'); s('l035', { at: 0.85 }, 'blip'); s('l035', 'out', 'blip', { dt: 0.05 }); s('l035', 'out', 'blip', { dt: 0.45 });
  for (let i = 0; i < 10; i++) s('l035', 'you', 'key', { dt: 0.08 + i * 0.075, gain: 0.7, v: i % 4 });
  s('l035', 'then', 'heart'); s('l035', 'load', 'load', { dt: 0.3 });
  s('l036', 0, 'blip', { dt: 0.3 }); s('l036', 0, 'step', { dt: 0.35 }); s('l036', 0, 'step', { dt: 0.8 }); s('l036', 'one', 'slap', { dt: 0.14 }); s('l036', 'one', 'chime', { dt: 0.2 });
  s('l036', { at: 0.3 }, 'music', { id: 'pizz', to: T('l037', 'new') });
  s('l037', 0, 'hum7', { dt: 0.1, gain: 0.6 }); for (let i = 0; i < 7; i++) s('l037', 'new', 'key', { dt: 0.2 + i * 0.107, v: i % 4 });
  s('l037', 'level', 'levelup'); s('l037', 'level', 'gasp', { dt: 0.1 }); s('l037', 'cheater', 'impact', { gain: 0.6 });
  s('l037', 'level', 'music', { id: 'hook', to: T('l038', 'it') + 0.75 });
  for (let i = 0; i < 8; i++) s('l038', { at: i * 0.085 }, 'tick', { gain: 1.6 }); s('l038', 'how', 'whoosh'); s('l038', 'how', 'birds', { dur: 1.7, gain: 0.6 });
}
