// The explanation is drawn right beside what happens, while it happens, and never gets a cut of its own.
// Everything here stands in the world (metres), is seen by the same camera and is hidden by what stands before it; it is laid over the finished picture,
// so the blur of the lens does not touch it.
//   const N = makeNotes();   N.begin() before every frame;   a shot returns { notes: N.scene }
//   const E = N.ghost(group | geometry[], { color, w, fill })      a model as a chalk drawing: E.show({ grow: 0..1, boil, out })   (E.group is placed like any object)
//   const A = N.word('5 TONS', { size: 0.5 })                      thick letters that pop up one after the other: A.show(t)
//   const P = N.pipe({ r: 0.05 }), P.show(points, u0, u1, { heads: 1 | 2, out })      a tube with an arrow head: a way, a force
//   const L = N.chalk(strokes, { w }), L.show({ grow, boil })                 chalk lines (Strokes) that draw themselves on
//   const T = N.timer({ r: 0.4 }), T.show('0:14', u)               a clock in a ring of beads, u: how much of it is left
//   out: 0..1  it falls apart into dots.   xray: true  it shows through what stands before it
import * as THREE from 'three';
import { LIGHT, rgb, VERT_WORLD } from './cel.js';
import { inkMat, Strokes, taper } from './ink.js';
import { canvasTex } from './tex.js';
import { clamp, lerp, smooth, overshoot, srand, DEG } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = p => (p.isVector3 ? p : V(...p));
const NS = /* glsl */`
  uniform sampler2D uHeroZ; uniform vec4 uHero; uniform vec4 uNote; uniform vec4 uNote2;      // uNote: grow, boil, out, xray; uNote2: depth it may lie behind the scene (m), grain
  float h3( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
  float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
  void hidden( float d ) { if ( uNote.w > 0.5 ) return; float z = texelFetch( uHeroZ, ivec2( gl_FragCoord.xy ), 0 ).x, e = uHero.y * uHero.z / ( uHero.z - z * ( uHero.z - uHero.y ) ); if ( d > e + uNote2.x ) discard; }
  void dots() { if ( uNote.z <= 0.0 ) return; vec2 q = mat2( 0.8, 0.6, -0.6, 0.8 ) * gl_FragCoord.xy / 11.0, f = fract( q ) - 0.5; float k = h3( vec3( floor( q ), 3.0 ) ) * 0.5; if ( length( f ) > 0.78 * ( 1.0 - smoothstep( k, k + 0.5, uNote.z ) ) ) discard; }`;
const U = () => ({ ...LIGHT, uNote: { value: new THREE.Vector4(1, 0, 0, 0) }, uNote2: { value: new THREE.Vector4(0.02, 0.5, 0, 0) } });
const PRE = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };      // colours leave the shaders multiplied by their share

// ---- a model as a chalk drawing: a faint body that hides what lies behind it, and its outline pushed out behind it --------------------------------------------------
const GVS = line => /* glsl */`${VERT_WORLD} uniform float uPx; uniform vec4 uLine; uniform vec4 uNote; attribute vec3 aSN; varying vec3 vR; varying float vD; varying vec3 vN;
  float h1( float n ) { return fract( sin( n * 91.7 ) * 4375.5 ); }
  void main() { vec4 wp; vec3 wn; worldVert( position, aSN, wp, wn ); vR = position; vec4 mv = viewMatrix * wp; vN = mat3( viewMatrix ) * wn;
    ${line ? 'float px = uPx * max( -mv.z, 0.01 ), w = clamp( uLine.x, uLine.y * px, uLine.z * px ); w *= 0.72 + 0.42 * sin( dot( position, vec3( 9.1, 7.3, 8.7 ) ) + uNote.y * 1.9 ) * sin( dot( position, vec3( -3.1, 5.9, 4.7 ) ) + uNote.y * 2.7 ) + 0.18; mv.xyz += normalize( vN ) * w; mv.xyz += normalize( mv.xyz ) * uLine.w;' : ''}
    vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const GFS = line => /* glsl */`uniform vec3 uColor; uniform float uFill; uniform vec4 uSweep; varying vec3 vR; varying float vD; varying vec3 vN; ${NS}
  void main() { hidden( vD ); dots(); vec3 q = vR - uSweep.xyz; float a = fract( atan( q.y, q.x ) / 6.2831853 + uSweep.w ), e = a + 0.05 * ( n3( vR * 9.0 ) - 0.5 );      // it is drawn on round its middle
    if ( e > uNote.x * 1.06 - 0.03 ) discard;
    float g = n3( vR * 62.0 + uNote.y * 7.0 ) * 0.6 + n3( vR * 150.0 ) * 0.4;
    ${line ? 'if ( g < 0.27 + 0.1 * uNote2.y ) discard; gl_FragColor = vec4( uColor * mix( 0.9, 1.0, g ), 1.0 );'
    : 'float r = 1.0 - abs( normalize( vN ).z ), k = uFill * ( 0.55 + 1.3 * r * r ) * ( 0.6 + 0.8 * smoothstep( 0.35, 0.7, g ) ); gl_FragColor = vec4( uColor * k, k );'} }`;

export function makeNotes() {
  const scene = new THREE.Scene(), all = [], N = { scene, all, on: false }; scene.background = null;
  const add = (o, g) => { o.group = g; g.visible = false; scene.add(g); all.push(o); return o; };
  N.begin = () => { for (const o of all) { o.group.visible = false; o.group.position.set(0, 0, 0); o.group.quaternion.identity(); o.group.scale.setScalar(1); } return N; };
  // parts: geometries or meshes (their places are kept). middle: the point round which it is drawn on, from: where it begins (turns)
  N.ghost = (parts, { color = '#FFFFFF', w = 0.03, min = 3, max = 16, fill = 0.13, middle = null, from = 0.25, xray = false, push = 0.02 } = {}) => {
    const g = new THREE.Group(), c = rgb(color), un = { ...U(), uColor: { value: c }, uFill: { value: fill }, uSweep: { value: new THREE.Vector4(0, 0, 0, from) }, uLine: { value: new THREE.Vector4(w, min, max, push) } }, fm = new THREE.ShaderMaterial({ vertexShader: GVS(false), fragmentShader: GFS(false), uniforms: un, ...PRE, depthWrite: true }), lm = new THREE.ShaderMaterial({ vertexShader: GVS(true), fragmentShader: GFS(true), uniforms: un, side: THREE.BackSide, ...PRE }), box = new THREE.Box3(), ms = [];
    for (const p of [parts].flat()) { const m = p.isMesh ? p : new THREE.Mesh(p); m.material = fm; m.renderOrder = 0; m.frustumCulled = false; const l = new THREE.Mesh(m.geometry, lm); l.renderOrder = 1; l.frustumCulled = false; m.add(l); g.add(m); ms.push(m); m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
    const mid = middle ? v(middle) : box.getCenter(V()); un.uSweep.value.set(mid.x, mid.y, mid.z, from); un.uNote.value.w = xray ? 1 : 0;
    return add({ meshes: ms, un, show({ grow = 1, boil = 0, out = 0, fill: f = fill } = {}) { g.visible = grow > 0.001 && out < 0.999; un.uNote.value.set(grow, boil, out, xray ? 1 : 0); un.uFill.value = f; return this; } }, g);
  };
  // lines in chalk: S is a list of strokes; they are drawn one along the other
  N.chalk = (S, { w = 0.02, min = 2.4, max = 14, color = null, xray = false, parent = null, pull = 0.01 } = {}) => {
    const m = S.mesh({ w, min, max, fade: 0.6, bias: [0.0012, pull] }), mt = m.material, un = Object.assign(mt.uniforms, { uNote: { value: new THREE.Vector4(1, 0, 0, xray ? 1 : 0) }, uNote2: { value: new THREE.Vector4(0.02, 0.5, 0, 0) } }), g = new THREE.Group(); if (color) rgb(color, un.uTint.value); Object.assign(mt, PRE); mt.defines = { NOTE: 1 };
    mt.fragmentShader = mt.fragmentShader.replace('void main() {', `${NS}\n void main() { hidden( vD ); dots(); { vec3 q = vec3( gl_FragCoord.xy * 0.42, uNote.y * 3.0 ); if ( n3( q ) * 0.55 + n3( q * 2.3 ) * 0.45 < 0.3 ) discard; }`).replace(/\}\s*$/, ' gl_FragColor.rgb *= gl_FragColor.a; }');
    m.renderOrder = 3; g.add(m); const o = { mesh: m, show({ grow = 1, boil = 0, out = 0 } = {}) { g.visible = grow > 0.001 && out < 0.999; un.uGrow.value.set(-1, grow * 1.001); un.uNote.value.set(1, boil, out, xray ? 1 : 0); return this; } };
    if (parent) { parent.add(g); o.group = g; g.visible = false; all.push(o); return o; } return add(o, g);
  };

  // ---- letters like cut out of a thick board: a heavy dark edge, a side, a light upper half -------------------------------------------------------------------------
  const glyphs = new Map(), glyph = (ch, o) => { const key = [ch, o.font, o.fill, o.top, o.line, o.side].join(); if (glyphs.has(key)) return glyphs.get(key); const S = 300, pad = 46, c = document.createElement('canvas').getContext('2d'); c.font = `${S}px ${o.font}`; const aw = c.measureText(ch).width, w = Math.ceil(aw + pad * 2), h = Math.ceil(S * 1.24 + pad * 2), y = pad + S * 1.02;
    const face = canvasTex(w, h, g => { g.font = `${S}px ${o.font}`; g.lineJoin = 'round'; g.lineWidth = 46; g.strokeStyle = o.line; g.strokeText(ch, pad, y); g.fillStyle = o.fill; g.fillText(ch, pad, y); g.globalCompositeOperation = 'source-atop'; g.save(); g.beginPath(); g.rect(0, 0, w, y - S * 0.42); g.clip(); g.fillStyle = o.top; g.fillText(ch, pad, y); g.restore(); g.globalCompositeOperation = 'source-over'; }), back = canvasTex(w, h, g => { g.font = `${S}px ${o.font}`; g.lineJoin = 'round'; g.lineWidth = 46; g.strokeStyle = g.fillStyle = o.side; g.strokeText(ch, pad, y); g.fillText(ch, pad, y); }); const r = { face, back, aw: aw / S, w: w / S, h: h / S, up: (y - h / 2) / S }; glyphs.set(key, r); return r; };
  const flat = map => { const un = { ...U(), t: { value: map } }; return new THREE.ShaderMaterial({ ...PRE, depthWrite: false, side: THREE.DoubleSide, uniforms: un, vertexShader: 'varying vec2 vUv; varying float vD; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vD = -mv.z; gl_Position = projectionMatrix * mv; }', fragmentShader: `uniform sampler2D t; varying vec2 vUv; varying float vD; ${NS} void main() { hidden( vD ); dots(); vec4 c = texture2D( t, vUv ); if ( c.a < 0.01 ) discard; gl_FragColor = vec4( c.rgb * c.a, c.a ); }` }); };
  const unit = new THREE.PlaneGeometry(1, 1);
  // size: height of the capitals (m). It lies in the plane of its group, reads along +x, its middle is at the origin
  N.word = (text, { size = 0.4, font = 'Anton', fill = '#F7B733', top = '#FFD36B', line = '#1B1430', side = '#4A2C5E', deep = 0.16, layers = 9, xray = false, gap = 0.03, order = 10 } = {}) => {
    const o = { font, fill, top, line, side }, g = new THREE.Group(), L = [], sc = size / 0.86; let x = 0; const ms = [];
    for (const ch of text) { if (ch === ' ') { x += 0.24; continue; } const q = glyph(ch, o), G = new THREE.Group(); for (let i = layers; i >= 0; i--) { const m = new THREE.Mesh(unit, flat(i ? q.back : q.face)); m.scale.set(q.w, q.h, 1); m.position.set(0, q.up + 0, -deep * i / layers); m.renderOrder = order + (layers - i) * 0.01; m.frustumCulled = false; m.material.uniforms.uNote.value.w = xray ? 1 : 0; G.add(m); ms.push(m); } L.push({ G, x: x + q.aw / 2 }); x += q.aw + gap; g.add(G); }
    const W = x - gap; for (const l of L) l.x = (l.x - W / 2) * sc; g.userData.width = W * sc;
    // t: seconds since it came; each letter comes 0.028 s after the last, jumps up and settles
    return add({ width: W * sc, show(t, { out = 0, each = 0.028, still = false, wave = 0 } = {}) { g.visible = t > 0 && out < 0.999; L.forEach((l, i) => { const u = still ? 1 : clamp((t - i * each) / 0.2), k = u <= 0 ? 0.001 : overshoot(u, 2.2); l.G.scale.setScalar(sc * k); l.G.position.set(l.x, sc * (0.34 * (1 - smooth(u)) - 0.43 + 0.02 * wave * Math.sin(t * 5 + i)), 0); l.G.rotation.z = (1 - u) * (i % 2 ? -0.5 : 0.5); }); for (const m of ms) m.material.uniforms.uNote.value.z = out; return this; } }, g);
  };

  // ---- a tube that grows along its way, with a light stripe and an arrow head -----------------------------------------------------------------------------------------
  const PV = line => `attribute float aAlong; uniform float uPx; uniform vec4 uLine; varying vec3 vN; varying float vD; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vA = aAlong; ${line ? 'float px = uPx * max( -mv.z, 0.01 ); mv.xyz += vN * clamp( uLine.x, uLine.y * px, uLine.z * px );' : ''} vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  N.pipe = ({ r = 0.05, color = '#F2AE2E', dark = '#C9761F', light = '#FFE9A8', line = '#1B1430', w = null, xray = false, seg = 72, dash = 0, order = 5 } = {}) => {
    const un = { ...U(), uC: { value: rgb(color) }, uK: { value: rgb(dark) }, uH: { value: rgb(light) }, uI: { value: rgb(line) }, uLine: { value: new THREE.Vector4(w ?? r * 0.34, 2.2, 12, 0) }, uDash: { value: dash } }, geo = new THREE.BufferGeometry(), g = new THREE.Group(), K = 12;
    const fm = new THREE.ShaderMaterial({ ...PRE, depthWrite: true, uniforms: un, vertexShader: PV(false), fragmentShader: `uniform vec3 uC; uniform vec3 uK; uniform vec3 uH; uniform float uDash; varying vec3 vN; varying float vD; varying float vA; ${NS} void main() { hidden( vD ); dots(); if ( uDash > 0.0 && vA >= 0.0 && fract( vA / uDash ) > 0.6 ) discard; vec3 n = normalize( vN ); float l = dot( n, normalize( vec3( -0.42, 0.66, 0.62 ) ) ), f = fwidth( l ); vec3 c = mix( uK, uC, smoothstep( -0.02 - f, -0.02 + f, l ) ); c = mix( c, uH, smoothstep( 0.9 - f, 0.9 + f, l ) ); gl_FragColor = vec4( c, 1.0 ); }` }), lm = new THREE.ShaderMaterial({ ...PRE, side: THREE.BackSide, uniforms: un, vertexShader: PV(true), fragmentShader: `uniform vec3 uI; uniform float uDash; varying vec3 vN; varying float vD; varying float vA; ${NS} void main() { hidden( vD ); dots(); if ( uDash > 0.0 && vA >= 0.0 && fract( vA / uDash ) > 0.6 ) discard; gl_FragColor = vec4( uI, 1.0 ); }` });
    for (const [m, q] of [[fm, 0], [lm, 1]]) { const x = new THREE.Mesh(geo, m); x.renderOrder = order + q; x.frustumCulled = false; g.add(x); } un.uNote.value.w = xray ? 1 : 0;
    // points of the way (m), from the share u0 to the share u1 of its length; head: length of the arrow head in radii (0: none)
    return add({ show(pts, u0 = 0, u1 = 1, { heads = 1, out = 0, head = 4.6, wide = 2.35, shift = 0 } = {}) {
      u0 = clamp(u0); u1 = clamp(u1); g.visible = u1 - u0 > 0.004 && out < 0.999; un.uNote.value.set(1, 0, out, xray ? 1 : 0); if (!g.visible) return this; const C = pts.isCurve ? pts : new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal'), L = C.getLength(), l0 = L * u0, l1 = L * u1, hl = Math.min(head * r, (l1 - l0) * (heads > 1 ? 0.45 : 0.9)), a = heads > 1 ? l0 + hl : l0, b = heads ? l1 - hl : l1, P = [], NN = [], A = [], I = [], F = [];
      const ring = (l, rr, tilt = 0, along = 0) => { const u = clamp(l / L), c = C.getPointAt(u), t = C.getTangentAt(u); let n = F.n; if (!n) n = Math.abs(t.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); F.n = n; const s = V().crossVectors(t, n); for (let j = 0; j < K; j++) { const q = j / K * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(q)).addScaledVector(s, Math.sin(q)); P.push(c.x + d.x * rr, c.y + d.y * rr, c.z + d.z * rr); d.addScaledVector(t, tilt).normalize(); NN.push(d.x, d.y, d.z); A.push(along); } };
      const tilt = wide * r / Math.max(hl, 1e-3); if (heads > 1) { ring(l0, 0.0004, -tilt, -1); ring(a, r * wide, -tilt, -1); ring(a, r * wide, 0.9, -1); ring(a, r, 0.9, -1); } else { ring(a, 0.0004, -2, -1); ring(a, r, -0.4, a + shift); }
      const m = Math.max(2, Math.round(seg * (b - a) / L) + 1); for (let i = 0; i <= m; i++) ring(lerp(a, b, i / m), r, 0, lerp(a, b, i / m) + shift); if (heads) { ring(b, r, -0.9, -1); ring(b, r * wide, -0.9, -1); ring(b, r * wide, tilt, -1); ring(l1, 0.0004, tilt, -1); } else { ring(b, r, 0.4, b + shift); ring(b, 0.0004, 2, -1); }
      const R = P.length / 3 / K; for (let i = 0; i + 1 < R; i++) for (let j = 0; j < K; j++) { const p = i * K + j, q = i * K + (j + 1) % K; I.push(p, q, p + K, q, q + K, p + K); }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); geo.setAttribute('aAlong', new THREE.Float32BufferAttribute(A, 1)); geo.setIndex(I); return this; } }, g);
  };

  // ---- a clock beside a head: digits in a ring of beads that run out -----------------------------------------------------------------------------------------------------
  N.timer = ({ r = 0.3, n = 44, color = '#FFFFFF', xray = false } = {}) => {
    const g = new THREE.Group(), bead = canvasTex(64, 64, q => { q.strokeStyle = color; q.lineWidth = 7; q.beginPath(); q.arc(32, 32, 24, 0, 7); q.stroke(); q.fillStyle = 'rgba(255,255,255,0.22)'; q.fill(); q.fillStyle = color; q.beginPath(); q.arc(24, 23, 6, 0, 7); q.fill(); }), B = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(unit, flat(bead)), a = Math.PI / 2 - i / n * Math.PI * 2; m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.renderOrder = 8; m.material.uniforms.uNote.value.w = xray ? 1 : 0; g.add(m); return m; }), num = canvasTex(512, 256, () => {}, { aniso: 4 }), face = new THREE.Mesh(unit, flat(num)); face.scale.set(r * 1.7, r * 0.85, 1); face.renderOrder = 9; g.add(face); let was = '';
    return add({ show(text, u = 1, { t = 1, out = 0 } = {}) { g.visible = t > 0 && out < 0.999; if (text !== was) { was = text; const { canvas, g: q } = num.userData; q.clearRect(0, 0, canvas.width, canvas.height); q.font = '210px Bebas'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(text, 256, 140); num.needsUpdate = true; } B.forEach((m, i) => { const k = overshoot(clamp(t / 0.25 - i * 0.012), 1.6), gone = clamp(((i + 1) / n - u) * n); m.scale.setScalar(r * 0.12 * k * (1 + gone * 1.2)); m.visible = gone < 1; m.material.uniforms.uNote.value.z = Math.max(out, gone * 0.7); }); face.material.uniforms.uNote.value.z = out; face.scale.set(r * 1.7 * overshoot(clamp(t / 0.22), 1.4), r * 0.85 * overshoot(clamp(t / 0.22), 1.4), 1); return this; } }, g);
  };
  return N;
}
// turns a group to the camera (roll: tilt in degrees, yaw: how far it stays turned aside, so that thick letters show their side)
export function face(o, cam, { roll = 0, yaw = 0, pitch = 0 } = {}) { const g = o.group || o; g.quaternion.copy(cam.quaternion); g.rotateY(yaw * DEG); g.rotateX(pitch * DEG); g.rotateZ(roll * DEG); return o; }
export { Strokes, taper };
