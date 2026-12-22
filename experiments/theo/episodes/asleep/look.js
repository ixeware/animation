// Looks at a place without staging anything: one camera per second.  --q part=look,place=laundry,mode=night,on=7.2,cams=...|...,who=june:1;0;1;90
import { put, aim, alive } from '../../engine/mk/act.js';
import { MV, EX, fit } from '../../engine/mk/moves.js';
import * as WASH from '../../engine/mk/wash.js';
import * as YARD from '../../engine/mk/yard.js';
import { makeTruck } from '../../engine/mk/truck.js';
import { makeHillside, makeSlabs } from '../../engine/mk/hill.js';
import { makeDrum } from '../../engine/mk/drum.js';
export default async K => {
  const q = K.q, P = await K.place(q.get('place') || 'laundry'), L = P.L, C = (q.get('cams') || '0;1.7;4;0;1.3;-4;60').split('|').map(s => s.split(';').map(Number)), W = [], cam = K.cam, on = (q.get('on') || '').split('.').filter(Boolean).map(Number);
  for (const s of (q.get('who') || '').split('~').filter(Boolean)) { const [n, a, mv] = s.split(':'); W.push([await K.cast(n), a.split(';').map(Number), mv || 'stand']); }
  if (q.has('dims')) for (const n of q.get('dims').split('.')) { const T = await K.cast(n), h = T.h, d = h.rig.dim, f = x => (+x).toFixed(3); console.log(`[log] ${n}: k ${f(h.k)} fit ${f(fit(T).s)} head ${f(fit(T).H)} hips ${f(d.stand)} shoulder ${f(d.shoulderY)} x ${f(d.shoulderX)} arm ${f(d.ua)}+${f(d.fa)} thigh ${f(d.thigh)} shin ${f(d.shin)} ankle ${f(d.ankle)} hipX ${f(d.hipX || 0)} R ${f(T.R || 0)}`); }
  K.in(q.get('place') || 'laundry');
  const TH = (q.get('things') || '').split('~').filter(Boolean).map(s => { const [n, a, o] = s.split(':'), t = (WASH['make' + n] || YARD['make' + n])(); if (o && t.flop) t.flop(...o.split(';').map(Number)); return [t, a.split(';').map(Number)]; });
  const MOB = q.has('mob') ? await YARD.makeMob({ poses: q.get('mob').split('.') }) : null; if (MOB) (P.sc).add(MOB.group);
  // truck=x;y;z;yaw;pitch;D   driver=1   hill=1   slabs=1   drum=see;a;water
  const n7 = k => (q.get(k) || '').split(';').map(Number), TR = q.has('truck') ? makeTruck() : null, DR = q.has('driver') ? await K.cast('trucker') : null, HL = q.has('hill') ? makeHillside(P.ST) : null, SL = q.has('slabs') ? makeSlabs() : null, DW = q.has('drum') ? makeDrum().mount(P.L) : null; if (DW) P.sc.add(DW.group);
  C.forEach((c0, i) => K.shot('cam' + i, 1, c => {
    if (P.light) P.light(q.get('mode') || undefined); if (L?.dryer) { for (const n of on) L.dryer(n).set({ on: 1, open: q.get('open') === String(n) ? 1 : 0 }); L.jar.fill(+(q.get('coins') || 4)); if (q.has('big')) L.washer.set({ on: 1 }); if (q.has('door')) L.door(1); }
    for (const [T, a, mv] of W) { P.on(T); put(T, { x: a[0], y: a[1], z: a[2], yaw: a[3] || 0 }, fit(T)(alive(MV[mv], c.t))); T.F?.set(EX.calm); T.apply(c.t); }
    if (MOB) { MOB.begin(); const [mx, my, mz] = (q.get('mobat') || '0;0;10').split(';').map(Number), ps = q.get('mob').split('.'); ps.forEach((p, j) => { for (let i = 0; i < 8; i++) MOB.put(i, p, { x: mx + (i - 3.5) * 1.1, y: my, z: mz + j * 1.5, yaw: +(q.get('mobyaw') || 0) }); }); MOB.end(cam); } for (const [t, a] of TH) { P.on(t); if (!t.at) { t.group.position.set(...a.slice(0, 3)); t.group.rotation.y = (a[3] || 0) * Math.PI / 180; if (a[4] && t.stuck) t.stuck(true); continue; } t.at(a.slice(0, 3), { yaw: a[3] || 0, pitch: a[4] || 0, roll: a[5] || 0, k: a[6] || 1 }); }
    if (HL) P.on(HL); if (TR) { const [x, y, z, yaw, pitch, D] = n7('truck'); P.on(TR); if (D) TR.touch([x, y, z], { yaw, pitch, D, f: [0, 1.2] }); else TR.dent(0).at([x, y, z], { yaw, pitch }); TR.lamps(1).load(); if (DR) { P.on(DR); put(DR, TR.seat(), fit(DR)(alive({ ...MV.sit }, c.t))); DR.F.set(EX.shock); DR.apply(c.t); } } if (SL) { P.on(SL); SL.group.position.set(...n7('slabs')); SL.group.rotation.y = 0; SL.wave((x, z, j, r) => { const u = x / 16, k = Math.max(0, 1 - Math.abs(x - 6) / 4); return { y: 1.1 * k * k, rz: 30 * k * Math.sign(x - 6), rx: (r - 0.5) * 40 * k }; }); } if (DW) { const [see, a, w] = n7('drum'); DW.see(see).set({ a: a * Math.PI / 180, water: w, t: c.t }); if (q.has('in')) { const T = W[0][0]; put(T, DW.stand({ yaw: +q.get('in') }), alive(MV.stand, c.t)); T.apply(c.t); } if (see === 0) { DW.look(cam, c0.slice(0, 3), c0.slice(3, 6), c0[6]); return { focus: 2 }; } }
    aim(cam, c0, c0, 0, { sway: 0 }); if (q.has('sun')) P.sun(...q.get('sun').split(';').map(Number)); return { focus: Math.hypot(c0[0] - c0[3], c0[1] - c0[4], c0[2] - c0[5]), blur: +(q.get('blur') || 0) };
  }, { sim: false }));
};
