// The second part of "Nine": Goran loses his temper, who he is, three blows, the hall frozen, "you're saving".
import * as THREE from 'three';
import * as D from '../../engine/mk/draw2d.js';
import { act, put, aim, num, alive, plus, mixP, ring, decay, ez, TP, GP, EASE } from '../../engine/mk/act.js';
import { W, H as HH, FPS, clamp, lerp, smooth as smooth0, DEG, srand, noise1, overshoot } from '../../engine/util.js';
const smooth = x => smooth0(clamp(x)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function scenes2(K, { EX, THEO }) {
  const { T, G, E, H, X, C, S, M, cam, crowd, crater, wake, step, sweat, rail, hole, shot, D: dur } = K, { struck, gface, sun, lit, burst, mixF, TX, R, HIT, ALONG } = K.kit;
  const at = (id, i, d = 0) => K.word(id, i, d);
  // drops thrown from a mouth
  const spit = (p, dir, t, n = 16, seed = 3) => { const r = srand(seed), d = V(...dir).normalize(); for (let i = 0; i < n; i++) { const a = V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9).add(d).normalize(), s = lerp(0.8, 3.2, r()), m = s * (1 - Math.exp(-3 * t)) / 3; X.puff(p.x + a.x * m, p.y + a.y * m - 2.2 * t * t, p.z + a.z * m, lerp(0.0025, 0.0075, r() * r()) * clamp(t * 30), 'white'); } };

  // ---- 12. WHY WON'T YOU FALL ------------------------------------------------------------------------------------------------------------------------------
  const why0 = 0.06, wt = [0, at('g01', 1, 0.42) + why0 - 0.03, at('g01', 2, 0.74) + why0 - 0.03, at('g01', 3, 1.06) + why0 - 0.03];
  shot('why', dur('g01') + 0.12, c => {
    crowd('shock'); let k = 0; while (k < 3 && c.lt >= wt[k + 1]) k++; const s = c.lt - wt[k], pulse = decay(s, 9), open = 0.7 + 0.5 * Math.abs(Math.sin(c.lt * 17)) * (c.lt < 1.5 ? 1 : 0.4);
    put(T, { x: TX, yaw: 90 }, alive(TP.pocket, c.t, { k: 0.5 })); T.face(THEO.deadpan).apply(c.t, { wind: 0.4 + 0.5 * pulse, windDir: [-1, 0.1, 0] });
    const tr = n => 0.012 * Math.sin(c.f * n); put(G, { x: 0.96, yaw: -90 }, plus(GP.shout, { hip: [tr(1.9), 0, -0.02 * pulse], chest: [4 * pulse, 5 * Math.sin(c.lt * 7), 3 * Math.sin(c.lt * 9)], head: [-6 * pulse, -6 * Math.sin(c.lt * 6), 5 * Math.sin(c.lt * 8)], handL: [0.02 * pulse, 0.12 * pulse + tr(2.3), 0.1 * pulse], handR: [-0.02 * pulse, 0.12 * pulse + tr(2.7), 0.1 * pulse] })); G.F.set({ ...EX.roar, open: open * 1.1, gaze: [0, -14] }); G.apply(); sweat.set(c.t, 0.7);
    const f = G.at('head'), cams = [[[-1.95, 0.78, 1.3, 0.42, 1.55, -0.1, 42, -8], [-1.8, 0.7, 1.16, 0.45, 1.62, -0.1, 40, -5]], [[-0.62, 1.12, -0.86, 0.96, 2.06, 0.02, 40, 11], [-0.5, 1.16, -0.78, 0.96, 2.08, 0.02, 38, 8]], [[-0.36, 1.86, 0.62, f.x, f.y + 0.05, f.z, 27, -9], [-0.3, 1.88, 0.54, f.x, f.y + 0.05, f.z, 26, -6]], [[f.x - 0.72, f.y - 0.1, f.z + 0.1, f.x - 0.05, f.y + 0.02, f.z, 33, 7], [f.x - 0.6, f.y - 0.1, f.z + 0.06, f.x - 0.05, f.y + 0.02, f.z, 37, 2]]][k], du = (k < 3 ? wt[k + 1] : c.dur) - wt[k];
    aim(cam, cams[0], cams[1], s / du, { t: c.t, shake: 0.05 + 0.16 * pulse, ease: 'out' }); if (k === 0) sun(0.3, 1.2, 0, 1.6); else sun(f.x, f.y - 0.2, f.z, 0.9); const m = G.at('head').add(V(-0.17, -0.05, 0)); if (k > 1) spit(m, [-1, 0.05, 0.1], s + 0.03, k === 3 ? 22 : 12, 3 + k);
    if (k === 3) { H.group.visible = false; C.show('none'); T.root.visible = false; } const q = K.px(m);
    return { near: 0.05, focus: [2.9, 1.7, 1.25, 0.6][k], blur: [5, 8, 9, 0][k], range: 0.16, split: 5 * pulse, ...(k === 3 ? { bg: '#7E1C2E', glow: null, zoomBlur: [q[0] / W, 1 - q[1] / HH, 0.02 + 0.05 * pulse], overlay: g => { g.save(); g.globalCompositeOperation = 'source-over'; D.wedges(g, q[0], q[1], { seed: D.boil(c.f, 2) % 5 + 2, r0: [0.52, 0.86], n: 56, color: '#1A0A16', alpha: 0.96 }); g.restore(); } } : {}) };
  }).say('g01', why0);

  // ---- 13. Who he is: a card, a rail, a grin ------------------------------------------------------------------------------------------------------------------
  const bendAt = at('n07', 4, 1.36), forAt = at('n07', 7, 2.48), c0 = 0.12, GO = { x: 0, z: -0.9, yaw: 8 };
  const withRail = (k, t, o = {}) => { rail.visible = true; rail.userData.bend(k); const c = V(0, 1.6 + 0.0009 * k, 0.5), s = 0.56 / 1.9, e = u => rail.userData.end(k, u), hL = e(0.5 + s), hR = e(0.5 - s), sw = 0.5 * k * 0.59; const w = 1 + 0.004 * Math.sin(t * 60) * o.strain, P = { ...GP.rail, handL: [hL.x * w + 0.0, c.y + hL.y - 0.045, c.z + 0.03], handR: [hR.x * w, c.y + hR.y - 0.045, c.z + 0.03], fingersL: [-0.1 + Math.sin(sw * DEG), Math.cos(sw * DEG), 0], fingersR: [0.1 - Math.sin(sw * DEG), Math.cos(sw * DEG), 0], ...(o.P || {}) }; put(G, GO, alive(P, t, { k: 0.7 })); rail.position.copy(c).applyAxisAngle(V(0, 1, 0), GO.yaw * DEG).add(V(GO.x, 0, GO.z)); rail.rotation.set(0, GO.yaw * DEG, 0); };
  shot('card', bendAt + c0 - 0.02, c => {
    T.root.visible = false; crowd('cheer'); C.bob('cheer', (b, i) => 0.05 * Math.max(0, Math.sin(c.t * 13 + i * 1.7))); withRail(0, c.t, { strain: 0 }); gface('grin'); G.apply(); H.board('8,999', 'HITS TAKEN');
    X.motes({ at: [0, 1.6, 0.4], box: [4, 2.4, 2], n: 50, t: c.t, size: 0.012 }); aim(cam, ring([0, 1.42, -0.9], 3.5, 34, 0.62, 36, -7), ring([0, 1.5, -0.9], 2.9, 14, 0.86, 36, 3), c.u, { t: c.t, ease: 'out', shake: 0.05 * decay(c.lt, 6) }); sun(0, 1.4, -0.9, 1.7);
    return { focus: 3.1, blur: 6, range: 0.16, flash: ['#FFF8E4', 0.75 * decay(c.lt, 16)], overlay: g => D.card(g, { name: 'GORAN', sub: 'bends train rails. for fun.', k: (c.lt - 0.3) / 0.22, x: 110, y: 820 }) };
  }).say('n07', c0);
  shot('bend', forAt - bendAt, c => {
    T.root.visible = false; crowd('cheer'); const k = num(c.lt, [[0, 0], [0.1, 14, 'in'], [0.34, 30, 'out'], [0.5, 128, 'in3'], [0.62, 112, 'out'], [1.1, 118, 'out']]), str = c.lt < 0.5 ? 1 : 0.2; withRail(k, c.t, { strain: str * 3 }); gface('grin', 'rage', c.lt < 0.5 ? 0.45 : 0, { show: 1.1, open: 0.5 }); G.apply(); const m = rail.position.clone(); const s = c.lt - 0.46;
    X.shards(s, { kind: 'splinter', at: m, n: 20, size: [0.02, 0.05], speed: [1, 4], up: [1, 4], seed: 4 }); if (s > 0) X.ring(s, { at: m, normal: [0.1, 0, 1], r0: 0.1, r1: 1.3, time: 0.4, width: 0.12 }); const q = () => K.px(m);
    aim(cam, [0.66, 1.36, 1.1, 0.08, 1.83, -0.5, 40, 9], [-0.12, 1.5, 1.3, 0.04, 1.84, -0.5, 41, -5], c.u, { t: c.t, ease: 'io', shake: 0.03 * str + 0.2 * decay(s, 8) * (s > 0) }); sun(0, 1.6, -0.6, 1.1);
    return { focus: 1.6, blur: 8, range: 0.2, split: s > 0 ? 5 * decay(s, 7) : 0, overlay: g => { const p = q(); if (s >= 0 && s < 0.14) D.star(g, p[0], p[1], 210 * overshoot(s / 0.1, 1.4), { fill: '#FFF3C8', lw: 14, seed: 5, points: 11 }); D.card(g, { name: 'GORAN', sub: 'bends train rails. for fun.', k: 1, out: (c.lt - 0.75) / 0.16, x: 110, y: 820 }); } };
  }).cue(0.0, 'creak');
  // the same frame twice: the grin of the card, and the face he has now
  const face0 = (c, u, z = 0) => { const f = G.at('head'); aim(cam, [f.x + 0.46, f.y - 0.1, f.z + 1.3, f.x + 0.02, f.y + 0.03, f.z + 0.02, 20.5, -5], [f.x + 0.4 - 0.1 * z, f.y - 0.06 + 0.02 * z, f.z + 1.2 - 0.32 * z, f.x + 0.02 + 0.035 * z, f.y + 0.03 + 0.032 * z, f.z + 0.02, 20.5 - 9 * z, -4 + 3 * z], u, { t: c.t, ease: 'io' }); sun(f.x, f.y, f.z, 0.7); };
  shot('grin', dur('n07') + c0 - (c0 + forAt) + 0.1, c => { T.root.visible = false; crowd('cheer'); withRail(114, c.t, { strain: 0, P: { head: [-4, 6, -5] } }); gface('grin', 'grin', 0, { gaze: [6, 0] }); G.apply(); face0(c, c.u); X.motes({ at: [0, 2.2, 0], box: [2, 1, 1], n: 26, t: c.t, size: 0.008 }); const q = K.px(G.at('head').add(V(0.03, -0.03, 0.2))), gl = clamp((c.lt - 0.14) / 0.3); return { focus: 1.3, blur: 9, range: 0.16, overlay: g => { if (gl > 0 && gl < 1) D.glint(g, q[0] + 26, q[1] + 34, 120 * Math.sin(gl * Math.PI)); } }; });

  // ---- 14. He is not having fun ------------------------------------------------------------------------------------------------------------------------------------
  shot('fun', dur('n08') + 0.24, c => {
    T.root.visible = false; crowd('shock'); const tw = Math.max(0, Math.sin(c.lt * 31)) * (c.lt > 0.55 ? 1 : 0.2), bl = clamp(1 - Math.abs(c.lt - 1.2) / 0.05); put(G, GO, alive({ ...GP.pant, chest: [18 + 5 * Math.sin(c.lt * 11), 0, 0], head: [-14 + 2 * Math.sin(c.lt * 11 + 1), 6, -5], shrugL: 10 + 4 * Math.sin(c.lt * 11), shrugR: 10 + 4 * Math.sin(c.lt * 11) }, c.t, { k: 0.5 })); G.F.set({ ...mixF(EX.winded, EX.uneasy, smooth((c.lt - 0.3) * 2)), smile: 0.0, slitL: 0.5 * tw, sneerL: 0.5 * tw, open: 0.32 + 0.24 * Math.max(0, Math.sin(c.lt * 11)), blink: bl, gaze: [8 * Math.sin(c.lt * 3), -3] }); G.apply(); sweat.set(c.t * 1.6, 1); face0(c, c.u, 1);
    return { focus: lerp(1.3, 0.86, smooth(c.u)), blur: 9, range: 0.18, tint: '#F2E6F4', vig: [0.4, '#2A1640'] };
  }).say('n08', 0.06);

  // ---- 15-17. Ribs. Jaw. Temple. ------------------------------------------------------------------------------------------------------------------------------------------
  // two frames of the fist on its way, one drawn in ink, then the flesh in slow motion
  const blow = (c, o) => {
    const i = c.i, hit = 2, ink = i === hit, a = i < hit ? (i + 1) / 3 : 1, s = Math.max(0, i - hit) / FPS * 0.42, w = decay(s, 7); if (ink) { K.mode(1); lit({ key: o.key || [0.35, 0.55, 0.85] }); C.show('none'); } else crowd('wince');
    put(T, { x: TX, yaw: o.yaw ?? 50 }, plus(TP.pocket, i >= hit ? mixP({}, o.react, 0.55 + 0.45 * Math.min(1, s * 14)) : {})); T.face({ ...THEO.deadpan, lookX: 0.3, ...(o.face || {}) }).apply(c.t, { wind: i >= hit ? 1.2 * decay(s, 3) : 0.2, windDir: o.wind || [-1, 0, 0] }); const d = V(...o.dir).normalize(), al = V(...(o.along || o.dir)).normalize(), body = o.on, h = T.headAt(), base = body ? T.at(body).add(V(...(o.off || [0, 0, 0]))) : h, dep = body ? 0 : 0.78 * (i >= hit ? 1 - 0.1 * Math.sin(s * 40) * w : 0), p = base.clone().addScaledVector(d, body ? o.rad : R * (1 - dep * 0.56)); if (dep > 0) K.dentW(d.toArray(), dep, 0.95);
    const key = o.limb, Sd = key.slice(-1), far = i < hit ? (hit - i) * 0.3 : 0, P = { ...mixP(o.A, o.B, a) }; P[key + 'w'] = p.clone().addScaledVector(al, K.fistLen + far); P['fingers' + Sd + 'w'] = al.clone().negate(); P['palm' + Sd + 'w'] = o.palm || [0.1, -1, 0.1]; put(G, { x: o.gx ?? 0.95, z: o.gz ?? 0, yaw: o.gyaw ?? -90 }, P); gface('roar'); G.apply();
    if (i > hit) { const nr = al.clone().multiplyScalar(0.62).add(V(...o.cam2.slice(0, 3)).sub(p).normalize().multiplyScalar(0.55)); X.ring(s + 0.03, { at: p.clone().addScaledVector(d, -0.06), normal: nr.toArray(), r0: 0.12, r1: o.rr ?? 0.62, time: 0.42, width: 0.08, seed: o.sd }).dust(s + 0.02, { at: p.clone().addScaledVector(d, -(o.back ?? 0.3)).add(V(0, 0, -0.12)), n: 7, r: 0.04, dir: d.clone().negate().add(V(0, 0.15, -0.35)).toArray(), spread: 0.5, speed: [1, 3.4], pal: 'cream', lobes: 6, life: 0.7, floor: null, seed: o.sd }).shards(s + 0.02, { kind: 'splinter', at: p, n: 16, size: [0.012, 0.032], speed: [0.6, 2.4], up: [0.2, 1.4], g: 2, floor: null, seed: o.sd, wide: 0.8 }); }
    X.streaks({ at: p.clone().addScaledVector(al, 0.3), dir: al.toArray(), n: i < hit ? 30 : 12, t: c.lt, speed: i < hit ? -20 : -3, r: [0.16, 0.7], len: [0.3, 1.2], w: [0.002, 0.009] });
    const tg = a => [a[0], a[1], a[2], p.x + a[3], p.y + a[4], p.z + a[5], a[6], a[7]]; aim(cam, tg(o.cam), tg(o.cam2), c.u, { t: c.t, shake: 0.22 * w * (i > hit), ease: 'out' }); sun(p.x, p.y, p.z, 0.75); const q = K.px(p);
    return { near: 0.04, focus: V(...o.cam.slice(0, 3)).distanceTo(p), blur: ink ? 0 : 9, range: 0.22, smear: i < hit ? o.smear || [90, 0] : null, split: i === hit + 1 ? 8 : 0, overlay: g => { if (ink) { D.wedges(g, q[0], q[1], { seed: o.sd + 3, r0: [0.36, 0.72], n: 46 }); burst(g, q, 1, 200); } } };
  };
  const B = [
    ['ribs', 'n09', { sd: 21, on: 'chest', off: [0.05, -0.1, 0.05], rad: 0.12, limb: 'handL', A: GP.windL, B: { ...GP.gutR, hipRot: [10, -30, 0], chest: [38, -56, 8], head: [-34, 44, 0], handR: [-0.34, 1.5, 0.2], elbowR: [-0.8, -1, -0.3] }, dir: [0.86, -0.12, 0.5], along: [0.9, -0.12, 0.42], palm: [0.1, -0.5, -1], gx: 0.9, gz: 0.1, yaw: 34, cam: [-0.5, 0.92, 1.24, -0.03, 0.04, 0, 32, 9], cam2: [-0.7, 0.98, 0.98, -0.04, 0.03, 0, 31, 3], react: { chest: [12, -6, 8], hip: [-0.05, -0.03, 0], head: [-8, 0, -6] }, wind: [-1, 0.1, -0.2] }],
    ['jaw', 'n10', { sd: 22, limb: 'handR', A: { ...GP.gutR, hip: [0, 0.86, 0], chest: [30, 40, 0], handR: [-0.2, 0.7, 0.3] }, B: { ...GP.hitR, hip: [0, 1.2, 0.2], chest: [-4, 40, 0], head: [6, -30, 0], elbowR: [-0.6, -1, 0.2] }, dir: [0.62, -0.76, 0.2], along: [0.5, -0.86, 0.1], palm: [1, 0.3, 0.3], gx: 0.66, gz: -0.12, yaw: 34, cam: [-0.24, 1.3, 1.12, -0.09, 0.1, 0, 30, -10], cam2: [-0.42, 1.36, 0.96, -0.1, 0.13, 0, 29, -3], react: { head: [-8, 2, 16], chest: [-6, 0, 4], hip: [-0.02, 0.02, 0] }, wind: [-0.3, 1, 0], smear: [30, 110], key: [0.2, 0.45, 0.9], rr: 0.55 }],
    ['temple', 'n11', { sd: 23, limb: 'handL', A: GP.windL, B: GP.hitL, dir: [0.86, 0.5, 0.08], along: [0.9, 0.42, 0.02], palm: [0, -0.9, 0.4], gx: 0.86, gz: -0.1, yaw: 26, cam: [-0.3, 1.8, 1.16, -0.12, -0.05, 0, 29, 10], cam2: [-0.46, 1.74, 0.98, -0.13, -0.055, 0, 28, 1], react: { head: [2, -6, 22], chest: [0, -6, 6] }, wind: [-1, -0.1, 0.1], smear: [100, 40], rr: 0.55 }],
  ];
  for (const [name, id, o] of B) { const x = shot(name, Math.max(0.6, dur(id) + 0.06), c => blow(c, o)); x.say(id, 0.0); x.cue(2 / FPS, 'hit2', { n: o.sd }); }

  // ---- 18. The hall stands still ------------------------------------------------------------------------------------------------------------------------------------------------
  shot('bullet', 1.5, c => {
    crowd('shock'); const s = 0.16 + 0.02 * c.lt; const { p } = struck(c, { dep: 0.72, k: 1.05, wind: 0.9, tt: 3, gf: 'roar', br: 0, face: { ...THEO.deadpan, lid: 0.46, lookX: 0.4, blink: clamp(1 - Math.abs(c.lt - 1.02) / 0.09) } }); sweat.set(1, 1);
    X.dust(s, { at: [TX - 0.5, 0.15, 0], n: 18, r: 0.26, dir: [-1, 0.05, 0], spread: 0.6, speed: [6, 16], pal: 'cream', lobes: 7, life: 2, seed: 8 }).shards(s, { kind: 'splinter', at: p, n: 46, size: [0.015, 0.06], speed: [1, 7], up: [-1, 3], g: 1, floor: null, seed: 6 }).ring(0.13, { at: p, normal: ALONG.toArray(), r0: 0.1, r1: 1.5, time: 0.5, width: 0.13 });
    { const r = srand(12); for (let i = 0; i < 26; i++) X.puff(0.15 + r() * 0.8, 1.5 + r() * 1.0, -0.5 + r(), lerp(0.006, 0.018, r() * r()), 'white'); } X.motes({ at: [0, 1.6, 0], box: [4, 2.2, 3.4], n: 120, t: 0.4 + c.lt * 0.3, size: 0.012 });
    const y = num(c.lt, [[0, -196], [1.5, 22, 'io']]), r = num(c.lt, [[0, 1.7], [0.75, 1.9], [1.5, 1.35]]); aim(cam, ring([0.05, 1.62, 0], r, y, lerp(1.95, 1.5, c.u), 40, -9 + 14 * c.u), undefined, 0, { t: c.t }); sun(0.1, 1.3, 0, 1.6);
    return { focus: r - 0.1, blur: 7, range: 0.3, tint: '#E9DDF6', sat: 0.82, vig: [0.42, '#241238'] };
  }).cue(0, 'freeze');

  // ---- 19. Somebody stop it ----------------------------------------------------------------------------------------------------------------------------------------------------------
  const EP = V(0.9, 0, -6.86), losing = at('c01', 3, 1.72) - 0.05, e0 = 0.06;
  { const far = b => Math.hypot(b.x - EP.x, b.z - EP.z) > 0.62; C.seat('gap', K.all(3, K.CR.shock).filter(far)); }
  shot('stopit', losing + e0 - 0.1, c => {
    C.show('gap'); G.root.visible = T.root.visible = false; E.root.visible = true; const d = E.rig.dim, sh = Math.max(0, Math.sin(c.lt * 15)), up = smooth(c.lt / 0.22), st = d.stand; E.root.position.copy(EP); E.root.rotation.set(0, 4 * DEG, 0); E.root.updateMatrixWorld(true);
    E.pose({ hip: [0, lerp(0.62, st - 0.01, up), 0.05 * up], hipRot: [6, 0, 0], chest: [10 + 4 * sh, 5 * Math.sin(c.lt * 6), 0], head: [-8 - 5 * sh, 6 * Math.sin(c.lt * 5), 4 * Math.sin(c.lt * 7)], handL: [0.115, d.shoulderY + 0.17, 0.3 + 0.02 * sh], handR: [-0.115, d.shoulderY + 0.17, 0.3 + 0.02 * sh], elbowL: [0.9, -0.8, 0], elbowR: [-0.9, -0.8, 0], palmL: [-0.9, 0, -0.3], palmR: [0.9, 0, -0.3], fingersL: [-0.1, 0.5, 0.8], fingersR: [0.1, 0.5, 0.8], curlL: 0.25, curlR: 0.25, footL: [0.12, d.ankle, 0.06], footR: [-0.12, d.ankle, -0.02], footRotL: [0, 12, 0], footRotR: [0, -12, 0] }); E.F.set({ browIn: 1.4, browUp: 0.8, wide: 0.9, open: 0.55 + 0.85 * sh, show: 0.8, gaze: [0, -4] }); E.apply();
    const f = E.at('head'); aim(cam, [f.x - 0.75, f.y - 0.12, f.z + 2.0, f.x + 0.05, f.y - 0.04, f.z, 30, 7], [f.x - 0.3, f.y - 0.02, f.z + 1.25, f.x + 0.02, f.y - 0.02, f.z, 28, -3], c.u, { t: c.t, ease: 'out', shake: 0.05 }); sun(f.x, f.y - 0.4, f.z, 1.6); return { focus: 1.5, blur: 8, range: 0.16 };
  }).say('c01', e0);
  // a head that hangs, seen from the back, and all of them behind the giant
  const hang = { ...TP.pocket, hipRot: [2, 0, 0], chest: [10, 0, 0], head: [30, 0, 4], shrugL: 2, shrugR: 2 };
  shot('losing', dur('c01') - losing + 0.12, c => {
    crowd('shock'); put(T, { x: TX, yaw: 90 }, alive(hang, c.t, { k: 0.8 })); T.face({ ...THEO.deadpan, veil: 1 }).apply(c.t, { wind: 0.25, windDir: [-1, 0, 0] }); put(G, { x: 1.35, yaw: -90 }, alive({ ...GP.windR, hip: [-0.06, 1.18, -0.1], chest: [-12, -20, 0], head: [6, 16, 0], handR: [-0.2, 2.72, 0.02], handL: [0.14, 2.7, 0.06], elbowR: [-1, 0.4, 0.2], elbowL: [1, 0.4, 0.2], palmR: [1, 0, 0], palmL: [-1, 0, 0], fingersR: [0.2, 0.6, -0.6], fingersL: [-0.2, 0.6, -0.6] }, c.t, { k: 0.6 })); gface('fury'); G.apply(); X.motes({ at: [0, 1.5, 0], box: [3, 2, 3], n: 40, t: c.t, size: 0.01 });
    aim(cam, [-1.62, 1.12, 0.95, 0.42, 1.72, -0.16, 42, 6], [-1.44, 1.06, 0.84, 0.42, 1.74, -0.16, 40, 3], c.u, { t: c.t, ease: 'out' }); sun(0.4, 1.4, 0, 1.6); return { focus: 1.2, blur: 7, range: 0.2, tint: '#DCD0EE', vig: [0.5, '#22123A'] };
  }).cue(0, 'low');

  // the light of the rings, laid over the picture
  K.eyeLight = (g, k, sz = 1) => { for (const sd of [-1, 1]) { const w = T.headG.localToWorld(V(sd * 0.305 * R, 0.02 * R, R * 0.94)), q = K.px(w), e = K.px(w.clone().add(V(0, R * 0.16, 0))), r = Math.hypot(e[0] - q[0], e[1] - q[1]) * 2.6 * sz; g.save(); g.globalCompositeOperation = 'screen'; const v = g.createRadialGradient(q[0], q[1], r * 0.1, q[0], q[1], r); v.addColorStop(0, `rgba(255,140,40,${0.34 * Math.min(1, k)})`); v.addColorStop(0.35, `rgba(255,120,30,${0.36 * Math.min(1, k)})`); v.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = v; g.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); const w2 = r * 2.4 * k; g.fillStyle = `rgba(255,214,150,${0.5 * Math.min(1, k)})`; g.beginPath(); g.ellipse(q[0], q[1], w2, r * 0.035, 0, 0, 7); g.fill(); g.restore(); } };

  // ---- 20. You're saving ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const sv = at('n12', 4, 1.57) + 0.3;
  shot('saving', dur('n12') + 0.3 + 0.2, c => {
    C.show('none'); G.root.visible = false; H.group.visible = true; const up = num(c.lt, [[0, 0], [sv - 0.72, 0.05], [sv, 0.92, 'io'], [sv + 0.3, 1, 'out']]), rg = clamp((c.lt - sv + 0.02) / 0.16), P = mixP({ ...hang, head: [34, 0, 5] }, { ...TP.pocket, chest: [0, 0, 0], head: [-3, 0, -3] }, up); put(T, { x: TX, yaw: 90 }, alive(P, c.t, { k: 0.8 }));
    T.face({ ...THEO.deadpan, lid: lerp(0.46, 0.36, rg), veil: lerp(1, 0.55, rg) * (1 - 0.25 * smooth((c.lt - sv) * 3)), ring: rg, mouthC: 0.034 * smooth((c.lt - sv - 0.1) * 5), mouthW: 0.13 + 0.03 * smooth((c.lt - sv - 0.1) * 5), browL: 0.03 * rg }).apply(c.t, { wind: 0.12 + 0.7 * decay(c.lt - sv, 3) * (c.lt > sv), windDir: [0, 1, 0] }); const h = T.headAt(), s = c.lt - sv;
    if (s > 0) X.ring(s, { at: h.clone().add(V(-0.1, 0, 0)), normal: [1, 0, 0], r0: 0.2, r1: 2.2, time: 0.7, width: 0.05, color: '#FFD08A', color2: '#FF9A3C' }); X.motes({ at: [0, 1.5, 0], box: [2, 1.4, 1.6], n: 60, t: c.t, size: 0.009, drift: [0.02, 0.1 + 0.5 * rg, 0.02], colors: rg > 0 ? ['#FFC46A', '#FFE7B8', '#FF9A3C'] : undefined });
    aim(cam, [h.x + 1.34, 1.1, 0.42, h.x, 1.55, 0.02, 27, -7], [h.x + 0.92, 1.42, 0.12, h.x, 1.585, 0.0, 26, 1], num(c.lt, [[0, 0], [sv, 0.72, 'io'], [c.dur, 1, 'out']]), { t: c.t, ease: 'lin', shake: 0.08 * decay(s, 6) * (s > 0) }); K.light({ key: [0.6, 0.5, 0.45] }); sun(TX, 1.4, 0, 0.9); const q = K.px(h), dk = lerp(0.55, 0.85, smooth(c.lt / 1.2));
    return { focus: 1.05, blur: 10, range: 0.2, tint: '#C9B9E6', sat: lerp(0.7, 1.05, rg), con: 1.06, glow: [0.35 + 0.5 * rg, 0.86], vig: [0.75, '#170B28'], overlay: g => { D.dreadFrame(g, dk * (1 - 0.35 * rg), { seed: D.boil(c.f, 4) % 7 }); if (rg > 0) K.eyeLight(g, rg * (1 + 0.8 * decay(s, 6))); if (s > 0 && s < 0.5) { const r = g.createRadialGradient(q[0], q[1], 40, q[0], q[1], 900); r.addColorStop(0, `rgba(255,170,70,${0.4 * decay(s, 5)})`); r.addColorStop(1, 'rgba(255,150,60,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = r; g.fillRect(0, 0, W, HH); g.globalCompositeOperation = 'source-over'; } } };
  }).say('n12', 0.3).name;
  K.cue(K.now() - (dur('n12') + 0.5) + sv, 'ignite');
}
