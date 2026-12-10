// IX · Witness (lines 104-113): fifty loads to learn the start, two hundred to stop running and look. Levels six and seven.
// Loop time tau runs from the save (0) to the hit (3 s); the tag in the corner counts Friday's loads.
import { lerpE } from '../../engine/faces.js';
import { inkBurst } from '../../engine/overlay.js';
import { THREE, V, A, P, HUD, TF, W, H, TAU, ST, LOOP, clamp, lerp, smooth, ease, mixPose, runPose } from './kit.js';

const TX = ST.theo[0], TZ = ST.theo[2], HX = LOOP.hit[0], HZ = LOOP.hit[1];
const RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run)), RN = V(RUN.z, 0, -RUN.x);
const GOLD = '#FFD23F', RED = '#FF5A4A', GREEN = '#35E07A', ICE = '#7FD8FF', NIGHT = '#17131F';
const FROZEN = { sat: 0.55, vig: 0.5 };
const CYC = 1.853 * 1.6;                           // metres to one cycle of his trained run
const BX = 25.9, BZ = -5.25;                       // Brick, beside the bus shelter

export function add(K) {
  const { TL, cam, fri, again, clock, dial } = K, C = K.camera, T = K.time, tag = K.loadTag, rain = K.rainFx;
  const fz = T('l104', 0);                         // the time the frozen frames stand at
  const slow = (c, k) => c.t - c.lt * (1 - k);     // the shot's own clock at k of its speed
  const dusk = g => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed: 5 });
  const dark = g => HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
  // a game's bar with its name: v 0..1
  const meter = (g, name, v, x, y, { w = 640, color = HUD.ORANGE, k = 1 } = {}) => {
    if (k <= 0) return; g.save(); g.translate(x, y + 40 * (1 - k)); g.globalAlpha = clamp(k);
    g.fillStyle = 'rgba(20,14,30,0.82)'; g.beginPath(); g.roundRect(-w / 2 - 28, -78, w + 56, 140, 16); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '58px Bebas'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(name, -w / 2, -36);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.roundRect(-w / 2, 2, w, 36, 8); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2, 2, Math.max(12, w * clamp(v)), 36, 8); g.fill(); g.restore();
  };
  // Dev looks up at the lights in the last instants
  const devLooks = () => { const dev = K.dev, p0 = K.carry(dev.d, K.walkPh(dev.fig.root.position.z), 0); p0.head = [0, 46, 0]; dev.face('look').pose(p0); };
  // Brick turns to the van: k 0 (bored, looking up the street) .. 1 (squared to the road, eyes on the lights)
  const brickSees = (k, vx) => {
    const b = K.brick.at(BX, BZ, lerp(-62, -8, k), ST.CURB).face(lerpE(P.BRICK.bored, P.BRICK.fear, k)); b.pose(K.brickWait(b.d));
    const e = b.eyes(V(vx - LOOP.vanFront, 1.3, ST.vanZ)); b.pose({ ...K.brickWait(b.d), head: [e[0] * k, e[1] * k, 0] }); return b;
  };

  // ---- 104 "Your legs reset every time, so you train the only thing you keep: the start." ---------------------------------------------
  TL.line('l104',
    c => {      // his legs at the end of a run; and after the load, as if they had never run
      const tL = c.word('reset') - 0.08;
      if (c.lt < tL) {
        const s = 11.5 + 8.2 * c.lt, tau = 1.9 + c.lt; fri(c, { tau, turn: 1 }); K.mia.off(); const p = K.runner(s, { stride: 1.45, lean: 18 }).fig.root.position;
        cam(c, [p.x + 0.2, 0.34, p.z + 2.5], [p.x + 0.1, 0.66, p.z], 36, { shake: 0.02, hand: 0.5 });
        return K.out(c, { focus: 2.5, blur: 4, range: 0.5 }, g => { rain(g, c, 0.14); meter(g, 'LEGS', 0.3 - 0.26 * c.lt / tL, W / 2, H - 150, { color: RED }); tag(g, 7, { tau, bar: true }); });
      }
      const dt = c.lt - tL, tau = 0.2 + dt; fri(c, { tau });
      cam(c, [0.75, 0.24, 4.75], [TX + 0.05, 0.32, TZ - 0.02], 30, { push: 0.1 });
      return K.out(c, { focus: 1.5, blur: 6, range: 0.1 }, g => { rain(g, c, 0.1); meter(g, 'LEGS', 1, W / 2, H - 150, { color: GOLD }); HUD.stamp(g, 'RESET', W / 2 + 480, H - 165, clamp((dt - 0.08) / 0.1), { size: 96, color: '#FFFFFF', rot: -0.08 }); tag(g, 8, { t: dt, tau }); HUD.flash(g, 1 - smooth(clamp(dt / 0.22))); });
    }, 'every',
    c => {      // every run ends in the same few steps of road
      const sE = [17.1, 16.6, 17.4, 16.9, 17.3, 16.7, 17.2]; fri(c, { tau: 2.97, turn: 1 }); K.mia.off(); K.runner(17.2, { stride: 1.45, lean: 20 }); devLooks();
      cam(c, [9.5, 6.2, 5.9], [18.8, 0, 0.1], 34, { push: 0.08, hand: 0 });
      return K.out(c, { ...FROZEN }, g => {
        HUD.saveRing(g, C, V(HX, 0.03, HZ), 0.75, { color: RED, width: 8 });
        sE.forEach((s, i) => {
          const k = ease.out(clamp((c.lt - 0.06 - i * 0.1) / 0.1)); if (k <= 0) return;
          const p = K.runAt(s).addScaledVector(RN, (i % 3 - 1) * 0.34).setY(0.03), a = K.px(p), b = K.px(p.clone().add(V(0.24, 0, 0))), r = Math.hypot(b[0] - a[0], b[1] - a[1]) * (2 - k);
          g.save(); g.lineCap = 'round'; for (const [col, lw] of [[HUD.INK, 15], [i === 6 ? RED : '#FFFFFF', 7]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0] - r, a[1] - r * 0.6); g.lineTo(a[0] + r, a[1] + r * 0.6); g.moveTo(a[0] + r, a[1] - r * 0.6); g.lineTo(a[0] - r, a[1] + r * 0.6); g.stroke(); } g.restore();
        });
        HUD.label(g, 'SAME LEGS. SAME 9 m SHORT.', W / 2, H * 0.87, 92, { pop: ease.out(clamp((c.lt - 0.45) / 0.14)) }); tag(g, 14, { tau: 3, bar: true });
      }, { time: fz });
    }, 'so',
    c => {      // so he drills the one part of it that is his to keep: the turn
      const L = 0.345, j = Math.min(2, Math.floor(c.lt / L)), u = clamp((c.lt - j * L) / L), need = [0.6, 0.5, 0.4][j], q = clamp(u / (need / 0.66)), k = ease.inOut(q), tau = 0.05 + need * q;
      const { th } = fri(c, { tau, turn: k, face: 'resolve' }); th.pose({ ...K.firm, head: [0, -24 * Math.sin(Math.PI * k), 0], chest: [8 * k, 0, 0] });
      cam(c, [2.5, 1.2, 3.4], [TX + 0.2, 1.12, TZ], 34, { hand: 0 });
      return K.out(c, { focus: 3.7, blur: 3, range: 0.6 }, g => { dial(g, W * 0.78, H * 0.4, 150, need * q, q < 1 ? HUD.ORANGE : GOLD); clock(g, need * q, W * 0.78 + 50, H * 0.4 + 250, 130, { dec: 1, color: q < 1 ? '#FFFFFF' : GOLD }); rain(g, c, 0.12); tag(g, [15, 23, 38][j], { t: u * L, tau, bar: true }); HUD.flash(g, 0.5 * (1 - u / 0.2)); });
    }, 'only',
    c => {      // what a load cannot take back
      const k = smooth(clamp((c.lt - 0.25) / 0.35)), tau = 0.3 + 0.15 * c.lt, { th } = fri(c, { tau, face: lerpE({ ...TF.calm, shut: 1 }, TF.resolve, k) }); th.pose({ ...K.firm, head: [lerp(8, -2, k), -10, 0] });
      const hd = th.w('headC'); cam(c, [-2.0, 1.52, 5.15], [hd.x, hd.y, hd.z], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 7, range: 0.15 }, g => { meter(g, 'MEMORY', 1, W / 2, H - 150, { color: GOLD, k: ease.out(clamp((c.lt - 0.1) / 0.14)) }); HUD.stamp(g, 'KEPT', W / 2 + 480, H - 165, clamp((c.lt - 0.5) / 0.1), { size: 96, color: GOLD, rot: -0.08 }); tag(g, 39, { tau }); });
    }, 'the#2',
    c => {      // the start
      const tau = 0.25 + 0.1 * c.lt, { th } = fri(c, { tau, turn: 1, face: 'resolve' }); K.mia.off(); th.raw.holdBag(null);
      th.pose({ ...K.firm, hip: [0, 0.6, 0.06], chest: [42, 0, 0], head: [-38, 0, 0], footL: [0.115, 0.065, 0.34], footR: [-0.12, 0.11, -0.5], footRotL: [0, 4, 0], footRotR: [40, -6, 0], handL: [0.27, 0.72, -0.24], handR: [-0.2, 0.9, 0.42], elbowL: [1, 0.3, -1], elbowR: [-1, -0.6, -0.4] });
      const cp = V(TX, 0.65, TZ).addScaledVector(RUN, 1.7).addScaledVector(RN, 1.7), tg = V(TX, 0.92, TZ).addScaledVector(RUN, 0.55); cam(c, [cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 34, { push: 0.1 });
      return K.out(c, { focus: 2.4, blur: 4, range: 0.5 }, g => { rain(g, c, 0.12); HUD.title(g, 'THE START', c.lt - c.word('start') + 0.04, { x: W * 0.34, y: H * 0.76, size: 200 }); tag(g, 40, { tau, bar: true }); });
    });

  // ---- 105 "By load fifty, your first step is flawless. Level six: Perfect Start." -----------------------------------------------------
  TL.line('l105', again(50, 19), 'your',
    c => {      // the turn and the push-off are one move now; at a third of the speed
      const tr = 0.32 * c.lt, q = clamp(tr / 0.2), k = ease.inOut(q), tau = 0.05 + tr, { th } = fri(c, { tau, turn: k, face: 'resolve' });
      const turned = { ...K.firm, hip: [0, 0.79 - 0.07 * k, 0], head: [0, -14 * Math.sin(Math.PI * k), 0], chest: [20 * k, 0, 0] }; th.pose(turned);
      if (q >= 1) { const g1 = tr - 0.2, sr = 0.05 + 9 * Math.pow(g1, 1.5); K.runner(sr, { lean: 26, stride: 1.6, face: 'resolve' }).pose(mixPose(turned, runPose(sr / CYC, { lean: 26, stride: 1.6 }), smooth(clamp(g1 / 0.07)))); }
      cam(c, [2.1, 0.7, 3.7], [TX + 0.35, 0.85, TZ - 0.1], 36, { push: 0.06, hand: 0.3 });
      return K.out(c, { focus: 3.2, blur: 3, range: 0.6 }, g => { dial(g, W * 0.78, H * 0.4, 150, 0.2 * q, q < 1 ? HUD.ORANGE : GOLD); clock(g, 0.2 * q, W * 0.78 + 50, H * 0.4 + 250, 130, { dec: 1, color: q < 1 ? '#FFFFFF' : GOLD }); rain(g, c, 0.12); tag(g, 50, { tau, bar: true }); }, { time: slow(c, 0.32) });
    }, 'flawless',
    c => {      // flawless
      const u = c.u, s = 1.0 + 6.5 * Math.pow(u, 1.2), tau = 0.5 + 0.9 * u; fri(c, { tau, turn: 1 });
      const th = K.runner(s, { stride: 1.6, lean: 26, face: 'resolve' }), p = K.runAt(s + 3.1 + 0.6 * u), hd = th.w('headC');
      K.mia.face({ ...P.MIA.ask, eyeH: 0.15, lidDrop: 0 }).pose({ ...K.miaWait(K.mia.d), head: K.mia.eyes(hd) });
      cam(c, [p.x - 0.1, 0.8, p.z - 0.35], [hd.x, hd.y - 0.3, hd.z], 30, { shake: 0.02, hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => { const [x, y] = K.px(hd); HUD.speedLines(g, x, y, { n: 46, inner: 0.72, reach: 0.4, alpha: 0.45, seed: 3 + (c.f >> 1) }); rain(g, c, 0.16); HUD.stamp(g, 'FLAWLESS', W * 0.76, H * 0.66, clamp((c.lt - 0.12) / 0.1), { size: 150, color: GOLD, rot: -0.05 }); tag(g, 50, { tau, bar: true }); });
    }, 'level',
    c => K.flat(c, '#15101C', g => {      // the sixth line
      dark(g); g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 + 41 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 6, fresh: clamp((c.lt - 0.08) / 0.5), loads: 323, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 4.3 },
    c => {      // level six: the same run, with a start in it
      const s = 9 + 8 * c.lt, tau = 1.4 + 0.9 * c.u; fri(c, { tau, turn: 1 }); K.mia.off(); const th = K.runner(s, { stride: 1.6, lean: 24, face: 'resolve' }), p = th.fig.root.position, hd = th.w('headC');
      cam(c, [p.x + 2.0, 0.7, p.z + 2.5], [hd.x + 0.2, hd.y - 0.2, hd.z], 36, { shake: 0.02, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 3, range: 0.8 }, g => { rain(g, c, 0.14); HUD.levelUp(g, 6, 'PERFECT START', c.lt - 0.02, { at: c.word('perfect') - 0.03, y: H * 0.8, size: 176 }); });
    });

  // ---- 106 "You're still six meters short." ---------------------------------------------------------------------------------------------
  TL.line('l106',
    c => {      // faster off the kerb, and no faster down the road
      const u = c.u, s = 9.5 + 7.2 * u, tau = 1.5 + 0.9 * u; fri(c, { tau, turn: 1 }); K.mia.off(); const th = K.runner(s, { stride: 1.6, lean: 24 }), p = th.fig.root.position, hd = th.w('headC');
      cam(c, [p.x - 2.3, 1.25, p.z + 2.0], [p.x + 2.0, 1.0, p.z - 0.6], 40, { shake: 0.03, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 3, range: 0.9 }, g => { HUD.speedLines(g, W * 0.62, H * 0.45, { n: 44, inner: 0.6, reach: 0.6, alpha: 0.4, seed: 3 + (c.f >> 1) }); rain(g, c, 0.16); tag(g, 50, { tau, bar: true }); });
    }, 'six',
    c => {      // 4:07:34. Six metres
      const s = 20.1; fri(c, { tau: 2.97, turn: 1 }); K.mia.off(); const th = K.runner(s, { stride: 1.6, lean: 26 });
      th.pose({ ...runPose(s / CYC, { lean: 26, stride: 1.6 }), handR: [-0.1, 1.32, 0.62], elbowR: [-1, -0.6, 0], fingersR: [0, 0.15, 1], palmR: [0, -1, 0], curlR: 0.08 }); devLooks();
      cam(c, [13.2, 3.0, 3.2], [22.4, 0.7, -1.6], 36, { push: 0.05, hand: 0 });
      return K.out(c, { bloom: [0.55, 0.7, 0.86], ...FROZEN }, g => { HUD.flash(g, 0.8 * (1 - c.lt / 0.25)); HUD.saveRing(g, C, V(HX, 0.03, HZ), 0.75, { color: RED, width: 8 }); K.measure(g, K.runAt(s).setY(0.05), V(HX, 0.05, HZ), '6 m', { k: 1.4 * ease.out(clamp((c.lt - 0.2) / 0.4)), size: 130, dy: -84 }); tag(g, 50, { tau: 3, bar: true }); }, { time: fz, loadOut: 0.24 });
    });

  // ---- 107 "Save what?" You used to love that smile. -----------------------------------------------------------------------------------
  const SL = []; for (let r = 0; r < 6; r++) for (let q = 0; q < 5; q++) { const x = W * (0.12 + 0.19 * q), y = H * (0.1 + 0.16 * r); if (!(Math.abs(x - W / 2) < 420 && Math.abs(y - H / 2) < 260) && !(x < 760 && y < 200)) SL.push([x, y]); }
  TL.line('l107', again(117, 18, { sat: 0.9 }), 'you',
    c => {      // the smile, for the hundred-and-somethingth time
      const tau = 0.45 + 0.1 * c.lt, { mia } = fri(c, { tau }); mia.face(lerpE(P.MIA.talk, P.MIA.warm, smooth(clamp(c.lt / 0.3)))).pose({ ...K.miaWait(mia.d), head: [-2, 6, 4] });
      const hd = mia.w('headC'); cam(c, [-0.95, 1.5, 5.2], [hd.x, hd.y - 0.065, hd.z], 7, { push: 0.05, hand: 0.4 });
      const n = 117 + Math.floor(Math.pow(c.u, 1.6) * 53), m = Math.floor(c.lt * 14);
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.2, sat: lerp(0.95, 0.3, smooth(c.u)), vig: lerp(0.3, 0.6, c.u) }, g => {
        g.save(); g.font = '92px Caveat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF';
        for (let i = 0; i < Math.min(m, SL.length); i++) { const [x, y] = SL[(i * 7) % SL.length]; g.save(); g.translate(x + 30 * Math.sin(i * 2.3), y + 18 * Math.cos(i * 1.7)); g.rotate(-0.1 + 0.2 * ((i * 0.27) % 1)); g.globalAlpha = 0.24 + 0.3 * clamp(1 - (c.lt * 14 - i) / 5); g.fillText('Save what?', 0, 0); g.restore(); }
        g.restore(); tag(g, n, { tau });
      });
    });

  // ---- 108 "Now it's the sound a door makes when it locks." ----------------------------------------------------------------------------
  // a door closing on a lit room; at tl the bolt goes home
  const door = (g, t, tl, f) => {
    dusk(g); const on = t - tl, sh = on > 0 ? 18 * Math.exp(-on * 9) * Math.sin(on * 70) : 0, gap = 170 * (1 - ease.inOut(clamp(t / (tl - 0.2)))), e = ease.out(clamp(on / 0.06)), dx = W * 0.6, ly = H * 0.5;
    g.save(); g.translate(sh, 0);
    g.fillStyle = '#FFC27E'; g.fillRect(dx - 10, 0, gap + 40, H);
    g.fillStyle = '#231A2E'; g.fillRect(dx + 24 + gap, 0, W, H); g.fillStyle = HUD.INK; g.fillRect(dx + 24 + gap, 0, 16, H);
    g.fillStyle = '#C9A14A'; g.beginPath(); g.roundRect(dx + 40 + gap, ly - 96, 50, 192, 8); g.fill(); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(dx + 46 + gap, ly - 36, 34, 72, 6); g.fill();
    g.fillStyle = HUD.INK; g.fillRect(0, 0, dx + 16, H); g.fillStyle = '#5A4170'; g.fillRect(0, 0, dx, H);
    g.strokeStyle = '#463259'; g.lineWidth = 14; for (const [x, y, w, h] of [[120, 90, 700, 330], [120, 520, 700, 470]]) { g.beginPath(); g.roundRect(x, y, w, h, 18); g.stroke(); }
    g.fillStyle = HUD.INK; g.fillRect(dx - 2, ly - 34, 16 + 70 * e, 68); g.fillStyle = '#C8CEDA'; g.fillRect(dx + 2, ly - 26, 8 + 70 * e, 52);
    const lx = dx - 170; g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(lx - 112, ly - 152, 224, 304, 30); g.fill(); g.fillStyle = '#D9B45A'; g.beginPath(); g.roundRect(lx - 100, ly - 140, 200, 280, 22); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(lx, ly - 20, 66, 0, TAU); g.fill(); g.fillStyle = '#B8923C'; g.beginPath(); g.arc(lx, ly - 20, 54, 0, TAU); g.fill();
    g.save(); g.translate(lx, ly - 20); g.rotate(Math.PI / 2 * e); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-17, -62, 34, 124, 14); g.fill(); g.fillStyle = '#F0D48A'; g.beginPath(); g.roundRect(-9, -54, 18, 108, 8); g.fill(); g.restore();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(lx, ly + 86, 13, 0, TAU); g.fill(); g.fillRect(lx - 6, ly + 86, 12, 30);
    g.restore();
    if (on > 0) { inkBurst(g, dx + 60, ly, 80, 220, 3, { n: 12, alpha: 0.9 * clamp(1 - on / 0.25), color: '#FFFFFF', lw: 8 }); HUD.bigWord(g, 'CLICK.', W * 0.81, H * 0.26, on, { size: 190, seed: 4, f, star: false }); }
  };
  TL.line('l108',
    c => {      // and now
      const tau = 0.4 + 0.15 * c.lt, bl = Math.exp(-Math.pow((c.lt - 0.62) / 0.13, 2)), { th } = fri(c, { tau, face: { ...TF.tired, shut: bl } }); th.pose({ ...K.firm, chest: [5, 0, 0], head: [6 + 5 * bl, -8, 0] });
      const hd = th.w('headC'); cam(c, [-2.05, 1.5, 5.2], [hd.x, hd.y - 0.03, hd.z], 19, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.75 }, g => { HUD.bubble(g, 'Save what?', 330, H * 0.62, { tx: 40, ty: H * 0.74, k: clamp((c.lt - 0.1) / 0.12), size: 70 }); tag(g, 171, { tau }); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.25))); });
    }, 'door',
    c => K.flat(c, NIGHT, g => door(g, c.lt, c.word('locks') + 0.02, c.f)));

  // ---- 109 "Load two hundred. You stop running. You start looking." --------------------------------------------------------------------
  TL.line('l109', again(200, 17, { sat: 0.75 }), 'you',
    c => {      // he lets the three seconds go by
      const k = smooth(clamp((c.lt - 0.1) / 0.55)), tn = ease.inOut(clamp((c.lt - 0.25) / 0.8)), tau = 0.7 + 0.5 * c.lt, { th } = fri(c, { tau, turn: tn, face: lerpE(TF.tired, TF.calm, tn) });
      th.pose(mixPose(K.upF(th), { ...K.firm, head: [0, -18 * Math.sin(Math.PI * tn), 0] }, k)); K.hold(th, 'L', K.TICKET(200), { glow: 0.05 + 0.25 * (1 - k) });
      cam(c, [2.3, 1.25, 2.4], [TX + 0.15, 1.1, TZ], 32, { push: 0.07 });
      return K.out(c, { focus: 3.9, blur: 3, range: 0.7, sat: 0.9 }, g => { rain(g, c, 0.12); tag(g, 200, { tau, bar: true }); });
    }, 'you#2',
    c => {      // and looks
      const tau = 1.3 + 0.3 * c.lt, lx = 0.75 * Math.sin((c.lt - 0.1) * 5.2), { th } = fri(c, { tau, turn: 1, face: { ...TF.neutral, lid: 0.08, browIn: 0.27, browOut: 0.35, lookX: lx } }); th.pose({ ...K.firm, head: [-2, 8 * lx, 0] });
      const hd = th.w('headC'); cam(c, [hd.x + RUN.x * 1.7, hd.y + 0.03, hd.z + RUN.z * 1.7], [hd.x, hd.y + 0.04, hd.z], 6.5, { push: 0.06, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.12 }, g => { rain(g, c, 0.1); tag(g, 200, { tau, bar: true }); });
    });

  // ---- 110 "The driver isn't a monster. His light is green. His foot is already on the brake." -----------------------------------------
  // the man behind the wheel, through his own windshield (a drawing: the van's glass shows only a shape)
  const driver = (g, t) => {
    dusk(g); const cx = W * 0.31, cy = H * 0.5, ww = 1000, wh = 600, px = 190, py = 20;
    g.save(); g.translate(cx, cy + 5 * Math.sin(t * 9));
    g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-ww / 2 - 70, -wh / 2 - 70, ww + 140, wh + 250, 80); g.fill();
    g.fillStyle = '#ECE9E2'; g.beginPath(); g.roundRect(-ww / 2 - 52, -wh / 2 - 52, ww + 104, wh + 214, 64); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-ww / 2 - 14, -wh / 2 - 14, ww + 28, wh + 28, 46); g.fill();
    g.fillStyle = '#FFE08A'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * (ww / 2 - 60), wh / 2 + 96, 44, 0, TAU); g.fill(); }
    g.save(); g.beginPath(); g.roundRect(-ww / 2, -wh / 2, ww, wh, 34); g.clip();
    const gr = g.createLinearGradient(0, -wh / 2, 0, wh / 2); gr.addColorStop(0, '#1D2A44'); gr.addColorStop(1, '#3B5278'); g.fillStyle = gr; g.fillRect(-ww / 2, -wh / 2, ww, wh);
    g.fillStyle = '#141A28'; g.beginPath(); g.roundRect(px - 150, py - 250, 300, 600, 60); g.fill(); g.beginPath(); g.roundRect(-px - 150, py - 190, 300, 600, 60); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.ellipse(px, py + 340, 300, 236, 0, 0, TAU); g.fill(); g.fillStyle = '#3B5E8C'; g.beginPath(); g.ellipse(px, py + 346, 286, 226, 0, 0, TAU); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(px, py - 20, 142, 0, TAU); g.fill(); g.fillStyle = '#F0D2B6'; g.beginPath(); g.arc(px, py - 20, 130, 0, TAU); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(px, py - 26, 142, Math.PI * 1.04, Math.PI * 1.96); g.closePath(); g.fill(); g.fillStyle = '#2E6FB0'; g.beginPath(); g.arc(px, py - 32, 128, Math.PI * 1.06, Math.PI * 1.94); g.closePath(); g.fill();
    g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(px - 176, py - 72, 316, 36, 16); g.fill(); g.fillStyle = '#255A91'; g.beginPath(); g.roundRect(px - 170, py - 67, 304, 26, 12); g.fill();
    for (const sx of [-52, 52]) { g.fillStyle = HUD.INK; g.beginPath(); g.ellipse(px + sx, py + 14, 30, 34, 0, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(px + sx, py + 14, 23, 27, 0, 0, TAU); g.fill(); g.fillStyle = HUD.INK; g.beginPath(); g.arc(px + sx - 7, py + 19, 10, 0, TAU); g.fill(); }
    g.strokeStyle = HUD.INK; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 88, py - 16); g.lineTo(px - 28, py - 32); g.moveTo(px + 28, py - 32); g.lineTo(px + 88, py - 16); g.stroke();
    g.fillStyle = '#4A3526'; g.beginPath(); g.ellipse(px, py + 66, 56, 17, 0, 0, TAU); g.fill(); g.fillStyle = HUD.INK; g.beginPath(); g.ellipse(px, py + 94, 20, 12, 0, 0, TAU); g.fill();
    g.strokeStyle = HUD.INK; g.lineWidth = 46; g.beginPath(); g.ellipse(px, py + 330, 236, 124, 0, Math.PI, TAU); g.stroke(); g.strokeStyle = '#2A2F3C'; g.lineWidth = 28; g.stroke();
    for (const sx of [-1, 1]) { g.fillStyle = HUD.INK; g.beginPath(); g.arc(px + sx * 196, py + 256, 48, 0, TAU); g.fill(); g.fillStyle = '#F0D2B6'; g.beginPath(); g.arc(px + sx * 196, py + 256, 38, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(205,220,245,0.3)'; g.lineWidth = 5; for (let i = 0; i < 30; i++) { const a = (i * 0.618) % 1, b = (i * 0.37 + t * 1.7) % 1, x = -ww / 2 + ww * a, y = -wh / 2 + wh * b; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 46); g.stroke(); }
    const wa = -0.25 + 0.7 * Math.sin(t * 6.2); g.strokeStyle = HUD.INK; g.lineWidth = 16; for (const wx of [-300, 180]) { g.beginPath(); g.moveTo(wx, wh / 2 + 10); g.lineTo(wx + 430 * Math.sin(wa), wh / 2 + 10 - 430 * Math.cos(wa)); g.stroke(); }
    g.restore(); g.restore();
  };
  TL.line('l110',
    c => K.flat(c, NIGHT, g => { driver(g, c.lt); HUD.stats(g, ['THE DRIVER', 'DELIVERIES'], [['SPEEDING', 'NO', 0.03], ['ON HIS PHONE', 'NO', 0.03], ['A MONSTER', 'NO', 0.03]], c.lt - 0.12, { x: 1200, y: 270, w: 620 }); }), 'his',
    c => {      // from where he sits: a green light, and nobody in the road
      const tau = 0.75 + 0.5 * c.u, { vx } = fri(c, { tau, turn: 1 }), cx = vx - LOOP.vanFront - 0.3, lamp = V(22.19, ST.CURB + 3.18, -4.05);
      cam(c, [cx, 1.9, ST.vanZ + 0.3], [HX - 0.8, 2.3, -3.9], 15, { hand: 0.7, shake: 0.012 });
      return K.out(c, { focus: cx - HX, blur: 3, range: 0.6 }, g => {
        const [x, y] = K.px(lamp), k = ease.out(clamp((c.lt - 0.2) / 0.14)); rain(g, c, 0.2); HUD.label(g, 'GREEN', x - 330, y - 10, 130, { color: GREEN, pop: k });
        if (k > 0) { g.save(); g.lineCap = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = 16; g.beginPath(); g.moveTo(x - 150, y - 6); g.lineTo(x - 56, y - 2); g.stroke(); g.strokeStyle = GREEN; g.lineWidth = 8; g.stroke(); g.restore(); }
        tag(g, 200, { tau, bar: true });
      }, { focus: [HX, HZ] });
    }, 'his#2',
    c => {      // and he is already standing on the brake
      const k = ease.out(clamp((c.lt - 0.12) / 0.2)), tau = 2.0 + 0.22 * c.lt, { vx, van } = fri(c, { tau, turn: 1 }); K.theo.off();
      van.update(slow(c, 0.22), { dist: LOOP.vanV * tau, speed: LOOP.vanV * (1 - 0.35 * k), lights: 1, brake: k });
      cam(c, [vx + 8.6, 1.3, -3.5], [vx - 6, 1.1, -2.6], 30, { push: 0.04, shake: 0.02 * k, hand: 0.5 });
      return K.out(c, { focus: 8.6, blur: 3, range: 0.6, bloom: [0.5, 0.7, 0.86] }, g => { rain(g, c, 0.12); const [x, y] = K.px(V(vx + 2.8, 1.5, ST.vanZ)); HUD.label(g, 'BRAKING', x, y, 110, { color: RED, pop: ease.out(clamp((c.lt - 0.3) / 0.14)) }); tag(g, 200, { tau, bar: true }); }, { time: slow(c, 0.22), focus: [vx, ST.vanZ] });
    });

  // ---- 111 "And at the bus stop, two steps from Dev: Brick." ---------------------------------------------------------------------------
  TL.line('l111',
    c => {      // the far side of the street: the stop, and a varsity jacket beside its light
      const tau = 0.45 + 0.42 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off();
      cam(c, [22.6, 1.5, -1.2], [25.2, 1.3, -5.2], 34, { push: 0.07 });
      return K.out(c, { focus: 4.6, blur: 3, range: 0.8 }, g => { rain(g, c, 0.12); tag(g, 200, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'two',
    c => {      // two steps
      fri(c, { tau: 1.88, turn: 1 }); K.theo.off(); const dz = K.dev.fig.root.position.z;
      cam(c, [23.2, 5.6, -0.2], [25.0, 0.8, -4.2], 38, { push: 0.05, hand: 0 });
      return K.out(c, { ...FROZEN }, g => { K.measure(g, V(BX - 0.25, 0.25, BZ + 0.3), V(HX + 0.2, 0.25, dz - 0.15), '2 STEPS', { k: 1.4 * ease.out(clamp((c.lt - 0.12) / 0.4)), size: 110, dy: -70 }); tag(g, 200, { tau: 1.88, bar: true }); }, { time: fz, focus: [BX, BZ] });
    }, 'brick',
    c => {      // Brick
      const tau = 1.9 + 0.1 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off(); const hd = K.brick.w('headC');
      cam(c, [24.85, 1.78, -3.55], [hd.x, hd.y - 0.02, hd.z], 20, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { rain(g, c, 0.1); HUD.nameCard(g, 'BRICK', 'TWO STEPS FROM DEV', c.lt - 0.06); }, { focus: [BX, BZ] });
    });

  // ---- 112 "He sees the van first. And he freezes. It isn't cowardice. It's wiring." ---------------------------------------------------
  const frost = (g, k) => { if (k <= 0) return; const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); gr.addColorStop(0, 'rgba(150,210,255,0)'); gr.addColorStop(1, `rgba(150,210,255,${0.5 * k})`); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); };
  // a status effect, as the game would flag it
  const status = (g, text, x, y, k) => {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = '64px Pixel'; const w = g.measureText(text).width + 150;
    g.fillStyle = 'rgba(20,14,30,0.85)'; g.beginPath(); g.roundRect(-w / 2, -56, w, 112, 18); g.fill(); g.strokeStyle = ICE; g.lineWidth = 6; g.stroke();
    g.lineCap = 'round'; g.lineWidth = 8; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(-w / 2 + 62 - 28 * Math.cos(a), -28 * Math.sin(a)); g.lineTo(-w / 2 + 62 + 28 * Math.cos(a), 28 * Math.sin(a)); g.stroke(); }
    g.fillStyle = ICE; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, -w / 2 + 112, 4); g.restore();
  };
  // what is in his head: one wire, and where it goes. tw: when the signal arrives
  const wiring = (g, t, tw) => {
    dusk(g); const hx = W * 0.2, hy = H * 0.5, sx = hx + 190, x0 = W * 0.6, ys = [H * 0.22, H * 0.5, H * 0.78], pr = clamp((t - (tw - 0.22)) / 0.22), on = t >= tw;
    g.lineCap = 'round'; g.lineJoin = 'round';
    ['FIGHT', 'RUN', 'FREEZE'].forEach((name, i) => {
      const lit = i === 2, pts = [[sx, hy], [sx + 150, hy], [sx + 250, ys[i]], [x0, ys[i]]];
      g.strokeStyle = HUD.INK; g.lineWidth = 30; g.beginPath(); pts.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.strokeStyle = '#4B4160'; g.lineWidth = 14; g.stroke();
      if (lit && pr > 0) { g.save(); g.beginPath(); g.rect(sx - 20, 0, (x0 - sx + 40) * pr, H); g.clip(); g.strokeStyle = ICE; g.lineWidth = 14; g.beginPath(); pts.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore(); }
      const hot = lit && on, k = hot ? 1 + 0.12 * Math.exp(-(t - tw) * 9) : 1; g.save(); g.translate(x0 + 290, ys[i]); g.scale(k, k);
      g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-300, -92, 600, 184, 26); g.fill(); g.fillStyle = hot ? ICE : '#2A2236'; g.beginPath(); g.roundRect(-286, -78, 572, 156, 16); g.fill();
      g.font = '120px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hot ? HUD.INK : '#6F6485'; g.fillText(name, 0, 8); g.restore();
    });
    for (const [x, y, r] of [[-66, -52, 86], [44, -74, 92], [100, 6, 78], [8, 40, 88], [-80, 34, 74]]) { g.fillStyle = HUD.INK; g.beginPath(); g.arc(hx + x, hy + y, r + 10, 0, TAU); g.fill(); }
    for (const [x, y, r] of [[-66, -52, 86], [44, -74, 92], [100, 6, 78], [8, 40, 88], [-80, 34, 74]]) { g.fillStyle = '#F2A0B5'; g.beginPath(); g.arc(hx + x, hy + y, r, 0, TAU); g.fill(); }
    g.strokeStyle = '#D97A96'; g.lineWidth = 9; g.beginPath(); g.arc(hx - 30, hy - 40, 50, 0.4, 2.4); g.stroke(); g.beginPath(); g.arc(hx + 60, hy + 10, 44, 3.4, 5.6); g.stroke(); g.beginPath(); g.arc(hx - 10, hy + 60, 40, 3.6, 5.4); g.stroke();
    HUD.label(g, 'THREAT', hx, H * 0.17, 110, { color: RED, pop: ease.out(clamp(t / 0.12)) }); HUD.label(g, 'NO VOTE', hx, H * 0.85, 96, { pop: ease.out(clamp((t - tw) / 0.12)) });
  };
  TL.line('l112',
    c => {      // he is the first to see it
      const k = ease.inOut(clamp((c.lt - 0.3) / 0.45)), tau = 1.3 + 0.35 * c.lt, { vx } = fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 0.6; const hd = brickSees(k, vx).w('headC');
      cam(c, [27.5, 1.8, -3.5], [hd.x, hd.y - 0.03, hd.z], 22, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.1); HUD.label(g, '!', x - 260, y - 180, 230, { color: HUD.ORANGE, pop: ease.out(clamp((c.lt - 0.62) / 0.12)) }); tag(g, 200, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'and',
    c => {      // and he locks, with Dev walking past his elbow
      const tau = 2.0 + 0.27 * c.lt, { vx } = fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 1.5; const b = brickSees(1, vx), tr = 0.006 * Math.sin(c.lt * 60), e = b.eyes(V(vx - LOOP.vanFront, 1.3, ST.vanZ));
      b.pose({ ...K.brickWait(b.d), handL: [0.27 + tr, 0.98, 0.2], handR: [-0.27 - tr, 0.98, 0.2], curlL: 0.2, curlR: 0.2, chest: [-5, 0, 0], head: e });
      cam(c, [24.25, 1.5, -1.9], [BX - 0.1, 1.45, BZ], 30, { push: 0.07 });
      return K.out(c, { focus: 4.0, blur: 4, range: 0.5, sat: lerp(1.05, 0.7, smooth(clamp(c.lt / 0.4))) }, g => { frost(g, smooth(clamp((c.lt - 0.2) / 0.3))); const [x, y] = K.px(b.w('headC')); status(g, 'FROZEN', x + 70, y - 190, ease.out(clamp((c.lt - 0.28) / 0.14))); rain(g, c, 0.1); tag(g, 200, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'it',
    c => {      // not a coward
      const tau = 2.35 + 0.15 * c.lt, { vx } = fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 0.6; const hd = brickSees(1, vx).w('headC');
      cam(c, [26.9, 1.84, -3.75], [hd.x + 0.075, hd.y, hd.z - 0.05], 13, { push: 0.08, hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 7, range: 0.15, sat: 0.75 }, g => {
        frost(g, 0.8); const ts = c.lt - (c.word('cowardice') + 0.3), x = W * 0.74, y = H * 0.76; HUD.label(g, 'COWARD', x, y, 170, { pop: ease.out(clamp((c.lt - 0.1) / 0.12)), rot: -0.04 });
        if (ts > 0) { const e = ease.out(clamp(ts / 0.12)); g.save(); g.lineCap = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = 34; g.beginPath(); g.moveTo(x - 330, y + 24); g.lineTo(x - 330 + 660 * e, y + 24 - 40 * e); g.stroke(); g.strokeStyle = RED; g.lineWidth = 20; g.stroke(); g.restore(); }
        tag(g, 200, { tau, bar: true });
      }, { focus: [BX, BZ] });
    }, "it's",
    c => K.flat(c, NIGHT, g => wiring(g, c.lt, c.word('wiring') + 0.04)));

  // ---- 113 "Level seven: Witness. You know everything about these three seconds. Except how to stop them." -----------------------------
  const callout = (g, p, head, sub, dx, dy, k, color = '#FFFFFF') => {
    if (k <= 0) return; const [x, y] = K.px(p), bx = x + dx, by = y + dy, al = dx < 0 ? 'right' : 'left';
    g.save(); g.globalAlpha = clamp(k * 1.5); g.lineCap = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke(); g.strokeStyle = color; g.lineWidth = 5; g.stroke();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.restore();
    HUD.label(g, head, bx + (dx < 0 ? -14 : 14), by - 40, 80, { color, pop: k, align: al }); HUD.label(g, sub, bx + (dx < 0 ? -14 : 14), by + 30, 50, { pop: k, font: 'Bebas', align: al });
  };
  TL.line('l113',
    c => K.flat(c, '#15101C', g => {      // the seventh line
      dark(g); g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 + 105 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 7, fresh: clamp((c.lt - 0.06) / 0.42), loads: 481, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 0.62 },
    c => {      // level seven: he stands in the rain and watches
      const tau = 0.9 + 0.3 * c.lt, lx = 0.5 * Math.sin(c.lt * 2.6), { th } = fri(c, { tau, turn: 1, face: { ...TF.tired, lookX: lx } }); th.pose({ ...K.firm, head: [-3, 10 * lx, 0] });
      cam(c, [TX + 2.2, 0.8, TZ - 1.3], [TX + 0.1, 1.28, TZ], 30, { push: 0.1 });
      return K.out(c, { focus: 2.6, blur: 4, range: 0.6 }, g => { rain(g, c, 0.14); HUD.levelUp(g, 7, 'WITNESS', c.lt - 0.02, { at: c.word('witness') - 0.03, y: H * 0.8 }); });
    }, 'you',
    c => {      // everything there is to know about three seconds: the far side of the street
      const { vx } = fri(c, { tau: 2.2, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 2; brickSees(1, vx);
      cam(c, [11, 6.0, 1.6], [26.5, 1.2, -2.8], 30, { push: 0.06, hand: 0 });
      const P3 = [[V(vx - 1.2, 2.75, ST.vanZ), 'VAN', 'GREEN LIGHT, BRAKING', 120, -40, RED], [V(HX, 1.3, K.dev.fig.root.position.z), 'DEV', 'HUMMING, 2 BURRITOS', -150, 150, HUD.ORANGE], [V(BX, 2.05, BZ), 'BRICK', '2 STEPS AWAY, FROZEN', -230, -20, ICE]];
      return K.out(c, { ...FROZEN }, g => { P3.forEach(([p, h, sb, dx, dy, col], i) => callout(g, p, h, sb, dx, dy, ease.out(clamp((c.lt - 0.1 - i * 0.36) / 0.16)), col)); tag(g, 208, { tau: 2.2, bar: true }); }, { time: fz, focus: [HX, HZ] });
    }, 'these',
    c => {      // and the near side: where he stands
      fri(c, { tau: 2.2, turn: 1 });
      cam(c, [-14, 8.5, 2.2], [10, 0.3, 1.5], 36, { push: 0.03, hand: 0 });
      return K.out(c, { ...FROZEN }, g => { HUD.saveRing(g, C, V(HX, 0.03, HZ), 0.75, { color: RED, width: 8 }); K.measure(g, V(TX, 0.2, TZ), V(HX, 0.05, HZ), '25 m', { k: 1.4 * ease.out(clamp((c.lt - 0.1) / 0.4)) }); callout(g, V(TX, 1.75, TZ), 'YOU', 'WATCHING', 120, 50, ease.out(clamp((c.lt - 0.25) / 0.16)), GOLD); HUD.label(g, '3 SECONDS', W * 0.3, H * 0.8, 150, { pop: ease.out(clamp((c.lt - 0.5) / 0.14)) }); tag(g, 208, { tau: 2.2, bar: true }); }, { time: fz });
    }, 'except',
    c => {      // except
      const tau = 2.2 + 0.45 * c.lt, { th } = fri(c, { tau, turn: 1, face: lerpE(TF.tired, TF.dread, smooth(c.u)) }); th.pose({ ...K.firm, head: [-2, 6, 0] });
      const hd = th.w('headC'); cam(c, [hd.x + RUN.x * 1.9 + 0.25, 1.48, hd.z + RUN.z * 1.9 + 0.5], [hd.x, hd.y - 0.02, hd.z], 20, { push: 0.12 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { rain(g, c, 0.1); tag(g, 208, { tau, bar: true }); });
    }, 'stop',
    c => {      // how to stop them
      const tau = lerp(2.62, 3.0, clamp(c.lt / 0.85)), { vx, van } = fri(c, { tau, turn: 1 }); K.theo.off(); van.update(c.t, { dist: LOOP.vanV * tau, speed: LOOP.vanV * 0.7, lights: 1, brake: 1 }); brickSees(1, vx); if (tau > 2.8) devLooks();
      cam(c, [0.4, 1.62, 5.1], [HX - 0.2, 1.5, HZ - 0.3], 8, { push: 0.05, shake: 0.02 });
      return K.out(c, { focus: 25, blur: 4, range: 0.5, bloom: [0.55, 0.7, 0.86] }, g => { rain(g, c, 0.1); tag(g, 208, { tau, bar: true }); HUD.flash(g, smooth(clamp((c.lt - 0.78) / 0.1))); }, { focus: [HX, HZ] });
    });

  // ---- sound -------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, cuesAt = (t, sfx, o = {}) => K.cues.push({ t: +t.toFixed(3), sfx, ...o });
  s('l104', { at: -0.1 }, 'rain', { to: T('l114', 0) - 0.1, gain: 1.6 });
  s('l104', { at: -0.05 }, 'music', { id: 'hook', to: T('l105', 0) - 0.42, gain: 1.05 }); s('l105', { at: 0 }, 'music', { id: 'hook', to: T('l107', 0) - 0.45, gain: 1.05 });
  s('l107', { at: 0 }, 'music', { id: 'mystery', to: T('l113', 'stop') + 0.8, gain: 1.0 });
  for (const i of [0, 1, 2, 3]) s('l104', { at: 0.04 + i * 0.19 }, 'step', { gain: 0.7 }); s('l104', 'reset', 'load', { dt: -0.3 }); s('l104', 'reset', 'ding', { dt: 0.12, gain: 0.6 });
  for (let i = 0; i < 7; i++) s('l104', 'every', 'tick', { dt: 0.06 + i * 0.1 });
  for (const i of [0, 1, 2]) s('l104', 'so', 'squeak', { dt: 0.03 + i * 0.345, gain: 0.7 });
  s('l104', 'only', 'ding', { dt: 0.5, gain: 0.6 }); s('l104', 'start', 'thud', { dt: -0.02, gain: 0.6 });
  s('l105', { at: -0.4 }, 'load'); s('l105', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l105', 'your', 'squeak', { dt: 0.5, gain: 0.7 }); s('l105', 'flawless', 'whoosh', { gain: 0.6 }); for (const i of [0, 1, 2, 3]) s('l105', 'flawless', 'step', { dt: 0.08 + i * 0.2, gain: 0.7 });
  s('l105', 'flawless', 'ding', { dt: 0.14, gain: 0.6 }); s('l105', 'level', 'scribble', { gain: 0.5 }); s('l105', 'perfect', 'levelup', { dt: -0.22, gain: 0.7 }); s('l105', 'perfect', 'impact', { gain: 0.4 });
  s('l106', { at: -0.05 }, 'whoosh', { gain: 0.6 }); for (const i of [0, 1, 2, 3]) s('l106', { at: 0.02 + i * 0.18 }, 'step', { gain: 0.7 }); s('l106', 'six', 'impact', { gain: 0.4 }); s('l106', 'six', 'freeze', { dt: 0.1 });
  s('l107', { at: -0.42 }, 'load'); s('l107', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l107', 'you', 'heart', { dt: 0.2 }); s('l107', 'smile', 'heart');
  s('l108', { at: 0.12 }, 'pluck', { gain: 0.5 }); s('l108', 'door', 'creak', { dt: 0.05, gain: 0.6 }); s('l108', 'locks', 'lock', { dt: -0.04 }); s('l108', 'locks', 'thud', { gain: 0.5 });
  s('l109', { at: -0.4 }, 'load'); s('l109', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l109', 'you', 'heart', { dt: 0.3 }); s('l109', 'you#2', 'heart', { dt: 0.2 });
  s('l110', { at: 0.05 }, 'blip'); s('l110', 'his', 'van', { dur: 1.1, gain: 0.35, close: 1 }); s('l110', 'his', 'ding', { dt: 0.25, gain: 0.5 }); s('l110', 'his#2', 'squeak', { dt: 0.14, gain: 0.9 }); s('l110', 'his#2', 'van', { dt: 0.05, dur: 2.0, gain: 0.4, close: 1 });
  s('l111', 'two', 'blip', { dt: 0.2 }); s('l111', 'brick', 'thud', { dt: 0.02, gain: 0.5 });
  s('l112', { at: 0.62 }, 'blip'); s('l112', 'freezes', 'freeze', { dt: -0.05 }); s('l112', 'cowardice', 'scribble', { dt: 0.3, gain: 0.6 }); s('l112', 'wiring', 'switch', { dt: 0.02 }); s('l112', 'wiring', 'buzz', { dt: 0.02, gain: 0.35 });
  s('l113', { at: 0.02 }, 'scribble', { gain: 0.5 }); s('l113', 'witness', 'levelup', { dt: -0.22, gain: 0.7 }); s('l113', 'witness', 'impact', { gain: 0.4 }); for (const i of [0, 1, 2, 3]) s('l113', 'you', 'blip', { dt: 0.12 + i * 0.5 });
  s('l113', 'except', 'heart'); s('l113', 'except', 'heart', { dt: 0.55 }); s('l113', 'stop', 'van', { dur: 0.85, gain: 0.45, close: 1 }); s('l113', 'stop', 'riser', { dur: 0.8, gain: 0.4 }); cuesAt(T('l113', 'stop') + 0.83, 'impact', { gain: 0.5 }); cuesAt(T('l113', 'stop') + 0.95, 'freeze');
}
