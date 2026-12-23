// II · Number seven: a boy who does not close his eyes, a grandmother, a broken door, a quarter, and the note everything else hangs on.
import { actors, pinch, smooth, V, D, put, act, aim, num, plus, mixP, decay, ez, alive, MV, EX, fit, THEO, SIM, W, H, FPS, clamp, lerp, DEG, srand, noise1 } from './kit.js';
import { makeCoin, makeSock, makeJeans } from '../../engine/mk/wash.js';
import { mixh } from '../../engine/mk/build.js';
export default async K => {
  const ST = await K.place('street'), P = await K.place('laundry'), { L, X } = P, S = ST.ST, J = await K.cast('june'), B = await K.cast('theo6'), cam = K.cam, { shot, word, cuts } = K, A = actors(K, P), AS = actors(K, ST), COIN = makeCoin(), D7 = L.dryer(7).at, X7 = D7.x, SOCK = makeSock(), JEANS = makeJeans();
  // the only light of the room is the drum of number seven
  const glow = (k = 1, o = {}) => ({ rim: { pos: [X7 + (o.x || 0), 1.05 + (o.y || 0), -3.35 + (o.z || 0)], r: 4.4, color: '#D8A070', at: [-1, 0.06], mix: 0.15, k, ...o.rim }, ...o.light });
  const RED = { bags: 1.5, lid: 0.02, eye: 1.06, mouthW: 0.08, mouthC: -0.02, shut: 0, sleep: 0 }, OPEN = { ...THEO.neutral, shut: 0, sleep: 0 };

  // ---- a023 · 1. the house, and who sits in its only lit window --------------------------------------------------------------------------------------------------------------
  { const [a, b] = cuts('a023', 0, 'For', 'end'); K.in('street'); const N0 = S.nookAt;
    const sill = (c, o = {}) => AS.show(c, B, { x: N0.x + 0.02, y: 4.17, z: 4.27, yaw: 6 }, { ...MV.stand, hip: [0, 0.8, 0], chest: [20, 0, 0], head: [-8, 0, o.roll ?? 4], handLw: [N0.x - 0.12, 4.86, 4.62], handRw: [N0.x + 0.12, 4.88, 4.66], elbowL: [1, -0.2, -0.2], elbowR: [-1, -0.2, -0.2], palmL: [0, -1, 0], palmR: [0, -1, 0], fingersL: [-1, 0, 0.1], fingersR: [1, 0, 0.1], curlL: 0.15, curlR: 0.15 }, { ...OPEN, ...RED, ...o.face }, { tone: o.tone ?? -0.2 });
    shot('home', a, c => {
      ST.light('night'); ST.sun(0, 2, 6, 8); S.paper.visible = false; L.dryer(7).set({ on: 0 }); sill(c, { face: { lookX: 0.4, blink: c.lt > a * 0.86 && c.lt < a * 0.86 + 0.1 ? 0 : 0 } }); const q = num(c.lt, [[0, [6.6, 0.5, 12.9, 0.4, 2.2, 4.6, 54, -5]], [a * 0.42, [3.4, 1.5, 12.0, -0.9, 3.9, 4.6, 50, -2], 'io'], [a, [-0.7, 5.3, 7.5, -1.55, 5.28, 4.5, 34, 0], 'io']]); aim(cam, q, q, 0, { t: c.t }); if (c.lt > a * 0.5) ST.sun(-1.5, 5.4, 4.6, 1.8); ST.X.motes({ at: [2, 2, 8], box: [8, 4, 6], n: 24, t: c.t, size: 0.014 });
      return { focus: Math.hypot(q[0] - q[3], q[1] - q[4], q[2] - q[5]), blur: 3, range: 0.3 };
    }, { sim: false }).say('a023', 0.1).cue(0, 'night_street');
    // seven nights go over his face: the light swings round, the marks on the frame grow, the eyes stay open
    shot('week', b, c => {
      const n = 7, ph = c.u * (n - 0.35) + 0.15, i = Math.floor(ph), u = ph - i, day = smooth((u - 0.36) / 0.14) * (1 - smooth((u - 0.84) / 0.12)), sw = lerp(-1, 1, clamp((u - 0.36) / 0.6)); ST.light('night', { key: day > 0.5 ? [sw * 0.9, 0.75, 0.8] : [-0.5, 0.8, 0.6], lit: mixh('#A6A2EA', '#FFF1CC', day), shade: mixh('#54499A', '#A08CC0', day), rim: 0 }); ST.sun(-1.6, 5.3, 4.6, 1.2);
      sill(c, { roll: 4 + 3 * c.u, tone: lerp(-0.3, 0.05, c.u), face: { bags: lerp(0.4, 2.2, c.u), eyeS: lerp(1, 1.12, c.u), browIn: lerp(0.3, 0.38, c.u), lookX: 0.25 * Math.sin(c.lt * 2), mouthC: lerp(0, -0.03, c.u) } }); for (let j = 0; j <= Math.min(i, 6); j++) { const x = N0.x - 0.88 + 0.085 * (j % 5) + (j > 4 ? 0.5 : 0), y = 5.86, z = 2.07; ST.X.line(j === 4 ? [[N0.x - 0.94, y - 0.1, z], [N0.x - 0.74, y + 0.02, z], [N0.x - 0.54, y + 0.12, z]] : [[x, y + 0.15, z], [x + 0.004, y, z], [x + 0.012, y - 0.15, z]], { w: 0.03, color: '#C8352E', press: () => 1 }); }
      aim(cam, [-1.18, 5.36, 6.15, -1.46, 5.28, 4.5, 30, 2], [-1.4, 5.3, 5.62, -1.54, 5.28, 4.5, 30, -2], c.u, { t: c.t, ease: 'lin' }); return { focus: 1.4, blur: 6, range: 0.2 };
    }).cue(0, 'ticking'); }

  // ---- a024 · 3. down the stairs, on her arm ---------------------------------------------------------------------------------------------------------------------------------
  { const [a, b, d, e] = cuts('a024', 0, 'dryer-0.25', 'holds', 'puts-0.15', 'end+0.35'); K.in('laundry');
    shot('stairs', a, c => {
      const s = lerp(6.2, 3.0, c.u), st = A.stairs(L, J, s, { yaw: 0 }); L.counter.visible = false; L.jar.group.visible = false; P.light('dark', { rim: 0, lit: '#A9A2E6', key: [0.2, 0.8, 0.7] }); L.lamps(0.25); L.jar.fill(0); A.hug(c, J, B, st.at, { legs: st.legs, H: A.SIDE, turn: 30, sway: 1.2, face: { ...EX.kind, slit: 0.3 }, kid: { ...OPEN, ...RED, bags: 2 } }); P.sun(-5.2, 1.4, 0.8, 2.4);
      aim(cam, [-5.42, 0.5, 4.25, -5.44, 1.62, 0.6, 46, 4], [-5.36, 0.56, 4.3, -5.44, 1.42, 1.2, 46, 0], c.u, { t: c.t }); return { focus: 2.9, blur: 4, range: 0.3 };
    }).say('a024', 0.05).cue(0.1, 'steps');
    // 4. past six of them to the seventh
    shot('row', b, c => {
      const k = ez('io', clamp(c.lt / (b * 0.62))), x = lerp(-3.3, X7 - 0.15, k); P.light('dark', { rim: 0, lit: '#A9A2E6', key: [0.5, 0.75, 0.6] }); L.lamps(0.2); L.dryer(7).set({ open: 0.42 + 0.03 * Math.sin(c.lt * 7) }); const w = clamp((c.lt - 0.1) / b), jx = lerp(-0.9, X7 - 0.75, ez('out', w)), wk = MV.walk(w * 1.6); A.hug(c, J, B, { x: jx, z: -2.75, yaw: 72 }, { legs: { footL: wk.footL, footR: wk.footR, footRotL: wk.footRotL, footRotR: wk.footRotR, hip: wk.hip }, face: EX.kind, kid: { ...OPEN, ...RED, bags: 2 } }); P.sun(x, 1.2, -3, 3.2);
      aim(cam, [x + 0.2, 1.62, lerp(0.1, -0.75, k), x + 0.05, 1.5, -3.6, 44, lerp(-3, 2, k)], undefined, 0, { t: c.t }); return { focus: 3.4, blur: 4, range: 0.3, smear: [90 * Math.sin(Math.min(1, c.lt / (b * 0.62)) * Math.PI), 0] };
    }).cue(0, 'whip_pan');
    // 5. the door does not stay shut. Her hip does it
    shot('hip', d, c => {
      const hit = 0.46, k = ez('in', clamp((c.lt - 0.22) / (hit - 0.22))), after = c.lt > hit, w = decay(c.lt - hit, 9), op = after ? 0.05 * w * Math.abs(Math.sin((c.lt - hit) * 40)) : lerp(0.6 + 0.06 * Math.sin(c.lt * 6), 0.02, clamp((c.lt - 0.34) / 0.12) ** 2); P.light('dark', { rim: 0, lit: '#B4ACEC', key: [0.6, 0.7, 0.75] }); L.lamps(0.25); L.dryer(7).set({ open: op });
      const st = lerp(0, 1, k) - (after ? 0.12 * Math.sin((c.lt - hit) * 18) * w : 0); A.hug(c, J, B, { x: X7 + 0.34 - 0.14 * st, z: lerp(-2.86, -3.17, st), yaw: lerp(58, 78, st) }, { legs: { hip: [lerp(0, 0.11, st), 0.8, 0], hipRot: [-4, 0, lerp(0, -9, st)], footL: [0.02, 0.071, 0.06], footR: [-0.2, 0.071, 0.02] }, pose: { chest: [-9, 0, lerp(0, 9, st)] }, look: lerp(10, -20, st), face: after ? EX.smile : EX.kind, kid: { ...OPEN, ...RED, bags: 2, eyeS: after ? 1.12 : 1 } }); X.dust(c.lt - hit, { at: [X7, 0.75, -3.5], n: 9, r: [0.02, 0.07], speed: [0.4, 1.5], spread: 1, life: 0.6, pal: 'white', seed: 3 }); X.shards(c.lt - hit, { kind: 'splinter', at: [X7 + 0.38, 1.0, -3.5], n: 7, size: [0.006, 0.014], speed: [0.6, 2], up: [0.4, 1.6], seed: 5 }); P.sun(X7, 1, -3.2, 1.8);
      L.cot.visible = false; aim(cam, [X7 + 1.25, 0.66, -1.35, X7 + 0.02, 0.98, -3.3, 44, -4], [X7 + 1.1, 0.74, -1.5, X7 + 0.04, 1.0, -3.3, 42, -1], c.u, { t: c.t, shake: 0.05 * w }); return { focus: 2.3, blur: 4, range: 0.25 };
    }).cue(0.46, 'door_bang');
    // 6. one quarter
    shot('coin', e, c => {
      const sx = X7 - 0.0514, sy = 1.781, sz = -3.585, k = num(c.lt, [[0, 0.055], [0.3, 0.02, 'out'], [0.5, 0.018], [0.62, -0.03, 'in']]), go = c.lt > 0.62; P.light('dark', { rim: 0, lit: '#C6BEF4', key: [-0.3, 0.7, 0.85], shade: '#6A5CB0' }); L.lamps(0.3); L.dryer(7).left = 0; const tip = V(sx, sy, sz + Math.max(0.012, k) + (go ? 0.012 * smooth((c.lt - 0.62) / 0.1) : 0)); const ja = { x: X7 + 0.1, y: 0.62, z: -3.16, yaw: 176 }; tip.z += 0.017; A.show(c, J, ja, A.pinch(J, ja, { ...MV.stand, chest: [0, 10, 0], handRw: [tip.x + 0.05, tip.y - 0.01, tip.z + 0.13], elbowRw: [0.9, -1, 0.6], fingersRw: [-0.12, 0.12, -1], palmRw: [-0.86, -0.5, 0], curlR: [0.42, 0.5, 0.85, 0.95, 1], holdR: true }, 'R', tip), EX.kind); P.on(COIN); COIN.at([sx, sy, sz + k], { yaw: 90, k: 1.9 }); if (k < -0.024) COIN.hide(); P.sun(sx, sy, sz, 0.35); aim(cam, [sx - 0.17, sy + 0.05, sz + 0.34, sx + 0.012, sy - 0.004, sz, 34, -5], [sx - 0.12, sy + 0.03, sz + 0.29, sx + 0.008, sy - 0.002, sz, 34, 2], c.u, { t: c.t, shake: 0.03 * decay(c.lt - 0.64, 12) }); return { focus: 0.36, blur: 9, range: 0.2 };
    }).cue(0.62, 'coin_slot'); }
  // 7. the drum starts: light, and the note
  shot('hum', 1.0, c => {
    const k = num(c.lt, [[0.1, 0], [0.16, 0.8, 'hold'], [0.2, 0.2], [0.26, 0.9], [0.34, 0.5], [0.45, 1]]), r = ez('in', clamp((c.lt - 0.1) / 0.9)); P.light('dark', glow(k, { z: 0.3 })); L.lamps(0.2 * (1 - k)); L.dryer(7).set({ on: k, rate: 0.15 + 0.85 * r }); L.dryer(7).left = 1; P.sun(X7, 1, -3.5, 1.2); X.motes({ at: [X7, 1.0, -3.2], box: [0.9, 0.9, 0.5], n: Math.round(40 * k), t: c.t, size: 0.006, color: '#FFD89A' });
    aim(cam, [X7 + 0.08, 1.02, -2.52, X7, 1.0, -3.6, 36, 0], [X7 + 0.02, 1.0, -2.85, X7, 1.0, -3.6, 38, -4], c.u, { t: c.t, shake: 0.004 * k, freq: 30 }); return { focus: 0.95, blur: 3, range: 0.2, glow: [0.3 + 0.25 * k, 0.9] };
  }).cue(0.1, 'hum_on');

  // ---- a025 · 8. what is that noise ---------------------------------------------------------------------------------------------------------------------------------------------------
  const lean = (c, o = {}) => A.hug(c, J, B, { x: X7 + 0.32, z: -3.16, yaw: 84 }, { legs: { hip: [0.11, 0.8, 0], hipRot: [-4, 0, -9], footL: [0.02, 0.071, 0.06], footR: [-0.2, 0.071, 0.02] }, pose: { chest: [-9, 0, 9 + 1.4 * Math.sin(c.t * 1.7)] }, ...o });
  { const [a] = cuts('a025a', 0, 'end'), [b] = cuts('a025b', 0, 'end');
    shot('ask', a, c => {
      P.light('dark', glow(1, { x: -0.5, z: 0.5 })); L.lamps(0); L.dryer(7).set({ on: 1 }); const said = clamp(Math.sin(c.lt * 15) * (c.lt > 0.1 && c.lt < a - 0.35 ? 1 : 0)); lean(c, { look: -6, turn: 26, face: EX.kind, kid: { ...OPEN, ...RED, bags: 2, lookX: -0.5, mouthW: 0.07 + 0.02 * said, mouthO: 0.05 * said, browIn: 0.4, browOut: 0.33 } }); const h = B.headAt(); P.sun(h.x, h.y, h.z, 0.9); aim(cam, [h.x - 0.86, h.y + 0.05, h.z - 0.03, h.x, h.y - 0.015, h.z + 0.03, 30, 3], [h.x - 0.76, h.y + 0.04, h.z - 0.05, h.x, h.y - 0.01, h.z + 0.025, 29, 0], c.u, { t: c.t }); return { focus: 0.72, blur: 8, range: 0.22 };
    }).say('a025a', 0.05);
    shot('just', b, c => {
      P.light('dark', glow(1, { x: 0.75, y: -0.1, z: 0.1 })); L.lamps(0); L.dryer(7).set({ on: 1 }); const said = Math.abs(Math.sin(c.lt * 11)) * (c.lt < b - 0.55 ? 1 : 0); lean(c, { look: -8, face: { ...EX.smile, open: 0.35 * said, gaze: [-0.1, -0.2] }, kid: { ...OPEN, ...RED, bags: 2, lid: 0.2 } }); const h = J.at('head').add(V(0, 0.04, 0)); P.sun(h.x, h.y, h.z, 0.9); aim(cam, [h.x + 0.66, h.y + 0.02, h.z + 0.5, h.x + 0.02, h.y - 0.01, h.z, 30, 3], [h.x + 0.56, h.y + 0.02, h.z + 0.44, h.x + 0.02, h.y - 0.01, h.z, 30, 0], c.u, { t: c.t }); return { focus: 0.8, blur: 8, range: 0.22 };
    }).say('a025b', 0.02); }

  // ---- a026 · 10. three, two, one ---------------------------------------------------------------------------------------------------------------------------------------------------------
  { const T3 = [0.12, 0.62, 1.12], end = 1.62;
    shot('three', 1.95, c => {
      P.light('dark', glow(1, { x: -0.5, z: 0.5 })); L.lamps(0); L.dryer(7).set({ on: 1 }); const n = c.lt < T3[1] ? 0 : c.lt < T3[2] ? 1 : 2, lid = num(c.lt, [[0, 0.1], [T3[0], 0.1], [T3[0] + 0.12, 0.34, 'out'], [T3[1], 0.3], [T3[1] + 0.12, 0.58, 'out'], [T3[2], 0.54], [T3[2] + 0.1, 0.8, 'out'], [end - 0.12, 0.86]]), as = c.lt > end - 0.1, dr = smooth((c.lt - T3[0]) / 1.5);
      lean(c, { look: -6, face: EX.kind, turn: 26 - 6 * dr, kid: as ? { ...THEO.asleep, drool: 0 } : { ...OPEN, bags: 2 - dr, lid, lookX: -0.4, lookY: -0.4 * dr, mouthW: 0.08 }, nod: 12 * dr }); const h = B.headAt(); P.sun(h.x, h.y, h.z, 0.9); aim(cam, [h.x - 0.86, h.y + 0.04, h.z + 0.02, h.x - 0.04, h.y, h.z + 0.05, 32, 2], [h.x - 0.68, h.y + 0.02, h.z - 0.01, h.x - 0.04, h.y, h.z + 0.04, 31, -3], c.u, { t: c.t, ease: 'lin' });
      return { focus: 0.68, blur: 8, range: 0.22, overlay: g => { if (c.lt < T3[0] || as) return; const q = c.lt - T3[n], s = 1 + 0.35 * decay(q, 16); D.brushText(g, String(3 - n), W * 0.17, H * 0.52, 560 * s, { fill: '#C8352E', line: '#2A1430', lw: 0.09, rot: -0.08 + 0.05 * n, seed: 5 + n + D.boil(c.f, 4), alpha: clamp((0.46 - q) / 0.12 + 1 * (q < 0.34)) }); } };
    }).say('a026', 0.02).cue(T3[0], 'tick').cue(T3[1], 'tick').cue(T3[2], 'tick');
    shot('lull', 1.25, c => {
      P.light('dark', glow(1, { z: 0.5, rim: { r: 3.3 } })); L.lamps(0); L.dryer(7).set({ on: 1 }); lean(c, { look: -14, face: { ...EX.shut, smile: 0.4 }, sway: 1.4, kid: { drool: 0.6 } }); P.sun(X7, 0.6, -2.4, 3.2); X.motes({ at: [X7, 1, -2.6], box: [2.2, 1.6, 1.4], n: 50, t: c.t, size: 0.008, color: '#FFD89A' });
      aim(cam, [X7 - 1.7, 1.35, 1.7, X7 - 0.35, 1.2, -3.4, 46, 0], [X7 - 1.5, 1.32, 1.35, X7 - 0.3, 1.2, -3.4, 46, 0], c.u, { t: c.t }); return { focus: 4.8, blur: 3, range: 0.35 };
    }); }

  // ---- a027 · 12. two rules ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  { const [a, b, d0] = cuts('a027', 0, 'Nothing', 'And', 'end+0.25'), d = Math.min(d0, 1.92);
    const table = (c, pose = {}, face = EX.calm, o = {}) => A.show(c, J, { x: o.x ?? 0.1, z: -1.72, yaw: 0, ...o.at }, { ...MV.stand, chest: [16, 0, 0], head: [12, 0, 0], handLw: [(o.x ?? 0.1) + 0.24, L.tableH + 0.036, -1.3], handR: [-0.2, 0.98, 0.42], palmLw: [0, -1, 0], palmR: [0, -1, 0], fingersLw: [-0.4, -0.05, 1], fingersR: [0.4, -0.1, 1], elbowL: [1, -0.2, -0.4], elbowR: [-1, -0.2, -0.4], ...pose }, face);
    shot('rules', a, c => {
      P.light('night'); L.jar.fill(0); const f = ez('back', clamp((c.lt - 0.25) / 0.2)); table(c, { handR: [-0.24, lerp(0.98, 1.36, f), 0.4], fingersR: [0.05, 1, 0.1], palmR: [0.1, 0, 1], curlR: [1, 0, 0, 1, 1], elbowR: [-1, -0.8, 0], head: [2, 0, 4] }, { ...EX.stern, slit: 0.1 }); P.sun(0, 1.2, -1.4, 2); aim(cam, [0.5, 1.2, 1.25, 0.02, 1.72, -2, 54, -3], [0.4, 1.22, 0.9, 0.02, 1.74, -2, 54, 0], c.u, { t: c.t }); return { focus: 2.5, blur: 3, range: 0.35 };
    }).say('a027', 0.05);
    // a sock falls. A hand closes under it, one inch over the tiles
    shot('floor', b, c => {
      const tc = 0.42, f = c.lt < tc, p = V(0.34, 0, 0.62), y = lerp(0.74, 0.118, ez('in', clamp(c.lt / tc))), w = decay(c.lt - tc, 8), swing = f ? 0 : 7 * Math.sin((c.lt - tc) * 13) * w, on = ez('out3', clamp((c.lt - tc + 0.14) / 0.14)), go = smooth((c.lt - tc + 0.1) / 0.1), ja = { x: 0.9, z: 0.42, yaw: -60 };
      const cuff = V(p.x, y + 0.158, p.z), at = f ? cuff.clone().add(V(0.05 * (1 - go), 0.16 * (1 - go), -0.03 * (1 - go))) : cuff; P.light('night', { key: [0.35, 0.85, 0.5] }); P.on(SOCK);
      const po = { ...MV.stand, hip: [0, lerp(0.8, 0.5, on), -0.02], hipRot: [lerp(0, 30, on), 0, 0], chest: [lerp(6, 46, on), 14, 0], head: [-10, 0, 0], palmRw: [0.5, 0, 0.87], fingersRw: [-0.87, -0.12, 0.5], elbowR: [-1, 0.6, 0], curlR: lerp(0.15, 1, smooth((c.lt - tc + 0.05) / 0.08)), holdR: true, handL: [0.26, 0.7, 0.2], footL: [0.18, 0.071, 0.3], footR: [-0.16, 0.071, -0.22], footRotR: [24, -14, 0], toeR: 24 };
      A.show(c, J, ja, A.reach(J, ja, po, [{ S: 'R', bone: 'f31R', to: T => at.clone().addScaledVector(V(0.5, 0, 0.87), -0.02 * T.h.k) }]), EX.stern); SOCK.flop(f ? 0.5 + 0.4 * Math.sin(c.lt * 9) : 0.1, f ? 0.5 : 0.1, f ? -0.3 : -1.05).at([cuff.x, y, cuff.z], { yaw: 200, pitch: swing, roll: f ? 24 * (1 - c.lt / tc) : 0 });
      X.ring(c.lt - tc, { at: [p.x, 0.012, p.z], r0: 0.05, r1: 0.7, time: 0.34, width: 0.1, seed: 4 }); P.sun(0.45, 0.3, 0.5, 1.0);
      { const q = num(c.lt, [[0, [-0.24, 0.1, 1.34, 0.4, 0.46, 0.5, 42, 6]], [tc, [-0.2, 0.085, 1.24, 0.42, 0.24, 0.5, 40, 3], 'in'], [b, [-0.12, 0.08, 1.08, 0.42, 0.2, 0.52, 38, 0], 'out']]); aim(cam, q, q, 0, { t: c.t, shake: 0.05 * w }); } return { focus: 1.0, blur: 7, range: 0.25, smear: [0, f ? 34 * c.lt : 0] };
    }).cue(0.28, 'swish').cue(0.42, 'catch');
    // always the pockets: two fingers go in, a quarter comes out
    shot('pockets', d, c => {
      const tT = L.tableH, at = V(0.1, tT, -0.98), flip = 1.35, up = num(c.lt, [[0, 0], [0.3, 0], [0.66, 1, 'out']]), f = c.lt - flip, away = f > 0; P.light('night', { key: [-0.35, 0.8, 0.55] }); P.on(JEANS, COIN); JEANS.at(at, { yaw: 6 }); const m = JEANS.mouth(), tip = m.clone().add(V(0, 0.004, 0.035)).lerp(V(0.14, tT + 0.3, -0.93), up), thumb = f > -0.06 ? 0.3 * decay(f + 0.06, 8) : 0;
      const ja = { x: 0.16, z: -1.62, yaw: 0 }; A.show(c, J, ja, A.pinch(J, ja, { ...MV.stand, chest: [22, 4, 0], head: [14, 0, 0], handRw: [tip.x - 0.01, tip.y + lerp(0.055, 0.0, up), tip.z - 0.14], elbowRw: [-1, 0.1, -0.5], fingersRw: [0.08, lerp(-0.42, 0.35, up), 1], palmRw: [lerp(0.15, 0.85, up), -1, 0], curlR: [0.4 - thumb, 0.42, 0.85, 0.95, 1], holdR: true, handLw: [0.5, tT + 0.036, -1.2], elbowLw: [1, 0.2, -0.6], fingersLw: [-0.45, -0.05, 1], palmLw: [0, -1, 0], curlL: 0.12 }, 'R', tip), { ...EX.kind, gaze: [0, -0.4] });
      if (!away) COIN.at([tip.x, tip.y, tip.z + 0.006], { yaw: lerp(0, 24, up), pitch: lerp(-70, -8, up), k: 1.7 }); else { const e = smooth((f - 0.12) / 0.38), fc = clamp((c.left - 0.12) / 0.1); COIN.at(V(tip.x + 0.02, tip.y + 0.03 + 2.3 * f - 2.5 * f * f, tip.z + 0.06 + 0.32 * f).lerp(V(0.24, tT + 0.555, -0.415), e), { yaw: lerp(8, 0, fc), pitch: lerp(-50, -50 + 1080 * clamp(c.left / 0.57), smooth(fc)), k: 1.7 }); } const q = COIN.world(0, 0, 0), fol = smooth((c.lt - 0.4) / 1.1); P.sun(0.12, tT + 0.15, -0.95, 0.6);
      { const M = [0.12, tT + 0.06, -0.98], e = fol; aim(cam, [lerp(0.44, 0.26, e), tT + 0.4, lerp(-0.34, -0.3, e), lerp(M[0], q.x, e), lerp(M[1], q.y - 0.04 * (1 - e), e), lerp(M[2], q.z, e), lerp(38, 34, e), lerp(-4, 2, e)], undefined, 0, { t: c.t }); } const s = K.px(tip); return { focus: 0.66, blur: 8, range: 0.24, overlay: g => { if (c.lt > 0.62 && !away) D.glint(g, s[0] + 12, s[1] - 22, 150 * Math.sin(clamp((c.lt - 0.62) / 0.5) * Math.PI), {}); } };
    }).cue(0.66, 'coin').cue(1.35, 'coin_flip'); }
};
