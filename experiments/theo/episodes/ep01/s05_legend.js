// V · Level 4: Legend (lines 057-071): Thursday's pep rally. The football team's count, the principal's ball, and a
// half-court shot with a blindfold on: two hundred and six of them, of which the gym sees one.
import { glint } from '../../engine/overlay.js';
import { V, A, P, HUD, W, H, TAU, GYM, clamp, lerp, smooth, ease, pulse, mixPose, srand, rr } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
const RIM = V(GYM.hoopX - 0.18, GYM.rimY, 0), REL = V(0.32, 2.12, 0), FLY = 1.25, VY = (RIM.y - REL.y + 4.9 * FLY * FLY) / FLY;
// the shot that goes in (the cold open's), by seconds since it left his hands
const arc = t => (t <= 0 ? null : t < FLY ? V(lerp(REL.x, RIM.x, t / FLY), REL.y + VY * t - 4.9 * t * t, 0) : V(RIM.x + 0.02, RIM.y - 0.1 - 5.5 * (t - FLY) - 4.9 * (t - FLY) ** 2 * 0.5, 0));
// one that does not: to `end` in T seconds, and off it with the velocity v
const path = (end, T, v) => { const vy = (end.y - REL.y + 4.9 * T * T) / T; const p = t => { if (t <= 0) return null; if (t < T) return V(lerp(REL.x, end.x, t / T), REL.y + vy * t - 4.9 * t * t, lerp(REL.z, end.z, t / T)); const s = t - T; return V(end.x + v.x * s, Math.max(0.12, end.y + v.y * s - 4.9 * s * s), end.z + v.z * s); }; return { p, T }; };
const MISS = [path(V(8.7, 0.12, 0.9), 1.05, V(3.0, 2.7, 0.3)), path(V(RIM.x - 0.25, RIM.y + 0.03, 0.04), 1.22, V(-2.3, 2.9, 1.4)), path(V(10.4, 0.12, -2.2), 1.1, V(3.4, 2.4, -0.8)), path(V(12.74, 3.7, 0.3), 1.2, V(-3.2, 1.2, 0.9)),
  path(V(11.0, 0.12, 1.9), 1.12, V(3.2, 2.5, 0.6)), path(V(RIM.x + 0.2, RIM.y + 0.04, -0.2), 1.24, V(1.0, 2.6, -1.8)), path(V(9.6, 0.12, -0.6), 1.08, V(3.1, 2.6, -0.2))];
// where each of the 205 misses crossed the height of the rim: metres past it, metres to the side, seconds of flight. They close in
const R0 = srand(206), ERR = [];
for (let i = 0; i < 205; i++) { const sp = 0.16 + 3.6 * (1 - i / 205) ** 1.7; ERR.push([rr(R0, -1, 1) * sp * 1.25, rr(R0, -1, 1) * sp * 0.55, rr(R0, 1.14, 1.36)]); }
const LINE = [-1.65, -0.55, 0.55, 1.65], NAMES = ['m1', 'brick', 'm2', 'm3'], QB = [0, -1.5];      // the linemen along the half-way line (Brick is the second) and their quarterback

export function add(K) {
  const { TL, cam } = K, C = K.camera;
  const board = (key, big, small, color = '#FFD23A') => [key, (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = '138px Pixel'; g.fillText(big, w / 2, 190); g.fillStyle = '#E8EEF8'; g.font = '62px Bebas'; g.fillText(small, w / 2, 390); }];
  const BOARD = board('rally', 'PEP RALLY', 'HARBOR HILL HIGH  ·  GO GULLS');
  const BOARD0 = ['chall', (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#E8EEF8'; g.font = '84px Bebas'; g.fillText('HALF-COURT CHALLENGE', w / 2, 92);
    g.font = '220px Pixel'; g.fillStyle = '#FF5A3A'; g.fillText('0', w * 0.27, 280); g.fillStyle = '#FFD23A'; g.fillText('31', w * 0.73, 280); g.fillStyle = '#E8EEF8'; g.font = '60px Bebas'; g.fillText('MADE', w * 0.27, 440); g.fillText('YEARS RUNNING', w * 0.73, 440); }];
  const gymIn = (c, b = BOARD) => K.in(c, 'gym', { fill: 'rally', board: b });
  const crowd = (o = {}, confetti = 0.25) => ({ crowd: { cheer: 0.45, face: 'cheer', ...o }, confetti });
  const hush = (look, face = 'idle') => ({ crowd: { cheer: 0, face, look }, confetti: 0 });
  const pk = d => { const p = A.pockets(d); return { handL: p.handL, handR: p.handR, elbowL: [0.45, -0.1, -1], elbowR: [-0.45, -0.1, -1], curlL: p.curlL, curlR: p.curlR }; };
  const tries = (g, n, t = 1) => HUD.nameCard(g, `ATTEMPT ${n}`, null, t, { x: 80, y: 64, size: 88 });
  const cross = (g, q, s = 16, color = '#FF6A55', lw = 7) => { g.save(); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] - s, q[1] - s); g.lineTo(q[0] + s, q[1] + s); g.moveTo(q[0] + s, q[1] - s); g.lineTo(q[0] - s, q[1] + s); g.stroke(); g.restore(); };
  // the team: pose(d, i) for each lineman; z(i): how far he has come off the line
  const team = (pose, { z = () => 0, faces = {} } = {}) => NAMES.map((n, i) => { const a = K[n].at(LINE[i], z(i), 0).face(faces[n] || faces.all || 'blank'); a.pose(pose(a.d, i)); return a; });
  const qbAt = (face, pose) => { const q = K.qb.at(QB[0], QB[1], 0).face(face); q.fig.root.scale.setScalar(0.95); q.fig.root.updateMatrixWorld(true); q.pose(pose(q.d)); return q; };
  const call = d => { const dm = A.dimsOf(d); return { ...A.stand(d, { lean: 10 }), handR: [-0.125, dm.headY - 0.15, 0.07], elbowR: [-1, -0.5, 0.1], fingersR: [0.15, 0.3, 1], palmR: [1, 0, 0], curlR: 0.15, handL: [0.3, dm.shY - 0.42, 0.34], elbowL: [1, -0.4, -0.3], fingersL: [0, -0.2, 1], palmL: [0, -1, 0], curlL: [0.3, 0, 0.95, 0.95, 0.95], head: [-8, 0, 0] }; };
  // the blindfold pushed up on his forehead
  const bandUp = () => { const b = K.blind(); b.root.position.y += 0.085; return b; };
  // Theo on the centre spot with the blindfold on, and the ball. fly: seconds since it left his hands; p: its path
  const uOf = fly => (fly < 0 ? A.SHOT_AT * clamp(1 + fly / 0.8) : clamp(A.SHOT_AT + fly / 0.9));
  function attempt(c, fly, p = arc, b = BOARD) {
    const gym = gymIn(c, b), th = K.theo.at(0, 0, 90).face('calm'); th.pose(A.shoot(th.d, uOf(fly))); K.blind();
    const q = p(fly), bb = gym.bball; bb.visible = true;
    if (q) bb.position.copy(q).setY(Math.max(0.12, q.y)); else bb.position.copy(th.w('wrR')).lerp(th.w('wrL'), 0.45).add(V(0.02, 0.13, 0));
    bb.rotation.set(0, 0, -(fly > 0 ? fly * 9 : 0));
    if (p === arc && fly > FLY) { const n = gym.hoops[1].net, k = Math.exp(-(fly - FLY) * 7); n.scale.set(1 - 0.25 * k, 1 + 0.5 * k, 1 - 0.25 * k); }
    return { gym, th, p: bb.position };
  }
  const trail = (g, p, fly, T = FLY) => { g.save(); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let t = 0.06; t < Math.min(fly, T) - 0.03; t += 0.06) { const q = K.px(p(t)); if (q[2] < 1) { g.beginPath(); g.arc(q[0], q[1], 5.5, 0, TAU); g.fill(); } } g.restore(); };
  // misses a..b of the 205 as thin arcs with a cross where each one ended; the newest are the brightest
  const fan = (g, k, a, b, { step = 1, alpha = 0.22 } = {}) => {
    const n = a + Math.floor((b - a) * clamp(k)); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = a; i < n; i += step) {
      const [ex, ez, T] = ERR[i], vy = (RIM.y - REL.y + 4.9 * T * T) / T, fresh = clamp(1 - (n - i) / (12 * step));
      g.strokeStyle = `rgba(255,255,255,${alpha * (1 + 2.2 * fresh)})`; g.lineWidth = 3 + 3 * fresh; g.beginPath();
      for (let j = 0; j <= 14; j++) { const t = T * j / 14, q = K.px(V(lerp(REL.x, RIM.x + ex, j / 14), REL.y + vy * t - 4.9 * t * t, lerp(0, ez, j / 14))); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }
      g.stroke(); cross(g, K.px(V(RIM.x + ex, RIM.y, ez)), 8, `rgba(255,112,92,${0.45 + 0.55 * fresh})`, 4);
    }
    g.restore();
  };
  // the one that went in, in gold
  const one = (g, k, color = '#FFD23A', lw = 10) => { if (k <= 0) return; g.save(); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,200,60,0.9)'; g.shadowBlur = 24; g.beginPath(); for (let j = 0; j <= 40 * clamp(k); j++) { const q = K.px(arc(Math.max(0.001, FLY * j / 40))); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke(); g.restore(); };
  const WIDE = [[5.9, 2.4, 10.6], [6.1, 2.1, 0], 46];      // the court from the windows' side: him on the left, the hoop on the right

  // ---- 057 "Thursday. Pep rally. Four hundred people in one gym." ------------------------------------------------------------------
  TL.line('l057',
    c => {      // the whole school
      gymIn(c); const pr = K.principal.at(0, 0.4, 0).face('beam'); pr.pose(A.wave(pr.d, 'R', c.t));
      cam(c, [0.5, 8.8, 13], [0, 0.6, -2.2], 34, { push: 0.07 });
      return K.out(c, {}, g => HUD.title(g, 'THURSDAY', c.lt - 0.04, { y: H * 0.5, size: 270 }), { set: crowd({ cheer: 0.7 }, 0.6) });
    }, 'pep',
    c => {      // the bleachers, and Dev at the front of them
      gymIn(c); const dv = K.dev.at(-3.1, -7.95, 12).face('happy'); dv.pose(A.armsUp(dv.d, { k: 0.9 + 0.07 * Math.sin(c.t * 9) }));
      cam(c, [-5.6, 1.9, -4.9], [-0.5, 2.3, -10.2], 38, { drift: [1.0, 0, 0], hand: 0.5 });
      return K.out(c, {}, g => HUD.bigWord(g, 'PEP RALLY', W * 0.66, H * 0.2, c.lt - 0.1, { size: 170, f: c.f }), { set: crowd({ cheer: 0.9 }, 0.6) });
    }, 'four',
    c => {      // four hundred of them and one of him
      gymIn(c); const th = K.theo.at(-6.4, 3.6, 172).face('neutral'); th.pose({ ...A.stand(th.d, { lean: 0 }), ...pk(th.d) }); th.raw.headMat.color.setScalar(0.35);
      cam(c, [-6.9, 1.62, 6.3], [1.9, 2.3, -10], 36, { drift: [0.6, 0, 0], hand: 0.4 });
      const n = Math.round(400 * ease.out(clamp((c.lt - 0.05) / 0.9)));
      return K.out(c, { focus: 14, blur: 3, range: 7 }, g => { HUD.label(g, String(n), W * 0.72, 230, 330, { color: HUD.ORANGE }); HUD.label(g, 'PEOPLE IN ONE GYM', W * 0.72, 420, 84); }, { set: crowd({ cheer: 0.5 }, 0.4) });
    });

  // ---- 058 "The football team opens it the way they open every play." ---------------------------------------------------------------
  TL.line('l058',
    c => {      // the Gulls
      gymIn(c); team(d => A.crossed(d), { faces: { brick: 'grin', all: 'bored' } }); qbAt('grin', d => A.wave(d, 'R', c.t));
      cam(c, [0.9, 0.75, 4.7], [0, 1.2, 0], 36, { push: 0.08, orbit: -8 });
      return K.out(c, {}, g => HUD.nameCard(g, 'THE GULLS', 'VARSITY FOOTBALL  ·  THEY OPEN EVERY RALLY', c.lt - 0.2), { set: crowd({ cheer: 0.8 }, 0.5) });
    }, 'the#2',
    c => {      // down
      gymIn(c); team((d, i) => mixPose(A.crossed(d), A.lineStance(d), smooth(clamp((c.lt - 0.06 - i * 0.05) / 0.3))), { faces: { all: 'blank' } }); qbAt('bored', d => A.stand(d, { lean: 2 }));
      cam(c, [-0.3, 0.42, 3.4], [-0.3, 0.85, 0], 40, { push: 0.1 });
      return K.out(c, {}, null, { set: crowd({ cheer: 0.3 }, 0.3) });
    });

  // ---- 059 "Blue eighty! Set! Hut!" ---------------------------------------------------------------------------------------------
  TL.line('l059',
    c => {      // the count
      gymIn(c); team(d => A.lineStance(d)); const qb = qbAt({ ...P.BRICK.strain, open: 0.19 + 0.05 * Math.sin(c.t * 30), eyeH: 0.1, lidDrop: 0.1 }, call), hd = qb.w('headC');
      cam(c, [0.75, 1.5, 1.0], [hd.x + 0.16, hd.y - 0.04, hd.z], 30, { push: 0.1, shake: 0.012 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, g => { const p = K.px(hd); HUD.bubble(g, 'BLUE EIGHTY!', p[0] + 470, p[1] - 230, { tx: p[0] + 150, ty: p[1] - 20, k: (c.lt - 0.04) / 0.1, size: 120, font: 'Anton', shake: 3 }); }, { set: crowd({ cheer: 0.15, look: hd }, 0.2) });
    }, 'set',
    c => {      // Brick is not looking at anything. He is listening
      gymIn(c); const br = team(d => A.lineStance(d), { faces: { brick: { ...P.BRICK.bored, browIn: 0.25, lookY: -0.07, lidDrop: 0.3 } } })[1]; qbAt('strain', call);
      const hd = br.w('headC'); cam(c, [-0.05, 0.3, 2.75], [hd.x + 0.12, hd.y + 0.02, hd.z], 20, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.35 }, g => {
        const p = K.px(hd); g.save(); g.lineCap = 'round';      // the count reaches his ear
        for (let i = 0; i < 3; i++) { const u = (c.lt * 2.2 + i / 3) % 1, x = p[0] + 640 - 330 * u, r = 110 + 60 * (1 - u); g.globalAlpha = Math.sin(u * Math.PI); for (const [col, lw] of [[HUD.INK, 30 - 8 * u], ['#FFFFFF', 16 - 6 * u]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, p[1] - 10, r, Math.PI * 0.78, Math.PI * 1.22); g.stroke(); } }
        g.restore(); HUD.label(g, 'SET!', W * 0.8, H * 0.2, 230, { rot: 0.05, pop: (c.lt - 0.02) / 0.08 });
      }, { set: crowd({ cheer: 0.1 }, 0.15) });
    }, 'hut',
    c => {      // gone before the word is over
      gymIn(c); const go = i => c.lt - 0.04 - (i === 1 ? 0 : 0.035);
      team((d, i) => A.lineStance(d, { drive: clamp(go(i) / 0.3), ph: (c.lt * 3.2 + i * 0.37) % 1 }), { z: i => 3.6 * ease.in(clamp(go(i) / 0.75)), faces: { all: 'strain' } }); qbAt('strain', d => A.point(d, 'R', [0, 0.1, 1]));
      cam(c, [0.1, 0.5, 5.6], [-0.2, 0.9, 0], 38, { shake: 0.05, decay: 4, from: 0.04 });
      return K.out(c, {}, g => { HUD.speedLines(g, W / 2, H * 0.55, { n: 50, inner: 0.5, reach: 0.5, alpha: 0.7 * clamp(c.lt / 0.1), seed: c.f }); HUD.bigWord(g, 'HUT!', W * 0.2, H * 0.2, c.lt - 0.02, { size: 210, f: c.f }); }, { set: crowd({ cheer: 1 }, 0.8) });
    });

  // ---- 060 "Then the principal holds up a basketball." --------------------------------------------------------------------------
  const prAt = face => K.principal.at(0, 0.3, 6).face(face);
  TL.line('l060',
    c => {      // one hand behind his back
      gymIn(c); const pr = prAt('beam'); pr.pose({ ...A.stand(pr.d, { lean: 0 }), handR: [-0.2, 1.02, -0.16], elbowR: [-1, -0.2, -1], curlR: 0.5 });
      const hd = pr.w('headC'); cam(c, [0.95, 1.5, 3.1], [hd.x + 0.1, hd.y - 0.22, hd.z], 30, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.7 }, g => HUD.nameCard(g, 'PRINCIPAL HAYES', 'HAS DONE THIS BIT FOR 31 YEARS', c.lt - 0.15), { set: crowd({ cheer: 0.2, look: hd }, 0.2) });
    }, 'holds',
    c => {      // and what was in it
      const gym = gymIn(c), up = ease.out(clamp(c.lt / 0.28)), pr = prAt('beam'), dm = A.dimsOf(pr.d);
      pr.pose({ ...A.stand(pr.d, { lean: -3 }), handR: [lerp(-0.2, -0.32, up), lerp(1.0, dm.headY + 0.4, up), lerp(-0.14, 0.1, up)], elbowR: [-1, -0.3, -0.3], fingersR: [-0.3, 0.25, -1], palmR: [0, 1, 0.1], curlR: 0.15, spreadR: 1, head: [-8, -12, 0] });
      const b = gym.bball; b.visible = true; b.position.copy(pr.w('wrR')).add(V(-0.02, 0.16, -0.06)); b.rotation.set(0.4, c.t * 0.6, 0);
      cam(c, [-1.0, 1.05, 3.4], [-0.14, 1.74, 0.3], 36, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(b.position), blur: 4, range: 0.6 }, g => { const p = K.px(b.position); glint(g, p[0] + 44, p[1] - 48, 110 * pulse(c.lt, 0.3, 0.5), 1, 0.4); }, { set: crowd({ cheer: 0.25, look: b.position }, 0.2) });
    });

  // ---- 061 "Anyone who makes it from half court, blindfolded, cancels homework for the entire school." --------------------------
  TL.line('l061',
    c => {      // the rules
      const gym = gymIn(c), pr = prAt({ ...P.PRINC.announce, open: 0.06 + 0.12 * Math.abs(Math.sin(c.t * 13)) });
      pr.pose({ ...A.point(pr.d, 'L', [1, 0.22, 0.25]), handR: [-0.27, 1.1, 0.16], elbowR: [-1, -0.5, -0.3], fingersR: [0.6, 0.1, 0.8], palmR: [0.7, 0.5, 0.3], curlR: 0.3, head: [-2, -8, 0] });
      const b = gym.bball; b.visible = true; b.position.copy(pr.w('wrR')).add(V(0.07, 0.03, 0.09));
      const hd = pr.w('headC'); cam(c, [-0.75, 1.5, 2.8], [hd.x + 0.2, hd.y - 0.2, hd.z], 32, { orbit: 10, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.7 }, null, { set: crowd({ cheer: 0.15, look: hd }, 0.15) });
    }, 'from',
    c => {      // from here to there
      gymIn(c); const pr = K.principal.at(-1.0, 0.6, 70).face('beam'); pr.pose(A.point(pr.d, 'L', [0.2, 0.15, 1]));
      cam(c, [6.6, 7.6, 12.2], [6.5, 0.9, 0], 38, { push: 0.05 });
      return K.out(c, {}, g => {
        const a = K.px(V(0, 0.02, 0)), b = K.px(RIM), k = ease.out(clamp((c.lt - 0.08) / 0.5));
        g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([26, 22]); g.beginPath(); for (let j = 0; j <= 40 * k; j++) { const q = K.px(arc(Math.max(0.001, FLY * j / 40))); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke(); g.restore();
        cross(g, a, 26, HUD.ORANGE, 12); HUD.label(g, 'HALF COURT', a[0] + 30, a[1] + 96, 84, { pop: (c.lt - 0.05) / 0.1 });
        HUD.label(g, '12 m', (a[0] + b[0]) / 2 + 40, (a[1] + b[1]) / 2 - 70, 190, { color: '#FFD23A', pop: (c.lt - 0.5) / 0.1 });
      }, { set: crowd({ cheer: 0.2 }, 0.15) });
    }, 'blindfolded',
    c => {      // with this on: what the shooter sees
      gymIn(c); cam(c, [0.3, 1.62, 0], [RIM.x, RIM.y - 0.2, 0], 30, { push: 0.04, hand: 0.6 });
      const k = ease.inOut(clamp((c.lt - 0.03) / 0.36));
      return K.out(c, { exposure: 1.15 }, g => {      // two folds of navy cloth close over the picture
        const hh = H / 2 * k + 2; g.save(); g.fillStyle = '#1F3F6E'; g.fillRect(0, 0, W, hh); g.fillRect(0, H - hh, W, hh);
        g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 3; g.beginPath(); for (let y = 12; y < hh - 20; y += 22) { g.moveTo(0, y); g.lineTo(W, y); g.moveTo(0, H - y); g.lineTo(W, H - y); } g.stroke();
        if (k < 0.995) { g.strokeStyle = '#F2B92E'; g.lineWidth = 8; g.setLineDash([30, 18]); g.beginPath(); g.moveTo(0, hh - 14); g.lineTo(W, hh - 14); g.moveTo(0, H - hh + 14); g.lineTo(W, H - hh + 14); g.stroke(); }
        g.restore(); HUD.label(g, 'BLINDFOLDED', W / 2, H / 2, 210, { pop: (c.lt - 0.38) / 0.1 });
      }, { set: crowd({ cheer: 0.2 }, 0.1) });
    }, 'cancels',
    c => K.flat(c, '#F2B45E', g => {      // the prize
      HUD.backdrop(g); const k = ease.out(clamp(c.lt / 0.18)), r = srand(8);
      g.save(); g.translate(W / 2, H / 2 + (1 - k) * 800); g.rotate(-0.05);
      g.fillStyle = 'rgba(60,30,10,0.25)'; g.fillRect(-282, -366, 600, 780); g.fillStyle = '#FFFFFF'; g.fillRect(-300, -390, 600, 780); g.strokeStyle = HUD.INK; g.lineWidth = 8; g.strokeRect(-300, -390, 600, 780);
      g.fillStyle = HUD.INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '96px Anton'; g.fillText('HOMEWORK', 0, -296); g.font = '38px Elite'; g.fillText('DUE: EVERY SINGLE DAY', 0, -216);
      g.fillStyle = 'rgba(27,21,36,0.3)'; for (let i = 0; i < 9; i++) g.fillRect(-240, -150 + i * 56, rr(r, 300, 480), 12);
      g.restore(); HUD.stamp(g, 'CANCELED', W / 2, H / 2 + 30, clamp((c.lt - c.word('homework')) / 0.09), { size: 260, rot: -0.14 });
    }), 'for',
    c => {      // four hundred votes in favour
      gymIn(c); const dv = K.dev.at(-3.1, -7.95, 12).face('happy'); dv.pose(A.armsUp(dv.d, { k: 0.92 + 0.08 * Math.sin(c.t * 14) })); dv.fig.root.position.y = 0.1 * Math.abs(Math.sin(c.t * 7));
      cam(c, [-2.0, 1.7, -3.3], [-2.7, 2.35, -10.5], 40, { push: 0.06, shake: 0.02 });
      return K.out(c, {}, g => HUD.bigWord(g, 'NO HOMEWORK', W * 0.66, H * 0.2, c.lt - 0.05, { size: 140, f: c.f }), { set: crowd({ cheer: 1 }, 1) });
    });

  // ---- 062 "Nobody ever makes it. Call it one in a thousand." -------------------------------------------------------------------
  // a thousand tries as a field of dots. mine 0: one of them goes in; mine 1: all of them are his
  const dots = (g, lt, mine) => {
    HUD.backdrop(g, '#3A2440', '#120C18', { dots: false }); const NX = 50, NY = 20, dx = 31, x0 = W / 2 - (NX - 1) * dx / 2, y0 = 372, hit = 12 * NX + 33;
    for (let n = 0; n < NX * NY; n++) {
      const k = clamp((lt - 0.04 - n * 0.0005) / 0.08); if (k <= 0) break; const on = mine ? lt > 0.22 + n * 0.00105 : n === hit;
      g.fillStyle = on ? HUD.ORANGE : 'rgba(255,255,255,0.26)'; g.beginPath(); g.arc(x0 + (n % NX) * dx, y0 + Math.floor(n / NX) * dx, (on && !mine ? 14 : 8.5) * k, 0, TAU); g.fill();
    }
    if (mine) { const n = Math.min(1000, Math.max(0, Math.floor((lt - 0.22) / 0.00105))); HUD.label(g, n.toLocaleString('en-US'), W / 2 - 170, 200, 210, { color: HUD.ORANGE, align: 'right' }); HUD.label(g, 'TRIES', W / 2 - 110, 210, 150, { align: 'left' }); }
    else {
      const hk = clamp((lt - 0.62) / 0.1), hx = x0 + (hit % NX) * dx, hy = y0 + Math.floor(hit / NX) * dx;
      HUD.label(g, '1 IN 1,000', W / 2, 200, 210, { pop: (lt - 0.5) / 0.1 });
      if (hk > 0) { g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.globalAlpha = hk; g.beginPath(); g.arc(hx, hy, 34 + 10 * Math.sin(lt * 9), 0, TAU); g.stroke(); g.restore(); glint(g, hx + 16, hy - 18, 60 * hk, hk, 0.4); }
    }
  };
  TL.line('l062',
    c => {      // thirty-one years of it
      gymIn(c, BOARD0); cam(c, [1.5, 4.6, 3], [0, 7.15, -GYM.Z + 0.36], 17, { push: 0.12, hand: 0.3 });
      return K.out(c, { exposure: 0.95 }, null, { set: crowd({ cheer: 0.1 }, 0) });
    }, 'call',
    c => K.flat(c, '#15101C', g => dots(g, c.lt, 0)));

  // ---- 063 "Fine. You have a thousand tries." -----------------------------------------------------------------------------------
  TL.line('l063',
    c => {      // a hand goes up
      gymIn(c, BOARD0); const up = ease.out(clamp((c.lt - 0.05) / 0.2)), th = K.theo.at(1.5, -7.9, 8).face('smirk'), dm = A.dimsOf(th.d);
      th.pose({ ...A.stand(th.d, { lean: 0 }), ...pk(th.d), handR: [-0.2, lerp(0.86, dm.headY + dm.arm * 0.62, up), 0.06], elbowR: [-1, -0.2, -0.2], fingersR: [0, 1, 0], palmR: [0, 0, 1], curlR: 0.05, spreadR: 0.4 });
      const hd = th.w('headC'); cam(c, [2.5, 1.5, -5.3], [hd.x - 0.12, hd.y + 0.05, hd.z], 30, { push: 0.08, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6 }, null, { set: crowd({ cheer: 0.1, face: 'shock', look: hd }, 0.1) });
    }, 'have',
    c => K.flat(c, '#15101C', g => dots(g, c.lt, 1)));

  // ---- 064 "Save." --------------------------------------------------------------------------------------------------------------
  TL.line('l064', c => {
    gymIn(c, BOARD0); const sv = c.word('save'), th = K.theo.at(0, 0, 90).face(c.lt > sv + 0.02 && c.lt < sv + 0.34 ? 'say' : 'proud');
    th.pose({ ...A.holdUp(th.d, 'L', { h: 0.5, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, -16, 0], chest: [-2, -6, 0] }); K.hold(th, 'L', { rev: ALL, loads: 68 }, { glow: 0.25 + 0.3 * pulse(c.lt, sv, 0.4) });
    const hd = th.w('headC'); cam(c, [1.75, 1.5, 1.3], [hd.x + 0.05, hd.y - 0.1, hd.z - 0.08], 30, { push: 0.1, hand: 0.4 });
    return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => { HUD.save(g, C, V(0, 0.02, 0), c.lt - sv - 0.04, { speed: 10, life: 1.5 }); HUD.stamp(g, 'OLD SAVE ERASED', W * 0.5, H * 0.86, clamp((c.lt - sv - 0.5) / 0.09), { size: 100, rot: -0.04 }); }, { set: crowd({ cheer: 0.15, look: hd }, 0.1) });
  });

  // ---- 065 "Miss. Load. Miss. Load." --------------------------------------------------------------------------------------------
  const COUNT = [3, 4, 6, 9, 14, 22, 35, 56];
  TL.line('l065',
    c => {      // short
      const m = MISS[0], fly = c.lt + 0.62, { p } = attempt(c, fly, m.p, BOARD0); cam(c, ...WIDE, { hand: 0.4 });
      return K.out(c, {}, g => { tries(g, 1, c.lt + 0.2); trail(g, m.p, fly, m.T); if (fly > m.T) { cross(g, K.px(m.p(m.T)), 30); HUD.stamp(g, 'MISS', W * 0.62, H * 0.47, clamp((fly - m.T) / 0.08), { size: 190, rot: -0.08 }); } }, { set: hush(p), loadOut: 0.26 });
    }, 'miss#2',
    c => {      // off the front of the rim
      const m = MISS[1], fly = c.lt + 0.9, { p } = attempt(c, fly, m.p, BOARD0); cam(c, [9.9, 1.7, 5.6], [12.0, 2.9, 0], 40, { shake: 0.025, decay: 6, from: Math.max(0, m.T - 0.9), hand: 0.3 });
      return K.out(c, { exposure: 1.1 }, g => { tries(g, 2); if (fly > m.T) { const q = K.px(m.p(m.T)); if (fly < m.T + 0.3) HUD.burstStar(g, q[0], q[1], 110 * (1 - (fly - m.T) / 0.3), 3, { fill: '#FFE08A', stroke: HUD.INK, lw: 8 }); HUD.stamp(g, 'MISS', W * 0.36, H * 0.26, clamp((fly - m.T) / 0.08), { size: 190, rot: -0.08 }); } }, { set: hush(p), loadOut: 0.26 });
    }, { at: 2.06 },
    c => {      // and again, and again
      const per = 4 / 30, i = Math.min(COUNT.length - 1, Math.floor(c.lt / per + 1e-6)), s = (c.lt - i * per) / per, m = MISS[2 + (i % 5)], fly = lerp(0.5, m.T + 0.22, s), { p } = attempt(c, fly, m.p, BOARD0);
      cam(c, ...WIDE, { hand: 0.4 });
      return K.out(c, {}, g => { trail(g, m.p, fly, m.T); tries(g, COUNT[i]); HUD.flash(g, 0.4 * (1 - s / 0.3)); }, { set: hush(p) });
    });

  // ---- 066 "Here's the catch. Your body resets with every load. Only your memory comes with you." -------------------------------
  // what he keeps: a card of every throw so far, beside his head
  const memory = (g, lt, p, kept) => {
    const k = ease.out(clamp((lt - 0.08) / 0.2)), w = 700, h = 440, x = 1070, y = 190; if (k <= 0) return;
    g.save(); g.fillStyle = '#FFFFFF'; g.strokeStyle = HUD.INK; g.lineWidth = 7;
    for (let i = 0; i < 3; i++) { const u = (i + 0.6) / 3.4; g.globalAlpha = clamp((lt - 0.03 * i) / 0.08); g.beginPath(); g.arc(lerp(p[0] + 190, x + 20, u), lerp(p[1] - 150, y + h - 40, u), 13 + 10 * i, 0, TAU); g.fill(); g.stroke(); }
    g.globalAlpha = 1; g.translate(x + w / 2, y + h / 2); g.rotate(0.02); g.scale(k, k); g.fillStyle = 'rgba(20,12,30,0.4)'; g.fillRect(-w / 2 + 14, -h / 2 + 18, w, h); g.fillStyle = HUD.PAPER; g.fillRect(-w / 2, -h / 2, w, h); g.lineWidth = 8; g.strokeRect(-w / 2, -h / 2, w, h);
    const n = clamp(Math.floor((lt - 0.2) / 0.05), 0, 26), fx = -w / 2 + 70, hx = w / 2 - 120, fy = h / 2 - 56, hy = fy - 160, r = srand(9);
    g.fillStyle = HUD.INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '50px Elite'; g.fillText('MEMORY', -w / 2 + 34, -h / 2 + 54); g.fillStyle = HUD.ORANGE; g.textAlign = 'right'; g.font = '60px Anton'; g.fillText(`${n} THROWS`, w / 2 - 34, -h / 2 + 56);
    g.strokeStyle = 'rgba(27,21,36,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-w / 2 + 30, fy); g.lineTo(w / 2 - 30, fy); g.stroke();                                    // the floor
    g.strokeStyle = HUD.INK; g.lineWidth = 8; g.beginPath(); g.moveTo(hx + 50, fy); g.lineTo(hx + 50, hy - 70); g.moveTo(hx + 32, hy - 64); g.lineTo(hx + 32, hy + 12); g.stroke(); g.strokeStyle = HUD.ORANGE; g.beginPath(); g.moveTo(hx - 24, hy); g.lineTo(hx + 32, hy); g.stroke();     // the hoop
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(fx, fy - 96, 11, 0, TAU); g.fill(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const ex = rr(r, -170, 20), top = rr(r, 60, 150), qx = hx + ex, qy = hy + rr(r, -8, 8); g.strokeStyle = 'rgba(27,21,36,0.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx, fy - 96); g.quadraticCurveTo((fx + qx) / 2, hy - top * 2, qx, qy); g.stroke(); g.strokeStyle = '#D9362F'; g.lineWidth = 5; g.beginPath(); g.moveTo(qx - 9, qy - 9); g.lineTo(qx + 9, qy + 9); g.moveTo(qx + 9, qy - 9); g.lineTo(qx - 9, qy + 9); g.stroke(); }
    g.restore(); HUD.stamp(g, 'KEPT', x + w - 150, y + h + 70, clamp((lt - kept) / 0.09), { size: 150, rot: -0.08, color: '#2E9B4F' });
  };
  // ---- drawn insert (Miko style): his body on paper; every load hands back the same arms, the memory alone comes along -------
  const bodyInsert = c => {
    const t0 = K.time('l066', 'your') - 0.05, t = c.t - t0, SK = K.SK, sd = SK.boil(c.f), sub = SK.sub, tm = K.time('l066', 'only') - t0;
    K.in(c, 'studio'); K.set.look('#F1E2C8', [0.55, 0.7, 0.6]);
    const th = K.theo.at(0, 0, 18).face(t < tm ? 'calm' : 'smirk'); K.blind();
    th.pose({ ...A.stand(th.d, { lean: 2 }), handR: [-0.34, 0.86, 0.14], handL: [0.34, 0.86, 0.14], elbowR: [-1, -0.4, -0.2], elbowL: [1, -0.4, -0.2], palmR: [0, 0.2, 1], palmL: [0, 0.2, 1], fingersR: [-0.3, 1, 0.2], fingersL: [0.3, 1, 0.2], curlR: 0.2, curlL: 0.2 });
    cam(c, [0.75, 1.05, 3.95], [0.62, 0.92, 0], 30, { push: 0.03, hand: 0.15 });
    const hd = K.px(th.w('headC')), arm = K.px(th.w('elL')), wr = K.px(th.w('wrL')), kn = K.px(th.w('knL'));      // his left: the screen's right
    return K.out(c, K.drawn(c, t0, { line: 0.45, color: 0.4, delay: 0.2 }), g => {
      const fade = sub(t, tm, tm + 0.3), a = 1 - 0.6 * fade;
      g.save(); g.globalAlpha = a;
      g.globalAlpha = 1 - fade;      // the heading gives its place to MEMORY
      SK.write(g, 'YOUR BODY', 1420, 170, { size: 84, font: 'Marker', weight: 400, prog: sub(t, 0.15, 0.45), seed: sd });
      SK.write(g, 'every load', 1420, 255, { size: 62, prog: sub(t, 0.35, 0.6), seed: sd });
      g.globalAlpha = a;
      [[arm, 'STRENGTH', 1240, 400], [wr, 'TIRED ARMS', 1240, 580], [kn, 'TIRED LEGS', 1240, 760]].forEach(([p, w, x, y], i) => {
        const k0 = 0.45 + i * 0.32;
        SK.arrow(g, [x - 250, y], [p[0] + 40, p[1]], { prog: sub(t, k0, k0 + 0.25), bend: 0.12, seed: sd + i * 3, w: 7 });
        SK.write(g, w, x - 200, y, { size: 64, font: 'Marker', weight: 400, align: 'left', prog: sub(t, k0 + 0.1, k0 + 0.35), seed: sd + i });
        SK.loop(g, x + 290, y, 34, sub(t, k0 + 0.25, k0 + 0.45), sd + i, { color: SK.RED });
        SK.write(g, 'RESET', x + 350, y, { size: 56, font: 'Marker', weight: 400, color: SK.RED, align: 'left', prog: sub(t, k0 + 0.3, k0 + 0.5), seed: sd + i });
      });
      g.restore();
      // the one thing that comes along
      const ring = SK.arc(hd[0], hd[1] - 6, 150, 140, -2.2, 4.2, 48);      // a ring round the head: marker glow under an ink line
      SK.ink(g, ring, { w: 30, color: SK.YELLOW, alpha: 0.85, prog: sub(t, tm, tm + 0.35), seed: sd, wob: 3 });
      SK.ink(g, ring, { w: 8, prog: sub(t, tm + 0.05, tm + 0.4), seed: sd + 1 });
      SK.write(g, 'MEMORY', hd[0] + 200, hd[1] - 40, { size: 96, font: 'Marker', weight: 400, color: SK.BLUE, align: 'left', prog: sub(t, tm + 0.25, tm + 0.55), seed: sd, rot: -0.06 });
      SK.check(g, hd[0] + 600, hd[1] - 60, 70, sub(t, tm + 0.5, tm + 0.7), sd);
      SK.write(g, 'comes with you', hd[0] + 215, hd[1] + 50, { size: 60, align: 'left', prog: sub(t, tm + 0.55, tm + 0.9), seed: sd });
    });
  };
  TL.line('l066',
    c => {      // the catch
      gymIn(c, BOARD0); const th = K.theo.at(0, 0, 90).face('skeptic'); bandUp();
      th.pose({ ...A.stand(th.d, { lean: 2 }), handR: [-0.2, 1.08, 0.26], handL: [0.2, 1.08, 0.26], elbowR: [-1, -0.6, 0], elbowL: [1, -0.6, 0], palmR: [0, 1, 0], palmL: [0, 1, 0], fingersR: [0.2, 0.2, 1], fingersL: [-0.2, 0.2, 1], curlR: 0.3, curlL: 0.3, head: [14, -22, 0] });
      const hd = th.w('headC'); cam(c, [1.75, 1.45, 1.3], [hd.x + 0.05, hd.y - 0.14, hd.z], 30, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => HUD.bigWord(g, 'THE CATCH', W * 0.75, H * 0.2, c.lt - 0.2, { size: 140, f: c.f }), { set: hush(hd) });
    }, 'your',
    bodyInsert, 'only',      // drawn insert (was the shot with HUD.stats, then the memory close-up)
    bodyInsert);

  // ---- 067 "So you don't get stronger. You get exact." --------------------------------------------------------------------------
  TL.line('l067',
    c => {      // no stronger
      gymIn(c, BOARD0); const th = K.theo.at(0, 0, 90).face('deadpan'), dm = A.dimsOf(th.d), fl = 0.025 * Math.sin(c.t * 9); bandUp();
      th.pose({ ...A.stand(th.d, { lean: 0 }), handR: [-dm.sx - 0.14, dm.shY + 0.2 + fl, 0.04], elbowR: [-1, -0.3, 0], fingersR: [0.7, -0.6, 0], palmR: [1, 0, 0], curlR: 1, handL: [-dm.sx + 0.04, dm.shY + 0.03, 0.11], elbowL: [0.3, -1, 0.3], fingersL: [-1, 0.25, 0], palmL: [0, 0, -1], curlL: 0.3, head: [5, -32, 0] });
      const hd = th.w('headC'), el = th.w('wrR'); cam(c, [2.3, 1.42, 1.15], [hd.x, hd.y - 0.12, hd.z + 0.12], 30, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => { const p = K.px(el); HUD.label(g, 'STRENGTH', p[0] - 250, p[1] - 150, 84, { pop: (c.lt - c.word('stronger') + 0.1) / 0.1 }); HUD.label(g, '+0', p[0] - 250, p[1] - 10, 220, { color: HUD.ORANGE, pop: (c.lt - c.word('stronger')) / 0.1 }); }, { set: hush(hd) });
    }, 'you#2',
    c => {      // only closer
      attempt(c, -1, arc, BOARD0); cam(c, ...WIDE, { push: 0.04, hand: 0.3 }); const ex = c.word('exact');
      return K.out(c, { exposure: 0.8, sat: 0.9 }, g => { fan(g, c.lt / (ex + 0.1), 0, 205, { step: 5, alpha: 0.3 }); one(g, (c.lt - ex) / 0.2); HUD.bigWord(g, 'EXACT', W * 0.5, H * 0.84, c.lt - ex, { size: 190, f: c.f }); }, { set: hush(null) });
    });

  // ---- 068 "Attempt two hundred and six." ----------------------------------------------------------------------------------------
  const tSw = K.time('l069', 'net'), flyAt = t => t - (tSw - FLY);      // the ball goes through the net on the word
  TL.line('l068', c => {
    const fly = flyAt(c.t), { th } = attempt(c, fly, arc, BOARD0), hd = th.w('headC'), n = Math.round(lerp(187, 206, ease.out(clamp((c.lt - 0.1) / c.word('six')))));
    cam(c, [2.05, 1.38, 1.5], [0.2, hd.y - 0.05, 0], 26, { push: 0.14, orbit: 8, hand: 0.3 });
    return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.3, vig: 0.34 }, g => { HUD.label(g, 'ATTEMPT', 330, 150, 84); HUD.label(g, String(n), 330, 330, 260, { color: HUD.ORANGE }); HUD.loads(g, 67 + n); }, { set: hush(hd) });
  });

  // ---- 069 "Nothing but net." ---------------------------------------------------------------------------------------------------
  TL.line('l069',
    c => {      // from behind him: it is already on its way
      const fly = flyAt(c.t), { th, p } = attempt(c, fly, arc, BOARD0); th.raw.headMat.color.setScalar(0.4);
      cam(c, [-2.7, 1.8, 1.0], [10.5, 2.55, -0.3], 34, { push: 0.03, hand: 0.3 });
      return K.out(c, { exposure: 1.15 }, g => trail(g, arc, fly), { set: hush(p, 'shock') });
    }, { at: tSw - 0.2 - TL.byId.get('l069').t0 },
    c => {      // from over the rim
      const fly = flyAt(c.t), sw = c.t - tSw, { p } = attempt(c, fly, arc, BOARD0);
      cam(c, [RIM.x - 1.15, 5.3, 0.5], [RIM.x - 0.02, 2.95, 0], 34, { shake: 0.02, decay: 4, from: Math.max(0, tSw - c.shot.t0), hand: 0.2 });
      return K.out(c, {}, g => { if (sw > 0) { HUD.flash(g, 0.5 * Math.exp(-sw * 10)); const q = K.px(RIM); HUD.label(g, 'swish', q[0] + 360, q[1] - 60, 190, { font: 'Caveat', rot: -0.12, pop: sw / 0.1 }); } }, { set: hush(p, 'shock') });
    });

  // ---- 070 "The gym detonates." -------------------------------------------------------------------------------------------------
  TL.line('l070',
    c => {      // one second of nothing
      const gym = gymIn(c, BOARD0), pr = K.principal.at(2.2, 2.4, 60).face('stunned'); pr.pose({ ...A.stand(pr.d, { lean: -4 }), head: [-6, 6, 0] });
      const b = gym.bball; b.visible = true; b.position.set(RIM.x + 0.2, 0.12, 0.2);
      const hd = pr.w('headC'); cam(c, [3.95, 1.6, 3.55], [hd.x, hd.y - 0.06, hd.z], 26, { push: 0.06, hand: 0.2 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.4, sat: 0.95 }, null, { set: { crowd: { cheer: 0, face: 'shock', freeze: 219.4 }, confetti: 0 } });
    }, 'detonates',
    c => {      // and then all of it at once
      const gym = gymIn(c, BOARD0), th = K.theo.at(0, 0, 90).face('grin'); th.pose({ ...A.armsUp(th.d, { k: 0.85 }), head: [-10, -30, 0] }); bandUp();
      const b = gym.bball; b.visible = true; b.position.set(RIM.x + 0.5 + 0.8 * c.lt, 0.12 + 0.5 * Math.abs(Math.sin(c.lt * 5)) * Math.exp(-c.lt * 1.5), 0.3);
      cam(c, [0.5, 2.3, 1.5], [0.2, 2.5, -9], 40, { to: [[1.3, 4.6, 9.5], [0.1, 1.5, -3]], ease: ease.out, shake: 0.09, decay: 2.2 });
      return K.out(c, { bloom: [0.5, 0.65, 0.95] }, g => { HUD.flash(g, 0.7 * Math.exp(-c.lt * 9)); HUD.speedLines(g, W / 2, H * 0.52, { n: 60, inner: 0.58, reach: 0.45, alpha: 0.8 * Math.exp(-c.lt * 2.5), seed: c.f }); }, { set: { crowd: { cheer: 1, face: 'cheer' }, confetti: 1 } });
    });

  // ---- 071 "Four hundred people saw one shot. You took two hundred and six. Level four: Legend." -------------------------------
  TL.line('l071',
    c => {      // what four hundred people saw
      gymIn(c, BOARD0); const th = K.theo.at(0, 0, 90).face('grin'); th.pose({ ...A.armsUp(th.d, { k: 0.85 + 0.04 * Math.sin(c.t * 8) }), head: [-10, -30, 0] }); bandUp();
      cam(c, ...WIDE, { push: 0.04, hand: 0.3 });
      return K.out(c, {}, g => { one(g, c.lt / 0.5); HUD.label(g, '1', 280, 250, 330, { color: '#FFD23A', pop: (c.lt - c.word('one')) / 0.1 }); HUD.label(g, 'SHOT', 280, 440, 96, { pop: (c.lt - c.word('shot')) / 0.1 }); }, { set: { crowd: { cheer: 0.9, face: 'cheer' }, confetti: 0.8 } });
    }, 'you',
    c => {      // what he did
      attempt(c, -1, arc, BOARD0); cam(c, ...WIDE, { push: 0.04, hand: 0.3 }); const k = ease.out(clamp((c.lt - 0.15) / 1.5)), n = 1 + Math.round(205 * k);
      return K.out(c, { exposure: 0.5, sat: 0.55, vig: 0.42 }, g => { fan(g, k, 0, 205, { alpha: 0.16 }); if (n >= 206) one(g, 1); HUD.label(g, String(n), 280, 250, 330, { color: HUD.ORANGE }); HUD.label(g, 'ATTEMPTS', 280, 440, 96); }, { set: { crowd: { cheer: 0, face: 'idle', freeze: 222 }, confetti: 0 } });
    }, 'level',
    c => K.flat(c, '#15101C', g => {      // the fourth line
      HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
      g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 - 87 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 4, fresh: clamp((c.lt - 0.06) / 0.42), loads: 273, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 5.75 },
    c => {      // level four
      gymIn(c, BOARD0); const th = K.theo.at(0, 0, 55).face('grin'); th.pose(A.armsUp(th.d, { k: 0.86 + 0.04 * Math.sin(c.t * 9) })); bandUp();
      const dv = K.dev.at(-0.85, 0.2, 70).face('happy'); dv.pose(A.point(dv.d, 'L', [0.9, 0.5, 0.2], A.armsUp(dv.d, { k: 0.8 })));
      const hd = th.w('headC'); cam(c, [1.9, 1.15, 3.3], [-0.2, 1.42, 0.1], 34, { orbit: 12, hand: 0.4 });
      return K.out(c, { bloom: [0.5, 0.65, 0.95] }, g => HUD.levelUp(g, 4, 'LEGEND', c.lt - 0.02, { at: c.word('legend') - 0.03, y: H * 0.8 }), { set: { crowd: { cheer: 1, face: 'cheer', look: hd }, confetti: 1 } });
    });

  // ---- sound --------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time, tRel = tSw - FLY;
  s('l057', 0, 'music', { id: 'pep', to: T('l062', 0) + 0.3, gain: 0.85 }); s('l062', 'call', 'music', { id: 'pizz', to: T('l066', 0) - 0.1 }); s('l066', 0, 'music', { id: 'hook', to: T('l068', 'six') + 0.3 });
  s('l070', 'detonates', 'music', { id: 'pep', to: T('l071', 'level') - 0.06, gain: 0.8 }); s('l071', 'level', 'music', { id: 'hook', to: T('l072', 0) - 0.05 });
  s('l057', 0, 'cheer', { to: T('l060', 0), gain: 0.45 }); s('l060', 0, 'murmur', { to: T('l061', 'cancels'), gain: 0.5 }); s('l061', 'homework', 'cheer', { to: T('l062', 0) + 0.1, gain: 0.5 }); s('l062', 0, 'murmur', { to: T('l065', 0), gain: 0.4 });
  s('l057', 0, 'whoosh'); for (let i = 0; i < 8; i++) s('l057', 'four', 'tick', { dt: 0.05 + i * 0.1, gain: 1.2 });
  s('l058', 0, 'squeak', { dt: 0.2 }); s('l058', 'the#2', 'thud', { dt: 0.3, gain: 0.6 }); s('l059', 'hut', 'whoosh'); s('l059', 'hut', 'impact', { dt: 0.05, gain: 0.35 }); s('l059', 'hut', 'squeak', { dt: 0.2 });
  s('l060', 'holds', 'chime', { dt: 0.3, gain: 0.6 }); s('l061', 'from', 'tick', { dt: 0.08, gain: 1.4 }); s('l061', 'blindfolded', 'whoosh', { gain: 0.6 }); s('l061', 'blindfolded', 'thud', { dt: 0.38, gain: 0.5 }); s('l061', 'homework', 'slap', { gain: 0.8 });
  s('l062', 0, 'buzz', { dt: 0.25, gain: 0.5 }); for (let i = 0; i < 10; i++) s('l062', 'call', 'tick', { dt: 0.06 + i * 0.05, gain: 1.1 }); s('l062', 'one', 'ding', { dt: 0.12, gain: 0.35 });
  s('l063', 0, 'blip', { dt: 0.05 }); s('l063', 'have', 'odometer', { dt: 0.22, dur: 1.05, gain: 0.6 }); s('l064', 'save', 'save', { gain: 0.8 }); s('l064', 'save', 'boom', { dt: 0.5, gain: 0.35 });
  s('l065', 0, 'thud', { dt: 0.43, gain: 0.7 }); s('l065', 0, 'buzz', { dt: 0.47, gain: 0.4 }); s('l065', 'load', 'load', { gain: 0.7 }); s('l065', 'miss#2', 'bonk', { dt: 0.27, gain: 0.7 }); s('l065', 'load#2', 'load', { gain: 0.7 });
  for (let i = 0; i < 6; i++) s('l065', { at: 2.06 }, 'tick', { dt: i * 4 / 30, gain: 1.4 });
  s('l066', 0, 'pluck', { dt: 0.25 }); s('l066', 'your', 'scribble', { dur: 0.8, dt: -0.05 }); s('l066', 'only', 'scribble', { dur: 0.5 }); for (let i = 1; i < 4; i++) s('l066', 'your', 'rewind', { dt: 0.05 + i * 0.62, dur: 0.3, gain: 0.45 }); s('l066', 'memory', 'chime', { dt: 0.25, gain: 0.5 });
  s('l067', 'stronger', 'pluck'); for (let i = 0; i < 9; i++) s('l067', 'you#2', 'tick', { dt: 0.06 + i * 0.06, gain: 1.1 }); s('l067', 'exact', 'ding', { gain: 0.4 });
  s('l068', 0, 'air', { to: tSw, gain: 0.7 }); s('l068', 0, 'heart', { gain: 0.7 }); s('l068', 'hundred', 'heart', { gain: 0.7 }); s('l068', 0, 'odometer', { dt: 0.1, dur: 0.95, gain: 0.5 }); s('l068', { at: tRel - 0.75 - TL.byId.get('l068').t0 }, 'inhale', { dur: 0.6, gain: 0.6 }); s('l068', { at: tRel - 0.05 - TL.byId.get('l068').t0 }, 'squeak');
  s('l069', 'net', 'swish'); s('l069', 'net', 'thud', { dt: 0.5, gain: 0.4 }); s('l070', 0, 'gasp', { gain: 0.6 }); s('l070', 'detonates', 'boom', { gain: 0.45 }); s('l070', 'detonates', 'cheer', { to: T('l071', 'you'), gain: 0.5 });
  s('l071', 'one', 'ding', { gain: 0.35 }); s('l071', 'you', 'freeze', { gain: 0.5 }); for (let i = 0; i < 12; i++) s('l071', 'you', 'tick', { dt: 0.2 + i * 0.11, gain: 1.1 });
  for (let i = 0; i < 6; i++) s('l071', 'level', 'key', { dt: 0.06 + i * 0.06, v: i % 4 }); s('l071', 'legend', 'levelup', { dt: -0.22, gain: 0.7 }); s('l071', 'legend', 'impact', { gain: 0.35 }); s('l071', { at: 5.75 }, 'cheer', { to: T('l072', 0) - 0.05, gain: 0.35 });
}
