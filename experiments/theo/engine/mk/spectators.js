// The far crowd: thousands of small pictures of people (assets/mk/crowd_atlas.png, drawn by episodes/crowdatlas from the people of crowd.js), one quad each,
// turned to the camera. Columns are people, rows are what they do.
// The top 2 % of a picture is cut off: the shoes of the row above in the atlas begin there.
//   const P = await makeSpectators(seats);  P.set({ t, feel: 'hum', feel2: 'shock', mix: 0..1, sway, bob })      mix: how many of them have gone over to feel2;  hole: [x, y, z, r] nobody sits there
import * as THREE from 'three';
import { LIGHT, rgb } from './cel.js';
import { WARP_GLSL } from './warp.js';
import { srand } from '../util.js';

export const ATLAS = { cols: 20, rows: 8, cw: 128, ch: 176, px: 74, feel: ['calm', 'awe', 'cheer', 'shield', 'shock', 'hum', 'heart', 'duck'] };      // px: pixels of the picture for a metre
const VS = /* glsl */`attribute vec4 aAt; attribute vec4 aWho; attribute vec2 aSec; uniform float uLid[ 12 ]; uniform float uTime; uniform vec4 uFeel; uniform vec4 uMove; uniform vec4 uHole; varying vec2 vU; varying float vD; varying vec3 vT; ${WARP_GLSL}      // aAt: place, turn; aWho: column, phase, tint, size
  void main() {
    vec3 c = aAt.xyz, up0 = vec3( 0.0, 1.0, 0.0 );
    #ifdef WARP
      warp( c, up0 );
    #endif
    float ph = aWho.y, on = step( ph, uFeel.z * 1.001 ) * step( 0.0001, uFeel.z ), row = mix( uFeel.x, uFeel.y, on );
    vec4 mv0 = viewMatrix * modelMatrix * vec4( c, 1.0 ); vec3 R = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), U = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ); vec3 up = normalize( mix( up0, U, clamp( ( 0.75 - U.y ) * 1.6, 0.0, 0.75 ) ) ); vec3 side = normalize( vec3( R.x, 0.0, R.z ) + 1e-5 );
    float w = ${(ATLAS.cw / ATLAS.px).toFixed(3)} * aWho.w, h = ${(ATLAS.ch / ATLAS.px).toFixed(3)} * aWho.w, y = uv.y * 0.98; vec3 p = c + side * ( position.x * w + uMove.x * y * y * sin( uTime * 2.6 + aAt.w ) ) + up * y * h; p.y += uMove.y * abs( sin( uTime * 9.0 + ph * 40.0 ) ) + uMove.z * max( 0.0, sin( uTime * 5.0 - aAt.w * 3.0 ) );
    vU = vec2( ( aWho.x + 0.5 + ( uv.x - 0.5 ) * ( ph > 0.5 ? -1.0 : 1.0 ) ) / ${ATLAS.cols.toFixed(1)}, 1.0 - ( row + 1.0 - y ) / ${ATLAS.rows.toFixed(1)} ); vT = mix( vec3( 1.0 ), 0.86 + 0.28 * fract( vec3( aWho.z * 7.1, aWho.z * 13.7, aWho.z * 5.3 ) ), 0.8 * smoothstep( 6.0, 20.0, -mv0.z ) ); float lid = 0.0; for ( int i = 0; i < 12; i ++ ) if ( float( i ) == aSec.x ) lid = uLid[ i ]; vT *= mix( vec3( 1.0 ), vec3( 0.6, 0.53, 0.74 ), lid * aSec.y );
    if ( uHole.w > 0.0 && distance( c, uHole.xyz ) < uHole.w ) p = vec3( 0.0, -999.0, 0.0 );      // empty seats round a place
    vec4 mv = viewMatrix * modelMatrix * vec4( p, 1.0 ); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const FS = /* glsl */`uniform sampler2D t; uniform vec3 uFogCol; uniform vec4 uFogD; uniform vec4 uMode; uniform vec3 uTint; varying vec2 vU; varying float vD; varying vec3 vT;
  void main() { vec4 c = texture2D( t, vU ); if ( c.a < 0.42 ) discard; vec3 o = c.rgb / max( c.a, 0.01 ) * vT * uTint; float l = dot( o, vec3( 0.3, 0.59, 0.11 ) ); o = mix( o, uFogCol, clamp( ( vD - uFogD.x ) / uFogD.y, 0.0, 1.0 ) * uFogD.z );
    if ( uMode.x > 1.5 ) o = mix( vec3( 0.06, 0.045, 0.11 ), vec3( 0.19, 0.145, 0.3 ), smoothstep( 0.4, 0.6, l ) ); else if ( uMode.x > 0.5 ) o = mix( vec3( 0.05, 0.04, 0.07 ), vec3( 0.985, 0.975, 0.95 ), smoothstep( 0.22, 0.3, l ) ); gl_FragColor = vec4( o, 1.0 ); }`;
let tex = null;
export const atlas = () => (tex ||= new Promise((ok, no) => new THREE.TextureLoader().load(new URL('../../assets/mk/crowd_atlas.png', import.meta.url).href, t => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; ok(t); }, undefined, no)));
export async function makeSpectators(seats, { seed = 1 } = {}) {
  const t = await atlas(), n = seats.length, r = srand(seed), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), W = new Float32Array(n * 4), Q = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  let last = -1, last2 = -1; seats.forEach((s, i) => { let c = Math.floor(r() * ATLAS.cols); for (let k = 0; k < 6 && (c % 10 === last % 10 || c % 10 === last2 % 10); k++) c = Math.floor(r() * ATLAS.cols); last2 = last; last = c; A.set([s.x, s.y, s.z, Math.atan2(s.x, s.z)], i * 4); W.set([c, r(), r(), 0.92 + 0.16 * r()], i * 4); Q.set([s.sec ?? 0, s.dim ?? 0], i * 2); }); g.setAttribute('aSec', new THREE.InstancedBufferAttribute(Q, 2));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aWho', new THREE.InstancedBufferAttribute(W, 4)); g.instanceCount = n; const u = { ...LIGHT, t: { value: t }, uFeel: { value: new THREE.Vector4(0, 0, 0, 0) }, uMove: { value: new THREE.Vector4(0, 0, 0, 0) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uTint: { value: rgb('#ffffff') }, uLid: { value: new Array(12).fill(1) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, side: THREE.DoubleSide })); m.frustumCulled = false; const G = new THREE.Group(); G.add(m); const id = f => (typeof f === 'number' ? f : Math.max(0, ATLAS.feel.indexOf(f)));
  return { group: G, mesh: m, n, set({ t: time = 0, feel = 'calm', feel2 = null, mix = 0, sway = 0, bob = 0, wave = 0, tint = '#ffffff', lids = null, hole = null } = {}) { u.uHole.value.set(...(hole || [0, 0, 0, 0])); if (lids) u.uLid.value = lids; u.uTime.value = time; u.uFeel.value.set(id(feel), id(feel2 ?? feel), mix, 0); u.uMove.value.set(sway * 0.16, bob, wave, 0); rgb(tint, u.uTint.value); } };
}
