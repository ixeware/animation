// The cartoon look: stepped (cel) shading with crisp anti-aliased band edges, a rim light, a toon highlight,
// and ink outlines made with the inverted-hull method at a controlled on-screen width.
import * as THREE from 'three';

export const U = {
  uRes: { value: new THREE.Vector2(1920, 1080) },
  uInkFog: { value: new THREE.Vector4(0.6, 0.6, 0.7, 0.02) },   // rgb fog colour (linear), a = density (exp2)
  uTime: { value: 0 },
  keyDir: new THREE.Vector3(0.3, 0.8, 0.5).normalize(),   // world direction towards the key light of the active location
  // room light (the Fable demo's look): in a location with sunlit windows, surfaces made with toonMat({ room: true }) get the
  // key light only where the way to the sun passes through a window, mullions included; stage.use() fills these.
  uWc: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uWu: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) },
  uWv: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uNW: { value: 0 },
  uRoomFill: { value: 1 },      // sky light on room surfaces (they lose the sun outside the patches; characters keep theirs)
  // the drawn layer (Miko look), off unless an episode turns it on (engine/drawn.js): uDrawOn 0/1; uInkStyle: x brush on,
  // y width wander (+-), z thinner on the lit side, w wander frequency (per metre); uBounce: colour of the warm reflex
  uDrawOn: { value: 0 }, uInkStyle: { value: new THREE.Vector4(0, 0.45, 0.5, 6.0) }, uBounce: { value: new THREE.Color('#FF9A5C') },
};
// window i: centre uWc.xyz, half axes uWu.xyz (across) and uWv.xyz (up), panes uWc.w x uWu.w; penumbra grows with distance
const ROOM_GLSL = /* glsl */`
  uniform vec4 uWc[ 12 ]; uniform vec4 uWu[ 12 ]; uniform vec4 uWv[ 12 ]; uniform int uNW; uniform vec3 uSunDir; uniform float uRoomFill;
  float winBars( float d, float b, float soft ) { return ( b / ( b + 2.0 * soft ) ) * ( 1.0 - smoothstep( b * 0.5, b * 0.5 + 2.0 * soft, d ) ); }
  float roomLight( vec3 P ) {
    if ( uNW == 0 ) return 1.0;
    float m = 0.0;
    for ( int i = 0; i < 12; i ++ ) {
      if ( i >= uNW ) break;
      vec3 c = uWc[ i ].xyz, U = uWu[ i ].xyz, Vv = uWv[ i ].xyz, n = cross( U, Vv );
      float dn = dot( uSunDir, n ); if ( abs( dn ) < 1e-6 ) continue;
      float t = dot( c - P, n ) / dn; if ( t <= 0.02 ) continue;
      vec3 Hh = P + uSunDir * t - c;
      float hu = length( U ), hv = length( Vv ), ua = dot( Hh, U ) / hu, va = dot( Hh, Vv ) / hv, soft = 0.012 + t * 0.006;
      float a = smoothstep( hu + soft, hu - soft, abs( ua ) ) * smoothstep( hv + soft, hv - soft, abs( va ) );
      if ( a > 0.0 ) {
        float pw = 2.0 * hu / max( uWc[ i ].w, 1.0 ), ph = 2.0 * hv / max( uWu[ i ].w, 1.0 );
        a *= 1.0 - winBars( pw * 0.5 - abs( fract( ( ua + hu ) / pw ) - 0.5 ) * pw, 0.07, soft );
        a *= 1.0 - winBars( ph * 0.5 - abs( fract( ( va + hv ) / ph ) - 0.5 ) * ph, 0.07, soft );
      }
      m = max( m, a );
    }
    return m;
  }`;
export const INK = '#17121F';

// The drawn layer in the toon material (engine/drawn.js sets uDraw per material and turns it on with U.uDrawOn):
//   uDraw.x hatching on the shadow side of the terminator, .y soft shading (width of the light step), .z painted surface
//   (mottle, brush streaks, grime low on walls, scuffs on floors: for sets), .w warm reflex in the shade
//   uDraw2.x hatch spacing (pixels), .y paint scale (per m)
const DRAWN_GLSL = /* glsl */`
  uniform vec4 uDraw; uniform vec4 uDraw2; uniform float uDrawOn; uniform vec3 uBounce; uniform vec2 uRes;
  varying vec3 vWPos; varying vec3 vOrgV; varying float vPxK;
  float dh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float dn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( dh( i ), dh( i + vec2( 1, 0 ) ), f.x ), mix( dh( i + vec2( 0, 1 ) ), dh( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  // pencil strokes at a fixed slant and spacing on screen (p in pixels from the object's origin, so they travel with it),
  // broken into tapered dashes
  float hatchAt( vec2 p, float sp, float dens ) {
    vec2 q = vec2( dot( p, vec2( 0.8, -0.6 ) ), dot( p, vec2( 0.6, 0.8 ) ) ) / sp;
    float i = floor( q.x ), fx = fract( q.x ) - 0.5, len = 2.6, o = dh( vec2( i, 7.1 ) ) * len;
    float j = floor( ( q.y + o ) / len ), s = fract( ( q.y + o ) / len );
    float on = step( dh( vec2( i, j + 3.3 ) ), dens );
    float wd = 0.16 * smoothstep( 0.0, 0.3, s ) * smoothstep( 1.0, 0.6, s ), aa = 0.06;
    return on * ( 1.0 - smoothstep( wd - aa, wd + aa, abs( fx ) ) );
  }
  // painted set surface: planar by the dominant axis of the world normal
  vec3 paintSurface( vec3 col, vec3 P, vec3 nW, float k ) {
    vec3 a = abs( nW ); float sc = uDraw2.y;
    vec2 uv = a.y > max( a.x, a.z ) ? P.xz : a.x > a.z ? P.zy : P.xy;
    uv *= sc;
    float m = dn( uv * 0.9 ) * 0.55 + dn( uv * 3.1 + 7.7 ) * 0.3 + dn( uv * 11.0 ) * 0.15;              // mottle
    float st = dn( vec2( uv.x * 0.7, uv.y * 7.0 ) + 3.1 ) * 0.6 + dn( vec2( uv.x * 2.3, uv.y * 19.0 ) ) * 0.4;   // brush streaks
    vec3 c = col * ( 0.86 + 0.28 * m ) * ( 0.93 + 0.14 * st );
    c *= mix( vec3( 1.0 ), vec3( 1.03, 1.0, 0.95 ), m );                                              // warmer where thicker
    if ( a.y < 0.55 ) {                                                                               // walls: grime from the floor up
      float gH = 0.55 + 0.5 * dn( vec2( ( P.x + P.z ) * 1.7, 0.5 ) );
      c *= 1.0 - 0.28 * ( 1.0 - smoothstep( 0.0, gH, P.y ) );
      float drip = smoothstep( 0.82, 0.97, dn( vec2( ( P.x + P.z ) * 9.0, P.y * 0.35 ) ) );            // streaks running down
      c *= 1.0 - 0.12 * drip;
    } else if ( nW.y > 0.0 ) {                                                                        // floors: scuffs
      vec2 r = mat2( 0.8, -0.6, 0.6, 0.8 ) * P.xz;
      float sc1 = smoothstep( 0.9, 0.975, dn( r * vec2( 1.4, 13.0 ) ) ) * smoothstep( 0.45, 0.75, dn( r * 0.6 + 4.0 ) );
      c *= 1.0 - 0.22 * sc1;
    }
    return mix( col, c, k );
  }`;

// bands: [t1, t2, mid] — light factor is 0 below t1, `mid` between t1 and t2, 1 above t2 (t1 = t2 gives two tones)
export function toonMat(o = {}) {
  const { bands = [0.1, 0.1, 0], rim = 0, rimColor = '#FFF3DC', rimAll = 0, rimEdge = 0.66, spec = 0, specSize = 0.9, patch = null, room = false, bounce = 0.35, shadeAttr = false, ...rest } = o;
  const m = new THREE.MeshToonMaterial(rest);
  const rc = new THREE.Color(rimColor);
  const u = {
    uToon: { value: new THREE.Vector4(bands[0], bands[1], bands[2], 0) },
    uRim: { value: new THREE.Vector4(rc.r, rc.g, rc.b, rim) }, uRimK: { value: new THREE.Vector2(rimAll, rimEdge) },
    uSpec: { value: new THREE.Vector2(spec, specSize) },
    uSunDir: { value: U.keyDir }, uCel: { value: new THREE.Vector4(0, 0.6, 0, 0) },
    uDraw: { value: new THREE.Vector4(0, 0, 0, 0) }, uDraw2: { value: new THREE.Vector4(7, 1, 0, 0) }, uDrawOn: U.uDrawOn, uBounce: U.uBounce, uRes: U.uRes,
    ...(room ? { uWc: U.uWc, uWu: U.uWu, uWv: U.uWv, uNW: U.uNW, uRoomFill: U.uRoomFill } : {}),
  };
  m.userData.u = u;
  // shadeAttr: the geometry carries aShade (0..1), a shadow painted on per vertex that takes the key light away there (the band
  // the head throws on the neck, drawn, not cast); its own program (the attribute is declared only here)
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    if (shadeAttr) {
      sh.vertexShader = '#define SHADE_ATTR\nattribute float aShade; varying float vShade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = aShade;');
      sh.fragmentShader = '#define SHADE_ATTR\nvarying float vShade;\n' + sh.fragmentShader;
    }
    // every toon material knows its world position (room light, painted sets) and where its object's origin is in view
    // space (hatching travels with the object)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vOrgV; varying float vPxK;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vPxK = projectionMatrix[1][1];
        #ifdef USE_INSTANCING
          vWPos = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
          vOrgV = ( modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
        #else
          vWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
          vOrgV = ( modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', /* glsl */`
        uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uRimK; uniform vec2 uSpec; uniform vec3 uSunDir; uniform vec4 uCel;
        ${DRAWN_GLSL}
        vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
          float d = dot( normal, lightDirection );
          float w = max( max( fwidth( d ) * 0.9, 0.003 ), uDraw.y * uDrawOn );
          vec3 T = uToon.xyz;
          // cel (engine/ink.js celLook): the key light gives the two tones; any other light only lights the faces turned
          // right at it (a warm sliver down one edge), never a second band across the figure
          // (uCel.z > uCel.y: a soft ramp from uCel.y to uCel.z instead, a warm light that grades across the form as his does)
          bool isKey = dot( lightDirection, normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz ) ) >= 0.995;
          if ( uCel.x > 0.5 && ! isKey ) {
            if ( uCel.z > uCel.y ) return vec3( smoothstep( uCel.y, uCel.z, d ) );
            T = vec3( uCel.y, uCel.y, 1.0 );
          }
          float a = smoothstep( T.x - w, T.x + w, d );
          float b = smoothstep( T.y - w, T.y + w, d );
          float k = 1.0;
          #ifdef SHADE_ATTR
            if ( isKey ) k = 1.0 - vShade;
          #endif
          return vec3( T.z * a + ( 1.0 - T.z ) * b ) * k;
        }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          // The key light's direction is turned into view space here, with the matrix of whichever camera is drawing:
          // the mirror of the wet road has its own, and with the main camera's direction it lit the undersides of things.
          vec3 sunV = normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz );
          float ndv = saturate( dot( geometryNormal, geometryViewDir ) );
          float ndl = dot( geometryNormal, sunV );
          float fr = 1.0 - ndv;
          float wr = max( fwidth( fr ) * 0.9, 0.004 );
          float rimMask = smoothstep( uRimK.y - wr, uRimK.y + wr, fr ) * max( uRimK.x, smoothstep( -0.15, 0.2, ndl ) );   // uRimK.x 1: on every side
          // uRimK.y < 0: a band -uRimK.y px wide inside the silhouette, the same on a thin arm and a broad back (as drawn): the
          // distance to the silhouette is about N.V over twice its change per pixel
          // (painted over, not added: a band of the light's own colour)
          if ( uRimK.y < 0.0 ) {
            float dpx = ndv / ( 2.0 * max( fwidth( ndv ), 1e-4 ) );
            rimMask = ( 1.0 - smoothstep( - uRimK.y - 0.8, - uRimK.y + 0.8, dpx ) ) * max( uRimK.x, smoothstep( 0.0, 0.25, ndl ) );
            outgoingLight = mix( outgoingLight, uRim.rgb, clamp( uRim.a * rimMask, 0.0, 1.0 ) );
          } else outgoingLight += uRim.rgb * uRim.a * rimMask;
          vec3 hv = normalize( sunV + geometryViewDir );
          float sd = dot( geometryNormal, hv );
          float ws = max( fwidth( sd ) * 0.9, 0.002 );
          outgoingLight += vec3( uSpec.x ) * smoothstep( uSpec.y - ws, uSpec.y + ws, sd );
          if ( uDrawOn > 0.5 ) {
            vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
            float ny = dot( geometryNormal, upV ), shadeSide = 1.0 - smoothstep( uToon.x - 0.2, uToon.x + 0.2, ndl );
            // warm reflex: light bounced up from the floor into the shade, strongest towards the rim
            outgoingLight += diffuseColor.rgb * uBounce * uDraw.w * shadeSide * ( 0.55 * smoothstep( 0.2, -0.8, ny ) + 0.45 * fr * fr );
            if ( uDraw.x > 0.0 ) {
              float band = smoothstep( uToon.x - 0.36, uToon.x - 0.12, ndl ) * ( 1.0 - smoothstep( uToon.x - 0.04, uToon.x + 0.06, ndl ) );
              vec3 P = - vViewPosition;
              vec2 sp = ( P.xy / max( - P.z, 1e-3 ) - vOrgV.xy / max( - vOrgV.z, 1e-3 ) ) * vPxK * uRes.y * 0.5;
              float hm = hatchAt( sp, uDraw2.x, 0.7 ) * band;
              outgoingLight = mix( outgoingLight, outgoingLight * 0.42 + vec3( 0.012, 0.008, 0.02 ), clamp( hm * uDraw.x, 0.0, 1.0 ) );
            }
            if ( uDraw.z > 0.0 ) {
              vec3 nW = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz;
              outgoingLight = paintSurface( outgoingLight, vWPos, nW, uDraw.z );
            }
          }
        }
        #include <opaque_fragment>`);
    if (room) {      // room light: the key light only through the windows, a little warm bounce where the sun lands
      sh.fragmentShader = sh.fragmentShader.replace('uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uRimK; uniform vec2 uSpec; uniform vec3 uSunDir; uniform vec4 uCel;', 'uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uRimK; uniform vec2 uSpec; uniform vec4 uCel;\n' + ROOM_GLSL)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
          `float wl = roomLight( vWPos );
           vec3 outgoingLight = reflectedLight.directDiffuse * wl + reflectedLight.indirectDiffuse * ( uRoomFill + ${bounce.toFixed(2)} * wl ) + totalEmissiveRadiance;`);
    }
    if (patch) patch(sh);
  };
  m.customProgramCacheKey = () => 'toon2' + (room ? 'R' + bounce : '') + (patch ? patch.toString().length + ':' + (o.patchKey || '') : '') + (shadeAttr ? 'S' : '');
  return m;
}

// ---- ink outline -------------------------------------------------------------------------------------------------
// w: width in world units; on screen it is clamped to [min, max] pixels, so lines stay readable in wide shots
// and do not turn into blobs in close-ups
const outlineCache = new Map();
export function outlineMat({ w = 0.011, min = 1.5, max = 5.5, color = INK } = {}) {
  const key = [w, min, max, color].join('|');
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uW: { value: new THREE.Vector3(w, min, max) }, uRes: U.uRes, uColor: { value: new THREE.Color(color) }, uInkFog: U.uInkFog, uInkStyle: U.uInkStyle, uKeyW: { value: U.keyDir } },
    vertexShader: /* glsl */`
      attribute vec3 onormal;
      uniform vec3 uW; uniform vec2 uRes; uniform vec4 uInkStyle; uniform vec3 uKeyW;
      varying float vDepth;
      float oh( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      float on3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mix( oh( i ), oh( i + vec3( 1, 0, 0 ) ), f.x ), mix( oh( i + vec3( 0, 1, 0 ) ), oh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                    mix( mix( oh( i + vec3( 0, 0, 1 ) ), oh( i + vec3( 1, 0, 1 ) ), f.x ), mix( oh( i + vec3( 0, 1, 1 ) ), oh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      void main() {
        vec4 p = vec4( position, 1.0 );
        vec3 nn = onormal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          nn = mat3( instanceMatrix ) * nn;
        #endif
        vec4 mv = modelViewMatrix * p;
        vec4 clip = projectionMatrix * mv;
        vec3 n = normalize( normalMatrix * nn );
        vec2 sn = ( projectionMatrix * vec4( n, 0.0 ) ).xy * uRes;
        float l = length( sn );
        sn = l > 1e-5 ? sn / l : vec2( 0.0 );
        float pxPerUnit = projectionMatrix[1][1] * uRes.y * 0.5 / max( clip.w, 1e-4 );
        float px = clamp( uW.x * pxPerUnit, uW.y, uW.z );
        if ( uInkStyle.x > 0.5 ) {
          // a brush, not a pen: the width wanders along the line (noise fixed to the model, so it does not crawl) and the
          // line is heavier on the side turned away from the key light, thinner where the light falls
          vec3 wn = normalize( mat3( modelMatrix ) * nn );
          float lit = smoothstep( -0.35, 0.75, dot( wn, uKeyW ) );
          float wan = on3( position * uInkStyle.w ) * 0.65 + on3( position * uInkStyle.w * 3.7 + 5.0 ) * 0.35;
          px *= ( 1.0 + uInkStyle.y * ( 2.0 * wan - 1.0 ) ) * ( 1.0 + uInkStyle.z - 2.0 * uInkStyle.z * lit ) * 1.45;
          px = max( px, 0.7 );
        }
        clip.xy += sn * px * 2.0 / uRes * clip.w;
        gl_Position = clip;
        vDepth = -mv.z;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform vec4 uInkFog;
      varying float vDepth;
      void main() {
        float f = 1.0 - exp( - uInkFog.a * uInkFog.a * vDepth * vDepth );
        gl_FragColor = vec4( mix( uColor, uInkFog.rgb, clamp( f * 1.15, 0.0, 1.0 ) ), 1.0 );
      }`,
    side: THREE.BackSide,
    // The hull keeps the depth of the surface it grows from, so along every rim, and around a base that stands on the
    // floor, ink and surface would be at the same depth and swap pixels from frame to frame. The ink gives way.
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  outlineCache.set(key, m);
  return m;
}

// averaged normals for vertices that share a position, so hard-edged meshes get a closed hull
function smoothNormals(g) {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  const acc = new Map(), key = i => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i); acc.set(k, a);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  return new THREE.BufferAttribute(out, 3);
}

export function addOutline(mesh, o = {}) {
  const g = mesh.geometry;
  if (!g.getAttribute('onormal')) g.setAttribute('onormal', smoothNormals(g));
  const ol = new THREE.Mesh(g, outlineMat(o));
  ol.userData.outline = true; ol.castShadow = false; ol.receiveShadow = false; ol.frustumCulled = false;
  mesh.add(ol);
  return mesh;
}

// mesh with toon material + outline in one call
export function part(geo, mat, { outline = {}, shadow = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow; m.receiveShadow = receive;
  if (outline) addOutline(m, outline);
  return m;
}
