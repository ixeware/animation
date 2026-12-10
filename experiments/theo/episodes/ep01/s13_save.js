// XIII · Save (lines 144-154): an hour later, on the kerb outside June's. The rain has stopped. Dev's cast is a magazine and tape,
// Brick's sling is one of June's towels, one large fries goes four ways. He takes out the ticket with the worst second of his life
// on it, and saves over it. Level nine.
import { lerpE } from '../../engine/faces.js';
import { THREE, V, A, HUD, TF, W, H, TAU, ST, clamp, lerp, smooth, ease, pulse } from './kit.js';
import { makeFries, makeMagCast, makeSling, makeStrap } from '../../world/props.js';

const GOLD = '#FFD23F', RED = '#FF5A4A', NIGHT = '#17131F', KZ = 3.92, DEG = Math.PI / 180;      // they sit on the kerb, its edge at z 3.7
const SEAT = { mia: [-1.4, 179], theo: [-0.62, 182], dev: [0.16, 177], brick: [1.02, 183] };
const AFTER = { rainAmt: 0, wet: 0.8 };      // the rain has stopped; the street has not dried
const NEW = 'FRI 5:12:40 PM', N = 612, FRIES = [-0.24, KZ + 0.04];
// the ticket in Theo's root frame: read (K.readTicket's tilt, lowered for the kerb) and in his jacket; GRIP: the left hand at its corner
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const TKQ = basis(V(-1, 0, 0), V(0, 0.5, 0.866), V(0, 0.866, -0.5)), PKQ = basis(V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1));
const READ = V(0.02, 0.56, 0.32), POCKET = V(0.08, 0.5, 0.14), GRIP = V(-0.122, -0.0866, -0.04);

export function add(K) {
  globalThis.EPK = K; globalThis.EPA = A;      // for render.mjs --eval
  const { TL } = K, arr = v => (v.isVector3 ? v.toArray() : v), cam = (c, p, t, ...r) => K.cam(c, arr(p), arr(t), ...r);
  K.prop('fries', () => makeFries()).prop('magcast', () => makeMagCast()).prop('sling', () => makeSling()).prop('strap', () => makeStrap());

  // ================================================== people ======================================================================
  const seat = d => A.sitLow(d, { lean: 12, open: 0.06 });
  // Dev: the cast arm raised beside his head to be admired (up 0..1)
  const devCast = (d, up = 0) => {
    const S = seat(d);
    return { ...S, handR: [lerp(S.handR[0], -0.3, up), lerp(S.handR[1], S.hip[1] + 0.6, up), lerp(S.handR[2], 0.1, up)], elbowR: [-1, -0.6, -0.1],
      fingersR: [lerp(0.4, 0.05, up), lerp(-0.5, 1, up), lerp(0.7, 0.1, up)], palmR: [lerp(0, -0.1, up), lerp(-1, 0, up), lerp(0, 1, up)], curlR: 0.45 };
  };
  // Brick: the right forearm across his belly, in the towel
  const brickSling = d => { const S = seat(d); return { ...S, handR: [0.07, S.hip[1] + 0.33, 0.26], elbowR: [-1, -0.8, 0.1], fingersR: [1, 0.1, 0.1], palmR: [0, 0, -1], curlR: 0.5, head: [-6, 4, 0] }; };
  // Theo reads the ticket in his lap (k 0..1: out of the jacket). It hangs on his root and the left hand takes its corner
  const seatRead = (th, state, { k = 1, glow = 0.12, pitch = 30 } = {}) => {
    const S = seat(th.d), t = K.put('ticket', th.fig.root), q = PKQ.clone().slerp(TKQ, k), p = POCKET.clone().lerp(READ, k), h = GRIP.clone().applyQuaternion(q).add(p);
    t.root.scale.setScalar(1); t.root.position.copy(p); t.root.quaternion.copy(q); t.set({ stamp: 0, wear: 0, wet: 0, loads: 0, ...state }); t.glow(glow, glow * 0.7);
    th.pose({ ...S, handL: [h.x, h.y, h.z], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [lerp(S.head[0], pitch, k), 0, 0] });
    return t;
  };

  // ================================================== the kerb ====================================================================
  // o.face, o.up (Dev's cast up), o.dev / o.brick / o.mia faces, o.ticket (its state), o.read (out of the jacket 0..1), o.glow,
  // o.noHead (the camera sits where Theo's eyes are)
  const curb = (c, o = {}) => {
    const st = K.in(c, 'street', { night: true });
    const mia = K.mia.at(SEAT.mia[0], KZ, SEAT.mia[1]).face(o.mia || 'calm'); mia.pose(seat(mia.d));
    const th = K.theo.at(SEAT.theo[0], KZ, SEAT.theo[1]).face(o.face || 'calm'); th.pose(seat(th.d)); th.fig.head.visible = !o.noHead;
    const dev = K.dev.at(SEAT.dev[0], KZ, SEAT.dev[1]).face(o.dev || 'happy'); dev.pose(devCast(dev.d, o.up ?? 0));
    const brick = K.brick.at(SEAT.brick[0], KZ, SEAT.brick[1]).face(o.brick || 'bored'); brick.pose(brickSling(brick.d));
    const mc = K.put('magcast', dev.fig.handR); mc.root.position.set(0, -0.09, 0.005); mc.root.rotation.set(0, 0, 0);
    K.put('sling', brick.fig.handR);
    const yb = SEAT.brick[1] * DEG, fw = V(Math.sin(yb), 0, Math.cos(yb)), a = brick.w('wrR'), e = brick.w('shL').add(V(0, 0.07, 0)).addScaledVector(fw, 0.07), dv = e.clone().sub(a), len = dv.length();
    const sp = K.put('strap'); sp.root.position.copy(a).addScaledVector(dv, 0.5); sp.root.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); sp.root.scale.set(1, len, 1);
    const fr = K.put('fries'); fr.root.position.set(FRIES[0], ST.CURB, FRIES[1]); fr.root.rotation.set(0, 0.3, 0); fr.root.scale.setScalar(1.5);
    if (o.ticket) seatRead(th, o.ticket, { k: o.read ?? 1, glow: o.glow ?? 0.12 });
    return { st, mia, th, dev, brick };
  };
  // the cover of Dev's cast turns to the camera (the tube's -Z, about the forearm)
  const aimCast = () => {
    const o = K.magcast; if (!o.root.visible || !o.root.parent) return; o.root.parent.updateWorldMatrix(true, false);
    const p = o.root.parent.worldToLocal(K.pos.clone()).sub(o.root.position); o.root.rotation.set(0, Math.atan2(-p.x, -p.z), 0);
  };
  const out = (c, post, overlay, x = {}) => { aimCast(); return K.out(c, { bloom: [0.35, 0.55, 0.92], ...post }, overlay, { set: AFTER, focus: [-0.2, KZ], ...x }); };
  const at = name => { const r = K[name].root; r.updateWorldMatrix(true, false); return r.localToWorld(V(0, 0, 0)); };
  // close over the ticket from Theo's eyes (his head hidden), as in section VIII; returns the focus distance
  const macro = (c, d0 = 0.25, d1 = 0.22) => {
    K.ticket.root.updateWorldMatrix(true, false); const tg = K.ticketPoint(0.37, 0.88), n = V(0, 0, 1).applyQuaternion(K.ticket.root.getWorldQuaternion(new THREE.Quaternion()));
    const cp = tg.clone().addScaledVector(n, lerp(d0, d1, ease.out(c.u))).add(V(0, 0.012, 0)); cam(c, cp, tg, 10.5, { hand: 0.5, roll: -4 }); return cp.distanceTo(tg);
  };

  // ================================================== drawings ====================================================================
  const dark = (g, seed = 5) => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed });
  // a wall clock; mins: minutes after four o'clock
  const clockFace = (g, x, y, r, mins) => {
    g.save(); g.translate(x, y); g.fillStyle = '#FFF8EA'; g.strokeStyle = HUD.INK; g.lineWidth = 18; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r0 = i % 3 ? 0.84 : 0.76; g.lineWidth = i % 3 ? 7 : 14; g.beginPath(); g.moveTo(Math.sin(a) * r * r0, -Math.cos(a) * r * r0); g.lineTo(Math.sin(a) * r * 0.92, -Math.cos(a) * r * 0.92); g.stroke(); }
    const hand = (a, l, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); g.stroke(); };
    hand((4 + mins / 60) * TAU / 12, r * 0.5, 22, HUD.INK); hand(mins * TAU / 60, r * 0.76, 13, HUD.ORANGE);
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); g.restore();
  };
  const cross = (g, x, y, s, k) => {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round';
    for (const [col, w] of [[HUD.INK, 26], [RED, 13]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, s); g.moveTo(s, -s); g.lineTo(-s, s); g.stroke(); }
    g.restore();
  };
  // the save slot as the game shows it: a picture of the moment, its time and a LOAD button (sel: lit; cur: the pointer arriving)
  const slot = (g, { sel = 0, cur = 0 } = {}) => {
    dark(g, 7); g.save(); g.translate(W / 2, H / 2); g.scale(1.22, 1.22); g.translate(-W / 2, -H / 2);
    const x = W / 2 - 600, y = H / 2 - 290, w = 1200, h = 580;
    g.save(); g.fillStyle = 'rgba(20,14,30,0.94)'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.strokeStyle = HUD.ORANGE; g.lineWidth = 8; g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = HUD.ORANGE; g.font = '58px Pixel'; g.fillText('SAVE SLOT 1/1', x + 50, y + 68);
    const px = x + 50, py = y + 125, pw = 560, ph = 400;      // the picture: Gull Street at 4:07:31, the van's lamps, a green jacket on the crossing
    g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 16); g.clip();
    const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#46526E'); gr.addColorStop(0.55, '#2A3248'); gr.addColorStop(1, '#161B28'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
    g.fillStyle = '#5A4A56'; g.fillRect(px, py + ph * 0.18, pw * 0.5, ph * 0.38); g.fillStyle = '#FFCB6B'; for (let i = 0; i < 4; i++) g.fillRect(px + 24 + i * 64, py + ph * 0.26, 34, 40);
    g.fillStyle = '#1C2130'; g.fillRect(px, py + ph * 0.56, pw, ph * 0.44);
    g.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 6; i++) g.fillRect(px + 30 + i * 64, py + ph * 0.72, 40, ph * 0.17);
    g.fillStyle = '#ECE6DA'; g.fillRect(px + pw * 0.66, py + ph * 0.3, pw * 0.4, ph * 0.42); g.fillStyle = '#3A4256'; g.fillRect(px + pw * 0.69, py + ph * 0.35, pw * 0.15, ph * 0.13);
    for (const ex of [0.71, 0.86]) { const cx = px + pw * ex, cy = py + ph * 0.63, rg = g.createRadialGradient(cx, cy, 2, cx, cy, 74); rg.addColorStop(0, 'rgba(255,248,210,1)'); rg.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 74, 0, TAU); g.fill(); }
    g.fillStyle = '#2F9E4F'; g.beginPath(); g.roundRect(px + pw * 0.4, py + ph * 0.5, 38, 74, 10); g.fill(); g.fillStyle = '#7A4A2E'; g.beginPath(); g.arc(px + pw * 0.4 + 19, py + ph * 0.5 - 17, 19, 0, TAU); g.fill();
    g.restore(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4; g.beginPath(); g.roundRect(px, py, pw, ph, 16); g.stroke();
    g.fillStyle = '#FFFFFF'; g.font = '50px Pixel'; const tw = g.measureText('FRI 4:07:31 PM').width; g.save(); g.translate(x + 650, y + 190); g.scale(Math.min(1, 505 / tw), Math.min(1, 505 / tw)); g.fillText('FRI 4:07:31 PM', 0, 0); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.62)'; g.font = '40px Elite'; g.fillText('GULL ST. CROSSING', x + 650, y + 262); g.fillText('LOADS: ' + (273 + N), x + 650, y + 316);
    const bx = x + 650, by = y + 392, bw = 480, bh = 120; g.fillStyle = sel ? HUD.ORANGE : 'rgba(255,255,255,0.12)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 20); g.fill();
    g.fillStyle = sel ? HUD.INK : '#FFFFFF'; g.beginPath(); g.moveTo(bx + 62, by + 34); g.lineTo(bx + 62, by + bh - 34); g.lineTo(bx + 116, by + bh / 2); g.closePath(); g.fill(); g.font = '64px Pixel'; g.fillText('LOAD', bx + 150, by + bh / 2 + 4);
    if (cur > 0) {      // the pointer
      const ax = bx + bw - 120 + 160 * (1 - cur), ay = by + bh - 34 + 120 * (1 - cur); g.translate(ax, ay); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 86); g.lineTo(22, 66); g.lineTo(38, 102); g.lineTo(54, 94); g.lineTo(38, 60); g.lineTo(66, 58); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = HUD.INK; g.lineWidth = 7; g.stroke();
    }
    g.restore(); g.restore();
  };

  // the fries as a pie: four quarters, one each (t: seconds since 'split')
  const pie = (g, x, y, r, t) => {
    if (t < -0.2) return; g.save(); g.translate(x, y); g.lineJoin = 'round';
    g.fillStyle = 'rgba(20,14,30,0.55)'; g.beginPath(); g.arc(0, 0, r + 16, 0, TAU); g.fill();
    [['MIA', '#F2C230'], ['THEO', HUD.ORANGE], ['DEV', '#2F9E4F'], ['BRICK', '#3A4A7A']].forEach(([n, col], i) => {
      const k = ease.out(clamp((t - i * 0.14) / 0.22)); if (k <= 0) return; const a0 = -Math.PI / 2 + i * TAU / 4, am = a0 + TAU / 8;
      g.fillStyle = col; g.strokeStyle = HUD.INK; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a0, a0 + TAU / 4 * k); g.closePath(); g.fill(); g.stroke();
      HUD.label(g, n, Math.cos(am) * (r + 78), Math.sin(am) * (r + 78), 56, { font: 'Bebas', pop: ease.out(clamp((k - 0.5) / 0.5)) });
    });
    HUD.label(g, '1/4 EACH', 0, r + 118, 64, { font: 'Bebas', color: GOLD, pop: ease.out(clamp((t - 0.62) / 0.2)) });
    g.restore();
  };

  // ---- 144 "An hour later. The curb outside the laundromat." ----------------------------------------------------------------------
  TL.line('l144',
    c => K.flat(c, NIGHT, g => {      // the hands go round once
      dark(g, 6); const k = ease.inOut(clamp((c.lt - 0.12) / Math.max(0.3, c.dur - 0.32))), m = lerp(7.5, 68, k), mm = Math.floor(m);
      clockFace(g, W / 2, H * 0.42, 260, m);
      HUD.label(g, (4 + Math.floor(mm / 60)) + ':' + String(mm % 60).padStart(2, '0') + ' PM', W / 2, H * 0.745, 92, { font: 'Bebas' });
      HUD.label(g, 'AN HOUR LATER', W / 2, H * 0.885, 130, { color: GOLD, pop: ease.out(clamp(c.lt / 0.14)) });
    }), 'the',
    c => {      // the four of them on the kerb, the street still wet
      curb(c);
      cam(c, [-0.15, 1.15, 0.6], [-0.2, 0.72, 4.4], 40, { push: 0.05 });
      return out(c, { focus: 3.4, blur: 2, range: 1.6 }, g => HUD.nameCard(g, 'THE CURB', "OUTSIDE JUNE'S · FRI 5:08 PM", c.lt - 0.2));
    });

  // ---- 145 "Dev, with a cast made of a magazine and tape. Brick, with his arm in a laundromat towel." --------------------------------
  TL.line('l145',
    c => {      // Dev, proud of it
      const up = ease.out(clamp((c.lt - 0.1) / 0.4)), { dev } = curb(c, { up }); const hd = dev.w('headC');
      cam(c, [0.75, 1.0, 2.45], [hd.x + 0.12, hd.y - 0.12, hd.z], 32, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => HUD.nameCard(g, 'DEV', 'WRIST: BROKEN', c.lt - 0.1, { color: RED }));
    }, 'made',
    c => {      // the cast: one magazine, a lot of tape
      const { dev } = curb(c, { up: 1 }); const m = at('magcast'), tg = m.clone().lerp(dev.w('headC'), 0.35), cp = tg.clone().add(V(0.26, 0.02, -0.8));
      cam(c, cp, tg, 28, { push: 0.08, hand: 0.4 });
      return out(c, { focus: cp.distanceTo(m), blur: 5, range: 0.2 }, g => {
        const [x, y] = K.px(m); HUD.label(g, '1 MAGAZINE', clamp(x - 420, 340, W - 340), y - 150, 110, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('magazine') + 0.05) / 0.14)) });
        HUD.label(g, '+ TAPE', clamp(x - 330, 220, W - 220), y + 150, 120, { pop: ease.out(clamp((c.lt - c.word('tape') + 0.05) / 0.14)) });
      });
    }, 'brick',
    c => {      // Brick, in one of June's towels
      const { brick } = curb(c); const hd = brick.w('headC');
      cam(c, [1.45, 1.0, 2.35], [hd.x + 0.04, hd.y - 0.25, hd.z], 30, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, g => {
        HUD.nameCard(g, 'BRICK', 'SHOULDER: OUT', c.lt - 0.1, { color: RED });
        const [x, y] = K.px(at('sling')); HUD.label(g, '1 TOWEL', x + 360, y + 60, 110, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('towel') + 0.05) / 0.14)) });
      });
    });

  // ---- 146 "One large fries, split four ways." -------------------------------------------------------------------------------------
  TL.line('l146',
    c => {      // the carton between their shins, and how it divides
      curb(c, { face: 'smirk', brick: 'grin' }); const f = V(FRIES[0], ST.CURB + 0.14, FRIES[1]);
      cam(c, [-0.12, 0.42, 3.22], [-0.24, 0.3, 3.96], 30, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(f), blur: 6, range: 0.25 }, g => {
        HUD.label(g, '1 LARGE FRIES', W * 0.25, H * 0.78, 100, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('fries') + 0.1) / 0.14)) });
        pie(g, W * 0.8, H * 0.3, 150, c.lt - c.word('split'));
      });
    });

  // ---- 147 "Nothing about this moment is perfect." --------------------------------------------------------------------------------
  TL.line('l147',
    c => {      // what is wrong with it, item by item
      curb(c, { dev: 'hum', up: 0.5 });
      cam(c, [-0.2, 1.0, 1.3], [-0.15, 0.62, 3.9], 44, { push: 0.06 });
      return out(c, { focus: 2.2, blur: 2.5, range: 1.5 }, g => {
        [['sling', 'TOWEL SLING', 0.2, 1], ['magcast', 'MAGAZINE CAST', 0.5, -1], ['fries', 'COLD FRIES', 0.8, 1]].forEach(([n, s, t0, side]) => {
          const [x, y] = K.px(at(n)), k = ease.out(clamp((c.lt - t0) / 0.14)); cross(g, x, y, 34, k); HUD.label(g, s, x, y + side * 100, 76, { font: 'Bebas', color: RED, pop: k });
        });
        HUD.stamp(g, 'NOT PERFECT', W * 0.5, H * 0.15, ease.out(clamp((c.lt - c.word('perfect') + 0.02) / 0.16)), { size: 120, rot: -0.06 });
      });
    });

  // ---- 148 "You take out the ticket. Friday, four oh seven and thirty-one seconds. The worst second of your life." -------------------
  TL.line('l148',
    c => {      // out of his jacket, from above his left knee: the ticket's face and his
      const k = ease.inOut(clamp((c.lt - 0.1) / 0.6)), { th } = curb(c, { ticket: K.TICKET(N), read: k, glow: 0.1 }), r = th.fig.root; r.updateWorldMatrix(true, false);
      const cp = r.localToWorld(V(0.35, 1.2, 0.75)), tg = r.localToWorld(V(0.05, 0.62, 0.2)); cam(c, cp, tg, 40, { push: 0.08 });
      return out(c, { focus: cp.distanceTo(tg), blur: 5, range: 0.3 }, null);
    }, 'friday',
    c => {      // the stamp, and the second on it
      curb(c, { ticket: K.TICKET(N), glow: 0.08, noHead: true }); const fd = macro(c);
      return out(c, { focus: fd, blur: 9, range: 0.03, vig: 0.5, exposure: 0.88 }, g => {
        // a red ring round the seconds (":31" sits at u 0.507, v 0.888 of the paper)
        const o = K.px(K.ticketPoint(0.503, 0.888)), e = K.px(K.ticketPoint(0.541, 0.885)), rx = Math.hypot(e[0] - o[0], e[1] - o[1]), k = ease.out(clamp((c.lt - c.word('thirty') + 0.1) / 0.4));
        if (k > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.ellipse(o[0], o[1], rx, rx * 0.5, Math.atan2(e[1] - o[1], e[0] - o[0]), -2.2, -2.2 + (TAU + 0.5) * k); g.stroke(); g.restore(); }
      });
    }, 'the#2',
    c => {      // the worst second of his life, as it was every time: Dev on the crossing, the van a heartbeat away
      const tau = 2.5 + 0.05 * c.lt; K.fri(c, { tau, turn: 1, face: 'dread' });
      cam(c, [23.4, 1.25, 5.0], [26.6, 0.95, -2.4], 40, { drift: [0.3, 0, 0] });
      return K.out(c, { focus: 7.8, blur: 3, range: 2.5, sat: 0.3, vig: 0.55, exposure: 0.86, bloom: [0.25, 0.5, 0.95] }, g => {
        K.rainFx(g, c, 0.1); HUD.stamp(g, 'THE WORST SECOND', W * 0.5, H * 0.8, ease.out(clamp((c.lt - c.word('worst') + 0.05) / 0.16)), { size: 120, rot: -0.06 });
        HUD.label(g, 'OF YOUR LIFE', W * 0.5, H * 0.91, 70, { font: 'Bebas', pop: ease.out(clamp((c.lt - c.word('life') + 0.05) / 0.14)) });
      }, { time: c.t - c.lt * 0.85, focus: [24.3, -2.4] });
    });

  // ---- 149 "As long as it's in that slot, you can always go back to it." -----------------------------------------------------------------
  TL.line('l149',
    c => K.flat(c, NIGHT, g => slot(g, { sel: c.lt > c.word('slot') + 0.15 ? 1 : 0, cur: ease.out(clamp((c.lt - c.word('slot') + 0.25) / 0.4)) })), 'you',
    c => {      // it is right there in his lap
      const k = smooth(clamp(c.lt / c.dur)), { th } = curb(c, { ticket: K.TICKET(N), glow: 0.12 + 0.28 * k });
      const hd = th.w('headC'); cam(c, [-0.72, 0.52, 3.0], [hd.x, hd.y - 0.1, hd.z], 30, { push: 0.1 });      // the window behind him: exposure down
      return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3, sat: lerp(1, 0.75, k), exposure: 0.84 }, null, { load: 0.06 * k });
    });

  // ---- 150 ""Save."" -----------------------------------------------------------------------------------------------------------------
  TL.line('l150',
    c => {      // and the ring goes out over all four of them
      const sv = c.lt - c.word('save') + 0.05;
      curb(c, { face: sv > 0 && sv < 0.4 ? 'say' : 'calm', ticket: K.TICKET(N), glow: 0.2 + 0.6 * pulse(sv, 0, 0.5), brick: 'blank', dev: 'look' });
      cam(c, [-0.35, 1.3, 1.45], [-0.2, 0.72, 3.95], 42, { push: 0.04 });
      return out(c, { focus: 2.6, blur: 2, range: 2 }, g => { if (sv > 0) { HUD.save(g, K.camera, V(SEAT.theo[0], ST.CURB + 0.02, KZ), sv, { width: 9, speed: 5.5, life: 1.7, tint: 0.12 }); HUD.flash(g, 0.5 * clamp(1 - sv / 0.12)); } });
    });

  // ---- 151 "The old one is gone." -----------------------------------------------------------------------------------------------------
  TL.line('l151',
    c => {      // the stamp lifts off the paper, and a new one comes down
      const ko = 1 - smooth(clamp((c.lt - 0.15) / 0.45)), kn = ease.out(clamp((c.lt - 0.8) / 0.18)), st = kn > 0 ? { ...K.TICKET(N), stamp: kn, saved: NEW } : { ...K.TICKET(N), stamp: ko };
      curb(c, { ticket: st, glow: 0.1, noHead: true }); const fd = macro(c, 0.24, 0.24);
      if (c.lt > 0.8) K.cam(c, K.pos.toArray(), K.tgt.toArray(), 10.5, { hand: 0, roll: -4, shake: 0.0025, decay: 9, from: 0.8 });
      return out(c, { focus: fd, blur: 9, range: 0.03, vig: 0.5, exposure: 0.88 }, g => { if (kn > 0) HUD.flash(g, 0.35 * clamp(1 - (c.lt - 0.8) / 0.1)); });
    });

  // ---- 152 "And the ticket prints its last line. Level nine: Done Reloading." --------------------------------------------------------
  TL.line('l152',
    c => K.flat(c, NIGHT, g => {      // the ninth line
      dark(g, 3); g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 + 233 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 9, fresh: clamp((c.lt - 0.3) / 0.9), loads: 273 + N, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), 'level',
    c => {      // level nine
      const k = smooth(clamp((c.lt - 0.2) / 0.5)), { th } = curb(c, { face: lerpE(TF.calm, TF.smirk, k), brick: 'grin' });
      const hd = th.w('headC'); cam(c, [-0.5, 1.02, 2.3], [hd.x + 0.12, hd.y - 0.15, hd.z], 34, { push: 0.08 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 3, range: 0.8 }, g => HUD.levelUp(g, 9, 'DONE RELOADING', c.lt - 0.02, { at: c.word('reloading') - 0.03, y: H * 0.8 }));
    });

  // ---- 153 "It was never a skill. It was a decision." --------------------------------------------------------------------------------
  TL.line('l153',
    c => K.flat(c, NIGHT, g => {
      dark(g, 9); const ks = c.word('skill'), kd = c.word('decision');
      HUD.label(g, 'NEVER A', W * 0.32, H * 0.22, 90, { font: 'Bebas', pop: ease.out(clamp((c.lt - 0.02) / 0.14)) });
      HUD.label(g, 'SKILL', W * 0.32, H * 0.4, 240, { pop: ease.out(clamp((c.lt - 0.08) / 0.14)) });
      const s = ease.out(clamp((c.lt - ks - 0.3) / 0.22)); if (s > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 28; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.32 - 340, H * 0.43); g.lineTo(W * 0.32 - 340 + 680 * s, H * 0.43 - 50 * s); g.stroke(); g.restore(); }
      HUD.label(g, 'DECISION', W * 0.66, H * 0.7, 240, { color: GOLD, pop: ease.out(clamp((c.lt - kd + 0.06) / 0.14)) });
    }));

  // ---- 154 "You can never fix that wrist. Or that shoulder. You can also never lose them again." --------------------------------------
  TL.line('l154',
    c => {      // the wrist stays broken in this save
      const { dev } = curb(c, { up: 1, dev: 'hum' }); const m = at('magcast'), tg = m.clone().lerp(dev.w('headC'), 0.3), cp = tg.clone().add(V(0.3, 0, -0.72));
      cam(c, cp, tg, 28, { push: 0.06 });
      return out(c, { focus: cp.distanceTo(m), blur: 5, range: 0.2 }, g => { const [x, y] = K.px(m); HUD.stamp(g, 'PERMANENT', x, Math.min(y + 230, H * 0.82), ease.out(clamp((c.lt - c.word('wrist') + 0.05) / 0.16)), { size: 96, rot: -0.1 }); });
    }, 'or',
    c => {      // and so does the shoulder
      const { brick } = curb(c); const s = at('sling'), tg = s.clone().lerp(brick.w('headC'), 0.45), cp = tg.clone().add(V(0.18, 0.05, -0.95));
      cam(c, cp, tg, 30, { push: 0.06 });
      return out(c, { focus: cp.distanceTo(s), blur: 5, range: 0.25 }, g => { const [x, y] = K.px(s); HUD.stamp(g, 'PERMANENT', x - 30, Math.min(y + 220, H * 0.82), ease.out(clamp((c.lt - c.word('shoulder') + 0.05) / 0.16)), { size: 96, rot: 0.08 }); });
    }, 'you#2',
    c => {      // and the four of them are in it for good
      const k = ease.out(clamp((c.lt - c.word('lose') + 0.1) / 0.3)); curb(c, { face: 'smirk', brick: 'grin' });
      cam(c, [-0.15, 1.2, 0.6], [-0.2, 0.85, 4.2], 36, { push: 0.08 });
      return out(c, { focus: 3.4, blur: 2, range: 1.5 }, g => {
        if (k <= 0) return; g.save(); g.globalAlpha = k; g.strokeStyle = GOLD; g.lineWidth = 14; g.beginPath(); g.roundRect(60, 50, W - 120, H - 100, 30); g.stroke(); g.restore();
        HUD.label(g, 'SAVED  ' + NEW, W / 2, H * 0.9, 76, { font: 'Bebas', color: GOLD, pop: k });
      });
    });

  // ---- sound ---------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l144', 'the', 'night', { dt: -0.1, to: T('l155', 0) - 0.1, gain: 1.0 }); s('l144', 'the', 'drops', { dt: 0.3, gain: 0.5 });
  s('l144', { at: -0.05 }, 'whoosh', { gain: 0.5 }); for (let i = 0; i < 8; i++) s('l144', { at: 0.12 + i * 0.13 }, 'tick', { gain: 0.6 }); s('l144', 'the', 'chime', { dt: 0.15, gain: 0.45 });
  s('l144', 'the', 'music', { id: 'lofi', dt: -0.2, to: T('l148', 'the#2') - 0.1, gain: 0.9 });
  s('l145', 'dev', 'blip', { dt: 0.1 }); s('l145', 'magazine', 'paper', { gain: 0.7 }); s('l145', 'tape', 'squeak', { gain: 0.5 }); s('l145', 'brick', 'blip', { dt: 0.1 }); s('l145', 'towel', 'swish', { gain: 0.6 });
  s('l146', 'fries', 'paper', { gain: 0.5 }); for (let i = 0; i < 4; i++) s('l146', 'split', 'blip', { dt: 0.05 + i * 0.14, gain: 0.6 });
  s('l147', { at: 0.2 }, 'buzz', { gain: 0.25 }); s('l147', { at: 0.5 }, 'buzz', { gain: 0.25 }); s('l147', { at: 0.8 }, 'buzz', { gain: 0.25 }); s('l147', 'perfect', 'thud', { gain: 0.55 });
  s('l148', 'take', 'paper', { gain: 0.8 }); s('l148', 'friday', 'click'); s('l148', 'thirty', 'tick', { dt: 0.1 }); s('l148', 'the#2', 'music', { id: 'mystery', dt: -0.05, to: T('l150', 0) - 0.15, gain: 0.95 });
  s('l148', 'worst', 'heart'); s('l148', 'the#2', 'van', { dur: 1.6, gain: 0.25 }); s('l148', 'worst', 'thud', { dt: 0.05, gain: 0.5 });
  s('l149', 'slot', 'click', { dt: 0.2 }); s('l149', 'back', 'blip'); s('l149', 'always', 'riser', { dur: 1.2, gain: 0.25 });
  s('l150', { at: -0.55 }, 'inhale', { dur: 0.5, gain: 0.6 }); s('l150', 'save', 'save'); s('l150', 'save', 'pad', { dt: 0.05, dur: 1.4, gain: 0.5 });
  s('l151', { at: 0.15 }, 'swish', { gain: 0.5 }); s('l151', { at: 0.8 }, 'thud', { gain: 0.6 }); s('l151', { at: 0.8 }, 'slap', { gain: 0.6 });
  s('l152', { at: -0.1 }, 'music', { id: 'hook', to: T('l155', 0) - 0.1, gain: 0.7 }); for (let i = 0; i < 6; i++) s('l152', { at: 0.3 + i * 0.15 }, 'tick', { gain: 0.5 });
  s('l152', 'reloading', 'levelup', { dt: -0.22, gain: 0.7 }); s('l152', 'reloading', 'impact', { gain: 0.4 });
  s('l153', 'skill', 'scribble', { dt: 0.25, gain: 0.7 }); s('l153', 'decision', 'thud', { gain: 0.55 }); s('l153', 'decision', 'ding', { dt: 0.05, gain: 0.5 });
  s('l154', 'wrist', 'lock', { gain: 0.8 }); s('l154', 'shoulder', 'lock', { gain: 0.8 }); s('l154', 'lose', 'chime', { gain: 0.45 }); s('l154', 'again', 'pad', { dur: 1.5, gain: 0.4 });
}
