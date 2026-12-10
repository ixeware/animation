// III · Level 2: Untouchable (lines 039-050): dodgeball. Brick's throw crosses the gym in half a second; Theo has seen every
// one of them before. Fourteen in a row with his hands in his pockets - and then the save he cannot take back.
import { lerpE } from '../../engine/faces.js';
import { inkBurst } from '../../engine/overlay.js';
import { V, A, HUD, TF, W, H, TAU, clamp, lerp, smooth, ease, pulse, mixPose, srand, rr } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
const BX = -8, TX = 4, VB = 24;      // Brick's line and Theo's, 12 m apart; his throw: half a second across
// where each of the fourteen passes him: z, y
const PASS = [[0.27, 1.5], [-0.25, 1.22], [0.02, 1.84], [0.3, 0.95], [-0.29, 1.52], [0.24, 1.3], [-0.03, 1.86], [-0.26, 1.0], [0.3, 1.56], [-0.3, 1.34], [0.05, 1.88], [0.27, 1.1], [-0.27, 1.5], [0.26, 1.38]];
const SPEED = 17, GAP = 0.15, FROZEN = 152.9, STOP = 0.488;      // STOP: the throw held a hand from his face
const LATE = { exposure: 0.92, vig: 0.36, sat: 1.02 };      // the gym after class

export function add(K) {
  const { TL, cam } = K, C = K.camera;
  const streak = (g, a, b, px, color = '255,90,70') => { const p = K.px(a), q = K.px(b); if (p[2] > 1 || q[2] > 1) return; const gr = g.createLinearGradient(p[0], p[1], q[0], q[1]); gr.addColorStop(0, `rgba(${color},0)`); gr.addColorStop(1, `rgba(${color},0.75)`); g.save(); g.strokeStyle = gr; g.lineWidth = px; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.restore(); };
  const ha = (g, c, k) => { if (k <= 0.05) return; const r = srand(8); for (let i = 0; i < 16; i++) { const t0 = r(), x = rr(r, 0.06, 0.94) * W, y = rr(r, 0.1, 0.9) * H, s = rr(r, 60, 150), rot = rr(r, -0.3, 0.3), word = r() < 0.5 ? 'HA' : 'HA!', u = (c.lt * 1.4 + t0) % 1; if (u < 0.6) HUD.label(g, word, x, y - 30 * u, s, { rot, alpha: k * (1 - u / 0.6), color: '#FFE08A', pop: u / 0.1 }); } };
  // ---- drawn insert (Miko style): Brick mid-throw drawn on blue paper; the eye, its 0.25 s and the half second it leaves ----------
  let ball = null;
  const throwInsert = c => {
    const t0 = K.time('l041', 'your') - 0.05, t = c.t - t0, SK = K.SK, sd = SK.boil(c.f), sub = SK.sub;
    K.in(c, 'studio'); K.set.look('#BCD9F0', [0.6, 0.65, 0.55]);
    const br = K.brick.at(0, 0, 28).face('strain'); br.pose(A.throwBall(br.d, 0.4 + 0.08 * clamp(t / 1.8)));
    if (!ball) ball = K.part(new K.THREE.SphereGeometry(0.115, 28, 18), K.toonMat({ color: '#D9362F', rim: 0.15 }), { outline: { w: 0.008, min: 1.5, max: 4 } });
    if (ball.parent !== K.set.extras) K.set.extras.add(ball); ball.visible = true;
    ball.position.copy(br.fig.handR.localToWorld(V(0.0, 0.1, 0.09)));      // in the palm: fingers +y, palm +z
    cam(c, [0.55, 1.0, 3.05], [0.95, 1.28, 0], 36, { push: 0.04, hand: 0.15 });
    return K.out(c, K.drawn(c, t0, { line: 0.45, color: 0.4, delay: 0.22, paper: [0.82, 0.9, 0.97] }), g => {
      SK.eye(g, 1290, 300, 105, sub(t, 0.2, 0.62), sd);
      SK.bigNum(g, '0.25 s', 1590, 300, { size: 150, prog: sub(t, 0.5, 0.66), seed: sd });
      SK.write(g, 'just to notice', 1470, 440, { size: 70, prog: sub(t, 0.6, 0.95), seed: sd });
      const bx = 1000, by = 640, bw = 820, bh = 100, n = K.time('l041', 'half#2') - t0;      // the half second, from 'half (of that)' on
      SK.bar(g, bx, by, bw / 2, bh, 1, '#7F93C9', sub(t, n - 0.25, n + 0.1), sd);
      SK.bar(g, bx + bw / 2, by, bw / 2, bh, 1, SK.ORANGE, sub(t, n + 0.05, n + 0.4), sd + 4);
      SK.write(g, 'EYES NOTICE', bx + bw / 4, by + bh / 2, { size: 56, font: 'Marker', weight: 400, prog: sub(t, n - 0.05, n + 0.25), seed: sd });
      SK.write(g, 'TIME TO MOVE', bx + bw * 0.75, by + bh / 2, { size: 56, font: 'Marker', weight: 400, prog: sub(t, n + 0.25, n + 0.5), seed: sd });
      [['0', 0], ['0.25', 0.5], ['0.50 s', 1]].forEach(([s, k], i) => SK.write(g, s, bx + bw * k, by + bh + 50, { size: 54, prog: sub(t, n - 0.1 + i * 0.15, n + 0.1 + i * 0.15), seed: sd + i }));
      SK.arrow(g, [1250, 400], [bx + 150, by - 18], { prog: sub(t, n - 0.3, n), bend: 0.25, seed: sd });
      const k = clamp((t - n) / 0.55);      // the ball along the half second
      if (t > n) { g.save(); g.fillStyle = '#D9362F'; g.strokeStyle = SK.INK; g.lineWidth = 7; g.beginPath(); g.arc(bx + bw * k, by - 46, 34, 0, TAU); g.fill(); g.stroke(); g.restore(); }
    });
  };
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };

  // ================================================== the gym at dodgeball ========================================================
  const BOARD = ['dodge', (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD23A'; g.font = '170px Pixel'; g.fillText('DODGEBALL', w / 2, 190); g.fillStyle = '#E8EEF8'; g.font = '62px Bebas'; g.fillText('P.E.  ·  LAST ONE STANDING WINS', w / 2, 390); }];
  const gymIn = (c, fill = 'class') => K.in(c, 'gym', { fill, board: BOARD });
  const brick = (face = 'strain') => K.brick.at(BX, 0, 90).face(face);
  const theo = (face = 'deadpan') => K.theo.at(TX, 0, -90).face(face);
  const put = (gym, i, x, y, z) => { const b = gym.balls[i]; b.visible = true; b.position.set(x, y, z); return b; };
  const REL = V(BX + 0.55, 1.85, 0.15);      // where the ball leaves his hand
  // the ball s seconds after it left his hand for `aim` (it goes on past it)
  const fly = (aim, s) => { const d = aim.clone().sub(REL), u = s * VB / d.length(); return REL.clone().addScaledVector(d, u).add(V(0, u > 0 && u < 1 ? 1.2 * u * (1 - u) : 0, 0)); };
  // one throw: Brick's arm, and ball i in his hand or on its way. Returns [now, a moment ago] once it flies
  const thrown = (gym, i, br, aim, s) => {
    br.pose(A.throwBall(br.d, clamp((s + 0.39) / 0.7)));
    if (s < 0) { const h = br.w('wrR'); put(gym, i, h.x + 0.06, h.y + 0.1, h.z); return null; }
    const p = fly(aim, s); put(gym, i, p.x, p.y, p.z); return [p, fly(aim, s - 0.018)];
  };
  // Brick waiting: a ball going up and down over his left hand
  const toss = (gym, br, t) => {
    const sh = A.dimsOf(br.d).shY; br.pose({ ...A.stand(br.d, { lean: -2 }), handL: [0.36, sh - 0.34, 0.3], elbowL: [1, -0.7, -0.2], fingersL: [0, 0.1, 1], palmL: [0, 1, 0], curlL: 0.3, handR: [-0.3, br.d.hipH + 0.04, 0.04], elbowR: [-1, 0, -0.7], curlR: 0.9, head: [-4, 0, 0] });
    const h = br.w('wrL'); put(gym, 15, h.x + 0.09, h.y + 0.15 + 0.4 * Math.abs(Math.sin(t * 4.4)), h.z);      // in his off hand: the low camera on his right sees his face
  };
  // fourteen in a row, lt seconds after the first left his hand: the balls, Theo leaning out of the way of the nearest, Brick's arm
  const volley = (gym, th, lt, br = null) => {
    const out = []; let best = 0, lean = A.pockets(th.d), n = 0;
    PASS.forEach(([z, y], i) => {
      const t0 = i * GAP, x = BX + SPEED * (lt - t0), b = gym.balls[i]; b.visible = x > BX && x < 18; b.position.set(x, y + 0.1 * Math.sin(i * 1.7) - 0.0009 * (x - TX) ** 2, z);
      if (b.visible) out.push([b.position.clone(), V(x - SPEED * 0.03, b.position.y, z)]); if (x > TX + 0.2) n++;
      const w = Math.exp(-(((lt - t0 - (TX - BX) / SPEED) / 0.1) ** 2)); if (w > best) { best = w; lean = y > 1.75 ? A.dodge(th.d, { duck: 0.55 }) : A.dodge(th.d, { dir: -Math.sign(z) * 0.9 }); }
    });
    th.pose(mixPose(A.pockets(th.d), lean, smooth(best)));
    if (br) br.pose(A.throwBall(br.d, 0.3 + 0.7 * ((((lt + 0.06) / GAP) % 1) + 1) % 1));
    return { out, n };
  };
  // the same fourteen, stopped in the air between them
  const frozen = (gym, th, br) => {
    PASS.forEach(([z, y], i) => put(gym, i, BX + 1.3 + i * 0.74, y + 0.08 * Math.sin(i * 1.7), z * 1.5));
    th.pose(A.dodge(th.d, { dir: -0.9 })); br.pose(A.throwBall(br.d, 0.62));
  };
  const count = (g, n, x = 250, y = 330) => { HUD.label(g, String(n), x, y, 330, { color: HUD.ORANGE }); HUD.label(g, 'IN A ROW', x, y + 190, 84); };

  // ---- 039 "Tuesday. Gym. Dodgeball." -------------------------------------------------------------------------------------------
  TL.line('l039',
    c => {      // the next day
      const gym = gymIn(c), br = brick('grin'); toss(gym, br, c.t); const th = theo('sleepy'); th.pose(A.pockets(th.d));
      cam(c, [0.5, 5.2, 12.6], [-1.5, 0.9, 0], 40, { push: 0.05, hand: 0.2 });
      return K.out(c, {}, g => HUD.title(g, 'TUESDAY', c.lt - 0.04, { y: H * 0.5, size: 300 }));
    }, 'gym',
    c => {      // six balls on the centre line, and who waits behind them
      const gym = gymIn(c), br = brick('grin'); toss(gym, br, c.t); for (let i = 0; i < 6; i++) put(gym, i, 0, 0.11, 1.3 - i * 0.52);
      cam(c, [3.3, 0.17, 0], [BX, 1.0, 0], 34, { push: 0.1, hand: 0.3 });
      return K.out(c, { focus: 3.2, blur: 4, range: 1.2 });
    }, 'dodgeball',
    c => {      // and the first one comes
      const gym = gymIn(c), br = brick('strain'), eye = V(TX - 0.35, 1.55, 0), s = c.lt - 0.24, d = eye.clone().sub(REL).length() / VB; thrown(gym, 0, br, eye, Math.min(s, d - 0.012));
      cam(c, [eye.x, eye.y, eye.z], [BX, 1.42, 0.1], 16, { hand: 0.3 });
      return K.out(c, {}, g => { HUD.flash(g, clamp((s - d + 0.05) / 0.05)); HUD.bigWord(g, 'DODGEBALL', W / 2, H * 0.8, c.lt - 0.03, { size: 220, star: false, f: c.f }); });
    });

  // ---- 040 "You've met Brick. Varsity left guard. He throws like the ball owes him money." --------------------------------------
  const money = (g, x, y, h) => { if (h < 0) return; const r = srand(77); for (let i = 0; i < 6; i++) { const a = rr(r, -1.9, -0.25), v = rr(r, 420, 760), px0 = x + Math.cos(a) * v * h, py0 = y + Math.sin(a) * v * h + 900 * h * h; HUD.label(g, '$', px0, py0, rr(r, 70, 110), { color: '#FFD23A', rot: rr(r, -0.5, 0.5) + h * rr(r, -4, 4), alpha: 1 - clamp((h - 0.6) / 0.3) }); } };
  TL.line('l040',
    c => {      // Brick
      const gym = gymIn(c), br = brick('grin'); toss(gym, br, c.t);
      const hd = br.w('headC'); cam(c, [BX + 1.55, 0.95, 1.35], [hd.x, hd.y - 0.2, hd.z], 30, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.7 }, g => HUD.nameCard(g, 'BRICK', 'SENIOR  ·  SIX FOOT FOUR', c.lt - c.word('brick') + 0.06));
    }, 'varsity',
    c => {      // what he does on Fridays
      gymIn(c); const br = brick('strain'); br.pose(A.lineStance(br.d, { drive: smooth(clamp((c.lt - 0.55) / 0.5)), ph: c.lt * 2.2 }));
      cam(c, [BX + 2.7, 0.5, 0.95], [BX + 0.2, 0.9, 0], 34, { push: 0.12, shake: 0.012, hand: 0.4 });
      return K.out(c, {}, g => HUD.stats(g, ['BRICK', 'VARSITY'], [['POSITION', 'LEFT GUARD', 0.8], ['BENCH', '315 LB', 0.95], ['MERCY', '0', 0.02]], c.lt - 0.05, { x: 1120, y: 230 }));
    }, 'he',
    c => {      // the throw
      const gym = gymIn(c), br = brick('strain'), s = c.lt - 0.72, o = thrown(gym, 0, br, V(18.7, 1.62, 0.05), s);
      cam(c, [BX + 2.3, 1.3, 3.1], [BX + 0.4, 1.45, 0], 36, { push: 0.06, shake: 0.03, decay: 7, from: 0.72, hand: 0.4 });
      return K.out(c, {}, g => { if (o) streak(g, o[1], o[0], 70); const p = K.px(REL); if (s >= 0 && s < 0.25) HUD.speedLines(g, p[0], p[1], { n: 40, inner: 0.3, reach: 0.6, alpha: 0.7 * (1 - s / 0.25), seed: c.f }); });
    }, 'ball',
    c => {      // where it lands: a hand from Dev's nose
      const gym = gymIn(c), P = V(18.77, 1.56, 1.25), hit = c.lt - 0.2, on = hit > 0, fl = smooth(clamp(hit / 0.1)), dv = K.dev.at(18.45, 0.62, -90).face({ ...K.dev.faces.look, sweat: on ? 1 : 0, wob: on ? 1 : 0, eyeH: on ? 0.165 : 0.125 });
      dv.pose({ ...A.stand(dv.d, { lean: -3 - 3 * fl }), handL: [0.3, 0.98 + 0.2 * fl, 0.06], handR: [-0.3, 0.98 + 0.2 * fl, 0.06], elbowL: [1, -0.5, -0.3], elbowR: [-1, -0.5, -0.3], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [0.2, 1, 0], fingersR: [-0.2, 1, 0], curlL: 0.1, curlR: 0.1, head: [0, 46 * smooth(clamp((hit - 0.32) / 0.25)), 0] });
      const drop = Math.max(0, hit - 0.34), b = put(gym, 0, on ? P.x - 0.7 * drop : P.x + VB * hit, Math.max(0.11, P.y - 4.9 * drop * drop), P.z), q = clamp((hit - 0.05) / 0.3); if (on) b.scale.set(lerp(0.4, 1, q), lerp(1.3, 1, q), lerp(1.3, 1, q));
      cam(c, [16.2, 0.85, 3.5], [18.6, 1.72, 0.72], 30, { push: 0.08, shake: 0.05, decay: 8, from: 0.2, hand: 0.3 });
      return K.out(c, { exposure: 1.22 }, g => { if (!on) { streak(g, V(b.position.x - 1.2, P.y, P.z), b.position, 60); return; } const p = K.px(P); inkBurst(g, p[0], p[1], 70, 70 + 260 * clamp(hit / 0.08), 5, { n: 16, alpha: 1 - clamp((hit - 0.18) / 0.3), color: '#fff', lw: 8 }); money(g, p[0], p[1], hit); });
    });

  // ---- 041 "His throw crosses the gym in half a second. Your eyes need half of that just to notice." -----------------------------
  // the half second, spent: a quarter for the eyes, a quarter for everything else
  const budget = (g, lt) => {
    HUD.backdrop(g, '#3A2440', '#120C18', { dots: false }); const x0 = 260, x1 = W - 260, y = H * 0.52, hgt = 120, mid = (x0 + x1) / 2;
    HUD.label(g, "BRICK'S THROW", W / 2, y - 260, 100, { pop: lt / 0.12 });
    g.fillStyle = HUD.PAPER; g.fillRect(x0 - 8, y - hgt / 2 - 8, x1 - x0 + 16, hgt + 16);
    g.fillStyle = '#8E88A6'; g.fillRect(x0, y - hgt / 2, (mid - x0) * ease.out(clamp(lt / 0.22)), hgt);             // the eyes' half
    g.fillStyle = HUD.ORANGE; g.fillRect(mid, y - hgt / 2, (x1 - mid) * ease.out(clamp((lt - 0.22) / 0.2)), hgt);   // what is left
    g.fillStyle = HUD.PAPER; for (let i = 0; i <= 10; i++) g.fillRect(lerp(x0, x1, i / 10) - 3, y + hgt / 2 + 16, 6, i % 5 ? 20 : 40);
    HUD.label(g, '0', x0, y + hgt / 2 + 110, 64); HUD.label(g, '0.25', mid, y + hgt / 2 + 110, 64); HUD.label(g, '0.50 s', x1, y + hgt / 2 + 110, 64);
    HUD.label(g, 'EYES NOTICE', (x0 + mid) / 2, y + 4, 62, { pop: (lt - 0.1) / 0.12 }); HUD.label(g, 'TIME TO MOVE', (mid + x1) / 2, y + 4, 62, { pop: (lt - 0.34) / 0.12 });
    const bx = lerp(x0, x1, clamp(lt / 0.9)); g.fillStyle = '#D9362F'; g.strokeStyle = HUD.INK; g.lineWidth = 7; g.beginPath(); g.arc(bx, y - hgt / 2 - 62, 44, 0, TAU); g.fill(); g.stroke();      // the ball, on its way along it
  };
  TL.line('l041',
    c => {      // one throw at its real speed, stopped a hand from his face
      const gym = gymIn(c), br = brick('strain'), th = theo('curious'); th.pose(A.stand(th.d, { lean: 1 }));
      const s = c.lt - 0.7, stop = s >= STOP, o = thrown(gym, 0, br, th.w('headC'), Math.min(s, STOP));
      cam(c, [-2, 1.5, 8.3], [-2, 1.3, 0], 50, { push: 0.03, hand: 0.2 });
      return K.out(c, stop ? { sat: 0.6 } : {}, g => { if (o && !stop) streak(g, o[1], o[0], 26); if (s > 0) HUD.label(g, `${(clamp(s / STOP) * 0.5).toFixed(2)} s`, W / 2, H - 150, 170, { color: stop ? HUD.ORANGE : '#FFFFFF' }); });
    }, 'in',
    c => {      // the same instant from the rafters
      const gym = gymIn(c), br = brick('strain'), th = theo('curious'); th.pose(A.stand(th.d, { lean: 1 })); thrown(gym, 0, br, th.w('headC'), STOP);
      cam(c, [-2, 8.9, 2.2], [-2, 0, 0.1], 58, { push: 0.03, hand: 0 });
      return K.out(c, { sat: 0.6 }, g => {
        const a = K.px(REL), b = K.px(gym.balls[0].position), k = ease.out(clamp(c.lt / 0.35));
        g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.setLineDash([26, 18]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); g.stroke(); g.restore();
        HUD.label(g, '0.50 s', (a[0] + b[0]) / 2, a[1] - 120, 190, { color: HUD.ORANGE, pop: (c.lt - 0.1) / 0.12 }); HUD.label(g, '12 m', lerp(a[0], b[0], 0.24), a[1] + 96, 110, { pop: (c.lt - 0.3) / 0.12 });
      });
    }, 'your',
    throwInsert, 'half#2',      // a drawn insert over both: the eye, then the half-second budget (were HUD.eyeInsert and budget())
    throwInsert, 'notice',
    c => {      // which leaves nothing
      const gym = gymIn(c), th = theo('ouch'), hit = c.lt - 0.1, on = hit >= 0, k = smooth(clamp(hit / 0.1));
      th.pose({ ...A.stand(th.d, { lean: -4 - 16 * k }), head: [-26 * k, 0, 0], handL: [0.3 + 0.1 * k, 0.9 + 0.3 * k, 0.1], handR: [-0.3 - 0.1 * k, 0.9 + 0.3 * k, 0.1] });
      const hd = th.w('headC'), away = Math.max(0, hit - 0.06), b = put(gym, 0, on ? hd.x - 0.2 - 0.9 * away : hd.x - 0.2 + VB * hit, hd.y + 0.02 + 1.6 * away, hd.z); if (on && hit < 0.06) b.scale.set(0.55, 1.25, 1.25);
      cam(c, [TX - 1.6, 1.6, 2.3], [TX - 0.1, 1.5, 0], 28, { shake: 0.06, decay: 8, from: 0.1, hand: 0.3 });
      return K.out(c, {}, g => { const p = K.px(hd); if (!on) streak(g, V(b.position.x - 1.2, b.position.y, b.position.z), b.position, 70); if (on && hit < 0.3) HUD.speedLines(g, p[0] - 60, p[1], { n: 44, inner: 0.25, reach: 0.55, alpha: 0.9 * (1 - hit / 0.3), seed: c.f }); if (on) HUD.flash(g, 0.8 * (1 - hit / 0.1)); HUD.bigWord(g, 'BONK', W * 0.3, H * 0.3, hit, { size: 230, f: c.f, rot: -0.12 }); });
    });

  // ---- 042 "Unless you've already seen it." ---------------------------------------------------------------------------------------
  const stars = (g, x, y, t) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * TAU / 4; HUD.burstStar(g, x + Math.cos(a) * 120, y + Math.sin(a) * 34, 26, 1, { points: 5, fill: '#FFD23A', stroke: HUD.INK, lw: 5, inner: 0.45 }); } };
  TL.line('l042',
    c => {      // on the floor, seeing stars
      const gym = gymIn(c), th = K.theo.at(TX + 1.1, 0, -90).face(c.lt > 0.36 ? 'resolve' : 'ouch'), sh = A.dimsOf(th.d).shY - th.d.hipH + 0.105;
      th.pose({ ...A.sitLow(th.d, { seat: 0.02, lean: -6 }), handR: [-0.36, sh + 0.04, 0.2], elbowR: [-1, -0.7, 0], fingersR: [0, 1, 0.1], palmR: [0, 0, 1], curlR: [0.55, 0.5, 0.55, 0.6, 0.65] }); K.hold(th, 'R', { rev: ALL, loads: 11 }, { glow: 0.2 + 0.3 * pulse(c.lt, 0.5, 0.4) });
      put(gym, 0, TX + 2.4 + 0.9 * c.lt, 0.11, 1.0);
      const hd = th.w('headC'); cam(c, [TX - 0.7, 0.55, 1.5], [hd.x, hd.y - 0.12, hd.z - 0.12], 34, { push: 0.08, hand: 0.4 });
      const q = K.px(hd), tk = K.px(th.w('wrR'));
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => { if (c.lt < 0.5) stars(g, q[0], q[1] - 150, c.t); }, { loadOut: 0.24, loadAt: [tk[0], tk[1] - 60] });
    }, 'already',
    c => {      // the same throw; this time he knows the way it comes
      const gym = gymIn(c), br = brick('strain'), th = theo('resolve'); th.pose(A.pockets(th.d));
      const aim = th.w('headC').clone(); thrown(gym, 0, br, aim, c.lt - 1.3);
      cam(c, [-2, 1.5, 8.3], [-2, 1.3, 0], 50, { push: 0.03, hand: 0.2 });
      return K.out(c, {}, g => {
        const n = 12, k = clamp((c.lt - 0.2) / 0.4); g.save(); g.fillStyle = `rgba(14,10,30,${0.42 * clamp(c.lt / 0.25)})`; g.fillRect(0, 0, W, H);      // the gym dims: what he sees is the way it comes
        for (let i = 1; i <= Math.floor(n * k); i++) { const w = fly(aim, 0.5 * i / n), p = K.px(w); g.globalAlpha = 0.5 + 0.5 * i / n; g.fillStyle = 'rgba(255,96,72,0.85)'; g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.beginPath(); g.arc(p[0], p[1], 34, 0, TAU); g.fill(); g.stroke(); }
        g.restore(); HUD.label(g, 'SEEN IT', W / 2, H - 150, 170, { color: HUD.ORANGE, pop: (c.lt - 0.5) / 0.12 }); HUD.loads(g, 12, { k: (c.lt - 0.25) / 0.25 });
      }, { loadIn: 0.24, loadAt: [W * 0.72, H * 0.42] });
    });

  // ---- 043 "Load. Lean left." -----------------------------------------------------------------------------------------------------
  TL.line('l043', c => {
    const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'), o = thrown(gym, 0, br, V(TX, 1.58, -0.02), c.lt - 0.45);
    const k = smooth(clamp((c.lt - 0.66) / 0.2)) * (1 - smooth(clamp((c.lt - 1.2) / 0.3)));
    th.pose(mixPose(A.pockets(th.d), A.dodge(th.d, { dir: 0.95 }), k)); th.raw.headMat.color.setScalar(0.35);
    cam(c, [TX + 1.7, 1.62, 0.24], [BX, 1.36, -0.1], 34, { hand: 0.4, shake: 0.03, decay: 9, from: 0.95 });
    return K.out(c, {}, g => { if (o) streak(g, o[1], o[0], 40); HUD.loads(g, 16); }, { loadIn: 0.22, loadAt: [W * 0.4, H * 0.45] });
  });

  // ---- 044 "Load. Duck." ----------------------------------------------------------------------------------------------------------
  TL.line('l044', c => {
    const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'), o = thrown(gym, 0, br, V(TX, 1.62, 0), c.lt - 0.28);
    const k = smooth(clamp((c.lt - 0.56) / 0.16)) * (1 - smooth(clamp((c.lt - 1.0) / 0.25)));
    th.pose(mixPose(A.pockets(th.d), A.dodge(th.d, { duck: 0.62 }), k));
    cam(c, [TX - 0.7, 1.25, 3.5], [TX - 0.25, 1.15, 0], 32, { hand: 0.4 });
    return K.out(c, {}, g => { if (o) streak(g, o[1], o[0], 34); HUD.loads(g, 21); }, { loadIn: 0.2, loadAt: [W * 0.55, H * 0.45], set: { crowd: { look: th.w('headC'), cheer: 0.2 } } });
  });

  // ---- 045 "Load. Don't even look." -----------------------------------------------------------------------------------------------
  TL.line('l045', c => {
    const gym = gymIn(c), br = brick('strain'), th = theo({ ...TF.deadpan, lid: 0.5 }), sh = A.dimsOf(th.d).shY, o = thrown(gym, 0, br, V(TX, 1.63, -0.2), c.lt - 0.6);
    const k = smooth(clamp((c.lt - 0.9) / 0.15)) * (1 - smooth(clamp((c.lt - 1.3) / 0.3))), P = A.pockets(th.d);
    const nails = { ...P, handL: [0.14, sh - 0.06, 0.3], elbowL: [1, -0.7, 0], fingersL: [-0.2, 1, 0], palmL: [0, 0, -1], curlL: [0.2, 0.5, 0.55, 0.6, 0.65], head: [8, 18, 0], chest: [(P.chest || [0])[0], 0, 0] };
    th.pose(mixPose(nails, { ...nails, head: [10, 20, 14], chest: [nails.chest[0], 0, 8] }, k)); th.opts.blink = 0;
    cam(c, [TX - 1.5, 1.52, 1.35], [TX, 1.5, 0], 26, { push: 0.06, hand: 0.4 });
    return K.out(c, { focus: 2.0, blur: 4, range: 0.5 }, g => { if (o) streak(g, o[1], o[0], 50); HUD.loads(g, 27); }, { loadIn: 0.2, loadAt: [W * 0.5, H * 0.45] });
  });

  // ---- 046 "From Brick's side, you just dodged fourteen in a row with your hands in your pockets." -------------------------------
  TL.line('l046',
    c => {      // from where Brick stands
      const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'), o = thrown(gym, 0, br, V(TX, 1.5, 0.25), c.lt - 0.42);
      th.pose(mixPose(A.pockets(th.d), A.dodge(th.d, { dir: -0.9 }), smooth(clamp((c.lt - 0.75) / 0.14))));
      cam(c, [BX - 2.6, 1.72, -0.95], [TX, 1.15, 0], 18, { hand: 0.5 });
      return K.out(c, { focus: 14, blur: 3, range: 8 }, g => { if (o) streak(g, o[1], o[0], 30); });
    }, 'you',
    c => {      // fourteen in a row
      const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'), { out, n } = volley(gym, th, 0.62 + c.lt, br);
      cam(c, [0.2, 1.15, 3.6], [TX - 0.4, 1.05, 0], 32, { push: 0.08 });
      return K.out(c, {}, g => { out.forEach(([a, b]) => streak(g, b, a, 34)); count(g, n); }, { set: { crowd: { look: th.w('headC'), cheer: 0.3 } } });
    }, 'fourteen',
    c => {
      const gym = gymIn(c), th = theo({ ...TF.deadpan, lid: 0.1 }), { out, n } = volley(gym, th, 1.56 + c.lt); th.opts.blink = 0;
      const hd = th.w('headC'); cam(c, [TX - 1.25, hd.y + 0.02, 0.5], [TX, hd.y + 0.02, 0], 17, { hand: 0.3 });
      return K.out(c, { focus: 1.3, blur: 5, range: 0.2 }, g => { out.forEach(([a, b]) => streak(g, b, a, 150)); count(g, n, 270, 330); });
    }, 'with',
    c => {      // hands in his pockets; then the face that goes with them
      const gym = gymIn(c), rise = smooth(clamp((c.lt - 0.55) / 0.45)), yawn = smooth(clamp((c.lt - 0.85) / 0.3)), th = theo(lerpE(TF.deadpan, TF.yawn, yawn)); th.opts.blink = 0;
      th.pose({ ...A.pockets(th.d), head: [-10 * yawn, 0, 0] });
      const b = c.lt - 0.18, fl = b > -0.3 && b < 0.4; if (fl) put(gym, 0, TX + SPEED * b, 1.02, -0.3);
      const hp = th.w('hip'), hd = th.w('headC'); cam(c, [TX - 1.3, lerp(hp.y + 0.06, hd.y - 0.02, rise), 1.0], [TX, lerp(hp.y + 0.02, hd.y - 0.02, rise), 0], 24, { hand: 0.4 });
      return K.out(c, { focus: 1.64, blur: 4, range: 0.4 }, g => { if (fl) streak(g, V(TX + SPEED * (b - 0.03), 1.02, -0.3), V(TX + SPEED * b, 1.02, -0.3), 60); count(g, b > 0.02 ? 14 : 13, 270, 330); });
    });

  // ---- 047 "The whole gym is laughing. Not at you." ------------------------------------------------------------------------------
  TL.line('l047',
    c => {      // the bleachers
      gymIn(c);
      cam(c, [1.5, 1.7, -3.4], [-0.5, 2.0, -10.5], 38, { push: 0.06, hand: 0.5, drift: [1.4, 0, 0] });
      return K.out(c, {}, g => ha(g, c, 1), { set: { crowd: { laugh: 1, face: 'laugh', look: V(BX, 1.6, 0), lookK: 0.6 } } });
    }, 'not',
    c => {      // Brick, out of balls and out of breath
      gymIn(c); const br = brick({ ...K.brick.faces.strain, sweat: 1 }), pant = Math.sin(c.t * 9);
      br.pose({ ...A.stand(br.d, { lean: 0 }), hip: [0, br.d.hipH - 0.13, -0.1], chest: [42 + 3 * pant, 0, 0], head: [-30, 0, 0], handL: [0.19, 0.62, 0.2], handR: [-0.19, 0.62, 0.2], elbowL: [1, 0.2, -0.3], elbowR: [-1, 0.2, -0.3], curlL: 0.5, curlR: 0.5, kneeL: [0.3, 0, 1], kneeR: [-0.3, 0, 1] });
      const hd = br.w('headC'); cam(c, [BX + 1.7, 0.85, 2.2], [hd.x - 0.1, hd.y - 0.25, hd.z], 32, { push: 0.07, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => ha(g, c, 0.5), { set: { crowd: { laugh: 1, face: 'laugh', look: hd, lookK: 0.8 } } });
    });

  // ---- 048 "Level two: Untouchable." ----------------------------------------------------------------------------------------------
  TL.line('l048',
    c => K.flat(c, '#15101C', g => {      // the second line
      HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
      g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 - 215 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 2, fresh: clamp((c.lt - 0.06) / 0.42), loads: 38, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), 'two',
    c => {      // level two: he walks off, they stay on their feet
      gymIn(c); const z = 0.3 + 1.0 * c.lt, th = K.theo.at(TX, z, 8).face('smirk'); th.pose({ ...A.walk(th.d, ((z / 1.08) % 1 + 1) % 1, { stride: 0.25, swing: 0.08, lean: 3 }), ...pk(th.d) });
      const hd = th.w('headC'); cam(c, [TX + 0.35, 1.15, z + 2.9 - 0.2 * c.lt], [hd.x, hd.y - 0.2, hd.z], 34, { hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 3, range: 1.2 }, g => HUD.levelUp(g, 2, 'UNTOUCHABLE', c.lt - 0.02, { at: c.word('untouchable') - 0.03, y: H * 0.8 }), { set: { crowd: { cheer: 0.8, face: 'cheer', look: hd } } });
    });

  // ---- 049 "Remember the fourteen dodgeballs." -----------------------------------------------------------------------------------
  TL.line('l049',
    c => {      // stop it there
      const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'); frozen(gym, th, br);
      cam(c, [-2, 1.45, 8.3], [-2, 1.3, 0], 50, { push: 0.04, hand: 0 });
      return K.out(c, { sat: 0.5, vig: 0.42 }, g => HUD.label(g, 'REMEMBER THIS', W / 2, H - 160, 170, { pop: (c.lt - 0.08) / 0.14 }), { time: FROZEN, set: { crowd: { freeze: FROZEN } } });
    }, 'fourteen',
    c => {      // fourteen of them, hanging where they were
      const gym = gymIn(c), br = brick('strain'), th = theo('deadpan'); frozen(gym, th, br);
      cam(c, [BX + 2.2, 1.62, 1.9], [BX + 5.5, 1.4, 0], 34, { to: [[TX - 3.4, 1.55, 1.5], [TX, 1.42, 0]], lin: true, hand: 0 });
      return K.out(c, { sat: 0.5, vig: 0.42 }, g => gym.balls.slice(0, 14).forEach((b, i) => { const p = K.px(b.position), q = K.px(b.position.clone().add(V(0, 0.11, 0))); if (p[2] < 1 && p[0] > -100 && p[0] < W + 100) HUD.label(g, String(i + 1), p[0], p[1] - Math.abs(q[1] - p[1]) - 44, 64, { color: '#FFD23A' }); }), { time: FROZEN, set: { crowd: { freeze: FROZEN } } });
    });

  // ---- 050 "Because you do the one thing you can't take back. You save." ---------------------------------------------------------
  // the gym after class: nobody, and fourteen balls where they stopped
  const after = c => { const gym = gymIn(c, 'empty'), r = srand(14); for (let i = 0; i < 14; i++) put(gym, i, rr(r, 5.2, 16), 0.11, rr(r, -5.5, 5.5)); return gym; };
  // the one slot and what is in it: a card of the ticket's paper
  const slot = (g, lt) => {
    HUD.backdrop(g, '#3A2440', '#120C18', { dots: false }); const k = ease.out(clamp(lt / 0.22)), w = 1180, h = 500, x = -w / 2 + 60, y = -h / 2;
    g.save(); g.translate(W / 2, H / 2 + (1 - k) * 700); g.rotate(-0.025);
    g.fillStyle = 'rgba(20,12,30,0.45)'; g.fillRect(-w / 2 + 16, y + 22, w, h); g.fillStyle = HUD.PAPER; g.fillRect(-w / 2, y, w, h);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = HUD.INK; g.font = '54px Elite'; g.fillText('SAVE SLOT', x, y + 82); g.textAlign = 'right'; g.fillStyle = HUD.ORANGE; g.font = '96px Anton'; g.fillText('1 / 1', w / 2 - 60, y + 86);
    g.strokeStyle = 'rgba(27,21,36,0.5)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(x - 10, y + 152); g.lineTo(w / 2 - 50, y + 152); g.stroke(); g.setLineDash([]);
    g.textAlign = 'left'; g.fillStyle = HUD.INK; g.font = '76px Elite'; g.fillText('MONDAY  ·  5TH PERIOD', x, y + 244); g.fillStyle = 'rgba(27,21,36,0.75)'; g.font = '700 62px Caveat'; g.fillText('at the classroom door, before the quiz', x, y + 324);
    const wk = clamp((lt - 0.55) / 0.15); if (wk > 0) { g.globalAlpha = wk; g.fillStyle = '#D9362F'; g.font = '64px Bebas'; g.fillText('A NEW SAVE ERASES THIS ONE.  NO UNDO.', x, y + 424); g.globalAlpha = 1; }
    g.restore();
  };
  TL.line('l050',
    c => {      // after class, alone with it
      after(c); const th = K.theo.at(TX + 3, 0, -90).face('proud'); K.readTicket({ rev: ALL, loads: 38 }, { headPitch: 24, glow: 0.4 });
      const hd = th.w('headC'); cam(c, [TX + 1.3, 1.05, 1.15], [hd.x - 0.1, hd.y - 0.2, hd.z], 32, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6, ...LATE });
    }, 'you#2',
    c => K.flat(c, '#15101C', g => slot(g, c.lt)), 'you#3',
    c => {      // save
      after(c); const sv = c.word('save'), th = K.theo.at(TX + 3, 0, -90).face(c.lt > sv + 0.02 && c.lt < sv + 0.34 ? 'say' : 'proud');
      th.pose({ ...A.holdUp(th.d, 'R', { h: 0.5, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, -10, 0], chest: [-2, -5, 0] }); K.hold(th, 'R', { rev: ALL, loads: 38 }, { glow: 0.25 + 0.3 * pulse(c.lt, sv, 0.4) });      // the far hand: the camera rises on his left
      const hd = th.w('headC'); cam(c, [TX + 0.9, 1.3, 1.5], [hd.x, hd.y - 0.1, hd.z], 30, { to: [[TX - 1.5, 3.4, 5.5], [TX + 3.4, 0.6, 0]], ease: u => smooth(clamp((u * c.dur - sv - 0.25) / 0.5)), hand: 0.3 });
      return K.out(c, LATE, g => { HUD.save(g, C, V(TX + 3, 0.02, 0), c.lt - sv - 0.04, { speed: 10, life: 1.5 }); HUD.stamp(g, 'OLD SAVE ERASED', W * 0.5, H * 0.84, clamp((c.lt - sv - 0.75) / 0.09), { size: 110, rot: -0.04 }); });
    });

  // ---- sound --------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l039', { at: -0.05 }, 'music', { id: 'pep', to: T('l041', 0) + 1.1 + 2.6 });      // the band lands on the frame where the ball stops
  s('l039', 0, 'air', { to: T('l051', 0) }); s('l039', 0, 'whoosh'); s('l039', 0, 'murmur', { to: T('l041', 'notice'), gain: 0.5 }); s('l039', 'gym', 'squeak'); s('l039', 'gym', 'ref', { dt: 0.2 }); s('l039', 'dodgeball', 'whoosh', { dt: 0.13 }); s('l039', 'dodgeball', 'bonk', { dt: 0.6 });
  s('l040', 'brick', 'click'); s('l040', 'varsity', 'thud'); s('l040', 'he', 'whoosh', { dt: 0.7 }); s('l040', 'ball', 'boom', { dt: 0.2, gain: 0.7 }); s('l040', 'ball', 'slap', { dt: 0.2 }); s('l040', 'ball', 'gasp', { dt: 0.42 }); s('l040', 'ball', 'chime', { dt: 0.32, gain: 0.5 });
  s('l041', 0, 'whoosh', { dt: 0.62 }); s('l041', 'your', 'scribble', { dur: 0.7, dt: -0.05 }); s('l041', 'half#2', 'scribble', { dur: 0.5 });      // the drawn insert s('l041', 0, 'freeze', { dt: 1.1 }); s('l041', 'in', 'blip', { dt: 0.1 }); s('l041', 'your', 'tick', { gain: 1.6 }); s('l041', 'your', 'blip', { dt: 0.2 }); s('l041', 'half#2', 'blip'); s('l041', 'half#2', 'blip', { dt: 0.3 }); s('l041', 'notice', 'bonk', { dt: 0.1 }); s('l041', 'notice', 'impact', { dt: 0.1, gain: 0.35 });
  s('l042', 0, 'squeak'); s('l042', 0, 'load', { dt: 0.62 }); s('l042', 'already', 'blip', { dt: 0.25 }); s('l042', 'already', 'music', { id: 'pizz', to: T('l047', 'not') + 0.3 });
  s('l043', 0, 'load', { gain: 0.7 }); s('l043', 0, 'whoosh', { dt: 0.85 }); s('l044', 0, 'load', { gain: 0.7 }); s('l044', 0, 'whoosh', { dt: 0.68 }); s('l044', 'duck', 'squeak'); s('l045', 0, 'load', { gain: 0.7 }); s('l045', 0, 'whoosh', { dt: 0.98 });
  s('l046', 0, 'whoosh', { dt: 0.75 }); for (let i = 0; i < 14; i++) { s('l046', 'you', 'whoosh', { dt: 0.086 + i * GAP - 0.05, gain: 0.5, dur: 0.25 }); s('l046', 'you', 'tick', { dt: 0.1 + i * GAP - 0.05, gain: 1.5 }); }
  s('l046', 'you', 'murmur', { to: T('l047', 0), gain: 0.8 }); s('l046', 'with', 'whoosh', { dt: 0.18, gain: 0.6 });
  s('l047', 0, 'laughs', { to: T('l048', 0) + 0.2 });
  for (let i = 0; i < 11; i++) s('l048', 0, 'key', { dt: 0.06 + i * 0.038, v: i % 4 }); s('l048', 'two', 'levelup', { gain: 0.7 }); s('l048', 'two', 'cheer', { to: T('l049', 0) - 0.05, gain: 0.45 }); s('l048', 'untouchable', 'impact', { gain: 0.4 });
  s('l048', 0, 'music', { id: 'hook', to: T('l049', 0) - 0.05 });
  s('l049', 0, 'freeze'); s('l049', 0, 'dark', { to: T('l050', 'you#3') }); s('l049', 0, 'music', { id: 'mystery', to: T('l051', 0) - 0.2 });
  s('l050', 0, 'hum7', { dt: 0.2, gain: 0.5 }); s('l050', 'you#2', 'paper'); s('l050', 'you#2', 'click', { dt: 0.55 }); s('l050', 'save', 'save'); s('l050', 'save', 'boom', { dt: 0.75, gain: 0.4 });
}
