// Bending what is already drawn: a place in the world where the vertices of some materials give way. Used by cel(), hulls, pen strokes, eyes and the far crowd.
//   warpOn(N, 1)      this figure can be dented            DENT({ at, dir, depth, r, back, rip, phase, rim })     DENT(null)
//   warpOn(group, 2)  this ring of stands can be folded     BOWL({ fold, least, pleats, flat, bump: [hour, width in hours, height], tilt: [front, amount, width] })      BOWL(null)
// Only materials that were switched on carry the code; until a dent or a fold is set they look as before.
import * as THREE from 'three';

export const WARP = { uWpA: { value: new THREE.Vector4(0, 0, 0, 1) }, uWpB: { value: new THREE.Vector4(0, 0, 1, 0) }, uWpC: { value: new THREE.Vector4(0, 0, 0, 1) }, uBwA: { value: new THREE.Vector4(0, 1, 12, 1) }, uBwB: { value: new THREE.Vector4(0, 0.3, 0, 0) }, uBwC: { value: new THREE.Vector4(0, 0, 0.3, 0) } };
export const WARP_GLSL = /* glsl */`
  #if defined( WARP ) && WARP == 1
    uniform vec4 uWpA; uniform vec4 uWpB; uniform vec4 uWpC;      // A: place, radius; B: direction of the blow, depth; C: ripple height, its phase, rim, how far in it reaches
    void warp( inout vec3 w, inout vec3 n ) {
      if ( uWpB.w == 0.0 && uWpC.x == 0.0 ) return;
      vec3 q = w - uWpA.xyz, D = uWpB.xyz; float al = dot( q, D ); vec3 rd = q - D * al; float l = length( rd ) + 1e-5, u = l / uWpA.w; if ( u > 5.0 ) return; vec3 e = rd / l;
      float in1 = 1.0 - smoothstep( 0.15 * uWpC.w, uWpC.w, al ), f = exp( - u * u * 1.5 ) * in1, g = exp( - pow( ( u - 1.3 ) / 0.45, 2.0 ) ) * in1, rp = uWpC.x * sin( u * 7.5 - uWpC.y ) * smoothstep( 0.3, 1.1, u ) * exp( - u * 0.7 ) * in1;
      vec3 gr = e * ( - 3.0 * u / uWpA.w * f * uWpB.w ); n = normalize( n - gr * dot( D, n ) - e * ( uWpC.x * 7.5 / uWpA.w * cos( u * 7.5 - uWpC.y ) * smoothstep( 0.3, 1.1, u ) * exp( - u * 0.7 ) * in1 ) * 0.7 );
      w += D * ( uWpB.w * f ) + e * ( uWpC.z * g ) + n * rp;
    }
  #elif defined( WARP ) && WARP == 2
    uniform vec4 uBwA; uniform vec4 uBwB; uniform vec4 uBwC; varying vec3 vWp0; varying vec3 vWp1;      // A: how far the fan is shut, the least it is pressed to, pleats on each side, how flat it gets; B: angle of a bump, its width, height; C: angle a tilt has reached, how much, width of its front
    void warp( inout vec3 w, inout vec3 n ) {
      vWp0 = w; float r = length( w.xz ), a = atan( w.x, w.z ); const float PI1 = 3.14159265;      // 0 at six o'clock, +-PI at twelve
      if ( uBwB.z != 0.0 ) { float d = mod( a - uBwB.x + PI1, 2.0 * PI1 ) - PI1, b = exp( - d * d / ( uBwB.y * uBwB.y ) ), k = smoothstep( 22.6, 27.0, r ); w.y += uBwB.z * b * k; vec3 et = vec3( cos( a ), 0.0, - sin( a ) ); n = normalize( n - et * ( n.y * uBwB.z * k * b * ( - 2.0 * d / ( uBwB.y * uBwB.y ) ) / r ) ); }
      if ( uBwC.y != 0.0 ) { float t = smoothstep( uBwC.x, uBwC.x + uBwC.z, abs( a ) ), an = uBwC.y * t, c = cos( an ), s = sin( an ), x = r - 23.0, y = w.y - 2.6; if ( x > 0.0 ) { vec2 er = w.xz / r; float x2 = x * c + y * s, y2 = - x * s + y * c; w.xz = er * ( 23.0 + x2 ); w.y = 2.6 + y2; float nr = dot( n.xz, er ); vec2 nt = n.xz - er * nr; float nr2 = nr * c + n.y * s; n.y = - nr * s + n.y * c; n.xz = nt + er * nr2; r = length( w.xz ); } }
      if ( uBwA.x > 0.0 ) {
        float s = mix( 1.0, uBwA.y, uBwA.x ), t = a / PI1 * uBwA.z, cell = clamp( floor( t ), - uBwA.z, uBwA.z - 1.0 ), cen = ( cell + 0.5 ) / uBwA.z * PI1, u = ( a - cen ) * r, dr = mod( cell, 2.0 ) < 0.5 ? 1.0 : - 1.0, sn = sqrt( max( 0.0, 1.0 - s * s ) ) * dr;
        float y = w.y * mix( 1.0, uBwA.w, uBwA.x ), u2 = u * s - y * sn, y2 = u * sn + y * s + abs( sn ) * r * PI1 / uBwA.z * 0.5, a2 = cen * s + u2 / r; vec3 er = vec3( sin( a ), 0.0, cos( a ) ), et = vec3( cos( a ), 0.0, - sin( a ) ); float nr = dot( n, er ), nt = dot( n, et ), nt2 = nt * s - n.y * sn, ny2 = nt * sn + n.y * s;
        w = vec3( sin( a2 ) * r, y2, cos( a2 ) * r ); n = vec3( sin( a2 ), 0.0, cos( a2 ) ) * nr + vec3( cos( a2 ), 0.0, - sin( a2 ) ) * nt2 + vec3( 0.0, ny2, 0.0 );
      }
      vWp1 = w;
    }
  #endif`;
// for the fragment shader: where the fan opens, whatever was joined across the gap is torn (a triangle pulled out to more than twice its size)
export const TEAR_GLSL = /* glsl */`
  #if defined( WARP ) && WARP == 2
    uniform vec4 uBwA; varying vec3 vWp0; varying vec3 vWp1;
    void tear() { if ( uBwA.x > 0.0 ) { vec3 p = dFdx( vWp0 ), q = dFdx( vWp1 ), p2 = dFdy( vWp0 ), q2 = dFdy( vWp1 ); if ( dot( q, q ) > 5.0 * dot( p, p ) || dot( q2, q2 ) > 5.0 * dot( p2, p2 ) ) discard; } }
  #else
    void tear() { }
  #endif
`;

// switch the code on in every material below; a second call costs nothing
export function warpOn(root, kind = 1) {
  const go = o => o?.traverse?.(m => { for (const x of [].concat(m.material || [])) if (x.isShaderMaterial && x.uniforms?.uWpA && x.defines?.WARP !== kind) { x.defines = { ...(x.defines || {}), WARP: kind }; x.needsUpdate = true; } });
  for (const g of [root.root || root.group || root, root.extra3d]) go(g); return root;
}
// a blow that sinks in slowly. at: where it lands, dir: which way it pushes, depth and r in metres, back: how far inside it is still felt, rip: height of the ripples that run away from it, phase: how far they have run, rim: the swelling round it
export const DENT = o => { const A = WARP.uWpA.value, B = WARP.uWpB.value, C = WARP.uWpC.value; if (!o) { B.w = 0; C.set(0, 0, 0, 1); return; } const a = o.at.toArray ? o.at.toArray() : o.at, d = new THREE.Vector3(...(o.dir.toArray ? o.dir.toArray() : o.dir)).normalize(); A.set(...a, o.r ?? 0.07); B.set(d.x, d.y, d.z, o.depth ?? 0.03); C.set(o.rip ?? 0, o.phase ?? 0, o.rim ?? 0.006, o.back ?? 0.2); };
const ang = h => { let a = Math.PI - h * Math.PI / 6; return ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; };      // an hour of the dial as the angle of the shader
export const BOWL = o => { const A = WARP.uBwA.value, B = WARP.uBwB.value, C = WARP.uBwC.value; if (!o) { A.set(0, 1, 12, 1); B.set(0, 0.3, 0, 0); C.set(0, 0, 0.3, 0); return; } A.set(o.fold ?? 0, o.least ?? 0.16, o.pleats ?? 12, o.flat ?? 0.5); if (o.bump) B.set(ang(o.bump[0]), o.bump[1] * Math.PI / 6, o.bump[2], 0); else B.set(0, 0.3, 0, 0); if (o.tilt) C.set(...o.tilt, 0); else C.set(0, 0, 0.3, 0); };
