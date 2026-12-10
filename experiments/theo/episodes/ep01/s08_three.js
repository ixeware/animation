// VIII · Three Seconds (lines 093-103): the first loads. He is back under the awning three seconds before the van: he runs, he runs
// faster, he yells. Loop time tau runs from the save (0) to the hit (3 s); the tag in the corner counts Friday's loads.
import { lerpE } from '../../engine/faces.js';
import { inkBurst } from '../../engine/overlay.js';
import { THREE, V, A, P, HUD, TF, W, H, TAU, ST, LOOP, clamp, lerp, smooth, ease, pulse, mixPose, runPose } from './kit.js';

const ALL = [1, 1, 1, 1, 1, 1];
const TX = ST.theo[0], TZ = ST.theo[2], HX = LOOP.hit[0], HZ = LOOP.hit[1];
const RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run));
const GOLD = '#FFD23F', RED = '#FF5A4A', NIGHT = '#17131F';
const TICKET = { rev: ALL, loads: 274, stamp: 1 };
const FROZEN = { sat: 0.55, vig: 0.5 };
const DAZED = { ...TF.panic, mouthW: 0.1, mouthO: 0.085 };      // the word leaves him before he knows it
const DZ = -2.45;                                  // where Dev stops when he hears his name: in the middle of the van's lane
const CYC = 1.853 * 1.45;                          // metres to one cycle of Theo's run

export function add(K) {
  const { TL, cam, fri } = K, C = K.camera, T = K.time, tag = K.loadTag, rain = K.rainFx;
  const fz = T('l093', 0);                         // the time the frozen frames stand at
  const upF = th => ({ ...A.holdUp(th.d, 'L', { h: 0.5, out: 0.2, x: 0.3, palm: [0, 0, 1] }), head: [-3, -8, 0], chest: [-2, 0, 0] });      // the ticket up beside his face
  const reads = th => ({ ...A.holdUp(th.d, 'L', { h: 0.2, out: 0.3, x: 0.1 }), head: [22, 8, 0], chest: [5, 3, 0] });                      // and lowered, to look at it
  // Dev standing with his burritos; and waving the one in his left hand
  const cu = [0.5, 0.74, 0.76, 0.78, 0.8];
  const devStand = d => { const st = P.standPose(d), ca = K.carry(d, 0.3, 0); return { ...ca, hip: st.hip, hipRot: st.hipRot, footL: st.footL, footR: st.footR, footRotL: st.footRotL, footRotR: st.footRotR, chest: [2, 0, 0], head: [0, 0, 0] }; };
  const devWave = (d, t) => { const b = devStand(d), sh = d.hipH + d.spine + d.shoulder[1], arm = (d.upperArm + d.foreArm) * 0.965, w = Math.sin(t * TAU * 2.2); return { ...b, handL: [0.3 + 0.08 * w, sh + arm * 0.6, 0.1], elbowL: [1, -0.3, -0.2], fingersL: [0.2 + 0.3 * w, 1, 0], palmL: [0, 0, 1], curlL: cu, head: [-4, 0, 3 * w], chest: [0, 0, 2 * w] }; };
  const walkPh = dz => (((dz / 1.0) % 1) + 1) % 1;
  // the game's own notice, bottom left
  const notice = (g, head, t) => {
    if (t < 0) return; const k = ease.out(clamp(t / 0.14));
    g.save(); g.translate(96 - 40 * (1 - k), H - 250); g.globalAlpha = k; g.fillStyle = 'rgba(20,14,30,0.78)'; g.beginPath(); g.roundRect(0, 0, 560, 150, 14); g.fill(); g.fillStyle = HUD.ORANGE; g.fillRect(0, 0, 12, 150);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '58px Pixel'; g.fillText(head, 40, 50); g.fillStyle = '#FFFFFF'; g.font = '40px Elite'; g.fillText('FRI  4:07:31 PM', 40, 108); g.restore();
  };
  // digits in fixed cells with their right edge at x, so a running clock does not jitter
  const clock = (g, v, x, y, size, { color = '#FFFFFF', dec = 2, unit = 's' } = {}) => {
    const cells = []; let cx = x; for (const ch of [...v.toFixed(dec)].reverse()) { const w = size * (ch === '.' ? 0.26 : 0.5); cx -= w; cells.push([ch, cx + w / 2]); }
    g.save(); g.font = `${size}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = size * 0.16;
    for (const [ch, px] of cells) g.strokeText(ch, px, y); g.fillStyle = color; for (const [ch, px] of cells) g.fillText(ch, px, y);
    if (unit) { g.font = `${size * 0.5}px Anton`; g.textAlign = 'left'; g.lineWidth = size * 0.1; g.strokeText(unit, x + size * 0.1, y + size * 0.17); g.fillText(unit, x + size * 0.1, y + size * 0.17); }
    g.restore();
  };
  // the anchor of the loop: the same smile, the same two words. n: which load; the lens closes in load after load
  const again = (n, fov = 22) => c => {
    const tau = 0.3 + 0.2 * c.lt, { mia } = fri(c, { tau }), k = c.lt - 0.16, z = 22 / fov;
    mia.face(k > 0 && k < 0.75 ? 'talk' : 'ask').pose({ ...K.miaWait(mia.d), head: [-2, 6, 4] });
    const hd = mia.w('headC'); cam(c, [-0.95, 1.5, 5.2], [hd.x, hd.y - 0.04, hd.z], fov, { push: 0.1 });
    return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.25 }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'Save what?', x + 430 * z, y - 210 * z, { tx: x + 150 * z, ty: y + 40 * z, k: clamp(k / 0.12), size: 84 }); tag(g, n, { t: c.lt - 0.2, tau }); }, { loadIn: 0.22 });
  };

  // ---- 093 "You don't remember deciding to say it." ---------------------------------------------------------------------------------
  TL.line('l093',
    c => {      // out of the white: the same street, the same second, and his mouth already moving
      const sy = c.lt - (c.word('say') - 0.45), { th } = fri(c, { tau: 2.97, turn: 1, face: sy > 0 && sy < 0.36 ? DAZED : 'dread' }); th.pose({ ...K.firm, head: [-3, 0, 0] }); K.mia.off();
      const hd = th.w('headC'); cam(c, [hd.x + RUN.x * 1.7 + 0.1, 1.5, hd.z + RUN.z * 1.7 + 0.33], [hd.x, hd.y - 0.04, hd.z], 24, { push: 0.12 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, ...FROZEN }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'Load.', x + 560, y - 30, { tx: x + 215, ty: y + 95, k: clamp(sy / 0.1), size: 104 }); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.55))); }, { time: fz });
    }, 'say',
    c => {      // and the street folds up
      fri(c, { tau: 2.97, turn: 1 }); cam(c, [-14, 6.5, 0.8], [10.9, 0.7, 3.0], 34, { hand: 0 });
      return K.out(c, { ...FROZEN }, g => notice(g, 'LOADING', c.lt - 0.04), { time: fz, loadOut: 0.5, loadAt: K.px(V(TX, 1.2, TZ)).slice(0, 2) });
    });

  // ---- 094 "Save what?" says Mia. ---------------------------------------------------------------------------------------------------
  TL.line('l094', again(1), 'says',
    c => {      // he has not moved: the ticket is still up beside his face
      const tau = 0.5 + 0.15 * c.lt, { th } = fri(c, { tau, face: lerpE(TF.panic, TF.dread, smooth(c.u)) }); th.pose(upF(th)); K.hold(th, 'L', TICKET, { glow: 0.3 });
      const hd = th.w('headC'); cam(c, [-2.3, 1.5, 4.9], [hd.x, hd.y - 0.1, hd.z + 0.12], 25, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => tag(g, 1, { tau }));
    });

  // ---- 095 "You're back under the awning, and you understand what you've done." -----------------------------------------------------
  TL.line('l095',
    c => {      // the towels, the rain, Mia: all of it back where it was
      const k = smooth(clamp((c.lt - 0.35) / 0.9)), tau = 0.65 + 0.12 * c.lt, { th, mia } = fri(c, { tau, face: 'panic' });
      th.pose(mixPose(upF(th), reads(th), k)); K.hold(th, 'L', TICKET, { glow: 0.3 }); mia.face('ask').pose({ ...K.miaWait(mia.d), head: [-2, 6, 6] });
      cam(c, [-1.3, 1.2, 1.9], [-1.35, 1.12, 5.7], 33, { push: 0.06 });
      return K.out(c, { focus: 3.3, blur: 3, range: 0.8 }, g => { rain(g, c, 0.12); tag(g, 1, { tau }); });
    }, 'and',
    c => {      // in his hand: what the dryer stamped a moment ago
      fri(c, { tau: 1.0 }); const th = K.theo; th.fig.head.visible = false; K.readTicket(TICKET, { glow: 0.06 + 0.1 * pulse(c.lt, 0.1, 0.5) });
      const tg = K.ticketPoint(0.37, 0.88), n = V(0, 0, 1).applyQuaternion(K.ticket.root.getWorldQuaternion(new THREE.Quaternion())), cp = tg.clone().addScaledVector(n, lerp(0.25, 0.22, ease.out(c.u))).add(V(0, 0.012, 0));
      cam(c, [cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 10.5, { hand: 0.5, roll: -4 });
      return K.out(c, { focus: cp.distanceTo(tg), blur: 9, range: 0.03, vig: 0.5, exposure: 0.88 }, g => tag(g, 1, { tau: 1 }));
    }, 'what',
    c => {      // he looks up. He knows what comes next
      const k = ease.out(clamp(c.lt / 0.3)), { th } = fri(c, { tau: 1.1 + 0.1 * c.lt, face: lerpE(TF.panic, TF.dread, k) });
      th.pose({ ...reads(th), head: [lerp(22, -4, k), lerp(8, -12, k), 0] }); K.hold(th, 'L', TICKET, { glow: 0.3 });
      const hd = th.w('headC'); cam(c, [-2.0, 1.52, 5.15], [hd.x, hd.y, hd.z], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 7, range: 0.15 }, g => tag(g, 1, { tau: 1.1 }));
    });

  // ---- 096 "You saved three seconds before the worst moment of your life." ----------------------------------------------------------
  const dusk = g => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed: 5 });
  // the van as a road sign, from the front
  const vanIcon = (g, x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-80, -96, 160, 180, 24); g.fill(); g.fillRect(-62, 70, 34, 34); g.fillRect(28, 70, 34, 34);
    g.fillStyle = '#EDE8F2'; g.beginPath(); g.roundRect(-66, -82, 132, 152, 14); g.fill(); g.fillStyle = '#3A4A66'; g.beginPath(); g.roundRect(-54, -70, 108, 56, 8); g.fill();
    g.fillStyle = HUD.INK; g.fillRect(-30, 12, 60, 34); g.fillStyle = '#FFE08A'; for (const sx of [-46, 46]) { g.beginPath(); g.arc(sx, 30, 15, 0, TAU); g.fill(); } g.restore();
  };
  TL.line('l096',
    c => K.flat(c, NIGHT, g => {      // the stamp, and what it bought
      dusk(g); const t3 = c.lt - c.word('three'), e = smooth(clamp(t3 / 0.3));
      g.save(); g.translate(W / 2, lerp(H * 0.47, H * 0.23, e)); g.scale(lerp(1, 0.55, e), lerp(1, 0.55, e)); HUD.stamp(g, 'SAVED\nFRI 4:07:31 PM', 0, 0, clamp((c.lt - 0.05) / 0.14), { size: 250, color: HUD.ORANGE, rot: -0.05 }); g.restore();
      if (t3 <= 0) return; const x0 = 330, x1 = 1590, y = H * 0.7, sw = (x1 - x0) / 3;
      for (let i = 0; i < 3; i++) {      // three seconds, one block each
        const k = ease.out(clamp((t3 - 0.1 - i * 0.16) / 0.14)); if (k <= 0) continue; const x = x0 + i * sw;
        g.save(); g.globalAlpha = k; g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(x + 4, y - 58, sw - 8, 116, 16); g.fill(); g.fillStyle = i === 2 ? RED : HUD.ORANGE; g.beginPath(); g.roundRect(x + 14, y - 48, sw - 28, 96, 10); g.fill(); g.restore();
        HUD.label(g, String(i + 1), x + sw / 2, y + 4, 84, { color: '#FFFFFF', pop: k });
      }
      const kk = ease.out(clamp(t3 / 0.14)); HUD.label(g, 'SAVE', x0 + 20, y - 124, 84, { pop: kk, align: 'left' }); HUD.label(g, '4:07:31', x0 + 20, y + 124, 62, { pop: kk, font: 'Elite', align: 'left' });
      const kv = ease.out(clamp((t3 - 0.58) / 0.14)); if (kv > 0) { vanIcon(g, x1 + 120, y - 6, 0.95 * kv); HUD.label(g, '4:07:34', x1 - 20, y + 124, 62, { pop: kv, font: 'Elite', color: RED, align: 'right' }); }
      HUD.label(g, '3 SECONDS', W / 2, H * 0.49, 150, { pop: ease.out(clamp((t3 - 0.28) / 0.14)) });
    }), 'the',
    c => {      // 4:07:34, one frame before
      fri(c, { tau: 2.93, turn: 1 }); const dev = K.dev, p0 = K.carry(dev.d, walkPh(dev.fig.root.position.z), 0); p0.head = [0, 46, 0]; dev.face('look').pose(p0);
      cam(c, [15.5, 1.15, -0.9], [24.3, 1.15, -2.2], 14, { push: 0.05, hand: 0 });
      return K.out(c, { focus: 8.9, blur: 4, range: 0.3, bloom: [0.6, 0.7, 0.84], exposure: 0.95, ...FROZEN }, g => { HUD.flash(g, 0.7 * (1 - c.lt / 0.2)); tag(g, 1, { tau: 3, bar: true }); }, { time: fz, focus: [HX, HZ] });
    });

  // ---- 097 "You run. Dev is twenty-five meters away." --------------------------------------------------------------------------------
  TL.line('l097',
    c => {      // he goes
      const u = c.u, s = 0.6 + 3.0 * Math.pow(u, 1.5), tau = 1.3 + 0.3 * u; fri(c, { tau, turn: 1 });
      const th = K.runner(s), p = K.runAt(3.7 + 1.2 * u), hd = th.w('headC');
      K.mia.face({ ...P.MIA.ask, eyeH: 0.15, lidDrop: 0 }).pose({ ...K.miaWait(K.mia.d), head: K.mia.eyes(hd) });
      cam(c, [p.x - 0.15, 0.85, p.z - 0.4], [hd.x, hd.y - 0.35, hd.z], 30, { shake: 0.02, hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => { const [x, y] = K.px(hd); HUD.speedLines(g, x, y, { n: 46, inner: 0.72, reach: 0.4, alpha: 0.45, seed: 3 + (c.f >> 1) }); rain(g, c, 0.16); tag(g, 1, { tau, bar: true }); });
    }, 'dev',
    c => {      // Dev, at the far kerb
      const tau = 1.65 + 0.1 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off();
      cam(c, [0.6, 1.66, 5.2], [24.3, 1.1, -3.9], 15, { push: 0.04, shake: 0.03 });
      return K.out(c, { focus: 25, blur: 3, range: 0.6 }, g => { rain(g, c, 0.12); tag(g, 1, { tau, bar: true }); });
    }, 'twenty',
    c => {      // the whole of it, from over the street
      const u = c.u, tau = 1.75 + 0.35 * u; fri(c, { tau, turn: 1 }); K.runner(3.4 + 3.2 * u);
      cam(c, [-14, 8.5, 2.2], [10, 0.3, 1.5], 36, { push: 0.03, hand: 0 });
      return K.out(c, {}, g => { rain(g, c, 0.1); HUD.saveRing(g, C, V(HX, 0.03, HZ), 0.75, { color: RED, width: 8 }); K.measure(g, V(TX, 0.2, TZ), V(HX, 0.05, HZ), '25 m', { k: 1.4 * ease.out(clamp((c.lt - 0.1) / 0.5)) }); tag(g, 1, { tau, bar: true }); });
    });

  // ---- 098 "Usain Bolt, in the fastest race ever run, needed two point nine seconds for his first twenty." ------------------------------
  const turf = g => HUD.backdrop(g, '#128C4A', '#0A5A30', { dots: true, seed: 7 });
  const track = (g, y0, y1, lanes = 4) => {      // a band of running track across the frame
    g.fillStyle = HUD.INK; g.fillRect(0, y0 - 10, W, y1 - y0 + 20); g.fillStyle = '#C9472F'; g.fillRect(0, y0, W, y1 - y0);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; for (let i = 0; i <= lanes; i++) { const y = lerp(y0 + 12, y1 - 12, i / lanes); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  };
  // a sprinter as a road-sign figure. x, y: his hips; s: scale; ph: phase of the stride
  const sprinter = (g, x, y, s, ph, col = GOLD) => {
    const a = TAU * ph, hip = [0, 0], sh = [46, -92], head = [70, -134];
    const leg = o => { const th = 0.95 * Math.sin(a + o), kn = [62 * Math.sin(th), 62 * Math.cos(th)], sa = th - 0.25 - 1.1 * Math.max(0, Math.sin(a + o - 1.2)); return [hip, kn, [kn[0] + 62 * Math.sin(sa), kn[1] + 62 * Math.cos(sa)]]; };
    const arm = o => { const th = Math.sin(a + o), el = [sh[0] + 44 * Math.sin(th), sh[1] + 44 * Math.cos(th)], fa = th + 1.3; return [sh, el, [el[0] + 40 * Math.sin(fa), el[1] + 40 * Math.cos(fa)]]; };
    g.save(); g.translate(x, y + 8 * s * Math.cos(2 * a)); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [c2, w, r] of [[HUD.INK, 44, 36], [col, 26, 27]]) {
      g.strokeStyle = c2; g.fillStyle = c2; g.lineWidth = w;
      for (const pts of [leg(0), leg(Math.PI), arm(Math.PI), arm(0), [hip, sh]]) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.stroke(); }
      g.beginPath(); g.arc(head[0], head[1], r, 0, TAU); g.fill();
    }
    g.restore();
  };
  const streaks = (g, x, y, n, t, seed = 1) => { g.save(); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < n; i++) { const q = (i * 0.618 + seed * 0.37) % 1, w = 120 + 260 * ((i * 0.37 + t * 3) % 1); g.fillRect(x - w - 60 - 200 * q, y - 260 + 520 * ((i * 0.283 + seed) % 1), w, 9); } g.restore(); };
  // ---- drawn insert (Miko style): the fastest race ever run, drawn on paper; his first twenty metres in 2.9 s ---------------------
  // a sprinter as a brush pictogram (no likeness): thick ink limbs over a marker body, phase ph of the stride
  const runner = (g, SK, x, y, s, ph, prog, sd) => {
    const a = Math.sin(ph * TAU), b = Math.cos(ph * TAU), P = (u, v) => [x + u * s, y + v * s];
    const hip = P(0, 0), sh = P(0.18, -0.62), head = P(0.3, -0.86);
    const lim = [[sh, P(0.18 + 0.32 * a, -0.42), P(0.38 + 0.3 * a, -0.5 + 0.12 * b)], [sh, P(0.18 - 0.32 * a, -0.42), P(-0.05 - 0.3 * a, -0.36 - 0.1 * b)],
      [hip, P(0.3 * a + 0.12, 0.3), P(0.3 * a - 0.12 + 0.1 * b, 0.62)], [hip, P(-0.3 * a + 0.12, 0.3), P(-0.3 * a - 0.12 - 0.1 * b, 0.62)]];
    SK.inks(g, [[hip, sh], ...lim], { w: s * 0.15, prog, seed: sd, color: SK.INK });
    SK.inks(g, [[hip, sh], ...lim], { w: s * 0.09, prog: SK.sub(prog, 0.3, 1), seed: sd + 1, color: SK.YELLOW, wob: 1 });
    if (prog > 0.5) { g.save(); g.fillStyle = SK.YELLOW; g.strokeStyle = SK.INK; g.lineWidth = s * 0.04; g.beginPath(); g.arc(head[0], head[1], s * 0.13 * SK.sub(prog, 0.5, 0.7), 0, TAU); g.fill(); g.stroke(); g.restore(); }
  };
  const boltInsert = c => {
    const t0 = K.time('l098', 'in') - 0.05, t = c.t - t0, SK = K.SK, sd = SK.boil(c.f), sub = SK.sub, tn = K.time('l098', 'needed') - t0;
    return K.flat(c, '#F8F1E4', g => {
      SK.paper(g, W, H, { color: '#EEF3E2', seed: 5 });
      const y0 = 700, x0 = 260, x20 = 1520;      // the track: start line, then twenty metres
      SK.marker(g, [[120, y0 - 40], [1800, y0 - 40], [1800, y0 + 120], [120, y0 + 120]], '#E0805C', sub(t, 0.1, 0.6), { seed: sd, alpha: 0.55 });
      SK.inks(g, [[[100, y0 - 40], [1820, y0 - 44]], [[100, y0 + 120], [1820, y0 + 124]], [[x0, y0 - 60], [x0, y0 + 140]]], { w: 7, prog: sub(t, 0, 0.45), seed: sd });
      SK.write(g, 'Berlin, 2009', 140, 170, { size: 80, align: 'left', prog: sub(t, 0.15, 0.5), seed: sd });
      SK.write(g, 'the fastest 100 m ever run', 140, 260, { size: 62, align: 'left', prog: sub(t, 0.35, 0.8), seed: sd });
      SK.bigNum(g, '9.58 s', 1560, 210, { size: 140, color: '#FFFFFF', prog: sub(t, 0.6, 0.8), seed: sd, rot: -0.04 });
      const k = clamp((t - tn) / 2.0), rx = lerp(x0 + 40, x20 + 60, 1 - Math.pow(1 - k, 1.6));      // the first twenty metres
      runner(g, SK, t < tn ? x0 + 40 : rx, y0 - 10, 260, t * 2.2, sub(t, 0.2, 0.7), sd);
      SK.ink(g, [[x20, y0 - 60], [x20, y0 + 140]], { w: 7, prog: sub(t, tn - 0.1, tn + 0.1), seed: sd + 4 });
      SK.write(g, '20 m', x20, y0 + 190, { size: 70, prog: sub(t, tn, tn + 0.25), seed: sd });
      SK.arrow(g, [x0, y0 + 220], [x20 - 10, y0 + 220], { prog: sub(t, tn, tn + 0.5), bend: -0.04, seed: sd, w: 7 });
      SK.bigNum(g, '2.9 s', 960, 470, { size: 190, prog: sub(t, tn + 0.35, tn + 0.55), seed: sd + 2 });
      SK.write(g, 'his first twenty', 960, 580, { size: 64, prog: sub(t, tn + 0.5, tn + 0.9), seed: sd });
    });
  };
  TL.line('l098',
    c => K.flat(c, '#0A5A30', g => {      // the fastest man there is
      turf(g); const t = c.lt, x = W * 0.19 + 50 * ease.out(clamp(t / 0.6)); streaks(g, x - 60, H * 0.56, 9, t); sprinter(g, x, H * 0.6, 2.4, 0.1 + t * 1.5);
      HUD.label(g, 'USAIN BOLT', W * 0.66, H * 0.42, 230, { pop: ease.out(clamp(t / 0.14)) }); HUD.label(g, 'THE FASTEST MAN EVER TIMED', W * 0.66, H * 0.61, 70, { color: GOLD, pop: ease.out(clamp((t - 0.14) / 0.14)) });
    }), 'in',
    boltInsert, 'needed',      // drawn insert (was the race card, then the first-twenty card)
    boltInsert);

  // ---- 099 "You're in wet sneakers, and you start by turning around." ----------------------------------------------------------------
  const uturn = (g, x, y, s, k) => {      // the sign for it
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s * k, s * k); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, w] of [[HUD.INK, 46], [HUD.ORANGE, 26]]) { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-60, 80); g.lineTo(-60, -10); g.arc(0, -10, 60, Math.PI, TAU); g.lineTo(60, 30); g.stroke(); g.beginPath(); g.moveTo(60, 96); g.lineTo(14, 34); g.lineTo(106, 34); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  };
  // a dial of the three seconds with the part already spent
  const dial = (g, x, y, r, spent, color) => {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,14,30,0.82)'; g.beginPath(); g.arc(0, 0, r + 16, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(spent / 3)); g.closePath(); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; g.beginPath(); g.moveTo(Math.cos(a) * (r - 26), Math.sin(a) * (r - 26)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    g.restore();
  };
  const r0 = K.runAt(3 * CYC), q0 = K.runAt(3 * CYC + 0.3), lf = runPose(0, { stride: 1.45 }).footL;
  const LAND = r0.clone().add(V(lf[0], 0, lf[2]).applyAxisAngle(V(0, 1, 0), Math.atan2(q0.x - r0.x, q0.z - r0.z))).setY(0);      // where his left foot comes down
  TL.line('l099',
    c => {      // a sneaker comes down in the gutter, at 0.4x
      const T0 = 0.38, dt = c.lt - T0, tau = 2.2 + 0.1 * c.lt; fri(c, { tau, turn: 1 }); const th = K.runner((3 + dt * 0.95) * CYC); th.opts = { wind: 0.6, swing: 0 };
      const sp = K.show('splash', LAND.x, 0.005, LAND.z); sp.update(dt * 0.42, { dir: [0.7, -0.2], k: 1 });
      cam(c, [LAND.x + 1.55, 0.07, LAND.z - 1.37], [LAND.x - 0.05, 0.16, LAND.z + 0.04], 26, { roll: -3, hand: 0.3 });
      return K.out(c, { focus: 2.07, blur: 6.5, range: 0.05, bloom: [0.45, 0.65, 0.88], vig: 0.4 }, g => { const [x, y] = K.px(LAND.clone().setY(0.03)); if (dt > 0) inkBurst(g, x, y, 60 + dt * 900, 150 + dt * 1500, 5, { n: 16, alpha: 0.9 * clamp(1 - dt / 0.22), color: '#F2F6FF', lw: 8 }); rain(g, c, 0.12); tag(g, 1, { tau, bar: true }); });
    }, 'and',
    c => {      // where every run starts: with his back to it
      const { th } = fri(c, { tau: 0.05, face: 'panic' }); th.pose(upF(th)); K.hold(th, 'L', TICKET, { glow: 0.3 });
      cam(c, [2.9, 1.55, 5.7], [TX, 1.3, TZ + 0.1], 30, { push: 0.08 });
      return K.out(c, { focus: 3.5, blur: 4, range: 0.5 }, g => { const k = ease.out(clamp((c.lt - 0.1) / 0.16)); uturn(g, W * 0.2, H * 0.84, 1.15, k); HUD.label(g, 'FACING THE WRONG WAY', W * 0.27, H * 0.85, 96, { align: 'left', pop: k }); tag(g, 1, { tau: 0.05, bar: true }); });
    }, 'turning',
    c => {      // the turn eats the first of it
      const q = clamp((c.lt - 0.08) / 0.55), k = ease.inOut(q), tau = 0.05 + 0.6 * q + 0.25 * clamp((c.lt - 0.63) / 0.5), { th } = fri(c, { tau, turn: k, face: 'panic' });
      const turned = { ...K.firm, head: [0, -28 * Math.sin(Math.PI * k), 0], chest: [6 * k, 0, 0] }; th.pose(turned);
      if (q >= 1) { const sr = 0.05 + 1.6 * Math.pow(clamp((c.lt - 0.63) / 0.5), 1.6); K.runner(sr, { lean: 24 }).pose(mixPose(turned, runPose(sr / CYC, { lean: 24, stride: 1.45 }), smooth(clamp((c.lt - 0.63) / 0.16)))); }
      cam(c, [2.5, 1.2, 3.4], [TX + 0.2, 1.12, TZ], 34, { push: 0.05 });
      return K.out(c, { focus: 3.7, blur: 3, range: 0.6 }, g => { dial(g, W * 0.78, H * 0.4, 150, 0.6 * q, q < 1 ? HUD.ORANGE : RED); clock(g, 0.6 * q, W * 0.78 + 50, H * 0.4 + 250, 130, { dec: 1, color: q < 1 ? '#FFFFFF' : RED }); rain(g, c, 0.12); tag(g, 1, { tau, bar: true }); }, { loadOut: 0.24 });
    });

  // ---- 100 "Load. You run faster. You're nine meters short." --------------------------------------------------------------------------
  TL.line('l100', again(2, 21), 'you',
    c => {      // faster
      const u = c.u, tau = 0.9 + 1.2 * u; fri(c, { tau, turn: 1 }); K.mia.off(); const th = K.runner(5.5 + 7.5 * u, { stride: 1.6, lean: 24 }), p = th.fig.root.position;
      cam(c, [p.x + 0.9, 1.15, Math.min(6.1, p.z + 3.2)], [p.x + 0.55, 1.0, p.z], 42, { shake: 0.03, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(p), blur: 3, range: 0.7 }, g => { HUD.speedLines(g, W * 1.45, H * 0.5, { n: 44, inner: 0.55, reach: 0.9, alpha: 0.4, seed: 3 + (c.f >> 1) }); rain(g, c, 0.16); tag(g, 2, { tau, bar: true }); });
    }, "you're",
    c => {      // 4:07:34. Nine metres
      const s = 17.1; fri(c, { tau: 2.97, turn: 1 }); K.runner(s, { stride: 1.6, lean: 24 }); const dev = K.dev, p0 = K.carry(dev.d, walkPh(dev.fig.root.position.z), 0); p0.head = [0, 46, 0]; dev.face('look').pose(p0);
      cam(c, [9.0, 3.4, 3.4], [20.5, 0.6, -1.0], 36, { push: 0.04, hand: 0 });
      return K.out(c, { bloom: [0.55, 0.7, 0.86], ...FROZEN }, g => { HUD.flash(g, 0.8 * (1 - c.lt / 0.25)); HUD.saveRing(g, C, V(HX, 0.03, HZ), 0.75, { color: RED, width: 8 }); K.measure(g, K.runAt(s).setY(0.05), V(HX, 0.05, HZ), '9 m', { k: 1.4 * ease.out(clamp((c.lt - 0.2) / 0.4)), size: 130, dy: -84 }); tag(g, 2, { tau: 3, bar: true }); }, { time: fz, loadOut: 0.24 });
    });

  // ---- 101 "Load. You don't run. You yell his name." ----------------------------------------------------------------------------------
  TL.line('l101', again(3, 20), 'you',
    c => {      // this time his feet stay where they are
      const tau = 0.9 + 0.2 * c.lt; fri(c, { tau, turn: lerp(0.72, 1, ease.out(clamp(c.lt / 0.3))), face: 'resolve' });
      cam(c, [0.75, 0.24, 4.75], [TX + 0.05, 0.32, TZ - 0.02], 30, { push: 0.1 });
      return K.out(c, { focus: 1.5, blur: 6, range: 0.1 }, g => { rain(g, c, 0.1); tag(g, 3, { tau, bar: true }); });
    }, 'you#2',
    c => {      // he yells
      const y = c.lt - 0.12, tau = 1.15 + 0.25 * c.lt, { th } = fri(c, { tau, turn: 1, face: y > 0 ? 'shout' : 'resolve' }), k = ease.out(clamp(c.lt / 0.14));
      const lean = { ...K.firm, chest: [11, 0, 0], head: [-9, 0, 0] }; th.pose(lean); const hl = th.fig.J.headC;
      th.pose(mixPose(K.firm, { ...lean, handL: [hl.x + 0.1, hl.y - 0.085, hl.z + 0.1], elbowL: [1, -0.5, 0.2], fingersL: [-0.25, 0.45, 0.85], palmL: [-1, 0, 0.2], curlL: 0.25 }, k));
      const hd = th.w('headC'); cam(c, [1.3, 1.42, 5.75], [hd.x + 0.15, hd.y - 0.06, hd.z - 0.1], 28, { push: 0.1, shake: 0.03, decay: 4, from: 0.12 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => { const [x, yy] = K.px(hd); if (y > 0) HUD.speedLines(g, x + 60, yy + 40, { n: 40, inner: 0.5, reach: 0.5, alpha: 0.5 * Math.exp(-y * 2.2), seed: 5 + (c.f >> 1) }); HUD.bigWord(g, 'DEV!', W * 0.76, H * 0.3, y, { size: 300, seed: 2, f: c.f }); tag(g, 3, { tau, bar: true }); });
    });

  // ---- 102 "Dev hears you. Dev stops. Dev turns around to wave, in the middle of the lane." -------------------------------------------
  const glare = (g, a) => { const gr = g.createLinearGradient(W, 0, W * 0.3, 0); gr.addColorStop(0, `rgba(255,196,120,${a})`); gr.addColorStop(1, 'rgba(255,196,120,0)'); g.save(); g.fillStyle = gr; g.globalCompositeOperation = 'screen'; g.fillRect(0, 0, W, H); g.restore(); };
  const tWhite = T('l102', 'in') + 1.2;      // the van arrives
  TL.line('l102',
    c => {      // on the crosswalk: a voice he knows
      const k = smooth(clamp((c.lt - 0.3) / 0.35)), dz = lerp(-3.3, DZ - 0.4, c.u), tau = 2.0 + 0.2 * c.u; fri(c, { tau, turn: 1 });
      const dev = K.dev.at(HX, dz, 0, 0).face(lerpE(P.DEV.hum, P.DEV.look, k)), p0 = K.carry(dev.d, walkPh(dz), 0); p0.head = [lerp(10, 0, k), lerp(4, -52, k), 0]; dev.pose(p0);
      const hd = dev.w('headC'); cam(c, [HX - 0.75, 1.4, dz + 2.1], [hd.x, hd.y - 0.05, hd.z], 26, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => {
        glare(g, 0.12 + 0.1 * c.u); const [x, y] = K.px(hd); HUD.label(g, 'DEV!', lerp(-320, 300, ease.out(clamp(c.lt / 0.3))), H * 0.76, 150, { rot: -0.1 });
        HUD.label(g, '!', x + 250, y - 190, 230, { color: HUD.ORANGE, pop: ease.out(clamp((c.lt - 0.34) / 0.12)) }); rain(g, c, 0.12); tag(g, 3, { tau, bar: true });
      }, { focus: [HX, dz] });
    }, 'dev#2',
    c => {      // his sneakers stop on the paint
      const k = ease.out(clamp(c.lt / 0.45)), dz = lerp(DZ - 0.4, DZ, k), tau = 2.2 + 0.2 * c.u; fri(c, { tau, turn: 1 });
      const dev = K.dev.at(HX, dz, 0, 0).face('look'); dev.pose(mixPose(K.carry(dev.d, walkPh(dz), 0), devStand(dev.d), k));
      cam(c, [HX - 1.05, 0.2, DZ + 1.3], [HX, 0.15, DZ], 30, { push: 0.1 });
      return K.out(c, { focus: 1.67, blur: 6, range: 0.1 }, g => { glare(g, 0.2 + 0.2 * c.u); rain(g, c, 0.1); tag(g, 3, { tau, bar: true }); }, { focus: [HX, DZ] });
    }, 'dev#3',
    c => {      // he turns to the voice, and waves the burrito with the name on it
      const k = ease.inOut(clamp(c.lt / 0.5)), w = smooth(clamp((c.lt - 0.4) / 0.25)), tau = lerp(2.5, 2.9, c.u), { van, vx } = fri(c, { tau, turn: 1 }); K.theo.off(); van.update(c.t, { dist: LOOP.vanV * tau, speed: LOOP.vanV, lights: 1 });
      const dev = K.dev.at(HX, DZ, -72 * k, 0).face(lerpE(P.DEV.look, P.DEV.happy, w)); dev.pose(mixPose(devStand(dev.d), devWave(dev.d, c.lt), w));
      K.brick.face('fear').pose({ ...K.brickWait(K.brick.d), head: K.brick.eyes(V(vx - LOOP.vanFront, 1.3, ST.vanZ)) });
      cam(c, [0.4, 1.62, 5.1], [HX - 0.2, 1.55, DZ], 8, { push: 0.05, shake: 0.02 });
      return K.out(c, { focus: 25, blur: 4, range: 0.5, bloom: [0.55, 0.7, 0.86] }, g => { rain(g, c, 0.1); tag(g, 3, { tau, bar: true }); }, { focus: [HX, DZ] });
    }, 'in',
    c => {      // in the middle of the lane
      const tau = lerp(2.72, 3.0, clamp(c.lt / 1.2)), { vx } = fri(c, { tau, turn: 1 }); const dev = K.dev.at(HX, DZ, -72, 0).face('happy'); dev.pose(devWave(dev.d, c.lt + 1.3));
      K.brick.face('fear').pose({ ...K.brickWait(K.brick.d), head: K.brick.eyes(V(vx - LOOP.vanFront, 1.3, ST.vanZ)) });
      cam(c, [HX - 5.2, 4.4, DZ + 5.2], [HX - 0.7, 0.8, DZ + 0.1], 30, { push: 0.08, hand: 0.3 });
      return K.out(c, { bloom: [0.4, 0.6, 0.93], exposure: 0.8 }, g => { rain(g, c, 0.08); tag(g, 3, { tau, bar: true }); HUD.flash(g, smooth(clamp((c.lt - 1.12) / 0.12))); }, { focus: [HX, DZ] });
    });

  // ---- 103 "You never yell his name again." -------------------------------------------------------------------------------------------
  TL.line('l103',
    c => {      // load four: a hand over his own mouth
      const tau = 0.4 + 0.15 * c.lt, { th } = fri(c, { tau, face: 'dread' }), base = { ...K.firm, chest: [3, 0, 0], head: [2, -10, 0] }; th.pose(base); const hl = th.fig.J.headC;
      th.pose({ ...base, handL: [hl.x + 0.068, hl.y - 0.124, hl.z + 0.19], elbowL: [1, -1, 0.3], fingersL: [-1, 0.2, -0.1], palmL: [0, 0, -1], curlL: 0.12 });
      const hd = th.w('headC'); cam(c, [-2.05, 1.5, 5.2], [hd.x, hd.y - 0.03, hd.z], 20, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { HUD.bubble(g, 'Save what?', 330, H * 0.62, { tx: 40, ty: H * 0.74, k: clamp((c.lt - 0.3) / 0.12), size: 70 }); tag(g, 4, { t: c.lt - 0.2, tau }); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.3))); });
    }, 0.55,
    c => {      // and again, and again: the same street from across it
      const j = Math.floor(c.lt / 0.24), u = (c.lt / 0.24) % 1, tau = 0.2 + 2.7 * u, { th } = fri(c, { tau, turn: u > 0.14 ? 1 : 0 });
      if (u > 0.14) K.runner(0.3 + 6 * (u - 0.14), { stride: 1.6, lean: 24 }); else { th.pose(upF(th)); K.hold(th, 'L', TICKET, { glow: 0.3 }); }
      cam(c, [2.6, 2.3, -4.7], [2.0, 2.1, 5.5], 32, { push: 0.05, hand: 0 });
      return K.out(c, { bloom: [0.5, 0.65, 0.88] }, g => { rain(g, c, 0.14); HUD.flash(g, 0.45 * (1 - u / 0.14)); tag(g, 5 + j, { t: u * 0.24, tau, bar: true }); });
    });

  // ---- sound -------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, cuesAt = (t, sfx, o = {}) => K.cues.push({ t: +t.toFixed(3), sfx, ...o });
  s('l093', { at: 0.3 }, 'rain', { to: T('l098', 0) - 0.15, gain: 1.6 }); s('l099', { at: -0.1 }, 'rain', { to: T('l104', 0) - 0.1, gain: 1.6 });
  s('l093', { at: 0.5 }, 'inhale', { dur: 0.55, gain: 0.5 }); s('l093', 'say', 'rewind', { dt: 0.3, dur: 0.5, gain: 0.5 }); s('l093', 'say', 'load', { dt: 0.4 });
  s('l094', { at: 0 }, 'music', { id: 'mystery', to: T('l097', 0) - 0.2, gain: 1.0 }); s('l094', { at: 0.1 }, 'pluck', { gain: 0.5 }); s('l094', 'says', 'heart');
  s('l095', { at: 0.1 }, 'heart'); s('l095', 'and', 'paper'); s('l095', 'and', 'heart', { dt: 0.2 }); s('l095', 'what', 'heart'); s('l095', 'what', 'horn', { dt: 0.2, gain: 0.3 });
  s('l096', { at: 0.05 }, 'thud', { gain: 0.6 }); for (const i of [0, 1, 2]) s('l096', 'three', 'tick', { dt: 0.1 + i * 0.16 }); s('l096', 'the', 'impact', { dt: 0.05, gain: 0.45 }); s('l096', 'the', 'freeze', { dt: 0.15 });
  s('l097', { at: -0.15 }, 'music', { id: 'hook', to: T('l100', 0) - 0.45, gain: 1.05 }); s('l100', { at: 0 }, 'music', { id: 'hook', to: T('l101', 0) - 0.42, gain: 1.05 }); s('l101', { at: 0 }, 'music', { id: 'hook', to: tWhite, gain: 1.05 }); s('l097', { at: -0.1 }, 'whoosh', { gain: 0.6 }); for (const at of [0.05, 0.32, 0.56, 0.78]) s('l097', { at }, 'step', { gain: 0.7 });
  s('l097', 'dev', 'heart'); for (const i of [0, 1, 2, 3, 4, 5]) s('l097', 'twenty', 'step', { dt: 0.1 + i * 0.24, gain: 0.5 });
  s('l098', { at: -0.1 }, 'whoosh', { gain: 0.45 }); s('l098', 'in', 'scribble', { dur: 0.7, dt: -0.05 }); s('l098', 'needed', 'scribble', { dur: 0.5 }); s('l098', 'in', 'whoosh', { gain: 0.45 }); s('l098', 'in', 'odometer', { dt: 0.15, gain: 0.55 }); s('l098', 'needed', 'ding', { dt: -0.5, gain: 0.6 }); s('l098', 'needed', 'whoosh', { gain: 0.45 });
  s('l098', 'seconds', 'ding', { dt: -0.1, gain: 0.6 }); s('l098', 'twenty', 'blip', { dt: 0.15 });
  s('l099', { at: 0.25 }, 'splash'); s('l099', 'and', 'pluck', { dt: 0.1, gain: 0.5 }); s('l099', 'turning', 'squeak', { dt: 0.08 }); s('l099', 'turning', 'tick', { dt: 0.63 });
  s('l100', { at: -0.42 }, 'load'); s('l100', { at: 0 }, 'pluck', { gain: 0.5 }); s('l100', 'you', 'whoosh', { gain: 0.6 }); for (const i of [0, 1, 2, 3, 4, 5]) s('l100', 'you', 'step', { dt: 0.06 + i * 0.19, gain: 0.7 });
  s('l100', "you're", 'impact', { gain: 0.4 }); s('l100', "you're", 'freeze', { dt: 0.1 });
  s('l101', { at: -0.4 }, 'load'); s('l101', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l101', 'you', 'squeak', { dt: 0.1 }); s('l101', 'you#2', 'boom', { dt: 0.17, gain: 0.5 }); s('l101', 'you#2', 'whoosh', { dt: 0.12, gain: 0.6 });
  s('l102', { at: 0.3 }, 'blip'); s('l102', 'dev#2', 'squeak', { dt: 0.2 }); s('l102', 'dev#3', 'horn', { dt: 0.3, gain: 0.7 }); s('l102', 'dev#3', 'van', { dt: 0.1, dur: tWhite - T('l102', 'dev#3') - 0.1, gain: 0.45, close: 1 });
  s('l102', 'in', 'riser', { dur: 1.1, gain: 0.4 }); cuesAt(tWhite, 'impact', { gain: 0.5 }); cuesAt(tWhite + 0.12, 'freeze');
  s('l103', { at: -0.35 }, 'load'); s('l103', { at: 0.28 }, 'pluck', { gain: 0.5 }); s('l103', { at: 0.5 }, 'heart'); s('l103', { at: 1.0 }, 'heart');
  for (let i = 0; i < 6; i++) s('l103', 0.55, 'tick', { dt: i * 0.24 });
}
