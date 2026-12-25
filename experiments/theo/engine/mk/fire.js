// Fire drawn by hand: a burst (a star of flame that breaks into lobes and holes), a tongue of flame out of a barrel. Cards that turn to the camera, with an ink line, white-hot inside.
//   const F = makeFire(); scene.add(F.mesh);   F.begin() ... F.burst(dt, { at, size, life, seed }) ... F.flash(dt, { at, dir, len, wide }) ... F.end()       every frame anew, dt: seconds since it went off
//   F.glow(g, K.px, k)   light round everything that burns, painted over the picture (2D)
import * as THREE from 'three';
import { LIGHT, rgb } from './cel.js';
import { clamp, lerp, srand } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = p => (p.isVector3 ? p : V(...p)), c3 = c => `vec3( ${rgb(c).toArray().map(x => x.toFixed(4)).join(', ')} )`;
// the colours of a fire: ink, deep, orange, yellow, white. night: seen in the dark; green: his own light
export const FIRE = { day: ['#3A1420', '#D8401E', '#FF7A1E', '#FFC533', '#FFFBE6'], blue: ['#16224E', '#2C66D8', '#4FA8F6', '#A8E4FF', '#FFFFFF'], green: ['#0D3A12', '#2FA81E', '#74E01E', '#CFFF5A', '#FFFFF0'] };
const VS = `attribute vec4 aP, aD, aS; varying vec2 vQ; varying vec4 vS; varying float vL;
void main() { vQ = position.xy; vS = aS; vL = aD.w; vec4 c = modelViewMatrix * vec4( aP.xyz, 1.0 ); float s = aP.w;
  if ( aD.w > 0.0 ) { vec3 d = ( modelViewMatrix * vec4( aD.xyz, 0.0 ) ).xyz; float l = length( d.xy ), f = max( l, 0.28 ); vec2 x = l > 1e-4 ? d.xy / l : vec2( 1.0, 0.0 ), y = vec2( - x.y, x.x ); float u = position.x * 0.5 + 0.5; c.xy += x * ( u - 0.06 ) * s * f + y * position.y * aD.w; c.z += d.z * u * s * 0.5; vQ.x = u; }
  else { float a = aS.w, k = cos( a ), n = sin( a ); c.xy += mat2( k, n, - n, k ) * position.xy * s; }
  c.xyz *= 1.0 - min( 0.2, s * 0.35 / max( 0.1, - c.z ) ); gl_Position = projectionMatrix * c; }`;
const FS = `uniform vec4 uMode; uniform vec3 uC[ 5 ]; varying vec2 vQ; varying vec4 vS; varying float vL;
float h1( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); } float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h2( i + vec2( 0.0, 1.0 ) ), h2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
void main() { float u = vS.x, sd = vS.y, e; vec3 col;
  if ( vL > 0.0 ) {      // a tongue: narrow at the barrel, widest at two fifths, torn towards its tip
    float x = vQ.x, y = vQ.y, w = pow( x + 0.02, 0.42 ) * pow( max( 0.0, 1.0 - x ), 0.75 ) * 1.55; float j = ( n2( vec2( x * 9.0 - u * 5.0 + sd * 7.0, y * 2.2 + sd ) ) - 0.5 ) * ( 0.34 + 0.9 * x ), sp = abs( fract( x * 3.4 + 0.35 * abs( y ) + sd ) - 0.5 ) * 0.5; float q = abs( y ) / max( 1e-3, w ) + j + sp * smoothstep( 0.02, 0.34, x ) - 0.12; q += smoothstep( 0.4, 1.0, u ) * ( 0.7 + 0.9 * n2( vec2( x * 6.0, y * 4.0 + sd ) ) ); if ( q > 0.92 || x > 0.985 ) discard; e = q;
    col = e > 0.8 ? uC[ 0 ] : e > 0.6 ? uC[ 1 ] : e > 0.42 ? uC[ 2 ] : e > 0.2 ? uC[ 3 ] : uC[ 4 ]; }
  else { vec2 p = vQ; float r = length( p ), a = atan( p.y, p.x ), n = 9.0 + floor( 5.0 * h1( sd ) ), t = a / 6.28318 * n, id = mod( floor( t ), n ), f = fract( t ), lg = 0.5 + 0.5 * h1( id * 3.1 + sd * 17.0 );
    float star = mix( 0.36, 1.0, pow( 1.0 - abs( f * 2.0 - 1.0 ), 1.7 ) * lg ), n3 = 5.0 + floor( 3.0 * h1( sd + 2.0 ) ), t3 = a / 6.28318 * n3 + sd, id3 = mod( floor( t3 ), n3 ), f3 = fract( t3 ), lobe = 0.62 + 0.27 * sqrt( max( 0.0, 1.0 - pow( abs( f3 * 2.0 - 1.0 ), 2.0 ) ) ) * ( 0.75 + 0.25 * h1( id3 + sd * 5.0 ) );
    float g = smoothstep( 0.16, 0.42, u ), R = mix( star, lobe, g ) * mix( 0.72, 1.0, smoothstep( 0.0, 0.22, u ) ); R += ( n2( p * 5.0 + sd * 9.0 ) - 0.5 ) * 0.12 * g; if ( r > R * 0.96 ) discard; e = r / R;
    float no = n2( p * 3.4 + sd * 3.0 + vec2( 0.0, - u * 1.6 ) ) * 0.62 + n2( p * 8.0 + sd ) * 0.38, hole = smoothstep( 0.42, 1.0, u ) * 1.08; if ( no * ( 0.6 + 0.4 * e ) < hole * 0.72 ) discard; float ed = no * ( 0.6 + 0.4 * e ) - hole * 0.72, hot = 1.0 - smoothstep( 0.0, 0.75, u ), sw = ( n2( vec2( a * 1.6 + sd, r * 4.0 - u * 3.0 ) ) - 0.5 ) * 0.34;
    float z = e + sw * g; col = z < 0.46 * hot + 0.04 ? uC[ 4 ] : z < 0.5 + 0.24 * hot ? uC[ 3 ] : z < 0.74 + 0.1 * hot ? uC[ 2 ] : uC[ 1 ]; if ( e > 0.955 - 0.03 * step( 0.4, r ) || ( hole > 0.02 && ed < 0.03 ) ) col = uC[ 0 ]; }
  if ( uMode.x > 1.5 ) col = dot( col, vec3( 0.4 ) ) > 0.45 ? vec3( 0.16, 0.12, 0.26 ) : vec3( 0.95 ); else if ( uMode.x > 0.5 ) col = dot( col, vec3( 0.4 ) ) > 0.45 ? vec3( 0.985, 0.975, 0.95 ) : vec3( 0.08, 0.06, 0.12 );
  gl_FragColor = vec4( col, 1.0 ); }`;
export function makeFire({ max = 220, colors = 'day' } = {}) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const A = {}; for (const n of ['aP', 'aD', 'aS']) g.setAttribute(n, A[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: { uMode: LIGHT.uMode, uC: { value: FIRE[colors].map(c => rgb(c)) } } }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; let n = 0, lit = [];
  const put = (p, s, d, l, u, seed, a) => { if (n >= max) return; A.aP.setXYZW(n, p.x, p.y, p.z, s); A.aD.setXYZW(n, d ? d.x : 0, d ? d.y : 0, d ? d.z : 0, l); A.aS.setXYZW(n, u, seed, 0, a); n++; }, F = { mesh, group: mesh };
  F.color = name => { m.uniforms.uC.value = FIRE[name].map(c => rgb(c)); return F; };
  F.begin = () => { n = 0; lit = []; return F; };
  // a ball of fire: at, size (m, its radius), life (s), rise (m/s)
  F.burst = (dt, { at, size = 1, life = 0.5, seed = 1, rise = 0.6, grow = 0.09 } = {}) => { if (dt < 0 || dt >= life) return F; const u = dt / life, k = 0.45 + 0.55 * (1 - Math.pow(1 - clamp(dt / grow), 3)) + 0.16 * u, p = v(at).clone(); p.y += rise * dt; put(p, size * k, null, 0, u, (seed * 0.618) % 1 * 9 + 0.13, seed * 2.4); lit.push([p, size * k, (1 - u) ** 1.5]); return F; };
  // a tongue of flame out of a barrel: at, dir, len, wide (m); two short ones leave its mouth sideways when side > 0
  F.flash = (dt, { at, dir, len = 3, wide = 0.8, life = 0.13, seed = 1, side = 0.45, up = [0, 1, 0] } = {}) => { if (dt < 0 || dt >= life) return F; const u = dt / life, k = 0.6 + 0.4 * (1 - Math.pow(1 - clamp(u / 0.3), 2)), d = v(dir).clone().normalize(), s = (seed * 0.618) % 1 * 7; put(v(at), len * k, d, wide * k, u, s, 0); if (side) { const x = V().crossVectors(d, v(up)).normalize(); for (const q of [-1, 1]) put(v(at), len * side * k, d.clone().multiplyScalar(0.35).addScaledVector(x, q).normalize(), wide * 0.5 * k, u, s + q * 0.37, 0); } lit.push([v(at).clone().addScaledVector(d, len * 0.3), len * 0.4 * k, (1 - u) ** 1.2]); return F; };
  // a flame that stands and goes on burning: t: any clock, at: its foot, h, wide (m), lean: how far its tip hangs over (x, per metre)
  F.stand = (t, { at, h = 1, wide = h * 0.36, lean = 0, seed = 1 } = {}) => { const k = 1 + 0.13 * Math.sin(t * 9.3 + seed * 2.1) + 0.07 * Math.sin(t * 17 + seed), d = V(lean + 0.1 * Math.sin(t * 5 + seed * 1.7), 1, 0).normalize(); put(v(at), h * k, d, wide * (2 - k), 0.2, 40 + (seed * 7.13) % 9 - t * 0.85, 0); lit.push([v(at).clone().add(V(0, h * 0.3, 0)), h * 0.4, 0.8]); return F; };
  // five of them on one foot
  F.bonfire = (t, { at, size = 1, seed = 1, lean = 0 } = {}) => { const p = v(at), r = srand(seed * 31 + 5); for (const [x, z, h] of [[-0.3, -0.1, 0.55], [0.32, -0.12, 0.66], [0, -0.04, 1], [-0.17, 0.08, 0.46], [0.2, 0.1, 0.36]]) F.stand(t, { at: V(p.x + x * size * lerp(0.6, 1, r()), p.y - 0.06 * size, p.z + z * size), h: h * size * lerp(0.85, 1.15, r()), wide: size * lerp(0.2, 0.3, r()) * (0.6 + 0.5 * h), lean: lean + x * 0.5, seed: seed * 5.3 + h * 9 }); return F; };
  F.end = () => { g.instanceCount = n; for (const a of Object.values(A)) a.needsUpdate = true; mesh.visible = n > 0; return F; };
  // warm light over the picture round every flame. px: K.px of the film, k: strength, most: how many of the largest
  F.glow = (c, px, k = 0.5, { color = '255,150,60', r = 3.2, most = 40, scale = null } = {}) => { c.save(); c.globalCompositeOperation = 'lighter'; const L = lit.slice(0, 400).map(([p, s, a]) => { const q = px(p), e = px(p.clone().add(V(0, s, 0))); return [q[0], q[1], Math.min(900, Math.hypot(e[0] - q[0], e[1] - q[1])) * r, a * k, q[2]]; }).filter(q => Number.isFinite(q[2]) && q[2] > 3 && q[4] !== false).sort((a, b) => b[2] - a[2]).slice(0, most); for (const [x, y, s, a] of L) { const h = c.createRadialGradient(x, y, 0, x, y, s); h.addColorStop(0, `rgba(${color},${a})`); h.addColorStop(0.4, `rgba(${color},${a * 0.34})`); h.addColorStop(1, `rgba(${color},0)`); c.fillStyle = h; c.fillRect(x - s, y - s, s * 2, s * 2); } c.restore(); void scale; };
  F.lit = () => lit; void lerp; void srand; return F.end();
}
