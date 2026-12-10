// XI · Load 612 (lines 126-134): he does not run. He turns to the one person who hates him most and calls Thursday's count.
// Brick's face does not change; his legs do: two steps, and Dev leaves the crossing like a blocking sled. The van takes the
// burritos. For the first time the clock runs past 4:07:34. Loop time tau: the save is 0, the van reaches the crossing at 3.
import { lerpE } from '../../engine/faces.js';
import { THREE, V, A, P, HUD, TF, W, H, TAU, DEG, ST, LOOP, clamp, lerp, smooth, ease, mixPose, srand, rr } from './kit.js';

const TX = ST.theo[0], TZ = ST.theo[2], HX = LOOP.hit[0], HZ = LOOP.hit[1];
const RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run)), RN = V(RUN.z, 0, -RUN.x);
const GOLD = '#FFD23F', RED = '#FF5A4A', ICE = '#7FD8FF', NIGHT = '#17131F';
const BX = 25.9, BZ = -5.25, YOU = V(TX, 1.5, TZ), TOYOU = V(TX - BX, 0, TZ - BZ).normalize();      // Brick at the stop; where Theo is from there
const GLARE = { ...P.BRICK.bored, browIn: 0.1, browOut: 0.4, lidDrop: 0.36, eyeH: 0.07, mw: 0.22, smile: -0.07, crease: 1 };
const SHOCK = { ...P.DEV.look, eyeH: 0.17, eyeW: 0.15, browIn: 0.52, browOut: 0.5, open: 0.15, mw: 0.17, teeth: 1 };
// the block in loop time: the word leaves Theo, Brick's first step, the hit, the burritos on the glass.
// C: where Dev is at the hit; U: Brick's line to him; FLY: metres the two of them travel after it
const T_HUT = 2.1, T_GO = 2.25, T_HIT = 2.8, T_GLASS = 3.042, REACH = 0.5, FLY = 3.8;
const CX = HX, CZ = HZ - LOOP.devV * (3 - T_HIT), U = V(CX - BX, 0, CZ - BZ), DIST = U.length() - REACH; U.normalize();
const HEAD = Math.atan2(U.x, U.z) / DEG, SIDE = V(U.z, 0, -U.x);      // his heading in degrees; the direction to his left

// ---- bodies off their feet (the figure's root is tipped forward by the caller: see tip) -------------------------------------------
// in the air behind a block: arms round what he has hit, legs trailing
const DIVE = (d, q) => { const y = d.hipH + d.spine - 0.08; return { ...P.standPose(d), hip: [0, d.hipH - 0.1, 0], hipRot: [18, 0, 0], chest: [26, 0, 0], head: [-46, 0, 0], handL: [0.27, y, 0.5], handR: [-0.27, y, 0.5], elbowL: [1, -0.4, -0.2], elbowR: [-1, -0.4, -0.2], palmL: [-1, 0, 0.2], palmR: [1, 0, 0.2], fingersL: [-0.4, 0, 1], fingersR: [0.4, 0, 1], curlL: 0.3, curlR: 0.3, footL: [0.13, 0.3 + 0.1 * q, -0.6], footR: [-0.13, 0.18 + 0.2 * q, -0.38], footRotL: [55, 0, 0], footRotR: [45, 0, 0], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1] }; };
// flat on the road, face down, arms thrown ahead; turn: where the head looks
const PRONE = (d, turn = 0) => { const { shY } = A.dimsOf(d); return { ...P.standPose(d, { lean: 0 }), hip: [0, d.hipH, 0], hipRot: [0, 0, 0], chest: [0, 0, 0], head: [-46, turn, 0], handL: [0.3, shY + 0.46, 0.05], handR: [-0.32, shY + 0.38, 0.05], elbowL: [1, 0, -0.3], elbowR: [-1, 0, -0.3], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [0, 1, 0], fingersR: [0, 1, 0], curlL: 0.2, curlR: 0.2, footL: [0.14, d.ankleH + 0.04, -0.03], footR: [-0.14, d.ankleH + 0.04, -0.03], footRotL: [70, 0, 0], footRotR: [70, 0, 0], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1] }; };
// Dev, taken off his feet from behind: back arched, arms and legs left behind him
const TOSSED = d => { const y = d.hipH + d.spine; return { ...P.standPose(d), hip: [0, d.hipH - 0.04, 0], hipRot: [-10, 0, 8], chest: [-22, 0, 6], head: [-22, 12, 0], handL: [0.46, y + 0.36, -0.14], handR: [-0.5, y + 0.44, -0.04], elbowL: [1, 0.3, -0.5], elbowR: [-1, 0.3, -0.5], palmL: [0, 0, 1], palmR: [0, 0, 1], fingersL: [0.3, 1, 0], fingersR: [-0.3, 1, 0], curlL: 0.05, curlR: 0.05, footL: [0.16, 0.3, -0.36], footR: [-0.15, 0.16, -0.12], footRotL: [50, 0, 0], footRotR: [30, 0, 0], kneeL: [0.3, 0, 1], kneeR: [-0.3, 0, 1] }; };

export function add(K) {
  const { TL, cam, fri, again, clock, dial } = K, T = K.time, tag = K.loadTag, rain = K.rainFx;
  const dusk = g => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed: 5 });
  const lens = (d, h) => [BX + TOYOU.x * d, h, BZ + TOYOU.z * d];      // a camera on the line from Brick to Theo, d metres from Brick
  // tip a placed figure forward about its feet (degrees); the next at() stands it up again
  const tip = (a, deg) => { const r = a.fig.root; r.rotation.order = 'YXZ'; r.rotation.x = deg * DEG; r.updateMatrixWorld(true); return a; };

  // ================================================== people ======================================================================
  // a hand beside his mouth; k: how far it has come up
  const yell = (th, k = 1, lean = 11) => {
    const base = { ...K.firm, chest: [lean, 0, 0], head: [-0.8 * lean, 0, 0] }; th.pose(base); const hl = th.fig.J.headC;
    th.pose(mixPose(K.firm, { ...base, handL: [hl.x + 0.1, hl.y - 0.085, hl.z + 0.1], elbowL: [1, -0.5, 0.2], fingersL: [-0.25, 0.45, 0.85], palmL: [-1, 0, 0.2], curlL: 0.25 }, k));
  };
  const devLooks = () => { const dev = K.dev, p0 = K.carry(dev.d, K.walkPh(dev.fig.root.position.z), 0); p0.head = [0, 46, 0]; dev.face('look').pose(p0); };
  const fly = tau => FLY * (1 - Math.exp(-Math.max(0, tau - T_HIT) * 2.6));      // metres travelled since the hit
  // the van's nose: at speed up to the crossing, then on the brakes (it stops some eleven metres on)
  const vanAt = tau => { const tb = clamp((tau - 3.05) / 1.6) * 1.6; return HX + LOOP.vanFront + LOOP.vanV * (3 - Math.min(tau, 3.05)) - (LOOP.vanV * tb - 0.5 * (LOOP.vanV / 1.6) * tb * tb); };
  // Gull Street at loop time tau of load 612: as ever until Brick goes; then the block, the flight and the road
  const stage = (c, tau, { face = 'resolve', turn = 1 } = {}) => {
    const L = fri(c, { tau, turn, face }), { van } = L, s = fly(tau), q = clamp(s / (FLY * 0.9)), hop = 0.42 * 4 * q * (1 - q), down = smooth(clamp((q - 0.6) / 0.4)), tb = lerp(30, 88, smooth(clamp(q / 0.9))), yb = hop + 0.13 * down, OFF = 0.27;
    const vx = vanAt(tau), brk = clamp((tau - 3.05) / 1.6); van.root.position.x = vx; van.update(c.t, { dist: HX + LOOP.vanFront + LOOP.vanV * 3 - vx, speed: LOOP.vanV * (1 - brk), lights: 1, brake: tau > 3.05 ? 1 : 0 });
    let b;
    if (tau < T_GO) { b = K.brick.at(BX, BZ, -62, ST.CURB).face(GLARE); const p0 = A.crossed(b.d, { lean: -3 }); b.pose(p0); const e = b.eyes(YOU); b.pose({ ...p0, head: [e[0], e[1], 0] }); }
    else if (tau < T_HIT) {
      const k = (tau - T_GO) / (T_HIT - T_GO), d = (DIST - 0.12) * (0.25 * k + 0.75 * k * k), x = BX + U.x * d - SIDE.x * OFF * k, z = BZ + U.z * d - SIDE.z * OFF * k;
      b = K.brick.at(x, z, lerp(-62, HEAD, smooth(clamp(k / 0.25))), ST.CURB * clamp((-ST.ROAD - z) / 0.25)).face(GLARE);
      b.pose(mixPose(A.crossed(b.d, { lean: -3 }), A.lineStance(b.d, { drive: clamp((k - 0.1) / 0.3), ph: (0.1 + k) % 1 }), smooth(clamp(k / 0.2))));
    } else {      // his shoulder goes in at Dev's hips, his head past them on the right; from there the two travel as one
      const d = DIST - 0.12 + s, x = BX + U.x * d - SIDE.x * OFF, z = BZ + U.z * d - SIDE.z * OFF;
      b = K.brick.at(x, z, HEAD, yb).face({ ...P.BRICK.strain }); tip(b, tb); b.pose(mixPose(DIVE(b.d, q), PRONE(b.d, 30), down));
    }
    const dev = K.dev;
    if (tau >= T_HIT) {
      const shY = A.dimsOf(K.brick.d).shY, hh = dev.d.hipH, td = lerp(4, 88, smooth(clamp(q / 0.95))), lift = clamp((tau - T_HIT) / 0.05);
      const d = DIST - 0.12 + s + shY * Math.sin(tb * DEG) + 0.1 - hh * Math.sin(td * DEG), y = Math.max(0, yb + shY * Math.cos(tb * DEG) - hh * Math.cos(td * DEG) - 0.06) * lift + 0.08 * down;
      dev.at(BX + U.x * d + SIDE.x * 0.06 * down, BZ + U.z * d + SIDE.z * 0.06 * down, HEAD + lerp(-24, 14, q), y).face(SHOCK); tip(dev, td);
      dev.pose(mixPose(TOSSED(dev.d), PRONE(dev.d, -40), down)); dev.b1.visible = dev.b2.visible = false;
    } else if (tau > 2.6) devLooks();
    return { ...L, vx, s, q, b, dev };
  };
  // the burritos on their own: up out of his fists, and onto the glass of the van, which keeps them
  // on the windshield (the van body's frame: +Z forward, +Y up): the tube lies across the glass, its tape facing out
  const GLASS = new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)), _tq = new THREE.Quaternion();
  const burritos = (tau, van) => {
    if (tau < T_HIT) return;
    [['burA', 0.14, 0.05, 0.5], ['burB', -0.14, -0.55, -0.35]].forEach(([name, dx, zl, tilt], i) => {
      const dt = tau - T_HIT, e = clamp(dt / (T_GLASS - T_HIT));
      if (tau >= T_GLASS) {      // stuck: carried by the van's body, so they ride its dive when it brakes; just proud of the wipers
        const o = K[name]; if (o.root.parent !== van.body) van.body.add(o.root); o.root.visible = true;
        o.root.position.set(zl, 1.52 - 0.1 * clamp((tau - T_GLASS) / 0.5), 2.455); o.root.scale.set(1, 0.62, 1);
        o.root.quaternion.setFromRotationMatrix(GLASS).premultiply(_tq.setFromAxisAngle(V(0, 0, 1), -tilt)); return;
      }
      const o = K.show(name, CX + dx, 1.12 + 2.8 * dt - 4.9 * dt * dt, lerp(CZ + 0.25, ST.vanZ + zl, e * e)); o.root.scale.set(1, 1, 1);
      o.root.rotation.set(dt * 9 + i, dt * 6, 0.4 + dt * 7);
    });
  };

  // ================================================== drawings ====================================================================
  // a shout on its way across the frame: arcs travelling from a to b
  const arcs = (g, t, a, b, { n = 3, r = 110, color = '#FFFFFF' } = {}) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); g.save(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const u = (t * 2.2 + i / n) % 1, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), rad = r * (1.55 - 0.55 * u); g.globalAlpha = Math.sin(u * Math.PI);
      for (const [col, lw] of [[HUD.INK, 30 - 8 * u], [color, 16 - 6 * u]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x - Math.cos(ang) * rad, y - Math.sin(ang) * rad, rad, ang - 0.6, ang + 0.6); g.stroke(); }
    }
    g.restore();
  };
  // a status, as the game would flag it
  const status = (g, text, x, y, k, color = ICE) => {
    if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = '64px Pixel'; const w = g.measureText(text).width + 90;
    g.fillStyle = 'rgba(20,14,30,0.85)'; g.beginPath(); g.roundRect(-w / 2, -56, w, 112, 18); g.fill(); g.strokeStyle = color; g.lineWidth = 6; g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4); g.restore();
  };
  // what a lineman hits all week: a padded dummy on a steel sled. tn: the name goes on the pad; th: and it is hit
  const sled = (g, t, tn, th) => {
    dusk(g); HUD.label(g, 'BLOCKING SLED', 150, 150, 84, { align: 'left', color: HUD.ORANGE, font: 'Bebas' }); HUD.label(g, 'WHAT A LINEMAN HITS ALL WEEK', 150, 232, 54, { align: 'left', font: 'Bebas', pop: ease.out(clamp((t - 0.1) / 0.12)) });
    const gx = 1060, gy = 880, k = ease.out(clamp(t / 0.18)), hit = t > th ? 1 - Math.exp(-(t - th) * 9) : 0;
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 6; g.beginPath(); g.moveTo(200, 1000); g.lineTo(1800, 1000); g.stroke();
    g.save(); g.translate(1300, 962); g.scale(1.12, 1.12); g.translate(-gx, -gy); g.save(); g.translate((1 - k) * 700 + 60 * hit, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const steel = (pts, lw) => { for (const [col, w] of [[HUD.INK, lw + 16], ['#C9CED9', lw]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } };
    steel([[gx - 300, gy], [gx + 400, gy], [gx + 450, gy - 46]], 28); steel([[gx + 300, gy], [gx - 170, gy - 330]], 22); steel([[gx - 110, gy], [gx - 200, gy - 430]], 28);
    g.save(); g.translate(gx - 290, gy - 330); g.rotate(-0.16 + 0.1 * hit); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-116, -250, 232, 500, 76); g.fill(); g.fillStyle = '#23407A'; g.beginPath(); g.roundRect(-100, -234, 200, 468, 62); g.fill();
    g.fillStyle = GOLD; g.fillRect(-100, 60, 200, 30); g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.roundRect(-84, -214, 46, 300, 22); g.fill();
    const kn = ease.out(clamp((t - tn) / 0.12));      // a strip of tape with his name on it
    if (kn > 0) { g.save(); g.translate(4, -96); g.rotate(0.07); g.scale(2 - kn, 2 - kn); g.globalAlpha = kn; g.fillStyle = HUD.INK; g.fillRect(-98, -58, 196, 116); g.fillStyle = '#F4E9C9'; g.fillRect(-90, -50, 180, 100); g.fillStyle = '#1B1A22'; g.font = '86px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DEV', 0, 6); g.restore(); }
    g.restore(); g.restore();
    if (t > th) {      // the hit, from the left
      const u = t - th, x = gx - 470 + 60 * hit, y = gy - 330; HUD.burstStar(g, x, y, 190 * ease.out(clamp(u / 0.08)), 4, { fill: GOLD, stroke: HUD.INK, lw: 12, alpha: 1 - smooth(clamp((u - 0.16) / 0.2)) });
      HUD.speedLines(g, 1300 + 1.12 * (x - gx), 962 + 1.12 * (y - gy), { n: 26, inner: 0.2, reach: 0.4, alpha: 0.6 * Math.exp(-u * 5), seed: 3 });
    }
    g.restore();
  };
  // the three seconds he has lived six hundred times - and the fourth, which nobody has seen. tl: the playhead reaches 3.2
  const beyond = (g, t, tl) => {
    dusk(g); HUD.label(g, 'LOAD 612', 150, 150, 84, { align: 'left', color: HUD.ORANGE, font: 'Bebas' }); const x0 = 150, sw = 324, y = H * 0.62, X = s => x0 + s * sw, tau = t < tl ? lerp(2.55, 3.2, smooth(clamp(t / tl))) : 3.2, past = tau > 3, px = X(tau);
    for (let i = 0; i < 3; i++) { const x = X(i); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(x + 4, y - 58, sw - 8, 116, 16); g.fill(); g.fillStyle = i === 2 ? RED : HUD.ORANGE; g.beginPath(); g.roundRect(x + 14, y - 48, sw - 28, 96, 10); g.fill(); HUD.label(g, String(i + 1), x + sw / 2, y + 4, 84); }
    g.save(); g.setLineDash([18, 16]); g.lineWidth = 8;
    for (let i = 3; i < 5; i++) { g.strokeStyle = past ? GOLD : 'rgba(255,255,255,0.3)'; g.beginPath(); g.roundRect(X(i) + 14, y - 48, sw - 28, 96, 10); g.stroke(); }
    g.strokeStyle = RED; g.beginPath(); g.moveTo(X(3), y - 76); g.lineTo(X(3), H * 0.24); g.stroke(); g.restore();
    for (let i = 3; i < 5; i++) HUD.label(g, '?', X(i) + sw / 2, y + 4, 84, { color: past ? GOLD : '#FFFFFF', alpha: past ? 1 : 0.4 });
    if (past) { g.fillStyle = GOLD; g.beginPath(); g.roundRect(X(3) + 14, y - 48, Math.max(8, px - X(3) - 14), 96, 10); g.fill(); }
    HUD.label(g, '4:07:31', x0 + 20, y + 124, 62, { font: 'Elite', align: 'left' }); HUD.label(g, '4:07:34', X(3), y + 124, 62, { font: 'Elite', color: RED }); HUD.label(g, '4:07:35', X(4), y + 124, 62, { font: 'Elite', color: GOLD, pop: ease.out(clamp((t - tl) / 0.12)) });
    g.fillStyle = HUD.INK; g.beginPath(); g.moveTo(px, y - 62); g.lineTo(px - 34, y - 122); g.lineTo(px + 34, y - 122); g.closePath(); g.fill(); g.fillStyle = past ? GOLD : '#FFFFFF'; g.beginPath(); g.moveTo(px, y - 74); g.lineTo(px - 22, y - 114); g.lineTo(px + 22, y - 114); g.closePath(); g.fill();
    clock(g, tau, px + 96, y - 230, 190 * (1 + (t > tl ? 0.14 * Math.exp(-(t - tl) * 7) : 0)), { dec: 1, color: past ? GOLD : '#FFFFFF' });
    HUD.label(g, 'NEVER PLAYED', X(4.45), y - 112, 76, { color: GOLD, font: 'Bebas', pop: ease.out(clamp((t - tl - 0.15) / 0.12)) });
  };

  // ================================================== XI · load 612 ===============================================================
  // ---- 126 ""Save what?" says Mia." ----------------------------------------------------------------------------------------------------
  TL.line('l126', again(612, 17, { sat: 0.72 }), 'says',
    c => {      // this time he lets the breath go before anything else
      const k = smooth(clamp((c.lt - 0.2) / 0.4)), tau = 0.5 + 0.2 * c.lt, { th } = fri(c, { tau, face: lerpE({ ...TF.calm, shut: 1 }, TF.resolve, k) }); th.pose({ ...K.firm, chest: [lerp(7, 2, k), 0, 0], head: [lerp(8, -2, k), -8, 0] });
      const hd = th.w('headC'); cam(c, [-2.05, 1.5, 5.15], [hd.x - 0.024, hd.y, hd.z + 0.097], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.15, sat: lerp(0.72, 1.05, k) }, g => { rain(g, c, 0.08); tag(g, 612, { tau }); });
    });

  // ---- 127 "Three seconds. You don't run." ---------------------------------------------------------------------------------------------
  TL.line('l127',
    c => {      // the same three seconds: Dev on his way to the kerb, Brick at the stop, the van somewhere up the street
      const tau = 0.7 + 0.5 * c.lt; stage(c, tau); K.theo.off();
      K.set.shelterL.intensity = 1.5; cam(c, [25.0, 1.6, 3.5], [25.2, 1.35, -5.0], 16, { push: 0.05, hand: 0.6 });
      return K.out(c, { focus: 8.8, blur: 3, range: 0.6 }, g => { rain(g, c, 0.12); dial(g, W * 0.82, H * 0.2, 120, tau, HUD.ORANGE); tag(g, 612, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'you',
    c => {      // and the feet that have run it six hundred times stay where they are
      const tau = 1.3 + 0.3 * c.lt; fri(c, { tau, face: 'resolve' });
      cam(c, [TX + 1.05, 0.3, TZ - 1.2], [TX + 0.02, 0.37, TZ], 26, { push: 0.1 });
      return K.out(c, { focus: 1.5, blur: 5, range: 0.3 }, g => { rain(g, c, 0.12); tag(g, 612, { tau, bar: true }); });
    });

  // ---- 128 "You turn to the one person who hates you most." ----------------------------------------------------------------------------
  TL.line('l128',
    c => {      // he turns - not to the crossing: to the bus stop
      const k = smooth(clamp((c.lt - 0.1) / 0.5)), tau = 1.45 + 0.2 * c.lt; fri(c, { tau, turn: k, face: 'resolve' });
      cam(c, [TX + 1.3, 1.22, TZ - 3.5], [TX + 0.5, 1.2, TZ], 30, { push: 0.07 });
      return K.out(c, { focus: 3.6, blur: 3, range: 0.6 }, g => { rain(g, c, 0.12); tag(g, 612, { tau, bar: true }); });
    }, 'who',
    c => {      // arms crossed, as he has stood for six hundred loads
      const tau = 1.75 + 0.15 * c.lt, { b } = stage(c, tau); K.theo.off(); const hd = b.w('headC');
      cam(c, lens(3.2, 1.6), [hd.x, hd.y - 0.22, hd.z], 24, { push: 0.08 });
      return K.out(c, { focus: 3.2, blur: 4, range: 0.5 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.1); status(g, 'GRUDGE', x + 380, y - 120, ease.out(clamp((c.lt - 0.3) / 0.14)), RED); tag(g, 612, { tau, bar: true }); }, { focus: [BX, BZ] });
    });

  // ---- 129 ""BLUE EIGHTY! SET! HUT!"" --------------------------------------------------------------------------------------------------
  TL.line('l129',
    c => {      // Thursday's count, from a boy who has never played a down
      const tau = 1.85 + 0.2 * c.lt, { th } = fri(c, { tau, turn: 1, face: c.lt > 0.06 ? 'shout' : 'resolve' }); yell(th, ease.out(clamp(c.lt / 0.12)), 12);
      const hd = th.w('headC'); cam(c, [TX + 1.5, 0.8, TZ + 0.45], [hd.x + 0.1, hd.y - 0.08, hd.z - 0.25], 30, { push: 0.08, shake: 0.03, decay: 4, from: 0.06 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        const [x, yy] = K.px(hd); rain(g, c, 0.1); HUD.bubble(g, 'BLUE EIGHTY!', x + 700, yy - 100, { tx: x + 170, ty: yy + 40, k: (c.lt - 0.05) / 0.1, size: 130, font: 'Anton', shake: 3 }); tag(g, 612, { tau, bar: true });
      });
    }, 'set',
    c => {      // it reaches him the way it reached him on Thursday
      const tau = 2.0 + 0.1 * c.lt, { b } = stage(c, tau); K.theo.off(); K.set.shelterL.intensity = 0.6; const hd = b.w('headC');
      cam(c, [25.46, 1.82, -3.82], [hd.x - 0.1, hd.y, hd.z + 0.03], 22, { push: 0.08, hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 7, range: 0.15 }, g => {
        const [x, y] = K.px(hd); arcs(g, c.lt, [-120, y - 40], [x - 190, y - 10], { r: 150 }); rain(g, c, 0.1);
        HUD.label(g, 'SET!', W * 0.2, H * 0.76, 190, { rot: -0.08, pop: clamp((c.lt - 0.02) / 0.08) }); tag(g, 612, { tau, bar: true });
      }, { focus: [BX, BZ] });
    }, 'hut',
    c => {      // and the word his legs know
      const tau = T_HUT - 0.04 + 0.1 * c.lt, { th } = fri(c, { tau, turn: 1, face: 'shout' }); yell(th, 1, 15);
      const hd = th.w('headC'), cp = V(TX, 1.2, TZ).addScaledVector(RUN, 1.78).addScaledVector(RN, -0.76);
      cam(c, [cp.x, cp.y, cp.z], [hd.x + 0.2 * RN.x, hd.y - 0.03, hd.z + 0.2 * RN.z], 20, { push: 0.08, shake: 0.04, decay: 4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        const [x, yy] = K.px(hd); HUD.speedLines(g, x + 60, yy + 40, { n: 40, inner: 0.5, reach: 0.5, alpha: 0.5 * Math.exp(-c.lt * 2.2), seed: 5 + (c.f >> 1) });
        rain(g, c, 0.1); HUD.bigWord(g, 'HUT!', W * 0.78, H * 0.22, c.lt - 0.02, { size: 210, f: c.f });
      });
    });

  // ---- 130 "Brick's face doesn't change. His legs do." ---------------------------------------------------------------------------------
  TL.line('l130',
    c => {      // nothing above the neck has agreed to anything
      const tau = T_HUT + 0.05 * c.lt, { b } = stage(c, tau); K.theo.off(); const hd = b.w('headC');
      cam(c, lens(2.0, hd.y + 0.03), [hd.x, hd.y - 0.01, hd.z], 13, { push: 0.12, hand: 0.5 });
      return K.out(c, { focus: 2.0, blur: 6, range: 0.2 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.1); status(g, 'NO CHANGE', W * 0.78, y - 300, ease.out(clamp((c.lt - c.word("doesn't")) / 0.14)), ICE); tag(g, 612, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'his',
    c => {      // below it, ten thousand snaps answer for him
      const tau = T_GO - 0.08 + 0.34 * c.lt, { b } = stage(c, tau); K.theo.off(); const go = tau - T_GO, p = b.fig.root.position;
      const cp = V(BX, 0, BZ).addScaledVector(SIDE, -2.3).addScaledVector(U, 0.5); cam(c, [cp.x, 0.42, cp.z], [BX + U.x * 0.55, 0.58, BZ + U.z * 0.55], 30, { push: 0.06, shake: 0.02, decay: 5, from: 0.24 });
      if (go > 0) { const sp = K.show('splash', BX + U.x * 0.1, ST.CURB + 0.005, BZ + U.z * 0.1); sp.update(go * 1.2, { dir: [-U.x, -U.z], k: 0.7 }); }
      return K.out(c, { focus: K.pos.distanceTo(p), blur: 4, range: 0.5 }, g => {
        rain(g, c, 0.1); clock(g, 0.15 * clamp(c.lt / 0.24), W * 0.86, H * 0.74, 180, { color: go > 0 ? GOLD : '#FFFFFF' }); HUD.label(g, 'EAR TO LEGS', W * 0.8, H * 0.88, 64, { font: 'Bebas' }); tag(g, 612, { tau, bar: true });
      }, { focus: [p.x, p.z], time: c.t - c.lt * 0.6 });
    });

  // ---- 131 "Two steps." ----------------------------------------------------------------------------------------------------------------
  TL.line('l131',
    c => {      // one: off the kerb
      const tau = lerp(2.42, 2.56, c.u), { b } = stage(c, tau); K.theo.off(); const p = b.fig.root.position, sp = K.show('splash', p.x - U.x * 0.3, 0.16, p.z - U.z * 0.3); sp.update(0.05 + c.lt * 0.5, { dir: [-U.x, -U.z], k: 0.8 });
      cam(c, [21.3, 0.9, -5.94], [24.9, 0.95, -3.8], 34, { shake: 0.03, decay: 6 });
      return K.out(c, { focus: K.pos.distanceTo(p), blur: 4, range: 0.6, bloom: [0.22, 0.5, 0.96], exposure: 0.9 }, g => { rain(g, c, 0.12); HUD.label(g, 'STEP 1', W * 0.16, H * 0.84, 160, { color: GOLD, pop: ease.out(clamp(c.lt / 0.1)) }); HUD.flash(g, 0.18 * (1 - c.lt / 0.1)); tag(g, 612, { tau, bar: true }); }, { focus: [p.x, p.z], time: c.t - c.lt * 0.7 });
    }, 0.5,
    c => {      // two: in the road, with the van's lamps on both of them
      const tau = lerp(2.62, 2.76, c.u), { b } = stage(c, tau); K.theo.off(); const p = b.fig.root.position, sp = K.show('splash', p.x - U.x * 0.3, 0.005, p.z - U.z * 0.3); sp.update(0.05 + c.lt * 0.5, { dir: [-U.x, -U.z], k: 1 });
      cam(c, [21.6, 0.8, -5.09], [24.7, 0.95, -3.25], 34, { shake: 0.03, decay: 6 });
      return K.out(c, { focus: K.pos.distanceTo(p), blur: 4, range: 0.6, bloom: [0.22, 0.5, 0.96], exposure: 0.9 }, g => { rain(g, c, 0.12); HUD.label(g, 'STEP 2', W * 0.16, H * 0.84, 160, { color: GOLD, pop: ease.out(clamp(c.lt / 0.1)) }); HUD.flash(g, 0.18 * (1 - c.lt / 0.1)); tag(g, 612, { tau, bar: true }); }, { focus: [p.x, p.z], time: c.t - c.lt * 0.7 });
    });

  // ---- 132 "He hits Dev like a blocking sled." -----------------------------------------------------------------------------------------
  TL.line('l132',
    c => {      // the block
      const th = 0.12, tau = c.lt < th ? lerp(T_HIT - 0.06, T_HIT, c.lt / th) : T_HIT + 0.1 * (c.lt - th), { b, vx, van } = stage(c, tau); K.theo.off(); burritos(tau, van);
      cam(c, [22.6, 0.9, -4.3], [CX - 0.15, 1.05, CZ - 0.3], 32, { shake: 0.09, decay: 7, from: th });
      return K.out(c, { focus: K.pos.distanceTo(V(CX, 1, CZ)), blur: 4, range: 0.6, bloom: [0.3, 0.6, 0.93], exposure: 0.92 }, g => {
        const [x, y] = K.px(V(CX, 1.1, CZ)), u = c.lt - th; if (u > 0) { HUD.burstStar(g, x, y, 250 * ease.out(clamp(u / 0.07)), 7, { fill: '#FFFFFF', stroke: HUD.INK, lw: 12, alpha: 0.9 * (1 - smooth(clamp((u - 0.08) / 0.16))) }); HUD.speedLines(g, x, y, { n: 60, inner: 0.3, reach: 0.6, alpha: 0.8 * Math.exp(-u * 4), seed: c.f }); HUD.flash(g, 0.7 * (1 - u / 0.09)); }
        rain(g, c, 0.1);
      }, { focus: [CX, CZ], time: c.t - c.lt * 0.8 });
    }, 'dev',
    c => {      // off the crossing, the two of them, with the van where they were
      const tau = lerp(2.88, 3.14, c.u), { b, vx, van } = stage(c, tau); K.theo.off(); burritos(tau, van); const p = b.fig.root.position;
      cam(c, [21.1, 0.65, 1.7], [23.2, 1.3, -1.2], 40, { push: 0.05, shake: 0.02 });
      return K.out(c, { focus: K.pos.distanceTo(V(p.x, 0.8, p.z)), blur: 4, range: 0.8, bloom: [0.5, 0.7, 0.88] }, g => { rain(g, c, 0.1); HUD.speedLines(g, W * 0.5, H * 0.5, { n: 40, inner: 0.6, reach: 0.4, alpha: 0.35, seed: c.f >> 1 }); }, { focus: [p.x, p.z], time: c.t - c.lt * 0.7 });
    }, 'blocking',
    c => K.flat(c, NIGHT, g => { sled(g, c.lt, c.word('sled') - 0.3, c.word('sled') - 0.08); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.18))); }));

  // ---- 133 "The van takes the burritos. And nothing else." -----------------------------------------------------------------------------
  TL.line('l133',
    c => {      // two burritos in the air, where Dev was
      const tau = lerp(2.99, 3.06, c.u), { vx, van } = stage(c, tau); K.theo.off(); burritos(tau, van);
      cam(c, [23.25, 1.42, -2.12], [24.3, 1.5, -2.22], 34, { push: 0.04, shake: 0.012 });
      return K.out(c, { focus: 1.05, blur: 4, range: 0.5, bloom: [0.45, 0.7, 0.9], exposure: 0.85 }, g => { rain(g, c, 0.1); HUD.flash(g, 0.5 * smooth(clamp((c.lt - (c.dur - 0.1)) / 0.1))); }, { focus: [CX, CZ], time: c.t - c.lt * 0.9 });
    }, 'burritos',
    c => {      // the van takes them
      const tau = lerp(3.07, 3.5, c.u), { vx, van } = stage(c, tau); K.theo.off(); burritos(tau, van);
      cam(c, [vx - 2.36 - 1.15, 1.6, ST.vanZ - 0.2], [vx - 2.36, 1.5, ST.vanZ - 0.25], 36, { shake: 0.015, hand: 0.6 });
      return K.out(c, { focus: 1.15, blur: 3, range: 0.8, exposure: 0.85 }, g => { rain(g, c, 0.1); HUD.label(g, '-2 BURRITOS', W * 0.5, H * 0.2 - 60 * ease.out(clamp(c.lt / 0.5)), 140, { color: RED, pop: ease.out(clamp((c.lt - 0.08) / 0.12)), alpha: 1 - smooth(clamp((c.lt - 0.75) / 0.2)) }); HUD.flash(g, 0.6 * (1 - c.lt / 0.1)); }, { focus: [vx - 2.4, ST.vanZ], time: c.t - c.lt * 0.5 });
    }, 'and',
    c => {      // and nothing else: the two of them come down on the far side of its lane
      const tau = lerp(3.14, 3.62, ease.out(c.u)), { b, dev, q } = stage(c, tau); K.theo.off(); const p = dev.fig.root.position;
      if (q > 0.86) { const sp = K.show('splash', p.x, 0.005, p.z); sp.update((tau - 3.36) * 1.2, { dir: [U.x, U.z], k: 1.2 }); }
      cam(c, [20.2, 1.25, 3.3], [22.6, 0.45, 0.2], 34, { push: 0.06, shake: 0.03, decay: 3, from: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(V(p.x, 0.4, p.z)), blur: 4, range: 0.8 }, g => { rain(g, c, 0.1); HUD.stats(g, ['THE VAN', 'TOOK'], [['BURRITOS', '2', 1], ['DEV', '0', 0]], c.lt - 0.5, { x: 1210, y: 90, w: 620 }); }, { focus: [p.x, p.z], time: c.t - c.lt * 0.6 });
    });

  // ---- 134 "Three point two seconds. You've never been here before." -------------------------------------------------------------------
  TL.line('l134',
    c => K.flat(c, NIGHT, g => { beyond(g, c.lt, c.word('two') + 0.2); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.2))); }), "you've",
    c => {      // the second after: he has never seen his own street in it
      const k = smooth(clamp(c.lt / 0.5)), tau = 3.4 + 0.5 * c.lt, { th } = stage(c, tau, { face: lerpE({ ...TF.curious, eye: 1.15, lid: 0 }, TF.calm, 0.3 * k) }); th.pose({ ...K.firm, chest: [lerp(8, 2, k), 0, 0], head: [lerp(6, -4, k), -6, 0] });
      const hd = th.w('headC'), cp = V(TX, 1.45, TZ).addScaledVector(RUN, 1.75).addScaledVector(RN, -0.5); cam(c, [cp.x, cp.y, cp.z], [hd.x, hd.y - 0.02, hd.z], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { rain(g, c, 0.1); tag(g, 612, { tau, bar: true, over: true }); });
    }, 'here',
    c => {      // Gull Street, 4:07:35: the first second nobody has played
      const tau = 4.3 + 0.4 * c.lt; stage(c, tau);
      cam(c, [-14, 8.5, 2.2], [10, 0.3, 1.5], 36, { push: 0.04 });
      return K.out(c, { focus: 30, blur: 2, range: 0.9 }, g => { rain(g, c, 0.14); HUD.nameCard(g, 'NEW AREA', 'FRI 4:07:35 PM', c.lt - 0.12, { x: 110, y: H - 300, color: GOLD }); tag(g, 612, { tau, bar: true, over: true }); });
    });

  // ---- sound -------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, cuesAt = (t, sfx, o = {}) => K.cues.push({ t: +t.toFixed(3), sfx, ...o });
  s('l126', { at: -0.1 }, 'rain', { to: T('l135', 0) - 0.1, gain: 1.6 });
  s('l126', { at: 0 }, 'music', { id: 'hook', to: T('l129', 0) - 0.15, gain: 1.05 }); s('l129', 'hut', 'music', { id: 'pep', to: T('l133', 0) - 0.1, gain: 0.75 }); s('l134', "you've", 'music', { id: 'lofi', to: T('l135', 0) - 0.12, gain: 0.9 });
  s('l126', { at: -0.4 }, 'load'); s('l126', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l126', 'says', 'inhale', { dt: 0.05, dur: 0.7 });
  for (let i = 0; i < 3; i++) s('l127', { at: 0.05 + i * 0.3 }, 'tick'); s('l127', 'you', 'drops', { gain: 0.6 }); s('l127', 'run', 'thud', { dt: 0.05, gain: 0.5 });
  s('l128', 'turn', 'squeak', { gain: 0.7 }); s('l128', 'turn', 'whoosh', { dt: 0.05, gain: 0.4 }); s('l128', 'who', 'thud', { dt: 0.02, gain: 0.45 }); s('l128', 'hates', 'lock', { dt: 0.25, gain: 0.7 }); s('l128', 'most', 'heart', { dt: 0.1 });
  s('l129', { at: -0.02 }, 'boom', { gain: 0.5 }); s('l129', { at: -0.02 }, 'whoosh', { gain: 0.6 }); s('l129', 'set', 'swish', { dt: -0.02 }); s('l129', 'set', 'blip', { dt: 0.12 }); s('l129', 'hut', 'boom', { dt: -0.05, gain: 0.5 }); s('l129', 'hut', 'whoosh', { dt: -0.05, gain: 0.6 }); s('l129', 'hut', 'impact', { dt: 0.02, gain: 0.35 });
  s('l130', { at: 0.1 }, 'heart'); s('l130', "doesn't", 'blip', { dt: 0.05 }); s('l130', 'his', 'switch', { dt: 0.02 }); s('l130', 'legs', 'squeak', { dt: 0.1 }); s('l130', 'legs', 'ding', { dt: 0.14, gain: 0.5 }); s('l130', 'do', 'splash', { dt: -0.05, gain: 0.5 }); s('l130', 'do', 'riser', { dt: 0, dur: 0.9, gain: 0.3 });
  s('l131', { at: 0 }, 'thud', { gain: 0.5 }); s('l131', { at: 0.02 }, 'splash', { gain: 0.42 }); s('l131', 0.5, 'thud', { gain: 0.5 }); s('l131', 0.5, 'splash', { dt: 0.02, gain: 0.45 }); s('l131', 0.5, 'horn', { dt: 0.1, gain: 0.36 }); s('l131', 0.5, 'van', { dt: 0, dur: 0.9, gain: 0.3, close: 1 });
  s('l132', { at: 0.03 }, 'impact', { gain: 0.5 }); s('l132', { at: 0.03 }, 'bonk', { gain: 0.7 }); s('l132', { at: 0.12 }, 'gasp', { gain: 0.6 }); s('l132', 'dev', 'whoosh', { dt: 0, gain: 0.6 }); s('l132', 'dev', 'foil', { dt: 0.2, gain: 0.7 });
  s('l132', 'blocking', 'switch', { dt: 0 }); s('l132', 'blocking', 'creak', { dt: 0.08, gain: 0.6 }); cuesAt(T('l132', 'sled') - 0.3, 'slap', { gain: 0.7 }); cuesAt(T('l132', 'sled') - 0.08, 'impact', { gain: 0.45 }); cuesAt(T('l132', 'sled') - 0.04, 'clatter', { gain: 0.5 });
  s('l133', { at: -0.02 }, 'van', { dur: 1.3, gain: 0.5, close: 1 }); s('l133', { at: 0.1 }, 'riser', { dur: 0.7, gain: 0.3 }); s('l133', 'burritos', 'slap', { dt: -0.02 }); s('l133', 'burritos', 'foil', { dt: 0.02 }); s('l133', 'burritos', 'splash', { dt: 0.05, gain: 0.5 }); s('l133', 'burritos', 'squeak', { dt: 0.45, gain: 0.6 });
  s('l133', 'and', 'thud', { dt: 0.3, gain: 0.55 }); s('l133', 'and', 'splash', { dt: 0.34, gain: 0.6 }); s('l133', 'nothing', 'ding', { dt: 0.15, gain: 0.5 }); s('l133', 'else', 'buzz', { dt: 0.1, gain: 0.25 }); s('l133', 'else', 'blip', { dt: 0.12 });
  s('l134', { at: 0 }, 'switch'); for (let i = 0; i < 4; i++) s('l134', { at: 0.1 + i * 0.16 }, 'tick'); s('l134', 'two', 'chime', { dt: 0.2, gain: 0.5 }); s('l134', 'two', 'thud', { dt: 0.2, gain: 0.5 }); s('l134', 'seconds', 'ding', { dt: 0.25, gain: 0.5 });
  s('l134', "you've", 'heart', { dt: 0.05 }); s('l134', 'never', 'inhale', { dt: 0, dur: 0.7 }); s('l134', 'here', 'whoosh', { dt: -0.05, gain: 0.4 }); s('l134', 'here', 'pad', { dt: 0.05, dur: 1.4, gain: 0.6 }); s('l134', 'before', 'chime', { dt: 0, gain: 0.4 });
}
