// VI · Level 5: Psychic (lines 072-079) and the word to the viewer (080-081): the week he knows by heart - the steps, the
// locker that sticks, the lunch - and then what the last save cost: Tuesday can't be undone, and Dev stops asking.
import { lerpE } from '../../engine/faces.js';
import { glint } from '../../engine/overlay.js';
import { yardGround } from '../../world/school.js';
import { V, A, P, HUD, TF, W, H, TAU, HALL, clamp, lerp, smooth, ease, overshoot, mixPose } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
const LX = HALL.face, JZ = HALL.jamZ;                    // the fronts of the lit lockers (the +X wall); the locker that sticks
const BX = -8, TX = 4, FROZEN = 152.9;                   // Tuesday as section III left it: Brick's line, Theo's, the moment it stopped at
const PASS = [[0.27, 1.5], [-0.25, 1.22], [0.02, 1.84], [0.3, 0.95], [-0.29, 1.52], [0.24, 1.3], [-0.03, 1.86], [-0.26, 1.0], [0.3, 1.56], [-0.3, 1.34], [0.05, 1.88], [0.27, 1.1], [-0.27, 1.5], [0.26, 1.38]];
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const SAD = { ...P.DEV.look, browIn: 0.5, browOut: 0.4, lidDrop: 0.22, mw: 0.12, smile: -0.05, open: 0 };
const GLARE = { ...P.BRICK.bored, browIn: 0.1, browOut: 0.4, lidDrop: 0.36, eyeH: 0.07, mw: 0.22, smile: -0.07, crease: 1 };

export function add(K) {
  const { TL, cam } = K;
  const hall = (c, o = {}) => K.in(c, 'hall', o);
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };
  const right = p => Object.fromEntries(Object.entries(p).filter(([n]) => n.endsWith('R')));      // the right arm of a pose
  const bandUp = () => { const b = K.blind(); b.root.position.y += 0.085; return b; };            // the blindfold, pushed up on his forehead
  const dark = (g, a = '#3A2440', b = '#120C18') => HUD.backdrop(g, a, b, { dots: false });
  const text = (g, s, x, y, font, color = HUD.INK, align = 'center') => { g.fillStyle = color; g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  // a card with an ink edge, drawn about its centre; inner(g) draws on it
  const card = (g, x, y, w, h, fill, { r = 18, lw = 9, rot = 0, k = 1, alpha = 1 } = {}, inner = null) => {
    if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha = alpha; g.fillStyle = fill; g.strokeStyle = HUD.INK; g.lineWidth = lw; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fill(); g.stroke(); if (inner) inner(g); g.restore();
  };
  // a padlock: k 0 open .. 1 snapped shut
  const padlock = (g, x, y, s, k, a = 1) => {
    if (a <= 0) return; const up = 0.34 * (1 - clamp(k)); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(a); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.46, -0.3 - up * 0.9); g.lineTo(-0.46, -0.62 - up); g.arc(0, -0.62 - up, 0.46, Math.PI, 0); g.lineTo(0.46, -0.3);
    g.strokeStyle = HUD.INK; g.lineWidth = 0.42; g.stroke(); g.strokeStyle = '#D8DDE6'; g.lineWidth = 0.2; g.stroke();
    g.fillStyle = '#FFD23A'; g.strokeStyle = HUD.INK; g.lineWidth = 0.12; g.beginPath(); g.roundRect(-0.72, -0.3, 1.44, 1.2, 0.16); g.fill(); g.stroke();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, 0.2, 0.15, 0, TAU); g.fill(); g.fillRect(-0.06, 0.2, 0.12, 0.36); g.restore();
  };

  // ---- 072 "By now you've lived this week more than once." -------------------------------------------------------------------------
  // the week, over and over: a marker that runs Monday to Thursday and jumps back, copies piling up behind each day he has lived
  const week = (g, lt) => {
    dark(g); const x0 = W / 2 - 520, dx = 260, y = H * 0.47, n = Math.min(6, Math.floor(lt * 5.5)), at = Math.floor(((lt * 2.4) % 1) * 4);
    HUD.label(g, 'THIS WEEK', W / 2, y - 290, 120, { pop: lt / 0.12 });
    for (let i = 0; i < 5; i++) {
      const k = ease.out(clamp((lt - 0.04 - i * 0.04) / 0.1)); if (k <= 0) continue;
      for (let j = i < 4 ? n : 0; j >= 0; j--) card(g, x0 + i * dx + j * 9, y - j * 9, 200, 240, j ? '#CDBFA6' : i === at ? HUD.ORANGE : HUD.PAPER, { k }, j ? null : gg => text(gg, DAYS[i], 0, 6, '92px Anton'));
    }
    const a = clamp((lt - 0.3) / 0.25);
    if (a > 0) { g.save(); g.globalAlpha = a; g.strokeStyle = HUD.ORANGE; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0 + 3 * dx, y + 160); g.bezierCurveTo(x0 + 3 * dx, y + 310, x0, y + 310, x0, y + 176); g.stroke(); g.beginPath(); g.moveTo(x0 - 36, y + 222); g.lineTo(x0, y + 172); g.lineTo(x0 + 36, y + 222); g.stroke(); g.restore(); }
    HUD.label(g, String(Math.round(273 * ease.out(clamp((lt - 0.35) / 0.9)))), W / 2 - 30, y + 420, 140, { color: HUD.ORANGE, align: 'right', pop: (lt - 0.35) / 0.1 }); HUD.label(g, 'LOADS', W / 2 + 10, y + 428, 90, { align: 'left', pop: (lt - 0.35) / 0.1 });
  };
  // the top of the school steps, by the east pier (the stream of walkers fills |x| < 3.6): he waits, a look at his wrist
  const SP = [4.6, -8.9, 4];
  const waits = (face, look = 1) => {
    const th = K.theo.at(SP[0], SP[1], SP[2], yardGround(SP[0], SP[1])).face(face), sh = A.dimsOf(th.d).shY; th.opts.blink = 0;
    th.pose({ ...A.stand(th.d, { lean: 1 }), ...pk(th.d), handL: [-0.02, sh - 0.2, 0.26], elbowL: [1, -0.5, 0.2], fingersL: [-1, 0.1, 0.2], palmL: [0, 0.3, 1], curlL: 0.6, head: [20 * look, -8 * look, 0] }); return th;
  };
  // a toe on the riser: the body goes on ahead of the feet; f 0..1 is how far down he has got
  const trip = (d, f) => ({ ...A.stand(d, { lean: 0 }), hip: [0, d.hipH - 0.1 - 0.42 * f, 0.18], hipRot: [34 + 26 * f, 0, 0], chest: [40 + 22 * f, 0, 6], head: [-46, 0, 0],
    handL: [d.shoulder[0] + 0.1, d.hipH + 0.3 - 0.5 * f, 0.7], handR: [-d.shoulder[0] - 0.12, d.hipH + 0.12 - 0.4 * f, 0.72], elbowL: [1, -0.3, -0.2], elbowR: [-1, -0.3, -0.2], curlL: 0.05, curlR: 0.05, palmL: [0, -1, 0.3], palmR: [0, -1, 0.3], fingersL: [0, 0.2, 1], fingersR: [0, 0.2, 1],
    footL: [d.hipW + 0.04, d.ankleH + 0.02, -0.16], footR: [-d.hipW - 0.06, d.ankleH + 0.3 - 0.2 * f, -0.66], footRotR: [70, 0, 0], kneeL: [0.4, 0, 1], kneeR: [-0.4, 0, 1] });
  const count = (g, hd, n, t, dx = 330, size = 300) => { const p = K.px(hd); HUD.label(g, String(n), p[0] + dx, p[1] - 60, size, { color: HUD.ORANGE, rot: 0.08, pop: t / 0.1 }); };
  TL.line('l072',
    c => K.flat(c, '#15101C', g => week(g, c.lt)), 'week',
    c => {      // at the school steps: he knows the second
      K.in(c, 'yard'); const th = waits('deadpan'), hd = th.w('headC'), two = c.lt > 0.62;
      cam(c, [3.95, 1.95, -6.6], [hd.x + 0.1, hd.y - 0.1, hd.z], 30, { push: 0.06, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => count(g, hd, two ? 2 : 3, c.lt - (two ? 0.62 : 0.06)));
    });

  // ---- 073 "You know who trips on the stairs. Which locker jams. What's for lunch." ----------------------------------------------
  TL.line('l073',
    c => {      // one - and there he goes, on the third step, as he does every morning
      K.in(c, 'yard'); const tt = c.word('trips'), s = c.lt - tt, k = clamp(s / 0.28), th = waits(k > 0 ? { ...TF.deadpan, lid: 0.3 } : 'deadpan', 1 - smooth(clamp((s + 0.25) / 0.2)));
      const x = 4.2, z = -7.55 - 2.05 * Math.min(s, 0) - 0.5 * ease.out(k), y = yardGround(x, z), m = K.m2.at(x, z, 180, y).face(k > 0 ? P.BRICK.fear : P.BRICK.blank);
      m.pose(mixPose(A.walk(m.d, ((-z / 1.2) % 1 + 1) % 1, { stride: 0.34, swing: 0.3, lean: 9 }), trip(m.d, ease.in(clamp((s - 0.12) / 0.4))), smooth(k)));
      const h = m.w('wrL'), sb = Math.min(Math.max(s, 0), 0.8), bz = h.z - 1.4 * sb, bk = K.show('book', h.x + 0.25 * sb, Math.max(yardGround(x, bz) + 0.04, h.y + 0.05 + 2.6 * sb - 4.9 * sb * sb), bz); if (s > 0) bk.root.rotation.set(7 * sb, 4 * sb, 2 * sb);
      const hd = th.w('headC'); cam(c, [4.9, 0.7, -4.6], [4.4, 1.3, -7.8], 40, { push: 0.04, hand: 0.5, shake: 0.03, decay: 8, from: tt });
      return K.out(c, {}, g => {
        if (s < 0) count(g, hd, 1, c.lt - 0.06, 170, 200);
        else { const p = K.px(m.w('headC')); HUD.label(g, '!', p[0] - 150, p[1] - 150, 220, { color: HUD.ORANGE, rot: -0.14, pop: s / 0.1 }); HUD.nameCard(g, '8:14 AM', 'THE THIRD STEP  ·  EVERY SINGLE MORNING', s - 0.2, { x: 1040, y: H - 250 }); }
      });
    }, 'which',
    c => {      // the locker that sticks, and where to hit it
      const set = hall(c), tj = c.word('jams'), s = c.lt - tj, k = clamp(s / 0.3), sw = smooth(clamp((s + 0.17) / 0.15)) * (1 - smooth(clamp((s - 0.3) / 0.3)));
      set.jam(k > 0 ? overshoot(k, 0.6) : 0);
      const th = K.theo.at(LX - 0.27, JZ + 0.78, -90).face('deadpan'), sh = A.dimsOf(th.d).shY, cr = A.crossed(th.d, { lean: -5 }); th.opts.blink = 0;
      th.pose(mixPose(cr, { ...cr, handR: [-0.62, sh + 0.2, -0.24], elbowR: [-1, 0.6, -0.4], curlR: 1 }, sw));
      const m = K.m3.at(LX - 0.5, JZ - 0.05, 90).face(k > 0 ? P.BRICK.blank : P.BRICK.strain), j = 0.012 * Math.sin(c.t * 46);
      m.pose(k > 0 ? { ...A.armsUp(m.d, { spread: 0.34, k: 0.55, lean: -9, head: 0 }), head: [0, -62 * smooth(clamp((s - 0.25) / 0.2)), 0] }
        : { ...A.stand(m.d, { lean: -7 }), handR: [-0.21, 1.02, 0.47 + j], handL: [-0.07, 1.1, 0.46 + j], elbowR: [-1, -0.6, -0.2], elbowL: [1, -0.6, -0.2], curlR: 0.9, curlL: 0.9, head: [8, 0, 0] });
      cam(c, [-0.25, 1.45, JZ + 2.3], [LX - 0.3, 1.3, JZ + 0.35], 32, { push: 0.07, hand: 0.5, shake: 0.03, decay: 9, from: tj });
      return K.out(c, {}, g => {
        const p = K.px(V(LX - 0.03, sh + 0.22, JZ + 0.15)), a = K.px(V(LX - 0.03, 1.95, JZ));
        if (k <= 0) HUD.label(g, 'STUCK', a[0], a[1] - 10, 96, { color: '#FFD23A', rot: -0.05, pop: (c.lt - 0.12) / 0.1 });
        else {      // where the fist landed, and the word for it
          g.save(); g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.globalAlpha = 1 - k; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 10; i++) { const an = i * TAU / 10 + 0.2, r0 = 34 + 50 * k, r1 = r0 + (i % 2 ? 46 : 78); g.moveTo(p[0] + Math.cos(an) * r0, p[1] + Math.sin(an) * r0); g.lineTo(p[0] + Math.cos(an) * r1, p[1] + Math.sin(an) * r1); } g.stroke(); g.restore();
          HUD.label(g, 'POP!', a[0] - 230, a[1] + 60, 150, { color: HUD.ORANGE, rot: -0.1, pop: s / 0.1 });
        }
      });
    }, "what's",
    c => {      // lunch: he says it before the board does
      const tl = c.word('lunch'), on = c.lt > tl + 0.12;
      K.in(c, 'caf', { board: [on ? 'fish' : 'what', (g, w, h) => { g.fillStyle = '#23303A'; g.fillRect(24, 24, w - 48, h - 48); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 150px Caveat'; g.fillText(on ? 'TODAY:  FISH STICKS' : 'TODAY:  ?  ?  ?', w / 2, h / 2 + 6); }] });
      const th = K.theo.at(2.2, -4.6, 180).face('deadpan'); th.pose({ ...A.stand(th.d, { lean: 0 }), ...pk(th.d), head: [-14, 0, 0] }); th.raw.headMat.color.setScalar(0.35);
      cam(c, [3.1, 1.62, -2.6], [1.2, 2.35, -9.9], 30, { push: 0.05, hand: 0.4 });
      return K.out(c, { focus: 7.5, blur: 3, range: 2.5 }, g => {
        const p = K.px(th.w('headC')); HUD.bubble(g, 'Fish sticks.', p[0] + 420, p[1] - 170, { tx: p[0] + 90, ty: p[1] - 60, k: (c.lt - 0.1) / 0.12, size: 88 });
        if (on) HUD.stamp(g, 'CALLED IT', W * 0.78, H * 0.74, clamp((c.lt - tl - 0.2) / 0.09), { size: 110, rot: -0.07, color: '#2E9B4F' });
      });
    });

  // ---- 074 "Level five: Psychic. It's the first level that isn't fun." ------------------------------------------------------------
  const stroll = (z, face) => { const th = K.theo.at(0.8, z, 0).face(face); th.pose({ ...A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.25, swing: 0.08, lean: 3 }), ...pk(th.d) }); th.opts.blink = 0; return th; };
  TL.line('l074',
    c => K.flat(c, '#15101C', g => {      // the fifth line
      dark(g); g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 - 23 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 5, fresh: clamp((c.lt - 0.1) / 0.5), loads: 273, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 0.85 },
    c => {      // level five: down the hall, and nothing in it is news
      hall(c); const z = -1.6 + 1.1 * c.lt, th = stroll(z, 'deadpan'), hd = th.w('headC');
      cam(c, [0.92, 1.25, z + 3.1], [0.84, hd.y - 0.3, z], 36, { hand: 0.5 });
      return K.out(c, { focus: 3.1, blur: 3, range: 1.2 }, g => HUD.levelUp(g, 5, 'PSYCHIC', c.lt - 0.02, { at: c.word('psychic') - 0.03, y: H * 0.8 }));
    }, "it's",
    c => {      // and that is the trouble with it
      hall(c); const z = 0.1 + 0.9 * c.lt, th = stroll(z, { ...TF.deadpan, lid: 0.28 }), hd = th.w('headC');
      cam(c, [1.1, 1.5, z + 1.55], [hd.x + 0.17, hd.y - 0.02, hd.z], 28, { hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.5, sat: 0.8, vig: 0.36 }, g => HUD.stats(g, ['PSYCHIC', 'LV 5'], [['SURPRISES LEFT', '0', 0.02], ['FUN', '0', 0.02]], c.lt - 0.35, { x: 1130, y: 300 }));
    });

  // ---- 075 "And remember the fine print. A new save erases the old one." ---------------------------------------------------------
  TL.line('l075',
    c => K.flat(c, '#15101C', g => {      // the line at the bottom of the ticket that nobody reads
      dark(g); const k = ease.out(clamp((c.lt - 0.5) / 0.3)), rx = W * 0.27, ry = H * 0.5, rs = 0.92, fy = ry + rs * 455, bx = W * 0.68, by = H * 0.47, bw = 1040, bh = 380;
      HUD.receipt(g, { k: 1, lit: 5, loads: 273, x: rx, y: ry, s: rs, rot: 0, f: c.f });
      g.fillStyle = 'rgba(27,21,36,0.8)'; for (let i = 0; i < 26; i++) g.fillRect(rx - 150 + i * 11.5, fy - 2, i % 5 === 4 ? 4 : 8, 4);      // the small print itself
      g.save(); g.strokeStyle = HUD.ORANGE; g.lineWidth = 7; g.globalAlpha = clamp((c.lt - 0.2) / 0.15); g.beginPath(); g.ellipse(rx, fy, 190, 24, 0, 0, TAU); g.stroke(); g.restore();
      if (k > 0) {      // and the same line, large
        g.save(); g.globalAlpha = k; g.strokeStyle = HUD.ORANGE; g.lineWidth = 5; g.beginPath(); g.moveTo(rx + 186, fy - 8); g.lineTo(bx - bw / 2 * k, by - bh / 2 * k); g.moveTo(rx + 186, fy + 8); g.lineTo(bx - bw / 2 * k, by + bh / 2 * k); g.stroke(); g.restore();
        card(g, bx, by, bw, bh, HUD.PAPER, { k, r: 22, lw: 10 }, gg => { text(gg, '* THE FINE PRINT', -bw / 2 + 60, -118, '40px Elite', HUD.ORANGE, 'left'); text(gg, 'A NEW SAVE', -bw / 2 + 60, -30, '100px Elite', HUD.INK, 'left'); text(gg, 'ERASES THE OLD ONE.', -bw / 2 + 60, 84, '80px Elite', HUD.INK, 'left'); });
      }
    }), 'a',
    c => K.flat(c, '#15101C', g => {      // one slot: the new save lands on the old one
      dark(g); const tn = c.word('save'), te = c.word('erases'), dn = ease.in(clamp((c.lt - tn + 0.16) / 0.16)), hit = c.lt >= tn, fall = hit ? ease.out(clamp((c.lt - tn) / 0.3)) : 0, gone = clamp((c.lt - te) / 0.4);
      const x = W / 2, y = H * 0.44, sh = hit ? 14 * Math.exp(-(c.lt - tn) * 9) * Math.sin(c.lt * 70) : 0, oy = y + 330 * fall;
      text(g, 'SAVE SLOT', x - 440, y - 250, '54px Pixel', '#FFD23A', 'left'); text(g, '1 OF 1', x + 440, y - 250, '54px Pixel', '#E8EEF8', 'right');
      g.save(); g.strokeStyle = '#E8EEF8'; g.lineWidth = 8; g.setLineDash([26, 16]); g.beginPath(); g.roundRect(x - 450, y - 190 + sh, 900, 380, 26); g.stroke(); g.restore();
      // Tuesday's: knocked out of the slot, and struck through
      card(g, x - 40 * fall, oy + sh * 0.3, 820, 300, gone > 0 ? '#B9B2A6' : HUD.PAPER, { rot: 0.07 * fall, alpha: 1 - 0.35 * gone }, gg => { text(gg, 'TUESDAY', -360, -50, '120px Anton', HUD.INK, 'left'); text(gg, 'GYM  ·  AFTER THE DODGEBALLS', -360, 70, '40px Elite', 'rgba(27,21,36,0.8)', 'left'); });
      // Thursday's, from above
      if (dn > 0) card(g, x, y - (1 - dn) * 640 + sh, 820, 300, HUD.ORANGE, { rot: -0.02 }, gg => { text(gg, 'THURSDAY', -360, -50, '120px Anton', HUD.INK, 'left'); text(gg, 'PEP RALLY  ·  HALF COURT', -360, 70, '40px Elite', 'rgba(27,21,36,0.85)', 'left'); });
      HUD.stamp(g, 'ERASED', x + 150, oy + 30, clamp((c.lt - te) / 0.09), { size: 150, rot: -0.1 });
    }));

  // ---- 076 "Tuesday's dodgeballs are permanent. Brick's face is permanent." ------------------------------------------------------
  const BOARD_D = ['dodge', (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD23A'; g.font = '170px Pixel'; g.fillText('DODGEBALL', w / 2, 190); g.fillStyle = '#E8EEF8'; g.font = '62px Bebas'; g.fillText('P.E.  ·  LAST ONE STANDING WINS', w / 2, 390); }];
  TL.line('l076',
    c => {      // Tuesday, where it was left - and locked
      const gym = K.in(c, 'gym', { fill: 'class', board: BOARD_D }), br = K.brick.at(BX, 0, 90).face('strain'), th = K.theo.at(TX, 0, -90).face('deadpan'), tp = c.word('permanent');
      PASS.forEach(([z, y], i) => { const b = gym.balls[i]; b.visible = true; b.position.set(BX + 1.3 + i * 0.74, y + 0.08 * Math.sin(i * 1.7), z * 1.5); });
      th.pose(A.dodge(th.d, { dir: -0.9 })); br.pose(A.throwBall(br.d, 0.62));
      cam(c, [BX - 2.6, 1.75, 1.7], [BX + 6, 1.4, 0], 30, { push: 0.03, hand: 0 });      // from behind Brick: what he saw
      return K.out(c, { sat: 0.5, vig: 0.42, exposure: 1.12 }, g => { HUD.nameCard(g, 'TUESDAY', '14 DODGEBALLS', c.lt - 0.05, { x: 80, y: 64, size: 88 }); padlock(g, W * 0.8, H * 0.24, 130, (c.lt - tp + 0.08) / 0.08, (c.lt - tp + 0.4) / 0.12); HUD.stamp(g, 'PERMANENT', W * 0.6, H * 0.82, clamp((c.lt - tp) / 0.09), { size: 190, rot: -0.05 }); }, { time: FROZEN, set: { crowd: { freeze: FROZEN } } });
    }, "brick's",
    c => {      // and so is the way he looks at you now
      hall(c); const br = K.brick.at(LX - 0.3, 0.4, -58).face(GLARE), tp = c.word('permanent#2'); br.pose({ ...A.crossed(br.d, { lean: -3 }), head: [4, 0, 0] }); br.opts.blink = 0;
      const hd = br.w('headC'); cam(c, [-0.1, 1.5, 2.05], [hd.x - 0.05, hd.y - 0.03, hd.z], 24, { push: 0.12, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.4, sat: 0.85, vig: 0.4 }, g => { padlock(g, W * 0.84, H * 0.3, 110, (c.lt - tp + 0.08) / 0.08, (c.lt - tp + 0.4) / 0.12); HUD.stamp(g, 'PERMANENT', W * 0.5, H * 0.84, clamp((c.lt - tp) / 0.09), { size: 170, rot: -0.04 }); });
    });

  // ---- 077 "And Dev invites you to wing night. You're busy perfecting Thursday." -------------------------------------------------
  const TP = [LX - 0.3, 0.2, -58], DP = [LX - 1.12, -0.12, 62];      // Theo with his back to the lockers, Dev in front of him: x, z, heading
  const asks = d => A.holdUp(d, 'L', { h: 0.42, out: 0.3, x: 0.22, palm: [0, 0, 1] }), reads = d => A.holdUp(d, 'R', { h: 0.03, out: 0.27, x: 0.08 });
  TL.line('l077',
    c => {      // at the lockers: Dev asks, and he doesn't look up
      hall(c); const th = K.theo.at(...TP).face({ ...TF.neutral, lid: 0.2 }); bandUp(); th.pose({ ...reads(th.d), head: [22, 14, 0], chest: [4, 0, 0] }); K.hold(th, 'R', { rev: ALL, loads: 273 }, { glow: 0.2 });
      const dv = K.dev.at(...DP).face(P.DEV.happy); dv.pose({ ...asks(dv.d), head: [-2, -8, 0] });
      const a = th.w('headC'), b = dv.w('headC'); cam(c, [0.55, 1.42, 2.75], [(a.x + b.x) / 2 + 0.05, 1.36, (a.z + b.z) / 2], 34, { push: 0.07, orbit: 5, hand: 0.5 });
      return K.out(c, {}, g => { const p = K.px(b); HUD.bubble(g, 'Wing night tonight?', p[0] - 120, p[1] - 290, { tx: p[0] - 10, ty: p[1] - 130, k: (c.lt - c.word('dev') + 0.05) / 0.12, size: 84 }); });
    }, "you're",
    c => {      // and he is already somewhere else
      hall(c); const z = 0.5 + 1.15 * c.lt, th = K.theo.at(LX - 0.5, z, 0).face('resolve'); bandUp(); th.opts.blink = 0;
      th.pose({ ...A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.25, swing: 0.06, lean: 4 }), ...right(reads(th.d)), head: [20, 0, 0] }); K.hold(th, 'R', { rev: ALL, loads: 273 }, { glow: 0.3 });
      const sad = smooth(clamp((c.lt - 0.55) / 0.5)), dv = K.dev.at(...DP).face(lerpE(P.DEV.happy, SAD, sad)); dv.pose({ ...mixPose(asks(dv.d), A.stand(dv.d, { lean: 2 }), sad), head: [2 + 6 * sad, -30, 0] });
      const a = th.w('headC'), b = dv.w('headC'); cam(c, [0.3, 1.4, 3.4], [0.95, 1.36, 0], 34, { hand: 0.5 });
      return K.out(c, { focus: lerp(K.pos.distanceTo(a), K.pos.distanceTo(b), smooth(clamp((c.lt - 0.75) / 0.45))), blur: 5, range: 0.5 }, g => {
        const p = K.px(a), u = clamp((c.lt - 0.12) / 0.12) * (1 - clamp((c.lt - 1.05) / 0.15)); if (u > 0) HUD.bubble(g, "Can't. Thursday.", Math.min(p[0] - 170, W - 560), p[1] - 250, { tx: p[0] - 30, ty: p[1] - 120, k: u, size: 80, seed: 3 });
      });
    });

  // ---- 078 "He stops asking on Friday." ----------------------------------------------------------------------------------------------
  TL.line('l078', c => {      // the hall after the bell: one way out, and one of them in it
    hall(c); const z = -4 - 1.1 * c.lt, dv = K.dev.at(0.35, z, 180).face(SAD), tf = c.word('friday'); dv.pose({ ...A.walk(dv.d, ((-z / 1.0) % 1 + 1) % 1, { stride: 0.2, swing: 0.1, lean: 5 }), head: [14, 0, 0] });
    cam(c, [0.95, 0.95, 3.2], [0.3, 1.15, -6], 26, { push: 0.03, hand: 0.4 });
    return K.out(c, { sat: 0.6, vig: 0.42, focus: K.pos.distanceTo(dv.w('headC')), blur: 3, range: 2 }, g => ['TUE', 'WED', 'THU', 'FRI'].forEach((d, i) => {
      const off = i === 3, k = ease.out(clamp((c.lt - (off ? tf : 0.08 + i * 0.14)) / 0.12));
      card(g, W / 2 - 555 + i * 370, 150, 330, 130, off ? '#8E8A94' : HUD.PAPER, { k, r: 20, lw: 8 }, gg => {
        text(gg, d, -140, 6, '76px Anton', HUD.INK, 'left');
        if (!off) { gg.fillStyle = '#FFFFFF'; gg.strokeStyle = HUD.INK; gg.lineWidth = 5; gg.beginPath(); gg.roundRect(-8, -40, 152, 78, 22); gg.fill(); gg.stroke(); text(gg, 'wings?', 68, 0, '700 44px Caveat'); }
        else { gg.strokeStyle = HUD.INK; gg.lineWidth = 9; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(30, 2); gg.lineTo(112, 2); gg.stroke(); }
      });
    }), { set: { empty: true } });
  });

  // ---- 079 "Five levels in four days. Four left." --------------------------------------------------------------------------------
  TL.line('l079',
    c => K.flat(c, '#15101C', g => {      // the count so far
      dark(g); HUD.receipt(g, { k: 1, lit: 5, loads: 273, x: W * 0.66, y: H / 2, s: 1.06, rot: -0.02, f: c.f }); const t4 = c.word('four');
      HUD.label(g, '5', W * 0.2, H * 0.3, 330, { color: HUD.ORANGE, pop: (c.lt - 0.04) / 0.1 }); HUD.label(g, 'LEVELS', W * 0.2, H * 0.3 + 190, 110, { pop: (c.lt - 0.1) / 0.1 });
      HUD.label(g, '4', W * 0.2, H * 0.68, 250, { pop: (c.lt - t4) / 0.1 }); HUD.label(g, 'DAYS', W * 0.2, H * 0.68 + 150, 96, { pop: (c.lt - t4 - 0.05) / 0.1 });
    }), 'four#2',
    c => K.flat(c, '#15101C', g => {      // and the four lines still blank
      dark(g); g.save(); g.translate(W * 0.6, H / 2); g.scale(1.45, 1.45); g.translate(-W * 0.6, -(H / 2 + 200));
      HUD.receipt(g, { k: 1, lit: 5, loads: 273, x: W * 0.6, y: H / 2, s: 1.04, rot: -0.02, f: c.f });
      g.translate(W * 0.6, H / 2); g.rotate(-0.02); g.scale(1.04, 1.04); g.strokeStyle = HUD.ORANGE; g.lineWidth = 5;
      for (let i = 5; i < 9; i++) { const a = clamp((c.lt - 0.05 - (i - 5) * 0.13) / 0.1); if (a > 0) { g.globalAlpha = a; g.strokeRect(-258, -219 + 64 * i - 28, 516, 56); } }
      g.restore();
      HUD.label(g, '4', W * 0.16, H * 0.42, 380, { color: HUD.ORANGE, pop: (c.lt - 0.04) / 0.1 }); HUD.label(g, 'LEFT', W * 0.16, H * 0.42 + 230, 150, { pop: (c.lt - c.word('left')) / 0.1 });
    }));

  // ---- 080-081 a word to whoever is watching ---------------------------------------------------------------------------------------
  // SUBSCRIBE, and what it turns into; press 0..1 pushes it in
  const button = (g, x, y, k, on, press = 0) => {
    const s = 1 - 0.07 * press; g.save(); g.translate(x, y); g.scale(1.3, 1.3); g.translate(-x, -y); card(g, x, y + 8 * press, (on ? 780 : 700) * s, 190 * s, on ? '#3B3542' : '#E0392F', { k, r: 95 * s, lw: 11 }, gg => text(gg, on ? 'SUBSCRIBED' : 'SUBSCRIBE', on ? -48 : 0, 8, `${Math.round(118 * s)}px Anton`, '#FFFFFF'));
    if (on && k > 0) { g.save(); g.strokeStyle = '#7CE38B'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 246, y + 8); g.lineTo(x + 278, y + 40); g.lineTo(x + 330, y - 32); g.stroke(); g.restore(); }
    g.restore();
  };
  const cursor = (g, x, y) => { g.save(); g.translate(x, y); g.fillStyle = '#FFFFFF'; g.strokeStyle = HUD.INK; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 92); g.lineTo(24, 70); g.lineTo(42, 110); g.lineTo(62, 100); g.lineTo(44, 62); g.lineTo(76, 60); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const BY = H * 0.47;
  TL.line('l080',
    c => {      // he looks up from the ticket, at you
      hall(c); const th = K.theo.at(LX - 0.32, 0.3, -52).face(c.lt > 0.12 ? 'say' : 'neutral'); bandUp(); th.pose(A.point(th.d, 'R', [0.12, -0.14, 1]));
      const hd = th.w('headC'); cam(c, [hd.x - 1.42, 1.46, hd.z + 1.12], [hd.x + 0.04, hd.y - 0.08, hd.z], 30, { push: 0.1, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => HUD.bigWord(g, 'QUICK THING', W * 0.215, H * 0.24, c.lt - 0.04, { size: 130, f: c.f, star: false }));
    }, 'you',
    c => K.flat(c, '#15101C', g => {      // a film on a screen, and a LOAD button that will not go down
      dark(g, '#2A2440', '#100C18'); const tr = c.word('reload'), k = clamp((c.lt - tr) / 0.12), no = c.lt > tr + 0.1, sh = no ? 16 * Math.exp(-(c.lt - tr - 0.1) * 8) * Math.sin(c.lt * 80) : 0, x = W / 2, y = H * 0.44, ax = -215 + 34 * Math.cos(-0.4), ay = 4 + 34 * Math.sin(-0.4);
      card(g, x, y, 1180, 600, '#0E1320', { r: 28, lw: 10 }, gg => { gg.fillStyle = '#39405A'; gg.fillRect(-520, 220, 1040, 14); gg.fillStyle = '#E0392F'; gg.fillRect(-520, 220, 1040 * 0.473, 14); gg.beginPath(); gg.arc(-520 + 1040 * 0.473, 227, 17, 0, TAU); gg.fill(); text(gg, '4:20 / 9:10', -520, 264, '34px Elite', '#C9D0DA', 'left'); });
      card(g, x + sh, y - 40, 560, 170, no ? '#6A3038' : HUD.PAPER, { r: 24, lw: 9, k: 1 - 0.06 * k }, gg => {
        const col = no ? '#E8B8B8' : HUD.INK; text(gg, 'LOAD SAVE', 30, 8, '92px Anton', col); gg.strokeStyle = col; gg.lineWidth = 11; gg.lineCap = 'round'; gg.lineJoin = 'round';
        gg.beginPath(); gg.arc(-215, 4, 34, -0.4, Math.PI * 1.35); gg.stroke(); gg.beginPath(); gg.moveTo(ax - 22, ay - 20); gg.lineTo(ax, ay); gg.lineTo(ax + 20, ay - 18); gg.stroke();
      });
      const cu = ease.out(clamp(c.lt / Math.max(0.1, tr - 0.02))); cursor(g, lerp(x + 520, x + 120, cu), lerp(y + 330, y - 10, cu) + 8 * k);
      if (no) { const u = clamp((c.lt - tr - 0.1) / 0.1); g.save(); g.strokeStyle = '#E0392F'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 300, y - 130); g.lineTo(x - 300 + 600 * u, y - 130 + 180 * u); g.stroke(); g.restore(); HUD.label(g, "CAN'T RELOAD THIS ONE", x, H * 0.87, 110, { pop: (c.lt - tr - 0.2) / 0.1 }); }
    }), 'you#2',
    c => K.flat(c, '#15101C', g => {      // but there is one button
      dark(g); button(g, W / 2, BY, overshoot(clamp(c.lt / 0.22), 0.5), false); const cu = ease.out(clamp((c.lt - 0.15) / 0.6)); cursor(g, lerp(W / 2 + 620, W / 2 + 250, cu), lerp(BY + 380, BY + 120, cu));
    }));
  TL.line('l081',
    c => K.flat(c, '#15101C', g => {      // one click
      dark(g); const tc = c.word('click'), on = c.lt >= tc, u = c.lt - tc, pr = on ? Math.exp(-u * 14) : clamp((u + 0.08) / 0.08), cu = ease.out(clamp(c.lt / Math.max(0.05, tc - 0.05)));
      button(g, W / 2, BY, 1, on, pr); cursor(g, lerp(W / 2 + 250, W / 2 + 150, cu), lerp(BY + 120, BY + 40, cu) + 8 * pr);
      if (on) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3, d = 340 + 420 * ease.out(clamp(u / 0.45)); glint(g, W / 2 + Math.cos(a) * d * 1.5, BY + Math.sin(a) * d * 0.55, 46, 1 - clamp(u / 0.5), a); }
    }), 'saves',
    c => K.flat(c, '#15101C', g => {      // and it is saved
      dark(g); button(g, W / 2, BY, 1, true);
      for (let i = 0; i < 2; i++) { const v = clamp((c.lt - 0.04 - i * 0.22) / 0.9); if (v > 0 && v < 1) { g.save(); g.globalAlpha = 1 - v; g.strokeStyle = HUD.ORANGE; g.lineWidth = 14 * (1 - v) + 3; g.beginPath(); g.ellipse(W / 2, BY, 540 + 560 * ease.out(v), 160 + 330 * ease.out(v), 0, 0, TAU); g.stroke(); g.restore(); } }
      HUD.label(g, 'SAVED', W / 2, BY + 255, 130, { color: HUD.ORANGE, pop: (c.lt - 0.1) / 0.1 }); HUD.label(g, 'AUTOMATICALLY', W / 2, BY + 375, 84, { pop: (c.lt - c.word('automatically')) / 0.1 });
    }));

  // ---- sound --------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l072', 0, 'music', { id: 'pizz', to: T('l074', 0) - 0.06 });
  for (let i = 0; i < 5; i++) s('l072', 0, 'tick', { dt: 0.04 + i * 0.04, gain: 1.2 }); s('l072', 0, 'odometer', { dt: 0.35, gain: 0.5 });
  s('l072', 'week', 'birds', { to: T('l073', 'which') }); s('l072', 'week', 'murmur', { to: T('l073', 'which'), gain: 0.3 }); s('l072', 'week', 'blip', { dt: 0.06 }); s('l072', 'week', 'blip', { dt: 0.62 });
  s('l073', 0, 'blip'); s('l073', 'trips', 'step', { dt: -0.34 }); s('l073', 'trips', 'step', { dt: -0.14 }); s('l073', 'trips', 'thud', { dt: 0.08, gain: 0.8 }); s('l073', 'trips', 'slap', { dt: 0.72, gain: 0.5 });
  s('l073', 'which', 'murmur', { to: T('l073', "what's"), gain: 0.4 }); s('l073', 'which', 'creak', { dt: 0.15, gain: 0.6 }); s('l073', 'jams', 'thud', { gain: 0.9 }); s('l073', 'jams', 'creak', { dt: 0.06, gain: 0.7 }); s('l073', 'jams', 'chime', { dt: 0.3, gain: 0.4 });
  s('l073', "what's", 'murmur', { to: T('l074', 0), gain: 0.5 }); s('l073', "what's", 'pluck', { dt: 0.1 }); s('l073', 'lunch', 'ding', { dt: 0.12, gain: 0.35 });
  for (let i = 0; i < 7; i++) s('l074', 0, 'key', { dt: 0.12 + i * 0.07, v: i % 4 });
  s('l074', 0, 'music', { id: 'hook', to: T('l075', 0) - 0.05, gain: 0.85 }); s('l074', { at: 0.85 }, 'murmur', { to: T('l075', 0), gain: 0.35 });
  s('l074', 'psychic', 'levelup', { dt: -0.22, gain: 0.7 }); s('l074', 'psychic', 'impact', { gain: 0.4 }); s('l074', 'fun', 'die8', { dt: 0.2, gain: 0.35 });
  s('l075', 0, 'music', { id: 'mystery', to: T('l079', 0) - 0.05 });
  s('l075', 0, 'paper'); s('l075', 0, 'tick', { dt: 0.2, gain: 1.4 }); s('l075', 0, 'whoosh', { dt: 0.48, gain: 0.6 });
  s('l075', 'save', 'whoosh', { dt: -0.2, gain: 0.7 }); s('l075', 'save', 'thud', { gain: 0.8 }); s('l075', 'erases', 'slap', { gain: 0.7 }); s('l075', 'erases', 'boom', { dt: 0.02, gain: 0.3 });
  s('l076', 0, 'freeze', { gain: 0.6 }); s('l076', 'permanent', 'lock', { dt: -0.06 }); s('l076', 'permanent', 'thud', { gain: 0.6 });
  s('l076', "brick's", 'murmur', { to: T('l078', 0), gain: 0.3 }); s('l076', 'permanent#2', 'lock', { dt: -0.06 }); s('l076', 'permanent#2', 'thud', { gain: 0.6 });
  s('l077', 'dev', 'pluck', { dt: -0.05 }); s('l077', 'wing', 'chime', { gain: 0.4 }); s('l077', "you're", 'pluck', { dt: 0.12 }); for (let i = 0; i < 4; i++) s('l077', "you're", 'step', { dt: 0.1 + i * 0.42, gain: 0.8 });
  s('l078', 0, 'air', { to: T('l079', 0), gain: 0.6 }); for (let i = 0; i < 4; i++) s('l078', 0, 'step', { dt: 0.05 + i * 0.5, gain: 0.5 }); for (let i = 0; i < 3; i++) s('l078', 0, 'tick', { dt: 0.08 + i * 0.14, gain: 1.2 }); s('l078', 'friday', 'pluck', { gain: 0.6 });
  s('l079', 0, 'music', { id: 'hook', to: T('l080', 0) - 0.05, gain: 0.8 }); s('l079', 0, 'thud', { dt: 0.04, gain: 0.5 }); s('l079', 'four', 'thud', { gain: 0.5 });
  for (let i = 0; i < 4; i++) s('l079', 'four#2', 'tick', { dt: 0.05 + i * 0.13, gain: 1.5 }); s('l079', 'left', 'impact', { gain: 0.3 });
  s('l080', 0, 'music', { id: 'chip8', to: T('l082', 0) - 0.05, gain: 0.8 }); s('l080', 0, 'blip', { dt: 0.04 }); s('l080', 'you', 'whoosh', { gain: 0.5 }); s('l080', 'reload', 'click'); s('l080', 'reload', 'buzz', { dt: 0.1, gain: 0.7 });
  s('l080', 'you#2', 'whoosh', { gain: 0.6 }); s('l080', 'subscribe', 'chime', { gain: 0.45 });
  s('l081', 'click', 'click', { gain: 1.3 }); s('l081', 'click', 'ding', { dt: 0.04, gain: 0.35 }); s('l081', 'saves', 'save', { gain: 0.8 });
}
