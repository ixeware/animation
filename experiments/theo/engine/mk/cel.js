// The drawn look, third version ("mk"): flat cel paint, a hard cast shadow, thick ink. Everything is painted in display colours
// (sRGB numbers as they appear on screen, no tone mapping), so a hex in a palette is the hex in the frame.
//   LIGHT   one key direction for the whole scene; a surface is either lit or in shade (N.L step x a hard-edged shadow map).
//           Shade = the surface colour x a violet tint, or the material's own shade colour. A warm patch (rim) can sit on forms
//           turned to a second direction, also with a hard edge. Fog = mix to the air's colour by distance.
//   cel()   the paint: { color, shade, map, at, soft, vcol, rim, flat, side, alpha }
//   hull()  the outline of a closed form: its back faces pushed out along the normal; width in metres, clamped in pixels
// Works on plain, instanced and skinned meshes. The shadow map is rendered by engine/mk/stage.js from meshes on SHADOW_LAYER.
import * as THREE from 'three';
import { WARP, WARP_GLSL, TEAR_GLSL } from './warp.js';

export const SHADOW_LAYER = 3, GLOW_LAYER = 6;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// '#rrggbb' | [r, g, b] -> display colour as a vector (no colour management: what is written is what is seen)
export function rgb(c, out = v3()) {
  if (c && c.isVector3) return out.copy(c);
  if (Array.isArray(c)) return out.set(c[0], c[1], c[2]);
  const n = parseInt(String(c).slice(1), 16); return out.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
export const hexOf = v => '#' + [v.x, v.y, v.z].map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
export const mixc = (a, b, k) => rgb(a).lerp(rgb(b), k);
export const mulc = (a, b) => rgb(a).multiply(rgb(b));

// ---- shared by every material -------------------------------------------------------------------------------------------------
export const LIGHT = {
  uKey: { value: v3(0.4, 0.8, 0.45).normalize() },
  uLitTint: { value: v3(1, 1, 1) }, uShadeTint: { value: v3(0.62, 0.55, 0.8) }, uSil: { value: new THREE.Vector4(0, 0, 0, 0) },      // uSil: silhouettes, the colour all shade goes to, how much
  uRimDir: { value: v3(-0.8, 0.3, 0.2).normalize() }, uRimCol: { value: v3(1, 0.62, 0.3) }, uRimK: { value: 0 }, uRimAt: { value: new THREE.Vector4(0.45, 0.2, 0.35, 0) }, uRimP: { value: new THREE.Vector4(0, 0, 0, 0) }, uRimS: { value: new THREE.Vector4(0, 0, 0, 0) },      // uRimAt: how far round the edge, how far from the lamp, how much of the lamp's own colour; uRimS: a ball (centre, share) that stands in for a head, so the lamp paints one patch on a face instead of a map of its dents
  uFogCol: { value: v3(0.8, 0.8, 0.9) }, uFogD: { value: new THREE.Vector4(1e6, 1, 0, 0) },      // starts at (m), length (m), most, -
  uShMap: { value: null }, uShMat: { value: new THREE.Matrix4() }, uShP: { value: new THREE.Vector4(0, 1 / 2048, 0.02, 0.0006) },      // on, texel, normal bias (m), depth bias
  ...WARP,
  uHero: { value: new THREE.Vector4(0, 0.05, 400, 0) }, uHeroZ: { value: null },      // the pass that draws the mask of a sticker (engine/mk/sticker.js): on, near, far; the depth of the finished scene
  uPx: { value: 1 / 1080 }, uTime: { value: 0 }, uMode: { value: new THREE.Vector4(0, 0.8, 0.16, 0) },      // uPx: (2 tan(fov / 2)) / H: metres per pixel at 1 m
};

const SHADOW = /* glsl */`
  uniform highp sampler2DShadow uShMap; uniform mat4 uShMat; uniform vec4 uShP;
  float sunAt( vec3 wp, vec3 n ) {
    if ( uShP.x < 0.5 ) return 1.0;
    vec3 q = ( uShMat * vec4( wp + n * uShP.z, 1.0 ) ).xyz * 0.5 + 0.5;
    if ( q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0 ) return 1.0;
    float z = q.z - uShP.w, t = uShP.y, s = 0.0;
    s += texture( uShMap, vec3( q.xy + vec2( -0.75, -0.75 ) * t, z ) ); s += texture( uShMap, vec3( q.xy + vec2( 0.75, -0.75 ) * t, z ) );
    s += texture( uShMap, vec3( q.xy + vec2( -0.75, 0.75 ) * t, z ) ); s += texture( uShMap, vec3( q.xy + vec2( 0.75, 0.75 ) * t, z ) );
    s *= 0.25; float w = clamp( fwidth( s ) * 0.7, 0.06, 0.5 );
    return smoothstep( 0.5 - w, 0.5 + w, s );
  }`;
const FOG = /* glsl */`uniform vec3 uFogCol; uniform vec4 uFogD; vec3 air( vec3 c, float d ) { return mix( c, uFogCol, clamp( ( d - uFogD.x ) / uFogD.y, 0.0, 1.0 ) * uFogD.z ); }`;

// a drawn frame at the moment of a hit. uMode.x: 1 ink on paper (shade: grey uMode.y; colours darker than uMode.z stay black), 2 white lines on night
export const MODE = /* glsl */`uniform vec4 uMode;
  vec3 manga( vec3 c, vec3 base, float lit ) { if ( uMode.x < 0.5 ) return c; float L = dot( base, vec3( 0.3, 0.59, 0.11 ) );
    if ( uMode.w > 0.5 && base.r - base.b > 0.42 && base.r > 0.55 && base.g > base.r * 0.4 && base.g - base.b > 0.18 ) return base * mix( 0.72, 1.0, lit );      // the one colour that stays (uMode.w: 1): his orange stripe; red print and skin go to paper
    if ( uMode.x < 1.5 ) return L < uMode.z ? mix( vec3( 0.05, 0.04, 0.07 ), vec3( 0.2, 0.18, 0.24 ), lit * step( 0.08, L ) ) : mix( vec3( uMode.y ), vec3( 0.985, 0.975, 0.95 ), lit );
    return mix( vec3( 0.06, 0.045, 0.11 ), vec3( 0.19, 0.145, 0.3 ), lit ) * ( 0.7 + 0.5 * L ); }
  vec3 mangaInk( vec3 c ) { return uMode.x < 0.5 ? c : uMode.x < 1.5 ? vec3( 0.05, 0.04, 0.07 ) : vec3( 0.98, 0.96, 0.92 ); }`;

// a hero drawn as a sticker: every vertex knows its part (head, hair, trunk, an arm, a leg, a finger), and in the mask pass the paint gives part, distance, 1
// instead of a colour; an outline gives minus its part. What stands before the hero in the finished scene hides him there too
const HERO_V = /* glsl */`
  #ifdef HERO
    flat varying float vPart; uniform float uPart;
    #ifdef USE_SKINNING
      uniform float uParts[ 72 ];
      float partOf() { float i = skinIndex.x, w = skinWeight.x; if ( skinWeight.y > w ) { i = skinIndex.y; w = skinWeight.y; } if ( skinWeight.z > w ) { i = skinIndex.z; w = skinWeight.z; } if ( skinWeight.w > w ) i = skinIndex.w; return uParts[ int( i + 0.5 ) ]; }
    #else
      float partOf() { return uPart; }
    #endif
  #endif`;
const HERO_F = /* glsl */`
  #ifdef HERO
    flat varying float vPart; uniform vec4 uHero; uniform sampler2D uHeroZ;
    void heroMask( float d, float s ) { float z = texelFetch( uHeroZ, ivec2( gl_FragCoord.xy ), 0 ).x, e = uHero.y * uHero.z / ( uHero.z - z * ( uHero.z - uHero.y ) ); if ( d > e * 1.01 + 0.02 ) discard; gl_FragColor = vec4( s * vPart, d, 1.0, 1.0 ); }
  #endif`;
// what shines by itself (emit()): in the light pass of engine/mk/stage.js (uHero.x: 2, uHero.w: pixels of the finished scene per pixel of the pass) it is drawn alone, hidden by whatever stands before it; blurred, that is the glow round it
const EMIT_F = /* glsl */`
  #ifdef EMIT
    uniform vec4 uEmit;
    #ifndef HERO
      uniform vec4 uHero; uniform sampler2D uHeroZ;
    #endif
    void emission( vec3 c, float d ) { float z = texelFetch( uHeroZ, ivec2( gl_FragCoord.xy * uHero.w ), 0 ).x, e = uHero.y * uHero.z / ( uHero.z - z * ( uHero.z - uHero.y ) ); if ( d > e * 1.012 + 0.03 || uEmit.a <= 0.0 ) discard; gl_FragColor = vec4( ( uEmit.r < 0.0 ? c : uEmit.rgb ) * uEmit.a, uEmit.a ); }
  #endif`;

// world position and normal of the vertex, for plain, instanced and skinned meshes
export const VERT_WORLD = /* glsl */`
  #include <skinning_pars_vertex>
  ${WARP_GLSL}
  void worldVert( in vec3 pos, in vec3 nor, out vec4 wp, out vec3 wn ) {
    vec4 p = vec4( pos, 1.0 ); vec3 n = nor;
    #ifdef USE_SKINNING
      mat4 bx = getBoneMatrix( skinIndex.x ), by = getBoneMatrix( skinIndex.y ), bz = getBoneMatrix( skinIndex.z ), bw = getBoneMatrix( skinIndex.w );
      mat4 sm = skinWeight.x * bx + skinWeight.y * by + skinWeight.z * bz + skinWeight.w * bw;
      sm /= max( dot( skinWeight, vec4( 1.0 ) ), 1e-4 );      // weights kept in bytes add up to 254..256: far from the middle of the world that alone moved a corner by centimetres (a maze of shadows on a white jacket)
      sm = bindMatrixInverse * sm * bindMatrix; p = sm * p; n = ( sm * vec4( n, 0.0 ) ).xyz;
    #endif
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3( instanceMatrix ) * n;
    #endif
    wp = modelMatrix * p; wn = mat3( modelMatrix ) * n;
    #ifdef WARP
      warp( wp.xyz, wn );
    #endif
  }`;

const VS = /* glsl */`
  varying vec3 vN; varying vec3 vW; varying vec3 vC; varying vec2 vUv; varying float vD;
  #ifdef VCOL
    attribute vec3 aCol;
  #endif
  #ifdef VOWN
    attribute vec3 aOwn; varying vec3 vO;
  #endif
  #ifdef SHADE_ATTR
    attribute float aShade; varying float vShade;
  #endif
  #ifdef DYE
    attribute vec3 aR; attribute vec2 aF; varying vec3 vR; varying vec2 vF;
  #endif
  ${VERT_WORLD}
  ${HERO_V}
  void main() {
    vec4 wp; vec3 wn; worldVert( position, normal, wp, wn );
    #ifdef HERO
      vPart = partOf();
    #endif
    #ifdef DYE
      vR = aR; vF = aF;
    #endif
    vN = wn; vW = wp.xyz; vUv = uv; vC = vec3( 1.0 );
    #ifdef VCOL
      vC = aCol;
    #endif
    #ifdef VOWN
      vO = aOwn;
    #endif
    #ifdef SHADE_ATTR
      vShade = aShade;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC *= instanceColor.rgb;
      #ifdef VOWN
        vO *= instanceColor.rgb;
      #endif
    #endif
    vec4 mv = viewMatrix * wp; vD = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const FS = /* glsl */`
  uniform vec3 uKey; uniform vec3 uLitTint; uniform vec3 uShadeTint; uniform vec4 uSil; uniform vec3 uRimDir; uniform vec3 uRimCol; uniform float uRimK; uniform vec4 uRimAt; uniform vec4 uRimP; uniform vec4 uRimS;
  uniform vec3 uColor; uniform vec4 uShade; uniform vec4 uTone; uniform vec4 uRimM; uniform float uAlpha; uniform vec4 uOver; uniform vec3 uCav;
  varying vec3 vN; varying vec3 vW; varying vec3 vC; varying vec2 vUv; varying float vD;
  #ifdef MAP
    uniform sampler2D map; uniform vec4 uMapT;
  #endif
  #ifdef SHADE_ATTR
    varying float vShade;
  #endif
  #ifdef VOWN
    varying vec3 vO;
  #endif
  #ifdef MASK
    uniform sampler2D uMask;
  #endif
  #ifdef CAST
    uniform vec4 uCast; uniform vec3 uCastD;
  #endif
  ${SHADOW}
  ${FOG}
  ${MODE}
  float stepAA( float e, float x, float s ) { float w = max( fwidth( x ) * 0.75, s ); return smoothstep( e - w, e + w, x ); }
  #ifdef DYE
    varying vec3 vR; varying vec2 vF;
    float pen( float d, float w ) { float f = max( fwidth( d ), 1e-6 ), h = max( w * 0.5, f * 0.55 ); return 1.0 - smoothstep( h - f * 0.55, h + f * 0.55, abs( d ) ); }      // a line where d = 0, w wide (m)
    float band( float x, float a, float b ) { return stepAA( a, x, 0.0 ) * ( 1.0 - stepAA( b, x, 0.0 ) ); }
    float hs3( vec3 p ) { p = fract( p * 0.3183099 + vec3( 0.71, 0.113, 0.419 ) ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
    float noise3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( hs3( i ), hs3( i + vec3( 1, 0, 0 ) ), f.x ), mix( hs3( i + vec3( 0, 1, 0 ) ), hs3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( hs3( i + vec3( 0, 0, 1 ) ), hs3( i + vec3( 1, 0, 1 ) ), f.x ), mix( hs3( i + vec3( 0, 1, 1 ) ), hs3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }      // 0..1, one bump per metre: noise3( R * 3.0 )
    #ifdef MASK      // patterns painted on a soft mask (engine/mk/pattern.js): a crisp edge at any distance
      vec4 mask( vec2 q ) { vec4 m = texture2D( uMask, q ), w = max( fwidth( m ) * 0.75, vec4( 0.004 ) ); return smoothstep( 0.5 - w, 0.5 + w, m ); }
    #endif
    //DYE
  #endif
  ${TEAR_GLSL}
  ${HERO_F}
  ${EMIT_F}
  #ifdef SHINE
    uniform vec4 uShine; uniform vec3 uShineC;
  #endif
  void main() {
    tear();
    #ifdef HERO
      if ( uHero.x > 0.5 && uHero.x < 1.5 ) { heroMask( vD, 1.0 ); return; }
    #endif
    #ifdef CAV      // aCol.x: 1 skin, 0 the inside of the mouth, with a hard edge between them
      float hole = 1.0 - stepAA( 0.5, vC.x, 0.02 ); vec3 base = uColor, own = uShade.rgb;
    #else
      vec3 base = uColor * vC, own = uShade.rgb * vC;
    #endif
    float a = uAlpha;
    #ifdef MAP
      vec4 tx = texture2D( map, vUv * uMapT.xy + uMapT.zw );
      #ifdef MAPCUT
        if ( tx.a < 0.5 ) discard;
      #endif
      base *= tx.rgb; own *= tx.rgb;
    #endif
    vec3 n = normalize( vN ); if ( !gl_FrontFacing ) n = -n;
    float dark = 0.0;
    #ifdef DYE
      dye( base, own, dark, vR, vF );
    #endif
    #ifdef EMIT
      if ( uHero.x > 1.5 ) { emission( base, vD ); return; }
    #endif
    float lit = 1.0;
    #ifndef FLAT
      lit = stepAA( uTone.x, dot( n, uKey ), uTone.y );
      #ifdef SHADE_ATTR
        lit *= 1.0 - stepAA( 0.5, vShade, 0.02 );
      #endif
      #ifndef NOSHADOW
        lit *= mix( 1.0, sunAt( vW, n ), uTone.z );
      #endif
      lit *= 1.0 - clamp( dark, 0.0, 1.0 );
      #ifdef CAST      // the shadow of a ball (uCast: middle, radius; uCastD: towards its light), a clean edge at any distance
        if ( uCast.w > 0.0 ) { vec3 cd = uCast.xyz - vW; float ct = dot( cd, uCastD ); lit *= 1.0 - ( 1.0 - stepAA( uCast.w, length( cd - uCastD * ct ), 0.0 ) ) * step( 0.0, ct ); }
      #endif
    #endif
    #ifdef VOWN      // the shade colour of every vertex
      vec3 sh = mix( base * uShadeTint, vO, 0.75 );
    #else
      vec3 sh = mix( base * uShadeTint, own, uShade.a );
    #endif
    sh = mix( sh, uSil.rgb, uSil.a ); vec3 c = mix( sh, base * uLitTint, lit );
    #ifdef GLOW      // a light of its own: windows at night, a lit hall
      c = base;
    #endif
    #ifndef FLAT
      vec3 v = normalize( cameraPosition - vW );
      #ifdef SHINE      // the gloss of a wet or tight skin: a hard-edged spot of light on every bulge that faces half way between the key light and the eye
        { float g = stepAA( uShine.x, dot( n, normalize( uKey * uShine.w + v ) ), 0.0006 ) * mix( uShine.z, 1.0, lit ); c = mix( c, uShineC, g * uShine.y ); }
      #endif
      float rim = 0.0; if ( uRimK > 0.0 ) { vec3 rd = uRimP.xyz - vW; float rl = length( rd ); vec3 rn = uRimP.w > 0.0 ? rd / max( rl, 1e-4 ) : uRimDir;      // a lamp at a place (uRimP.w: how far it reaches) or a direction
        vec3 nr = n; if ( uRimS.w > 0.0 ) { vec3 bd = vW - uRimS.xyz; float bl = length( bd ); nr = normalize( mix( n, bd / max( bl, 1e-4 ), uRimS.w * ( 1.0 - smoothstep( 0.24, 0.34, bl ) ) ) ); }
        rim = stepAA( uRimAt.x, 1.0 - max( dot( n, v ), 0.0 ), 0.01 ) * stepAA( uRimAt.y, dot( nr, rn ), 0.01 ) * ( uRimP.w > 0.0 ? 1.0 - smoothstep( uRimP.w * 0.86, uRimP.w, rl ) : 1.0 ); }
      c = mix( c, mix( base * uRimCol * 1.5, uRimCol, uRimAt.z * mix( 0.25, 1.0, smoothstep( 0.05, 0.32, dot( base, vec3( 0.3, 0.59, 0.11 ) ) ) ) ), rim * uRimK * uRimM.x * ( 1.0 - clamp( abs( dark ) - 1.0, 0.0, 1.0 ) ) );      // black hair and ink stay black under the lamp
           // dark 2: the lamp does not reach it either; -2: only the lamp does not
    #endif
    #ifdef CAV
      c = mix( c, uCav, hole );
    #endif
    c = air( c, vD ); c = mix( manga( c, base, lit ), uOver.rgb, uOver.a );
    gl_FragColor = vec4( c, a );
  }`;

// o: color, shade (a colour of its own for the shadow; null: colour x the light's violet tint), map (texture, display colours), mapT
// [sx, sy, ox, oy], at (N.L where the shade begins), soft, shadow (0..1: how much of the cast shadow it takes), rim (0..1), rimAt
// [facing, direction], dye (GLSL that paints cloth by the place on the body in the rest pose: base, own, dark (0..1 more shade, 2: no lamp either), R (m), F
// (attribute aF); helpers pen(d, w), band(x, a, b); mask: a texture for mask(uv)), cast (takes the shadow of a ball: uniforms uCast, uCastD), vcol (attribute aCol), shadeAttr (attribute aShade: painted shade), flat (no light at all), key (its own direction of light), alpha, side
export function cel(o = {}) {
  const defines = {};
  if (o.map) defines.MAP = 1; if (o.vcol) defines.VCOL = 1; if (o.flat) defines.FLAT = 1; if (o.cut) defines.MAPCUT = 1; if (o.shadeAttr) defines.SHADE_ATTR = 1; if (o.shadow === 0) defines.NOSHADOW = 1; if (o.dye) defines.DYE = 1; if (o.vown) defines.VOWN = 1; if (o.glow) defines.GLOW = 1; if (o.mask) defines.MASK = 1; if (o.cast) defines.CAST = 1; if (o.shine) defines.SHINE = 1;
  const s = o.shade ? rgb(o.shade) : v3(), r = o.rimAt || [0.45, 0.2];
  const m = new THREE.ShaderMaterial({
    defines, vertexShader: VS, fragmentShader: o.dye ? FS.replace('//DYE', `void dye( inout vec3 base, inout vec3 own, inout float dark, vec3 R, vec2 F ) { ${o.dye} }`) : FS, side: o.side ?? THREE.FrontSide, transparent: (o.alpha ?? 1) < 1 || !!o.transparent, depthWrite: o.depthWrite ?? true,
    uniforms: { ...LIGHT, uColor: { value: rgb(o.color || '#ffffff') }, uShade: { value: new THREE.Vector4(s.x, s.y, s.z, o.shade ? 1 : 0) }, uTone: { value: new THREE.Vector4(o.at ?? 0.1, o.soft ?? 0.002, o.shadow ?? 1, 0) },
      uRimM: { value: new THREE.Vector4(o.rim ?? 1, r[0], r[1], o.rimMix ?? 0.35) }, uAlpha: { value: o.alpha ?? 1 }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) }, uCav: { value: rgb(o.cav || '#43121A') },
      map: { value: o.map || null }, uMask: { value: o.mask || null }, uCast: { value: new THREE.Vector4(0, 0, 0, 0) }, uCastD: { value: v3(0, 1, 0) }, uMapT: { value: new THREE.Vector4(...(o.mapT || [1, 1, 0, 0])) } },
  });
  if (o.shine) { m.uniforms.uShine = { value: new THREE.Vector4(...[0.985, 0.85, 0, 1].map((x, i) => o.shine[i] ?? x)) }; m.uniforms.uShineC = { value: rgb(o.shineC || '#FBF9FE') }; }      // shine: [how small the spot is, strength, share of it in the shade, how far towards the light]
  if (o.key) m.uniforms.uKey = { value: v3(...o.key).normalize() };      // a light of its own: folds of a white cloth are drawn the same way in every scene
  if (o.bias) { m.polygonOffset = true; m.polygonOffsetFactor = o.bias; m.polygonOffsetUnits = o.bias; }
  m.userData.cel = true; return m;
}
export const paintc = (m, color, shade) => { rgb(color, m.uniforms.uColor.value); if (shade !== undefined) { if (shade) { const s = rgb(shade); m.uniforms.uShade.value.set(s.x, s.y, s.z, 1); } else m.uniforms.uShade.value.w = 0; } return m; };

// ---- outline ---------------------------------------------------------------------------------------------------------------------
const HVS = /* glsl */`
  uniform vec4 uW; uniform float uPx; varying float vD;      // uW: width (m), least px, most px, push away from the camera (m)
  #ifdef SMOOTHN
    attribute vec3 aSN;
  #endif
  #ifdef WATTR
    attribute float aW; attribute float aHd;
  #endif
  ${VERT_WORLD}
  ${HERO_V}
  void main() {
    #ifdef HERO
      vPart = partOf();
    #endif
    vec4 wp; vec3 wn;
    #ifdef SMOOTHN
      worldVert( position, aSN, wp, wn );
    #else
      worldVert( position, normal, wp, wn );
    #endif
    vec4 mv = viewMatrix * wp; float px = uPx * max( -mv.z, 0.01 );
    float w = clamp( uW.x, uW.y * px, uW.z * px );
    #ifdef WATTR
      mv.xyz += normalize( mv.xyz ) * 0.014 * step( aW, 0.0005 ); w *= aW;      // no outline at all: it lies behind the surface, or it would flicker through folded cloth
      float nr = aHd * ( 1.0 - smoothstep( 0.0005, 0.0011, px ) ); w *= 1.0 - 0.5 * nr; mv.xyz += normalize( mv.xyz ) * ( 2.0 * w + 0.0015 ) * nr;      // a hand from near: a thin line, and the shell of one finger does not come out through the crease of the next
    #endif
    #ifndef HERO      // a pen's pressure: the line swells and thins a little; the line round a sticker is the same everywhere
      w *= 0.88 + 0.24 * sin( dot( wp.xyz, vec3( 5.1, 3.7, 4.3 ) ) ) * 0.5;
    #endif
    vec3 vn = normalize( mat3( viewMatrix ) * wn );
    mv.xyz += vn * w; mv.xyz += normalize( mv.xyz ) * uW.w;
    vD = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const HFS = /* glsl */`uniform vec3 uColor; uniform vec4 uOver; varying float vD; ${FOG} ${MODE} ${TEAR_GLSL} ${HERO_F} ${EMIT_F}
  void main() { tear();
  #ifdef HERO
    if ( uHero.x > 0.5 && uHero.x < 1.5 ) { heroMask( vD, - 1.0 ); return; }
  #endif
  #ifdef EMIT
    if ( uHero.x > 1.5 ) { emission( uColor, vD ); return; }
  #endif
  vec3 c = mangaInk( air( uColor, vD ) ); gl_FragColor = vec4( mix( c, uOver.rgb, uOver.a ), 1.0 ); }`;
// o: w (m), min, max (px), color, push (m: sinks the hull behind near neighbours, hides inner creases)
export function hullMat(o = {}) {
  const m = new THREE.ShaderMaterial({ defines: { ...(o.smooth ? { SMOOTHN: 1 } : {}), ...(o.wattr ? { WATTR: 1 } : {}) }, vertexShader: HVS, fragmentShader: HFS, side: THREE.BackSide,
    uniforms: { ...LIGHT, uW: { value: new THREE.Vector4(o.w ?? 0.008, o.min ?? 1.5, o.max ?? 20, o.push ?? 0) }, uColor: { value: rgb(o.color || '#1A1530') }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) } } });
  m.userData.hull = true; return m;
}
// welded normals for geometry with split edges (boxes, planks): the hull stays closed
export function smoothNormals(g, eps = 1e4) {
  const p = g.attributes.position, idx = g.index, n = p.count, key = new Map(), id = new Int32Array(n), acc = [];
  for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * eps) + '_' + Math.round(p.getY(i) * eps) + '_' + Math.round(p.getZ(i) * eps); let j = key.get(k); if (j === undefined) { j = acc.length; key.set(k, j); acc.push(v3()); } id[i] = j; }
  const a = v3(), b = v3(), c = v3(), ab = v3(), ac = v3(), cnt = idx ? idx.count : n, at = i => (idx ? idx.getX(i) : i);
  for (let t = 0; t < cnt; t += 3) {
    const i0 = at(t), i1 = at(t + 1), i2 = at(t + 2); a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
    ab.subVectors(b, a); ac.subVectors(c, a); ab.cross(ac); const l = ab.length(); if (l < 1e-14) continue;
    // weight by the corner's angle, so a box's corner points along its diagonal whatever its triangles
    const P = [a.clone(), b.clone(), c.clone()], I = [i0, i1, i2]; ab.divideScalar(l);
    for (let k = 0; k < 3; k++) { const e1 = P[(k + 1) % 3].clone().sub(P[k]).normalize(), e2 = P[(k + 2) % 3].clone().sub(P[k]).normalize(); acc[id[I[k]]].addScaledVector(ab, Math.acos(Math.max(-1, Math.min(1, e1.dot(e2))))); }
  }
  for (const v of acc) v.normalize();
  const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) acc[id[i]].toArray(out, i * 3);
  g.setAttribute('aSN', new THREE.BufferAttribute(out, 3)); return g;
}
// add an outline to a mesh (plain, instanced or skinned): a second mesh with the same geometry
export function hull(mesh, o = {}) {
  const smooth = o.smooth ?? false; if ((smooth || o.mat?.defines?.SMOOTHN) && !mesh.geometry.attributes.aSN) smoothNormals(mesh.geometry);
  const mat = o.mat || hullMat({ ...o, smooth });
  let h;
  if (mesh.isSkinnedMesh) { h = new THREE.SkinnedMesh(mesh.geometry, mat); h.bindMode = mesh.bindMode; h.bind(mesh.skeleton, mesh.bindMatrix); }
  else if (mesh.isInstancedMesh) { h = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count); h.instanceMatrix = mesh.instanceMatrix; }
  else h = new THREE.Mesh(mesh.geometry, mat);
  h.frustumCulled = false; h.userData.hull = true; h.renderOrder = mesh.renderOrder; mesh.add(h); mesh.userData.hullMesh = h; return h;
}

// a thing that shines by itself: emit(mesh | group | material, { k: strength 0..1, color: null (its own) | '#hex' }). The glow round it is drawn by the light pass of stage.js (what a shot returns: aura: [close, wide]);
// k may be changed in every frame: emit(thing, { k }) again, or thing.userData.emit.value.w
export function emit(thing, { k = 1, color } = {}) {
  const one = m => { if (!m?.uniforms) return null; const u = (m.uniforms.uEmit ||= { value: new THREE.Vector4(-1, 0, 0, 1) }); if (!m.defines.EMIT) { m.defines.EMIT = 1; m.needsUpdate = true; } if (color !== undefined) { if (color) { const c = rgb(color); u.value.set(c.x, c.y, c.z, u.value.w); } else u.value.x = -1; } u.value.w = k; return u; };
  if (thing.isMaterial) return one(thing);
  thing.traverse(m => { if (!m.isMesh || m.userData.hull !== thing.userData.hull && m.userData.hull) return; const u = [m.material].flat().map(one).find(Boolean); if (u) { m.layers.enable(GLOW_LAYER); m.userData.emit = u; } }); return thing;
}

// ---- shadow pass material -----------------------------------------------------------------------------------------------------------
export const shadowMat = new THREE.ShaderMaterial({ vertexShader: `${VERT_WORLD} void main() { vec4 wp; vec3 wn; worldVert( position, normal, wp, wn ); gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: 'void main() { gl_FragColor = vec4( 1.0 ); }', side: THREE.DoubleSide });

export function part(geo, mat, { shadow = true, hull: h = null, parent = null, name } = {}) {
  const m = new THREE.Mesh(geo, mat); if (shadow) m.layers.enable(SHADOW_LAYER); if (h) hull(m, h); if (parent) parent.add(m); if (name) m.name = name; return m;
}

// a light of one's own for a figure or a prop: T.lightFrom(direction in the world, { lit, shade (colours), take (0: no shadow of others falls on it), lamp (0: the lamp of the scene does not reach it) }); null: the light of the scene again
// T.lit(direction, { lit, shade }): the same for this frame only (the reel puts it out before the next one)
export const OWNED = new Set();
export function ownLight(T, roots) {
  const OWN = { key: { value: v3(0, 1, 0) }, lit: { value: v3(1, 1, 1) }, sh: { value: v3(1, 1, 1) } };
  T.lightFrom = (d, { lit = null, shade = null, take = 0, lamp = 1 } = {}) => {
    if (d) OWN.key.value.set(...d).normalize(); if (lit) rgb(lit, OWN.lit.value); if (shade) rgb(shade, OWN.sh.value);
    for (const g of roots()) g?.traverse(m => { const M = m.material, u = M?.uniforms; if (!u?.uKey || !u.uLitTint) return; const q = M.userData.light0 ||= { key: u.uKey, lit: u.uLitTint, sh: u.uShadeTint, z: u.uTone ? u.uTone.value.z : 0, rim: u.uRimM ? u.uRimM.value.x : 0, own: u.uKey !== LIGHT.uKey }; u.uKey = d && !q.own ? OWN.key : q.key; u.uLitTint = d && lit ? OWN.lit : q.lit; u.uShadeTint = d && shade ? OWN.sh : q.sh; if (u.uTone) u.uTone.value.z = d ? take : q.z; if (u.uRimM) u.uRimM.value.x = d ? q.rim * lamp : q.rim; }); return T;
  };
  T.lit = (d, o) => { OWNED.add(T); return T.lightFrom(d, o); };
  return T;
}
