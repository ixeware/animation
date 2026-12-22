// Looks at a place without staging anything: one camera per second.  --q part=look,place=laundry,mode=night,on=7.2,cams=...|...,who=june:1;0;1;90
import { put, aim, alive } from '../../engine/mk/act.js';
import { MV, EX, fit } from '../../engine/mk/moves.js';
export default async K => {
  const q = K.q, P = await K.place(q.get('place') || 'laundry'), L = P.L, C = (q.get('cams') || '0;1.7;4;0;1.3;-4;60').split('|').map(s => s.split(';').map(Number)), W = [], cam = K.cam, on = (q.get('on') || '').split('.').filter(Boolean).map(Number);
  for (const s of (q.get('who') || '').split('~').filter(Boolean)) { const [n, a, mv] = s.split(':'); W.push([await K.cast(n), a.split(';').map(Number), mv || 'stand']); }
  K.in(q.get('place') || 'laundry');
  C.forEach((c0, i) => K.shot('cam' + i, 1, c => {
    if (P.light) P.light(q.get('mode') || undefined); if (L?.dryer) { for (const n of on) L.dryer(n).set({ on: 1, open: q.get('open') === String(n) ? 1 : 0 }); L.jar.fill(+(q.get('coins') || 4)); if (q.has('big')) L.washer.set({ on: 1 }); if (q.has('door')) L.door(1); }
    for (const [T, a, mv] of W) { P.on(T); put(T, { x: a[0], y: a[1], z: a[2], yaw: a[3] || 0 }, fit(T)(alive(MV[mv], c.t))); T.F?.set(EX.calm); T.apply(c.t); }
    aim(cam, c0, c0, 0, { sway: 0 }); if (q.has('sun')) P.sun(...q.get('sun').split(';').map(Number)); return { focus: Math.hypot(c0[0] - c0[3], c0[1] - c0[4], c0[2] - c0[5]), blur: +(q.get('blur') || 0) };
  }, { sim: false }));
};
