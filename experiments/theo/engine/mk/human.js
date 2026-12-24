// People of the drawn look: one skinned body (tools/human/mh.py bakes it from the CC0 MakeHuman data) with a 60-bone rig, painted
// flat (engine/mk/cel.js) and outlined by its own hull, with pen strokes bound to its surface.
//   const A = new Human(await loadHuman('theo'), { colors: { skin: '#F1C9A5', ... }, outline: { w: 0.008 } });
//   A.pose(P) (numbers: where the hips, hands and feet are) or A.clip(C, t); A.mixIn(...); A.apply() once per frame
// A pose is kept as one rotation per bone (from the rest pose, in the figure's space) and the place of the hips, so poses,
// recorded clips and mixtures of both all end in the same forward pass.
import * as THREE from 'three';
import { cel, hullMat, hull, SHADOW_LAYER, rgb } from './cel.js';
import { Strokes, inkMat, taper } from './ink.js';
import { SIM } from './soft.js';
import { clamp, lerp, DEG } from '../util.js';

const Q = THREE.Quaternion, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const AT = { float32: Float32Array, uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array };
const cache = new Map();
export async function loadHuman(name, base = 'assets/mk/') {
  if (cache.has(name)) return cache.get(name);
  const b = await (await fetch(`${base}${name}.bin`, { cache: 'no-store' })).arrayBuffer(), dv = new DataView(b), n = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o0 = 8 + n;
  const arr = ([o, len, t]) => { const A = AT[t], s = b.slice(o0 + o, o0 + o + len * A.BYTES_PER_ELEMENT); return new A(s); };
  const A = { name, spec: head.spec, bones: head.bones.map(x => ({ n: x.n, p: x.p, h: V(...x.h), t: V(...x.t) })), parts: head.parts.map(p => { const e = { name: p.name, nv: p.nv, pal: p.pal }; for (const k of ['pos', 'bi', 'bw', 'tri', 'src', 'uv', 'reg', 'cid']) if (p[k]) e[k] = arr(p[k]); return e; }), morphs: head.morphs.map(m => ({ n: m.n, i: arr(m.i), d: arr(m.d) })) };
  A.eyes = head.eyes || null; A.creases = head.creases || null; A.byName = Object.fromEntries(A.bones.map((x, i) => [x.n, i])); cache.set(name, A); return A;
}

// welded smooth normals (the vertices split at uv seams share one)
export function weldNormals(pos, tri, soften = 0) {
  const n = pos.length / 3, key = new Map(), id = new Int32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(pos[i * 3] * 5e4) + '_' + Math.round(pos[i * 3 + 1] * 5e4) + '_' + Math.round(pos[i * 3 + 2] * 5e4); let j = key.get(k); if (j === undefined) { j = m++; key.set(k, j); } id[i] = j; }
  const acc = new Float32Array(m * 3);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [tri[t], tri[t + 1], tri[t + 2]]) { const k = id[q] * 3; acc[k] += x; acc[k + 1] += y; acc[k + 2] += z; }
  }
  const nor = v => { for (let i = 0; i < v.length; i += 3) { const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1; v[i] /= l; v[i + 1] /= l; v[i + 2] /= l; } return v; };
  let N = nor(acc);
  for (let s = 0; s < soften; s++) {      // smoothed over neighbours: a painter's simple shadow instead of every dent
    const B = new Float32Array(m * 3); for (let t = 0; t < tri.length; t += 3) { const q = [id[tri[t]] * 3, id[tri[t + 1]] * 3, id[tri[t + 2]] * 3]; for (const a of q) for (const b of q) { B[a] += N[b]; B[a + 1] += N[b + 1]; B[a + 2] += N[b + 2]; } } N = nor(B);
  }
  const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = id[i] * 3; out[i * 3] = N[k]; out[i * 3 + 1] = N[k + 1]; out[i * 3 + 2] = N[k + 2]; }
  return out;
}

const _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _e = new THREE.Euler();
const basisQ = (y, z, q = new Q()) => { const Y = y.clone().normalize(), Z = z.clone().addScaledVector(Y, -z.dot(Y)); if (Z.lengthSq() < 1e-9) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize(); const X = V().crossVectors(Y, Z); return q.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); };
export const eul = (r, q = new Q()) => q.setFromEuler(_e.set(r[0] * DEG, r[1] * DEG, r[2] * DEG, 'YXZ'));
const swing = (from, to, q = new Q()) => q.setFromUnitVectors(_a.copy(from).normalize(), _b.copy(to).normalize());

// the skeleton: rest positions, lengths, and the solver
export class Rig {
  constructor(asset, k = 1) {
    this.asset = asset; this.k = k; this.names = asset.bones.map(b => b.n); this.i = asset.byName;
    this.H = asset.bones.map(b => b.h.clone().multiplyScalar(k)); this.T = asset.bones.map(b => b.t.clone().multiplyScalar(k)); this.par = asset.bones.map(b => (b.p ? asset.byName[b.p] : -1));
    this.off = this.H.map((h, i) => (this.par[i] < 0 ? h.clone() : h.clone().sub(this.H[this.par[i]])));
    this.R = this.names.map(() => new Q()); this.P = this.H.map(h => h.clone()); this.hips = this.H[0].clone(); this.sc = this.names.map(() => 1);
    this.stretch = {};
    const h = n => this.H[this.i[n]]; this.dim = { hipH: h('thL').y, stand: h('hips').y, thigh: h('thL').distanceTo(h('shL')), shin: h('shL').distanceTo(h('footL')), ankle: h('footL').y, ua: h('uaL').distanceTo(h('faL')), fa: h('faL').distanceTo(h('handL')), shoulderY: h('uaL').y, shoulderX: h('uaL').x };
    // rest frames of the hinges and hands
    this.rest = {};
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, u = h('faL' && 'fa' + S).clone().sub(h('ua' + S)), f = h('hand' + S).clone().sub(h('fa' + S)), n = V().crossVectors(u, f).normalize();
      this.rest['ua' + S] = basisQ(u, n).invert(); this.rest['fa' + S] = basisQ(f, n).invert(); this.rest['uaDir' + S] = u.clone().normalize();
      const fd = h('f31' + S).clone().sub(h('hand' + S)), sp = h('f21' + S).clone().sub(h('f51' + S)), pn = V().crossVectors(fd, sp).multiplyScalar(s).normalize();      // out of the palm: the side to which the fingers bend and on which the thumb lies
      this.rest['hand' + S] = basisQ(fd, pn).invert(); this.rest['fd' + S] = fd.normalize(); this.rest['pn' + S] = pn;
      this.rest['sp' + S] = sp.clone().addScaledVector(this.rest['fd' + S], -sp.dot(this.rest['fd' + S])).normalize();      // across the palm, towards the thumb
      const th = h('sh' + S).clone().sub(h('th' + S)), sh = h('foot' + S).clone().sub(h('sh' + S)); this.rest['th' + S] = basisQ(th, V(1, 0, 0)).invert(); this.rest['sh' + S] = basisQ(sh, V(1, 0, 0)).invert();
      for (const f5 of '12345') for (const j of '123') { const a = h(`f${f5}${j}${S}`), b = this.T[this.i[`f${f5}${j}${S}`]]; this.rest[`f${f5}${j}${S}`] = V().crossVectors(b.clone().sub(a).normalize(), pn).normalize(); }      // bends towards the palm
    }
  }
  bone(n) { return this.i[n]; }
  // forward pass: rotations + hips -> positions
  fk() { const { R, P, par, off, sc } = this; for (let i = 0; i < R.length; i++) { if (par[i] < 0) { P[i].copy(this.hips); continue; } const p = par[i]; P[i].copy(off[i]).multiplyScalar(this.stretch[this.names[i]] || 1).applyQuaternion(R[p]).add(P[p]); } return this; }
  rest0() { for (const q of this.R) q.identity(); this.hips.copy(this.H[0]); return this; }
  copyFrom(o) { this.R.forEach((q, i) => q.copy(o.R[i])); this.hips.copy(o.hips); return this; }
  mix(o, k) { this.R.forEach((q, i) => q.slerp(o.R[i], k)); this.hips.lerp(o.hips, k); return this; }
  snap() { return { R: this.R.map(q => q.clone()), hips: this.hips.clone() }; }
  set(n, q) { this.R[this.i[n]].copy(q); }

  // P: hip [x, y, z] (m, figure space; y above the floor), hipRot, spine (extra bend), chest, head: [pitch, yaw, roll] deg (chest and head: relative to the parent above), handL/R [x, y, z],
  // elbowL/R (direction the elbow points to), fingersL/R, palmL/R (directions), curlL/R (0..1 or five), footL/R (ankle), footRotL/R [pitch, yaw, roll], kneeL/R, shrugL/R (deg), toeL/R (deg)
  solve(P) {
    const { i, R, H, off } = this, set = (n, q) => R[i[n]].copy(q), k = this.k;
    const qH = eul(P.hipRot || [0, 0, 0]), qC = eul(P.chest || [0, 0, 0]);
    this.hips.set(...P.hip); set('hips', qH); set('spine', qH.clone().slerp(qC, 0.33)); set('spine1', qH.clone().slerp(qC, 0.66)); set('chest', qC);
    const qHd = qC.clone().multiply(eul(P.head || [0, 0, 0])); set('head', qHd); set('neck', qC.clone().slerp(qHd, 0.45));
    // legs first: an arm has to know where the thighs are
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1;
      const il = i['th' + S], Hj = off[il].clone().applyQuaternion(qH).add(this.hips), A = V(...(P['foot' + S] || [s * 0.1, this.dim.ankle, 0])), fr = P['footRot' + S] || [0, 0, 0];
      const kp = V(...(P['knee' + S] || [Math.sin(fr[1] * DEG) * 0.6 + s * 0.05, 0.1, 1])), K = V(), An = V(); const sl = P['stretchLeg' + S] || 1; this.stretch['sh' + S] = this.stretch['foot' + S] = sl; ik(Hj, A, this.dim.thigh * sl, this.dim.shin * sl, kp, K, An);
      const th = K.clone().sub(Hj), sh = An.clone().sub(K); let hx = V().crossVectors(th, sh); if (hx.lengthSq() < 1e-7 * this.k) hx.crossVectors(kp, th); hx.normalize(); const ref = V(1, 0, 0).applyQuaternion(qH); if (hx.dot(ref) < 0 && hx.dot(V().crossVectors(kp, th)) < 0) hx.negate();
      set('th' + S, basisQ(th, hx).multiply(this.rest['th' + S])); set('sh' + S, basisQ(sh, hx).multiply(this.rest['sh' + S]));
      const qf2 = _q2.setFromEuler(_e.set(fr[0] * DEG, fr[1] * DEG, fr[2] * DEG, 'YXZ')).clone(); set('foot' + S, qf2); set('toe' + S, qf2.clone().multiply(eul([-(P['toe' + S] ?? 0), 0, 0])));
    }
    this.fk();
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, ic = i['clav' + S], iu = i['ua' + S], tgt = _tg[S].set(...(P['hand' + S] || [s * 0.3, 0.8, 0.1]));
      // the collar bone follows a raised or reaching arm part of the way
      R[ic].copy(qC); const S0 = off[iu].clone().applyQuaternion(qC).add(V().copy(off[ic]).applyQuaternion(qC).add(this.P[i.chest]));
      const want = tgt.clone().sub(S0), wl = want.length(); want.normalize().applyQuaternion(qC.clone().invert());
      const up = clamp((want.y + 0.35) * 0.9, 0, 1) * 24 + (P['shrug' + S] || 0), fw = clamp(want.z, -0.6, 1) * clamp(wl / (this.dim.ua + this.dim.fa), 0, 1) * 16 + (P['push' + S] || 0);
      R[ic].multiply(eul([0, -s * fw, s * up]));
      this.P[ic].copy(off[ic]).applyQuaternion(qC).add(this.P[i.chest]); const Sh = off[iu].clone().applyQuaternion(R[ic]).add(this.P[ic]);
      const st = P['stretch' + S] || 1; this.stretch['ua2' + S] = this.stretch['fa' + S] = this.stretch['fa2' + S] = this.stretch['hand' + S] = st;
      const pole = V(...(P['elbow' + S] || [s * 0.35, -0.45, -1])), E = V(), Wr = V(); ik(Sh, tgt, this.dim.ua * st, this.dim.fa * st, pole, E, Wr);
      const fd = P['fingers' + S] ? V(...P['fingers' + S]) : Wr.clone().sub(E), pn = P['palm' + S] ? V(...P['palm' + S]) : V(-s, 0, 0.15);
      // a stiff cuff (a boxing glove) lets the wrist bend by a few degrees only: what lies over it would leave the forearm
      const stiff = this.stiff?.(S) || 0, cuff = () => { if (!stiff) return; const fa = Wr.clone().sub(E).normalize(), a = fd.normalize().angleTo(fa), m = stiff * DEG; if (a <= m) return; const nf = fa.applyQuaternion(new THREE.Quaternion().slerp(swing(fa, fd), m / a)); pn.applyQuaternion(swing(fd, nf)); fd.copy(nf); }; cuff();
      if (SIM.free && SIM.free(this, S, Sh, E, Wr, fd, pn, P)) ik(Sh, Wr, this.dim.ua * st, this.dim.fa * st, E.clone().sub(Sh), E, Wr);      // moved out of bodies (touch.js)
      cuff();
      const u = E.clone().sub(Sh), f = Wr.clone().sub(E), nn = V().crossVectors(u, f); if (nn.lengthSq() < 1e-9) nn.crossVectors(u, pole); nn.normalize();
      const qu = basisQ(u, nn).multiply(this.rest['ua' + S]), qf = basisQ(f, nn).multiply(this.rest['fa' + S]);
      // half of the upper arm's twist against the shoulder is taken by its first half
      const qs = swing(this.rest['uaDir' + S].clone().applyQuaternion(R[ic]), u).multiply(R[ic]); set('ua' + S, qs.clone().slerp(qu, 0.5)); set('ua2' + S, qu); set('fa' + S, qf);
      const qh = basisQ(fd, pn).multiply(this.rest['hand' + S]); set('hand' + S, qh); set('fa2' + S, twist(qf, qh, f, 0.55));
      let cu = P['curl' + S] ?? 0.2; if (stiff) cu = 1; else if (this.held && !Array.isArray(cu)) cu = this.held[S].find(q => q.on())?.curl || cu;      // round the handle that lies in this hand (gear.js hold)
      this.fingers(S, cu, P['thumb' + S], P['spread' + S] ?? 0, qh); if (SIM.free) { if (!stiff) SIM.rest(this, S, P, qh, Wr); if (S === 'L') this.fk(); }
    }
    return this.fk();
  }
  // c: 0 open .. 1 fist, or [thumb, index, middle, ring, little]; th: where the three bones of the thumb point, each [along the fingers, across the palm to the thumb's side, out of the palm]
  fingers(S, c, th = null, spread = 0, qh = this.R[this.i['hand' + S]]) {
    if (!Array.isArray(c)) c = [c, c, c, c, c]; const { i, R, rest } = this, s = S === 'L' ? 1 : -1, q = new Q(), pn = rest['pn' + S];
    // the fingers fan out at rest: they come together as they close
    const own = this.fan ||= {}, mid = rest['fd' + S], F0 = own[S] ||= [0, 0, 2, 3, 4, 5].map((f, i) => { if (i < 2) return 0; const d = this.T[i_(this, `f${f}2${S}`)].clone().sub(this.H[i_(this, `f${f}1${S}`)]); d.addScaledVector(pn, -d.dot(pn)).normalize(); return Math.atan2(V().crossVectors(mid, d).dot(pn), mid.dot(d)) / DEG; });
    const fan = [0, 0, 6, 1, -5, -12];
    // at rest the joints are bent a little already (15, 27, 33 deg from the line of the hand): the numbers stretch that out and end in a shut fist
    for (let f = 2; f <= 5; f++) {
      const v = c[f - 1], a = [lerp(-14, 74, v), lerp(-12, 80, v), lerp(-6, 50, v)]; let acc = qh.clone().multiply(q.setFromAxisAngle(pn, (s * fan[f] * spread - F0[f] * clamp(v * 1.2) * (f === 2 ? 1.5 : 0.95)) * DEG));
      for (let j = 0; j < 3; j++) { acc = acc.multiply(q.setFromAxisAngle(rest[`f${f}${j + 1}${S}`], a[j] * DEG)); R[i[`f${f}${j + 1}${S}`]].copy(acc); }
    }
    // the thumb closes last and lies across the middle joints of the first two fingers
    const t = Math.pow(clamp(c[0]), 1.5), sp = rest['sp' + S], D = th || THUMB; for (let j = 0; j < 3; j++) { const n = `f1${j + 1}${S}`, d0 = _t0.copy(this.T[i[n]]).sub(this.H[i[n]]).normalize(), d1 = V().addScaledVector(mid, D[j][0]).addScaledVector(sp, D[j][1]).addScaledVector(pn, D[j][2]).normalize(); R[i[n]].copy(qh).multiply(_t1.identity().slerp(swing(d0, d1, q), th ? 1 : t)); }
  }
}
const THUMB = [[0.44, 0.54, 0.72], [0.8, -0.29, 0.53], [0.24, -0.95, 0.12]], _t0 = V(), _t1 = new Q();
const i_ = (r, n) => r.i[n];
const _tg = { L: V(), R: V() }, _q2 = new Q();
function ik(S, T, a, b, pole, E, W) {
  const d = T.clone().sub(S), L = clamp(d.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.999); d.normalize(); W.copy(S).addScaledVector(d, L);
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize();
  E.copy(S).addScaledVector(d, x).addScaledVector(p, h);
}
// qa turned about axis by the share k of the twist that leads to qb
function twist(qa, qb, axis, k) { const d = qb.clone().multiply(qa.clone().invert()), ax = _c.copy(axis).normalize(); const p = d.x * ax.x + d.y * ax.y + d.z * ax.z, tw = new Q(ax.x * p, ax.y * p, ax.z * p, d.w); if (tw.lengthSq() < 1e-9) return qa.clone(); tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); return new Q().slerp(tw, k).multiply(qa); }

// ---- a person ------------------------------------------------------------------------------------------------------------------------------
export const EVERYBODY = [];      // all figures of the film: touch.js looks whether they pass through each other
export class Human {
  // o: k (size), mats: { part: cel() options | material }, outline: { w, min, max, color } | false, hide: [parts], soften: { part: n }
  constructor(asset, o = {}) {
    this.asset = asset; this.k = o.k ?? 1; this.rig = new Rig(asset, this.k); this.rig.human = this; this.root = new THREE.Group(); this.o = o; this.meshes = {}; this.hulls = {}; this.flex = []; this.id = EVERYBODY.push(this);
    this.bones = asset.bones.map(b => { const n = new THREE.Bone(); n.name = b.n; n.matrixAutoUpdate = false; n.matrixWorldAutoUpdate = false; return n; });
    this.skeleton = new THREE.Skeleton(this.bones, this.rig.H.map(h => new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z)));
    this.outline = o.outline === false ? null : hullMat({ w: 0.0075, min: 1.4, max: 14, color: '#14101C', ...(o.outline || {}), wattr: true, smooth: true });
    for (const p of asset.parts) {
      if ((o.hide || []).includes(p.name)) continue; const q = p.cid && (o.pal || {})[p.name] !== null ? this.coloured(p, (o.pal || {})[p.name] || p.pal) : p, mt = (o.mats || {})[p.name] || { color: q.col ? '#ffffff' : '#c0a0a0' };
      const me = this.addPart(q, q.col && !mt.isMaterial ? { ...mt, vcol: true } : mt, { soften: (o.soften || {})[p.name] ?? 0, outline: (o.outlines || {})[p.name] }); if (!q.col) continue; me.geometry.setAttribute('aCol', new THREE.BufferAttribute(q.col, 3));
      const S = new Strokes(), v = i => V(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]).multiplyScalar(this.k), b = i => ({ i: Array.from(p.bi.slice(i * 4, i * 4 + 4)), w: Array.from(p.bw.slice(i * 4, i * 4 + 4), x => x / 255) }); for (const [a, c] of q.edges) S.add([v(a), v(c)], { bone: [b(a), b(c)], color: (o.outline || {}).color || '#14101C' }); if (!S.empty) this.strokes(S, { w: 0.0022 * this.k, min: 0.7, max: 8, fade: 0.8 });
    }
  }
  // 0 on the body, 1 on hands and fingers, in between over the wrist: seen from near a hand gets a thinner outline than the figure (HVS in cel.js).  P: rest positions, bi / bw: bones and shares (of 255)
  handInk(P, bi, bw) {
    const n = P.length / 3, Hd = new Float32Array(n), R = this.rig, side = R.names.map(b => /^(hand|fa|f\d\d)/.test(b) ? (b.endsWith('L') ? 1 : 2) : 0), p = V(), W = ['L', 'R'].map(S => { const w = R.H[R.i['hand' + S]]; return { w, d: w.clone().sub(R.H[R.i['fa' + S]]).normalize() }; });
    for (let v = 0; v < n; v++) { const s = [0, 0, 0]; for (let j = 0; j < 4; j++) s[side[bi[v * 4 + j]]] += bw[v * 4 + j]; const q = s[1] > 128 ? 0 : s[2] > 128 ? 1 : -1; if (q < 0) continue; const x = clamp((p.fromArray(P, v * 3).sub(W[q].w).dot(W[q].d) + 0.07 * this.k) / (0.08 * this.k)); Hd[v] = x * x * (3 - 2 * x); }
    return Hd;
  }
  geometry(p, { soften = 0, pos = null, tri = null } = {}) {
    const g = new THREE.BufferGeometry(), P = pos || Float32Array.from(p.pos, x => x * this.k), T = tri || p.tri; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const N = weldNormals(P, T);
    g.setAttribute('aSN', new THREE.BufferAttribute(N, 3)); g.setAttribute('normal', new THREE.BufferAttribute(soften ? weldNormals(P, T, soften) : N, 3)); if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); else g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.nv * 2), 2));
    g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(p.nv).fill(1), 1)); g.setAttribute('aHd', new THREE.BufferAttribute(this.handInk(P, p.bi, p.bw), 1)); g.setAttribute('aR', new THREE.BufferAttribute(Float32Array.from(P), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(p.nv * 2), 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(p.bi, 4)); g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(p.bw, 4, true)); g.setIndex(new THREE.BufferAttribute(T, 1)); return g;
  }
  // a garment in flat colours: a vertex on the border of two colours is there twice; the borders come back as strokes
  coloured(p, pal) {
    const T = p.tri, key = new Map(), out = [], tri = new Uint32Array(T.length), nt = T.length / 3, P = p.pos, at = v => Math.round(P[v * 3] * 2e4) + '_' + Math.round(P[v * 3 + 1] * 2e4) + '_' + Math.round(P[v * 3 + 2] * 2e4), E = new Map();
    for (let t = 0; t < nt; t++) for (let q = 0; q < 3; q++) { const v = T[t * 3 + q], c = p.cid[t], k = v * 16 + c; let j = key.get(k); if (j === undefined) { j = out.length; key.set(k, j); out.push([v, c]); } tri[t * 3 + q] = j; const a = at(v), b = at(T[t * 3 + (q + 1) % 3]), e = a < b ? a + b : b + a, x = E.get(e); if (x) x.c.push(c); else E.set(e, { a: v, b: T[t * 3 + (q + 1) % 3], c: [c] }); }
    const n = out.length, r = { name: p.name, nv: n, pos: new Float32Array(n * 3), bi: new Uint8Array(n * 4), bw: new Uint8Array(n * 4), uv: new Float32Array(n * 2), tri, col: new Float32Array(n * 3) }; const C = pal.map(c => rgb(c));
    out.forEach(([v, c], i) => { for (let k = 0; k < 3; k++) r.pos[i * 3 + k] = P[v * 3 + k]; for (let k = 0; k < 4; k++) { r.bi[i * 4 + k] = p.bi[v * 4 + k]; r.bw[i * 4 + k] = p.bw[v * 4 + k]; } const q = C[c % C.length]; r.col[i * 3] = q.x; r.col[i * 3 + 1] = q.y; r.col[i * 3 + 2] = q.z; });
    r.edges = [...E.values()].filter(e => e.c.length === 2 && e.c[0] !== e.c[1] && C[e.c[0] % C.length].distanceTo(C[e.c[1] % C.length]) > 0.02).map(e => [e.a, e.b]); return r;
  }
  addPart(p, mat, { soften = 0, outline, geo = null, name = p.name, shadow = true } = {}) {
    const g = geo || this.geometry(p, { soften }), m = mat.isMaterial ? mat : cel(mat), me = new THREE.SkinnedMesh(g, m); me.bind(this.skeleton, new THREE.Matrix4()); me.frustumCulled = false; if (shadow) me.layers.enable(SHADOW_LAYER);
    this.root.add(me); this.meshes[name] = me; g.userData.mat = m; if (this.outline && outline !== false) this.hulls[name] = hull(me, { mat: outline && outline.isMaterial ? outline : outline ? hullMat({ w: 0.0075, min: 1.4, max: 14, color: '#14101C', ...(this.o.outline || {}), ...outline, smooth: true, wattr: true }) : this.outline }); return me;
  }
  strokes(S, o = {}) { const g = S.geometry(), m = new THREE.SkinnedMesh(g, o.mat || inkMat(o)); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = 2; this.root.add(m); return m; }
  // a rigid thing on a bone (a head, a prop): group in the bone's rest frame (origin at the bone's head, axes of the figure)
  attach(name, obj) { const i = this.rig.i[name], g = new THREE.Group(); g.matrixAutoUpdate = false; g.add(obj); this.root.add(g); this.flex.push([i, g]); if (this.posed) { g.matrix.compose(this.rig.P[i], this.rig.R[i], V(1, 1, 1)); g.matrixWorldNeedsUpdate = true; g.updateWorldMatrix(true, true); } return g; }      // (made in the middle of a film: at its place at once)
  morph(w) {      // { name: weight }: expression targets on the skin
    const me = this.meshes.skin; if (!me) return; const key = JSON.stringify(w); if (key === this._mk) return; this._mk = key; const p = this.asset.parts.find(x => x.name === 'skin'), P = me.geometry.attributes.position.array, k = this.k;
    for (let i = 0; i < P.length; i++) P[i] = p.pos[i] * k; this.thin?.(P);      // thin: slim() in wear.js
    for (const m of this.asset.morphs) { const v = w[m.n] || 0; if (!v) continue; for (let j = 0; j < m.i.length; j++) { const q = m.i[j] * 3; P[q] += m.d[j * 3] * v * k; P[q + 1] += m.d[j * 3 + 1] * v * k; P[q + 2] += m.d[j * 3 + 2] * v * k; } }
    if (this.face && this.face.cav) this.face.squeeze(P);
    if (this.face && this.face.lidE) this.face.lids(P);
    me.geometry.attributes.position.needsUpdate = true; for (const l of this.layers || []) if (l.part === 'skin') l.follow();
  }
  pose(P) { this.rig.solve(P); return this; }
  apply() {
    this.root.updateMatrixWorld(true); const W = this.root.matrixWorld, { P, R } = this.rig, one = V(1, 1, 1);
    for (let i = 0; i < this.bones.length; i++) { const s = this.rig.sc[i]; _m.compose(P[i], R[i], s === 1 ? one : V(s, s, s)); this.bones[i].matrixWorld.multiplyMatrices(W, _m); }
    this.posed = true; for (const [i, g] of this.flex) { g.matrix.compose(P[i], R[i], one); g.updateMatrixWorld(true); }
    this.on = SIM.tick; this.skeleton.update(); if (!SIM.frozen && !SIM.bare) for (const c of this.soft || []) c.update(); return this;      // cloth and hair (engine/mk/soft.js) take their next step
  }
  at(n, out = V()) { return out.copy(this.rig.P[this.rig.i[n]]).applyMatrix4(this.root.matrixWorld); }      // a joint in the world
}
