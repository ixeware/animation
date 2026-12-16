// I · Nine dollars an hour (lines 014-027): four years earlier. His first round lasts 0.4 s; who he is; the rent; dryer No. 7 prints the
// ad; the Room, the schedule and the arithmetic of a school day (41 days, 20 years, 82 years); the eleven Targets before him.
import { V, THREE, A, HUD, CH, FX, W, H, DEG, TAU, clamp, lerp, smooth, ease, pulse, srand, rr, LM, ST, standPose, walkPose, pocketPose, speedLines, burstStar } from './kit.js';
import { glow } from '../../world/street.js';

const KEY = [-0.7, 0.45, 0.55], BOARD = '#27332F', RED_INK = '#7A1F2B';
const pocketArms = d => { const p = pocketPose(d); return { handL: p.handL, handR: p.handR, elbowL: p.elbowL, elbowR: p.elbowR, fingersL: p.fingersL, fingersR: p.fingersR, curlL: p.curlL, curlR: p.curlR }; };

// ---- 2D pieces ------------------------------------------------------------------------------------------------------------------
// a wall clock: hh:mm, k 0..1 pops it in, label under it
function clock(g, x, y, r, hh, mm, k, label = null) {
  if (k <= 0) return;
  const s = lerp(1.45, 1, ease.out(clamp(k)));
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(27,21,36,0.45)'; g.beginPath(); g.arc(r * 0.07, r * 0.09, r * 1.04, 0, TAU); g.fill();
  g.fillStyle = HUD.PAPER; g.strokeStyle = HUD.INK; g.lineWidth = r * 0.13; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.lineWidth = r * (i % 3 ? 0.04 : 0.08); g.beginPath(); g.moveTo(Math.sin(a) * r * 0.74, -Math.cos(a) * r * 0.74); g.lineTo(Math.sin(a) * r * 0.86, -Math.cos(a) * r * 0.86); g.stroke(); }
  const ha = ((hh % 12) + mm / 60) / 12 * TAU, ma = mm / 60 * TAU;
  g.lineWidth = r * 0.11; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(ha) * r * 0.48, -Math.cos(ha) * r * 0.48); g.stroke();
  g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(ma) * r * 0.74, -Math.cos(ma) * r * 0.74); g.stroke();
  g.fillStyle = HUD.ORANGE; g.beginPath(); g.arc(0, 0, r * 0.09, 0, TAU); g.fill();
  g.restore();
  if (label) HUD.label(g, label, x, y + r * 1.62, r * 0.6, { pop: clamp(k) });
}
// a rent bill on the counter; k: it lands (0..1), st: its PAST DUE stamp (0..1)
function bill(g, x, y, rot, month, k, st) {
  if (k <= 0) return;
  const s = lerp(1.3, 1, ease.out(clamp(k / 0.6))), w = 520, h = 640;
  g.save(); g.translate(x, y); g.rotate(rot + (1 - ease.out(clamp(k / 0.6))) * 0.25); g.scale(s, s); g.globalAlpha = clamp(k * 5);
  g.fillStyle = 'rgba(10,6,8,0.42)'; g.fillRect(-w / 2 + 16, -h / 2 + 22, w, h);
  g.fillStyle = '#F6F1E4'; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = '#22386E'; g.fillRect(-w / 2, -h / 2, w, 92);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.font = '46px Anton'; g.fillText('HARBOR HILL PROPERTIES', 0, -h / 2 + 47);
  g.fillStyle = HUD.INK; g.font = '40px Elite'; g.fillText("JUNE'S LAUNDROMAT", 0, -h / 2 + 152); g.fillText('GULL STREET', 0, -h / 2 + 198);
  g.fillRect(-w / 2 + 48, -h / 2 + 236, w - 96, 4);
  const row = (a, b, yy) => { g.textAlign = 'left'; g.fillText(a, -w / 2 + 48, yy); g.textAlign = 'right'; g.fillText(b, w / 2 - 48, yy); };
  g.font = '44px Elite'; row('RENT', month, -h / 2 + 300); row('DUE', '$2,400.00', -h / 2 + 370); row('PAID', '$0.00', -h / 2 + 440);
  g.fillStyle = 'rgba(27,21,36,0.25)'; for (let i = 0; i < 4; i++) g.fillRect(-w / 2 + 48, -h / 2 + 500 + i * 28, w - 96 - (i % 2) * 120, 8);
  g.restore();
  if (st > 0) HUD.stamp(g, 'PAST DUE', x + 10, y + 120, st, { size: 96, rot: rot - 0.16 });
}
// the ticket from dryer No. 7: typed[i] 0..1 types its four lines, hand[i] 0..1 writes the two lines underneath in another ink
const TYPED = [['TARGET WANTED.', 'Anton', 96], ['HARBOR HILL ACADEMY', 'Elite', 60], ['$9.00 AN HOUR', 'Elite', 60], ['NO POWER REQUIRED.', 'Elite', 60]];
const HAND = ['You will not age.', 'You will not forget.'];
export function ticket(g, x, y, s, { typed = [1, 1, 1, 1], hand = [0, 0], rot = -0.02 } = {}) {
  const w = 860, h = 1440;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(8,4,6,0.5)'; g.fillRect(-w / 2 + 22, 30, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#F7EFD9'); gr.addColorStop(1, '#EDE0BE'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(-w / 2, 18); for (let i = 0; i <= 20; i++) g.lineTo(-w / 2 + i * w / 20, i % 2 ? 0 : 18); g.lineTo(w / 2, h); g.lineTo(-w / 2, h); g.closePath(); g.fill();
  const r = srand(7); for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(150,120,70,${rr(r, 0.04, 0.12)})`; g.beginPath(); g.arc(rr(r, -w / 2, w / 2), rr(r, 20, h), rr(r, 1, 5), 0, TAU); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#6D6A78'; g.font = '44px Bebas'; g.fillText('DRYER No. 7  ·  JUNE’S LAUNDROMAT', 0, 78);
  g.fillStyle = 'rgba(27,21,36,0.5)'; for (let i = 0; i < 26; i++) g.fillRect(-w / 2 + 50 + i * 30.5, 118, 16, 4);
  TYPED.forEach(([txt, font, size], i) => {
    const n = Math.floor(txt.length * clamp(typed[i]) + 1e-6); if (!n) return;
    g.fillStyle = i === 0 ? HUD.INK : '#2A2733'; g.font = `${size}px ${font}`; g.textAlign = 'left';
    const full = g.measureText(txt).width; g.fillText(txt.slice(0, n), -full / 2, i === 0 ? 220 : 340 + (i - 1) * 96);
  });
  g.fillStyle = 'rgba(27,21,36,0.35)'; for (let i = 0; i < 26; i++) g.fillRect(-w / 2 + 50 + i * 30.5, 640, 16, 4);
  // the other ink: a hand with a fountain pen, written left to right
  HAND.forEach((txt, i) => {
    const k = clamp(hand[i]); if (k <= 0) return;
    g.save(); g.font = '104px Caveat'; g.textAlign = 'left'; const tw = g.measureText(txt).width, x0 = -tw / 2 - 10 + i * 22, yy = 800 + i * 150;
    g.beginPath(); g.rect(x0 - 20, yy - 90, (tw + 40) * k, 180); g.clip();
    g.fillStyle = RED_INK; g.translate(x0, yy); g.rotate(-0.035); g.fillText(txt, 0, 0);
    g.restore();
  });
  g.restore();
}
// the light of the dryer on a dark counter, behind the 2D inserts of the ticket
function nightBack(g, glowK = 1) {
  const gr = g.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.5, W * 0.75);
  gr.addColorStop(0, `rgba(${Math.round(lerp(70, 150, glowK))},${Math.round(lerp(50, 82, glowK))},40,1)`); gr.addColorStop(0.55, '#3A2422'); gr.addColorStop(1, '#140D12');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
// a Target's bib pinned to the cork: n, how long he lasted, crossed out (x 0..1)
function bibCard(g, x, y, n, tag, k, x0, { fresh = 0 } = {}) {
  if (k <= 0) return;
  const s = lerp(1.25, 1, ease.out(clamp(k / 0.5)));
  g.save(); g.translate(x, y); g.rotate(((n * 37) % 9 - 4) * 0.012); g.scale(s, s); g.globalAlpha = clamp(k * 4);
  g.fillStyle = 'rgba(30,16,10,0.4)'; g.fillRect(-74, -92, 160, 196);
  g.fillStyle = fresh ? '#E4E6EF' : '#B9BAC6'; g.fillRect(-82, -100, 164, 196);
  g.strokeStyle = HUD.INK; g.lineWidth = 6; g.strokeRect(-82, -100, 164, 196);
  g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, -30, 40, 0, TAU); g.fill(); g.fillStyle = fresh ? '#E4E6EF' : '#B9BAC6'; g.beginPath(); g.arc(0, -30, 27, 0, TAU); g.fill();
  g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, -30, 13, 0, TAU); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '30px Anton'; g.fillText('TARGET', 0, 30); g.font = '58px Marker'; g.fillText(String(n), 0, 72);
  g.fillStyle = '#C0392B'; g.beginPath(); g.arc(0, -96, 11, 0, TAU); g.fill();
  if (tag) { g.fillStyle = '#F4ECD6'; g.fillRect(-64, 112, 128, 44); g.fillStyle = HUD.INK; g.font = '34px Marker'; g.fillText(tag, 0, 135); }
  g.restore();
  if (x0 > 0) { g.save(); g.translate(x, y); for (const [a, b, i] of [[[-80, -90], [80, 100], 0], [[80, -90], [-80, 100], 1]]) CH.line(g, [a, [lerp(a[0], b[0], 0.5) + 6, lerp(a[1], b[1], 0.5)], b], { w: 15, prog: clamp(x0 * 2 - i), seed: n * 3 + i, wob: 2 }); g.restore(); }
}
const CORK = (g, seed = 3) => {
  g.fillStyle = '#A87A4E'; g.fillRect(0, 0, W, H); const r = srand(seed);
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,40,20,0.22)' : 'rgba(230,190,140,0.18)'; g.fillRect(r() * W, r() * H, rr(r, 2, 7), rr(r, 2, 6)); }
  g.fillStyle = 'rgba(30,16,10,0.55)'; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 26, W, 26);
};

export function add(K) {
  const TL = K.TL;
  const roomIn = c => { const rm = K.in(c, 'room', { near: 0.3 }); K.hands(true); return rm; };
  const standTheo = (face = 'neutral') => { const th = K.theo.at(0, 0, 180).face(face), d = th.d; th.pose({ ...standPose(d, { lean: -2 }), curlL: 0.35, curlR: 0.35 }); return th; };
  const punchPose = (d, k) => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: lerp(-4, 14, k) }), hip: [0, d.hipH - 0.05, lerp(-0.05, 0.12, k)], handR: [-0.12, sh.shY - 0.02, lerp(0.15, sh.arm + 0.12, k)], elbowR: [-1, -0.3, 0], fingersR: [0, 0.2, 1], palmR: [1, 0, 0], curlR: 1, handL: [0.16, sh.shY - 0.1, 0.22], elbowL: [1, -0.6, 0], curlL: 1, footL: [d.hipW + 0.05, d.ankleH, 0.3], footR: [-d.hipW - 0.05, d.ankleH, -0.3], head: [6, 0, 0] }; };
  // thrown: arms up and out, knees bent
  const flungPose = d => { const sh = A.dimsOf(d); return { ...standPose(d, { lean: -10 }), handL: [sh.sx + 0.32, sh.shY + 0.22, -0.1], handR: [-sh.sx - 0.32, sh.shY + 0.28, -0.06], elbowL: [1, 0.2, -0.4], elbowR: [-1, 0.2, -0.4], curlL: 0.2, curlR: 0.2, footL: [d.hipW + 0.08, d.ankleH + 0.25, 0.28], footR: [-d.hipW - 0.06, d.ankleH + 0.1, 0.12], kneeL: [0, 0.3, 1], kneeR: [0, 0.3, 1], head: [-14, 0, 0] }; };
  const roundTag = (g, n) => HUD.label(g, 'ROUND ' + n.toLocaleString('en-US'), W - 330, 116, 84, { rot: -0.03 });

  // ---- 014  Four years earlier, you last four tenths of a second. --------------------------------------------------------------------
  const early = c => {
    roomIn(c);
    standTheo('neutral');
    const w = ease.out(clamp(c.lt / 1.0));
    K.hog.at(0, lerp(-2.6, -1.15, w), 0).face('grin').pose(w < 1 ? walkPose(K.hog.d, c.lt * 1.5, {}) : punchPose(K.hog.d, 0));
    K.cam(c, [4.9, 1.3, -0.35], [0, 1.0, -0.6], 32, { drift: [0, 0, -0.35] });
    return K.out(c, {}, g => { HUD.title(g, 'FOUR YEARS EARLIER', c.lt - 0.1, { x: W * 0.31, y: H * 0.13, size: 100 }); roundTag(g, 1); });
  };
  const fly = c => {
    roomIn(c);
    const HT = 0.2, k = c.lt < HT ? ease.in(clamp(c.lt / HT)) : 1 - 0.35 * ease.out(clamp((c.lt - HT) / 0.6));
    K.hog.at(0, -1.15, 0).face('grin').pose(punchPose(K.hog.d, k));
    const th = K.theo.face(c.lt < HT ? 'neutral' : 'scream'), d = th.d, u = clamp((c.lt - HT) / 0.72), e = ease.out(u);
    // the middle of him flies back along +Z and flips once; then he slides on his back
    const slide = ease.out(clamp((c.lt - HT - 0.72) / 0.5)), P = V(0, 0, 0);
    if (c.lt < HT) { th.at(0, 0, 180).pose({ ...standPose(d, { lean: -2 }), curlL: 0.35, curlR: 0.35 }); }
    else {
      const rx = u < 1 ? -450 * e : -450, mid = V(0, 0.9, 0);
      P.set(0, u < 1 ? lerp(0.95, 0.2, u) + 0.9 * Math.sin(Math.PI * u) : 0.2, u < 1 ? lerp(0.05, 6.2, e) : 6.2 + 1.6 * slide);
      const off = mid.clone().applyEuler(new THREE.Euler(rx * DEG, Math.PI, 0, 'YXZ'));
      th.at(P.x - off.x, P.z - off.z, 180, P.y - off.y).tilt(rx, 0).pose(flungPose(d));
    }
    const zc = c.lt < HT ? -0.4 : lerp(-0.4, P.z * 0.8, smooth(clamp((c.lt - HT) / 0.3)));
    K.cam(c, [6.8, 1.35, zc + 0.3], [0, 0.9, zc], 40, { shake: 0.07, decay: 4, from: HT });
    return K.out(c, {}, g => {
      if (c.lt >= HT && c.lt < HT + 0.12) { const [x, y] = K.px(V(0, 1.55, -0.25)); burstStar(g, x, y, 250, 7, { fill: '#FFFFFF', stroke: HUD.INK, lw: 8 }); }
      if (c.lt > HT && c.lt < HT + 0.6) { const [x, y] = K.px(P); speedLines(g, x, y, { n: 40, inner: 0.3, reach: 0.9, alpha: 0.45, seed: 3 + (c.f >> 1) }); }
      roundTag(g, 1);
      HUD.stamp(g, '0.4 SECONDS', W * 0.5, H * 0.8, clamp((c.lt - c.word('tenths')) / 0.18), { size: 120, rot: -0.06 });
    }, { flash: 0.6 * pulse(c.lt, HT, 0.08) });
  };
  TL.line('l014', early, 'you', fly);

  // ---- 015  Your name is Theo. You are sixteen, and in Harbor Hill everybody has a power except you. -----------------------------------
  const TH0 = V(-0.6, 0.15, 5.5);
  const streetIn = c => { const sr = K.in(c, 'street', { near: 0.3 }); sr.hydrant.position.set(...ST.hydrant); sr.hydrant.rotation.set(0, 0, 0); return sr; };
  const theoStreet = (face = 'deadpan', head = [0, 0, 0]) => { const th = K.theo.at(TH0.x, TH0.z, 180, TH0.y).face(face); th.pose(K.pocket({ head })); return th; };
  const idTheo = c => {
    streetIn(c);
    const th = theoStreet('deadpan'), hd = th.w('headC');
    K.cam(c, [hd.x + 0.25, hd.y + 0.05, hd.z - 1.9], [hd.x, hd.y - 0.08, hd.z], 30, { push: 0.08 });
    return K.out(c, {}, g => HUD.nameCard(g, 'THEO', '16  ·  POWER: NONE', c.lt - 0.15, { y: H - 300 }), { key: KEY });
  };
  const town = c => {
    const sr = streetIn(c), t = c.t, sh = A.dimsOf(K.s0.d);
    const th = theoStreet('deadpan', [-8, -10, 0]);
    // fire: a boy walks past with a flame in his palm
    const fx = lerp(2.3, 1.0, c.u), fz = 4.85, fire = K.s0.at(fx, fz, -90, ST.CURB).face('grin');
    fire.pose({ ...walkPose(fire.d, c.lt * 1.4, {}), handR: [-0.16, sh.shY - 0.12, 0.32], elbowR: [-1, -0.6, 0], palmR: [0, 1, 0], fingersR: [0, 0.3, 1], curlR: 0.15, spreadR: 0.9 });
    const palm = fire.w('wrR');
    FX.column(sr.cloud, t, V(palm.x - 0.02, palm.y + 0.08, palm.z), { rate: 44, rise: 1.15, spread: 0.055, size: 0.12, life: 0.55, heat: 1.4, cool: 0.9, tone: FX.TONES.soot, ink: 0, grow: 1.3, lean: [0.2, 0] });
    // flight: a girl crosses the sky above the street
    const fl = K.s2.at(lerp(8, -5, clamp((c.lt - 0.5) / (c.dur - 0.3))), 3.4, -90, 2.3 + 0.08 * Math.sin(c.lt * 5)).tilt(78, 0).face('grin'), fd = fl.d, fsh = A.dimsOf(fd);
    fl.pose({ ...standPose(fd, {}), handL: [0.1, fsh.shY + 0.55, 0.06], handR: [-0.1, fsh.shY + 0.55, 0.06], elbowL: [0.3, 1, 0], elbowR: [-0.3, 1, 0], curlL: 0.8, curlR: 0.8, footL: [fd.hipW * 0.5, fd.ankleH, -0.05], footR: [-fd.hipW * 0.5, fd.ankleH + 0.06, -0.12] });
    // telekinesis: a girl lifts the hydrant off the kerb
    const tk = K.s3.at(4.55, 4.6, -90, ST.CURB).face('strain'), tsh = A.dimsOf(tk.d), lift = ease.inOut(clamp((c.lt - 0.2) / 1.2));
    tk.pose({ ...standPose(tk.d, { lean: -4 }), handR: [-0.2, tsh.shY + 0.05, tsh.arm * 0.85], elbowR: [-1, -0.2, 0], palmR: [0, 0, 1], fingersR: [0, 1, 0.3], curlR: 0.05, spreadR: 1 });
    const hy = sr.hydrant; hy.position.set(ST.hydrant[0], ST.hydrant[1] + 0.95 * lift, ST.hydrant[2]); hy.rotation.set(0.25 * lift, c.lt * 0.9, -0.2 * lift);
    K.give('tkglow', () => glow('#7CFFB0', 1.6, 1.3), sr.scene, [ST.hydrant[0], ST.hydrant[1] + 0.95 * lift + 0.4, ST.hydrant[2]], [0, 0, 0], 0.8 + 0.25 * lift);
    K.cam(c, [2.0, 1.55, -0.3], [2.0, 1.75, 5.0], 50, { drift: [-0.5, 0, 0] });
    return K.out(c, {}, g => {
      const tag = (txt, p, dy, at, col) => { const [x, y] = K.px(p); HUD.label(g, txt, clamp(x, 240, W - 240), Math.max(70, y - dy), 54, { color: col, pop: clamp((c.lt - at) / 0.2) }); };
      const e1 = c.word('everybody') - 0.1;
      tag('FIRE', fire.w('headC'), 110, e1, '#FFB347'); tag('FLIGHT', fl.w('headC'), 90, e1 + 0.12, '#9AD8FF'); tag('TELEKINESIS', tk.w('headC'), 110, e1 + 0.24, '#8CF5B8');
      const [x, y] = K.px(th.w('headC')); HUD.label(g, 'NONE', x, y - 120, 60, { color: '#C9C9D6', pop: clamp((c.lt - c.word('except')) / 0.2), rot: 0.04 });
    }, { key: KEY });
  };
  TL.line('l015', idTheo, 'and', town);

  // ---- 016  Your grandmother's laundromat is three months behind on rent. --------------------------------------------------------------
  const rent = c => K.flat(c, '#2E2220', g => {
    const gr = g.createRadialGradient(W * 0.5, H * 0.4, 100, W * 0.5, H * 0.5, W * 0.7); gr.addColorStop(0, '#5B4236'); gr.addColorStop(1, '#1E1517'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const t1 = c.word('three') - 0.25, t2 = t1 + 0.3, t3 = t1 + 0.6;
    bill(g, W * 0.2, H * 0.55, -0.08, 'OCTOBER', (c.lt + 0.12) / 0.3, (c.lt - t1) / 0.15);
    bill(g, W * 0.5, H * 0.53, 0.04, 'NOVEMBER', (c.lt - 0.35) / 0.3, (c.lt - t2) / 0.15);
    bill(g, W * 0.8, H * 0.56, 0.1, 'DECEMBER', (c.lt - 0.65) / 0.3, (c.lt - t3) / 0.15);
    HUD.label(g, '3 MONTHS BEHIND', W * 0.5, H * 0.12, 96, { pop: clamp((c.lt - c.word('rent') + 0.1) / 0.2), color: '#FF6B5B' });
  });
  TL.line('l016', rent);

  // ---- 017  Dryer number seven has been broken for twenty years. Last night it printed a ticket. ---------------------------------------
  const D7 = V(LM.dryerX(7), 0, LM.front);
  const stripTex = () => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 640; const g = cv.getContext('2d'); g.fillStyle = '#F4EBD3'; g.fillRect(0, 0, 256, 640); g.fillStyle = '#2A2733'; g.font = '34px Anton'; g.textAlign = 'center'; g.fillText('TARGET', 128, 70); g.fillText('WANTED.', 128, 108); for (let i = 0; i < 9; i++) g.fillRect(30, 150 + i * 46, 196 - (i % 3) * 40, 10); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const makeStrip = () => { const geo = new THREE.PlaneGeometry(0.085, 0.21); geo.translate(0, -0.105, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: stripTex(), color: '#FFF0DC', side: THREE.DoubleSide })); m.renderOrder = 4; return m; };
  const dryer7 = c => {
    const lm = K.in(c, 'laundromat', { near: 0.1 }); lm.setLights('dim');
    K.cam(c, [0.75, 1.2, -0.15], [D7.x, 0.72, D7.z], 36, { push: 0.3, ease: ease.inOut });
    return K.out(c, {}, g => {
      const [nx, ny] = K.px(V(D7.x + 0.3, 0.75, D7.z + 0.05)); HUD.chalk(g, '20 YEARS', nx + 210, ny - 40, 96, { rot: -0.06, alpha: clamp((c.lt - c.word('twenty')) / 0.2) });
    }, { set: { d7: 0, ding: 0 } });
  };
  const ticket3d = c => {
    const lm = K.in(c, 'laundromat', { near: 0.05 }); lm.setLights('dim');
    const DING = 0.18, grow = ease.out(clamp((c.lt - DING - 0.25) / 0.9));
    const st = K.give('strip', makeStrip, lm.scene, [D7.x - 0.1, 1.0, D7.z + 0.032]); st.scale.set(1, Math.max(0.001, grow), 1);
    K.cam(c, [D7.x - 0.55, 1.02, D7.z + 0.85], [D7.x - 0.02, 0.86, D7.z], 32, { push: 0.12, shake: 0.004, from: DING });
    return K.out(c, { bloom: [0.5, 0.45, 1.0] }, g => { if (c.lt > DING && c.lt < DING + 0.5) { const [x, y] = K.px(V(D7.x + 0.31, 1.045, D7.z)); HUD.chalk(g, 'DING', x + 40, y - 120, 110, { rot: -0.1, alpha: 1 - clamp((c.lt - DING - 0.35) / 0.15) }); } }, { set: { d7: 0.9 * smooth(clamp((c.lt - DING) / 0.4)), ding: pulse(c.lt, DING, 0.25) } });
  };
  TL.line('l017', dryer7, 'last', ticket3d);

  // ---- 018  "Target wanted. Harbor Hill Academy. Nine dollars an hour. No power required." ------------------------------------------
  const reads = c => {
    const lm = K.in(c, 'laundromat', { near: 0.05 }); lm.setLights('dim'); K.hands(true);
    const th = K.theo.at(D7.x - 0.62, D7.z + 0.72, 25).face({ ...K.theo.faces.deadpan, lookY: -0.55 }), d = th.d, sh = A.dimsOf(d);
    th.pose({ ...standPose(d, { lean: 4 }), handL: [0.09, sh.shY - 0.34, 0.3], handR: [-0.09, sh.shY - 0.33, 0.31], elbowL: [1, -0.8, 0], elbowR: [-1, -0.8, 0], palmL: [-1, 0.3, 0.2], palmR: [1, 0.3, 0.2], fingersL: [0, 1, 0.3], fingersR: [0, 1, 0.3], curlL: 0.55, curlR: 0.55, head: [14, 0, 0] });
    const st = K.give('strip2', makeStrip, th.fig.handR, [0.0, 0.13, 0.05], [-1.0, 0, 0.12]); st.scale.set(1.3, 1.3, 1.3);
    const hd = th.w('headC');
    K.cam(c, [hd.x + 0.45, hd.y - 0.22, hd.z + 1.65], [hd.x - 0.02, hd.y - 0.27, hd.z], 32, { push: 0.06 });
    return K.out(c, { bloom: [0.5, 0.45, 1.0] }, null, { set: { d7: 0.9 }, key: [0.75, 0.25, 0.3], warm: { k: 1, dir: [0.75, 0.1, -0.65], ramp: [0.3, 0.55] } });
  };
  const ad = c => K.flat(c, '#140D12', g => {
    nightBack(g);
    const k = i => clamp((c.lt - c.word(['harbor', 'nine', 'no'][i - 1]) + 0.05) / 0.45);
    ticket(g, W * 0.5, H * 0.04 - 50 * ease.out(clamp(c.lt / c.dur)), 1.0, { typed: [1, k(1), k(2), k(3)] });
  });
  TL.line('l018', reads, 'harbor', ad);

  // ---- 019  And under that, in different ink: "You will not age. You will not forget." -------------------------------------------------
  const ink = c => K.flat(c, '#140D12', g => {
    nightBack(g, 0.8);
    const pan = ease.inOut(clamp(c.lt / 0.9)), h1 = clamp((c.lt - c.word('you') + 0.05) / 1.0), h2 = clamp((c.lt - c.word('you#2') + 0.05) / 1.05);
    ticket(g, W * 0.5 + 30 * pan, lerp(H * 0.04 - 50, -470, pan), lerp(1.0, 1.12, pan), { hand: [h1, h2], rot: lerp(-0.02, 0.015, pan) });
  });
  TL.line('l019', ink);

  // ---- 020  The Room is white, and it has no corners. ---------------------------------------------------------------------------------
  const white = c => {
    roomIn(c);
    standTheo('neutral');
    K.cam(c, [5.5, 4.2, 9.5], [0, 0.7, -2.5], 38, { to: [[11, 9.5, 19], [0, 0.4, -3]], ease: ease.inOut });
    return K.out(c, {}, null, { set: { door: 0 } });
  };
  TL.line('l020', white);

  // ---- 021  A thousand students walk in at nine o'clock. Each one gets a private hour with the Target. -----------------------------------
  const STU = ['s0', 's1', 's2', 's3', 's4', 's5'];
  const filing = (c, dir, t0) => {      // the students in single file through the door: dir 1 coming in, -1 going out
    STU.forEach((n, j) => {
      const s = (c.lt - t0 - j * 0.38) * 1.35; if (s < 0) return;
      const z = dir > 0 ? -7.35 + s : -2.2 - s; if (z < -7.4 || z > -1.2) return;
      K[n].at((j % 2 ? 0.22 : -0.22) * clamp(dir > 0 ? s / 1.5 : 1), z, dir > 0 ? 0 : 180).face('idle').pose(walkPose(K[n].d, s * 1.1 + j * 0.3, {}));
    });
  };
  const nine = c => {
    roomIn(c);
    standTheo('neutral');
    filing(c, 1, 0.25);
    K.cam(c, [0.75, 1.55, 3.0], [0, 1.15, -6.5], 32, { push: 0.05 });
    return K.out(c, {}, g => clock(g, W - 230, 230, 120, 9, 0, clamp((c.lt - 0.1) / 0.25), '9:00 AM'), { set: { door: ease.inOut(clamp(c.lt / 0.45)) }, key: KEY });
  };
  // chalk: one door, a thousand rooms, one hour in each
  const private_ = c => K.flat(c, BOARD, g => {
    CH.write(g, 'EACH: ONE HOUR WITH THE TARGET', W * 0.5, H * 0.1, { size: 72, prog: clamp(c.lt / 0.5) });
    const dx = 210, dy = H * 0.55;
    CH.line(g, [[dx - 60, dy + 150], [dx - 60, dy - 140], [dx + 60, dy - 140], [dx + 60, dy + 150]], { w: 9, prog: clamp(c.lt / 0.35) });
    CH.loop(g, dx + 38, dy, 8, 8, { prog: clamp((c.lt - 0.3) / 0.1), w: 7 });
    const cols = 8, rows = 4, x0 = 500, y0 = 250, bw = 135, bh = 140;
    for (let i = 0; i < cols * rows; i++) {
      const cx = x0 + (i % cols) * (bw + 18), cy = y0 + Math.floor(i / cols) * (bh + 14), k = clamp((c.lt - 0.35 - i * 0.025) / 0.25);
      if (k <= 0) continue;
      CH.line(g, [[cx, cy], [cx + bw, cy], [cx + bw, cy + bh], [cx, cy + bh], [cx, cy]], { w: 5, prog: k, seed: i, wob: 1.2 });
      if (k >= 1) { CH.stick(g, { head: [cx + 38, cy + 42], r: 13, neck: [cx + 38, cy + 56], hip: [cx + 38, cy + 92], hands: [[cx + 58, cy + 66], [cx + 22, cy + 72]], feet: [[cx + 28, cy + 124], [cx + 48, cy + 124]] }, { w: 4, seed: i });
        CH.loop(g, cx + 96, cy + 70, 22, 22, { w: 4, seed: i + 3 }); CH.write(g, '0', cx + 96, cy + 72, { size: 30 }); }
    }
    for (let j = 0; j < 4; j++) CH.arrow(g, [dx + 80, dy], [x0 - 20, y0 + 70 + j * 154], { prog: clamp((c.lt - 0.4 - j * 0.06) / 0.3), w: 5, head: 22, bend: 0.05, seed: j });
    CH.write(g, '× 1,000', W * 0.8, H * 0.92, { size: 90, prog: clamp((c.lt - 1.2) / 0.3) });
  });
  TL.line('l021', nine, 'each', private_);

  // ---- 022  For them, the hours all happen at once. For you, they happen one after another. ---------------------------------------------
  const stack = c => K.flat(c, BOARD, g => {
    const ty = c.word('you') - 0.05, N = 8;
    CH.write(g, 'THEM', 200, 270, { size: 84, prog: clamp(c.lt / 0.3) });
    CH.write(g, '9:00', 620, 110, { size: 54, prog: clamp((c.lt - 0.15) / 0.25) }); CH.write(g, '10:00', 1000, 110, { size: 54, prog: clamp((c.lt - 0.2) / 0.25) });
    for (let i = 0; i < N; i++) CH.line(g, [[620, 175 + i * 26], [1000, 175 + i * 26]], { w: 8, prog: clamp((c.lt - 0.25 - i * 0.06) / 0.25), seed: i * 5, wob: 1.2 });
    CH.write(g, 'ALL AT ONCE', 1460, 270, { size: 70, prog: clamp((c.lt - 1.0) / 0.4) });
    // you: the same hours end to end, off the edge of the board
    CH.write(g, 'YOU', 200, 740, { size: 84, prog: clamp((c.lt - ty) / 0.3) });
    for (let i = 0; i < N; i++) {
      const x = 400 + i * 380, k = clamp((c.lt - ty - 0.25 - i * 0.16) / 0.18); if (k <= 0) continue;
      CH.line(g, [[x, 740], [x + 380, 740]], { w: 8, prog: k, seed: i * 7, wob: 1.2 }); CH.line(g, [[x, 718], [x, 762]], { w: 6, seed: i * 11 });
    }
    CH.write(g, 'ONE AFTER ANOTHER', W * 0.5, 890, { size: 70, prog: clamp((c.lt - c.word('another') + 0.2) / 0.4) });
  });
  TL.line('l022', stack);

  // ---- 023  The suit puts you back together after every one. No bruise. No hunger. No sleep. ---------------------------------------------
  const reset = c => {
    roomIn(c);
    const th = K.theo.face('deadpan'), d = th.d, UP = 0.95, k = ease.inOut(clamp((c.lt - UP) / 0.4));
    th.at(0, 0, 180, lerp(0.16, 0, k)).tilt(lerp(-88, 0, k), 0).pose(k < 1 ? { ...flungPose(d), head: [lerp(25, 0, k), 0, 0] } : { ...standPose(d, { lean: -2 }), curlL: 0.35, curlR: 0.35 });
    K.cam(c, [2.5, 1.75, 1.7], [0, lerp(0.25, 0.95, k), lerp(0.7, 0, k)], 36, { push: 0.05 });      // high at his head's side: lying on his back, the face reads from above
    return K.out(c, {}, g => {
      // the suit's light runs up him from his boots to his head, then he is pulled upright
      const s = clamp((c.lt - 0.3) / 0.6); if (s <= 0 || s >= 1 && k >= 1) return;
      const a = K.px(th.w('anL')), b = K.px(th.w('headC')), m = [lerp(a[0], b[0], s), lerp(a[1], b[1], s)];
      // normal blend: on the white Room an additive glow only whites out his head and leaves the hair floating
      g.save(); const gr = g.createRadialGradient(m[0], m[1], 0, m[0], m[1], 230); gr.addColorStop(0, 'rgba(255,140,40,0.5)'); gr.addColorStop(0.45, 'rgba(255,150,50,0.3)'); gr.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = gr; g.fillRect(m[0] - 230, m[1] - 230, 460, 460); g.restore();
    }, { flash: 0.35 * pulse(c.lt, UP + 0.35, 0.1), flashColor: '#FFD9A0' });
  };
  const nos = c => {
    roomIn(c);
    standTheo('deadpan');
    K.cam(c, [0.35, 1.38, -2.7], [0, 1.18, 0], 30, { push: 0.06 });
    return K.out(c, {}, g => {
      HUD.stamp(g, 'NO BRUISE', W * 0.24, H * 0.3, clamp((c.lt - c.word('bruise') + 0.12) / 0.15), { size: 104, rot: -0.12 });
      HUD.stamp(g, 'NO HUNGER', W * 0.76, H * 0.45, clamp((c.lt - c.word('hunger') + 0.12) / 0.15), { size: 104, rot: 0.08 });
      HUD.stamp(g, 'NO SLEEP', W * 0.27, H * 0.72, clamp((c.lt - c.word('sleep') + 0.12) / 0.15), { size: 104, rot: -0.04 });
    }, { key: KEY });
  };
  TL.line('l023', reset, 'no', nos);

  // ---- 024  A thousand hours. That is forty-one days. ---------------------------------------------------------------------------------
  const days = c => K.flat(c, BOARD, g => {
    CH.write(g, '1,000 HOURS', W * 0.27, H * 0.22, { size: 110, prog: clamp(c.lt / 0.45) });
    const tf = c.word('forty') - 0.1;
    CH.arrow(g, [W * 0.45, H * 0.22], [W * 0.56, H * 0.22], { prog: clamp((c.lt - tf + 0.3) / 0.25), w: 9 });
    CH.write(g, '41 DAYS', W * 0.74, H * 0.22, { size: 130, prog: clamp((c.lt - tf) / 0.35) });
    for (let i = 0; i < 41; i++) {
      const x = 380 + (i % 10) * 118, y = 430 + Math.floor(i / 10) * 120, k = clamp((c.lt - 0.35 - i * 0.03) / 0.2);
      if (k <= 0) continue;
      CH.line(g, [[x, y], [x + 96, y], [x + 96, y + 96], [x, y + 96], [x, y]], { w: 4, prog: k, seed: i, wob: 1 });
      const xk = clamp((c.lt - tf - i * 0.012) / 0.15); if (xk > 0) CH.lines(g, [[[x + 18, y + 18], [x + 78, y + 78]], [[x + 78, y + 18], [x + 18, y + 78]]], { w: 6, prog: xk, seed: i * 3 });
    }
  });
  TL.line('l024', days);

  // ---- 025  They walk out at ten. You walk out forty-one days later. It is still ten. -------------------------------------------------------
  const ten = c => {
    roomIn(c);
    standTheo('deadpan');
    filing(c, -1, -0.1);
    K.cam(c, [0.75, 1.55, 3.0], [0, 1.15, -6.5], 32, { push: 0.04 });
    return K.out(c, {}, g => clock(g, W - 230, 230, 120, 10, 0, clamp((c.lt - 0.05) / 0.25), '10:00 AM'), { set: { door: 1 }, key: KEY });
  };
  const still = c => {
    roomIn(c);
    const th = K.theo.face('deadpan'), d = th.d, ph = c.lt * 1.7, z = -0.2 - 0.6 * ph * 0.95;
    th.at(0, Math.max(z, -6.2), 180).pose(walkPose(d, ph, {}));
    K.cam(c, [0.6, 1.5, 2.6 + z * 0.55], [0, 1.15, -6.5], 32);
    return K.out(c, {}, g => {
      HUD.title(g, '41 DAYS LATER', c.lt - 0.05, { x: W * 0.42, y: H * 0.18, size: 120, out: c.word('still') - 0.3 });
      clock(g, W - 230, 230, 120, 10, 0, clamp((c.lt - c.word('still') + 0.1) / 0.25), 'STILL 10:00');
    }, { set: { door: 1 }, key: KEY });
  };
  TL.line('l025', ten, 'you', still);

  // ---- 026  One school year is twenty years. High school is eighty-two. ---------------------------------------------------------------------
  const years = c => K.flat(c, BOARD, g => {
    const th = c.word('high') - 0.1;
    CH.write(g, '1 SCHOOL YEAR', W * 0.3, H * 0.27, { size: 100, prog: clamp(c.lt / 0.45) });
    CH.arrow(g, [W * 0.5, H * 0.27], [W * 0.6, H * 0.27], { prog: clamp((c.lt - 0.4) / 0.25), w: 9 });
    CH.write(g, '20 YEARS', W * 0.76, H * 0.27, { size: 110, prog: clamp((c.lt - c.word('twenty') + 0.05) / 0.35) });
    CH.write(g, 'HIGH SCHOOL', W * 0.3, H * 0.64, { size: 100, prog: clamp((c.lt - th) / 0.4) });
    CH.arrow(g, [W * 0.49, H * 0.64], [W * 0.565, H * 0.64], { prog: clamp((c.lt - th - 0.3) / 0.2), w: 9 });
    const te = c.word('eighty') - 0.05;
    CH.write(g, '82 YEARS', W * 0.77, H * 0.64, { size: 140, prog: clamp((c.lt - te) / 0.35) });
    CH.loop(g, W * 0.77, H * 0.645, 355, 108, { prog: clamp((c.lt - te - 0.35) / 0.4), w: 8, tilt: -0.04 });      // wide enough to clear the 8 and the S
  });
  TL.line('l026', years);

  // ---- 027  Eleven Targets came before you. None of them finished a semester. -----------------------------------------------------------
  const TAGS = ['DAY 2', 'DAY 5', 'DAY 1', 'DAY 9', 'DAY 3', 'DAY 14', 'DAY 6', 'DAY 4', 'DAY 21', 'DAY 8', 'DAY 30'];
  const eleven = c => K.flat(c, '#A87A4E', g => {
    CORK(g);
    const tn = c.word('none') - 0.05, ty = c.word('you') - 0.05;
    for (let i = 0; i < 12; i++) {
      const x = 250 + (i % 6) * 284, y = 280 + Math.floor(i / 6) * 500;
      if (i < 11) bibCard(g, x, y, i + 1, TAGS[i], (c.lt + 0.12 - i * 0.07) / 0.3, (c.lt - tn - i * 0.06) / 0.3);
      else bibCard(g, x, y, 0, null, (c.lt - ty) / 0.3, 0, { fresh: 1 });
    }
    HUD.label(g, 'NONE FINISHED A SEMESTER', W * 0.5, H * 0.51, 84, { pop: clamp((c.lt - c.word('semester') + 0.15) / 0.2), color: '#FF6B5B' });
  });
  TL.line('l027', eleven);

  // ---- sound: effects on the shots' own moments; music in three moods (laundromat lo-fi, the ink, the chalk arithmetic) ------------------
  const shot = name => { const s = TL.shots.find(x => x.name === name && x.id >= 'l014' && x.id <= 'l027'); if (!s) throw new Error('sound: no shot ' + name); return s; };
  const at = (name, dt = 0) => shot(name).t0 + dt, len = name => shot(name).t1 - shot(name).t0, wd = (id, w) => TL.wordTime(id, w);
  const fx = (t, sfx, o = {}) => K.cues.push({ t: +Math.max(0, t).toFixed(3), sfx, ...o });
  const END = TL.byId.get('l027').cutOut;
  // 014 four years earlier: the tape runs back, round one, 0.4 seconds
  fx(at('early', -0.05), 'rewind', { dur: 0.7, gain: 0.7 }); fx(at('early', 0.2), 'ring'); fx(at('early'), 'air', { to: at('fly', 1.6) });
  for (const dt of [0.12, 0.45, 0.78]) fx(at('early', dt), 'step', { gain: 0.6, seed: 107 + Math.round(dt * 10) });
  fx(at('fly', 0.2), 'impact'); fx(at('fly', 0.2), 'slap', { gain: 0.8 }); fx(at('fly', 0.22), 'whoosh', { dur: 0.6, f0: 200, f1: 1400, seed: 25 });
  fx(at('fly', 0.92), 'thud'); fx(at('fly', 0.95), 'skid', { dur: 0.55, gain: 0.45 }); fx(wd('l014', 'tenths'), 'thud', { gain: 0.6, seed: 2 });
  // 015 Harbor Hill: a street where everybody has a power
  fx(at('idTheo'), 'birds', { to: at('rent'), gain: 0.8 }); fx(at('idTheo', 0.4), 'van', { dur: 2.2, gain: 0.35 });
  fx(at('town', 0.1), 'zap', { dur: 1.6, gain: 0.45 }); fx(at('town', 0.3), 'fwump', { gain: 0.6 }); fx(at('town', 0.32), 'flame', { dur: 1.6, gain: 0.35, seed: 232 });
  fx(at('town', 1.35), 'whoosh', { dur: 0.7, f0: 300, f1: 2400, seed: 26 }); fx(wd('l015', 'except'), 'buzz', { gain: 0.7 });
  // 016 rent: three bills, three stamps
  const T1 = wd('l016', 'three') - 0.25;
  for (const [i, dt] of [[0, 0.05], [1, 0.35], [2, 0.65]]) { fx(at('rent', dt), 'paper', { seed: 13 + i }); fx(T1 + 0.3 * i + 0.1, 'thud', { gain: 0.75, seed: 3 + i }); }
  // 017-019 the laundromat at night: the drums turning, dryer 7's bell, the ticket
  fx(at('dryer7'), 'drumhum', { to: at('ink'), gain: 0.8 }); fx(wd('l017', 'twenty'), 'scribble', { dur: 0.5 });
  fx(at('ticket3d', 0.18), 'ding'); fx(at('ticket3d', 0.42), 'odometer', { gain: 0.5 }); fx(at('ticket3d', 0.45), 'paper', { seed: 17, gain: 0.8 });
  fx(at('reads', 0.1), 'paper', { seed: 18, gain: 0.7 });
  for (const w of ['harbor', 'nine', 'no']) for (let i = 0; i < 5; i++) fx(wd('l018', w) - 0.05 + i * 0.085, 'key', { v: i % 3 });
  fx(wd('l019', 'you') - 0.05, 'scribble', { dur: 0.9, gain: 0.55 }); fx(wd('l019', 'you#2') - 0.05, 'scribble', { dur: 0.95, gain: 0.55 });
  // 020-025 the Room: its air, the door, the clock, a thousand feet
  fx(at('white'), 'air', { to: at('still', len('still')), seed: 195 });
  fx(at('nine'), 'creak', { seed: 103 }); fx(at('nine', 0.12), 'bell', { dur: 1.2, gain: 0.45 }); fx(at('nine', 0.15), 'tick');
  for (let i = 0; i < 9; i++) fx(at('nine', 0.35 + i * 0.22), 'step', { gain: 0.35, seed: 120 + i });
  fx(at('private_', 0.1), 'scribble', { dur: 0.7 }); fx(at('private_', 0.9), 'scribble', { dur: 1.4 }); fx(at('private_', 2.3), 'scribble', { dur: 0.4 });
  fx(at('stack', 0.1), 'scribble', { dur: 1.0 }); fx(wd('l022', 'you') - 0.1, 'scribble', { dur: 1.6 }); fx(wd('l022', 'another') - 0.2, 'scribble', { dur: 0.5 });
  fx(at('reset', 0.3), 'riser', { dur: 0.65, gain: 0.6 }); fx(at('reset', 0.3), 'zap', { dur: 0.65, gain: 0.4 }); fx(at('reset', 0.95), 'whoosh', { dur: 0.4, seed: 27, gain: 0.6 }); fx(at('reset', 1.28), 'shing', { f: 2000 });
  for (const [w, sd] of [['bruise', 5], ['hunger', 6], ['sleep', 7]]) fx(wd('l023', w) + 0.03, 'thud', { gain: 0.7, seed: sd });
  fx(at('days', 0.05), 'scribble', { dur: 0.9 }); fx(wd('l024', 'forty') - 0.05, 'scribble', { dur: 0.5 }); fx(wd('l024', 'forty') + 0.4, 'scribble', { dur: 1.3, seed: 2 });
  fx(at('ten', 0.05), 'bell', { dur: 1.2, gain: 0.45 }); fx(at('ten', 0.1), 'tick');
  for (let i = 0; i < 5; i++) fx(at('ten', 0.3 + i * 0.22), 'step', { gain: 0.35, seed: 130 + i });
  for (let i = 0; i < 6; i++) fx(at('still', 0.1 + i * 0.3), 'step', { gain: 0.45, seed: 140 + i });
  fx(wd('l025', 'still') - 0.1, 'tick'); fx(wd('l025', 'still') - 0.05, 'freeze', { gain: 0.5 });
  // 026-027 twenty years, eighty-two; eleven Targets before him
  fx(at('years', 0.05), 'scribble', { dur: 0.6 }); fx(wd('l026', 'twenty') - 0.05, 'scribble', { dur: 0.5 }); fx(wd('l026', 'high') - 0.1, 'scribble', { dur: 0.7 });
  fx(wd('l026', 'eighty') - 0.05, 'boom', { gain: 0.5 }); fx(wd('l026', 'eighty') + 0.3, 'scribble', { dur: 0.5, seed: 3 });
  for (let i = 0; i < 11; i++) fx(at('eleven', 0.05 + i * 0.07), 'pat', { gain: 0.5, seed: 71 + i });
  fx(wd('l027', 'none') - 0.05, 'scribble', { dur: 0.9 }); fx(wd('l027', 'none') - 0.1, 'dark', { to: END, gain: 0.5 }); fx(wd('l027', 'you') - 0.05, 'pat', { seed: 90 });
  fx(wd('l027', 'semester') - 0.15, 'heart', { gain: 0.7 });
  fx(at('idTheo'), 'music', { id: 'lofi', to: at('ink') });
  fx(at('ink'), 'music', { id: 'mystery', to: at('nine', 0.4) });
  fx(at('nine'), 'music', { id: 'pizz', to: wd('l027', 'none') + 0.4 });
}
