// The drawn layer (Miko look): what makes a toon render read as a drawing. Off unless an episode calls drawnLook().
//   - brush outlines (toon.js, U.uInkStyle): width wanders along the line, heavier on the shadow side;
//   - soft shading, a warm reflex in the shade, pencil hatching along the terminator (figures and props);
//   - painted set surfaces: mottle, brush streaks, grime low on walls, scuffs on floors (toon.js, uDraw.z);
//   - ink lines drawn on the surface of the models: folds on sleeves and trousers, knuckle creases and nails in close-ups.
//     They are screen-space ribbons glued to the model: a constant width in pixels, tapered ends, thinner towards the
//     silhouette and gone on the far side.
import * as THREE from 'three';
import { U, INK, toonMat } from './toon.js';

export function drawnOn(on = true) { U.uDrawOn.value = on ? 1 : 0; U.uInkStyle.value.x = on ? 1 : 0; }

// presets of the toon material in drawn mode: [hatch, soft, paint, reflex], [hatch spacing px, paint scale]
export const LOOK = {
  figure: [[0.8, 0.07, 0, 0.42], [7, 1]],
  head: [[0, 0.16, 0, 0.34], [7, 1]],
  prop: [[0.6, 0.06, 0, 0.3], [7, 1]],
  set: [[0, 0.05, 1, 0.14], [7, 0.85]],
};
const done = new WeakSet();
// give every toon material under root a preset (the first call for a material wins unless force)
export function lookOf(root, preset, { force = false, skip = null } = {}) {
  const [a, b] = LOOK[preset] || preset;
  root.traverse(o => {
    if (!o.isMesh || (skip && skip(o))) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const u = m && m.userData && m.userData.u; if (!u || !u.uDraw || (done.has(m) && !force)) continue;
      u.uDraw.value.set(...a); u.uDraw2.value.set(b[0], b[1], 0, 0); done.add(m);
    }
  });
}

// Miko's daylight look: thinner, slightly greyer ink on every outline under root, a calmer brush, soft gradient shading
const thinned = new WeakSet();
export function thinInk(root, { k = 0.7, color = '#221D28' } = {}) {
  U.uInkStyle.value.y = 0.08; U.uInkStyle.value.z = 0;      // an even pen line in charcoal (measured on Miko's frame)
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      const u = m && m.uniforms; if (!u || !u.uW || !u.uColor || thinned.has(m)) continue;
      u.uW.value.x *= k; u.uW.value.z *= k; u.uColor.value.set(color); thinned.add(m);
    }
  });
}
export function softLook() { LOOK.figure[0] = [0, 0.2, 0, 0.1]; LOOK.head[0] = [0, 0.14, 0, 0.08]; LOOK.prop[0] = [0, 0.18, 0, 0.1]; }

// ---- ink lines on a surface ---------------------------------------------------------------------------------------------
const lineCache = new Map();
// mul: the line multiplies what is under it (a soft pencil stroke on a fill: its colour is then a tint, '#A29BB5' on light skin)
// pull: the line drawn this much nearer than its surface (m), with a part that is pulled (engine/cel.js)
export function inkLineMat({ w = 0.002, min = 1, max = 3.2, color = INK, lift = 0.0012, dash = [0, 1], mul = false, pull = 0 } = {}) {
  const key = [w, min, max, color, lift, dash, mul, pull].join('|');
  if (lineCache.has(key)) return lineCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uW: { value: new THREE.Vector3(w, min, max) }, uRes: U.uRes, uColor: { value: new THREE.Color(color) }, uInkFog: U.uInkFog, uLift: { value: lift }, uDash: { value: new THREE.Vector2(...dash) }, uPull: { value: pull } },
    vertexShader: /* glsl */`
      attribute vec3 aPrev; attribute vec3 aNext; attribute vec3 aN; attribute float aSide; attribute float aTaper; attribute float aDist;
      uniform vec3 uW; uniform vec2 uRes; uniform float uLift; uniform float uPull;
      varying float vDepth; varying float vDist;
      void main() {
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        vec3 toCam = normalize( - mv.xyz );
        float face = length( aN ) > 0.5 ? dot( normalize( normalMatrix * aN ), toCam ) : 1.0;
        mv.xyz += toCam * uLift;
        vec4 c = projectionMatrix * mv;
        vec4 cp = projectionMatrix * modelViewMatrix * vec4( aPrev, 1.0 ), cn = projectionMatrix * modelViewMatrix * vec4( aNext, 1.0 );
        vec2 t = ( cn.xy / max( cn.w, 1e-4 ) - cp.xy / max( cp.w, 1e-4 ) ) * uRes;
        float l = length( t ); t = l > 1e-6 ? t / l : vec2( 1.0, 0.0 );
        float pxPerUnit = projectionMatrix[1][1] * uRes.y * 0.5 / max( c.w, 1e-4 );
        float px = clamp( uW.x * pxPerUnit, uW.y, uW.z ) * aTaper * smoothstep( 0.04, 0.32, face );
        c.xy += vec2( - t.y, t.x ) * aSide * px / uRes * c.w;
        if ( uPull != 0.0 ) { vec4 c2 = projectionMatrix * ( mv + vec4( 0.0, 0.0, uPull, 0.0 ) ); c.z = c2.z / c2.w * c.w; }
        gl_Position = c; vDepth = - mv.z; vDist = aDist;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform vec4 uInkFog; uniform vec2 uDash;
      varying float vDepth; varying float vDist;
      void main() {
        if ( uDash.x > 0.0 && fract( vDist / uDash.x ) > uDash.y ) discard;
        float f = 1.0 - exp( - uInkFog.a * uInkFog.a * vDepth * vDepth );
        gl_FragColor = vec4( mix( uColor, uInkFog.rgb, clamp( f * 1.15, 0.0, 1.0 ) ), 1.0 );
      }`,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    ...(mul ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor } : {}),
  });
  lineCache.set(key, m);
  return m;
}
// pts: Vector3[] in the parent's space, norms: surface normals (or null), taper: [start, end] share of the length that tapers
export function inkLine(pts, norms, o = {}) {
  const n = pts.length, P = [], Pp = [], Pn = [], N = [], S = [], T = [], D = [], idx = [], ta = o.taper || [0.3, 0.3];
  let len = 0; const cum = pts.map((p, i) => (i ? (len += p.distanceTo(pts[i - 1])) : 0));
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], u = len ? cum[i] / len : 0;
    const tp = Math.min(1, ta[0] ? 0.15 + 0.85 * u / ta[0] : 1, ta[1] ? 0.15 + 0.85 * (1 - u) / ta[1] : 1);
    const nn = norms ? norms[i] : null;
    for (const sd of [-1, 1]) { P.push(p.x, p.y, p.z); Pp.push(a.x, a.y, a.z); Pn.push(b.x, b.y, b.z); N.push(nn ? nn.x : 0, nn ? nn.y : 0, nn ? nn.z : 0); S.push(sd); T.push(Math.sqrt(Math.max(0, tp))); D.push(cum[i]); }
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aPrev', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('aNext', new THREE.Float32BufferAttribute(Pn, 3));
  g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aTaper', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aDist', new THREE.Float32BufferAttribute(D, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, inkLineMat(o)); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.inkLine = true; m.renderOrder = 2;
  return m;
}

// ---- lines on a limb (engine/geo.js limb: along +Y from 0 to L, cross-section x = r sx cos a, z = -r sz sin a) ---------------
function limbR(d, u) { return d.rad ? d.rad(u) : d.r0 + (d.r1 - d.r0) * u + d.bulge * Math.sin(u * Math.PI); }
export function limbPoint(d, u, a, lift = 0.0006) {
  const r = limbR(d, u) + lift; return [new THREE.Vector3(Math.cos(a) * r * d.sx, u * d.L, -Math.sin(a) * r * d.sz), new THREE.Vector3(Math.cos(a) / d.sx, 0, -Math.sin(a) / d.sz).normalize()];
}
// a stroke round the limb: from angle a0 to a1 (rad), height u0 to u1 (share of L), bowed by bow (share of L) in the middle
export function limbStroke(d, a0, a1, u0, u1, bow = 0, o = {}) {
  const pts = [], nor = [], n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n, u = u0 + (u1 - u0) * t + bow * Math.sin(t * Math.PI), [p, q] = limbPoint(d, Math.min(1, Math.max(0, u)), a0 + (a1 - a0) * t, o.lift); pts.push(p); nor.push(q); }
  return inkLine(pts, nor, o);
}
// folds of cloth on a sleeve or a trouser leg: a few strokes bunched towards the joints, seeded per limb
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export function folds(mesh, seed = 1, { w = 0.0024, min = 1.0, max = 3.6, color = '#2A1F33', n = 5 } = {}) {
  const d = mesh.geometry.userData.limb; if (!d) return null;
  const r = rnd(Math.floor(seed * 7919) % 2147483646 + 1), grp = new THREE.Group();
  const plan = [[0.86, 1], [0.78, -1], [0.92, 1], [0.14, -1], [0.22, 1], [0.6, -1], [0.45, 1]].slice(0, n);
  for (const [uc, s] of plan) {
    const a0 = r() * Math.PI * 2, span = 0.8 + r() * 0.9, du = (0.05 + r() * 0.06) * s;
    grp.add(limbStroke(d, a0, a0 + span, uc - du / 2, uc + du / 2, (r() - 0.5) * 0.05, { w, min, max, color, taper: [0.45, 0.45] }));
  }
  mesh.add(grp); return grp;
}

// ---- hands in close-up: knuckle creases, nails, the knuckles on the back of the hand --------------------------------------------
// fingers: +Y, palm +Z, so the back of a finger is a = PI/2 (z = -r)
export function handDetail(hand, { color = '#3A2430', nail = null } = {}) {
  if (hand.detail) return hand.detail;
  const all = [], OL = { w: 0.0009, min: 1.0, max: 5, color };
  const nm = nail || toonMat({ color: hand.mat.color.clone().lerp(new THREE.Color('#FFE8E2'), 0.42), rim: 0.1 });
  lookOf({ traverse: f => f({ isMesh: true, material: nm }) }, 'figure');
  const addTo = (parent, m) => { parent.add(m); all.push(m); };
  const fing = hand.fingers.map((js, k) => ({ js, l: hand.dims[k].l, r: hand.dims[k].r }));
  fing.push({ js: [null, hand.thumb[0], hand.thumb[1]], l: [0, ...hand.thumbDims.l], r: [0, ...hand.thumbDims.r], thumb: true });
  for (const f of fing) {
    const B = Math.PI / 2;
    // creases over the middle joint (base of the middle phalanx) and the last one
    const dm = { L: f.l[1], r0: f.r[1], r1: f.r[2], bulge: 0, sx: 1, sz: 1 }, dd = { L: f.l[2], r0: f.r[2], r1: f.r[3], bulge: 0, sx: 1, sz: 1 };
    if (!f.thumb) for (const [u, sp] of [[0.06, 0.62], [0.17, 0.5]]) addTo(f.js[1], limbStroke(dm, B - sp, B + sp, u, u, -0.05, { ...OL, taper: [0.5, 0.5] }));
    for (const [u, sp] of [[0.05, 0.55], [0.14, 0.42]]) addTo(f.js[2], limbStroke(dd, B - sp, B + sp, u, u, -0.04, { ...OL, taper: [0.5, 0.5] }));
    // the nail: a pale patch on the back of the last phalanx with an ink rim, the free edge towards the tip
    const u0 = f.thumb ? 0.4 : 0.42, u1 = 1.0, ah = 0.6, ny = 6, na = 8, pos = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) { const [p] = limbPoint(dd, u0 + (u1 - u0) * j / ny, B - ah + 2 * ah * i / na, 0.0004); pos.push(p.x, p.y, p.z); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; idx.push(a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1); }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ng.setIndex(idx); ng.computeVertexNormals();
    const patch = new THREE.Mesh(ng, nm); patch.renderOrder = 1; addTo(f.js[2], patch);
    const loop = [], ln = [];
    for (let i = 0; i <= 40; i++) {      // rounded rectangle in (a, u): cuticle arc at the base, straight sides, free edge
      const t = i / 40 * Math.PI * 2, ca = Math.cos(t), sa = Math.sin(t), a = B + ah * Math.sign(ca) * Math.pow(Math.abs(ca), 0.55), u = (u0 + u1) / 2 + (u1 - u0) / 2 * Math.sign(sa) * Math.pow(Math.abs(sa), 0.55);
      const [p, q] = limbPoint(dd, Math.min(u, 0.995), a, 0.0006); loop.push(p); ln.push(q);
    }
    addTo(f.js[2], inkLine(loop, ln, { ...OL, w: 0.0006, taper: [0, 0] }));
  }
  // knuckles on the back of the hand: a short cap over each finger's base
  const back = -0.017 * hand.chunky - 0.0008;
  hand.dims.forEach((dm, k) => {
    const pts = [], nor = []; for (let i = 0; i <= 10; i++) { const t = i / 10 - 0.5; pts.push(new THREE.Vector3(dm.x + t * 0.016, dm.y - 0.012 - 0.006 * Math.cos(t * Math.PI), back)); nor.push(new THREE.Vector3(0, 0, -1)); }
    addTo(hand.inner, inkLine(pts, nor, { ...OL, taper: [0.5, 0.5] }));
  });
  hand.detail = { all, show(on) { for (const m of all) m.visible = on; } };
  hand.detail.show(false);
  return hand.detail;
}

// a person from world/people.js or Theo: hatching and reflex on the body, a softer head, folds on cloth limbs, hand details
export function decorate(raw, { folds: nf = 5, seed = 1 } = {}) {
  if (raw._drawn) return raw._drawn;
  const fig = raw.fig, skin = fig.handLModel ? fig.handLModel.mat.color : null, head = fig.head;
  const under = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
  lookOf(fig.root, 'head', { skip: o => !under(o, head) });
  lookOf(fig.root, 'figure');
  let k = 0;
  fig.root.traverse(o => {
    const d = o.isMesh && o.geometry.userData.limb; if (!d || d.L < 0.15 || o.userData.inkLine) return;
    const c = o.material.color; if (skin && c && !o.material.map && c.equals(skin)) return;      // bare skin: no folds
    folds(o, seed + (k++) * 1.37, { n: nf });
  });
  for (const pts of (fig.chest.userData.collarbones || [])) fig.chest.add(inkLine(pts, pts.map(() => new THREE.Vector3(0, 0.3, 1).normalize()), { w: 0.0018, min: 0.9, max: 2.4, color: '#4A3A44' }));      // collarbones
  const hands = ['handLModel', 'handRModel'].map(n => fig[n]).filter(Boolean).map(h => handDetail(h));
  raw._drawn = { hands: on => hands.forEach(h => h.show(on)) };
  return raw._drawn;
}
