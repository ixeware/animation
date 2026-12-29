// Veins that shine: jagged green cracks on the skin, thick where they start and sharp at the tip, that bend with the body and spread from the heart.
//   const G = makeVeins(T, { part: 'arms', surf, roads, seed, size });      once, when the body is dressed (T.h is a Human; Theo gets them by makeTheo({ wear: 'tank' }))
//   G.set({ grow: 0..1, k: 0..1.4, wave: -1 | 0..1 })                       grow: how far they have come from the heart; k: how strongly they shine; wave: a wave of light on its way out (0 heart .. 1 finger tips)
//   from: 0..1 | [left arm, right arm]: they begin only here, so that they come up from the fingers (0.9 wrist, 0.62 elbow, 0.3 shoulder, 0 the heart)
//   roads: [{ pts: [place, ...], w: width (m), d: metres from the heart where it starts, twigs: how many branches, tip: 0 blunt .. 1 long and sharp }]
//   place: ['fa', 'L', t, deg] round a limb (0 back, 90 body side, 180 front, 270 outside), ['f' | 'b', x, y] front or back of the trunk (m / k), ['hand', 'L', u, v] back of the hand (u: 0 wrist .. 1 knuckles, v: -1 thumb .. 1 little finger)
// The light round them is drawn by the light pass of stage.js (emit() in cel.js); a shot asks for it with aura: [close, wide].
import * as THREE from 'three';
import { emit, rgb } from './cel.js';
import { Layer } from './skin.js';
import { limb } from './body.js';
import { lerp, clamp, smooth, srand } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), g3 = c => `vec3( ${rgb(c).toArray().map(x => x.toFixed(4)).join(', ')} )`;
export const RAD = { core: '#EDFF9E', mid: '#BEF666', body: '#90E523', edge: '#5BD51C', out: '#19B404', light: '#8CF02A' };

export function makeVeins(T, { part = 'arms', surf, roads, seed = 7, size = 1, step = 0.0062, colors = {} } = {}) {
  const A = T.h, k = A.k ?? T.k ?? 1, S = surf, r = srand(seed), C = { ...RAD, ...colors }, rig = A.rig, H = n => rig.H[rig.i[n]], runs = [];
  const place = q => { if (q.p) return q; if (q[0] === 'f') return S.front(q[1] * k, q[2] * k); if (q[0] === 'b') return S.back(q[1] * k, q[2] * k);
    if (q[0] === 'hand') { const s = q[1], w = H('hand' + s), a = H('f21' + s), b = H('f51' + s), m = V().lerpVectors(a, b, (q[3] + 1) / 2), p = w.clone().lerp(m, q[2]).addScaledVector(rig.rest['pn' + s], -0.05 * k); return S.near(p, 0.09 * k); }
    return limb(S, A, q[0] + q[1], q[2], q[3], 0.24); };
  // a jagged way over the skin through the given places: straight pieces of uneven length with corners thrown to the left and to the right in turn
  const way = (P, jag) => {
    const dense = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(2, Math.ceil(a.p.distanceTo(b.p) / (0.012 * k))); for (let j = 1; j <= n; j++) { const u = j / n, p = a.p.clone().lerp(b.p, u), h = j === n ? b : S.near(p.addScaledVector(a.n.clone().lerp(b.n, u).normalize(), 0.004 * k), 0.09 * k); if (h) dense.push(h); } }
    const L = [0]; for (let i = 1; i < dense.length; i++) L.push(L[i - 1] + dense[i].p.distanceTo(dense[i - 1].p)); const len = L[L.length - 1], at = s => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const u = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1)), p = dense[i - 1].p.clone().lerp(dense[i].p, u), n = dense[i - 1].n.clone().lerp(dense[i].n, u).normalize(), t = dense[i].p.clone().sub(dense[i - 1].p).normalize(); return { p, n, t }; };
    const kn = [{ s: 0, o: 0 }]; let s = 0, sg = r() < 0.5 ? -1 : 1; while (s < len) { s += lerp(0.02, 0.042, r()) * k * size; if (s >= len) break; kn.push({ s, o: sg * lerp(0.35, 1, r()) * jag * k }); sg = -sg; } kn.push({ s: len, o: 0 });
    const out = []; for (let i = 1; i < kn.length; i++) { const a = kn[i - 1], b = kn[i], n = Math.max(1, Math.round((b.s - a.s) / (step * k))); for (let j = i === 1 ? 0 : 1; j <= n; j++) { const u = j / n, q = at(lerp(a.s, b.s, u)), sd = V().crossVectors(q.n, q.t).normalize(); q.p.addScaledVector(sd, lerp(a.o, b.o, u)); const h = S.near(q.p.addScaledVector(q.n, 0.003 * k), 0.06 * k); if (h) out.push({ h, s: lerp(a.s, b.s, u), node: j === 0 || j === n ? 1 : 1 - Math.sin(Math.PI * u) * 0.42 }); } } return { out, len };
  };
  const add = (P, { w = 0.014, d = 0, twigs = 2, tip = 0.5, jag = 0.0075, deep = 0, side = 0 }) => {
    P = P.map(place).filter(Boolean); if (P.length < 2) return; const { out, len } = way(P, jag * size), n = out.length; if (n < 4) return; runs.push({ out, len, w: w * k * size, d, tip, side });
    for (let t = 0; t < twigs; t++) { const i = Math.round(lerp(0.12, 0.86, (t + 0.25 + 0.5 * r()) / twigs) * (n - 1)), a = out[i], b = out[Math.min(n - 1, i + 2)], tg = b.h.p.clone().sub(a.h.p).normalize(), sd = V().crossVectors(a.h.n, tg).normalize(), g = ((t + Math.round(r() * 0.6)) % 2 ? 1 : -1) * lerp(0.5, 1.0, r()), l = lerp(0.045, 0.1, r()) * k * size * (deep ? 0.6 : 1), Q = [a.h]; let dir = tg.clone().multiplyScalar(Math.cos(g)).addScaledVector(sd, Math.sin(g)).normalize(), p = a.h.p.clone();
      for (let j = 0; j < 5; j++) { p.addScaledVector(dir, l / 5); const h = S.near(p, 0.05 * k); if (!h) break; dir.addScaledVector(h.n, -dir.dot(h.n)).normalize(); p.copy(h.p); Q.push(h); } if (Q.length > 3) add(Q, { w: w * lerp(0.62, 0.8, r()), d: d + a.s, twigs: deep ? 0 : r() < 0.4 ? 1 : 0, tip: 0.8, jag: jag * 0.8, deep: deep + 1 }); }
  };
  for (const q of roads) add(q.pts, q);
  const far = Math.max(...runs.map(q => q.d + q.len)), L = new Layer(A, part, { surf: S, cel: { color: C.body, shade: C.body, vcol: false, flat: true, glow: 1, bias: -4, dye: `float a = abs( F.x ), t = clamp( ( uVein.x - F.y ) / 0.09, 0.0, 1.0 ); if ( t <= 0.0 || a > 0.12 + 0.88 * t ) discard; a /= 0.12 + 0.88 * t; float fr = R.x > 0.0 ? uFrom.x : uFrom.y; if ( fr > 0.0 ) { float q = 0.12 + 0.88 * clamp( ( F.y - fr ) / 0.07, 0.0, 1.0 ); if ( F.y < fr || a > q ) discard; a /= q; } float hot = clamp( uVein.z, 0.0, 1.0 ), wv = uVein.y < - 0.5 ? 0.0 : exp( - pow( ( F.y - uVein.y ) / 0.075, 2.0 ) );
      vec3 c = mix( ${g3(C.mid)}, ${g3(C.core)}, 1.0 - stepAA( 0.2 + 0.5 * wv, a, 0.0 ) ); c = mix( c, ${g3(C.body)}, stepAA( 0.46 + 0.4 * wv, a, 0.0 ) ); c = mix( c, ${g3(C.edge)}, stepAA( 0.8 + 0.18 * wv, a, 0.0 ) ); vec3 cold = mix( vec3( 0.42, 0.62, 0.34 ), vec3( 0.55, 0.72, 0.42 ), 1.0 - stepAA( 0.46, a, 0.0 ) ); base = mix( cold, c, hot ); base = mix( base, vec3( 0.97, 1.0, 0.86 ), wv * 0.8 );` } });
  for (const q of runs) { const { out, len, w, d, tip } = q, n = out.length, rows = [[], [], []], f = [[], [], []]; for (let i = 0; i < n; i++) { const a = out[Math.max(0, i - 1)].h, b = out[Math.min(n - 1, i + 1)].h, h = out[i].h, t = b.p.clone().sub(a.p).normalize(), sd = V().crossVectors(h.n, t).normalize(), u = out[i].s / len, e = Math.min(1, (1 - u) / (0.16 + 0.5 * tip)), hw = 0.5 * w * out[i].node * Math.pow(Math.max(0.02, e), 0.8) * (u < 0.05 ? lerp(0.55, 1, u / 0.05) : 1), y = (d + out[i].s) / far; const l = S.near(h.p.clone().addScaledVector(sd, -hw), 0.05 * k) || h, g = S.near(h.p.clone().addScaledVector(sd, hw), 0.05 * k) || h; rows[0].push(l); rows[1].push(h); rows[2].push(g); f[0].push([-1, y]); f[1].push([0, y]); f[2].push([1, y]); } L.patch(rows, { lift: 0.0011 * k, field: f }); }
  L.done({ flat: true, shadow: 0 }); const m = L.fill.material; m.uniforms.uVein = { value: new THREE.Vector4(1.2, -1, 1, 0) }; m.uniforms.uFrom = { value: new THREE.Vector2(0, 0) }; m.fragmentShader = 'uniform vec4 uVein; uniform vec2 uFrom;\n' + m.fragmentShader; L.fill.renderOrder = 4; emit(L.fill, { k: 0.6, color: C.light });
  const G = { layer: L, mesh: L.fill, far, runs: runs.length, set({ grow = 1, k: q = 1, wave = -1, from = 0 } = {}) { m.uniforms.uVein.value.set(grow * 1.12, wave, q, 0); if (Array.isArray(from)) m.uniforms.uFrom.value.set(...from); else m.uniforms.uFrom.value.set(from, from); L.fill.visible = grow > 0.005 && Math.min(m.uniforms.uFrom.value.x, m.uniforms.uFrom.value.y) < 1; L.fill.userData.emit.value.w = clamp(0.6 * q + (wave >= 0 ? 0.4 : 0), 0, 1); return G; } }; return G;
}

// the roads of Theo's radiation at 90 %: from the heart up the neck, over the chest, down both arms to the knuckles, down the back
export const ROADS = T => {
  const y = T.y, k = T.k, sx = T.J('uaL').x / k, cl = y.cl / k, pc = cl - 0.13, L = [];
  L.push({ pts: [['f', 0.32 * sx, pc + 0.02], ['f', 0.3 * sx, cl - 0.05], ['f', 0.42 * sx, cl + 0.0]], w: 0.0198, d: 0, twigs: 1, tip: 0.2 });
  L.push({ pts: [['f', 0.3 * sx, pc + 0.03], ['f', -0.05 * sx, cl - 0.07], ['f', -0.42 * sx, cl - 0.035], ['f', -0.62 * sx, cl - 0.075]], w: 0.0158, d: 0.02, twigs: 1, tip: 0.7 });
  for (const s of [1, -1]) L.push({ pts: [['f', s * 0.2 * sx, cl - 0.01], ['f', s * 0.2 * sx, cl + 0.03], ['f', s * 0.22 * sx, cl + 0.075], ['f', s * 0.27 * sx, cl + 0.12]], w: 0.0198, d: 0.16, twigs: 1, tip: 0.9 }, { pts: [['f', s * 0.36 * sx, cl + 0.0], ['f', s * 0.33 * sx, cl + 0.045], ['f', s * 0.36 * sx, cl + 0.09]], w: 0.0158, d: 0.18, twigs: 0, tip: 0.9 },
    { pts: [['b', s * 0.12 * sx, cl + 0.05], ['b', s * 0.16 * sx, cl - 0.05], ['b', s * 0.1 * sx, cl - 0.17], ['b', s * 0.16 * sx, cl - 0.3], ['b', s * 0.1 * sx, cl - 0.42]], w: 0.0198, d: 0.12, twigs: 3, tip: 0.5 }, { pts: [['b', s * 0.15 * sx, cl - 0.04], ['b', s * 0.5 * sx, cl - 0.07], ['b', s * 0.8 * sx, cl - 0.03]], w: 0.0172, d: 0.2, twigs: 1, tip: 0.6 });
  for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1;
    L.push({ pts: [['f', s * 0.42 * sx, cl + 0.005], ['f', s * 0.75 * sx, cl + 0.0], ['ua', S, 0.12, 206], ['ua', S, 0.34, 222], ['ua', S, 0.52, 214]], w: 0.0211, d: 0.18, twigs: 2, tip: 0.6 });
    L.push({ pts: [['ua', S, 0.02, 250], ['ua', S, 0.2, 262], ['ua', S, 0.45, 280], ['ua', S, 0.7, 262], ['ua', S, 0.95, 246], ['fa', S, 0.14, 236], ['fa', S, 0.38, 224], ['fa', S, 0.62, 232], ['fa', S, 0.9, 214]], w: 0.0211, d: 0.32, twigs: 4, tip: 0.25 });
    L.push({ pts: [['ua', S, 0.72, 168], ['ua', S, 0.92, 158], ['fa', S, 0.1, 168], ['fa', S, 0.3, 156], ['fa', S, 0.5, 172], ['fa', S, 0.74, 160], ['fa', S, 0.94, 172]], w: 0.0238, d: 0.5, twigs: 4, tip: 0.35 });
    L.push({ pts: [['ua', S, 0.75, 20], ['fa', S, 0.08, 30], ['fa', S, 0.3, 14], ['fa', S, 0.55, 34], ['fa', S, 0.85, 20]], w: 0.0185, d: 0.55, twigs: 3, tip: 0.5 });
    L.push({ pts: [['fa', S, 0.9, 260], ['hand', S, 0.1, -0.1], ['hand', S, 0.5, -0.35], ['hand', S, 0.9, -0.3]], w: 0.0158, d: 0.95, twigs: 1, tip: 0.6 }, { pts: [['hand', S, 0.12, 0.2], ['hand', S, 0.5, 0.45], ['hand', S, 0.88, 0.6]], w: 0.0132, d: 1.0, twigs: 1, tip: 0.7 }); }
  return L;
};
