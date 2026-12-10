// XIV · Save what? (lines 155-163): Mia asks the question of every load, for real this time, and he has an answer. Then the
// question goes to the viewer, and dryer seven dings again.
import { lerpE } from '../../engine/faces.js';
import { V, HUD, TF, W, H, TAU, ST, LM, clamp, lerp, smooth, ease, pulse } from './kit.js';
import { useKerb } from './kerb.js';

const GOLD = '#FFD23F', RED = '#FF5A4A', NIGHT = '#17131F', X7 = LM.dryerX(7);

export function add(K) {
  const { TL } = K, arr = v => (v.isVector3 ? v.toArray() : v), cam = (c, p, t, ...r) => K.cam(c, arr(p), arr(t), ...r);
  const { curb, out, seat, devCast, brickSling, SEAT, KZ, FRIES, dark } = useKerb(K);      // the kerb outside June's (kerb.js)
  const MIA_TURN = [-2, -32, 0];      // Mia's head turned to Theo

  // ================================================== drawings ====================================================================
  const arrow = (g, x0, y0, x1, y1, k) => {
    if (k <= 0) return; const x = lerp(x0, x1, k), y = lerp(y0, y1, k), a = Math.atan2(y1 - y0, x1 - x0);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, w, hs] of [[HUD.INK, 20, 42], [GOLD, 10, 32]]) {
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
      g.beginPath(); g.moveTo(x + Math.cos(a) * hs * 0.3, y + Math.sin(a) * hs * 0.3); g.lineTo(x - Math.cos(a - 0.55) * hs, y - Math.sin(a - 0.55) * hs); g.lineTo(x - Math.cos(a + 0.55) * hs, y - Math.sin(a + 0.55) * hs); g.closePath(); g.fill();
    }
    g.restore();
  };
  // the loop's Friday as footage: REC (or PAUSED), its timecode and a bar over the loop's three seconds
  const player = (g, c, tau, paused = false) => {
    g.save(); g.fillStyle = 'rgba(255,255,255,0.045)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    const m = 60, L = 90; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6;
    for (const [cx, cy, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(cx, cy + sy * L); g.lineTo(cx, cy); g.lineTo(cx + sx * L, cy); g.stroke(); }
    g.font = '52px Pixel'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#FFFFFF';
    if (!paused) { if (Math.floor(c.lt * 2.5) % 2 === 0) { g.fillStyle = '#FF3B30'; g.beginPath(); g.arc(m + 60, m + 62, 18, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; } g.fillText('REC', m + 92, m + 64); }
    else { g.fillRect(m + 44, m + 40, 12, 46); g.fillRect(m + 66, m + 40, 12, 46); g.fillText('PAUSED', m + 92, m + 64); }
    const s = 31 + tau, ss = Math.floor(s), ff = Math.floor((s - ss) * 30); g.textAlign = 'right'; g.fillText('FRI 4:07:' + String(ss).padStart(2, '0') + ':' + String(ff).padStart(2, '0'), W - m - 30, m + 64);
    const bx = m + 60, bw = W - 2 * (m + 60), by = H - m - 70, f = clamp(tau / 3);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(bx, by, bw, 10); g.fillStyle = '#FF3B30'; g.fillRect(bx, by, bw * f, 10); g.beginPath(); g.arc(bx + bw * f, by + 5, 16, 0, TAU); g.fill();
    g.restore();
  };
  // a game's key hint, fading out (a 1..0)
  const prompt = (g, a) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; const x = W - 470 + (1 - a) * 60, y = H - 120;
    g.fillStyle = 'rgba(20,14,30,0.72)'; g.beginPath(); g.roundRect(x - 30, y - 52, 400, 104, 24); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(x, y - 34, 68, 68, 12); g.fill(); g.fillStyle = HUD.INK; g.font = '48px Pixel'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R', x + 34, y + 3);
    g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.font = '54px Pixel'; g.fillText('RELOAD', x + 92, y + 3); g.restore();
  };
  // an empty save slot (lock: the padlock; q: the question mark in the picture; s, y0: scale and shift of the card)
  const emptySlot = (g, { lock = 0, q = 0, s = 1, y0 = 0 } = {}) => {
    g.save(); g.translate(W / 2, H / 2 + y0); g.scale(s, s); g.translate(-W / 2, -H / 2);
    const x = W / 2 - 600, y = H / 2 - 290, w = 1200, h = 580, px = x + 50, py = y + 125, pw = 560, ph = 400;
    g.fillStyle = 'rgba(20,14,30,0.94)'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.strokeStyle = HUD.ORANGE; g.lineWidth = 8; g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = HUD.ORANGE; g.font = '58px Pixel'; g.fillText('SAVE SLOT 1/1', x + 50, y + 68);
    g.save(); g.setLineDash([18, 14]); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 6; g.beginPath(); g.roundRect(px, py, pw, ph, 16); g.stroke(); g.restore();
    g.textAlign = 'center'; if (q > 0) { g.save(); g.translate(px + pw / 2, py + ph / 2 + 10); g.scale(q, q); g.fillStyle = GOLD; g.strokeStyle = HUD.INK; g.lineWidth = 14; g.font = '300px Anton'; g.strokeText('?', 0, 0); g.fillText('?', 0, 0); g.restore(); }
    else { g.fillStyle = 'rgba(255,255,255,0.4)'; g.font = '54px Pixel'; g.fillText('EMPTY', px + pw / 2, py + ph / 2); }
    g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = '50px Pixel'; g.fillText('--:--:--', x + 650, y + 190);
    g.fillStyle = 'rgba(255,255,255,0.62)'; g.font = '40px Elite'; g.fillText('YOUR LIFE', x + 650, y + 262); g.fillText('SAVES: 1', x + 650, y + 316);
    const bx = x + 650, by = y + 392, bw = 480, bh = 120; g.fillStyle = HUD.ORANGE; g.beginPath(); g.roundRect(bx, by, bw, bh, 20); g.fill();
    g.fillStyle = HUD.INK; g.fillRect(bx + 60, by + 32, 56, 56); g.fillStyle = HUD.ORANGE; g.fillRect(bx + 72, by + 36, 32, 18); g.fillStyle = HUD.INK; g.font = '64px Pixel'; g.fillText('SAVE', bx + 150, by + bh / 2 + 4);
    if (lock > 0) {      // the padlock: this slot is written once
      g.save(); g.translate(x + w - 70, y + 70); g.scale(lock, lock); g.lineWidth = 9; g.strokeStyle = HUD.INK; g.fillStyle = GOLD;
      g.beginPath(); g.arc(0, -18, 30, Math.PI, TAU); g.lineTo(30, 6); g.moveTo(-30, 6); g.lineTo(-30, -18); g.lineWidth = 22; g.stroke(); g.lineWidth = 11; g.strokeStyle = GOLD; g.stroke();
      g.beginPath(); g.roundRect(-48, 0, 96, 76, 12); g.fill(); g.lineWidth = 8; g.strokeStyle = HUD.INK; g.stroke(); g.fillStyle = HUD.INK; g.beginPath(); g.arc(0, 32, 10, 0, TAU); g.fill(); g.fillRect(-4, 34, 8, 22);
      g.restore(); HUD.label(g, 'NO OVERWRITE', x + w - 250, y - 70, 76, { font: 'Bebas', color: RED, pop: lock });
    }
    g.restore();
  };
  // a comment box, typing
  const comments = (g, c) => {
    dark(g, 11); const x = W / 2 - 720, y = H / 2 - 120, w = 1440, h = 300, txt = "The moment I'd save is...", n = Math.floor(clamp((c.lt - 0.3) / 1.1) * txt.length);
    HUD.label(g, 'TELL ME IN THE COMMENTS', W / 2, H * 0.2, 110, { color: GOLD, pop: ease.out(clamp((c.lt - 0.02) / 0.14)) });
    g.save(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(x, y, w, h, 28); g.fill();
    g.fillStyle = '#C9CED8'; g.beginPath(); g.arc(x + 110, y + 110, 62, 0, TAU); g.fill(); g.fillStyle = '#8F96A3'; g.beginPath(); g.arc(x + 110, y + 92, 24, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + 110, y + 152, 40, 26, 0, Math.PI, TAU); g.fill();
    g.strokeStyle = '#D5D9E0'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 210, y + 150); g.lineTo(x + w - 60, y + 150); g.stroke();
    const t = n ? txt.slice(0, n) : 'Add a comment...'; g.font = '54px Elite'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = n ? '#1B1B22' : '#9AA0AA'; g.fillText(t, x + 214, y + 128);
    if (n && Math.floor(c.lt * 3) % 2 === 0) g.fillRect(x + 222 + g.measureText(t).width, y + 80, 5, 58);
    g.fillStyle = HUD.ORANGE; g.beginPath(); g.roundRect(x + w - 330, y + 190, 270, 84, 42); g.fill(); g.fillStyle = HUD.INK; g.font = '46px Bebas'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT', x + w - 195, y + 234);
    g.restore(); const ay = y + h + 120 + 14 * Math.sin(c.lt * 7); arrow(g, W / 2, ay - 70, W / 2, ay + 40, ease.out(clamp((c.lt - 0.2) / 0.2)));
  };

  // ---- 155 ""You keep saying that," says Mia. "Save what?"" ------------------------------------------------------------------------
  TL.line('l155',
    c => {      // Mia, turned to him
      const { mia } = curb(c, { mia: 'talk' }); mia.pose({ ...seat(mia.d), head: MIA_TURN }); const hd = mia.w('headC');
      cam(c, [-0.72, 0.98, 2.95], [hd.x - 0.08, hd.y - 0.04, hd.z], 30, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.4 }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'You keep saying that.', x + 430, y - 240, { tx: x + 110, ty: y - 40, k: clamp((c.lt - 0.05) / 0.12), size: 84 }); });
    }, 'save',
    c => {      // the question of every load, asked for real
      const k = c.lt - 0.02, { mia } = curb(c, { mia: k > 0 && k < 0.6 ? 'talk' : 'ask' }); mia.pose({ ...seat(mia.d), head: MIA_TURN }); const hd = mia.w('headC');
      cam(c, [-0.95, 0.95, 3.0], [hd.x - 0.02, hd.y - 0.05, hd.z], 28, { push: 0.08 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.25 }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'Save what?', x + 430, y - 210, { tx: x + 150, ty: y + 40, k: clamp(k / 0.12), size: 84 }); });
    });

  // ---- 156 "Six hundred and twelve times, you didn't have an answer." ------------------------------------------------------------------
  TL.line('l156',
    K.again(1, 22), 'and',
    c => K.again(Math.round(lerp(2, 612, ease.out(clamp(c.lt / 0.75)))), 19)(c), 'you',
    c => {      // and every time he stood there with nothing
      const tau = 0.55 + 0.1 * c.lt, { th } = K.fri(c, { tau, face: 'dread' }); const hd = th.w('headC');
      cam(c, [-1.85, 1.45, 5.95], [hd.x, hd.y - 0.1, hd.z], 32, { push: 0.06 });
      return K.out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3, sat: 0.55, vig: 0.5 }, g => {
        K.rainFx(g, c, 0.12); const [x, y] = K.px(hd); HUD.bubble(g, '...', x + 300, y - 170, { tx: x + 90, ty: y - 40, k: clamp((c.lt - 0.1) / 0.12), size: 90 });
        HUD.stamp(g, 'NO ANSWER', W * 0.5, H * 0.83, ease.out(clamp((c.lt - c.word('answer') + 0.05) / 0.16)), { size: 110, rot: -0.06 }); K.loadTag(g, 612, { t: 1, tau });
      });
    });

  // ---- 157 "You look at the curb. The fries. The idiots." -------------------------------------------------------------------------
  TL.line('l157',
    c => {      // he looks along the kerb
      const k = ease.inOut(clamp((c.lt - 0.15) / 0.5)), { th } = curb(c, { face: 'curious' }); th.pose({ ...seat(th.d), head: [-4, -40 * k, 0] }); const hd = th.w('headC');      // negative yaw turns a head to its right (+x here)
      cam(c, [0.15, 0.95, 3.0], [hd.x + 0.05, hd.y - 0.08, hd.z], 30, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.4 }, null);
    }, 'the#2',
    c => {      // through his eyes: the carton
      curb(c); const f = V(FRIES[0], ST.CURB + 0.14, FRIES[1]), cp = V(-0.32, 0.45, 3.2);
      cam(c, cp, V(-0.24, 0.3, 3.96), 30, { push: 0.1 });
      return out(c, { focus: cp.distanceTo(f), blur: 4, range: 0.3 }, g => { const [x] = K.px(f), [, y] = K.px(V(FRIES[0], ST.CURB + 0.31, FRIES[1])); HUD.label(g, 'THE FRIES', x - 40, Math.max(110, y - 70), 96, { color: GOLD, pop: ease.out(clamp((c.lt - 0.15) / 0.14)) }); });
    }, 'the#3',
    c => {      // and the two of them, laughing at nothing
      const up = 0.6 + 0.4 * Math.sin(c.lt * 9) ** 2, { dev, brick } = curb(c, { up, dev: 'happy', brick: 'grin' });
      dev.pose({ ...devCast(dev.d, up), head: [-4, 22, 0] }); brick.pose({ ...brickSling(brick.d), head: [-6, 22, 0] });
      const a = dev.w('headC'), b = brick.w('headC'), tg = a.clone().lerp(b, 0.5).add(V(0, 0.05, 0));
      cam(c, [-0.45, 1.0, 2.35], tg, 40, { push: 0.06 });
      return out(c, { focus: K.pos.distanceTo(tg), blur: 3, range: 0.6 }, g => {
        const k = ease.out(clamp((c.lt - c.word('idiots') + 0.08) / 0.14)), [ax, ay] = K.px(a.clone().add(V(0, 0.24, 0))), [bx, by] = K.px(b.clone().add(V(0, 0.26, 0))), lx = (ax + bx) / 2, ly = Math.max(120, Math.min(ay, by) - 170);
        HUD.label(g, 'THE IDIOTS', lx, ly, 110, { color: GOLD, pop: k }); arrow(g, lx + 130 * Math.sign(ax - lx), ly + 60, ax, ay - 10, ease.out(clamp((c.lt - c.word('idiots') - 0.05) / 0.16))); arrow(g, lx + 130 * Math.sign(bx - lx), ly + 60, bx, by - 10, ease.out(clamp((c.lt - c.word('idiots') - 0.15) / 0.16)));
      });
    });

  // ---- 158 ""This."" --------------------------------------------------------------------------------------------------------------------
  TL.line('l158',
    c => {      // the answer
      const k = smooth(clamp((c.lt + 0.1) / 0.35)), { th } = curb(c, { face: lerpE(TF.calm, TF.proud, k) }); th.pose({ ...seat(th.d), head: [-2, 14, 0] }); const hd = th.w('headC');
      cam(c, [-0.55, 0.92, 3.0], [hd.x + 0.03, hd.y - 0.06, hd.z], 28, { push: 0.05 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.3 }, g => { const [x, y] = K.px(hd); HUD.bubble(g, 'This.', x + 320, y - 200, { tx: x + 120, ty: y + 10, k: clamp((c.lt + 0.05) / 0.12), size: 90 }); });
    }, { at: 0.75 },
    c => {      // and she smiles
      const { mia } = curb(c, { mia: 'warm' }); mia.pose({ ...seat(mia.d), head: MIA_TURN }); const hd = mia.w('headC');
      cam(c, [-0.95, 0.95, 3.0], [hd.x - 0.02, hd.y - 0.05, hd.z], 28, { push: 0.04 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 5, range: 0.25 }, null);
    });

  // ---- 159 "A perfect run isn't a life. It's a recording of one." -------------------------------------------------------------------
  TL.line('l159',
    c => {      // the perfect Friday, as footage
      const tau = 0.9 + 0.35 * c.lt; K.fri(c, { tau });
      cam(c, [-1.3, 1.2, 1.9], [-1.35, 1.12, 5.7], 33, { push: 0.04 });
      return K.out(c, { focus: 3.6, blur: 3, range: 0.9, sat: 0.35, vig: 0.5, exposure: 0.95 }, g => {
        K.rainFx(g, c, 0.1); player(g, c, tau);
        HUD.label(g, 'PERFECT RUN', W * 0.5, H * 0.22, 120, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('perfect') + 0.05) / 0.14)) });
        HUD.stamp(g, "ISN'T A LIFE", W * 0.5, H * 0.72, ease.out(clamp((c.lt - c.word('life') + 0.05) / 0.16)), { size: 110, rot: -0.06 });
      });
    }, "it's",
    c => {      // paused: a recording
      const tau = 1.62; K.fri(c, { tau });
      cam(c, [-1.3, 1.3, 2.75], [-1.4, 1.25, 5.7], 32, { hand: 0 });
      return K.out(c, { focus: 2.95, blur: 4, range: 0.5, sat: 0.3, vig: 0.55, exposure: 0.92 }, g => {
        player(g, c, tau, true);
        HUD.label(g, 'A RECORDING', W * 0.5, H * 0.72, 120, { pop: ease.out(clamp((c.lt - c.word('recording') + 0.05) / 0.14)) });
      }, { time: 534.0 });
    });

  // ---- 160 "Life is the run you stop reloading." -------------------------------------------------------------------------------------
  TL.line('l160',
    c => {      // the four of them, still on the kerb; the reload hint goes out
      curb(c, { face: 'grin', mia: 'laugh', dev: 'happy', brick: 'grin', up: 0.5 + 0.5 * pulse(c.lt, 0.4, 1.2) });
      cam(c, [-0.2, 0.9, 1.7], [-0.2, 0.78, 4.2], 38, { to: [[-0.2, 1.55, 0.55], [-0.2, 0.9, 4.6]] });
      return out(c, { focus: 3.0, blur: 2, range: 1.8 }, g => prompt(g, 1 - clamp((c.lt - c.word('stop') + 0.05) / 0.35)));
    });

  // ---- 161 "So: one slot, and you can't overwrite it. What moment do you save?" -------------------------------------------------------
  TL.line('l161',
    c => K.flat(c, NIGHT, g => { dark(g, 12); emptySlot(g, { lock: ease.out(clamp((c.lt - c.word('overwrite') + 0.05) / 0.16)) }); }), 'what',
    c => K.flat(c, NIGHT, g => {
      dark(g, 13); emptySlot(g, { lock: 1, q: ease.out(clamp((c.lt - 0.05) / 0.2)), s: 0.78, y0: 20 });
      HUD.label(g, 'WHAT MOMENT', W / 2, H * 0.12, 120, { color: GOLD, pop: ease.out(clamp((c.lt - 0.02) / 0.14)) });
      HUD.label(g, 'DO YOU SAVE?', W / 2, H * 0.9, 120, { color: GOLD, pop: ease.out(clamp((c.lt - c.word('save') + 0.08) / 0.14)) });
    }));

  // ---- 162 "Tell me in the comments." -------------------------------------------------------------------------------------------------
  TL.line('l162', c => K.flat(c, NIGHT, g => comments(g, c)));

  // ---- 163 "Oh. And dryer seven? It just dinged again." -------------------------------------------------------------------------------
  TL.line('l163',
    c => {      // something behind them
      const k = ease.inOut(clamp((c.lt - 0.1) / 0.35)), { th } = curb(c, { face: 'curious', mia: 'ask', dev: 'look', brick: 'blank' });
      th.pose({ ...seat(th.d), head: [-6, 40 * k, 0], chest: [10, 18 * k, 0] }); const hd = th.w('headC');
      cam(c, [-1.05, 0.95, 2.85], [hd.x - 0.1, hd.y - 0.05, hd.z + 0.3], 32, { push: 0.05 });
      return out(c, { focus: K.pos.distanceTo(hd), blur: 4, range: 0.5 }, null);
    }, 'dryer',
    c => {      // inside June's: number seven
      K.in(c, 'laundry', { lights: 'on' }); const k = ease.inOut(c.u);
      cam(c, [X7 - 0.16 + 0.1 * k, lerp(0.98, 0.9, k), lerp(-0.6, -1.15, k)], [X7 - 0.02, lerp(0.84, 0.78, k), -2.4], 32, { roll: -2 });
      return K.out(c, { focus: lerp(1.8, 1.25, k), blur: 6, range: 0.12, bloom: [0.35, 0.65, 0.92], vig: 0.4 }, null, { grain: 0.035 });
    }, 'dinged',
    c => {      // it dings. Again
      K.in(c, 'laundry', { lights: 'on' }); const td = c.word('again') + 0.3, dt = c.lt - td, on = dt < 0 ? 0 : dt < 0.07 ? 1 : dt < 0.13 ? 0.25 : clamp(0.6 + dt * 1.5, 0, 1), dg = pulse(c.lt, td, 0.3);
      cam(c, [X7 + 0.04, 0.88, -1.2], [X7 + 0.06, 0.8, -2.4], 34, { shake: 0.004, decay: 6, from: td });
      return K.out(c, { focus: 1.25, blur: 6, range: 0.12, bloom: [0.4, 0.65, 0.9], vig: 0.45 }, g => {
        if (dt > 0 && dt < 0.6) {      // a small drawn "ding" at the lamp
          const [x, y] = K.px(V(X7 + 0.31, 1.045, LM.front + 0.03)), a = clamp(1 - dt / 0.6), R = 30 + dt * 260;
          g.strokeStyle = `rgba(255,214,150,${0.9 * a})`; g.lineWidth = 5 * a + 1.5; g.lineCap = 'round';
          for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + 0.3; g.beginPath(); g.moveTo(x + Math.cos(an) * R * 0.55, y + Math.sin(an) * R * 0.55); g.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); g.stroke(); }
        }
        HUD.label(g, 'DING!', W * 0.62, H * 0.24, 130, { color: GOLD, pop: ease.out(clamp((c.lt - td) / 0.12)), rot: -0.08 });
        const fo = clamp((c.lt - (c.dur - 0.45)) / 0.4); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }      // the end
      }, { set: { d7: on, ding: dg }, grain: 0.035 });
    });

  // ---- sound ---------------------------------------------------------------------------------------------------------------------------
  const s = K.sfx, T = K.time;
  s('l155', { at: -0.1 }, 'night', { to: T('l156', 0) - 0.1 }); s('l156', { at: -0.1 }, 'rain', { to: T('l157', 0) - 0.1, gain: 1.4 }); s('l157', { at: -0.1 }, 'night', { to: T('l159', 0) - 0.1 });
  s('l159', { at: -0.1 }, 'rain', { to: T('l160', 0) - 0.1, gain: 0.8 }); s('l160', { at: -0.1 }, 'night', { to: T('l161', 0) - 0.1 }); s('l163', { at: -0.1 }, 'night', { to: T('l163', 'dryer') - 0.1 });
  s('l163', 'dryer', 'room', { dt: -0.1, to: T('l163', 'again') + 1.6 });
  s('l155', { at: -0.1 }, 'music', { id: 'lofi', to: T('l158', 'this') - 0.45, gain: 0.8 }); s('l159', { at: -0.3 }, 'music', { id: 'lofi', to: T('l161', 0) - 0.15, gain: 0.9 });
  s('l161', { at: -0.1 }, 'music', { id: 'hook', to: T('l163', 0) - 0.25, gain: 0.7 }); s('l163', 'dryer', 'music', { id: 'mystery', dt: -0.15, to: T('l163', 'again') + 1.6, gain: 0.85 });
  s('l155', 'you', 'blip', { gain: 0.6 }); s('l155', 'save', 'blip', { gain: 0.7 }); s('l155', 'save', 'whoosh', { dt: -0.1, gain: 0.3 });
  s('l156', { at: -0.05 }, 'rewind', { dur: 0.45, gain: 0.45 }); s('l156', 'and', 'odometer', { dur: 0.9, gain: 0.45 }); s('l156', 'times', 'ding', { gain: 0.45 }); s('l156', 'answer', 'buzz', { gain: 0.3 }); s('l156', 'answer', 'thud', { dt: 0.05, gain: 0.4 });
  s('l157', 'look', 'swish', { gain: 0.35 }); s('l157', 'fries', 'paper', { gain: 0.4 }); s('l157', 'idiots', 'blip', { gain: 0.55 }); s('l157', 'idiots', 'blip', { dt: 0.12, gain: 0.5 });
  s('l158', 'this', 'pad', { dur: 1.8, gain: 0.45 }); s('l158', 'this', 'chime', { dt: 0.05, gain: 0.3 });
  s('l159', 'a', 'click', { gain: 0.5 }); s('l159', 'life', 'thud', { gain: 0.45 }); s('l159', "it's", 'rewind', { dur: 0.35, gain: 0.35 }); s('l159', 'recording', 'click', { gain: 0.45 });
  s('l160', 'life', 'whoosh', { gain: 0.3 }); s('l160', 'stop', 'click', { gain: 0.4 });
  s('l161', 'slot', 'blip', { gain: 0.55 }); s('l161', 'overwrite', 'lock', { gain: 0.75 }); s('l161', 'what', 'riser', { dt: -0.1, dur: 1.0, gain: 0.3 }); s('l161', 'save', 'ding', { gain: 0.5 });
  for (let i = 0; i < 10; i++) s('l162', 'tell', 'tick', { dt: 0.05 + i * 0.09, gain: 0.35 });
  s('l163', 'oh', 'swish', { gain: 0.35 }); s('l163', 'again', 'ding', { dt: 0.3 }); s('l163', 'again', 'hum7', { dt: 0.55, gain: 0.45 });
}
