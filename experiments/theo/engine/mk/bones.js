// A real skeleton for a person of the cast: skull with single teeth, spine, cage of ribs, blades, arms, hands, hips and thighs. The pieces are sculpted in tools/human/skull.py and bones.py
// (assets/mk/bones.bin) and hang on the joints of the figure, so they take every pose. They are painted by a small stage of their own on glass (a transparent picture), because the
// big one may be in the white-on-black mode while the bones stay modelled in light and shade.
//   const BX = await loadBones(), SK = skeletonOf(N, BX), XR = glass();
//   in a shot, after the figure is posed and the camera set:   SK.jaw(18); SK.crack('R', { k: 1, off: V(...) }); SK.snap('L', 5, { k: 1 });   overlay: g => XR.draw(g, cam, [SK], { far: [1.2, 2.0] })
import * as THREE from 'three';
import { W, H, clamp, lerp, DEG, srand } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = THREE.Matrix4, Q = THREE.Quaternion;
const AT = { float32: Float32Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array };
let kept = null;
export const loadBones = () => (kept ||= (async () => {
  const b = await (await fetch('assets/mk/bones.bin', { cache: 'no-store' })).arrayBuffer(), n = new DataView(b).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o0 = 8 + n, arr = ([o, len, t]) => new AT[t](b.slice(o0 + o, o0 + o + len * AT[t].BYTES_PER_ELEMENT)), P = {};
  for (const p of head.parts) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr(p.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(arr(p.nor), 3, true)); g.setAttribute('ao', new THREE.BufferAttribute(arr(p.ao), 1, true)); g.setIndex(new THREE.BufferAttribute(arr(p.tri), 1)); P[p.name] = g; }
  return { P, hinge: V(...head.hinge), step: head.step };
})());

// ---- paint -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const rgb = s => { const c = parseInt(s.slice(1), 16); return new THREE.Vector3((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); };
export const XRAY = { light: '#F3F8FF', mid: '#B4CCF7', dark: '#5474C4', deep: '#17245C', ink: '#060B1F', inner: '#0E1740', rim: '#86B4FF' }, WARM = { light: '#FFF6E4', mid: '#FFD7A2', dark: '#D08A4E', deep: '#6A3427', ink: '#1C0D0C', inner: '#3A1A16', rim: '#FFC27A' }, GRISTLE = { light: '#8FACE8', mid: '#7391D8', dark: '#3E58A8', deep: '#17245C' };
const VS = /* glsl */`
  attribute float ao; uniform float uTwist; uniform float uHull; uniform vec2 uRes; varying vec3 vN; varying vec3 vP; varying vec3 vV; varying float vA;
  void main() {
    vec3 p = position, n = normal;
    if ( uTwist != 0.0 ) { float a = uTwist * clamp( - p.y / 0.25, 0.0, 1.0 ), c = cos( a ), s = sin( a ); p.xz = vec2( c * p.x + s * p.z, c * p.z - s * p.x ); n.xz = vec2( c * n.x + s * n.z, c * n.z - s * n.x ); }
    vP = position; vA = ao; vN = normalize( normalMatrix * n ); vec4 v = modelViewMatrix * vec4( p, 1.0 ); vV = v.xyz; gl_Position = projectionMatrix * v;
    if ( uHull > 0.0 ) { vec2 q = vN.xy; float l = length( q ); if ( l > 1e-4 ) gl_Position.xy += q / l * uHull * 2.0 / uRes * gl_Position.w; }
  }`;
const FS = /* glsl */`
  uniform vec3 uLight; uniform vec3 uMid; uniform vec3 uDark; uniform vec3 uDeep; uniform vec3 uInk; uniform vec3 uInner; uniform vec3 uRimC; uniform vec3 uKey; uniform vec2 uFar; uniform vec3 uCut; uniform float uHull; uniform float uDim; uniform float uAlpha; varying vec3 vN; varying vec3 vP; varying vec3 vV; varying float vA;
  float stepA( float e, float x ) { float w = max( fwidth( x ) * 0.8, 0.012 ); return smoothstep( e - w, e + w, x ); }
  float tri( float x ) { return abs( fract( x ) - 0.5 ) * 2.0; }
  void main() {
    if ( uCut.x > 0.5 ) { float a = atan( vP.z, vP.x ) / 6.2832, e = uCut.y + 0.013 * ( tri( a * 3.0 + 0.1 ) - 0.5 ) + 0.007 * ( tri( a * 8.0 + 0.4 ) - 0.5 ) + 0.003 * ( tri( a * 19.0 ) - 0.5 ); if ( ( vP.y - e ) * uCut.z < 0.0 ) discard; }
    if ( uHull > 0.0 ) { gl_FragColor = vec4( uInk, uAlpha ); return; }
    vec3 N = normalize( vN ); if ( ! gl_FrontFacing ) { gl_FragColor = vec4( uInner, uAlpha ); return; }
    float l = clamp( 0.5 + 0.5 * dot( N, uKey ), 0.0, 1.0 ), s = l * ( 0.28 + 0.72 * vA ); vec3 c = mix( uDeep, uDark, stepA( 0.24, s ) ); c = mix( c, uMid, stepA( 0.42, s ) ); c = mix( c, uLight, stepA( 0.64, s ) );
    vec3 g = mix( mix( uDeep, uDark, clamp( s / 0.35, 0.0, 1.0 ) ), uLight, smoothstep( 0.3, 0.86, s ) ); c = mix( c, g, 0.42 );
    float f = 1.0 - abs( dot( N, normalize( vV ) ) ), r = stepA( 0.66, f ) * stepA( 0.1, dot( N, normalize( vec3( 0.75, - 0.35, 0.1 ) ) ) ); c = mix( c, uRimC, 0.8 * r * smoothstep( 0.25, 0.6, vA ) );
    float d = clamp( ( - vV.z - uFar.x ) / max( 1e-4, uFar.y - uFar.x ), 0.0, 1.0 ); c = mix( c, mix( uDeep, uDark, 0.5 * s ), 0.78 * d ); c = mix( c, uInk * 1.5, 0.88 * smoothstep( 0.44, 0.16, vA ) ); c = mix( c, uDeep * 0.7, uDim );
    gl_FragColor = vec4( c, uAlpha );
  }`;
const COMMON = { uKey: { value: V(-0.45, 0.72, 0.56).normalize() }, uFar: { value: new THREE.Vector2(1e3, 2e3) }, uRes: { value: new THREE.Vector2(W, H) }, uAlpha: { value: 1 } }, colours = p => Object.fromEntries([['uLight', 'light'], ['uMid', 'mid'], ['uDark', 'dark'], ['uDeep', 'deep'], ['uInk', 'ink'], ['uInner', 'inner'], ['uRimC', 'rim']].map(([u, k]) => [u, { value: rgb({ ...XRAY, ...p }[k]) }]));
const paintOf = (o = {}) => { const own = { ...colours(o.pal), uTwist: { value: 0 }, uCut: { value: V() }, uDim: { value: o.dim || 0 } }, mk = (hull, side) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side, uniforms: { ...COMMON, ...own, uHull: { value: hull } } }); return { own, face: mk(0, o.open ? THREE.DoubleSide : THREE.FrontSide), hull: mk(o.w ?? 3.2, THREE.BackSide) }; };

// ---- hanging the bones on the joints ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const col = (x, y, z, o) => new M4().set(x.x, y.x, z.x, o.x, x.y, y.y, z.y, o.y, x.z, y.z, z.z, o.z, 0, 0, 0, 1);
const mul = (v, k) => v.clone().multiplyScalar(k), sub = (a, b) => a.clone().sub(b), mixV = (a, b, k) => a.clone().lerp(b, k);
export function skeletonOf(T, BX, { dim = 0, pal = {} } = {}) {
  const h = T.h || T, rig = h.rig, k = h.k, J = n => rig.H[rig.i[n]].clone(), E = n => rig.T[rig.i[n]].clone(), scene = new THREE.Scene(), all = []; scene.matrixWorldAutoUpdate = false;
  const P0 = paintOf({ dim, pal }), SOFT = paintOf({ dim, w: 2.2, pal: { ...pal, ...GRISTLE } }), two = o => ({ L: paintOf({ dim, pal, ...o }), R: paintOf({ dim, pal, ...o }) }), FA = two({}), HI = two({ open: true }), LO = two({ open: true });
  // one piece: its shape, the bone it follows (or two, half and half), its place in the figure at rest
  const add = (name, bone, local, { paint = P0, other = null, w = 0, geo = null } = {}) => { const e = { name, i: rig.i[bone], j: other ? rig.i[other] : -1, w, local, extra: null, m: [], paint }; for (const mt of [paint.face, paint.hull]) { const o = new THREE.Mesh(geo || BX.P[name], mt); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; scene.add(o); e.m.push(o); } all.push(e); return e; };
  // what the skin says: how high the head is, how deep and wide the chest
  const sk = h.asset.parts.find(p => p.name === 'skin'), n = sk.pos.length / 3, iH = h.asset.byName.head, at = i => [sk.pos[i * 3] * k, sk.pos[i * 3 + 1] * k, sk.pos[i * 3 + 2] * k], main = i => { let b = 0, q = -1; for (let j = 0; j < 4; j++) if (sk.bw[i * 4 + j] > q) { q = sk.bw[i * 4 + j]; b = sk.bi[i * 4 + j]; } return b; }, eye = V(...h.asset.eyes.L.c).multiplyScalar(k), S = { top: -9, back: 9, brow: -9, half: 0, cb: 9, cf: -9, cw: 0 }, yc = J('clavL').y;
  for (let i = 0; i < n; i++) { const [x, y, z] = at(i); if (main(i) === iH) { S.top = Math.max(S.top, y); if (y > eye.y - 0.05 * k) S.back = Math.min(S.back, z); if (y > eye.y + 0.012 && y < eye.y + 0.055 && Math.abs(x) < 0.02) S.brow = Math.max(S.brow, z); if (y > eye.y + 0.045 && y < eye.y + 0.11) S.half = Math.max(S.half, Math.abs(x)); } else if (y > yc - 0.2 * k && y < yc - 0.06 * k && ['chest', 'spine1', 'clavL', 'clavR'].includes(h.asset.bones[main(i)].n)) { S.cw = Math.max(S.cw, Math.abs(x)); if (Math.abs(x) < 0.03) { S.cb = Math.min(S.cb, z); S.cf = Math.max(S.cf, z); } } }
  const b = S.top / 1.75 * 0.955;      // how much bigger than the man of the anatomy book
  // the skull sits behind the eyes and fills the head up to a finger's breadth
  const sy = (S.top - eye.y - 0.006) / 0.112, sx = (S.half - 0.005) / 0.075, sz = (S.brow - S.back - 0.012) / 0.197, skull = col(V(sx, 0, 0), V(0, sy, 0), V(0, 0, sz), V(0, eye.y + 0.001 * sy, S.back + 0.006 + 0.105 * sz)); const jawE = [];
  add('cranium', 'head', skull); add('upper', 'head', skull); for (const q of ['jaw', 'lower']) jawE.push(add(q, 'head', skull));
  // cage of ribs: the first joint a little above the collar bones, the column leaning forward at its top
  const cx = S.cw * 0.745 / 0.139, cy = b, cz = (S.cf - S.cb - 0.05 * b) / 0.182, y1 = yc + 0.044 * cy, z0 = S.cb + 0.02 * b + 0.087 * cz, bend = y => 0.02 * b * clamp((y - (y1 - 0.2 * b)) / (0.2 * b)) ** 2, bent = g0 => { const g = g0.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend(y1 + p.getY(i) * cy) / cz); return g; }, ribs = bent(BX.P.ribs), soft = bent(BX.P.cartilage), cage = s => col(V(s * cx, 0, 0), V(0, cy, 0), V(0, 0, cz), V(0, y1, z0));
  const CG = {}; for (const s of [1, -1]) { CG[s > 0 ? 'L' : 'R'] = add('ribs', 'chest', cage(s), { geo: ribs, paint: paintOf({ dim, pal, open: true }) }); add('cartilage', 'chest', cage(s), { geo: soft, paint: SOFT }); }
  const lean = 15.1 * DEG; { const y = y1 - 0.044 * cy; add('sternum', 'chest', new M4().makeTranslation(0, y, z0 + 0.034 * cz + bend(y)).multiply(new M4().makeScale(b * 1.12, cy, cz * 0.95)).multiply(new M4().makeRotationX(-lean))); }
  // the column: five in the small of the back, twelve that carry ribs, seven in the neck
  const vert = (p, q, bone, s, o = {}) => { const up = sub(q, p).normalize(), z = V(0, 0, 1).addScaledVector(up, -up.z).normalize(), x = V().crossVectors(up, z), len = q.distanceTo(p); add('vertebra', bone, col(mul(x, s * b), mul(up, len / 0.0262), mul(z, s * b), mixV(p, q, 0.5)), o); };
  const T1 = i => { const y = y1 - BX.step * cy * i; return V(0, y, z0 - 0.013 * cz + bend(y)); }, hipY = J('thL').y, sac = V(0, hipY + 0.076 * b + 0.012, J('thL').z + 0.012 * b - 0.052 * 0.95 * b), st = BX.step * cy; for (let i = 0; i < 12; i++) { const p = T1(i), d = V(0, st * 0.5, (T1(i - 0.5).z - T1(i + 0.5).z) * 0.5); vert(p.clone().sub(d), p.clone().add(d), 'chest', lerp(0.86, 1.06, i / 11)); }
  { const a = T1(11.5), n = 5, way = u => { const p = mixV(a, sac, u); p.z += 0.02 * b * Math.sin(Math.PI * u); return p; }; for (let i = 0; i < n; i++) vert(way((i + 1) / n), way(i / n), i < 1 ? 'chest' : i < 3 ? 'spine1' : 'spine', 1.22 + 0.05 * i); }
  { const a = T1(-0.5), e = V(0, -0.052, -0.012).applyMatrix4(skull), n = 7, way = u => { const p = mixV(a, e, u); p.z += 0.007 * b * Math.sin(Math.PI * u); return p; }; for (let i = 0; i < n; i++) vert(way(i / n), way((i + 1) / n), 'neck', lerp(0.84, 0.68, i / 6), { other: i < 2 ? 'chest' : 'head', w: [0.6, 0.3, 0, 0.2, 0.45, 0.7, 0.9][i] }); }
  add('pelvis', 'hips', col(V(1.18 * b, 0, 0), V(0, b, 0), V(0, 0, 0.95 * b), V(0, hipY, J('thL').z + 0.012 * b)));
  const wrist = {}, arm = {}, marks = {};
  for (const L of ['L', 'R']) {
    const s = L === 'L' ? 1 : -1, sh = J('ua' + L), el = J('fa' + L), wr = J('hand' + L), side = (y, z) => V().crossVectors(y, z).multiplyScalar(s);
    // blade: turned 35 degrees out of the plane of the back, its cup behind the head of the arm
    { const c = Math.cos(35 * DEG), q = Math.sin(35 * DEG), x = V(s * c, 0, q), z = V(-s * q, 0, c), o = sh.clone().addScaledVector(x, -0.0165 * b); add('scapula', 'clav' + L, col(mul(x, b), V(0, b, 0), mul(z, b), o));
      const a = V(s * 0.031 * b, yc + 0.004 * b, z0 + 0.036 * cz + bend(yc)), e = V(0.0135, 0.0385, -0.002).applyMatrix4(col(mul(x, b), V(0, b, 0), mul(z, b), o)), dx = sub(e, a), len = dx.length(); dx.divideScalar(len); const up = V(0, 1, 0).addScaledVector(dx, -dx.y).normalize(), fz = V().crossVectors(dx, up).multiplyScalar(s); add('clavicle', 'clav' + L, col(mul(dx, len / 0.1455), mul(up, 1.08 * b), mul(fz, b), a)); }
    // arm: the elbow bends to the front of its own frame
    const u = sub(el, sh), f = sub(wr, el), yu = mul(u, -1 / u.length()), zu = f.clone().addScaledVector(yu, -f.dot(yu)).normalize(), xu = side(yu, zu), ku = u.length() / 0.3035, UA = col(mul(xu, b), mul(yu, ku), mul(zu, b), sh); arm[L] = { m: UA, el, hi: add('humerus', 'ua2' + L, UA, { paint: HI[L] }), lo: add('humerus', 'ua2' + L, UA, { paint: LO[L] }) }; LO[L].own.uCut.value.set(1, 1, 1); HI[L].own.uCut.value.set(0, 0, 0);
    const yf = mul(f, -1 / f.length()), xf = xu.clone().addScaledVector(yf, -xu.dot(yf)).normalize(), zf = V().crossVectors(xf, yf).multiplyScalar(s), kf = f.length() / 0.2655, FM = col(mul(xf, b), mul(yf, kf), mul(zf, b), el); for (const q of ['ulna', 'radius']) add(q, 'fa' + L, FM, { paint: FA[L] }); wrist[L] = { FM };
    // hand: eight small stones, five long ones, fourteen joints of fingers
    const pn = rig.rest['pn' + L], fd = rig.rest['fd' + L], sp = rig.rest['sp' + L], palm = J('f31' + L).distanceTo(wr), kh = palm / 0.104, stone = (a, c, r, q) => { const p = wr.clone().addScaledVector(fd, palm * a).addScaledVector(sp, 0.0145 * kh * c).addScaledVector(pn, 0.003 * kh * q); add('pebble', 'hand' + L, col(mul(sp, s * 0.0108 * kh * r / 0.009), mul(fd, 0.0108 * kh * r / 0.009), mul(pn, 0.0108 * kh * r / 0.009), p)); };
    for (const q of [[0.06, 0.9, 0.95, 0.4], [0.05, 0.1, 0.95, -0.3], [0.07, -0.65, 0.8, 0], [0.13, -0.95, 0.6, 1.2], [0.2, 1.15, 0.72, 0.8], [0.21, 0.55, 0.68, 0], [0.2, -0.02, 0.95, -0.2], [0.2, -0.75, 0.82, 0.4]]) stone(...q);
    const bone = (name, on, a, c, len, th) => { const d = sub(c, a), l = d.length(), y = mul(d, -1 / l), z = pn.clone().addScaledVector(y, -pn.dot(y)).normalize(), x = side(y, z); add(name, on, col(mul(x, th), mul(y, l / len), mul(z, th), a)); }, t = kh * 0.98;
    for (const q of '2345') { const a = J(`f${q}1${L}`), w0 = wr.clone().addScaledVector(fd, palm * 0.27).addScaledVector(sp, (3.35 - +q) * 0.0125 * kh); bone('phalanx', 'hand' + L, w0, a, 0.0405, t * 1.06); bone('phalanx', `f${q}1${L}`, a, J(`f${q}2${L}`), 0.0405, t * 0.98); bone('phalanx', `f${q}2${L}`, J(`f${q}2${L}`), J(`f${q}3${L}`), 0.0405, t * 0.86); bone('nail', `f${q}3${L}`, J(`f${q}3${L}`), E(`f${q}3${L}`), 0.027, t * 0.86); }
    bone('phalanx', `f11${L}`, J('f11' + L), J('f12' + L), 0.0405, t * 1.12); bone('phalanx', `f12${L}`, J('f12' + L), J('f13' + L), 0.0405, t * 1.02); bone('nail', `f13${L}`, J('f13' + L), E('f13' + L), 0.027, t * 1.08);
    // leg
    const hp = V(s * 0.088 * 1.18 * b, hipY, J('thL').z + 0.012 * b), kn = J('sh' + L), an = J('foot' + L), leg = (a, c, len) => { const d = sub(c, a), l = d.length(), y = mul(d, -1 / l), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(); return col(mul(side(y, z), b), mul(y, l / len), mul(z, b), a); }; add('femur', 'th' + L, leg(hp, kn, 0.432)); { const q = sub(an, kn).normalize(); add('tibia', 'sh' + L, leg(kn.clone().addScaledVector(q, 0.022 * b), an, 0.383)); } marks[L] = { sh };
  }
  // ---- every frame ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const jawM = new M4(), A = new M4(), B = new M4(), C = new M4(), one = V(1, 1, 1), SK = { T, scene, all, scale: b, cutY: -0.056 }; let jawA = 0;
  const world = i => new M4().compose(rig.P[i], rig.R[i], one).multiply(A.makeTranslation(-rig.H[i].x, -rig.H[i].y, -rig.H[i].z));
  SK.jaw = deg => { jawA = deg; return SK; };
  // the lower jaw broken on both sides: the chin hangs with its teeth, the two branches stay in their joints, pushed inwards      k 0..1; SK.gap(1 | -1) = the break of the left / right side in the world
  let jawB = null; const splitJaw = g0 => {
    const g = g0.clone(), P = g.attributes.position, I = Array.from(g.index.array), n = P.count, id = Int32Array.from({ length: n }, (_, i) => i), root = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, cut = (x, y, z) => (0.53 * Math.abs(x) - 0.85 * z + 0.0299 + 0.0016 * Math.sin(y * 640 + 1) + 0.0008 * Math.sin(y * 1700 + 40 * x) < 0 ? 0 : Math.sign(x)); for (let i = 0; i < I.length; i += 3) { const a = root(I[i]); id[root(I[i + 1])] = a; id[root(I[i + 2])] = a; }
    const C = new Map(); for (let i = 0; i < n; i++) { const r = root(i), q = C.get(r) || [0, 0, 0, 0]; q[0] += P.getX(i); q[1] += P.getY(i); q[2] += P.getZ(i); q[3]++; C.set(r, q); } const teeth = C.size > 6, S = Int8Array.from({ length: n }, (_, i) => { const q = C.get(root(i)); return teeth ? cut(q[0] / q[3], q[1] / q[3], q[2] / q[3]) : cut(P.getX(i), P.getY(i), P.getZ(i)); }), J = []; for (let i = 0; i < I.length; i += 3) if (S[I[i]] === S[I[i + 1]] && S[I[i]] === S[I[i + 2]]) J.push(I[i], I[i + 1], I[i + 2]); g.setIndex(J); return { g, S, p0: P.array.slice() };
  };
  SK.breakJaw = (k, { drop = 0.013, push = 0.007, tilt = 9 } = {}) => {
    if (!jawB && k > 0) jawB = jawE.map(e => ({ e, ...splitJaw(e.m[0].geometry), g0: e.m[0].geometry, mt: e.m[0].material, open: paintOf({ dim, pal, open: true }).face })); for (const b of jawB || []) {
      const on = k > 0, P = b.g.attributes.position, c = Math.cos(tilt * k * DEG), q = Math.sin(tilt * k * DEG); if (on) { for (let i = 0; i < P.count; i++) { const x = b.p0[i * 3], y = b.p0[i * 3 + 1], z = b.p0[i * 3 + 2], s = b.S[i]; if (!s) { const v = y + 0.09, w = z - 0.05; P.setXYZ(i, x, -0.09 + v * c - w * q - drop * k, 0.05 + v * q + w * c - 0.3 * drop * k); } else P.setXYZ(i, x - s * push * k * clamp(z / 0.06), y + 0.004 * k * clamp(z / 0.06), z); } P.needsUpdate = true; }
      b.e.m.forEach(m => { m.geometry = on ? b.g : b.g0; }); b.e.m[0].material = on ? b.open : b.mt; } return SK; };
  SK.gap = s => SK.at('jaw', null, V(s * 0.0335, -0.088, 0.058));
  // the arm broken under its ball: k 0..1, off = how far the shaft has gone (world), turn = radians about the view
  SK.crack = (L, o) => { const a = arm[L]; a.o = o && o.k > 0 ? o : null; const on = !!a.o; a.hi.paint.own.uCut.value.set(on ? 1 : 0, SK.cutY, 1); a.lo.paint.own.uCut.value.set(1, on ? SK.cutY : -9, on ? -1 : -1); a.lo.m.forEach(m => { m.visible = on; }); return SK; };
  // one rib in two: side, n = which one from the top (0 .. 11), k 0..1, at = where between the spine (0) and the breastbone (1); SK.broken(side) the place of the break in the world
  SK.snap = (L, n, { k = 1, at = 0.6, out = 0.012, up = 0.011 } = {}) => {
    const e = CG[L]; let S = e.snap; if (!S || S.n !== n || S.at !== at) {
      const g = ribs.clone(), P = g.attributes.position, I = Array.from(ribs.index.array), id = Int32Array.from({ length: P.count }, (_, i) => i), root = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, M = new Map(); for (let i = 0; i < I.length; i += 3) { const a = root(I[i]); id[root(I[i + 1])] = a; id[root(I[i + 2])] = a; }
      for (let i = 0; i < P.count; i++) { const r = root(i), q = M.get(r) || { v: [], y: 0 }; q.v.push(i); q.y += P.getY(i); M.set(r, q); } const R = [...M.values()].filter(q => q.v.length > 60).sort((a, b) => b.y / b.v.length - a.y / a.v.length)[n], u = new Map(), u0 = new Map(); let lo = 9, hi = -9; for (const i of R.v) { const a = Math.atan2(P.getZ(i), Math.abs(P.getX(i)) + 1e-4); u.set(i, a); lo = Math.min(lo, a); hi = Math.max(hi, a); } for (const i of R.v) { const q = (u.get(i) - lo) / (hi - lo); u0.set(i, q); u.set(i, q + 0.02 * Math.sin(P.getY(i) * 900) + 0.012 * Math.sin(P.getX(i) * 1500)); }
      const c = V(); let m = 0; for (const i of R.v) if (Math.abs(u.get(i) - at) < 0.03) { c.x += P.getX(i); c.y += P.getY(i); c.z += P.getZ(i); m++; } c.divideScalar(m || 1); const J = []; for (let i = 0; i < I.length; i += 3) { const q = [u.get(I[i]), u.get(I[i + 1]), u.get(I[i + 2])]; if (q[0] !== undefined && Math.min(...q) < at && Math.max(...q) >= at) continue; J.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(J); S = e.snap = { n, at, g, c, L: R.v.map(i => [i, u0.get(i), u.get(i) < at, P.getX(i), P.getY(i), P.getZ(i)]) };
    }
    const P = S.g.attributes.position; for (const [i, u, back, x, y, z] of S.L) { const f = back ? -0.55 * clamp(u / at) ** 2 : clamp((1 - u) / (1 - at)) ** 1.5, q = Math.hypot(x, z) || 1; P.setXYZ(i, x + f * k * out * x / q, y + f * k * up, z + f * k * out * z / q); } P.needsUpdate = true; const on = k > 0; e.m.forEach(m => { m.geometry = on ? S.g : ribs; }); return SK;
  };
  SK.broken = L => { SK.update(); return CG[L].snap.c.clone().applyMatrix4(CG[L].m[0].matrixWorld); };
  // move a group of bones by a matrix in the world, e.g. a forearm out of its joint: SK.part((name, joint) => /^(fa|hand|f\d\d)R$/.test(joint), M)
  SK.part = (f, M) => { for (const e of all) if (f(e.name, h.asset.bones[e.i].n)) e.extra = M; return SK; };
  SK.at = (name, L, p) => { SK.update(); const e = name === 'skull' ? all[0] : name === 'cut' ? arm[L].hi : name === 'cutLow' ? arm[L].lo : all.find(q => q.name === name); return p.clone().applyMatrix4(e.m[0].matrixWorld); };
  SK.show = f => { for (const e of all) { const v = f(e.name, h.asset.bones[e.i].n); e.m.forEach(m => { m.visible = v; }); } return SK; };
  SK.update = () => {
    h.root.updateWorldMatrix(true, false); const R0 = h.root.matrixWorld, W0 = []; jawM.makeTranslation(BX.hinge.x, BX.hinge.y, BX.hinge.z).multiply(B.makeRotationX(jawA * DEG)).multiply(C.makeTranslation(-BX.hinge.x, -BX.hinge.y, -BX.hinge.z));
    for (const L of ['L', 'R']) { const fi = rig.i['fa' + L], x = rig.rest['sp' + L].clone().applyQuaternion(rig.R[rig.i['hand' + L]]).applyQuaternion(rig.R[fi].clone().invert()), F = wrist[L].FM.elements, d = (i, v) => { const q = V(F[i], F[i + 1], F[i + 2]).normalize(); return q.dot(v); }; let a = Math.atan2(-d(8, x), d(0, x)); if (a > 1.2) a -= 2 * Math.PI; FA[L].own.uTwist.value = a || 1e-5; }
    for (const e of all) {
      const m = (W0[e.i] ||= world(e.i)).clone(); if (e.w > 0) { const q = (W0[e.j] ||= world(e.j)).elements; for (let i = 0; i < 16; i++) m.elements[i] = lerp(m.elements[i], q[i], e.w); }
      const w = e.m[0].matrixWorld.multiplyMatrices(R0, m).multiply(e.local); if (jawE.includes(e)) w.multiply(jawM); if (e.extra) w.premultiply(e.extra);
      if (e.name === 'humerus') { const L = e === arm.L.lo ? 'L' : e === arm.R.lo ? 'R' : null, o = L && arm[L].o; if (o) { const el = V(0, -0.3035, 0).applyMatrix4(w), up = V(0, SK.cutY, 0).applyMatrix4(w), to = up.clone().add(o.off), q = new Q().setFromUnitVectors(sub(up, el).normalize(), sub(to, el).normalize()), s = o.slide || 0; w.premultiply(new M4().makeTranslation(-el.x, -el.y, -el.z)).premultiply(new M4().makeRotationFromQuaternion(q)).premultiply(new M4().makeTranslation(el.x, el.y, el.z)); const ax = sub(el, to).normalize().multiplyScalar(s); w.premultiply(new M4().makeTranslation(ax.x, ax.y, ax.z)); } }
      e.m[1].matrixWorld.copy(w);
    }
    return SK;
  };
  SK.crack('L', null); SK.crack('R', null); return SK;
}

// ---- a skull by itself: the warning in the steam of a cup --------------------------------------------------------------------------------------------------------------------------------------------------------
//   GH.at(p, { face: cam.quaternion, yaw, pitch, roll (degrees), s, jaw })   it looks into the camera, turned by yaw / pitch / roll; s 1 = the skull of a grown man
export function skullAlone(BX, { pal = {}, w = 2.6 } = {}) {
  const P0 = paintOf({ pal, w }), scene = new THREE.Scene(), L = []; scene.matrixWorldAutoUpdate = false;
  for (const name of ['cranium', 'upper', 'jaw', 'lower']) for (const q of [P0.face, P0.hull]) { const o = new THREE.Mesh(BX.P[name], q); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; scene.add(o); L.push([o, name === 'jaw' || name === 'lower']); }
  return { scene, update() { return this; }, at(p, { face = null, yaw = 0, pitch = 0, roll = 0, s = 1, jaw = 0 } = {}) {
    const q = new Q().setFromEuler(new THREE.Euler(pitch * DEG, yaw * DEG, roll * DEG, 'YXZ')); if (face) q.premultiply(face); const M = new M4().compose(p, q, V(s, s, s)), h = BX.hinge, J = M.clone().multiply(new M4().makeTranslation(h.x, h.y, h.z)).multiply(new M4().makeRotationX(jaw * DEG)).multiply(new M4().makeTranslation(-h.x, -h.y, -h.z));
    for (const [o, low] of L) o.matrixWorld.copy(low ? J : M); return this; } };
}

// ---- splinters of bone -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
export function splinters({ n = 26, seed = 5 } = {}) {
  const r = srand(seed), P0 = paintOf({ w: 2.4 }), scene = new THREE.Scene(), L = []; scene.matrixWorldAutoUpdate = false;
  for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), p = g.attributes.position, a = 0.35 + 0.4 * r(), c = 0.3 + 0.3 * r(); for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * a + 0.2 * p.getY(j), p.getY(j) * (1 + 0.6 * r() * 0), p.getZ(j) * c); g.computeVertexNormals(); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(p.count).fill(1), 1)); const m = [P0.face, P0.hull].map(q => { const o = new THREE.Mesh(g, q); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.frustumCulled = false; scene.add(o); return o; }), th = r() * 6.283, el = (r() - 0.35) * 2.2; L.push({ m, d: V(Math.cos(th) * Math.cos(el), Math.sin(el), Math.sin(th) * Math.cos(el)), v: 0.25 + 1.5 * r() ** 1.6, z: 0.004 + 0.013 * r() ** 2, w: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), s: 3 + 9 * r(), a: r() * 6 }); }
  return { scene, update() { return this; }, set(at, s, { dir = null, k = 1 } = {}) { for (const q of L) { const on = s >= 0; q.m.forEach(o => { o.visible = on; }); if (!on) continue; const d = q.d.clone(); if (dir) d.addScaledVector(dir, 0.6).normalize(); const u = 1 - Math.exp(-s * 5), p = at.clone().addScaledVector(d, q.v * u * 0.2 * k); p.y -= 0.6 * s * s; const M = new M4().compose(p, new Q().setFromAxisAngle(q.w, q.a + q.s * u * 1.4), V(q.z, q.z * 1.5, q.z).multiplyScalar(k)); q.m.forEach(o => { o.matrixWorld.copy(M); }); } return this; } };
}

// ---- the glass they are painted on ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
let GL = null; const LENS = new THREE.PerspectiveCamera();      // lens { at, to, k }: the point `at` of the picture (pixels) appears at `to`, k times as big, with sharp lines
export function glass() {
  const dr = globalThis.DRAFT || 1; if (!GL) { GL = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); GL.setPixelRatio(1); GL.setSize(Math.round(W / dr), Math.round(H / dr), false); GL.setClearColor(0, 0); GL.autoClear = false; }
  return { gl: GL, draw(g, cam0, list, { far = [1e3, 2e3], key = [-0.45, 0.72, 0.56], alpha = 1, x = 0, y = 0, lens = null } = {}) { let cam = cam0; if (lens) { cam = LENS.copy(cam0); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false; cam.matrixWorld.copy(cam0.matrixWorld); cam.matrixWorldInverse.copy(cam0.matrixWorldInverse); cam.setViewOffset(W, H, lens.at[0] - lens.to[0] / lens.k, lens.at[1] - lens.to[1] / lens.k, W / lens.k, H / lens.k); } COMMON.uFar.value.set(...far); COMMON.uKey.value.set(...key).normalize(); COMMON.uRes.value.set(W, H); GL.clear(); for (const s of list) { s.update(); GL.render(s.scene, cam); } g.save(); g.globalAlpha = alpha; g.drawImage(GL.domElement, x, y, W, H); g.restore(); } };
}
