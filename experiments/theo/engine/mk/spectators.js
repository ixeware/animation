// The people in the stands of the arena, thousands of them. Those the camera comes close to are real: whole models with a face (crowd.js), each frozen in what
// it does, put on its seat. All the others are pictures of the same people (assets/mk/crowd_*.webp, see crowdpics.js), one quad each, drawn from the side the camera
// sees, with the light of the scene on them, always smaller on the screen than they were drawn, blended from back to front with a soft edge.
//   const P = await makeSpectators(seats);  scene.userData.cull = P.cull;      seats: { x, y, z, sec, dim }; the middle of the ring is the origin
//   P.set({ t, feel: 'hum', feel2: 'shock', mix: 0..1, sway, bob, wave, hole: [x, y, z, r] })      mix: how many of them have gone over to feel2; hole: nobody sits there
// Who is a model, and from which side a picture shows its person, is settled once for a whole shot, so that nobody changes under the eyes of the viewer:
// the reel shows P.look the camera of the shot at a few moments (SIM.ahead).
import * as THREE from 'three';
import { LIGHT, MODE, rgb, cel, hullMat, SHADOW_LAYER } from './cel.js';
import { inkMat } from './ink.js';
import { WARP, WARP_GLSL } from './warp.js';
import { loadHuman } from './human.js';
import { extraOf, freeze } from './crowd.js';
import { COLS, FEELS, act, back } from './looks.js';
import { VIEWS, PX } from './crowdpics.js';
import { SIM } from './soft.js';
import { srand } from '../util.js';

const NEAR = 125, MOST = 240, TOP = 40;      // from so many pixels for a metre on a person is a model, and not more of them than this; from so many degrees above the picture from above is taken
const VS = /* glsl */`attribute vec4 aAt; attribute vec4 aBox; attribute vec4 aPin; attribute vec4 aTint; uniform vec2 uSize; uniform vec3 uKey; varying vec2 vU; varying float vD; varying vec3 vT; varying vec3 vL; varying vec2 vF; ${WARP_GLSL}
  // aAt: place, how far the head sways (m); aBox: the picture (x, y, w, h); aPin: the feet in it, metres for a pixel, 1: seen from above; aTint: colour, w: -1 mirrored, 2 or -2 under a roof
  void main() {
    vec3 c = aAt.xyz, up0 = vec3( 0.0, 1.0, 0.0 );
    #ifdef WARP
      warp( c, up0 );
    #endif
    float fl = sign( aTint.w ), top = step( 0.5, aPin.w ); vec3 d = normalize( cameraPosition - c - up0 * 0.7 ), side = normalize( cross( up0, d ) ), fw = cross( side, up0 ), up = mix( up0, cross( d, side ), top );
    vec2 q = uv * aBox.zw - aPin.xy; vec3 p = c + side * ( q.x * aPin.z * fl + aAt.w * uv.y * uv.y ) + up * q.y * aPin.z;
    vU = vec2( ( aBox.x + uv.x * aBox.z ) / uSize.x, 1.0 - ( aBox.y + ( 1.0 - uv.y ) * aBox.w ) / uSize.y ); vT = aTint.rgb; vF = vec2( fl, step( 1.5, abs( aTint.w ) ) );
    vec3 z1 = mix( fw, fw * 0.5 + up0 * 0.866, top ), y1 = mix( up0, up0 * 0.5 - fw * 0.866, top ); vL = vec3( dot( uKey, side ) * fl, dot( uKey, y1 ), dot( uKey, z1 ) );      // the light as the picture sees it
    vec4 mv = viewMatrix * vec4( p, 1.0 ); vD = -mv.z; gl_Position = projectionMatrix * mv; if ( top > 0.5 ) { vec4 n = projectionMatrix * viewMatrix * vec4( p + d * 0.95, 1.0 ); gl_Position.z = n.z / n.w * gl_Position.w; }      // from above: the head would lie inside the step behind
  }`;
const FS = /* glsl */`uniform sampler2D tC; uniform sampler2D tN; uniform vec2 uSize; uniform vec3 uFogCol; uniform vec4 uFogD; uniform vec3 uTint; uniform vec3 uLitTint; uniform vec3 uShadeTint; varying vec2 vU; varying float vD; varying vec3 vT; varying vec3 vL; varying vec2 vF; ${MODE}
  void main() { vec4 c = texture2D( tC, vU, -0.5 ); if ( c.a < 0.012 ) discard; vec3 o = c.rgb / c.a * vT * uTint, q = texture2D( tN, vU, -0.5 ).xyz; vec2 n = q.xy * 2.0 - 1.0; float l = dot( vec3( n, sqrt( max( 0.0, 1.0 - dot( n, n ) ) ) ), vL ), w = max( fwidth( l ) * 0.75, 0.03 );
    float lit = smoothstep( 0.08 - w, 0.08 + w, l ) * smoothstep( 0.3, 0.7, q.z ) * ( 1.0 - vF.y ); vec3 e = mix( o * mix( uShadeTint, vec3( 0.624, 0.561, 0.769 ), 0.75 ), o * uLitTint, lit );
    e = mix( e, uFogCol, clamp( ( vD - uFogD.x ) / uFogD.y, 0.0, 1.0 ) * uFogD.z ); float s = clamp( fwidth( vU.y ) * uSize.y, 0.25, 1.0 );      // shown larger than drawn: the edge stays as sharp
    gl_FragColor = vec4( manga( e, o, lit ), clamp( ( c.a - 0.5 ) / s + 0.5, 0.0, 1.0 ) ); }`;
let pics = null; const file = n => new URL('../../assets/mk/' + n, import.meta.url).href, load = (n, pre) => new Promise((ok, no) => new THREE.TextureLoader().load(file(n), t => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = pre; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = pre ? 4 : 1; t.needsUpdate = true; ok(t); }, undefined, no));
export const pictures = () => (pics ||= Promise.all([load('crowd_c.webp', true), load('crowd_n.webp', false), fetch(file('crowd.json')).then(r => r.json())]));

export async function makeSpectators(seats, { seed = 1 } = {}) {
  const [tC, tN, book] = await pictures(), n = seats.length, r = srand(seed), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), W = new Float32Array(n * 4), Q = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  // never the same body, nor the same clothes, side by side. A: place, turn outwards; W: who, chance, tint, size; Q: sector, under the roof
  const last = [-1, -1, -1]; seats.forEach((s, i) => { let c = Math.floor(r() * COLS.length); for (let k = 0; k < 12 && (c % 10 === last[0] % 10 || c % 10 === last[1] % 10 || c === last[2]); k++) c = Math.floor(r() * COLS.length); last.pop(); last.unshift(c); A.set([s.x, s.y, s.z, Math.atan2(s.x, s.z)], i * 4); W.set([c, r(), r(), 0.92 + 0.16 * r()], i * 4); Q.set([s.sec ?? 0, s.dim ?? 0], i * 2); });
  const at = {}; for (const k of ['aAt', 'aBox', 'aPin', 'aTint']) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); } g.instanceCount = 0;
  const u = { ...LIGHT, tC: { value: tC }, tN: { value: tN }, uSize: { value: new THREE.Vector2(book.w, book.h) }, uTint: { value: rgb('#ffffff') } }, st = { t: 0, f: 0, f2: 0, mix: 0, sway: 0, bob: 0, wave: 0, lids: new Array(12).fill(1) };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, side: THREE.DoubleSide, transparent: true })); m.frustumCulled = false; m.renderOrder = -2; const G = new THREE.Group(); G.add(m); const id = f => (typeof f === 'number' ? f : Math.max(0, FEELS.indexOf(f))), hole = new THREE.Vector4(0, 0, 0, 0);

  // ---- the models ------------------------------------------------------------------------------------------------------------------------------------------
  const body = {}; await Promise.all(COLS.slice(0, 10).map(async k => { body[k] = await loadHuman(k); }));
  const fill = cel({ color: '#ffffff', vcol: true, vown: true, side: THREE.DoubleSide, at: 0.08 }), hm = hullMat({ w: 0.001, min: 0.3, max: 2.6, color: '#20121A', smooth: true, wattr: true }), im = inkMat({ w: 0.001, min: 0.55, max: 40, fade: 1 }), people = [], lib = new Map(), white = new THREE.Color(1, 1, 1);
  const near = { on: new Uint8Array(n), list: [], px: new Float32Array(n), side: new Float32Array(n * 4), view: new Int8Array(n), known: false };
  const meshes = (geo, cap) => { const a = new THREE.InstancedMesh(geo.fill, fill, cap), h = new THREE.InstancedMesh(geo.fill, hm, cap), l = new THREE.InstancedMesh(geo.ink, im, cap); a.setColorAt(0, white); a.layers.enable(SHADOW_LAYER); l.renderOrder = 2; h.instanceMatrix = l.instanceMatrix = a.instanceMatrix; const all = [a, h, l]; for (const o of all) { o.frustumCulled = false; o.count = 0; G.add(o); } return { geo, cap, a, all, n: 0 }; };
  const model = (i, row) => { const key = i * 8 + row; let q = lib.get(key); if (!q) { const nm = COLS[i], e = people[i] ||= extraOf(body[/^c\d+/.exec(nm)[0]], nm); act(e, i, row).apply(); q = meshes(freeze(e.h), 12); lib.set(key, q); } return q; };
  const grow = q => { for (const o of q.all) G.remove(o); const k = meshes(q.geo, q.cap * 2); k.a.instanceMatrix.array.set(q.a.instanceMatrix.array); k.a.instanceColor.array.set(q.a.instanceColor.array); q.a.dispose(); Object.assign(q, { cap: k.cap, a: k.a, all: k.all }); };
  // materials that will be bent with the stands have to be found in the group before the first model is there
  { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); for (const x of [fill, hm, im]) { const o = new THREE.InstancedMesh(e, x, 1); o.count = 0; o.visible = false; G.add(o); } }

  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.15), E = new THREE.Object3D(), z = new Float32Array(n), idx = new Uint32Array(n), bent = () => WARP.uBwA.value.x > 0 || WARP.uBwB.value.z !== 0 || WARP.uBwC.value.y !== 0; E.rotation.order = 'YXZ';
  const shown = sc => { for (let q = G; q; q = q.parent) { if (!q.visible) return false; if (q === sc) return true; } return false; }, gone = i => hole.w > 0 && Math.hypot(A[i * 4] - hole.x, A[i * 4 + 1] - hole.y, A[i * 4 + 2] - hole.z) < hole.w, fract = x => x - Math.floor(x);
  // from where the camera sees seat i: how much from the front, from the person's left, degrees above
  const from = (i, c) => { const x = c.x - A[i * 4], y = c.y - A[i * 4 + 1] - 0.7, w = c.z - A[i * 4 + 2], a = A[i * 4 + 3], h = Math.hypot(x, w) || 1e-6; return [(-x * Math.sin(a) - w * Math.cos(a)) / h, (-x * Math.cos(a) + w * Math.sin(a)) / h, Math.atan2(y, h) * 57.29578]; };
  // -> the number of the picture + 1, negative: mirrored
  const viewOf = (i, f, l, el) => { const a = Math.abs(Math.atan2(l, f)) * 57.29578, v = el > TOP ? 5 + Math.round(a / 90) : Math.round(a / 45), mid = VIEWS[v][0] % 180 === 0; return (v + 1) * ((mid ? W[i * 4 + 1] > 0.5 : l < 0) ? -1 : 1); };
  const rowOf = i => (st.mix > 0.0001 && W[i * 4 + 1] <= st.mix * 1.001 ? st.f2 : st.f), lift = i => st.bob * Math.abs(Math.sin(st.t * 9 + W[i * 4 + 1] * 40)) + st.wave * Math.max(0, Math.sin(st.t * 5 - A[i * 4 + 3] * 3)), hue = (i, k) => 0.91 + 0.13 * fract(W[i * 4 + 2] * 7.1) + 0.03 * fract(W[i * 4 + 2] * k), roof = i => st.lids[Q[i * 2]] * Q[i * 2 + 1];
  const P = { group: G, mesh: m, n, near, lib, book, seat: i => [A[i * 4], A[i * 4 + 1], A[i * 4 + 2]], name: i => COLS[W[i * 4]] + ' ' + FEELS[rowOf(i)],
    set({ t: time = 0, feel = 'calm', feel2 = null, mix = 0, sway = 0, bob = 0, wave = 0, tint = '#ffffff', lids = null, hole: ho = null } = {}) { hole.set(...(ho || [0, 0, 0, 0])); if (lids) st.lids = lids; Object.assign(st, { t: time, f: id(feel), f2: id(feel2 ?? feel), mix, sway: sway * 0.16, bob, wave }); rgb(tint, u.uTint.value); },
    // ---- who is close: begin(), look(camera, scene) at a few moments of the shot, done()
    begin() { near.px.fill(0); near.side.fill(0); near.known = false; },
    look(cam, sc) { if (!shown(sc)) return; near.known = true; cam.updateMatrixWorld(true); const ty = Math.tan(cam.fov * Math.PI / 360), fy = 540 / ty, e = cam.matrixWorldInverse.elements, tx = ty * 16 / 9, all = bent(); for (let i = 0; i < n; i++) { const X = A[i * 4], Y = A[i * 4 + 1] + 0.7, Z = A[i * 4 + 2], d = -(e[2] * X + e[6] * Y + e[10] * Z + e[14]); if (d < 0.25) continue; const vx = e[0] * X + e[4] * Y + e[8] * Z + e[12], vy = e[1] * X + e[5] * Y + e[9] * Z + e[13], p = fy / d, S = near.side, b = i * 4; if (!all && (Math.abs(vx) > d * tx * 1.1 + 0.7 || Math.abs(vy) > d * ty * 1.1 + 1.1)) continue; const [f, l, el] = from(i, cam.position); S[b] += f * p; S[b + 1] += l * p; S[b + 2] += el * p; S[b + 3] += p; if (p > near.px[i]) near.px[i] = p; } },
    done() { near.on.fill(0); near.list = Array.from(near.px.keys()).filter(i => near.px[i] > NEAR).sort((a, b) => near.px[b] - near.px[a]).slice(0, MOST); for (const i of near.list) near.on[i] = 1; const S = near.side; for (let i = 0; i < n; i++) near.view[i] = S[i * 4 + 3] ? viewOf(i, S[i * 4], S[i * 4 + 1], S[i * 4 + 2] / S[i * 4 + 3]) : 0; },
    // ---- before every pass (the sun's, the camera's): the models it can see, the pictures from back to front
    cull(cam) {
      if (SIM.dry) return; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const all = bent(), tn = u.uTint.value; for (const q of lib.values()) q.n = 0;
      for (const i of near.list) {
        const k = i * 4, ph = W[k + 1], who = W[k], row = rowOf(i), yaw = A[k + 3]; if (gone(i)) continue; ball.center.set(A[k], A[k + 1] + 1, A[k + 2]); if (!all && !fr.intersectsSphere(ball)) continue; const q = model(who, row), b = back(who, row); if (q.n >= q.cap) grow(q);
        E.position.set(A[k] + Math.sin(yaw) * b, A[k + 1] + lift(i), A[k + 2] + Math.cos(yaw) * b); E.rotation.set(0, yaw + Math.PI + (ph - 0.5) * 0.3, -st.sway * 0.75 * Math.sin(st.t * 2.6 + yaw)); E.scale.setScalar(W[k + 3]); E.updateMatrix(); E.matrix.toArray(q.a.instanceMatrix.array, q.n * 16);
        const d = roof(i), C = q.a.instanceColor.array, o = q.n * 3; C[o] = hue(i, 7.1) * (1 - 0.4 * d) * tn.x; C[o + 1] = hue(i, 13.7) * (1 - 0.47 * d) * tn.y; C[o + 2] = hue(i, 5.3) * (1 - 0.26 * d) * tn.z; q.n++; }
      for (const q of lib.values()) { for (const o of q.all) { o.count = q.n; o.visible = q.n > 0; } if (q.n) { q.a.instanceMatrix.needsUpdate = true; q.a.instanceColor.needsUpdate = true; } }
      if (cam.isOrthographicCamera) return; const e = cam.matrixWorldInverse.elements; let c = 0; for (let i = 0; i < n; i++) { if (near.on[i] || gone(i)) continue; ball.center.set(A[i * 4], A[i * 4 + 1] + 1, A[i * 4 + 2]); if (!all && !fr.intersectsSphere(ball)) continue; z[i] = e[2] * A[i * 4] + e[6] * A[i * 4 + 1] + e[10] * A[i * 4 + 2]; idx[c++] = i; }
      const S = idx.subarray(0, c).sort((a, b) => z[a] - z[b]), { aAt, aBox, aPin, aTint } = at; for (let j = 0; j < c; j++) { const i = S[j], k = i * 4, o = j * 4, v = near.view[i] || viewOf(i, ...from(i, cam.position)), y = Math.abs(v) - 1, R = book.rec[W[k]][rowOf(i)][y];
        aAt.array[o] = A[k]; aAt.array[o + 1] = A[k + 1] + lift(i); aAt.array[o + 2] = A[k + 2]; aAt.array[o + 3] = st.sway * Math.sin(st.t * 2.6 + A[k + 3]); aBox.array[o] = R[0]; aBox.array[o + 1] = R[1]; aBox.array[o + 2] = R[2]; aBox.array[o + 3] = R[3]; aPin.array[o] = R[4]; aPin.array[o + 1] = R[5]; aPin.array[o + 2] = W[k + 3] / PX(VIEWS[y][1]); aPin.array[o + 3] = VIEWS[y][1] ? 1 : 0; aTint.array[o] = hue(i, 7.1); aTint.array[o + 1] = hue(i, 13.7); aTint.array[o + 2] = hue(i, 5.3); aTint.array[o + 3] = Math.sign(v) * (roof(i) ? 2 : 1); }
      g.instanceCount = c; for (const b of Object.values(at)) b.needsUpdate = true;
    } };
  SIM.ahead.add(P); return P;
}
