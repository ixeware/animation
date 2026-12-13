// The sky over a city on a bay at sunset, for flying fights (clash10). What is far away is painted rather than lit, as in the
// reference style: a painted dome (gradient and sun in the shader, clouds and mountains on a canvas), a ground that paints its
// own streets, river, long shadows and a sea with the sun's glitter, towers that draw their own windows (gold on the sun side,
// the sky's lilac in the shade, some lit from inside) with inked edges, and toon clouds shaded peach, pink and lilac.
// The camera stays near the clash point SKY.C, 140 m over downtown; the sun is low over the sea (+Z).
//   sky.aim(point)  shadows of the cast round a point;  sky.update(t, camera, { boom: { t, k, R } })
import * as THREE from 'three';
import { canvasTex, srand, rr, lerp, clamp, smooth, TAU, DEG } from '../engine/util.js';
import { merged } from '../engine/geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const SKY = { C: V(0, 140, 0), sun: V(0.42, 0.205, 0.885).normalize(), grid: 12 * DEG, fog: 0.00045 };
export const coast = x => 950 + 140 * Math.sin(x / 610) + 60 * Math.sin(x / 230 + 1.3);
const C = h => new THREE.Color(h);
// one set of colours for everything that is painted: the dome, the haze, the water, the clouds (THREE.Color: linear)
const PAL = { zen: C('#16225A'), up: C('#2C4A96'), mid: C('#5E78C4'), low: C('#B395CB'), hor: C('#EDB0B0'), horSun: C('#FFD49C'), glow: C('#FF9F52'), core: C('#FFF1CF'), sea: C('#2E3F7C'),
  cl: C('#FFD2A6'), cm: C('#DE9AB2'), cs: C('#7479BE'), cb: C('#5A5DA2'), rim: C('#FFE2BC') };
export const SKYU = {
  uSun: { value: SKY.sun }, uZen: { value: PAL.zen }, uUp: { value: PAL.up }, uMid: { value: PAL.mid }, uLow: { value: PAL.low }, uHor: { value: PAL.hor }, uHorSun: { value: PAL.horSun },
  uGlow: { value: PAL.glow }, uCore: { value: PAL.core }, uFog: { value: SKY.fog }, uT: { value: 0 }, uFlash: { value: 0 },
  uBoom: { value: new THREE.Vector4(0, 140, 0, 0) }, uBoomCol: { value: C('#FFB36A') },
  // how the ground and the towers take the light (sunset defaults; dayLook() changes them)
  uGA: { value: V(0.36, 0.36, 0.55) }, uGS: { value: V(0.357, 0.231, 0.134) }, uLamp: { value: 2.5 },
  uTLit: { value: V(1.45, 1.02, 0.72) }, uTShd: { value: V(0.5, 0.52, 0.8) }, uWin: { value: 0.1 }, uGlass: { value: 0.72 }, uInk: { value: new THREE.Vector4(0.07, 0.05, 0.1, 0.85) },
};
// the look: sunset (default) or Miko's muted daylight. Call dayLook() before makeSky().
export const LOOK = { day: false };
export function dayLook() {
  if (LOOK.day) return; LOOK.day = true;
  const set = (k, h) => PAL[k].set(h);
  [['zen', '#3D649E'], ['up', '#5A7FB3'], ['mid', '#829DC2'], ['low', '#A8B8CD'], ['hor', '#BCC6D2'], ['horSun', '#D6D5CF'], ['glow', '#B9AE98'], ['core', '#FFFFFF'], ['sea', '#3F5872'],
   ['cl', '#E2E5E9'], ['cm', '#C9CFD8'], ['cs', '#97A2B3'], ['cb', '#768397'], ['rim', '#D9DEE6']].forEach(([k, h]) => set(k, h));
  SKY.sun.set(0.338, 0.616, 0.712).normalize(); SKY.fog = 0.0004; SKYU.uFog.value = SKY.fog;
  SKYU.uGA.value.set(0.5, 0.53, 0.6); SKYU.uGS.value.set(0.52, 0.5, 0.45); SKYU.uLamp.value = 0;
  SKYU.uTLit.value.set(1.18, 1.15, 1.08); SKYU.uTShd.value.set(0.56, 0.6, 0.7); SKYU.uWin.value = 0.0; SKYU.uGlass.value = 0.5; SKYU.uInk.value.set(0.11, 0.11, 0.13, 0.6);
  FACADE.forEach((c, i) => c.set(['#B9B0A4', '#8E959F', '#9C8B7E', '#7B8796', '#B3AEA8', '#646E7B'][i]));
}
const NOISE = /* glsl */`
  float hh( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float vn( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( mix( hh( i ), hh( i + vec3( 1, 0, 0 ) ), f.x ), mix( hh( i + vec3( 0, 1, 0 ) ), hh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                mix( mix( hh( i + vec3( 0, 0, 1 ) ), hh( i + vec3( 1, 0, 1 ) ), f.x ), mix( hh( i + vec3( 0, 1, 1 ) ), hh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;
export const SKY_GLSL = /* glsl */`
  uniform vec3 uSun, uZen, uUp, uMid, uLow, uHor, uHorSun, uGlow, uCore, uBoomCol; uniform float uFog, uT, uFlash; uniform vec4 uBoom;
  uniform vec3 uGA, uGS, uTLit, uTShd; uniform float uLamp, uWin, uGlass; uniform vec4 uInk;
  ${NOISE}
  vec3 skyCol( vec3 d, float disc ) {
    float h = max( d.y, 0.0 );
    vec2 hs = normalize( uSun.xz ), hd = normalize( d.xz + vec2( 1e-5, 0.0 ) );
    float sw = dot( hs, hd ) * 0.5 + 0.5;
    vec3 c = mix( mix( uHor, uHorSun, pow( sw, 2.2 ) ), uLow, smoothstep( 0.0, 0.14, h ) );
    c = mix( c, uMid, smoothstep( 0.1, 0.32, h ) ); c = mix( c, uUp, smoothstep( 0.28, 0.62, h ) ); c = mix( c, uZen, smoothstep( 0.58, 1.0, h ) );
    float ang = acos( clamp( dot( normalize( d ), uSun ), -1.0, 1.0 ) );
    c += uGlow * ( 0.5 * exp( -ang * 2.6 ) + 0.85 * exp( -ang * 9.0 ) ) * ( 1.0 - 0.5 * smoothstep( 0.0, 0.5, h ) );
    c += uCore * disc * ( smoothstep( 0.0115, 0.0095, ang ) * 5.0 + exp( -ang * 40.0 ) * 1.2 );
    return c;
  }
  vec3 fogged( vec3 col, vec3 P ) {
    vec3 dv = P - cameraPosition; float dist = length( dv );
    vec3 fc = skyCol( vec3( dv.x, 0.0, dv.z ) / max( length( dv.xz ), 1e-3 ), 0.0 );
    return mix( col, fc, 1.0 - exp( - uFog * uFog * dist * dist ) );
  }
  vec3 boomLight( vec3 P, vec3 N ) {
    if ( uBoom.w <= 0.0 ) return vec3( 0.0 );
    vec3 L = uBoom.xyz - P; float d = length( L );
    return uBoomCol * uBoom.w * ( 0.35 + 0.65 * max( dot( N, L / max( d, 1e-3 ) ), 0.0 ) ) / ( 1.0 + d * d / 90000.0 );
  }`;
// the same horizon colour in JS, for the fog of the lit (toon) materials
const _c = new THREE.Color(), _h = new THREE.Color();
function horizonJS(dx, dz) {
  const l = Math.hypot(dx, dz) || 1, hs = Math.hypot(SKY.sun.x, SKY.sun.z), sw = ((dx * SKY.sun.x + dz * SKY.sun.z) / (l * hs)) * 0.5 + 0.5;
  _h.copy(PAL.hor).lerp(PAL.horSun, Math.pow(sw, 2.2)); const ang = Math.acos(clamp((dx * SKY.sun.x + dz * SKY.sun.z) / l, -1, 1));
  return _c.copy(_h).add(PAL.glow.clone().multiplyScalar(0.5 * Math.exp(-ang * 2.6) + 0.85 * Math.exp(-ang * 9)));
}
const VERT = /* glsl */`
  varying vec3 vP; varying vec3 vN;
  void main() {
    vec4 p = vec4( position, 1.0 ); vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3( instanceMatrix ) * n;
    #endif
    vec4 w = modelMatrix * p; vP = w.xyz; vN = normalize( mat3( modelMatrix ) * n );
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

// ---- the dome: gradient and sun in the shader, the painting over it ------------------------------------------------------
const PW = 4096, PH = 1536, EL0 = -0.1, EL1 = Math.PI / 2;
const px = az => (0.5 + az / TAU) * PW, py = el => (1 - (el - EL0) / (EL1 - EL0)) * PH;
function paintDome() {
  return canvasTex(PW, PH, (g) => {
    const r = srand(91), sunAz = Math.atan2(SKY.sun.x, SKY.sun.z);
    const sunward = az => Math.cos(az - sunAz) * 0.5 + 0.5;
    const wrap = (x, fn) => { fn(x); if (x < 400) fn(x + PW); if (x > PW - 400) fn(x - PW); };
    const mix = (a, b, k) => { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, k).getHexString(); };
    // high cirrus: long thin strokes, pink on the sun side, lilac across from it
    for (let i = 0; i < 260; i++) {
      const az = rr(r, -Math.PI, Math.PI), el = rr(r, 18, 62) * DEG, len = rr(r, 120, 520), th = rr(r, 3, 12), k = sunward(az);
      g.globalAlpha = rr(r, 0.18, 0.45) * (0.6 + 0.4 * k) * (LOOK.day ? 0.6 : 1); g.fillStyle = LOOK.day ? mix('#E3E8F0', '#F7F7F5', k) : mix('#B4A6DC', '#F6B6BE', k);
      wrap(px(az), x => { g.beginPath(); g.ellipse(x, py(el), len, th * (1 - el / 1.6), rr(r, -0.06, 0.06), 0, TAU); g.fill(); });
    }
    // clouds over the sea, between us and the sun: dark lilac banks with gold edges
    for (let i = 0; i < 70; i++) {
      const az = sunAz + rr(r, -1.3, 1.3), el = rr(r, 2.2, 11) * DEG, w = rr(r, 90, 360), h = rr(r, 7, 22), near = Math.exp(-Math.abs(az - sunAz) * 2.2);
      wrap(px(az), x => {
        const y = py(el); g.globalAlpha = 0.85; g.fillStyle = LOOK.day ? mix('#B7C1CF', '#C9CFD8', near) : mix('#9B7FA8', '#C98C92', near); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill();
        g.globalAlpha = 0.55 + 0.4 * near; g.fillStyle = LOOK.day ? mix('#E9EDF2', '#F8F8F6', near) : mix('#F2B49A', '#FFE2A8', near); g.beginPath(); g.ellipse(x, y + h * 0.55, w * 0.92, h * 0.38, 0, 0, TAU); g.fill();
      });
    }
    // towers of cumulus over the land behind the city: lit full on by the low sun, lilac in their folds
    for (let i = 0; i < 9; i++) {
      const az = Math.PI + rr(r, -1.1, 1.1), H = rr(r, 120, 300), W0 = rr(r, 110, 260), x0 = px(az > Math.PI ? az - TAU : az), y0 = py(1.2 * DEG);
      for (const [col, off, a] of (LOOK.day ? [['#A3AEBF', 0, 0.95], ['#D2D8E1', -10, 0.9], ['#F5F6F8', -22, 0.85]] : [['#9D8DC4', 0, 0.95], ['#E4A8B8', -10, 0.9], ['#FFD3B4', -22, 0.85]])) {
        const rq = srand(200 + i); g.globalAlpha = a; g.fillStyle = col;
        for (let k = 0; k < 26; k++) { const u = rq(), rad = lerp(W0 * 0.5, W0 * 0.18, u) * rr(rq, 0.7, 1.1), x = x0 + rr(rq, -W0 * 0.6, W0 * 0.6) * (1 - u * 0.6), y = y0 - u * H; wrap(x, xx => { g.beginPath(); g.arc(xx + off * 0.3, y + off, Math.max(4, rad + off * 0.4), 0, TAU); g.fill(); }); }
      }
    }
    // mountains round the land side: two ridges, the far one paler
    for (const [col, top, seed, a] of (LOOK.day ? [['#A4B1C1', 3.4, 5, 0.9], ['#8593A6', 2.1, 9, 1]] : [['#A595C4', 3.4, 5, 0.9], ['#7E74A8', 2.1, 9, 1]])) {
      g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(0, py(-0.1));
      for (let x = 0; x <= PW; x += 8) {
        const az = (x / PW - 0.5) * TAU, land = smooth(clamp((Math.abs(az - sunAz) - 1.15) / 0.5)), u = x / PW * TAU;
        const h = top * land * (0.55 + 0.25 * Math.sin(u * 3 + seed) + 0.12 * Math.sin(u * 11 + seed * 2) + 0.08 * Math.sin(u * 29 + seed));
        g.lineTo(x, py((h - 0.6) * DEG));
      }
      g.lineTo(PW, py(-0.1)); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }, { mip: false });
}
function makeDome() {
  const tex = paintDome(); tex.minFilter = THREE.LinearFilter; tex.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...SKYU, uPaint: { value: tex } },
    vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `${SKY_GLSL} uniform sampler2D uPaint; varying vec3 vD;
      void main() {
        vec3 d = normalize( vD ); vec3 c = skyCol( d, 1.0 );
        float el = asin( clamp( d.y, -1.0, 1.0 ) ), az = atan( d.x, d.z );
        vec2 uv = vec2( fract( 0.5 + az / 6.2831853 ), 1.0 - ( el - ${EL0.toFixed(3)} ) / ${(EL1 - EL0).toFixed(5)} );
        if ( uv.y >= 0.0 && uv.y <= 1.0 ) { vec4 p = texture2D( uPaint, vec2( uv.x, 1.0 - uv.y ) ); c = mix( c, p.rgb, p.a ); }
        float ang = acos( clamp( dot( d, uSun ), -1.0, 1.0 ) );
        c += uGlow * exp( -ang * 9.0 ) * 0.35 + uBoomCol * uBoom.w * 0.0006 * max( dot( d, normalize( uBoom.xyz - cameraPosition ) ), 0.0 );
        gl_FragColor = vec4( c + uFlash, 1.0 );
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(8000, 96, 48), m); mesh.renderOrder = -10; mesh.frustumCulled = false;
  return mesh;
}

// ---- the city on the ground: streets in a grid turned by SKY.grid, a river, parks, long shadows to the north-west ---------------
const CW = 4096, CM = 6000;      // texture size, metres it covers
const toCity = (x, z) => { const c = Math.cos(-SKY.grid), s = Math.sin(-SKY.grid); return [x * c - z * s, x * s + z * c]; };
const fromCity = (a, b) => { const c = Math.cos(SKY.grid), s = Math.sin(SKY.grid); return [a * c - b * s, a * s + b * c]; };
export const BLOCK = { a: 110, b: 72, ave: 16, st: 9 };
function paintCity(lots) {
  return canvasTex(CW, CW, (g) => {
    const k = CW / CM, P = (x, z) => [(x / CM + 0.5) * CW, (0.5 - z / CM) * CW], r = srand(7);      // the texture's v runs with +z (flipY)
    const D = LOOK.day; g.fillStyle = D ? '#5E5F61' : '#6E6670'; g.fillRect(0, 0, CW, CW);
    // blocks (in the turned grid), each a patch of roofs; parks; the river
    g.save(); g.translate(CW / 2, CW / 2); g.scale(k, -k); g.rotate(SKY.grid);
    const N = 30;
    for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
      const a0 = i * BLOCK.a + BLOCK.ave / 2, b0 = j * BLOCK.b + BLOCK.st / 2, aw = BLOCK.a - BLOCK.ave, bw = BLOCK.b - BLOCK.st, park = r() < 0.06;
      g.fillStyle = park ? (D ? '#5E7A4A' : '#5B7550') : (D ? ['#858079', '#76787C', '#8A7A6D', '#6C737A', '#7D756D'] : ['#8E8478', '#7D7B84', '#9A7E6A', '#6F7A82', '#857368'])[Math.floor(r() * 5)]; g.fillRect(a0, b0, aw, bw);
      if (park) { g.fillStyle = D ? '#46613A' : '#486441'; for (let t = 0; t < 30; t++) { g.beginPath(); g.arc(a0 + r() * aw, b0 + r() * bw, rr(r, 2, 5), 0, TAU); g.fill(); } continue; }
      for (let t = 0; t < 4; t++) { g.fillStyle = `rgba(${r() < 0.5 ? (D ? '40,42,46' : '40,34,48') : (D ? '205,203,198' : '210,196,180')},${rr(r, 0.08, 0.22)})`; g.fillRect(a0 + r() * aw * 0.7, b0 + r() * bw * 0.7, rr(r, 12, 40), rr(r, 10, 30)); }
    }
    // streetlights along the avenues
    g.fillStyle = D ? 'rgba(0,0,0,0)' : '#FFD68C'; for (let i = -N; i < N; i++) for (let s = -N * BLOCK.b; s < N * BLOCK.b; s += 26) { g.fillRect(i * BLOCK.a + 1, s, 2.2, 2.2); g.fillRect(i * BLOCK.a - 3.2, s + 13, 2.2, 2.2); }
    g.restore();
    // long shadows of the towers away from the sun
    const sx = -SKY.sun.x / Math.hypot(SKY.sun.x, SKY.sun.z), sz = -SKY.sun.z / Math.hypot(SKY.sun.x, SKY.sun.z), sl = Math.hypot(SKY.sun.x, SKY.sun.z) / SKY.sun.y;
    g.fillStyle = D ? 'rgba(36,42,56,0.34)' : 'rgba(38,30,62,0.42)';
    for (const L of lots) { const len = Math.min(L.h * sl, 700), [x, y] = P(L.x, L.z), hw = Math.max(L.w, L.d) * 0.5 * k; g.beginPath(); g.moveTo(x - hw, y); g.lineTo(x + hw, y); g.lineTo(x + hw + sx * len * k, y - sz * len * k); g.lineTo(x - hw + sx * len * k, y - sz * len * k); g.closePath(); g.fill(); }
    // the river from the hills to the bay
    g.strokeStyle = D ? '#4E6377' : '#4A5C92'; g.lineWidth = 70 * k; g.lineCap = 'round'; g.beginPath();
    for (let t = 0; t <= 1; t += 0.02) { const z = lerp(-3000, 1100, t), x = 700 + 260 * Math.sin(t * 5.1) - 500 * t; const [X, Y] = P(x, z); t ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
  });
}
function makeGround(lots) {
  const tex = paintCity(lots); tex.anisotropy = 8;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...SKYU, uCity: { value: tex }, uSea: { value: PAL.sea } },
    vertexShader: VERT,
    fragmentShader: `${SKY_GLSL} uniform sampler2D uCity; uniform vec3 uSea; varying vec3 vP; varying vec3 vN;
      float coast( float x ) { return 950.0 + 140.0 * sin( x / 610.0 ) + 60.0 * sin( x / 230.0 + 1.3 ); }
      void main() {
        vec3 P = vP, Vv = normalize( cameraPosition - P ), col; float c = coast( P.x );
        if ( P.z > c ) {
          vec3 q = vec3( P.x * 0.045, uT * 0.35, P.z * 0.07 );
          vec3 N = normalize( vec3( ( vn( q ) - 0.5 ) * 0.22 + ( vn( q * 3.1 ) - 0.5 ) * 0.1, 1.0, ( vn( q + 7.0 ) - 0.5 ) * 0.22 + ( vn( q * 2.7 + 3.0 ) - 0.5 ) * 0.1 ) );
          vec3 R = reflect( -Vv, N ); float fr = 0.03 + 0.97 * pow( 1.0 - max( dot( N, Vv ), 0.0 ), 5.0 );
          col = mix( uSea, skyCol( normalize( vec3( R.x, abs( R.y ), R.z ) ), 0.0 ), fr );
          float s = max( dot( R, uSun ), 0.0 ); col += uGlow * ( pow( s, 260.0 ) * 18.0 + pow( s, 30.0 ) * 0.9 );
          col = mix( col, vec3( 0.85, 0.8, 0.8 ), ( 1.0 - smoothstep( 0.0, 7.0, P.z - c ) ) * 0.35 );
        } else {
          vec2 uv = P.xz / ${CM.toFixed(1)} + 0.5; vec3 t = texture2D( uCity, uv ).rgb;
          float far = smoothstep( 0.46, 0.5, max( abs( uv.x - 0.5 ), abs( uv.y - 0.5 ) ) );
          t = mix( t, vec3( 0.2, 0.18, 0.22 ) * ( 0.8 + 0.4 * vn( vec3( P.xz * 0.004, 0.0 ) ) ), far );
          float lamp = smoothstep( 0.7, 0.9, t.r ) * smoothstep( 0.45, 0.62, t.g ) * ( 1.0 - smoothstep( 0.32, 0.5, t.b ) );
          col = t * ( uGA + uGS ) + t * lamp * uLamp;
        }
        col += boomLight( P, vec3( 0.0, 1.0, 0.0 ) ) * ( P.z > c ? 0.3 : 1.0 );
        gl_FragColor = vec4( fogged( col, P ) + uFlash, 1.0 );
      }`,
  });
  const g = new THREE.PlaneGeometry(24000, 24000, 1, 1); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -5;
  return mesh;
}

// ---- towers: one instanced box, the windows, edges and light drawn by the shader ------------------------------------------------
function cityLots() {
  const r = srand(31), lots = [], keep = (x, z, h, w) => {
    if (z > coast(x) - 40 - w) return false;
    if (Math.abs(x) < 480 && Math.abs(z) < 48 + w && h > 82) return false;      // the flight lane over the avenue
    return true;
  };
  for (let i = -16; i < 16; i++) for (let j = -26; j < 18; j++) {
    const a0 = i * BLOCK.a + BLOCK.ave / 2, b0 = j * BLOCK.b + BLOCK.st / 2, aw = BLOCK.a - BLOCK.ave, bw = BLOCK.b - BLOCK.st;
    const [cx, cz] = fromCity(a0 + aw / 2, b0 + bw / 2), dist = Math.hypot(cx, cz), core = Math.exp(-((dist / 520) ** 2));
    if (dist > 1900 || r() < 0.05) continue;
    const n = core > 0.4 ? (r() < 0.5 ? 1 : 2) : 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const w = n === 1 ? aw * rr(r, 0.55, 0.8) : aw / n * rr(r, 0.6, 0.9), d = bw * rr(r, 0.5, 0.85);
      const a = a0 + (k + 0.5) * aw / n + rr(r, -3, 3), b = b0 + bw / 2 + rr(r, -4, 4);
      let h = lerp(rr(r, 9, 30), rr(r, 30, 100), core);
      if (core > 0.3 && r() < 0.16) h = rr(r, 150, 235);      // landmark towers, kept away from the clash
      const [x, z] = fromCity(a, b); if (h > 110 && Math.hypot(x, z) < 170) h = rr(r, 55, 100);
      if (!keep(x, z, h, Math.max(w, d) / 2)) h = Math.min(h, 80); if (!keep(x, z, h, Math.max(w, d) / 2)) continue;
      lots.push({ x, z, w, d, h, c: Math.floor(r() * 6), crown: h > 95 && r() < 0.7, mast: h > 150 && r() < 0.5 });
    }
  }
  return lots;
}
const FACADE = ['#C9B49A', '#8E97A8', '#A9876F', '#6F86A0', '#B8AFA6', '#566A86'].map(C);
function makeTowers(lots) {
  const list = [];
  for (const L of lots) {
    list.push([L.x, 0, L.z, L.w, L.h, L.d, L.c]);
    if (L.crown) list.push([L.x, L.h - 0.2, L.z, L.w * 0.66, L.h * 0.08 + 6, L.d * 0.66, L.c]);
    if (L.mast) list.push([L.x, L.h + L.h * 0.08 + 5.6, L.z, 1.2, 26, 1.2, 5]);
  }
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...SKYU },
    vertexShader: /* glsl */`
      varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vS; varying vec3 vC;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 ); vP = w.xyz;
        vN = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * normal );
        vL = position + vec3( 0.5, 0.0, 0.5 ); vS = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
        vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `${SKY_GLSL}
      varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vS; varying vec3 vC;
      float edge( float m, float fw ) { return 1.0 - smoothstep( fw * 0.6, fw * 1.8, m ); }
      void main() {
        vec3 N = normalize( vN ), P = vP, base = vC; float ndl = dot( N, uSun );
        vec3 lit = base * uTLit, shd = base * uTShd;
        float sunK = smoothstep( 0.02, 0.14, ndl ); vec3 col = mix( shd, lit, sunK );
        float top = step( 0.5, N.y ), dist = length( P - cameraPosition );
        if ( top < 0.5 ) {
          float across = abs( dot( N, vec3( 1.0, 0.0, 0.0 ) ) ) > abs( dot( N, vec3( 0.0, 0.0, 1.0 ) ) ) ? vL.z * vS.z : vL.x * vS.x;
          vec2 cell = vec2( across / 3.2, vL.y * vS.y / 3.6 ), f = fract( cell ), id = floor( cell );
          vec2 fw = fwidth( cell );
          float wx = smoothstep( 0.16 - fw.x, 0.16 + fw.x, f.x ) * ( 1.0 - smoothstep( 0.84 - fw.x, 0.84 + fw.x, f.x ) );
          float wy = smoothstep( 0.24 - fw.y, 0.24 + fw.y, f.y ) * ( 1.0 - smoothstep( 0.82 - fw.y, 0.82 + fw.y, f.y ) );
          float on = step( hh( vec3( id, floor( vS.x * 7.0 + vS.z * 3.0 ) ) ), uWin );
          vec3 R = reflect( normalize( P - cameraPosition ), N );
          vec3 glass = skyCol( normalize( vec3( R.x, max( R.y, 0.03 ), R.z ) ), 0.0 ) * uGlass;
          glass = mix( glass, vec3( 1.0, 0.8, 0.46 ) * 1.15, on * 0.8 );
          float k = smoothstep( 0.5, 0.9, max( fw.x, fw.y ) );
          col = mix( mix( col, glass, wx * wy * ( 1.0 - k ) ), mix( col, glass, 0.38 ), k );
          col *= mix( 0.55, 1.0, smoothstep( 0.0, 30.0, P.y ) );
          // inked edges: the corners of the block and the roof line
          float ex = min( vL.x, 1.0 - vL.x ) * vS.x, ez = min( vL.z, 1.0 - vL.z ) * vS.z, et = ( 1.0 - vL.y ) * vS.y;
          float m = abs( N.x ) > 0.5 ? min( ez, et ) : min( ex, et );
          col = mix( col, uInk.rgb, edge( m, fwidth( m ) ) * ( 1.0 - smoothstep( 300.0, 900.0, dist ) ) * uInk.a );
        } else {
          float m = min( min( vL.x, 1.0 - vL.x ) * vS.x, min( vL.z, 1.0 - vL.z ) * vS.z );
          col *= mix( 0.62, 0.95, smoothstep( 0.4, 1.4, m ) );
          col = mix( col, uInk.rgb, edge( m, fwidth( m ) ) * ( 1.0 - smoothstep( 300.0, 900.0, dist ) ) * uInk.a );
        }
        col += boomLight( P, N );
        gl_FragColor = vec4( fogged( col, P ) + uFlash, 1.0 );
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -SKY.grid);
  list.forEach(([x, y, z, w, h, d, c], i) => { M.compose(V(x, y - 2, z), q, V(w, h + 2, d)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, FACADE[c]); });
  mesh.frustumCulled = false;
  // hide the towers that stand in a line of sight (camera -> subject); segs: [[a, b], ...], none brings them all back
  const base = list.map((e, i) => { const m4 = new THREE.Matrix4(); mesh.getMatrixAt(i, m4); return m4; }), zero = new THREE.Matrix4().makeScale(0, 0, 0); let hidden = new Set();
  mesh.userData.clear = segs => {
    const now = new Set();
    for (const [a, b] of segs || []) {
      const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
      list.forEach(([x, y, z, w, h, d], i) => { const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / L2); if (Math.hypot(x - a.x - dx * u, z - a.z - dz * u) < 0.5 * Math.hypot(w, d) + 12 && a.y + (b.y - a.y) * u < y + h + 6) now.add(i); });
    }
    let dirty = false;
    for (const i of hidden) if (!now.has(i)) { mesh.setMatrixAt(i, base[i]); dirty = true; }
    for (const i of now) if (!hidden.has(i)) { mesh.setMatrixAt(i, zero); dirty = true; }
    hidden = now; if (dirty) mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

// ---- clouds: puffs of spheres with a flat base, toon-shaded in the sunset colours --------------------------------------------------
export function cloudMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...SKYU, uCl: { value: o.cl || PAL.cl }, uCm: { value: o.cm || PAL.cm }, uCs: { value: o.cs || PAL.cs }, uCb: { value: o.cb || PAL.cb }, uRim: { value: o.rim || PAL.rim },
      uHeat: { value: new THREE.Vector4(0, 0, 0, 0) }, uHeatCol: { value: C('#FF8A3C') }, uAlpha: { value: 1 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vC;
      void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xyz; vN = normalize( mat3( modelMatrix ) * normal ); vC = ( modelMatrix * vec4( 0.0, 0.1, 0.0, 1.0 ) ).xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${SKY_GLSL} uniform vec3 uCl, uCm, uCs, uCb, uRim, uHeatCol; uniform vec4 uHeat; uniform float uAlpha; varying vec3 vP; varying vec3 vN; varying vec3 vC;
      void main() {
        // shaded as one body (the normal bent towards the direction from the cloud's centre), so the puffs do not band one by one
        vec3 N = normalize( vN ), Vv = normalize( cameraPosition - vP ), Nb = normalize( mix( N, normalize( vP - vC ), 0.62 ) );
        float n = vn( vP * 0.05 ) * 0.6 + vn( vP * 0.16 ) * 0.4;
        float l = dot( Nb, uSun ) * 0.8 + ( n - 0.5 ) * 0.4 + 0.08;
        vec3 col = mix( uCs, uCm, smoothstep( -0.5, 0.02, l ) ); col = mix( col, uCl, smoothstep( 0.0, 0.42, l ) );
        col = mix( col, uCb, ( 1.0 - smoothstep( -0.7, 0.1, N.y ) ) * 0.5 );
        col = mix( col, uCl * 1.05, smoothstep( 0.5, 0.95, Nb.y ) * 0.3 );
        float rim = pow( 1.0 - max( dot( N, Vv ), 0.0 ), 3.0 );
        col += uRim * rim * ( 0.25 + 0.75 * max( dot( -Vv, uSun ), 0.0 ) ) * 0.7;
        if ( uHeat.w > 0.0 ) { vec3 L = uHeat.xyz - vP; float d = length( L ); col += uHeatCol * uHeat.w * max( dot( N, L / d ), 0.0 ) * smoothstep( 0.0, 1.0, 1.0 - d / ( 200.0 + uHeat.w * 30.0 ) ); }
        col += boomLight( vP, N ) * 0.9;
        gl_FragColor = vec4( fogged( col, vP ) + uFlash, uAlpha );
      }`,
    transparent: !!o.transparent, depthWrite: !o.transparent,
  });
}
// a cloud of n spheres in a dome over a flat base (radius 1 units: scale it)
const _ico = new THREE.IcosahedronGeometry(1, 3);
export function cloudGeo(seed, { n = 12, w = 1, h = 0.62, d = 0.8, flat = -0.25 } = {}) {
  const r = srand(seed), list = [];
  for (let i = 0; i < n; i++) {
    const u = i / n, a = r() * TAU, rad = lerp(0.62, 0.24, u) * rr(r, 0.8, 1.15), dist = lerp(0.0, 0.95, Math.sqrt(r())) * (1 - rad * 0.5);
    const g = _ico.clone(); g.scale(rad * w, rad * h * 1.6, rad * d); g.translate(Math.cos(a) * dist * w, lerp(0.05, 0.45, r()) * h * (1 - dist * 0.6), Math.sin(a) * dist * d * 0.9); list.push(g);
  }
  const g = merged(list), pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < flat) { const k = clamp((flat - pos.getY(i)) / 0.2); pos.setY(i, flat - 0.02 * k); nor.setXYZ(i, nor.getX(i) * (1 - k), -k - (1 - k) * Math.abs(nor.getY(i)), nor.getZ(i) * (1 - k)); }
  nor.needsUpdate = true; g.computeBoundingSphere(); return g;
}
function makeClouds() {
  const r = srand(55), mat = cloudMat(), list = [], grp = new THREE.Group();
  const add = (x, y, z, s, seed, o = {}) => { const m = new THREE.Mesh(cloudGeo(seed, o), mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r() * TAU; grp.add(m); list.push({ m, p0: m.position.clone(), s0: s, sy: 1 }); return m; };
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, d = rr(r, 130, 760), x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9, y = rr(r, 95, 250), s = rr(r, 18, 52);
    if (Math.abs(z) < s + 35 && Math.abs(x) < 520 && Math.abs(y - 140) < s * 0.7 + 45) continue;      // clear of both flight paths
    add(x, y, z, s, 100 + i);
  }
  for (let i = 0; i < 14; i++) { const x = rr(r, -460, 460), side = r() < 0.5 ? -1 : 1; add(x, rr(r, 105, 185), side * rr(r, 62, 120), rr(r, 9, 18), 300 + i, { n: 8 }); }      // small ones by the lanes
  return { grp, list, mat };
}

// ---- the location -------------------------------------------------------------------------------------------------------------------
export function makeSky() {
  const scene = new THREE.Scene(); scene.background = PAL.hor.clone(); scene.fog = new THREE.FogExp2(PAL.hor.clone(), SKY.fog);
  const dome = makeDome(); scene.add(dome);
  const lots = cityLots(), towers = makeTowers(lots); scene.add(makeGround(lots), towers);
  const clouds = makeClouds(); scene.add(clouds.grp);
  const hemi = LOOK.day ? new THREE.HemisphereLight('#C6D3EA', '#8C877D', 1.25) : new THREE.HemisphereLight('#9CA8EE', '#C9907A', 1.1), key = LOOK.day ? new THREE.DirectionalLight('#FFF3E3', 2.5) : new THREE.DirectionalLight('#FFD0A0', 2.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 60 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 3; scene.add(hemi, key, key.target);
  const aimAt = V(0, 140, 0);
  const sky = {
    scene, keyDir: SKY.sun.clone(), clouds, lots, key, hemi, far: 9000, extras: new THREE.Group(),
    aim(p, size = 5) { aimAt.copy(p); Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size }); key.shadow.camera.updateProjectionMatrix(); },
    focus() { key.target.position.copy(aimAt); key.position.copy(aimAt).addScaledVector(SKY.sun, 30); key.target.updateMatrixWorld(); key.updateMatrixWorld(); },
    // o.boom: { t: seconds since the clash, k: light, R: the shock front (m), flash }; o.push(m, i): extra motion of a cloud
    update(t, camera, o = {}) {
      camera.far = sky.far; dome.position.copy(camera.position);
      const fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), hc = horizonJS(fwd.x, fwd.z); scene.fog.color.copy(hc); scene.background.copy(hc);
      SKYU.uT.value = t; const b = o.boom || null; SKYU.uFlash.value = b ? (b.flash || 0) : 0; towers.userData.clear(o.clearT);
      SKYU.uBoom.value.set(SKY.C.x, SKY.C.y, SKY.C.z, b ? b.k || 0 : 0);
      for (const [i, c] of clouds.list.entries()) {
        c.m.position.copy(c.p0); c.m.scale.setScalar(c.s0); c.m.visible = true;
        if (b && b.R > 0) {
          const dv = c.p0.clone().sub(SKY.C), d = dv.length(), hit = clamp((b.R - d + c.s0) / (c.s0 * 2 + 60));
          if (hit > 0) { const e = 1 - Math.exp(-hit * 2.2); c.m.position.addScaledVector(dv.normalize(), e * (90 + c.s0)); c.m.scale.set(c.s0 * (1 + 0.35 * e), c.s0 * (1 - 0.45 * e), c.s0 * (1 + 0.35 * e)); }
          if (d < (b.burn || 0)) c.m.visible = false;
        }
        if (o.clear) { const [a, b2] = o.clear, ab = b2.clone().sub(a), u = clamp(c.m.position.clone().sub(a).dot(ab) / ab.lengthSq()), q = a.clone().addScaledVector(ab, u); if (q.distanceTo(c.m.position) < c.s0 * 1.25 + 8) c.m.visible = false; }      // keep a line of sight clear
        if (o.push) o.push(c, i);
      }
    },
  };
  scene.add(sky.extras);
  return sky;
}
