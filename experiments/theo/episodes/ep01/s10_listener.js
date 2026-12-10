// X · Listener (lines 114-125): he yells at Brick, and Brick remembers Tuesday. Words take too long - until Theo remembers
// Thursday's count. Level eight. Loop time tau runs from the save (0) to the hit (3 s); the tag in the corner counts Friday's loads.
import { lerpE } from '../../engine/faces.js';
import { V, A, P, HUD, TF, W, H, TAU, ST, LOOP, clamp, lerp, smooth, ease, mixPose, srand, rr } from './kit.js';

const TX = ST.theo[0], TZ = ST.theo[2], HX = LOOP.hit[0], HZ = LOOP.hit[1];
const RUN = V(Math.sin(LOOP.run), 0, Math.cos(LOOP.run)), RN = V(RUN.z, 0, -RUN.x);
const GOLD = '#FFD23F', RED = '#FF5A4A', ICE = '#7FD8FF', NIGHT = '#17131F';
const FROZEN = { sat: 0.55, vig: 0.5 }, MEMO = { sat: 0.5, vig: 0.42, exposure: 1.12 };      // a frozen frame; a memory
const BX = 25.9, BZ = -5.25, YOU = V(TX, 1.5, TZ);      // Brick, beside the bus shelter; and where he looks when he looks at Theo
const TOYOU = V(TX - BX, 0, TZ - BZ).normalize();
const GBX = -8, GTX = 4, TUE = 152.9;                   // Tuesday's gym as section III left it: Brick's line, Theo's, the moment it stopped at
const PASS = [[0.27, 1.5], [-0.25, 1.22], [0.02, 1.84], [0.3, 0.95], [-0.29, 1.52], [0.24, 1.3], [-0.03, 1.86], [-0.26, 1.0], [0.3, 1.56], [-0.3, 1.34], [0.05, 1.88], [0.27, 1.1], [-0.27, 1.5], [0.26, 1.38]];
const LINE = [-1.65, -0.55, 0.55, 1.65], NAMES = ['m1', 'brick', 'm2', 'm3'], QB = [0, -1.5];      // Thursday's line (Brick is the second) and its quarterback
const GLARE = { ...P.BRICK.bored, browIn: 0.1, browOut: 0.4, lidDrop: 0.36, eyeH: 0.07, mw: 0.22, smile: -0.07, crease: 1 };
const LISTEN = { ...P.BRICK.bored, browIn: 0.25, lookY: -0.07, lidDrop: 0.3 };
const PLEAD = { ...TF.shout, browIn: 0.5, browOut: 0.33, sweat: 0.6 };
const DAYS = [['MON', 'THE QUIZ'], ['TUE', 'DODGEBALL'], ['WED', 'JUNE'], ['THU', 'PEP RALLY'], ['FRI', '4:07 PM']];
const TRIED = ['"PLEASE"', 'HIS FULL NAME', '"HELP!"', '"FIRE!"'];
const REPS = [[[0.1, 0.5, 5.6], [-0.2, 0.9, 0], 38], [[-5.0, 1.2, 3.2], [-0.4, 0.8, 1.2], 36], [[2.4, 2.8, 4.8], [0.7, 1.0, 0.4], 40]];      // three looks at the same snap

export function add(K) {
  const { TL, cam, fri, again, clock, dial } = K, T = K.time, tag = K.loadTag, rain = K.rainFx;
  const fz = T('l114', 0);                         // the time the frozen frames stand at
  const dusk = g => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed: 5 });
  const dark = g => HUD.backdrop(g, '#3A2440', '#120C18', { dots: false });
  const lens = (d, h) => [BX + TOYOU.x * d, h, BZ + TOYOU.z * d];      // a camera on the line from Brick to Theo, d metres from Brick

  // ================================================== people ======================================================================
  // his free arm thrown out at the bus stop across the street
  const pointing = (th, lean = 8) => A.point(th.d, 'L', [0.09, 0.04, 1], { ...K.firm, chest: [lean, 0, 0], head: [-0.7 * lean, 0, 0] });
  // a hand beside his mouth; k: how far it has come up
  const yell = (th, k = 1, lean = 11) => {
    const base = { ...K.firm, chest: [lean, 0, 0], head: [-0.8 * lean, 0, 0] }; th.pose(base); const hl = th.fig.J.headC;
    th.pose(mixPose(K.firm, { ...base, handL: [hl.x + 0.1, hl.y - 0.085, hl.z + 0.1], elbowL: [1, -0.5, 0.2], fingersL: [-0.25, 0.45, 0.85], palmL: [-1, 0, 0.2], curlL: 0.25 }, k));
  };
  // Brick at the stop. to: a point his head turns to (k of the way); base: his pose
  const brickAt = (face, to = null, k = 1, base = null) => {
    const b = K.brick.at(BX, BZ, -62, ST.CURB).face(face), p0 = base || K.brickWait(b.d); b.pose(p0);
    if (to) { const e = b.eyes(to); b.pose({ ...p0, head: [e[0] * k, e[1] * k, 0] }); }
    return b;
  };
  const folded = k => mixPose(K.brickWait(K.brick.d), A.crossed(K.brick.d, { lean: -3 }), k);      // his arms, on their way to crossed
  const devLooks = () => { const dev = K.dev, p0 = K.carry(dev.d, K.walkPh(dev.fig.root.position.z), 0); p0.head = [0, 46, 0]; dev.face('look').pose(p0); };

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
  // a name and a note pinned to a point of the world
  const callout = (g, p, head, sub, dx, dy, k, color = '#FFFFFF') => {
    if (k <= 0) return; const [x, y] = K.px(p), bx = x + dx, by = y + dy, al = dx < 0 ? 'right' : 'left';
    g.save(); g.globalAlpha = clamp(k * 1.5); g.lineCap = 'round'; g.strokeStyle = HUD.INK; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke(); g.strokeStyle = color; g.lineWidth = 5; g.stroke();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.restore();
    HUD.label(g, head, bx + (dx < 0 ? -14 : 14), by - 40, 80, { color, pop: k, align: al }); HUD.label(g, sub, bx + (dx < 0 ? -14 : 14), by + 30, 50, { pop: k, font: 'Bebas', align: al });
  };
  const ha = (g, c, k) => {
    if (k <= 0.05) return; const r = srand(8);
    for (let i = 0; i < 16; i++) { const t0 = r(), ux = r(), x = (ux < 0.25 ? lerp(0.04, 0.17, ux / 0.25) : lerp(0.57, 0.95, (ux - 0.25) / 0.75)) * W, y = rr(r, 0.24, 0.9) * H, s = rr(r, 60, 150), rot = rr(r, -0.3, 0.3), word = r() < 0.5 ? 'HA' : 'HA!', u = (c.lt * 1.4 + t0) % 1; if (u < 0.6) HUD.label(g, word, x, y - 30 * u, s, { rot, alpha: k * (1 - u / 0.6), color: '#FFE08A', pop: u / 0.1 }); }
  };
  const padlock = (g, x, y, s, k, a = 1) => {
    if (a <= 0) return; const up = 0.34 * (1 - clamp(k)); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(a); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.46, -0.3 - up * 0.9); g.lineTo(-0.46, -0.62 - up); g.arc(0, -0.62 - up, 0.46, Math.PI, 0); g.lineTo(0.46, -0.3);
    g.strokeStyle = HUD.INK; g.lineWidth = 0.42; g.stroke(); g.strokeStyle = '#D8DDE6'; g.lineWidth = 0.2; g.stroke();
    g.fillStyle = '#FFD23A'; g.strokeStyle = HUD.INK; g.lineWidth = 0.12; g.beginPath(); g.roundRect(-0.72, -0.3, 1.44, 1.2, 0.16); g.fill(); g.stroke();
    g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, 0.2, 0.15, 0, TAU); g.fill(); g.fillRect(-0.06, 0.2, 0.12, 0.36); g.restore();
  };
  // the van as a road sign, from the front
  const vanIcon = (g, x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-80, -96, 160, 180, 24); g.fill(); g.fillRect(-62, 70, 34, 34); g.fillRect(28, 70, 34, 34);
    g.fillStyle = '#EDE8F2'; g.beginPath(); g.roundRect(-66, -82, 132, 152, 14); g.fill(); g.fillStyle = '#3A4A66'; g.beginPath(); g.roundRect(-54, -70, 108, 56, 8); g.fill();
    g.fillStyle = HUD.INK; g.fillRect(-30, 12, 60, 34); g.fillStyle = '#FFE08A'; for (const sx of [-46, 46]) { g.beginPath(); g.arc(sx, 30, 15, 0, TAU); g.fill(); } g.restore();
  };
  const brain = (g, x, y, s = 1) => {
    const B = [[-66, -52, 86], [44, -74, 92], [100, 6, 78], [8, 40, 88], [-80, 34, 74]]; g.save(); g.translate(x, y); g.scale(s, s);
    for (const [bx, by, r] of B) { g.fillStyle = HUD.INK; g.beginPath(); g.arc(bx, by, r + 10, 0, TAU); g.fill(); }
    for (const [bx, by, r] of B) { g.fillStyle = '#F2A0B5'; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); }
    g.strokeStyle = '#D97A96'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(-30, -40, 50, 0.4, 2.4); g.stroke(); g.beginPath(); g.arc(60, 10, 44, 3.4, 5.6); g.stroke(); g.beginPath(); g.arc(-10, 60, 40, 3.6, 5.4); g.stroke();
    g.restore();
  };
  const earIcon = (g, x, y, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
    g.fillStyle = HUD.INK; g.beginPath(); g.ellipse(0, 0, 112, 152, 0.12, 0, TAU); g.fill(); g.fillStyle = '#D8A27E'; g.beginPath(); g.ellipse(0, 0, 98, 138, 0.12, 0, TAU); g.fill();
    g.strokeStyle = '#A8704E'; g.lineWidth = 16; g.beginPath(); g.arc(6, -26, 62, Math.PI * 0.95, Math.PI * 2.3); g.stroke(); g.beginPath(); g.arc(4, 44, 34, Math.PI * 1.45, Math.PI * 2.55); g.stroke();
    g.fillStyle = '#7A4A30'; g.beginPath(); g.ellipse(-14, 14, 20, 30, 0.3, 0, TAU); g.fill(); g.restore();
  };
  // a box that lights when its turn comes
  const box = (g, x, y, text, lit, t = 0, color = GOLD) => {
    const k = lit ? 1 + 0.12 * Math.exp(-Math.max(0, t) * 9) : 1; g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-210, -92, 420, 184, 26); g.fill(); g.fillStyle = lit ? color : '#2A2236'; g.beginPath(); g.roundRect(-196, -78, 392, 156, 16); g.fill();
    g.font = '120px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = lit ? HUD.INK : '#6F6485'; g.fillText(text, 0, 8); g.restore();
  };
  // ear -> brain -> legs, and the way round the brain. solved: the way round is known (the count goes down it); tq: when the '?' comes,
  // or the count sets off
  const bypass = (g, t, { solved = false, tq = 0.9 } = {}) => {
    dusk(g); const ex = 300, bx = W / 2, lx = 1590, y = H * 0.58, top = H * 0.2; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [a, b] of [[ex + 120, bx - 190], [bx + 190, lx - 215]]) { g.strokeStyle = HUD.INK; g.lineWidth = 30; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); g.strokeStyle = '#4B4160'; g.lineWidth = 14; g.stroke(); }
    const pr = clamp((t - 0.1) / 0.3); if (pr > 0) { g.strokeStyle = ICE; g.lineWidth = 14; g.beginPath(); g.moveTo(ex + 120, y); g.lineTo(lerp(ex + 120, bx - 190, pr), y); g.stroke(); }
    const path = () => { g.beginPath(); g.moveTo(ex + 40, y - 165); g.bezierCurveTo(ex + 240, top - 60, lx - 240, top - 60, lx - 20, y - 100); };
    const kq = clamp((t - tq) / 0.3);
    if (solved) {
      g.strokeStyle = HUD.INK; g.lineWidth = 30; path(); g.stroke(); g.strokeStyle = '#6B5A2A'; g.lineWidth = 14; g.stroke();
      if (kq > 0) { g.save(); g.beginPath(); g.rect(0, 0, lerp(ex, lx + 20, kq), H); g.clip(); g.strokeStyle = GOLD; g.lineWidth = 14; path(); g.stroke(); g.restore(); }
    } else {
      const kd = clamp((t - (tq - 0.4)) / 0.4);
      if (kd > 0) { g.save(); g.beginPath(); g.rect(0, 0, lerp(ex, lx + 20, kd), H); g.clip(); g.setLineDash([34, 30]); g.strokeStyle = HUD.INK; g.lineWidth = 24; path(); g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 11; g.stroke(); g.restore(); }
    }
    earIcon(g, ex, y, 1); brain(g, bx, y, 1); box(g, lx, y, 'MOVE', solved && kq >= 1, t - tq - 0.3);
    HUD.label(g, 'EAR', ex, y + 225, 84, { pop: ease.out(clamp(t / 0.12)) });
    HUD.label(g, 'DECIDING' + '.'.repeat(1 + Math.floor(t * 4) % 3), bx - 168, y + 225, 84, { align: 'left', color: ICE, pop: ease.out(clamp((t - 0.4) / 0.12)) });
    if (solved) HUD.label(g, 'THE COUNT', bx, top - 86, 120, { color: GOLD, pop: ease.out(clamp((t - tq + 0.12) / 0.12)) });
    else HUD.label(g, '?', bx, y - 258, 190, { color: GOLD, pop: ease.out(clamp((t - tq) / 0.12)) });
  };
  // the week, and the one save in it. ts: the pin lands on Friday; to: the days before it are sealed; tt: Tuesday's lock closes.
  // zoom: the second look, with the way back - it sets off at ta and is stopped at tb
  const CW = 300, CG = 24, CX0 = (W - 5 * CW - 4 * CG) / 2, CY = H * 0.54, cellX = i => CX0 + CW / 2 + i * (CW + CG);
  const pin = (g, x, y) => {
    g.save(); g.translate(x, y); g.fillStyle = HUD.INK; g.beginPath(); g.moveTo(0, 100); g.lineTo(-58, 22); g.arc(0, -10, 72, Math.PI * 0.82, Math.PI * 0.18); g.closePath(); g.fill();
    g.fillStyle = HUD.ORANGE; g.beginPath(); g.moveTo(0, 80); g.lineTo(-44, 20); g.arc(0, -10, 58, Math.PI * 0.8, Math.PI * 0.2); g.closePath(); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, -10, 24, 0, TAU); g.fill(); g.restore();
  };
  const week = (g, t, { ts, to, tt, zoom = false, ta = 1e9, tb = 1e9 }) => {
    dusk(g); g.save(); if (zoom) { g.translate(W / 2, H / 2); g.scale(1.22, 1.22); g.translate(-1062, -(CY - 33)); }
    const sh = t > tb ? 14 * Math.exp(-(t - tb) * 9) * Math.sin((t - tb) * 70) : 0;
    DAYS.forEach(([d, what], i) => {
      const k = ease.out(clamp((t - 0.03 - i * 0.05) / 0.14)); if (k <= 0) return;
      const sealed = i < 4 ? clamp((t - to - (3 - i) * 0.09) / 0.12) : 0;
      g.save(); g.translate(cellX(i) + (i === 1 ? sh : 0), CY + 40 * (1 - k)); g.globalAlpha = k;
      g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-CW / 2, -150, CW, 300, 26); g.fill();
      g.fillStyle = i === 4 ? HUD.ORANGE : '#EFE7D8'; g.beginPath(); g.roundRect(-CW / 2 + 12, -138, CW - 24, 276, 16); g.fill();
      g.fillStyle = HUD.INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px Anton'; g.fillText(d, 0, -36); g.font = '52px Bebas'; g.fillText(what, 0, 78);
      if (sealed > 0) { g.globalAlpha = k * 0.7 * sealed; g.fillStyle = '#1B1426'; g.beginPath(); g.roundRect(-CW / 2 + 12, -138, CW - 24, 276, 16); g.fill(); }
      if (i === 1 && t >= tt) { g.globalAlpha = k; g.strokeStyle = RED; g.lineWidth = 10; g.beginPath(); g.roundRect(-CW / 2 + 5, -145, CW - 10, 290, 22); g.stroke(); }
      g.restore();
    });
    if (t > ts) {      // the one save
      const e = ease.out(clamp((t - ts) / 0.16)), bob = 10 * Math.exp(-(t - ts) * 8) * Math.sin((t - ts) * 30);
      pin(g, cellX(4), CY - 256 - 260 * (1 - e) + bob); HUD.label(g, 'SAVE', cellX(4), CY - 392, 76, { color: HUD.ORANGE, pop: ease.out(clamp((t - ts - 0.12) / 0.12)) });
    }
    padlock(g, cellX(1) + 104 + sh, CY - 150, 64, (t - tt + 0.08) / 0.08, (t - tt + 0.3) / 0.12);
    if (!zoom) HUD.label(g, 'ONE SAVE SLOT', CX0, 150, 110, { align: 'left', pop: ease.out(clamp((t - 0.05) / 0.12)) });
    if (zoom) {
      const pa = clamp((t - ta) / 0.4), xa = cellX(4) - 70, xb = cellX(1) + 40, ya = CY - 196;
      if (pa > 0) {      // the way back, as far as it goes
        g.save(); g.beginPath(); g.rect(lerp(xa, xb - 30, pa), 0, W, H); g.clip(); g.setLineDash([30, 26]); g.lineCap = 'round';
        for (const [col, lw] of [[HUD.INK, 24], [t > tb ? RED : '#FFFFFF', 11]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(xa, ya); g.quadraticCurveTo((xa + xb) / 2, CY - 520, xb, ya - 10); g.stroke(); }
        g.restore();
      }
      if (t > tb) {      // and where it stops
        const e = ease.out(clamp((t - tb) / 0.1)), s = 38 * e, x = xb - 6, y = ya - 60; g.save(); g.lineCap = 'round';
        for (const [col, lw] of [[HUD.INK, 26], [RED, 13]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); }
        g.restore();
      }
      const kn = ease.out(clamp((t - ta - 0.1) / 0.14));      // what he would do there, if he could
      if (kn > 0) {
        g.save(); g.translate(cellX(1) + 40, CY + 248); g.rotate(-0.05); g.scale(kn, kn); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(-232, -82, 464, 164, 10); g.fill(); g.fillStyle = '#FFE27A'; g.beginPath(); g.roundRect(-222, -72, 444, 144, 6); g.fill();
        g.fillStyle = HUD.INK; g.font = '700 92px Caveat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('be decent', 0, 2); g.restore();
        HUD.stamp(g, 'TOO LATE', cellX(1) + 270, CY + 322, clamp((t - tb - 0.25) / 0.1), { size: 84, rot: -0.12 });
      }
    }
    g.restore();
  };
  // the three seconds again, and what a sentence costs. tl: when "long" lands
  const tooLong = (g, t, tl) => {
    dusk(g); const x0 = 330, x1 = 1590, y = H * 0.6, sw = (x1 - x0) / 3, X = s => x0 + s * sw;
    g.save(); g.setLineDash([18, 16]); g.strokeStyle = RED; g.lineWidth = 8; g.beginPath(); g.moveTo(x1, y - 76); g.lineTo(x1, H * 0.2); g.stroke(); g.restore();
    for (let i = 0; i < 3; i++) { const x = x0 + i * sw; g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(x + 4, y - 58, sw - 8, 116, 16); g.fill(); g.fillStyle = i === 2 ? RED : HUD.ORANGE; g.beginPath(); g.roundRect(x + 14, y - 48, sw - 28, 96, 10); g.fill(); HUD.label(g, String(i + 1), x + sw / 2, y + 4, 84); }
    HUD.label(g, '4:07:31', x0 + 20, y + 124, 62, { font: 'Elite', align: 'left' }); HUD.label(g, '4:07:34', x1 - 20, y + 124, 62, { font: 'Elite', color: RED, align: 'right' });
    vanIcon(g, x1 + 120, y - 6, 0.95 * (1 + (t > tl ? 0.18 * Math.exp(-(t - tl) * 8) : 0)));
    const chip = (a, b, text, color, k, yy) => {
      if (k <= 0) return; const xa = X(a), w = (X(b) - xa) * k, late = X(3) - xa;
      g.save(); g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(xa, yy - 54, w, 108, 18); g.fill();
      g.beginPath(); g.roundRect(xa + 10, yy - 44, Math.max(4, w - 20), 88, 10); g.clip(); g.fillStyle = color; g.fillRect(xa, yy - 54, w, 108); if (w > late) { g.fillStyle = RED; g.fillRect(xa + late, yy - 54, w - late, 108); }
      g.fillStyle = HUD.INK; g.font = '60px Bebas'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, xa + 30, yy + 4); g.restore();
    };
    chip(0.9, 1.9, 'YOU YELL', HUD.ORANGE, ease.out(clamp((t - 0.12) / 0.25)), H * 0.3);
    chip(1.9, 3.5, 'HE DECIDES . . .', ICE, ease.out(clamp((t - 0.5) / 0.45)), H * 0.43);
    HUD.label(g, 'TOO LONG', W / 2, H * 0.87, 160, { color: RED, pop: ease.out(clamp((t - tl) / 0.12)) });
  };
  // everything he has shouted across the street, struck out
  const tried = (g, t) => {
    const x = 1180; HUD.label(g, 'TRIED', x, 290, 100, { align: 'left', color: HUD.ORANGE, pop: ease.out(clamp(t / 0.12)) });
    TRIED.forEach((s, i) => {
      const t0 = 0.14 + i * 0.27, k = ease.out(clamp((t - t0) / 0.12)), y = 430 + i * 128; if (k <= 0) return;
      HUD.label(g, s, x, y, 92, { align: 'left', pop: k });
      const e = ease.out(clamp((t - t0 - 0.13) / 0.1)); if (e <= 0) return;
      g.save(); g.font = '92px Anton'; const w = g.measureText(s).width; g.lineCap = 'round';
      for (const [col, lw] of [[HUD.INK, 15], [RED, 8]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x - 14, y + 6); g.lineTo(x - 14 + (w + 28) * e, y + 6 - 8 * e); g.stroke(); }
      g.restore();
    });
  };
  // how long each road takes: the ear and the eye; from t2 on, thought - which has not arrived yet
  const race = (g, t, t2 = 1e9) => {
    dusk(g); const x0 = 600, px = 2200;
    const bar = (y, w, color) => { g.fillStyle = HUD.INK; g.beginPath(); g.roundRect(x0 - 8, y - 58, w + 16, 116, 16); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(x0, y - 50, Math.max(6, w), 100, 10); g.fill(); };
    HUD.label(g, 'REACTION TIME', 150, 150, 84, { align: 'left', color: HUD.ORANGE, font: 'Bebas' });
    [['EAR', 0.15, GOLD, 0], ['EYE', 0.25, '#FFFFFF', 0.1]].forEach(([name, v, color, d], i) => {
      const y = H * (0.34 + 0.2 * i), run = v * 2.6, k = clamp((t - 0.12 - d) / run), w = px * v * k;
      HUD.label(g, name, 150, y, 120, { align: 'left', pop: ease.out(clamp((t - d) / 0.12)) }); if (k > 0) bar(y, w, color);
      HUD.label(g, v.toFixed(2) + ' s', x0 + w + 44, y, 100, { align: 'left', color, pop: ease.out(clamp((t - 0.12 - d - run) / 0.12)) });
    });
    if (t >= t2) {
      const u = t - t2, y = H * 0.74, w = 80 + 1150 * u; HUD.label(g, 'THOUGHT', 150, y, 120, { align: 'left', pop: ease.out(clamp(u / 0.12)) }); bar(y, w, ICE);
      HUD.label(g, 'STILL DECIDING' + '.'.repeat(1 + Math.floor(u * 5) % 3), x0 + 10, y + 112, 70, { align: 'left', color: ICE, font: 'Bebas', pop: ease.out(clamp((u - 0.2) / 0.12)) });
    }
  };

  // ================================================== the gym, twice ==============================================================
  const board = (key, big, small, size) => [key, (g, w, h) => { g.fillStyle = '#10131C'; g.fillRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD23A'; g.font = size + 'px Pixel'; g.fillText(big, w / 2, 190); g.fillStyle = '#E8EEF8'; g.font = '62px Bebas'; g.fillText(small, w / 2, 390); }];
  const BOARD_D = board('dodge', 'DODGEBALL', 'P.E.  ·  LAST ONE STANDING WINS', 170), BOARD_R = board('rally', 'PEP RALLY', 'HARBOR HILL HIGH  ·  GO GULLS', 138);
  const day = (g, name, sub, t = 1) => HUD.nameCard(g, name, sub, t, { x: 80, y: 64, size: 88 });      // whose day this memory is
  // Tuesday as it was left: fourteen in the air, and nobody hit
  const tuesday = c => {
    const gym = K.in(c, 'gym', { fill: 'class', board: BOARD_D }), br = K.brick.at(GBX, 0, 90).face('strain'), th = K.theo.at(GTX, 0, -90).face('deadpan');
    PASS.forEach(([z, y], i) => { const b = gym.balls[i]; b.visible = true; b.position.set(GBX + 1.3 + i * 0.74, y + 0.08 * Math.sin(i * 1.7), z * 1.5); });
    th.pose(A.dodge(th.d, { dir: -0.9 })); br.pose(A.throwBall(br.d, 0.62)); return { gym, br, th };
  };
  // Thursday: the rally, the line, the quarterback behind it
  const rally = c => K.in(c, 'gym', { fill: 'rally', board: BOARD_R });
  const crowd = (o = {}, confetti = 0.25) => ({ crowd: { cheer: 0.45, face: 'cheer', ...o }, confetti });
  const team = (pose, { z = () => 0, faces = {} } = {}) => NAMES.map((n, i) => { const a = K[n].at(LINE[i], z(i), 0).face(faces[n] || faces.all || 'blank'); a.pose(pose(a.d, i)); return a; });
  const qbAt = (face, pose) => { const q = K.qb.at(QB[0], QB[1], 0).face(face); q.fig.root.scale.setScalar(0.95); q.fig.root.updateMatrixWorld(true); q.pose(pose(q.d)); return q; };
  const call = d => { const dm = A.dimsOf(d); return { ...A.stand(d, { lean: 10 }), handR: [-0.125, dm.headY - 0.15, 0.07], elbowR: [-1, -0.5, 0.1], fingersR: [0.15, 0.3, 1], palmR: [1, 0, 0], curlR: 0.15, handL: [0.3, dm.shY - 0.42, 0.34], elbowL: [1, -0.4, -0.3], fingersL: [0, -0.2, 1], palmL: [0, -1, 0], curlL: [0.3, 0, 0.95, 0.95, 0.95], head: [-8, 0, 0] }; };

  // ---- 114 "Load. You point and scream: "BRICK! GRAB HIM!"" ---------------------------------------------------------------------------
  TL.line('l114', again(209, 17, { sat: 0.75 }), 'you',
    c => {      // he turns, and his arm goes out across the street
      const tn = ease.out(clamp(c.lt / 0.3)), k = ease.out(clamp((c.lt - 0.14) / 0.2)), tau = 0.35 + c.lt, { th } = fri(c, { tau, turn: tn, face: 'resolve' });
      th.pose(mixPose(K.firm, pointing(th, 8), k));
      cam(c, [TX + 1.3, 1.22, TZ - 3.5], [TX + 0.5, 1.2, TZ], 30, { push: 0.08 });
      return K.out(c, { focus: 3.6, blur: 3, range: 0.6 }, g => { rain(g, c, 0.12); tag(g, 209, { tau, bar: true }); });
    }, 'scream',
    c => {      // a breath, and then all of it at once
      const ty = c.word('brick') - 0.06, y = c.lt - ty, tau = 1.2 + 0.28 * c.lt, { th } = fri(c, { tau, turn: 1, face: y > 0 ? 'shout' : 'resolve' });
      th.pose(pointing(th, y > 0 ? lerp(2, 15, ease.out(clamp(y / 0.12))) : lerp(8, 2, smooth(clamp(c.lt / ty)))));
      const hd = th.w('headC'), cp = V(TX, 1.2, TZ).addScaledVector(RUN, 1.78).addScaledVector(RN, -0.76);
      cam(c, [cp.x, cp.y, cp.z], [hd.x + 0.2 * RN.x, hd.y - 0.03, hd.z + 0.2 * RN.z], 20, { push: 0.08, shake: 0.035, decay: 4, from: ty });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        const [x, yy] = K.px(hd); if (y > 0) HUD.speedLines(g, x + 60, yy + 40, { n: 40, inner: 0.5, reach: 0.5, alpha: 0.5 * Math.exp(-y * 2.2), seed: 5 + (c.f >> 1) });
        rain(g, c, 0.1); HUD.bigWord(g, 'BRICK!', W * 0.72, H * 0.2, y, { size: 250, seed: 2, f: c.f, star: false });
      });
    }, 'grab',
    c => {      // across the street: two words, and the one person he should not have to ask
      const k = smooth(clamp((c.lt - 0.25) / 0.3)), tau = 1.6 + 0.35 * c.u; fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 1.5;
      const hd = brickAt(lerpE(P.BRICK.bored, { ...P.BRICK.blank, lookY: 0 }, k), YOU, k).w('headC');
      cam(c, [25.0, 1.6, 3.5], [25.3, 1.35, -5.0], 16, { push: 0.05, hand: 0.6 });
      return K.out(c, { focus: 8.8, blur: 3, range: 0.6 }, g => {
        const [x, y] = K.px(hd); arcs(g, c.lt, [-80, y - 60], [x - 150, y]); rain(g, c, 0.12);
        HUD.bigWord(g, 'GRAB HIM!', W * 0.66, H * 0.17, c.lt - 0.03, { size: 160, seed: 5, f: c.f, star: false }); tag(g, 209, { tau, bar: true });
      }, { focus: [BX, BZ] });
    });

  // ---- 115 "Brick hears you. Brick looks at you. And Brick remembers fourteen dodgeballs." ---------------------------------------------
  TL.line('l115',
    c => {      // it reaches him
      const k = smooth(clamp((c.lt - 0.45) / 0.3)), tau = 1.75 + 0.2 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 0.6;
      const hd = brickAt(lerpE(P.BRICK.bored, P.BRICK.blank, k), YOU, 0.5 * k).w('headC');
      cam(c, [25.46, 1.82, -3.82], [hd.x - 0.1, hd.y, hd.z + 0.03], 22, { push: 0.08, hand: 0.6 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 7, range: 0.15 }, g => {
        const [x, y] = K.px(hd); arcs(g, c.lt, [-120, y - 40], [x - 190, y - 10], { r: 150 }); rain(g, c, 0.1);
        HUD.label(g, 'BRICK!', lerp(-300, W * 0.2, ease.out(clamp(c.lt / 0.3))), H * 0.76, 150, { rot: -0.08 }); tag(g, 209, { tau, bar: true });
      }, { focus: [BX, BZ] });
    }, 'brick#2',
    c => {      // and he looks: straight down the street, at the kid who made a fool of him
      const k = smooth(clamp(c.lt / 0.3)), gl = smooth(clamp((c.lt - 0.45) / 0.5)), tau = 1.95 + 0.2 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off();
      const hd = brickAt(lerpE(P.BRICK.blank, GLARE, gl), V(...lens(2.3, 1.72)), k).w('headC');
      cam(c, lens(2.3, hd.y + 0.02), [hd.x, hd.y - 0.01, hd.z], 16, { push: 0.16, hand: 0.5 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { rain(g, c, 0.1); tag(g, 209, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'and',
    c => {      // Tuesday, from where he stood: fourteen of his best, and the kid who let them go by
      tuesday(c); cam(c, [GBX - 2.6, 1.75, 1.7], [GBX + 6, 1.4, 0], 30, { push: 0.08, hand: 0 });
      return K.out(c, { ...MEMO }, g => { day(g, 'TUESDAY', '14 DODGEBALLS', c.lt - 0.04); HUD.label(g, '0 HITS', W * 0.76, H * 0.82, 170, { color: RED, rot: -0.04, pop: ease.out(clamp((c.lt - 0.4) / 0.12)) }); HUD.flash(g, 0.8 * (1 - c.lt / 0.2)); }, { time: TUE, set: { crowd: { freeze: TUE } } });
    }, 'fourteen',
    c => {      // and the sound that came after them
      K.in(c, 'gym', { fill: 'class', board: BOARD_D }); const br = K.brick.at(GBX, 0, 90).face({ ...P.BRICK.strain, sweat: 1 }), pant = Math.sin(c.t * 9);
      br.pose({ ...A.stand(br.d, { lean: 0 }), hip: [0, br.d.hipH - 0.13, -0.1], chest: [42 + 3 * pant, 0, 0], head: [-30, 0, 0], handL: [0.19, 0.62, 0.2], handR: [-0.19, 0.62, 0.2], elbowL: [1, 0.2, -0.3], elbowR: [-1, 0.2, -0.3], curlL: 0.5, curlR: 0.5, kneeL: [0.3, 0, 1], kneeR: [-0.3, 0, 1] });
      const hd = br.w('headC'); cam(c, [GBX + 1.6, 1.0, 2.9], [GBX + 0.47, 1.25, -0.1], 30, { push: 0.06, hand: 0.5 });
      return K.out(c, { focus: 3.3, blur: 3, range: 3, ...MEMO }, g => { ha(g, c, 0.7); day(g, 'TUESDAY', 'THE WHOLE GYM'); }, { set: { crowd: { laugh: 1, face: 'laugh', look: hd, lookK: 0.8 } } });
    });

  // ---- 116 "He doesn't move." ----------------------------------------------------------------------------------------------------------
  TL.line('l116',
    c => {      // the same two steps as before. This time nothing has frozen him
      const k = smooth(clamp(c.lt / 0.45)), tau = 1.9 + 0.35 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 1.5;
      const b = brickAt(GLARE, YOU, 1, folded(k));
      cam(c, [24.25, 1.5, -1.9], [BX - 0.1, 1.45, BZ], 30, { push: 0.07 });
      return K.out(c, { focus: 4.0, blur: 4, range: 0.5 }, g => { const [x, y] = K.px(b.w('headC')); status(g, 'GRUDGE', x + 70, y - 190, ease.out(clamp((c.lt - 0.3) / 0.14)), RED); rain(g, c, 0.1); tag(g, 209, { tau, bar: true }); }, { focus: [BX, BZ] });
    }, 'move',
    c => {      // 4:07:34
      const tau = lerp(2.72, 3.0, clamp(c.lt / 0.45)), { van } = fri(c, { tau, turn: 1 }); K.theo.off(); van.update(c.t, { dist: LOOP.vanV * tau, speed: LOOP.vanV * 0.7, lights: 1, brake: 1 });
      brickAt(GLARE, YOU, 1, folded(1)); if (tau > 2.8) devLooks();
      cam(c, [0.4, 1.62, 5.1], [HX - 0.2, 1.5, HZ - 0.3], 8, { push: 0.05, shake: 0.02 });
      return K.out(c, { focus: 25, blur: 4, range: 0.5, bloom: [0.55, 0.7, 0.86] }, g => { rain(g, c, 0.1); tag(g, 209, { tau, bar: true }); HUD.flash(g, smooth(clamp((c.lt - 0.4) / 0.1))); }, { focus: [HX, HZ] });
    });

  // ---- 117 "You saved over Tuesday. You can't go back and be decent." ------------------------------------------------------------------
  TL.line('l117',
    c => K.flat(c, NIGHT, g => { week(g, c.lt, { ts: c.word('saved') - 0.02, to: c.word('over') - 0.02, tt: c.word('tuesday') }); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.25))); }), 'you#2',
    c => K.flat(c, NIGHT, g => week(g, 10 + c.lt, { ts: 0, to: 0, tt: 0, zoom: true, ta: 10.05, tb: 10 + c.word('back') })), 'decent',
    c => {      // the one load he does not have
      const k = smooth(clamp(c.lt / 0.4)), tau = 0.5 + 0.2 * c.lt, { th } = fri(c, { tau, face: lerpE(TF.tired, { ...TF.dread, shut: 1, sweat: 0, shine: 0 }, k) }); th.pose({ ...K.firm, chest: [4 + 5 * k, 0, 0], head: [6 + 12 * k, -8, 0] });
      const hd = th.w('headC'); cam(c, [-2.05, 1.46, 5.2], [hd.x, hd.y - 0.03, hd.z], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.75 }, g => { rain(g, c, 0.08); tag(g, 210, { tau }); }, { loadOut: 0.22 });
    });

  // ---- 118 "You try "please." You try his full name. Words take too long." -------------------------------------------------------------
  TL.line('l118',
    c => {      // please
      const ty = c.word('please') - 0.12, y = c.lt - ty, tau = 0.9 + 0.3 * c.lt, { th } = fri(c, { tau, turn: 1, face: y > 0 ? PLEAD : 'dread' }); yell(th, ease.out(clamp((c.lt - 0.1) / 0.16)), 9);
      const hd = th.w('headC'); cam(c, [1.3, 1.42, 5.75], [hd.x + 0.15, hd.y - 0.06, hd.z - 0.1], 26, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        const [x, yy] = K.px(hd); rain(g, c, 0.1); HUD.bubble(g, 'PLEASE!', x + 520, yy - 170, { tx: x + 170, ty: yy + 30, k: y / 0.1, size: 150, font: 'Anton', shake: 3 }); tag(g, 214, { t: c.lt - 0.1, tau, bar: true });
      }, { loadIn: 0.2 });
    }, { at: 0.95 },
    c => {      // nothing
      const tau = 1.6 + 0.2 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off(); const hd = brickAt({ ...GLARE, browOut: 0.46 }, V(...lens(3.2, 1.7)), 1, folded(1)).w('headC');
      cam(c, lens(3.2, 1.6), [hd.x, hd.y - 0.22, hd.z], 24, { push: 0.06 });
      return K.out(c, { focus: 3.2, blur: 4, range: 0.5 }, g => { const [x, y] = K.px(hd); rain(g, c, 0.1); HUD.bubble(g, '. . .', x + 330, y - 150, { tx: x + 130, ty: y - 20, k: (c.lt - 0.08) / 0.1, size: 110 }); tag(g, 214, { tau, bar: true }); }, { focus: [BX, BZ], loadOut: 0.16 });
    }, 'you#2',
    c => {      // every name he has
      const ty = 0.45, y = c.lt - ty, tau = 0.9 + 0.3 * c.lt, { th } = fri(c, { tau, turn: 1, face: y > 0 ? 'shout' : 'resolve' }); yell(th, ease.out(clamp((c.lt - 0.1) / 0.14)), 12);
      const hd = th.w('headC'); cam(c, [TX + 1.5, 0.8, TZ + 0.45], [hd.x + 0.1, hd.y - 0.08, hd.z - 0.25], 30, { push: 0.08, shake: 0.03, decay: 4, from: ty });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => {
        const [x, yy] = K.px(hd); rain(g, c, 0.1); HUD.bubble(g, 'BRADLEY JAMES\nBRICKHOUSE!', x + 700, yy - 100, { tx: x + 170, ty: yy + 40, k: y / 0.1, size: 120, font: 'Anton', shake: 3 }); tag(g, 221, { t: c.lt - 0.08, tau, bar: true });
      }, { loadIn: 0.18 });
    }, { at: 2.4 },
    c => {      // that one lands. It changes nothing
      const k = ease.out(clamp((c.lt - 0.12) / 0.14)), tau = 2.3 + 0.9 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off();
      const hd = brickAt(lerpE(GLARE, { ...P.BRICK.blank, eyeH: 0.14, browIn: 0.44, open: 0.06 }, k), V(...lens(2.0, 1.72)), 1, folded(1)).w('headC');
      cam(c, lens(2.0, hd.y + 0.03), [hd.x, hd.y - 0.01, hd.z], 13, { push: 0.1, hand: 0.5 });
      return K.out(c, { focus: 2.0, blur: 6, range: 0.2, bloom: [0.5, 0.7, 0.88] }, g => {
        const [x, y] = K.px(hd); rain(g, c, 0.1); HUD.label(g, '?!', x + 400, y - 170, 230, { color: HUD.ORANGE, pop: ease.out(clamp((c.lt - 0.16) / 0.12)) }); tag(g, 221, { tau, bar: true });
        HUD.flash(g, smooth(clamp((c.lt - (c.dur - 0.14)) / 0.12)));
      }, { focus: [BX, BZ] });
    }, 'words',
    c => K.flat(c, NIGHT, g => { tooLong(g, c.lt, c.word('long')); HUD.flash(g, 1 - smooth(clamp(c.lt / 0.22))); }, { loadOut: 0.2 }));

  // ---- 119 "You need something that moves Brick before Brick decides." -----------------------------------------------------------------
  TL.line('l119',
    c => {      // load after load of things to shout
      const tau = 0.4 + 0.25 * c.lt, lx = 0.45 * Math.sin(c.lt * 3.4), { th } = fri(c, { tau, face: { ...TF.tired, lookX: lx } }); th.pose({ ...K.firm, chest: [6, 0, 0], head: [8, -8 + 5 * lx, 0] });
      const hd = th.w('headC'), n = 222 + Math.floor(178 * Math.pow(c.u, 1.5)); cam(c, [-2.05, 1.5, 5.15], [hd.x - 0.03, hd.y - 0.02, hd.z + 0.126], 15, { push: 0.08 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2, sat: 0.8 }, g => { rain(g, c, 0.08); tried(g, c.lt - 0.12); tag(g, n, { tau }); }, { loadIn: 0.2 });
    }, 'before',
    c => K.flat(c, NIGHT, g => bypass(g, c.lt, { tq: 0.95 })));

  // ---- 120 "And then you remember Thursday. The pep rally." ----------------------------------------------------------------------------
  TL.line('l120',
    c => {      // somewhere past load four hundred
      const k = smooth(clamp((c.lt - 0.5) / 0.14)), tau = 0.5 + 0.2 * c.lt, { th } = fri(c, { tau, face: lerpE(TF.tired, { ...TF.curious, eye: 1.1, lid: 0 }, k) }); th.pose({ ...K.firm, chest: [lerp(6, 1, k), 0, 0], head: [lerp(9, -6, k), -8, 0] });
      const hd = th.w('headC'); cam(c, [-2.05, 1.5, 5.15], [hd.x - 0.024, hd.y, hd.z + 0.097], 17, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.15, sat: lerp(0.8, 1.08, k) }, g => { const [x, y] = K.px(hd); rain(g, c, 0.08); HUD.label(g, '!', x + 560, y - 250, 260, { color: HUD.ORANGE, pop: ease.out(clamp((c.lt - 0.52) / 0.12)) }); tag(g, 431, { tau }); });
    }, 'thursday',
    c => {      // Thursday: the Gulls, in front of four hundred people
      rally(c); team(d => A.crossed(d), { faces: { brick: 'grin', all: 'bored' } }); qbAt('grin', d => A.wave(d, 'R', c.t));
      cam(c, [-1.5, 0.9, 4.5], [-0.3, 1.25, 0], 34, { push: 0.08, orbit: 6 });
      return K.out(c, { ...MEMO }, g => { day(g, 'THURSDAY', 'PEP RALLY', c.lt - 0.04); HUD.flash(g, 0.8 * (1 - c.lt / 0.2)); }, { set: crowd({ cheer: 0.8 }, 0.5) });
    }, 'the',
    c => {      // down
      rally(c); team((d, i) => mixPose(A.crossed(d), A.lineStance(d), smooth(clamp((c.lt - 0.06 - i * 0.05) / 0.3))), { faces: { all: 'blank' } }); qbAt('bored', d => A.stand(d, { lean: 2 }));
      cam(c, [-3.5, 0.6, 1.6], [-0.2, 0.8, 0], 30, { push: 0.1 });
      return K.out(c, { ...MEMO }, g => day(g, 'THURSDAY', 'PEP RALLY'), { set: crowd({ cheer: 0.3 }, 0.3) });
    });

  // ---- 121 "Blue eighty! Set! Hut!" ----------------------------------------------------------------------------------------------------
  TL.line('l121',
    c => {      // the count
      rally(c); team(d => A.lineStance(d)); const qb = qbAt({ ...P.BRICK.strain, open: 0.19 + 0.05 * Math.sin(c.t * 30), eyeH: 0.1, lidDrop: 0.1 }, call), hd = qb.w('headC');
      cam(c, [0.75, 1.5, 1.0], [hd.x + 0.16, hd.y - 0.04, hd.z], 30, { push: 0.1, shake: 0.012 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.6, ...MEMO }, g => { const p = K.px(hd); HUD.bubble(g, 'BLUE EIGHTY!', p[0] + 470, p[1] - 230, { tx: p[0] + 150, ty: p[1] - 20, k: (c.lt - 0.04) / 0.1, size: 120, font: 'Anton', shake: 3 }); day(g, 'THURSDAY', 'PEP RALLY'); }, { set: crowd({ cheer: 0.15, look: hd }, 0.2) });
    }, 'set',
    c => {      // Brick is not looking at anything. He is listening
      rally(c); const br = team(d => A.lineStance(d), { faces: { brick: LISTEN } })[1]; qbAt('strain', call);
      const hd = br.w('headC'); cam(c, [-0.05, 0.3, 2.75], [hd.x + 0.12, hd.y + 0.02, hd.z], 20, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.35, ...MEMO }, g => { const p = K.px(hd); arcs(g, c.lt, [p[0] + 640, p[1] - 10], [p[0] + 300, p[1] - 10]); HUD.label(g, 'SET!', W * 0.8, H * 0.2, 230, { rot: 0.05, pop: clamp((c.lt - 0.02) / 0.08) }); day(g, 'THURSDAY', 'PEP RALLY'); }, { set: crowd({ cheer: 0.1 }, 0.15) });
    }, 'hut',
    c => {      // gone before the word is over
      rally(c); const go = i => c.lt - 0.04 - (i === 1 ? 0 : 0.035);
      team((d, i) => A.lineStance(d, { drive: clamp(go(i) / 0.3), ph: (c.lt * 3.2 + i * 0.37) % 1 }), { z: i => 3.6 * ease.in(clamp(go(i) / 0.75)), faces: { all: 'strain' } }); qbAt('strain', d => A.point(d, 'R', [0, 0.1, 1]));
      cam(c, [0.1, 0.5, 5.6], [-0.2, 0.9, 0], 38, { shake: 0.05, decay: 4, from: 0.04 });
      return K.out(c, { ...MEMO }, g => { HUD.speedLines(g, W / 2, H * 0.55, { n: 50, inner: 0.5, reach: 0.5, alpha: 0.7 * clamp(c.lt / 0.1), seed: c.f }); HUD.bigWord(g, 'HUT!', W * 0.8, H * 0.2, c.lt - 0.02, { size: 210, f: c.f }); day(g, 'THURSDAY', 'PEP RALLY'); }, { set: crowd({ cheer: 1 }, 0.8) });
    });

  // ---- 122 "Linemen don't watch the ball. They listen for the count." ------------------------------------------------------------------
  TL.line('l122',
    c => {      // four of them, and not one looking at anything
      rally(c); team(d => A.lineStance(d), { faces: { all: LISTEN } }); qbAt('strain', call);
      cam(c, [2.6, 0.5, 3.0], [-0.6, 1.1, 0], 36, { push: 0.08, hand: 0.4 });
      return K.out(c, { ...MEMO }, g => { HUD.stats(g, ['LINEMAN', 'AT THE SNAP'], [['EYES', 'IDLE', 0.05], ['EARS', 'ARMED', 1]], c.lt - 0.1, { x: 40, y: 620, w: 560 }); day(g, 'THURSDAY', 'PEP RALLY'); }, { set: crowd({ cheer: 0.1 }, 0.1) });
    }, 'they',
    c => {      // the count comes from behind him
      rally(c); const br = team(d => A.lineStance(d), { faces: { brick: LISTEN } })[1]; qbAt('strain', call);
      const hd = br.w('headC'); cam(c, [hd.x + 0.62, hd.y + 0.04, hd.z + 0.3], [hd.x, hd.y, hd.z - 0.1], 40, { push: 0.1, hand: 0.4 });
      return K.out(c, { focus: 0.6, blur: 6, range: 0.15, ...MEMO }, g => {
        const p = K.px(hd); arcs(g, c.lt, [W + 100, p[1] - 30], [p[0] + 230, p[1] - 10], { r: 150 });
        HUD.label(g, 'THE COUNT', W * 0.73, H * 0.17, 150, { color: GOLD, pop: ease.out(clamp((c.lt - (c.word('count') - 0.1)) / 0.12)) }); day(g, 'THURSDAY', 'PEP RALLY');
      }, { set: crowd({ cheer: 0.1 }, 0.1) });
    });

  // ---- 123 "A trained ear reacts in about fifteen hundredths of a second. Faster than the eye. Faster than thought." -------------------
  // ---- drawn insert (Miko style): Brick in his stance, drawn; the count reaches his ear and his legs go in 0.15 s -----------------
  const countInsert = c => {
    const t0 = K.time('l123', 0) - 0.05, t = c.t - t0, SK = K.SK, sd = SK.boil(c.f), sub = SK.sub, tf = K.time('l123', 'fifteen') - t0;
    K.in(c, 'studio'); K.set.look('#C9D6EE', [0.45, 0.75, 0.5]);
    const br = K.brick.at(0, 0, -62).face('blank'); br.pose(A.lineStance(br.d, { drive: 0 }));
    cam(c, [-0.35, 0.75, 3.1], [0.55, 0.62, 0], 34, { push: 0.04, hand: 0.15 });
    const hd = K.px(br.w('headC')), kn = K.px(br.w('knR'));
    return K.out(c, K.drawn(c, t0, { line: 0.45, color: 0.4, delay: 0.2 }), g => {
      SK.write(g, '"SET! HUT!"', 1560, 170, { size: 96, font: 'Marker', weight: 400, color: SK.RED, prog: sub(t, 0.1, 0.4), seed: sd, rot: -0.07 });
      SK.waves(g, hd[0] + 150, hd[1] - 30, 120, sub(t, 0.3, 0.6), sd, { dir: -1 });
      SK.ear(g, hd[0] + 420, hd[1] - 20, 95, sub(t, 0.5, 0.95), sd);
      SK.arrow(g, [hd[0] + 430, hd[1] + 100], [kn[0] + 90, kn[1] - 20], { prog: sub(t, tf - 0.2, tf + 0.2), bend: -0.3, seed: sd, w: 9, color: SK.RED });
      SK.write(g, 'ear', hd[0] + 560, hd[1] - 20, { size: 64, prog: sub(t, 0.8, 1.05), seed: sd });
      SK.write(g, 'legs', kn[0] + 330, kn[1] - 50, { size: 64, prog: sub(t, tf + 0.1, tf + 0.35), seed: sd });
      SK.bigNum(g, '0.15 s', 1520, 520, { size: 180, prog: sub(t, tf, tf + 0.2), seed: sd });
      SK.write(g, 'no time to think', 1520, 650, { size: 62, prog: sub(t, tf + 0.4, tf + 0.85), seed: sd });
    });
  };
  TL.line('l123',
    countInsert, 'fifteen',      // drawn insert (was bypass(), then the dial and the 0.15 s clock)
    countInsert, 'faster',
    c => K.flat(c, NIGHT, g => race(g, c.lt)), 'faster#2',
    c => K.flat(c, NIGHT, g => race(g, 10 + c.lt, 10)));

  // ---- 124 "Brick has heard that count ten thousand times." ----------------------------------------------------------------------------
  TL.line('l124',
    c => {      // every practice, every game: the same word, the same first step
      const L = c.dur / 3, j = Math.min(2, Math.floor(c.lt / L)), t = c.lt - j * L, go = i => t - 0.03 - (i === 1 ? 0 : 0.035); rally(c);
      team((d, i) => A.lineStance(d, { drive: clamp(go(i) / 0.28), ph: (t * 3.2 + i * 0.37) % 1 }), { z: i => 3.2 * ease.in(clamp(go(i) / 0.6)), faces: { all: 'strain' } }); qbAt('strain', d => A.point(d, 'R', [0, 0.1, 1]));
      cam(c, REPS[j][0], REPS[j][1], REPS[j][2], { hand: 0.5 });
      return K.out(c, { ...MEMO }, g => { HUD.bigWord(g, 'HUT!', W * 0.8, H * 0.2, t - 0.02, { size: 190, f: c.f }); HUD.label(g, 'REP ' + (j + 1), W * 0.14, H * 0.84, 150, { color: GOLD, pop: ease.out(clamp(t / 0.1)) }); day(g, 'EVERY PRACTICE', 'EVERY GAME'); HUD.flash(g, 0.5 * (1 - t / 0.1)); }, { set: crowd({ cheer: 1 }, 0.6) });
    }, 'ten',
    c => {      // ten thousand
      rally(c); const br = team(d => A.lineStance(d), { faces: { brick: LISTEN } })[1]; qbAt('strain', call);
      const hd = br.w('headC'), tl = c.word('thousand') + 0.2, k = clamp(c.lt / tl), n = k >= 1 ? 10000 : Math.floor(3 + 9997 * Math.pow(k, 2.4)); cam(c, [hd.x + 0.75, hd.y - 0.02, hd.z + 0.45], [hd.x, hd.y + 0.02, hd.z - 0.28], 40, { push: 0.08, hand: 0.4 });
      return K.out(c, { focus: 0.8, blur: 6, range: 0.15, ...MEMO }, g => {
        g.fillStyle = '#140E1E'; g.beginPath(); g.roundRect(W * 0.95 - 800, H * 0.42 - 190, 860, 470, 26); g.fill(); g.fillStyle = HUD.ORANGE; g.fillRect(W * 0.95 - 800, H * 0.42 - 190, 14, 470);
        HUD.label(g, n.toLocaleString('en-US'), W * 0.95, H * 0.42, 260, { align: 'right', color: k >= 1 ? GOLD : '#FFFFFF' });
        HUD.label(g, 'TIMES HE HAS HEARD IT', W * 0.95, H * 0.42 + 180, 76, { align: 'right', font: 'Bebas', pop: ease.out(clamp((c.lt - tl) / 0.12)) });
      }, { set: crowd({ cheer: 0.1 }, 0.1) });
    });

  // ---- 125 "Level eight: Listener. The first level you didn't earn alone." -------------------------------------------------------------
  TL.line('l125',
    c => K.flat(c, '#15101C', g => {      // the eighth line
      dark(g); g.save(); g.translate(W / 2, H / 2); g.scale(1.5, 1.5); g.translate(-W / 2, -(H / 2 + 169 + 30 * c.u));
      HUD.receipt(g, { k: 1, lit: 8, fresh: clamp((c.lt - 0.06) / 0.42), loads: 884, x: W / 2, y: H / 2, s: 1.04, rot: -0.02, hot: 0.5 + 0.5 * Math.sin(c.lt * 14), f: c.f });
      g.restore();
    }), { at: 0.62 },
    c => {      // level eight: he has stopped shouting
      const k = smooth(clamp((c.lt - 0.25) / 0.5)), tau = 0.6 + 0.3 * c.lt, { th } = fri(c, { tau, turn: 1, face: lerpE({ ...TF.calm, shut: 1 }, TF.resolve, k) }); th.pose({ ...K.firm, head: [lerp(6, -3, k), 0, 0] });
      cam(c, [TX + 1.3, 1.0, TZ - 3.7], [TX + 0.25, 1.22, TZ], 28, { push: 0.1 });
      return K.out(c, { focus: 3.8, blur: 4, range: 0.6 }, g => { rain(g, c, 0.14); HUD.levelUp(g, 8, 'LISTENER', c.lt - 0.02, { at: c.word('listener') - 0.03, y: H * 0.8 }); });
    }, 'the',
    c => {      // the other half of it is standing at the bus stop
      const tau = 0.55 + 0.2 * c.lt; fri(c, { tau, turn: 1 }); K.theo.off(); K.set.shelterL.intensity = 1.2; const hd = K.brick.w('headC');
      cam(c, [24.85, 1.78, -3.55], [hd.x + 0.05, hd.y - 0.02, hd.z], 17.5, { push: 0.1 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 6, range: 0.2 }, g => { rain(g, c, 0.1); HUD.nameCard(g, 'BRICK', 'PLAYER 2', c.lt - 0.06); }, { focus: [BX, BZ] });
    }, 'earn',
    c => {      // two of them now, a street apart
      fri(c, { tau: 1.0, turn: 1 });
      cam(c, [-14, 8.5, 2.2], [10, 0.3, 1.5], 36, { push: 0.03, hand: 0 });
      return K.out(c, { ...FROZEN }, g => {
        K.measure(g, V(TX, 0.2, TZ), V(BX, 0.2, BZ), '2 PLAYERS', { k: 1.4 * ease.out(clamp((c.lt - 0.1) / 0.4)) });
        callout(g, V(TX, 1.75, TZ), 'PLAYER 1', 'YOU', 120, 50, ease.out(clamp((c.lt - 0.2) / 0.16)), GOLD); callout(g, V(BX, 2.05, BZ), 'PLAYER 2', 'BRICK', 200, -70, ease.out(clamp((c.lt - 0.42) / 0.16)), ICE);
        tag(g, 611, { tau: 1.0, bar: true });
      }, { time: fz, loadOut: 0.24 });
    });

  // ---- sound -------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, cuesAt = (t, sfx, o = {}) => K.cues.push({ t: +t.toFixed(3), sfx, ...o });
  s('l114', { at: -0.1 }, 'rain', { to: T('l115', 'and') - 0.05, gain: 1.6 }); s('l116', { at: -0.05 }, 'rain', { to: T('l120', 'thursday') - 0.05, gain: 1.6 }); s('l125', { at: 0 }, 'rain', { to: T('l126', 0) - 0.1, gain: 1.6 });
  s('l114', { at: 0 }, 'music', { id: 'hook', to: T('l116', 'move') + 0.5, gain: 1.05 }); s('l117', { at: 0.1 }, 'music', { id: 'mystery', to: T('l120', 'thursday') - 0.12, gain: 1.0 });
  s('l120', 'thursday', 'music', { id: 'pep', to: T('l122', 0) - 0.1, gain: 0.8 }); s('l122', { at: 0 }, 'music', { id: 'pizz', to: T('l125', 0) - 0.3 });
  s('l114', { at: -0.4 }, 'load'); s('l114', { at: 0.02 }, 'pluck', { gain: 0.5 }); s('l114', 'you', 'squeak', { dt: 0.05, gain: 0.7 }); s('l114', 'point', 'whoosh', { dt: -0.1, gain: 0.5 });
  s('l114', 'scream', 'inhale', { dt: 0.1, dur: 0.6 }); s('l114', 'brick', 'boom', { dt: -0.06, gain: 0.5 }); s('l114', 'brick', 'whoosh', { dt: -0.06, gain: 0.6 }); s('l114', 'grab', 'boom', { gain: 0.4 }); s('l114', 'grab', 'swish', { dt: 0.05 });
  s('l115', 'hears', 'blip', { dt: 0.1 }); s('l115', 'brick#2', 'thud', { dt: 0.05, gain: 0.5 }); s('l115', 'looks', 'heart', { dt: 0.1 }); s('l115', 'and', 'rewind', { dt: -0.1, dur: 0.5 });
  for (let i = 0; i < 7; i++) s('l115', 'and', 'tick', { dt: 0.14 + i * 0.1 }); s('l115', 'fourteen', 'laughs', { to: T('l116', 0) - 0.05 });
  s('l116', { at: 0.02 }, 'lock'); s('l116', "doesn't", 'thud', { dt: 0.05, gain: 0.5 }); s('l116', 'move', 'van', { dur: 0.6, gain: 0.45, close: 1 }); s('l116', 'move', 'riser', { dur: 0.5, gain: 0.4 });
  cuesAt(T('l116', 'move') + 0.45, 'impact', { gain: 0.5 }); cuesAt(T('l116', 'move') + 0.57, 'freeze');
  s('l117', { at: 0.05 }, 'thud', { gain: 0.6 }); s('l117', 'saved', 'save', { dt: -0.05, gain: 0.8 }); for (let i = 0; i < 4; i++) s('l117', 'over', 'tick', { dt: i * 0.09 }); s('l117', 'tuesday', 'lock', { dt: -0.06 }); s('l117', 'tuesday', 'thud', { gain: 0.6 });
  s('l117', 'you#2', 'whoosh', { dt: 0.05, gain: 0.5 }); s('l117', 'back', 'bonk'); s('l117', 'back', 'slap', { dt: 0.27, gain: 0.7 }); s('l117', 'decent', 'heart', { dt: 0.1 });
  s('l118', { at: -0.38 }, 'load'); s('l118', 'please', 'boom', { dt: -0.12, gain: 0.4 }); s('l118', 'please', 'whoosh', { dt: -0.12, gain: 0.5 }); s('l118', { at: 1.03 }, 'blip'); s('l118', 'you#2', 'load', { dt: -0.33 });
  s('l118', { at: 1.89 }, 'boom', { gain: 0.45 }); s('l118', { at: 1.89 }, 'whoosh', { gain: 0.6 }); s('l118', { at: 2.56 }, 'gasp', { gain: 0.5 }); cuesAt(T('l118', 'words') - 0.1, 'impact', { gain: 0.5 }); cuesAt(T('l118', 'words') + 0.02, 'freeze');
  s('l118', 'words', 'tick', { dt: 0.12 }); s('l118', 'take', 'tick', { dt: -0.1 }); s('l118', 'long', 'buzz', { gain: 0.35 }); s('l118', 'long', 'thud', { gain: 0.6 });
  s('l119', { at: -0.36 }, 'load'); s('l119', { at: 0.1 }, 'odometer', { dur: 1.4, gain: 0.55 }); for (let i = 0; i < 4; i++) s('l119', { at: 0.3 + i * 0.27 }, 'scribble', { gain: 0.45 });
  s('l119', 'before', 'switch', { dt: 0.05 }); s('l119', 'before', 'buzz', { dt: 0.4, gain: 0.3 }); s('l119', 'before', 'ding', { dt: 0.9, gain: 0.6 });
  s('l120', { at: 0.1 }, 'heart'); s('l120', { at: 0.45 }, 'ding', { gain: 0.6 }); s('l120', 'thursday', 'rewind', { dt: -0.14, dur: 0.5 }); s('l120', 'thursday', 'cheer', { to: T('l122', 'they'), gain: 0.5 }); s('l120', 'the', 'thud', { dt: 0.3, gain: 0.6 });
  s('l121', 'hut', 'whoosh'); s('l121', 'hut', 'impact', { dt: 0.05, gain: 0.35 }); s('l121', 'hut', 'squeak', { dt: 0.2 });
  s('l122', { at: 0.15 }, 'blip'); s('l122', 'they', 'swish'); s('l122', 'count', 'ding', { dt: -0.08, gain: 0.6 });
  s('l123', { at: 0.05 }, 'switch'); s('l123', { at: 0 }, 'scribble', { dur: 0.7 }); s('l123', 'fifteen', 'scribble', { dur: 0.4 }); s('l123', 'reacts', 'ding', { dt: -0.05, gain: 0.6 }); for (let i = 0; i < 6; i++) s('l123', 'fifteen', 'tick', { dt: 0.02 + i * 0.13 }); s('l123', 'hundredths', 'thud', { dt: 0.25, gain: 0.6 });
  s('l123', 'faster', 'swish'); s('l123', 'eye', 'blip', { dt: -0.1 }); s('l123', 'faster#2', 'swish'); s('l123', 'thought', 'buzz', { gain: 0.3 });
  const r0 = T('l124', 0) - 0.09, L3 = (T('l124', 'ten') - 0.05 - r0) / 3; for (let i = 0; i < 3; i++) { cuesAt(r0 + i * L3 + 0.03, 'whoosh', { gain: 0.5 }); cuesAt(r0 + i * L3 + 0.08, 'impact', { gain: 0.3 }); }
  s('l124', { at: 0 }, 'cheer', { to: T('l124', 'ten'), gain: 0.35 }); s('l124', 'ten', 'odometer', { dur: 0.9, gain: 0.55 }); s('l124', 'thousand', 'thud', { dt: 0.2, gain: 0.6 }); s('l124', 'thousand', 'ding', { dt: 0.2, gain: 0.6 });
  s('l125', { at: 0.02 }, 'scribble', { gain: 0.5 }); s('l125', 'listener', 'levelup', { dt: -0.22, gain: 0.7 }); s('l125', 'listener', 'impact', { gain: 0.4 }); s('l125', 'the', 'blip', { dt: 0.05 }); s('l125', 'earn', 'thud', { gain: 0.5 }); s('l125', 'alone', 'chime', { dt: -0.1, gain: 0.4 });
}
