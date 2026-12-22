// The casting room: every person of the drawn look on a plain ground. One still per second of "time", so --stills 0,1,2 shows views 0, 1, 2.
//   node render.mjs --ep casting --stills 0,1,2,3 --q "line=noon.one.five"            naked bodies side by side (names as in tools/human/cast.json)
//   node render.mjs --ep casting --stills 0,1,2,3,4,5,6,7 --q "who=noon"               one dressed person: front, 3/4, side, back, faces
//   node render.mjs --ep casting --stills 20,20.1,20.2 --q "who=noon"                  a walk, a run, a punch: does the cloth follow
import * as THREE from 'three';
import { mkStage } from '../../engine/mk/stage.js';
import { cel, part, LIGHT } from '../../engine/mk/cel.js';
import { Human, loadHuman } from '../../engine/mk/human.js';
import { SIM, simReset } from '../../engine/mk/soft.js';
import { CAST } from '../../engine/mk/cast/index.js';
import { EX, MV, fit, lay } from '../../engine/mk/moves.js';
import { act, put, aim, alive, plus, ring, TP, GP } from '../../engine/mk/act.js';
import { FPS, clamp, lerp, smooth, DEG } from '../../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export async function build(S, timing, q) {
  const M = mkStage(S, { shadow: 2048 }), cam = S.camera, sc = new THREE.Scene(), who = q.get('who'), line = q.get('line');
  const fl = part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), cel({ color: '#CFCBDD', shade: '#A79FC4' }), { shadow: false }); sc.add(fl);
  const light = (o = {}) => M.light({ key: [-0.5, 0.75, 0.55], lit: '#ffffff', shade: '#A492C6', rim: 0, fog: { color: '#DAD6E6', from: 20, len: 60, k: 0.6 }, bg: '#DAD6E6', ...o });
  let shots = [], frame;
  const crew = q.get('crew'); if (crew) {      // dressed people side by side: --stills 0 --q "crew=one.two.three&gap=0.2"
    const P = []; let x = 0, H = 0; for (const n of crew.split('.')) { const T = await CAST[n]({}), d = (T.h || T).rig.dim, tall = T.tall, w = +(q.get('gap') || 0.24) + Math.max(d.shoulderX * 2 + 0.22 * tall, T.girth || 0); x += w / 2; P.push([T, x]); x += w / 2; H = Math.max(H, tall); sc.add(T.root); if (T.extra3d) sc.add(T.extra3d); } const W = x;
    const ex = (q.get('ex') || 'calm').split(','); frame = t => { const yaw = [0, 28, 180][Math.floor(t + 1e-6)] || 0; simReset(); SIM.t = 1; SIM.key = 'c' + Math.floor(t); SIM.i = 0; light(); M.sun({ center: [W / 2, H * 0.45, 0], size: W * 0.56 }); P.forEach(([T, X], i) => { const d = (T.h || T).rig.dim, tall = T.tall, sx = d.shoulderX, hy = d.stand, an = d.ankle; T.show?.(); put(T, { x: X, yaw }, T.stand || { hip: [0, hy - 0.012 * tall, 0], hipRot: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handL: [sx + 0.12 * tall, hy * 0.93, 0.04 * tall], handR: [-sx - 0.12 * tall, hy * 0.93, 0.04 * tall], elbowL: [0.6, 0, -1], elbowR: [-0.6, 0, -1], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], fingersL: [0.05, -1, 0.12], fingersR: [-0.05, -1, 0.12], curlL: 0.3, curlR: 0.3, footL: [0.075 * tall, an, 0], footR: [-0.075 * tall, an, 0], footRotL: [0, 14, 0], footRotR: [0, -14, 0] }); T.crew?.(X, t); T.F?.set(EX[ex[i % ex.length]] || {}); T.apply(1, {}); T.view?.(cam); });
      const dd = Math.max((W / 2 + 0.12) / Math.tan(15 * DEG) / (16 / 9), H * 1.3) + 0.3, hh = +(q.get('cy') || 0.62); aim(cam, [W / 2, H * hh, dd, W / 2, H * hh, 0, 30, 0]); return { post: { near: 0.1, focus: dd, blur: 0, vig: [0.1, '#3A1E30'], scene: sc } }; }; return { duration: 3, shots: [{ name: 'crew', t0: 0, t1: 3, n: 1, dur: 3 }], cues: [], frame };
  }
  if (line) {
    const N = line.split('.'), P = []; let x = 0; for (const n of N) { const a = await loadHuman(n), h = new Human(a, { k: +(q.get('k') || 1), mats: { skin: { color: '#D9B49A', shade: '#9A6E72' } }, soften: { skin: 2 }, outline: { w: 0.004, min: 1.3, max: 12 } }), top = Math.max(...Array.from(a.parts[0].pos).filter((_, i) => i % 3 === 1)); console.log('[log]', n, 'height', top.toFixed(3), 'ankle', h.rig.dim.ankle.toFixed(3), 'hip', h.rig.dim.stand.toFixed(3), 'shoulder', h.rig.dim.shoulderY.toFixed(3), 'reach', (h.rig.dim.ua + h.rig.dim.fa).toFixed(3)); h.rig.rest0().fk(); h.root.position.x = x; x += 1.15; h.apply(); sc.add(h.root); P.push(h); }
    const mid = (x - 1.15) / 2; frame = t => { const i = Math.floor(t + 1e-6); light(); M.sun({ center: [mid, 1, 0], size: 1 + x / 2 }); for (const h of P) { h.root.rotation.y = i * 90 * DEG * (i < 4 ? 1 : 0); h.apply(); } const d = Math.max(4.5, x * 1.08); aim(cam, [mid, 1.3, d, mid, 1.0, 0, 34, 0]); return { post: { near: 0.1, focus: d, blur: 0, scene: sc } }; }; shots = [{ name: 'line', t0: 0, t1: 4, n: 1, dur: 4 }];
  } else {
    globalThis.o_dbg = q.get('dbg') === '1'; const T = await CAST[who]({ wide: +(q.get('wide') || 0) || undefined }), h = T.h || T, r = h.rig, d = r.dim, tall = T.tall || r.H[r.i.head].y + 0.2 * (h.k || 1), hd = r.H[r.i.head]; sc.add(T.root); const X = T.extra3d; if (X) sc.add(X);
    for (const c of (q.get('do') || '').split('~').filter(Boolean)) { const [f, v] = c.split(':'); T[f](v === undefined ? undefined : isNaN(+v) ? v : +v); }      // do=gloves:on~lint:2 calls T.gloves('on') and T.lint(2)
    const an = d.ankle, sx = d.shoulderX, hy = d.stand, R = d.ua + d.fa, stand = T.stand || { hip: [0, hy - 0.012 * tall, 0], hipRot: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handL: [sx + 0.12 * tall, hy * 0.93, 0.04 * tall], handR: [-sx - 0.12 * tall, hy * 0.93, 0.04 * tall], elbowL: [0.6, 0, -1], elbowR: [-0.6, 0, -1], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], fingersL: [0.05, -1, 0.12], fingersR: [-0.05, -1, 0.12], curlL: 0.22, curlR: 0.22, footL: [0.075 * tall, an, 0], footR: [-0.075 * tall, an, 0], footRotL: [0, 14, 0], footRotR: [0, -14, 0] };
    // a walk, a run and a blow scaled from Theo's poses
    const sX = tall / 1.6, sc3 = P => { const Q = {}; for (const [k, v] of Object.entries(P)) Q[k] = /^(hip|hand[LR]|foot[LR])$/.test(k) ? [v[0] * sX, k === 'hip' ? v[1] / 0.833 * (hy - 0.012 * tall) : k.startsWith('foot') ? v[1] - 0.071 + an : v[1] * sX, v[2] * sX] : v; return Q; };
    const exs = (q.get('ex') || 'calm,grin,fury,shock').split(','), ue = q.get('e') ? Object.fromEntries(q.get('e').split('~').map(s => s.split(':')).map(([k, v]) => [k, +v])) : {}, fw = +(q.get('fr') || 0.3) * (hd.y > 0 ? (T.faceR || h.k) : 1), dy = +(q.get('dy') || 0.05) * h.k, hh = T.headC || V(0, hd.y + dy, hd.z);
    frame = t => {
      const i = Math.floor(t + 1e-6), u = t - i; simReset(); SIM.t = t; light(); M.sun({ center: [0, tall * 0.5, 0], size: tall * 0.8 }); let P = stand, yaw = 0, cv = null, face = EX[exs[0]] || {}, foc = 4;
      if (i >= 40) { const nm = (q.get('mv') || Object.keys(MV).filter(k => typeof MV[k] !== 'function').join('.')).split('.')[i - 40], [a, b] = nm.split(':'), Q = typeof MV[a] === 'function' ? MV[a](+(b || 0) / 100) : MV[a], up = q.has('up') ? +q.get('up') : 0; yaw = +(q.get('yaw') || 58); foc = tall * 2.1; cv = [0, tall * 0.62, foc, 0, tall * 0.46, 0, 34, 0]; SIM.key = 'p' + i; SIM.i = 0; if (/^lie/.test(a)) lay(T, { yaw, side: a === 'lieF' ? -1 : 1, turn: a === 'lieS' ? 84 : 0 }, Q); else put(T, { yaw, y: up }, fit(T)(Q)); face = EX[q.get('pe') || 'calm'] || {}; }
      else if (i < 4) { yaw = [0, 40, 90, 180][i]; foc = tall * 1.72; cv = [0, tall * 0.6, foc, 0, tall * 0.53, 0, 36, 0]; SIM.key = 's' + i; SIM.i = 0; put(T, { yaw }, P); }
      else if (i < 20) { const f = i - 4, e = exs[Math.floor(f / 3) % exs.length], a = [0, 32, 78][f % 3]; face = { ...(EX[e] || {}), ...ue }; SIM.key = 'f' + i; SIM.i = 0; put(T, { yaw: 0 }, P); foc = fw / Math.tan(9 * DEG); const c = V(hh.x, hh.y, hh.z); cv = [c.x + Math.sin(a * DEG) * foc, c.y, c.z + Math.cos(a * DEG) * foc, c.x, c.y, c.z, 18, 0]; }
      else {      // movement: 20 a walk to the left, 21 a run, 22 a punch, 23 a spin
        const n = Math.round(u * FPS); let from = SIM.wk !== i || SIM.wi >= n ? 0 : SIM.wi + 1; SIM.wk = i; SIM.wi = n; for (let j = from; j <= n; j++) { const tt = j / FPS; SIM.key = 'm' + i; SIM.i = j; SIM.t = i + tt; if (i === 20) put(T, { x: -1 * tall * 0.5 + tt * 1.1 * tall * 0.62, yaw: 90 }, sc3(TP.walk(tt * 1.0))); else if (i === 21) put(T, { x: -tall + tt * tall * 2.6, yaw: 90 }, sc3({ ...TP.walk(tt * 2.4), hipRot: [14, 0, 0], chest: [18, 0, 0] })); else if (i === 22) put(T, { yaw: 40 }, act(tt, [[0, sc3(TP.down)], [0.3, sc3(TP.wind)], [0.45, sc3(TP.wind)], [0.54, sc3(TP.punch), 'in'], [1, sc3(TP.punch)]])); else put(T, { yaw: tt * 540 }, P); T.apply(SIM.t, {}); }
        foc = tall * 2.1; cv = [0, tall * 0.6, foc, 0, tall * 0.48, 0, 34, 0];
      }
      if (T.F) T.F.set({ ...face, ...ue }); T.apply(SIM.t, {}); T.view?.(cam); aim(cam, cv); return { post: { near: 0.05, focus: foc, blur: 0, glow: [0.3, 0.9], vig: [0.1, '#3A1E30'], scene: sc } };
    }; shots = [{ name: who, t0: 0, t1: 124, n: 1, dur: 124 }]; globalThis.WHO = T;
  }
  return { duration: line ? 4 : 124, shots, cues: [], frame };
}
